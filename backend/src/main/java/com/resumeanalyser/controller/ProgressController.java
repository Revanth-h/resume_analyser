package com.resumeanalyser.controller;

import com.resumeanalyser.dto.ProgressRequest;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@RestController
@RequestMapping("/api/progress")
@CrossOrigin(origins = "http://localhost:3000")
public class ProgressController {

    // In-memory store: taskKey -> ProgressRequest
    private final Map<String, ProgressRequest> store = new ConcurrentHashMap<>();

    @GetMapping
    public ResponseEntity<?> getProgress(@RequestParam String taskKey) {
        ProgressRequest entry = store.get(taskKey);
        if (entry == null) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(entry);
    }

    @PostMapping
    public ResponseEntity<?> saveProgress(@RequestBody ProgressRequest request) {
        if (request.getTaskKey() == null || request.getTaskKey().isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("error", "taskKey is required"));
        }
        store.put(request.getTaskKey(), request);
        return ResponseEntity.ok(Map.of("status", "saved"));
    }

    @DeleteMapping
    public ResponseEntity<?> deleteProgress(@RequestParam String taskKey) {
        store.remove(taskKey);
        return ResponseEntity.ok(Map.of("status", "deleted"));
    }
}
