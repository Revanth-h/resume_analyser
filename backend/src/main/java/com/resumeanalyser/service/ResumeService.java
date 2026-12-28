package com.resumeanalyser.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.resumeanalyser.model.Resume;
import com.resumeanalyser.model.User;
import com.resumeanalyser.repository.ResumeRepository;
import com.resumeanalyser.repository.UserRepository;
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
public class ResumeService {

    private final ResumeRepository resumeRepository;
    private final UserRepository userRepository;
    private final RestTemplate restTemplate;
    private final ObjectMapper objectMapper;
    private final GeminiService geminiService;

    public ResumeService(ResumeRepository resumeRepository, UserRepository userRepository,
                         RestTemplate restTemplate, ObjectMapper objectMapper,
                         GeminiService geminiService) {
        this.resumeRepository = resumeRepository;
        this.userRepository = userRepository;
        this.restTemplate = restTemplate;
        this.objectMapper = objectMapper;
        this.geminiService = geminiService;
    }

    @Value("${app.ai.base-url}")
    private String aiBaseUrl;

    public Map<String, Object> analyzeResume(MultipartFile file, String githubProfile) throws Exception {
        User user = getCurrentUser();

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.MULTIPART_FORM_DATA);

        MultiValueMap<String, Object> body = new LinkedMultiValueMap<>();
        body.add("file", new ByteArrayResource(file.getBytes()) {
            @Override public String getFilename() { return file.getOriginalFilename(); }
        });

        ResponseEntity<Map> response = restTemplate.exchange(
                aiBaseUrl + "/api/resume/upload",
                HttpMethod.POST,
                new HttpEntity<>(body, headers),
                Map.class
        );

        Map<String, Object> result = response.getBody();

        // Generate Gemini AI Suggestions from extracted resume text
        try {
            String rawText = "";
            if (result != null) {
                if (result.get("raw_text") != null) {
                    rawText = result.get("raw_text").toString();
                } else if (result.get("parsed") instanceof Map) {
                    Map<?, ?> parsed = (Map<?, ?>) result.get("parsed");
                    if (parsed.get("raw_text") != null) {
                        rawText = parsed.get("raw_text").toString();
                    }
                }
            }
            Map<String, Object> aiSuggestions = geminiService.generateSuggestions(rawText, result);
            if (result != null) {
                result.put("ai_suggestions", aiSuggestions);
            }
            if (githubProfile != null && !githubProfile.isBlank()) {
                Map<String, Object> githubVerification = Map.of("github_profile", githubProfile);
                if (result != null) {
                    result.put("github_verification", githubVerification);
                }
            }
        } catch (Exception e) {
            // Gracefully catch any exception so analysis never fails
            e.printStackTrace();
            System.err.println("FAILED TO GENERATE AI SUGGESTIONS: " + e.getMessage());
        }


        Resume resume = new Resume();
        resume.setUser(user);
        resume.setOriginalFilename(file.getOriginalFilename());
        resume.setStoredFilename((String) result.get("file_id"));
        resume.setAnalysisResult(objectMapper.writeValueAsString(result));

        Map<?, ?> atsScore = (Map<?, ?>) result.get("ats_score");
        if (atsScore != null) {
            resume.setAtsScore(((Number) atsScore.get("total")).intValue());
        }
        resumeRepository.save(resume);

