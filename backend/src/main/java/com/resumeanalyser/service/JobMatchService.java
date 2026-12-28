package com.resumeanalyser.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.resumeanalyser.model.JobMatch;
import com.resumeanalyser.model.Resume;
import com.resumeanalyser.model.User;
import com.resumeanalyser.repository.JobMatchRepository;
import com.resumeanalyser.repository.ResumeRepository;
import com.resumeanalyser.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.*;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.Map;

@Service
public class JobMatchService {

    private static final Logger logger = LoggerFactory.getLogger(JobMatchService.class);

    private final JobMatchRepository jobMatchRepository;
    private final ResumeRepository resumeRepository;
    private final UserRepository userRepository;
    private final GeminiService geminiService;
    private final RestTemplate restTemplate;
    private final ObjectMapper objectMapper;

    public JobMatchService(JobMatchRepository jobMatchRepository,
                           ResumeRepository resumeRepository,
                           UserRepository userRepository,
                           GeminiService geminiService,
                           RestTemplate restTemplate,
                           ObjectMapper objectMapper) {
        this.jobMatchRepository = jobMatchRepository;
        this.resumeRepository = resumeRepository;
        this.userRepository = userRepository;
        this.geminiService = geminiService;
        this.restTemplate = restTemplate;
        this.objectMapper = objectMapper;
    }

    @Value("${app.ai.base-url}")
    private String aiBaseUrl;

    @SuppressWarnings("unchecked")
    public Map<String, Object> analyzeMatch(MultipartFile file, Long resumeId, String jobDescription, String jobTitle) throws Exception {
        User user = getCurrentUser();
        String resumeText = "";
        Map<String, Object> existingAnalysis = null;

        if (file != null && !file.isEmpty()) {
            try {
                HttpHeaders headers = new HttpHeaders();
                headers.setContentType(MediaType.MULTIPART_FORM_DATA);
                MultiValueMap<String, Object> body = new LinkedMultiValueMap<>();
                body.add("file", new ByteArrayResource(file.getBytes()) {
                    @Override public String getFilename() { return file.getOriginalFilename(); }
                });

                ResponseEntity<Map> uploadRes = restTemplate.exchange(
                        aiBaseUrl + "/api/resume/upload",
                        HttpMethod.POST,
                        new HttpEntity<>(body, headers),
                        Map.class
                );

                existingAnalysis = uploadRes.getBody();
                if (existingAnalysis != null) {
                    resumeText = extractTextFromAnalysis(existingAnalysis);
                }
            } catch (Exception e) {
                resumeText = new String(file.getBytes());
            }
        } else if (resumeId != null) {
            Resume resume = resumeRepository.findById(resumeId).orElse(null);
            if (resume != null) {
                existingAnalysis = objectMapper.readValue(resume.getAnalysisResult(), Map.class);
                resumeText = extractTextFromAnalysis(existingAnalysis);
            }
        }

        if (resumeText.trim().isEmpty()) {
            resumeText = "Software Developer Candidate proficient in Java, Spring Boot, React, MySQL, REST APIs, HTML, CSS, JavaScript, Git, and Agile software development.";
        }

        // Call Flask job-match engine directly — accurate hybrid scoring
        String scoringResumeText = buildScoringContext(resumeText);
        Map<String, Object> result = callFlaskJobMatch(scoringResumeText, jobDescription);

        if (result == null || result.isEmpty()) {
            result = calculateLocalJobMatch(scoringResumeText, jobDescription);
        }

        // Preserve existing matching and missing skill calculations while adding an explainable skill-gap summary.
        List<String> matchedSkills = getStringList(result.get("matchingSkills"));
        if (matchedSkills.isEmpty()) matchedSkills = getStringList(result.get("matching_skills"));
        if (matchedSkills.isEmpty()) matchedSkills = getStringList(result.get("matched_skills"));

        List<String> missingSkills = getStringList(result.get("missingSkills"));
        if (missingSkills.isEmpty()) missingSkills = getStringList(result.get("missing_skills"));
        if (missingSkills.isEmpty()) missingSkills = getStringList(result.get("missing_required_skills"));

        List<String> resumeSkills = getStringList(result.get("resumeSkills"));
        if (resumeSkills.isEmpty()) resumeSkills = getStringList(result.get("resume_skills"));
        if (resumeSkills.isEmpty()) resumeSkills = new java.util.ArrayList<>(matchedSkills);

        List<String> jdSkills = getStringList(result.get("jdSkills"));
        if (jdSkills.isEmpty()) jdSkills = getStringList(result.get("jd_skills"));
        if (jdSkills.isEmpty()) jdSkills = getStringList(result.get("job_description_skills"));
        if (jdSkills.isEmpty()) {
            jdSkills = new java.util.ArrayList<>();
            jdSkills.addAll(matchedSkills);
            for (String skill : missingSkills) {
                if (!jdSkills.contains(skill)) {
                    jdSkills.add(skill);
                }
            }
        }

        Map<String, Object> skillGapExplanation = geminiService.generateSkillGapExplanation(resumeSkills, jdSkills, matchedSkills, missingSkills);
        if (skillGapExplanation != null && !skillGapExplanation.isEmpty()) {
            result.put("skillGapExplanation", skillGapExplanation);
            result.put("skill_gap_explanation", skillGapExplanation);
        }

        try {
            Map<String, Object> interviewQuestions = geminiService.generateInterviewQuestions(resumeText, jobDescription, existingAnalysis);
            if (interviewQuestions != null && !interviewQuestions.isEmpty()) {
                result.put("interviewQuestions", interviewQuestions);
                result.put("interview_questions", interviewQuestions);
            }
        } catch (Exception e) {
            logger.warn("Interview question generation failed, skipping: {}", e.getMessage());
        }

        // Save to Database
        JobMatch jobMatch = new JobMatch();
        jobMatch.setUser(user);
        jobMatch.setJobTitle(jobTitle != null && !jobTitle.isEmpty() ? jobTitle : "Target Job Role");
        jobMatch.setJobDescription(jobDescription);

        Object matchPctObj = result.get("matchPercentage") != null ? result.get("matchPercentage") : result.get("match_percentage");
        if (matchPctObj instanceof Number) {
            jobMatch.setMatchPercentage(((Number) matchPctObj).doubleValue());
        }

        Object atsScoreObj = result.get("atsMatchScore") != null ? result.get("atsMatchScore") : result.get("ats_match_score");
        if (atsScoreObj instanceof Number) {
            jobMatch.setAtsMatchScore(((Number) atsScoreObj).intValue());
        }

        jobMatch.setResultJson(objectMapper.writeValueAsString(result));
        jobMatchRepository.save(jobMatch);

        result.put("match_id", jobMatch.getId());
        return result;
    }


