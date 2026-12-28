package com.resumeanalyser.controller;

import com.resumeanalyser.service.GeminiService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.List;

@RestController
@RequestMapping("/api/gemini")
public class GeminiController {

    private static final Logger logger = LoggerFactory.getLogger(GeminiController.class);

    private final GeminiService geminiService;

    public GeminiController(GeminiService geminiService) {
        this.geminiService = geminiService;
    }

    @PostMapping("/job-match")
    public ResponseEntity<Map<String, Object>> structuredJobMatch(@RequestBody Map<String, Object> payload) {
        Map<String, Object> structuredResume = (Map<String, Object>) payload.get("resume");
        Map<String, Object> structuredJobDescription = (Map<String, Object>) payload.get("job_description");

        if (structuredResume == null || structuredJobDescription == null) {
            return ResponseEntity.badRequest().body(Map.of("error", "Both resume and job_description structured objects are required."));
        }

        try {
            return ResponseEntity.ok(geminiService.analyzeStructuredJobMatch(structuredResume, structuredJobDescription));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        } catch (IllegalStateException e) {
            return ResponseEntity.status(502).body(Map.of("error", e.getMessage()));
        }
    }

    @PostMapping("/interview-answer")
    public ResponseEntity<Map<String, Object>> generateInterviewAnswer(@RequestBody Map<String, Object> payload) {
        Object questionValue = payload.get("question");
        String question = questionValue instanceof String ? (String) questionValue : null;
        String targetRole = payload.get("target_role") instanceof String ? (String) payload.get("target_role") : "";
        String jobDescription = payload.get("job_description") instanceof String ? (String) payload.get("job_description") : "";
        List<String> missingSkills = payload.get("missing_skills") instanceof List<?> values
                ? values.stream().filter(String.class::isInstance).map(String.class::cast).toList()
                : List.of();

        logger.info("Interview answer request received: questionPresent={}, targetRole={}, jobDescriptionLength={}, missingSkillCount={}",
                question != null && !question.isBlank(), targetRole, jobDescription.length(), missingSkills.size());

        try {
            return ResponseEntity.ok(Map.of("answer", geminiService.generateInterviewAnswer(question, targetRole, jobDescription, missingSkills)));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        } catch (IllegalStateException e) {
            return ResponseEntity.status(502).body(Map.of("error", e.getMessage()));
        }
    }
}
