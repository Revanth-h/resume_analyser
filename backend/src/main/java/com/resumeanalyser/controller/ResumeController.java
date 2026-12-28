package com.resumeanalyser.controller;

import com.resumeanalyser.model.Resume;
import com.resumeanalyser.service.ResumeExportService;
import com.resumeanalyser.service.ResumeService;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/resumes")
public class ResumeController {

    private final ResumeService resumeService;
    private final ResumeExportService resumeExportService;

    public ResumeController(ResumeService resumeService, ResumeExportService resumeExportService) {
        this.resumeService = resumeService;
        this.resumeExportService = resumeExportService;
    }

    @PostMapping("/upload")
    public ResponseEntity<Map<String, Object>> upload(
            @RequestParam("file") MultipartFile file,
            @RequestParam(value = "github_profile", required = false) String githubProfile
    ) throws Exception {
        return ResponseEntity.ok(resumeService.analyzeResume(file, githubProfile));
    }

    @PostMapping("/reanalyze")
    public ResponseEntity<Map<String, Object>> reanalyze(@RequestBody Map<String, Object> req) throws Exception {
        return ResponseEntity.ok(resumeService.reanalyzeResume(req));
    }

    @PutMapping("/{id}/text")
    public ResponseEntity<Void> updateText(@PathVariable Long id, @RequestBody Map<String, String> req) throws Exception {
        String rawText = req.get("raw_text");
        if (rawText != null) {
            resumeService.updateResumeText(id, rawText);
        }
        return ResponseEntity.ok().build();
    }

    @GetMapping(value = "/{id}/download/pdf", produces = MediaType.APPLICATION_PDF_VALUE)
    public ResponseEntity<byte[]> downloadEditedPdf(@PathVariable Long id) throws Exception {
        return download(resumeExportService.exportPdf(id), MediaType.APPLICATION_PDF, "Edited_Resume.pdf");
    }

    @GetMapping(value = "/{id}/download/docx", produces = "application/vnd.openxmlformats-officedocument.wordprocessingml.document")
    public ResponseEntity<byte[]> downloadEditedDocx(@PathVariable Long id) throws Exception {
        MediaType docx = MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.wordprocessingml.document");
        return download(resumeExportService.exportDocx(id), docx, "Edited_Resume.docx");
    }

    private ResponseEntity<byte[]> download(byte[] content, MediaType contentType, String filename) {
        return ResponseEntity.ok()
                .contentType(contentType)
                .contentLength(content.length)
                .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.attachment().filename(filename).build().toString())
                .body(content);
    }

    @GetMapping("/history")
    public ResponseEntity<List<Resume>> history() {
        return ResponseEntity.ok(resumeService.getHistory());
    }

    @GetMapping("/{id}/analysis")
    public ResponseEntity<Map<String, Object>> analysis(@PathVariable Long id) throws Exception {
        return ResponseEntity.ok(resumeService.getAnalysis(id));
    }

    @PostMapping("/compare")
    public ResponseEntity<Map<String, Object>> compare(@RequestBody Map<String, Object> req) throws Exception {
        Long a = req.get("a") != null ? Long.valueOf(req.get("a").toString()) : null;
        Long b = req.get("b") != null ? Long.valueOf(req.get("b").toString()) : null;
        if (a == null || b == null) {
            throw new IllegalArgumentException("Both 'a' and 'b' resume IDs are required");
        }
        return ResponseEntity.ok(resumeService.compareResumes(a, b));
    }

    @GetMapping("/latest/ai-suggestions")
    public ResponseEntity<Map<String, Object>> latestAiSuggestions() throws Exception {
        return ResponseEntity.ok(resumeService.getLatestAiSuggestions());
    }

    @GetMapping("/{id}/ai-suggestions")
    public ResponseEntity<Map<String, Object>> aiSuggestions(@PathVariable Long id) throws Exception {
        return ResponseEntity.ok(resumeService.getAiSuggestions(id));
    }

    @GetMapping("/{id}/gemini-suggestions")
    public ResponseEntity<Map<String, Object>> geminiSuggestions(@PathVariable Long id) throws Exception {
        return ResponseEntity.ok(resumeService.generateGeminiResumeSuggestions(id));
    }




    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        resumeService.deleteResume(id);
        return ResponseEntity.noContent().build();
    }
}
