package com.resumeanalyser.controller;

import com.resumeanalyser.model.JobMatch;
import com.resumeanalyser.service.JobMatchService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/job-match")
public class JobMatchController {

    private final JobMatchService jobMatchService;

    public JobMatchController(JobMatchService jobMatchService) {
        this.jobMatchService = jobMatchService;
    }

    @PostMapping("/analyze")
    public ResponseEntity<Map<String, Object>> analyze(
            @RequestParam(value = "file", required = false) MultipartFile file,
            @RequestParam(value = "resume_id", required = false) Long resumeId,
            @RequestParam("job_description") String jobDescription,
            @RequestParam(value = "job_title", required = false) String jobTitle
    ) throws Exception {
        return ResponseEntity.ok(jobMatchService.analyzeMatch(file, resumeId, jobDescription, jobTitle));
    }

    @PostMapping("/parse-jd")
    public ResponseEntity<Map<String, Object>> parseJd(
            @RequestBody Map<String, String> body
    ) throws Exception {
        return ResponseEntity.ok(jobMatchService.parseJd(body.get("job_description")));
    }

    @GetMapping("/history")
    public ResponseEntity<List<JobMatch>> history() {
        return ResponseEntity.ok(jobMatchService.getHistory());
    }
}