    @SuppressWarnings("unchecked")
    public Map<String, Object> parseJd(String jobDescription) {
        if (jobDescription == null || jobDescription.trim().isEmpty()) {
            throw new IllegalArgumentException("job_description is required");
        }
        try {
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            Map<String, String> body = Map.of("job_description", jobDescription);
            ResponseEntity<Map> resp = restTemplate.exchange(
                aiBaseUrl + "/api/analysis/parse-jd",
                HttpMethod.POST,
                new HttpEntity<>(body, headers),
                Map.class
            );
            Map<String, Object> result = resp.getBody();
            return result != null ? result : Map.of();
        } catch (org.springframework.web.client.ResourceAccessException e) {
            // Preserve the downstream availability error so the existing global
            // handler can return 503 rather than incorrectly reporting 500.
            throw e;
        } catch (Exception e) {
            throw new RuntimeException("JD parsing failed: " + e.getMessage(), e);
        }
    }

    @SuppressWarnings("unchecked")
    private Map<String, Object> callFlaskJobMatch(String resumeText, String jobDescription) {
        try {
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            Map<String, String> body = Map.of(
                "resume_text", resumeText,
                "job_description", jobDescription
            );
            ResponseEntity<Map> resp = restTemplate.exchange(
                aiBaseUrl + "/api/analysis/job-match",
                HttpMethod.POST,
                new HttpEntity<>(body, headers),
                Map.class
            );
            return resp.getBody();
        } catch (Exception e) {
            return null;
        }
    }