        result.put("resume_id", resume.getId());
        return result;
    }

    public Map<String, Object> reanalyzeResume(Map<String, Object> req) throws Exception {
        String rawText = (String) req.get("raw_text");
        String githubProfile = req.get("github_profile") != null ? req.get("github_profile").toString() : null;
        Long resumeId = req.get("resume_id") != null ? Long.valueOf(req.get("resume_id").toString()) : null;

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);

        ResponseEntity<Map> response = restTemplate.exchange(
                aiBaseUrl + "/api/resume/reanalyze",
                HttpMethod.POST,
            new HttpEntity<>(Map.of(
                "raw_text", rawText != null ? rawText : "",
                "github_profile", githubProfile != null ? githubProfile : ""
            ), headers),
                Map.class
        );

        Map<String, Object> result = response.getBody();

        try {
            Map<String, Object> aiSuggestions = geminiService.generateSuggestions(rawText, result);
            if (result != null) {
                result.put("ai_suggestions", aiSuggestions);
            }
            if (githubProfile != null && !githubProfile.isBlank() && result != null) {
                result.put("github_verification", Map.of("github_profile", githubProfile));
            }
        } catch (Exception e) {
            // Graceful fallback
            e.printStackTrace();
            System.err.println("FAILED TO GENERATE AI SUGGESTIONS REANALYZE: " + e.getMessage());
        }

        if (resumeId != null && result != null) {
            User user = getCurrentUser();
            Resume resume = resumeRepository.findById(resumeId).orElse(null);
            if (resume != null && (resume.getUser().getId().equals(user.getId()) || isAdmin(user))) {
                resume.setAnalysisResult(objectMapper.writeValueAsString(result));
                Map<?, ?> atsScore = (Map<?, ?>) result.get("ats_score");
                if (atsScore != null) {
                    resume.setAtsScore(((Number) atsScore.get("total")).intValue());
                }
                resumeRepository.save(resume);
                result.put("resume_id", resume.getId());
            }
        }

        return result;
    }

    public List<Resume> getHistory() {
        return resumeRepository.findByUserIdOrderByUploadedAtDesc(getCurrentUser().getId());
    }

    public void updateResumeText(Long resumeId, String rawText) throws Exception {
        User user = getCurrentUser();
        Resume resume = resumeRepository.findById(resumeId)
                .orElseThrow(() -> new IllegalArgumentException("Resume not found"));
                
        if (!resume.getUser().getId().equals(user.getId()) && !isAdmin(user)) {
            throw new SecurityException("Access denied");
        }

        String analysisResultStr = resume.getAnalysisResult();
        if (analysisResultStr != null) {
            Map<String, Object> analysisResult = objectMapper.readValue(analysisResultStr, new com.fasterxml.jackson.core.type.TypeReference<Map<String, Object>>() {});
            
            // Update root raw_text
            analysisResult.put("raw_text", rawText);
            
            // Update parsed raw_text if it exists
            if (analysisResult.get("parsed") instanceof Map) {
                Map<String, Object> parsed = (Map<String, Object>) analysisResult.get("parsed");
                parsed.put("raw_text", rawText);
                analysisResult.put("parsed", parsed);
            }
            
            resume.setAnalysisResult(objectMapper.writeValueAsString(analysisResult));
            resumeRepository.save(resume);
        }
    }

    /** Returns the text last saved by the interactive resume editor. */
    public String getSavedResumeText(Long resumeId) throws Exception {
        Resume resume = resumeRepository.findById(resumeId)
                .orElseThrow(() -> new IllegalArgumentException("Resume not found"));
        User user = getCurrentUser();
        if (!resume.getUser().getId().equals(user.getId()) && !isAdmin(user)) {
            throw new SecurityException("Access denied");
        }
        Map<String, Object> analysis = objectMapper.readValue(resume.getAnalysisResult(),
                new com.fasterxml.jackson.core.type.TypeReference<Map<String, Object>>() {});
        String rawText = extractRawTextFromAnalysis(analysis);
        if (rawText.isBlank()) {
            throw new IllegalStateException("No saved resume content is available for download");
        }
        return rawText;
    }

    public Map<String, Object> getAnalysis(Long resumeId) throws Exception {
        Resume resume = resumeRepository.findById(resumeId)
                .orElseThrow(() -> new IllegalArgumentException("Resume not found"));
        User user = getCurrentUser();
        if (!resume.getUser().getId().equals(user.getId()) && !isAdmin(user)) {
            throw new SecurityException("Access denied");
        }
        String analysisResult = resume.getAnalysisResult();
        try {
            java.nio.file.Files.writeString(java.nio.file.Paths.get("latest_resume.json"), analysisResult);
        } catch (Exception e) {}
        Map<String, Object> map = objectMapper.readValue(analysisResult, Map.class);
        map.put("resume_id", resume.getId());
        System.out.println("GET ANALYSIS RESUME ID: " + resume.getId());
        System.out.println("GET ANALYSIS RESPONSE MAP: " + map);
        return map;
    }

    @SuppressWarnings("unchecked")
    public Map<String, Object> compareResumes(Long aId, Long bId) throws Exception {
        Map<String, Object> a = getAnalysis(aId);
        Map<String, Object> b = getAnalysis(bId);

        Map<String, Object> result = new java.util.HashMap<>();

        // ATS scores
        Integer aAts = extractAtsTotal(a);
        Integer bAts = extractAtsTotal(b);
        result.put("ats", Map.of("a", aAts, "b", bAts, "delta", (bAts == null || aAts == null) ? null : bAts - aAts));

        // Skills
        java.util.Set<String> aSkills = extractSkillSet(a);
        java.util.Set<String> bSkills = extractSkillSet(b);
        java.util.Set<String> added = new java.util.HashSet<>(bSkills);
        added.removeAll(aSkills);
        java.util.Set<String> removed = new java.util.HashSet<>(aSkills);
        removed.removeAll(bSkills);
        result.put("skills", Map.of("a_count", aSkills.size(), "b_count", bSkills.size(), "added", added, "removed", removed));

        // Projects
        java.util.List<String> aProjects = extractSectionList(a, "projects");
        java.util.List<String> bProjects = extractSectionList(b, "projects");
        java.util.Set<String> addedProj = new java.util.HashSet<>(bProjects);
        addedProj.removeAll(aProjects);
        java.util.Set<String> removedProj = new java.util.HashSet<>(aProjects);
        removedProj.removeAll(bProjects);
        result.put("projects", Map.of("a_count", aProjects.size(), "b_count", bProjects.size(), "added", addedProj, "removed", removedProj));

        // Education
        java.util.List<String> aEdu = extractSectionList(a, "education");
        java.util.List<String> bEdu = extractSectionList(b, "education");
        java.util.Set<String> addedEdu = new java.util.HashSet<>(bEdu);
        addedEdu.removeAll(aEdu);
        java.util.Set<String> removedEdu = new java.util.HashSet<>(aEdu);
        removedEdu.removeAll(bEdu);
        result.put("education", Map.of("a_count", aEdu.size(), "b_count", bEdu.size(), "added", addedEdu, "removed", removedEdu));

        // Certifications
        java.util.List<String> aCert = extractSectionList(a, "certifications");
        java.util.List<String> bCert = extractSectionList(b, "certifications");
        java.util.Set<String> addedCert = new java.util.HashSet<>(bCert);
        addedCert.removeAll(aCert);
        java.util.Set<String> removedCert = new java.util.HashSet<>(aCert);
        removedCert.removeAll(bCert);
        result.put("certifications", Map.of("a_count", aCert.size(), "b_count", bCert.size(), "added", addedCert, "removed", removedCert));

        // Career / JD match: try career_recommendations[0].match_score or matchPercentage
        Double aJd = extractCareerMatchScore(a);
        Double bJd = extractCareerMatchScore(b);
        result.put("jd_match", Map.of("a", aJd, "b", bJd, "delta", (aJd == null || bJd == null) ? null : bJd - aJd));

        // Improved sections: pick sections where content length increased (projects, education, certifications, skills)
        java.util.List<String> improved = new java.util.ArrayList<>();
        if ((bAts != null && aAts != null && bAts > aAts) || (bAts != null && aAts == null)) improved.add("ats_score");
        if (bSkills.size() > aSkills.size()) improved.add("skills");
        if (bProjects.size() > aProjects.size()) improved.add("projects");
        if (bEdu.size() > aEdu.size()) improved.add("education");
        if (bCert.size() > aCert.size()) improved.add("certifications");
        result.put("improved_sections", improved);

        // Raw analysis snapshots (shallow) for reference
        result.put("a_analysis", Map.of("id", aId, "summary", summarizeAnalysis(a)));
        result.put("b_analysis", Map.of("id", bId, "summary", summarizeAnalysis(b)));

        return result;
    }

    private Integer extractAtsTotal(Map<String, Object> analysis) {
        if (analysis == null) return null;
        Object ats = analysis.get("ats_score");
        if (ats instanceof Map) {
            Object total = ((Map<?, ?>) ats).get("total");
            if (total instanceof Number) return ((Number) total).intValue();
            try { return Integer.valueOf(total.toString()); } catch (Exception e) { }
        }
        if (analysis.get("ats_score") instanceof Number) return ((Number) analysis.get("ats_score")).intValue();
        return null;
    }

    @SuppressWarnings("unchecked")
    private java.util.Set<String> extractSkillSet(Map<String, Object> analysis) {
        java.util.Set<String> set = new java.util.HashSet<>();
        if (analysis == null) return set;
        Object skillsObj = analysis.get("skills");
        if (skillsObj instanceof Map) {
            Map<?, ?> skills = (Map<?, ?>) skillsObj;
            Object all = skills.get("all");
            if (all instanceof java.util.List) {
                for (Object s : (java.util.List<?>) all) if (s != null) set.add(s.toString());
            }
        }
        return set;
    }

    @SuppressWarnings("unchecked")
    private java.util.List<String> extractSectionList(Map<String, Object> analysis, String section) {
        java.util.List<String> list = new java.util.ArrayList<>();
        if (analysis == null) return list;
        Object parsed = analysis.get("parsed");
        if (parsed instanceof Map) {
            Object sections = ((Map<?, ?>) parsed).get("sections");
            if (sections instanceof Map) {
                Object sec = ((Map<?, ?>) sections).get(section);
                if (sec instanceof java.util.List) {
                    for (Object o : (java.util.List<?>) sec) if (o != null) list.add(o.toString());
                }
            }
        }
        return list;
    }

    @SuppressWarnings("unchecked")
    private Double extractCareerMatchScore(Map<String, Object> analysis) {
        if (analysis == null) return null;
        Object careers = analysis.get("career_recommendations");
        if (careers instanceof java.util.List && !((java.util.List<?>) careers).isEmpty()) {
            Object first = ((java.util.List<?>) careers).get(0);
            if (first instanceof Map) {
                Object ms = ((Map<?, ?>) first).get("match_score");
                if (ms instanceof Number) return ((Number) ms).doubleValue();
                try { return Double.valueOf(ms.toString()); } catch (Exception e) { }
            }
        }
        // fallback to matchPercentage root
        Object mp = analysis.get("matchPercentage");
        if (mp instanceof Number) return ((Number) mp).doubleValue();
        if (mp != null) {
            try { return Double.valueOf(mp.toString()); } catch (Exception e) { }
        }
        return null;
    }

    @SuppressWarnings("unchecked")
    private Map<String, Object> summarizeAnalysis(Map<String, Object> analysis) {
        Map<String, Object> s = new java.util.HashMap<>();
        s.put("ats_score", extractAtsTotal(analysis));
        s.put("skills_count", extractSkillSet(analysis).size());
        s.put("projects_count", extractSectionList(analysis, "projects").size());
        s.put("education_count", extractSectionList(analysis, "education").size());
        s.put("certifications_count", extractSectionList(analysis, "certifications").size());
        s.put("career_match", extractCareerMatchScore(analysis));
        return s;
    }

    @SuppressWarnings("unchecked")
    public Map<String, Object> getLatestAiSuggestions() throws Exception {
        List<Resume> history = getHistory();
        if (history.isEmpty()) {
            return Map.of();
        }
        Resume latest = history.get(0);
        Map<String, Object> analysis = objectMapper.readValue(latest.getAnalysisResult(), Map.class);
        if (analysis.containsKey("ai_suggestions") && analysis.get("ai_suggestions") instanceof Map) {
            return (Map<String, Object>) analysis.get("ai_suggestions");
        }
        return geminiService.generateSuggestions("", analysis);
    }

    @SuppressWarnings("unchecked")
    public Map<String, Object> getAiSuggestions(Long resumeId) throws Exception {
        Map<String, Object> analysis = getAnalysis(resumeId);
        if (analysis.containsKey("ai_suggestions") && analysis.get("ai_suggestions") instanceof Map) {
            return (Map<String, Object>) analysis.get("ai_suggestions");
        }
        return geminiService.generateSuggestions("", analysis);
    }

    @SuppressWarnings("unchecked")
    public Map<String, Object> generateGeminiResumeSuggestions(Long resumeId) throws Exception {
        Map<String, Object> analysis = getAnalysis(resumeId);
        String rawText = extractRawTextFromAnalysis(analysis);
        Map<String, Object> suggestions = geminiService.generateSuggestions(rawText, analysis);

        Map<String, Object> normalized = new java.util.LinkedHashMap<>();
        normalized.put("strengths", suggestions.getOrDefault("strengths", List.of()));
        normalized.put("weaknesses", suggestions.getOrDefault("weaknesses", List.of()));
        normalized.put("grammarSuggestions", suggestions.getOrDefault("grammarSuggestions", suggestions.getOrDefault("grammar_improvements", List.of())));
        normalized.put("wordingImprovements", suggestions.getOrDefault("wordingImprovements", suggestions.getOrDefault("wordingSuggestions", suggestions.getOrDefault("better_wording_suggestions", List.of()))));
        normalized.put("wordingSuggestions", normalized.get("wordingImprovements"));
        normalized.put("missingSections", suggestions.getOrDefault("missingSections", suggestions.getOrDefault("missing_sections", List.of())));
        normalized.put("atsSuggestions", suggestions.getOrDefault("atsSuggestions", suggestions.getOrDefault("ats_suggestions", List.of())));
        normalized.put("missingTechnicalSkills", suggestions.getOrDefault("missingTechnicalSkills", suggestions.getOrDefault("missing_technical_skills", List.of())));
        normalized.put("missingSoftSkills", suggestions.getOrDefault("missingSoftSkills", suggestions.getOrDefault("missing_soft_skills", List.of())));
        normalized.put("overallRecommendations", suggestions.getOrDefault("overallRecommendations", suggestions.getOrDefault("overall_recommendations", List.of())));

        return normalized;
    }

    @SuppressWarnings("unchecked")
    private String extractRawTextFromAnalysis(Map<String, Object> analysis) {
        if (analysis == null) {
            return "";
        }
        if (analysis.get("raw_text") instanceof String rawText && !rawText.trim().isEmpty()) {
            return rawText;
        }
        Object parsedObj = analysis.get("parsed");
        if (parsedObj instanceof Map<?, ?> parsed) {
            Object rawParsed = parsed.get("raw_text");
            if (rawParsed instanceof String rawParsedText && !rawParsedText.trim().isEmpty()) {
                return rawParsedText;
            }
        }
        return "";
    }

    public void deleteResume(Long resumeId) {
        Resume resume = resumeRepository.findById(resumeId)
                .orElseThrow(() -> new IllegalArgumentException("Resume not found"));
        if (!resume.getUser().getId().equals(getCurrentUser().getId())) {
            throw new SecurityException("Access denied");
        }
        resumeRepository.delete(resume);
    }

    private User getCurrentUser() {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalStateException("User not found"));
    }

    private boolean isAdmin(User user) {
        return user.getRole() == User.Role.ADMIN;
    }
}
