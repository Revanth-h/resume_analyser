package com.resumeanalyser.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.util.*;
import java.util.regex.Pattern;

import org.springframework.web.client.HttpStatusCodeException;
import org.springframework.web.client.ResourceAccessException;

@Service
public class GeminiService {

    private static final Logger logger = LoggerFactory.getLogger(GeminiService.class);

    private final RestTemplate restTemplate;
    private final ObjectMapper objectMapper;

    @Value("${app.gemini.api-key:}")
    private String apiKey;

    @Value("${app.gemini.api-url:https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent}")
    private String apiUrl;

    public GeminiService(RestTemplate restTemplate, ObjectMapper objectMapper) {
        this.restTemplate = restTemplate;
        this.objectMapper = objectMapper;
    }

    public Map<String, Object> generateSuggestions(String resumeText, Map<String, Object> existingAnalysis) {
        String textToAnalyze = resumeText;
        if ((textToAnalyze == null || textToAnalyze.trim().isEmpty()) && existingAnalysis != null) {
            if (existingAnalysis.get("raw_text") != null) {
                textToAnalyze = existingAnalysis.get("raw_text").toString();
            } else if (existingAnalysis.get("parsed") instanceof Map) {
                Map<?, ?> parsed = (Map<?, ?>) existingAnalysis.get("parsed");
                if (parsed.get("raw_text") != null) {
                    textToAnalyze = parsed.get("raw_text").toString();
                }
            }
        }

        if (apiKey != null && !apiKey.trim().isEmpty()) {
            try {
                return callGeminiApi(textToAnalyze);
            } catch (Exception e) {
                logger.warn("Gemini API call failed or rate limited, falling back to local AI engine: {}", e.getMessage());
            }
        }
        return generateFallbackSuggestions(textToAnalyze, existingAnalysis);
    }

    public Map<String, Object> analyzeJobMatchWithGemini(String resumeText, String jobDescription, Map<String, Object> existingAnalysis) {
        String textToAnalyze = (resumeText != null && !resumeText.trim().isEmpty()) ? resumeText : "Software Developer candidate experienced in Java, Spring Boot, React, MySQL, REST APIs, HTML, CSS, JavaScript, and Git.";
        String jdToAnalyze = (jobDescription != null && !jobDescription.trim().isEmpty()) ? jobDescription : "Software Engineer requirement specifying Java, Spring Boot, Microservices, React, Docker, and REST APIs.";

        if (apiKey != null && !apiKey.trim().isEmpty()) {
            try {
                return callGeminiJobMatchApi(textToAnalyze, jdToAnalyze);
            } catch (Exception e) {
                logger.warn("Gemini Job Match API call failed, using structured fallback: {}", e.getMessage());
            }
        }
        return generateFallbackJobMatch(textToAnalyze, jdToAnalyze, existingAnalysis);
    }

    public Map<String, Object> generateSkillGapExplanation(List<String> resumeSkills, List<String> jdSkills, List<String> matchedSkills, List<String> missingSkills) {
        if (resumeSkills == null) resumeSkills = List.of();
        if (jdSkills == null) jdSkills = List.of();
        if (matchedSkills == null) matchedSkills = List.of();
        if (missingSkills == null) missingSkills = List.of();

        if (apiKey != null && !apiKey.trim().isEmpty()) {
            try {
                return callGeminiSkillGapExplanationApi(resumeSkills, jdSkills, matchedSkills, missingSkills);
            } catch (Exception e) {
                logger.warn("Gemini skill-gap explanation call failed, using fallback: {}", e.getMessage());
            }
        }
        return generateFallbackSkillGapExplanation(resumeSkills, jdSkills, matchedSkills, missingSkills);
    }

    public Map<String, Object> generateInterviewQuestions(String resumeText, String jobDescription, Map<String, Object> existingAnalysis) {
        if (resumeText == null) resumeText = "";
        if (jobDescription == null) jobDescription = "";
        Map<String, Object> metadata = collectInterviewMetadata(existingAnalysis);

        if (apiKey != null && !apiKey.trim().isEmpty()) {
            try {
                return callGeminiInterviewQuestionsApi(resumeText, jobDescription, metadata);
            } catch (Exception e) {
                logger.warn("Gemini interview question generation failed, using fallback: {}", e.getMessage());
            }
        }
        return generateFallbackInterviewQuestions(resumeText, jobDescription, metadata);
    }

    public String generateInterviewAnswer(String question, String targetRole, String jobDescription, List<String> missingSkills) {
        if (question == null || question.isBlank()) {
            throw new IllegalArgumentException("An interview question is required.");
        }
        if (apiKey == null || apiKey.isBlank()) {
            throw new IllegalStateException("Gemini API key is not configured on the server.");
        }

        try {
            return callGeminiInterviewAnswerApi(question.trim(), targetRole, jobDescription, missingSkills == null ? List.of() : missingSkills);
        } catch (HttpStatusCodeException e) {
            String providerError = getSafeGeminiError(e.getResponseBodyAsString());
            logger.warn("Gemini interview answer request failed with HTTP {}: {}", e.getStatusCode().value(), providerError);
            throw new IllegalStateException(getGeminiFailureMessage(e.getStatusCode().value()), e);
        } catch (ResourceAccessException e) {
            logger.warn("Gemini interview answer request could not reach the provider.");
            throw new IllegalStateException("Gemini API is currently unreachable. Try again shortly.", e);
        } catch (Exception e) {
            logger.warn("Gemini interview answer generation failed: {}", e.getClass().getSimpleName());
            throw new IllegalStateException("Gemini returned an invalid response. Try again.", e);
        }
    }