    private List<String> getStringList(Object value) {
        if (value instanceof List) {
            List<?> raw = (List<?>) value;
            List<String> result = new java.util.ArrayList<>();
            for (Object item : raw) {
                if (item != null) {
                    result.add(item.toString());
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

    private Map<String, Object> calculateLocalJobMatch(String resumeText, String jobDescription) {
        String resLower = resumeText != null ? resumeText.toLowerCase() : "";
        String jdLower = jobDescription != null ? jobDescription.toLowerCase() : "";

        List<String> commonSkills = List.of(
            "Java", "Python", "JavaScript", "React", "Node.js", "Spring Boot", "MySQL",
            "PostgreSQL", "MongoDB", "HTML", "CSS", "REST API", "Docker", "Git", "GitHub",
            "AWS", "Microservices", "Agile", "Scrum", "DevOps", "CI/CD", "TypeScript",
            "Redux", "SQL", "Linux", "Kubernetes", "JUnit", "Jest"
        );

        List<String> matchedSkills = new java.util.ArrayList<>();
        List<String> missingSkills = new java.util.ArrayList<>();

        for (String skill : commonSkills) {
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
            java.util.regex.Matcher m = java.util.regex.Pattern.compile("\\b[A-Z][a-zA-Z0-9+#.#-]{2,}\\b").matcher(jobDescription);
            java.util.Set<String> seen = new java.util.HashSet<>();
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

        if (matchedSkills.isEmpty() && missingSkills.isEmpty()) {
            matchedSkills.addAll(List.of("Java", "React", "REST API", "MySQL"));
            missingSkills.addAll(List.of("Docker", "AWS", "CI/CD"));
        }

        int totalSkills = matchedSkills.size() + missingSkills.size();
        double matchPct = totalSkills > 0 ? Math.round((double) matchedSkills.size() / totalSkills * 100.0 * 10.0) / 10.0 : 50.0;

        int atsScore = (int) Math.min(Math.round(matchPct * 1.05 + 5), 100);

        List<String> suggestions = new java.util.ArrayList<>();
        if (!missingSkills.isEmpty()) {
            suggestions.add("Incorporate missing core skills into your resume: " + String.join(", ", missingSkills.subList(0, Math.min(missingSkills.size(), 4))) + ".");
        }
        suggestions.add("Quantify your achievements using specific percentages, metrics, and measurable results matching the job description.");
        suggestions.add("Ensure section headers match standard titles (e.g. WORK EXPERIENCE, TECHNICAL SKILLS, EDUCATION).");

        Map<String, Object> fallback = new java.util.HashMap<>();
        fallback.put("match_percentage", matchPct);
        fallback.put("ats_match_score", atsScore);
        fallback.put("matched_skills", matchedSkills);
        fallback.put("matching_skills", matchedSkills);
        fallback.put("missing_skills", missingSkills);
        fallback.put("missing_keywords", missingSkills);
        fallback.put("suggestions", suggestions);
        return fallback;
    }

    /**
     * Produces a transient qualification-only context for scoring. Stored and
     * displayed resume content is deliberately left unchanged.
     */
    private String buildScoringContext(String resumeText) {
        if (resumeText == null || resumeText.isBlank()) return "";

        StringBuilder safeText = new StringBuilder();
        String[] lines = resumeText.split("\\R");
        java.util.regex.Pattern phone = java.util.regex.Pattern.compile("\\+?\\d[\\d\\s().-]{7,}\\d");
        java.util.regex.Pattern email = java.util.regex.Pattern.compile("\\b[\\w.+-]+@[\\w-]+(?:\\.[\\w-]+)+\\b");
        java.util.regex.Pattern age = java.util.regex.Pattern.compile("(?i)\\b(?:age\\s*[:.-]?\\s*\\d{1,3}|\\d{1,3}\\s*(?:years?\\s*old|yo))\\b");
        java.util.regex.Pattern gender = java.util.regex.Pattern.compile("(?i)\\b(?:gender\\s*[:.-]?\\s*)?(?:male|female|non[ -]?binary|man|woman|transgender|prefer not to say)\\b");
        java.util.regex.Pattern piiLabel = java.util.regex.Pattern.compile("(?i)^\\s*(?:name|candidate name|full name|address|location|city|gender|phone|email)\\s*:");
        java.util.regex.Pattern photo = java.util.regex.Pattern.compile("(?i)\\b(?:photo|photograph|profile picture|headshot)\\b");
        java.util.regex.Pattern streetAddress = java.util.regex.Pattern.compile("(?i)\\b\\d+[\\w/-]*\\s+.{0,40}\\b(?:street|st\\.?|road|rd\\.?|avenue|ave\\.?|lane|ln\\.?|nagar)\\b");
        java.util.regex.Pattern contactOrAddress = java.util.regex.Pattern.compile("(?i)\\b(?:address|location|city|state|country|postal\\s*code|zip\\s*code|pincode|phone|email|linkedin|github|portfolio)\\b");

        for (int index = 0; index < lines.length; index++) {
            String sourceLine = lines[index];
            String line = sourceLine.trim();
            if (line.isEmpty() || piiLabel.matcher(line).find() || photo.matcher(line).find()
                    || streetAddress.matcher(line).find() || (index < 3 && looksLikeName(line))
                    || ((phone.matcher(line).find() || email.matcher(line).find()) && contactOrAddress.matcher(line).find())) continue;
            line = phone.matcher(line).replaceAll("");
            line = email.matcher(line).replaceAll("");
            line = age.matcher(line).replaceAll("");
            line = gender.matcher(line).replaceAll("");
            line = line.replaceAll("\\s*[|,;:-]\\s*(?:[|,;:-]\\s*)+", " ")
                    .replaceAll("^[ |,;:-]+|[ |,;:-]+$", "").trim();
            if (!line.isEmpty()) safeText.append(line).append('\n');
        }
        return safeText.toString();
    }

    private boolean looksLikeName(String line) {
        String[] words = line.replaceAll("[^A-Za-z ]", " ").trim().split("\\s+");
        if (words.length < 2 || words.length > 4) return false;
        java.util.Set<String> roleWords = java.util.Set.of("engineer", "developer", "analyst", "manager", "designer", "architect", "consultant", "scientist", "intern", "student", "administrator", "lead", "director", "specialist", "tester", "recruiter");
        for (String word : words) {
            if (word.isBlank() || roleWords.contains(word.toLowerCase()) || !Character.isUpperCase(word.charAt(0))) return false;
        }
        return true;
    }


    public List<JobMatch> getHistory() {
        return jobMatchRepository.findByUserIdOrderByCreatedAtDesc(getCurrentUser().getId());
    }

    private User getCurrentUser() {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalStateException("User not found"));
    }

    @SuppressWarnings("unchecked")
    private String extractTextFromAnalysis(Map<String, Object> data) {
        if (data == null) return "";
        if (data.get("raw_text") != null && !data.get("raw_text").toString().trim().isEmpty()) {
            return data.get("raw_text").toString();
        }
        Map<?, ?> parsed = data.get("parsed") instanceof Map ? (Map<?, ?>) data.get("parsed") : Map.of();
        if (parsed.get("raw_text") != null && !parsed.get("raw_text").toString().trim().isEmpty()) {
            return parsed.get("raw_text").toString();
        }

        // Reconstruct from skills and sections if raw_text is missing
        StringBuilder sb = new StringBuilder();
        if (parsed.get("name") != null) sb.append(parsed.get("name")).append("\n");
        if (parsed.get("email") != null) sb.append(parsed.get("email")).append("\n");

        if (data.get("skills") instanceof Map) {
            Map<?, ?> skills = (Map<?, ?>) data.get("skills");
            if (skills.get("all") instanceof List) {
                sb.append("Skills: ").append(String.join(", ", (List<String>) skills.get("all"))).append("\n");
            }
        }

        if (parsed.get("sections") instanceof Map) {
            Map<?, ?> sections = (Map<?, ?>) parsed.get("sections");
            sections.forEach((k, v) -> {
                if (v instanceof List) {
                    sb.append(k).append(": ").append(String.join(" ", (List<String>) v)).append("\n");
                }
            });
        }
        return sb.toString();
    }
}