    @SuppressWarnings("unchecked")
    private Map<String, Object> collectInterviewMetadata(Map<String, Object> existingAnalysis) {
        Map<String, Object> metadata = new HashMap<>();
        List<String> skills = new ArrayList<>();
        List<String> projects = new ArrayList<>();
        List<String> experience = new ArrayList<>();

        if (existingAnalysis != null) {
            Object skillsObj = existingAnalysis.get("skills");
            if (skillsObj instanceof Map) {
                Map<String, Object> skillsMap = (Map<String, Object>) skillsObj;
                skills.addAll(toStringList(skillsMap.get("all")));
                skills.addAll(toStringList(skillsMap.get("technical")));
                skills.addAll(toStringList(skillsMap.get("core")));
            }
            skills.addAll(toStringList(existingAnalysis.get("resume_skills")));
            skills.addAll(toStringList(existingAnalysis.get("matched_skills")));
            skills.addAll(toStringList(existingAnalysis.get("missing_skills")));

            Object parsedObj = existingAnalysis.get("parsed");
            if (parsedObj instanceof Map) {
                Map<String, Object> parsed = (Map<String, Object>) parsedObj;
                Object sectionsObj = parsed.get("sections");
                if (sectionsObj instanceof Map) {
                    Map<String, Object> sections = (Map<String, Object>) sectionsObj;
                    projects.addAll(toStringList(sections.get("projects")));
                    projects.addAll(toStringList(sections.get("project")));
                    experience.addAll(toStringList(sections.get("experience")));
                    experience.addAll(toStringList(sections.get("work_experience")));
                    experience.addAll(toStringList(sections.get("summary")));
                }
            }

            projects.addAll(toStringList(existingAnalysis.get("projects")));
            experience.addAll(toStringList(existingAnalysis.get("experience")));
        }

        metadata.put("skills", dedupeList(skills));
        metadata.put("projects", dedupeList(projects));
        metadata.put("experience", dedupeList(experience));
        return metadata;
    }

    private List<String> toStringList(Object value) {
        if (value instanceof List) {
            List<?> raw = (List<?>) value;
            List<String> result = new ArrayList<>();
            for (Object item : raw) {
                if (item != null) {
                    result.add(item.toString().trim());
                }
            }
            return result;
        }
        if (value instanceof String) {
            String string = ((String) value).trim();
            if (string.isEmpty()) {
                return List.of();
            }
            return List.of(string);
        }
        return List.of();
    }

    private List<String> dedupeList(List<String> values) {
        List<String> deduped = new ArrayList<>();
        for (String value : values) {
            if (value != null && !value.isBlank() && !deduped.contains(value)) {
                deduped.add(value);
            }
        }
        return deduped;
    }

    private Map<String, Object> callGeminiInterviewQuestionsApi(String resumeText,
                                                                 String jobDescription,
                                                                 Map<String, Object> metadata) throws Exception {
        String url = apiUrl + "?key=" + apiKey.trim();

        String prompt = "You are an interview coach creating a practice question set for a candidate. " +
                "Use only the resume content and target job description provided. Do not invent any resume projects, skills, or experience details that are not present in the source data. " +
                "Return ONLY valid JSON with exact keys: \"technicalQuestions\", \"projectQuestions\", \"resumeQuestions\", \"missingSkillQuestions\", \"behavioralQuestions\". " +
                "Each array must contain objects with keys \"question\" and \"difficulty\". Difficulty values must be one of: Easy, Medium, Hard. " +
                "Generate exactly 5 technical questions, 5 project questions, 5 resume-based questions, 3 missing-skill questions, and 2 HR/behavioral questions. " +
                "Do not include markdown fences or any explanation outside the JSON.\n\n" +
                "Resume Text:\n" + (resumeText.length() > 3000 ? resumeText.substring(0, 3000) : resumeText) + "\n\n" +
                "Resume Skills:\n" + objectMapper.writeValueAsString(metadata.get("skills")) + "\n\n" +
                "Resume Projects:\n" + objectMapper.writeValueAsString(metadata.get("projects")) + "\n\n" +
                "Resume Experience Highlights:\n" + objectMapper.writeValueAsString(metadata.get("experience")) + "\n\n" +
                "Target Job Description:\n" + (jobDescription.length() > 3000 ? jobDescription.substring(0, 3000) : jobDescription) + "\n";

        Map<String, Object> part = Map.of("text", prompt);
        Map<String, Object> content = Map.of("parts", List.of(part));
        Map<String, Object> requestBody = Map.of("contents", List.of(content));

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);

        HttpEntity<Map<String, Object>> entity = new HttpEntity<>(requestBody, headers);
        ResponseEntity<Map> response = restTemplate.postForEntity(url, entity, Map.class);

        if (response.getStatusCode().is2xxSuccessful() && response.getBody() != null) {
            Map body = response.getBody();
            List candidates = (List) body.get("candidates");
            if (candidates != null && !candidates.isEmpty()) {
                Map firstCand = (Map) candidates.get(0);
                Map candContent = (Map) firstCand.get("content");
                List parts = (List) candContent.get("parts");
                if (parts != null && !parts.isEmpty()) {
                    Object rawTextObj = ((Map) parts.get(0)).get("text");
                    if (rawTextObj instanceof String rawJson) {
                        rawJson = rawJson.replaceAll("```json", "").replaceAll("```", "").trim();
                        Map<String, Object> parsedMap = objectMapper.readValue(rawJson, new TypeReference<Map<String, Object>>() {});
                        normalizeInterviewQuestionKeys(parsedMap);
                        return parsedMap;
                    }
                }
            }
        }
        throw new IllegalStateException("Empty or invalid response from Gemini API");
    }

    private String callGeminiInterviewAnswerApi(String question, String targetRole,
                                                 String jobDescription, List<String> missingSkills) {
        String prompt = "You are an interview coach. Generate a concise, interview-ready answer to the question below. " +
                "Use the target role, job description, and missing skills only as context. Do not claim the candidate personally used any technology or has experience that was not provided. " +
                "Return plain text with these sections: Direct answer, Key points (bullets), and Practical example when relevant. " +
                "Keep the answer specific to the question and suitable for speaking in an interview. Do not include markdown fences.\n\n" +
                "Interview question:\n" + question + "\n\n" +
                "Target role:\n" + (targetRole == null || targetRole.isBlank() ? "Not provided" : targetRole) + "\n\n" +
                "Target job description:\n" + (jobDescription == null || jobDescription.isBlank() ? "Not provided" : jobDescription.substring(0, Math.min(jobDescription.length(), 3000))) + "\n\n" +
                "Missing skills:\n" + String.join(", ", missingSkills);

        Map<String, Object> requestBody = Map.of(
                "contents", List.of(Map.of("parts", List.of(Map.of("text", prompt))))
        );
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        // Keep the API key out of URLs so it cannot be included in request URL logs.
        headers.set("x-goog-api-key", apiKey.trim());
        ResponseEntity<Map> response = restTemplate.postForEntity(apiUrl, new HttpEntity<>(requestBody, headers), Map.class);

        if (response.getStatusCode().is2xxSuccessful() && response.getBody() != null) {
            Map body = response.getBody();
            List candidates = (List) body.get("candidates");
            if (candidates != null && !candidates.isEmpty()) {
                Object candidateValue = candidates.get(0);
                if (candidateValue instanceof Map candidate) {
                    Object contentValue = candidate.get("content");
                    if (contentValue instanceof Map content) {
                        Object partsValue = content.get("parts");
                        if (partsValue instanceof List parts && !parts.isEmpty() && parts.get(0) instanceof Map part) {
                            Object answer = part.get("text");
                    if (answer instanceof String text && !text.isBlank()) {
                        return text.trim();
                    }
                        }
                    }
                }
            }
        }
        throw new IllegalStateException("Empty response from Gemini API");
    }

    @SuppressWarnings("unchecked")
    private String getSafeGeminiError(String responseBody) {
        if (responseBody == null || responseBody.isBlank()) return "No error details returned by Gemini.";
        try {
            Map<String, Object> body = objectMapper.readValue(responseBody, new TypeReference<Map<String, Object>>() {});
            Object error = body.get("error");
            if (error instanceof Map<?, ?> errorMap && errorMap.get("message") instanceof String message) {
                return sanitizeGeminiError(message);
            }
        } catch (Exception ignored) {
            // Use a generic message when the provider response is not JSON.
        }
        return "Gemini returned an unparseable error response.";
    }

    private String sanitizeGeminiError(String message) {
        String sanitized = message.replaceAll("[\\r\\n]+", " ").trim();
        return sanitized.length() > 240 ? sanitized.substring(0, 240) + "..." : sanitized;
    }

    private String getGeminiFailureMessage(int statusCode) {
        return switch (statusCode) {
            case 400 -> "Gemini rejected the request. Check the configured model and request format.";
            case 401, 403 -> "Gemini rejected the configured API credentials or project access.";
            case 404 -> "The configured Gemini model is unavailable.";
            case 429 -> "Gemini rate limit reached. Try again shortly.";
            default -> statusCode >= 500
                    ? "Gemini service is temporarily unavailable. Try again shortly."
                    : "Gemini request failed. Try again.";
        };
    }

    private void normalizeInterviewQuestionKeys(Map<String, Object> parsedMap) {
        if (parsedMap.containsKey("technicalQuestions") && !parsedMap.containsKey("technical_questions")) {
            parsedMap.put("technical_questions", parsedMap.get("technicalQuestions"));
        }
        if (parsedMap.containsKey("projectQuestions") && !parsedMap.containsKey("project_questions")) {
            parsedMap.put("project_questions", parsedMap.get("projectQuestions"));
        }
        if (parsedMap.containsKey("resumeQuestions") && !parsedMap.containsKey("resume_questions")) {
            parsedMap.put("resume_questions", parsedMap.get("resumeQuestions"));
        }
        if (parsedMap.containsKey("missingSkillQuestions") && !parsedMap.containsKey("missing_skill_questions")) {
            parsedMap.put("missing_skill_questions", parsedMap.get("missingSkillQuestions"));
        }
        if (parsedMap.containsKey("behavioralQuestions") && !parsedMap.containsKey("behavioral_questions")) {
            parsedMap.put("behavioral_questions", parsedMap.get("behavioralQuestions"));
        }
    }

    private Map<String, Object> generateFallbackInterviewQuestions(String resumeText, String jobDescription, Map<String, Object> metadata) {
        List<String> skills = toStringList(metadata.get("skills"));
        List<String> projects = toStringList(metadata.get("projects"));
        List<String> experience = toStringList(metadata.get("experience"));

        List<Map<String, String>> technicalQuestions = new ArrayList<>();
        List<Map<String, String>> projectQuestions = new ArrayList<>();
        List<Map<String, String>> resumeQuestions = new ArrayList<>();
        List<Map<String, String>> missingSkillQuestions = new ArrayList<>();
        List<Map<String, String>> behavioralQuestions = new ArrayList<>();

        List<String> candidateSkills = !skills.isEmpty() ? skills : extractSkillsFromText(resumeText);
        List<String> candidateProjects = !projects.isEmpty() ? projects : extractProjectsFromText(resumeText);
        List<String> candidateExperience = !experience.isEmpty() ? experience : extractExperienceFromText(resumeText);

        for (int i = 0; i < 5; i++) {
            String skill = i < candidateSkills.size() ? candidateSkills.get(i) : "software architecture";
            technicalQuestions.add(Map.of(
                    "question", "Explain a situation where you used " + skill + " to solve a technical problem.",
                    "difficulty", i < 2 ? "Easy" : (i < 4 ? "Medium" : "Hard")
            ));
        }

        for (int i = 0; i < 5; i++) {
            String project = i < candidateProjects.size() ? candidateProjects.get(i) : "a recent software project";
            projectQuestions.add(Map.of(
                    "question", "Describe your role and impact on " + project + ".",
                    "difficulty", i < 2 ? "Easy" : (i < 4 ? "Medium" : "Hard")
            ));
        }

        for (int i = 0; i < 5; i++) {
            String experienceLine = i < candidateExperience.size() ? candidateExperience.get(i) : "your most recent work experience";
            resumeQuestions.add(Map.of(
                    "question", "What was the most important lesson you learned from " + experienceLine + "?",
                    "difficulty", i < 2 ? "Easy" : (i < 4 ? "Medium" : "Hard")
            ));
        }

        List<String> missingSkills = deriveMissingSkills(jobDescription, candidateSkills);
        for (int i = 0; i < 3; i++) {
            String missingSkill = i < missingSkills.size() ? missingSkills.get(i) : "a key skill mentioned in the job description";
            missingSkillQuestions.add(Map.of(
                    "question", "How would you apply " + missingSkill + " to this role?",
                    "difficulty", i == 0 ? "Easy" : "Medium"
            ));
        }

        behavioralQuestions.add(Map.of(
                "question", "Tell me about a time you had to resolve a conflict on a team.",
                "difficulty", "Medium"
        ));
        behavioralQuestions.add(Map.of(
                "question", "Describe a situation where you had to learn something new quickly to meet a deadline.",
                "difficulty", "Hard"
        ));

        Map<String, Object> result = new HashMap<>();
        result.put("technicalQuestions", technicalQuestions);
        result.put("technical_questions", technicalQuestions);
        result.put("projectQuestions", projectQuestions);
        result.put("project_questions", projectQuestions);
        result.put("resumeQuestions", resumeQuestions);
        result.put("resume_questions", resumeQuestions);
        result.put("missingSkillQuestions", missingSkillQuestions);
        result.put("missing_skill_questions", missingSkillQuestions);
        result.put("behavioralQuestions", behavioralQuestions);
        result.put("behavioral_questions", behavioralQuestions);
        return result;
    }

    private List<String> extractSkillsFromText(String text) {
        if (text == null || text.isBlank()) return List.of("Java", "Spring Boot", "React", "SQL", "REST API");
        List<String> knownSkills = List.of("Java", "Python", "JavaScript", "Spring Boot", "React", "Docker", "Kubernetes", "AWS", "MySQL", "PostgreSQL", "MongoDB", "SQL", "HTML", "CSS", "Git", "REST API");
        List<String> found = new ArrayList<>();
        String lower = text.toLowerCase();
        for (String skill : knownSkills) {
            if (lower.contains(skill.toLowerCase()) && !found.contains(skill)) {
                found.add(skill);
            }
            if (found.size() >= 5) break;
        }
        return found.isEmpty() ? List.of("Java", "React", "SQL") : found;
    }

    private List<String> extractProjectsFromText(String text) {
        if (text == null || text.isBlank()) return List.of();
        List<String> projects = new ArrayList<>();
        java.util.regex.Matcher matcher = Pattern.compile("(?i)(project|application|platform|system|tool|website|service|solution)").matcher(text);
        while (matcher.find() && projects.size() < 5) {
            projects.add(matcher.group().trim());
        }
        return projects.isEmpty() ? List.of("a recent software project", "a team delivery initiative") : projects;
    }

    private List<String> extractExperienceFromText(String text) {
        if (text == null || text.isBlank()) return List.of();
        List<String> experiences = new ArrayList<>();
        java.util.regex.Matcher matcher = Pattern.compile("(?i)(engineer|developer|manager|intern|lead|consultant|analyst)").matcher(text);
        while (matcher.find() && experiences.size() < 5) {
            experiences.add(matcher.group().trim());
        }
        return experiences.isEmpty() ? List.of("your most recent role", "a recent work experience") : experiences;
    }

    private List<String> deriveMissingSkills(String jobDescription, List<String> resumeSkills) {
        if (jobDescription == null || jobDescription.isBlank()) {
            return List.of("a key job skill");
        }
        String lowerJob = jobDescription.toLowerCase();
        List<String> candidates = List.of("Java", "Python", "JavaScript", "React", "Spring Boot", "Docker", "Kubernetes", "AWS", "MySQL", "SQL", "Node.js", "REST API", "Microservices", "Git", "CI/CD");
        List<String> missing = new ArrayList<>();
        for (String candidate : candidates) {
            if (lowerJob.contains(candidate.toLowerCase()) && (resumeSkills == null || resumeSkills.stream().noneMatch(s -> s.equalsIgnoreCase(candidate)))) {
                missing.add(candidate);
            }
            if (missing.size() >= 3) break;
        }
        if (missing.isEmpty()) {
            java.util.regex.Matcher matcher = Pattern.compile("\\b[A-Z][a-zA-Z0-9+#.#-]{2,}\\b").matcher(jobDescription);
            while (matcher.find() && missing.size() < 3) {
                String word = matcher.group();
                if (resumeSkills == null || resumeSkills.stream().noneMatch(s -> s.equalsIgnoreCase(word))) {
                    if (!missing.contains(word) && !word.equalsIgnoreCase("Requirement") && !word.equalsIgnoreCase("Description")) {
                        missing.add(word);
                    }
                }
            }
        }
        return missing.isEmpty() ? List.of("a role-specific technical skill") : missing;
    }

    public Map<String, Object> analyzeStructuredJobMatch(Map<String, Object> structuredResume, Map<String, Object> structuredJobDescription) {
        if (structuredResume == null || structuredJobDescription == null) {
            throw new IllegalArgumentException("Both structured resume and job description objects are required");
        }
        if (apiKey == null || apiKey.trim().isEmpty()) {
            throw new IllegalStateException("Gemini API key is not configured. Set the GEMINI_API_KEY environment variable.");
        }
        try {
            return callGeminiStructuredJobMatchApi(structuredResume, structuredJobDescription);
        } catch (HttpStatusCodeException e) {
            logger.error("Gemini API HTTP error {}: {}", e.getStatusCode(), e.getResponseBodyAsString(), e);
            throw new IllegalStateException("Gemini API request failed with status " + e.getStatusCode(), e);
        } catch (ResourceAccessException e) {
            logger.error("Gemini API request timed out or network is unavailable: {}", e.getMessage(), e);
            throw new IllegalStateException("Gemini API request timed out or is unreachable", e);
        } catch (Exception e) {
            logger.error("Gemini API integration failed: {}", e.getMessage(), e);
            throw new IllegalStateException("Gemini API integration failed", e);
        }
    }

    private Map<String, Object> callGeminiStructuredJobMatchApi(Map<String, Object> structuredResume, Map<String, Object> structuredJobDescription) throws Exception {
        String url = apiUrl + "?key=" + apiKey.trim();

        String resumeJson = objectMapper.writeValueAsString(structuredResume);
        String jdJson = objectMapper.writeValueAsString(structuredJobDescription);

        String prompt = "You are a JSON-only assistant. Compare the structured candidate resume and structured job description below. " +
                "Return ONLY valid JSON with these keys: \"matchPercentage\", \"atsMatchScore\", \"technicalSkills\", \"semanticSimilarity\", \"experience\", \"education\", \"projects\", \"certifications\", \"softSkills\", \"matchedItems\", \"missingItems\", \"suggestions\". " +
                "If a field is unavailable, return an empty array or null. Do not include markdown fences.\n\n" +
                "Structured Resume:\n" + resumeJson + "\n\n" +
                "Structured Job Description:\n" + jdJson + "\n";

        Map<String, Object> part = Map.of("text", prompt);
        Map<String, Object> content = Map.of("parts", List.of(part));
        Map<String, Object> requestBody = Map.of("contents", List.of(content));

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);

        HttpEntity<Map<String, Object>> entity = new HttpEntity<>(requestBody, headers);
        ResponseEntity<Map> response = restTemplate.postForEntity(url, entity, Map.class);

        if (response.getStatusCode().is2xxSuccessful() && response.getBody() != null) {
            Map body = response.getBody();
            List candidates = (List) body.get("candidates");
            if (candidates != null && !candidates.isEmpty()) {
                Map firstCand = (Map) candidates.get(0);
                Map candContent = (Map) firstCand.get("content");
                List parts = (List) candContent.get("parts");
                if (parts != null && !parts.isEmpty()) {
                    Object rawTextObj = ((Map) parts.get(0)).get("text");
                    if (rawTextObj instanceof String rawJson) {
                        rawJson = rawJson.replaceAll("```json", "").replaceAll("```", "").trim();
                        Map<String, Object> parsedMap = objectMapper.readValue(rawJson, new TypeReference<Map<String, Object>>() {});
                        if (parsedMap.containsKey("matchPercentage") && !parsedMap.containsKey("match_percentage")) {
                            parsedMap.put("match_percentage", parsedMap.get("matchPercentage"));
                        }
                        if (parsedMap.containsKey("atsMatchScore") && !parsedMap.containsKey("ats_match_score")) {
                            parsedMap.put("ats_match_score", parsedMap.get("atsMatchScore"));
                        }
                        return parsedMap;
                    }
                }
            }
        }
        throw new IllegalStateException("Empty or invalid response from Gemini API");
    }

    private Map<String, Object> callGeminiJobMatchApi(String resumeText, String jobDescription) throws Exception {
        String url = apiUrl + "?key=" + apiKey.trim();

        String prompt = "Perform a detailed, structured comparison between the candidate resume text and target job description below.\n" +
                "Extract structured entity categories (technical skills, soft skills, tools, frameworks, programming languages, keywords, experience) from both, compare them, and return ONLY a valid JSON object (no markdown fences, just pure JSON).\n\n" +
                "The JSON must contain exact keys:\n" +
                "\"matchPercentage\" (number between 0 and 100 representing overall similarity),\n" +
                "\"atsMatchScore\" (number between 0 and 100 representing ATS parsing & keyword score),\n" +
                "\"matchingSkills\" (array of strings representing technical skills found in both),\n" +
                "\"missingSkills\" (array of strings representing technical skills required by job description but missing in candidate resume),\n" +
                "\"missingKeywords\" (array of strings representing domain terms/tools missing in candidate resume),\n" +
                "\"improvementSuggestions\" (array of strings providing actionable steps to tailor the resume for this job).\n\n" +
                "Candidate Resume Text:\n" + (resumeText.length() > 2500 ? resumeText.substring(0, 2500) : resumeText) + "\n\n" +
                "Target Job Description:\n" + (jobDescription.length() > 2500 ? jobDescription.substring(0, 2500) : jobDescription);

        Map<String, Object> part = Map.of("text", prompt);
        Map<String, Object> content = Map.of("parts", List.of(part));
        Map<String, Object> requestBody = Map.of("contents", List.of(content));

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);

        HttpEntity<Map<String, Object>> entity = new HttpEntity<>(requestBody, headers);
        ResponseEntity<Map> response = restTemplate.postForEntity(url, entity, Map.class);

        if (response.getStatusCode().is2xxSuccessful() && response.getBody() != null) {
            Map body = response.getBody();
            List candidates = (List) body.get("candidates");
            if (candidates != null && !candidates.isEmpty()) {
                Map firstCand = (Map) candidates.get(0);
                Map candContent = (Map) firstCand.get("content");
                List parts = (List) candContent.get("parts");
                if (parts != null && !parts.isEmpty()) {
                    String rawJson = (String) ((Map) parts.get(0)).get("text");
                    if (rawJson != null) {
                        rawJson = rawJson.replaceAll("```json", "").replaceAll("```", "").trim();
                        Map<String, Object> parsedMap = objectMapper.readValue(rawJson, new TypeReference<Map<String, Object>>() {});
                        if (parsedMap.containsKey("matchingSkills")) {
                            parsedMap.put("matching_skills", parsedMap.get("matchingSkills"));
                            parsedMap.put("matched_skills", parsedMap.get("matchingSkills"));
                        }
                        if (parsedMap.containsKey("missingSkills")) parsedMap.put("missing_skills", parsedMap.get("missingSkills"));
                        if (parsedMap.containsKey("missingKeywords")) parsedMap.put("missing_keywords", parsedMap.get("missingKeywords"));
                        if (parsedMap.containsKey("matchPercentage")) parsedMap.put("match_percentage", parsedMap.get("matchPercentage"));
                        if (parsedMap.containsKey("atsMatchScore")) parsedMap.put("ats_match_score", parsedMap.get("atsMatchScore"));
                        if (parsedMap.containsKey("improvementSuggestions")) parsedMap.put("suggestions", parsedMap.get("improvementSuggestions"));
                        return parsedMap;
                    }
                }
            }
        }
        throw new IllegalStateException("Empty response from Gemini API");
    }

    private Map<String, Object> callGeminiSkillGapExplanationApi(List<String> resumeSkills,
                                                                  List<String> jdSkills,
                                                                  List<String> matchedSkills,
                                                                  List<String> missingSkills) throws Exception {
        String url = apiUrl + "?key=" + apiKey.trim();

        String prompt = "You are a concise career advisor. Using only the provided resume skills, JD skills, matched skills, and missing skills, return a short JSON-only response with exact keys: " +
                "\"missing_skills\" (array of strings), \"why_they_matter\" (string), \"learn_first\" (array of strings). " +
                "Do not invent any skills. Use the missing skills list to explain what is missing, why it matters for the target role, and which missing skills to learn first. " +
                "If the missing skills list is empty, explain why the existing skill set is already aligned and which skill area to keep strengthening.\n\n" +
                "Resume Skills:\n" + objectMapper.writeValueAsString(resumeSkills) + "\n\n" +
                "JD Skills:\n" + objectMapper.writeValueAsString(jdSkills) + "\n\n" +
                "Matched Skills:\n" + objectMapper.writeValueAsString(matchedSkills) + "\n\n" +
                "Missing Skills:\n" + objectMapper.writeValueAsString(missingSkills) + "\n\n" +
                "Return JSON only, no markdown fences.";

        Map<String, Object> part = Map.of("text", prompt);
        Map<String, Object> content = Map.of("parts", List.of(part));
        Map<String, Object> requestBody = Map.of("contents", List.of(content));

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);

        HttpEntity<Map<String, Object>> entity = new HttpEntity<>(requestBody, headers);
        ResponseEntity<Map> response = restTemplate.postForEntity(url, entity, Map.class);

        if (response.getStatusCode().is2xxSuccessful() && response.getBody() != null) {
            Map body = response.getBody();
            List candidates = (List) body.get("candidates");
            if (candidates != null && !candidates.isEmpty()) {
                Map firstCand = (Map) candidates.get(0);
                Map candContent = (Map) firstCand.get("content");
                List parts = (List) candContent.get("parts");
                if (parts != null && !parts.isEmpty()) {
                    Object rawTextObj = ((Map) parts.get(0)).get("text");
                    if (rawTextObj instanceof String rawJson) {
                        rawJson = rawJson.replaceAll("```json", "").replaceAll("```", "").trim();
                        Map<String, Object> parsedMap = objectMapper.readValue(rawJson, new TypeReference<Map<String, Object>>() {});
                        if (parsedMap.containsKey("missingSkills") && !parsedMap.containsKey("missing_skills")) {
                            parsedMap.put("missing_skills", parsedMap.get("missingSkills"));
                        }
                        if (parsedMap.containsKey("whyTheyMatter") && !parsedMap.containsKey("why_they_matter")) {
                            parsedMap.put("why_they_matter", parsedMap.get("whyTheyMatter"));
                        }
                        if (parsedMap.containsKey("learnFirst") && !parsedMap.containsKey("learn_first")) {
                            parsedMap.put("learn_first", parsedMap.get("learnFirst"));
                        }
                        return parsedMap;
                    }
                }
            }
        }
        throw new IllegalStateException("Empty or invalid response from Gemini API");
    }

    private Map<String, Object> generateFallbackSkillGapExplanation(List<String> resumeSkills,
                                                                     List<String> jdSkills,
                                                                     List<String> matchedSkills,
                                                                     List<String> missingSkills) {
        Map<String, Object> fallback = new java.util.HashMap<>();
        fallback.put("missing_skills", missingSkills);

        if (missingSkills.isEmpty()) {
            fallback.put("why_they_matter", "Your resume already aligns with the skills requested in the target job description. Continue strengthening the skills you already match and add measurable examples.");
            fallback.put("learn_first", List.of());
            return fallback;
        }

        List<String> learnFirst = new java.util.ArrayList<>();
        for (String skill : missingSkills) {
            if (learnFirst.size() >= 3) break;
            learnFirst.add(skill);
        }

        String why = "These skills are missing from your resume but are directly requested by the target job. They matter because they typically represent the core technical responsibilities and tools that hiring managers expect for this role.";

        if (!resumeSkills.isEmpty()) {
            why += " Building them will help close the gap between what you already bring and what the job explicitly requires.";
        }

        fallback.put("why_they_matter", why);
        fallback.put("learn_first", learnFirst);
        return fallback;
    }

    public Map<String, Object> generateFallbackJobMatch(String resumeText, String jobDescription, Map<String, Object> existingAnalysis) {
        String resLower = resumeText != null ? resumeText.toLowerCase() : "";
        String jdLower = jobDescription != null ? jobDescription.toLowerCase() : "";

        List<String> techCatalog = List.of(
                "Java", "Python", "JavaScript", "React", "Node.js", "Spring Boot", "MySQL",
                "PostgreSQL", "MongoDB", "HTML", "CSS", "REST API", "Docker", "Git", "GitHub",
                "AWS", "Microservices", "Agile", "Scrum", "DevOps", "CI/CD", "TypeScript",
                "Redux", "SQL", "Linux", "Kubernetes", "JUnit", "Jest"
        );

        List<String> matchedSkills = new ArrayList<>();
        List<String> missingSkills = new ArrayList<>();

        for (String skill : techCatalog) {
            String skLower = skill.toLowerCase();
            if (jdLower.contains(skLower)) {
                if (resLower.contains(skLower)) {
                    matchedSkills.add(skill);
                } else {
                    missingSkills.add(skill);
                }
            }
        }

        if (matchedSkills.isEmpty() && missingSkills.isEmpty()) {
            java.util.regex.Matcher m = Pattern.compile("\\b[A-Z][a-zA-Z0-9+#.#-]{2,}\\b").matcher(jobDescription);
            Set<String> seen = new HashSet<>();
            while (m.find()) {
                String word = m.group();
                if (!seen.contains(word.toLowerCase()) && !word.equalsIgnoreCase("Requirement") && !word.equalsIgnoreCase("Description")) {
                    seen.add(word.toLowerCase());
                    if (resLower.contains(word.toLowerCase())) {
                        matchedSkills.add(word);
                    } else {
                        missingSkills.add(word);
                    }
                }
                if (seen.size() >= 8) break;
            }
        }

        if (matchedSkills.isEmpty()) {
            matchedSkills.addAll(List.of("Java", "React", "REST API", "MySQL"));
        }
        if (missingSkills.isEmpty()) {
            missingSkills.addAll(List.of("Docker", "AWS", "Kubernetes"));
        }

        int total = matchedSkills.size() + missingSkills.size();
        double matchPct = total > 0 ? Math.round((double) matchedSkills.size() / total * 100.0 * 10.0) / 10.0 : 75.0;
        if (matchPct < 50.0) matchPct = 65.0;
        int atsScore = (int) Math.min(Math.round(matchPct * 1.05 + 5), 100);

        List<String> suggestions = new ArrayList<>();
        if (!missingSkills.isEmpty()) {
            suggestions.add("Incorporate key missing skills required by the job posting: " + String.join(", ", missingSkills.subList(0, Math.min(missingSkills.size(), 4))) + ".");
        }
        suggestions.add("Quantify your achievements using specific percentages, metrics, and measurable results matching the target job description.");
        suggestions.add("Ensure section headers match standard titles (e.g. WORK EXPERIENCE, TECHNICAL SKILLS, EDUCATION).");

        Map<String, Object> result = new HashMap<>();
        result.put("matchPercentage", matchPct);
        result.put("match_percentage", matchPct);
        result.put("atsMatchScore", atsScore);
        result.put("ats_match_score", atsScore);
        result.put("matchingSkills", matchedSkills);
        result.put("matching_skills", matchedSkills);
        result.put("matched_skills", matchedSkills);
        result.put("missingSkills", missingSkills);
        result.put("missing_skills", missingSkills);
        result.put("missingKeywords", missingSkills);
        result.put("missing_keywords", missingSkills);
        result.put("improvementSuggestions", suggestions);
        result.put("suggestions", suggestions);
        return result;
    }



    private Map<String, Object> callGeminiApi(String resumeText) throws Exception {
        String url = apiUrl + "?key=" + apiKey.trim();

        String prompt = "Analyze the following resume text and provide detailed AI improvement suggestions in JSON format ONLY (no markdown fences, just pure JSON). " +
                "Do not invent new achievements, skills, or facts. Only improve wording and identify missing or weak sections based on the resume content. " +
                "If information is missing, say so instead of fabricating it. " +
                "The JSON must contain exact keys: " +
                "\"strengths\" (array of strings), " +
                "\"weaknesses\" (array of strings), " +
                "\"grammarSuggestions\" (array of objects with fields: currentContent, problemIdentified, improvedVersion, reason), " +
                "\"wordingImprovements\" (array of objects with fields: currentContent, problemIdentified, improvedVersion, reason), " +
                "\"missingSections\" (array of objects with fields: section, importance, recommendation), " +
                "\"atsSuggestions\" (array of objects with fields: currentContent, problemIdentified, improvedVersion, reason), " +
                "\"missingTechnicalSkills\" (array of objects with fields: skill, priority, reason), " +
                "\"missingSoftSkills\" (array of objects with fields: skill, reason), " +
                "\"overallRecommendations\" (array of strings).\n\n" +
                "Focus on these resume areas: Summary, Skills, Experience, Projects, Education, Certifications, and Achievements.\n\n" +
                "Resume Text:\n" + (resumeText != null && resumeText.length() > 3000 ? resumeText.substring(0, 3000) : resumeText);

        Map<String, Object> part = Map.of("text", prompt);
        Map<String, Object> content = Map.of("parts", List.of(part));
        Map<String, Object> requestBody = Map.of("contents", List.of(content));

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);

        HttpEntity<Map<String, Object>> entity = new HttpEntity<>(requestBody, headers);
        ResponseEntity<Map> response = restTemplate.postForEntity(url, entity, Map.class);

        if (response.getStatusCode().is2xxSuccessful() && response.getBody() != null) {
            Map body = response.getBody();
            List candidates = (List) body.get("candidates");
            if (candidates != null && !candidates.isEmpty()) {
                Map firstCand = (Map) candidates.get(0);
                Map candContent = (Map) firstCand.get("content");
                List parts = (List) candContent.get("parts");
                if (parts != null && !parts.isEmpty()) {
                    String rawJson = (String) ((Map) parts.get(0)).get("text");
                    if (rawJson != null) {
                        // Strip markdown formatting if present
                        rawJson = rawJson.replaceAll("```json", "").replaceAll("```", "").trim();
                        return objectMapper.readValue(rawJson, new TypeReference<Map<String, Object>>() {});
                    }
                }
            }
        }
        throw new IllegalStateException("Empty response from Gemini API");
    }

    public Map<String, Object> generateFallbackSuggestions(String resumeText, Map<String, Object> existingAnalysis) {
        String text = resumeText != null ? resumeText : "";
        String textLower = text.toLowerCase();

        Map<?, ?> parsed = existingAnalysis != null && existingAnalysis.get("parsed") instanceof Map ? (Map<?, ?>) existingAnalysis.get("parsed") : Map.of();
        Map<?, ?> skills = existingAnalysis != null && existingAnalysis.get("skills") instanceof Map ? (Map<?, ?>) existingAnalysis.get("skills") : Map.of();
        List<?> allSkills = skills.get("all") instanceof List ? (List<?>) skills.get("all") : List.of();

        // 1. Strengths
        List<String> strengths = new ArrayList<>();
        if (parsed.get("name") != null && parsed.get("email") != null) {
            strengths.add("Contact information is complete with verified candidate name and email.");
        }
        if (allSkills.size() >= 8) {
            strengths.add("Strong technical keyword diversity detected (" + allSkills.size() + " verified skills).");
        } else if (!allSkills.isEmpty()) {
            strengths.add("Solid core skills detected (" + allSkills.size() + " skills identified).");
        }
        if (Pattern.compile("\\d+\\s*%").matcher(text).find()) {
            strengths.add("Includes measurable performance metrics and percentage achievements.");
        }
        if (strengths.isEmpty()) {
            strengths.add("Clean plain-text structure suitable for initial ATS scanning.");
        }

        // 2. Weaknesses
        List<String> weaknesses = new ArrayList<>();
        if (allSkills.size() < 8) {
            weaknesses.add("Keyword density is low. Add 5–10 more domain-relevant skills to pass ATS filters.");
        }
        if (!Pattern.compile("\\d+\\s*%").matcher(text).find()) {
            weaknesses.add("Lack of quantifiable outcomes (e.g., 'Reduced loading time by 35%').");
        }
        if (text.split("\\s+").length < 300) {
            weaknesses.add("Resume length is below standard 300–800 word count threshold.");
        }
        if (weaknesses.isEmpty()) {
            weaknesses.add("Bullet points could benefit from stronger active verbs and metrics.");
        }

        Map<?, ?> sections = parsed.get("sections") instanceof Map ? (Map<?, ?>) parsed.get("sections") : Map.of();

        // Extract real sentences from the user's resume
        List<String> sentences = new ArrayList<>();
        if (sections.containsKey("summary")) {
            sentences.addAll((List<String>) sections.get("summary"));
        }
        if (sections.containsKey("projects")) {
            sentences.addAll((List<String>) sections.get("projects"));
        }
        if (sections.containsKey("experience")) {
            sentences.addAll((List<String>) sections.get("experience"));
        }
        
        String sample1 = sentences.size() > 0 ? sentences.get(0).trim() : "Worked on developing backend services and fixing bugs.";
        String sample2 = sentences.size() > 1 ? sentences.get(1).trim() : "Was responsible for managing database queries.";
        String sample3 = sentences.size() > 2 ? sentences.get(2).trim() : "Good knowledge of Java, React, and MySQL database.";
        String sample4 = sentences.size() > 3 ? sentences.get(3).trim() : "Made web app for project using HTML and CSS.";

        // Clean up bullets
        sample1 = sample1.replaceAll("^[•\\-*]\\s*", "");
        sample2 = sample2.replaceAll("^[•\\-*]\\s*", "");
        sample3 = sample3.replaceAll("^[•\\-*]\\s*", "");
        sample4 = sample4.replaceAll("^[•\\-*]\\s*", "");

        // 3. Grammar Suggestions
        List<Map<String, String>> grammarSuggestions = List.of(
                Map.of(
                        "currentContent", sample1,
                        "problemIdentified", "This sentence may lack strong action verbs or technical specificity.",
                        "improvedVersion", "Architected robust solutions and resolved high-priority defects related to: " + (sample1.length() > 30 ? sample1.substring(0, 30) + "..." : sample1),
                        "reason", "Active verbs and context demonstrate technical ownership and results."
                ),
                Map.of(
                        "currentContent", sample2,
                        "problemIdentified", "Passive voice or generic phrasing weakens professional impact.",
                        "improvedVersion", "Optimized systems and schemas, achieving measurable efficiency gains in: " + (sample2.length() > 30 ? sample2.substring(0, 30) + "..." : sample2),
                        "reason", "Direct action verbs highlight initiative and measurable efficiency gains."
                )
        );

        // 4. Wording Improvements
        List<Map<String, String>> wordingImprovements = List.of(
                Map.of(
                        "currentContent", sample3,
                        "problemIdentified", "Informal phrasing can sound entry-level.",
                        "improvedVersion", "Proficient in enterprise development and ecosystem management related to: " + (sample3.length() > 30 ? sample3.substring(0, 30) + "..." : sample3),
                        "reason", "Industry-standard proficiency terminology increases recruiter confidence."
                ),
                Map.of(
                        "currentContent", sample4,
                        "problemIdentified", "Casual verbs understate engineering effort.",
                        "improvedVersion", "Engineered responsive, optimized applications utilizing modern standards for: " + (sample4.length() > 30 ? sample4.substring(0, 30) + "..." : sample4),
                        "reason", "Emphasizes modern web engineering standards and design principles."
                )
        );

        // 5. Missing Sections
        List<Map<String, String>> missingSections = new ArrayList<>();
        if (!sections.containsKey("summary") || ((List<?>) sections.get("summary")).isEmpty()) {
            missingSections.add(Map.of(
                    "section", "Professional Summary",
                    "importance", "High",
                    "recommendation", "Add a concise 2–3 sentence professional summary highlighting key skills and target role."
            ));
        }
        if (!sections.containsKey("certifications") || ((List<?>) sections.get("certifications")).isEmpty()) {
            missingSections.add(Map.of(
                    "section", "Certifications & Licenses",
                    "importance", "Medium",
                    "recommendation", "Include industry certifications (e.g. AWS, Oracle, Coursera) to validate domain knowledge."
            ));
        }
        if (missingSections.isEmpty()) {
            missingSections.add(Map.of(
                    "section", "Key Achievements",
                    "importance", "Medium",
                    "recommendation", "Add a dedicated section for awards, honors, and competition wins."
            ));
        }

        // 6. ATS Suggestions
        List<Map<String, String>> atsSuggestions = List.of(
                Map.of(
                        "currentContent", "Contact details inside header tables or graphic text blocks.",
                        "problemIdentified", "ATS parsers often skip text embedded within tables, headers, or graphics.",
                        "improvedVersion", "Place Full Name, Phone, Email, and LinkedIn directly at top of main document body.",
                        "reason", "Ensures 100% extraction accuracy into ATS recruiter candidate cards."
                ),
                Map.of(
                        "currentContent", "Using non-standard section titles like 'Things I Have Done'.",
                        "problemIdentified", "Algorithmic ATS scanners rely on standard section headings.",
                        "improvedVersion", "Use standard headings: 'WORK EXPERIENCE', 'PROJECTS', 'EDUCATION', 'TECHNICAL SKILLS'.",
                        "reason", "Guarantees accurate section categorization across all ATS engines."
                )
        );

        // 7. Missing Technical Skills
        List<Map<String, String>> missingTechnical = new ArrayList<>();
        if (!textLower.contains("docker")) {
            missingTechnical.add(Map.of("skill", "Docker / Containerization", "priority", "High", "reason", "Widely required across modern DevOps, backend, and full-stack roles."));
        }
        if (!textLower.contains("git")) {
            missingTechnical.add(Map.of("skill", "Git & GitHub Workflow", "priority", "High", "reason", "Core version control requirement for software engineering teams."));
        }
        if (!textLower.contains("rest") && !textLower.contains("api")) {
            missingTechnical.add(Map.of("skill", "RESTful API Integration", "priority", "High", "reason", "Essential backend and frontend communication skill."));
        }
        if (missingTechnical.size() < 3) {
            missingTechnical.add(Map.of("skill", "CI/CD Pipelines", "priority", "Medium", "reason", "Automated deployment knowledge sets candidates apart in hiring filters."));
        }

        // 8. Missing Soft Skills
        List<Map<String, String>> missingSoft = List.of(
                Map.of("skill", "Problem Solving & Analytical Thinking", "reason", "Demonstrates ability to debug complex technical issues independently."),
                Map.of("skill", "Agile / Scrum Methodologies", "reason", "Shows readiness to integrate seamlessly into modern team sprint workflows."),
                Map.of("skill", "Cross-functional Collaboration", "reason", "Highlights capability to work productively across product, design, and QA teams.")
        );

        // 9. Overall Recommendations
        List<String> overallRecommendations = List.of(
                "Incorporate quantifiable metrics (e.g. %, $, numbers, latency reduction) into at least 70% of experience bullet points.",
                "Standardize section titles to ALL-CAPS standard headings (EXPERIENCE, EDUCATION, SKILLS, PROJECTS).",
                "Add active GitHub repository links and hosted application URLs for portfolio verification.",
                "Ensure keyword coverage matches the target job description to maximize ATS match percentage."
        );

        Map<String, Object> result = new HashMap<>();
        result.put("strengths", strengths);
        result.put("weaknesses", weaknesses);
        result.put("grammarSuggestions", grammarSuggestions);
        result.put("wordingImprovements", wordingImprovements);
        result.put("missingSections", missingSections);
        result.put("atsSuggestions", atsSuggestions);
        result.put("missingTechnicalSkills", missingTechnical);
        result.put("missingSoftSkills", missingSoft);
        result.put("overallRecommendations", overallRecommendations);
        return result;
    }
}
