package com.resumeanalyser.controller;

import com.resumeanalyser.dto.ExecuteRequest;
import com.resumeanalyser.dto.ExecuteResponse;
import com.resumeanalyser.dto.ExecuteResponse.TestResult;
import com.resumeanalyser.dto.TestCase;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.io.*;
import java.nio.file.*;
import java.util.*;
import java.util.concurrent.TimeUnit;

@RestController
@RequestMapping("/api/execute")
@CrossOrigin(origins = "http://localhost:3000")
public class CodeExecutionController {

    private static final int TIMEOUT_SECONDS = 10;
    private static final Path TMP_BASE = Paths.get(System.getProperty("java.io.tmpdir"), "code_sandbox");

    @PostMapping
    public ResponseEntity<ExecuteResponse> executeCode(@RequestBody ExecuteRequest request) throws IOException {
        String lang = request.getLanguage();
        String code = request.getCode();
        List<TestCase> testCases = request.getTestCases();

        if (code == null || code.isBlank()) {
            return ResponseEntity.badRequest()
                    .body(new ExecuteResponse(false, "Code cannot be empty.", List.of()));
        }

        if (testCases == null || testCases.isEmpty()) {
            return ResponseEntity.badRequest()
                    .body(new ExecuteResponse(false, "No test cases provided.", List.of()));
        }

        // Create isolated sandbox directory per request
        Path sandboxDir;
        try {
            sandboxDir = Files.createTempDirectory(TMP_BASE, "exec_");
        } catch (IOException e) {
            try {
                Files.createDirectories(TMP_BASE);
                sandboxDir = Files.createTempDirectory(TMP_BASE, "exec_");
            } catch (IOException ex) {
                return ResponseEntity.internalServerError()
                        .body(new ExecuteResponse(false, "Failed to create sandbox: " + ex.getMessage(), List.of()));
            }
        }

        try {
            // Compile step (if needed)
            String compileError = compileCode(lang, code, sandboxDir);
            if (compileError != null) {
                return ResponseEntity.ok(
                        new ExecuteResponse(false, "Compilation Error:\n" + compileError, List.of()));
            }

            // Run each test case
            List<TestResult> results = new ArrayList<>();
            boolean allPassed = true;

            for (int i = 0; i < testCases.size(); i++) {
                TestCase tc = testCases.get(i);
                String actual = runWithInput(lang, tc.getInput(), sandboxDir);
                String expected = tc.getExpectedOutput() == null ? "" : tc.getExpectedOutput().trim();
                // "__SKIP__" is a sentinel sent for custom-input runs — never compare, always pass
                boolean skip = "__SKIP__".equals(expected);
                boolean passed = skip || (actual != null && actual.trim().equals(expected));
                if (!passed)
                    allPassed = false;
                TestResult tr = new TestResult(i + 1, tc.getInput(), skip ? "" : expected,
                        actual == null ? "ERROR / TIMEOUT" : actual.trim(), passed);
                if (actual == null) tr.setError("Execution error or timeout");
                results.add(tr);
            }

            String msg = allPassed
                    ? "✅ All " + testCases.size() + " test case(s) passed!"
                    : "❌ Some test cases failed. Check the results below.";
            return ResponseEntity.ok(new ExecuteResponse(allPassed, msg, results));

        } finally {
            deleteSandbox(sandboxDir);
        }
    }

    // ─── Compile ─────────────────────────────────────────────────────────────────

    private String compileCode(String lang, String code, Path dir) throws IOException {
        return switch (lang.toLowerCase()) {
            case "java" -> {
                String className = extractJavaClassName(code);
                String wrappedCode = wrapJavaCode(code, className);
                String fileName = className + ".java";
                Files.writeString(dir.resolve(fileName), wrappedCode);
                String result = runProcess(List.of("javac", fileName), dir, null);
                yield Files.exists(dir.resolve(className + ".class")) ? null : result;
            }
            case "cpp" -> {
                Files.writeString(dir.resolve("prog.cpp"), code);
                String result = runProcess(List.of("g++", "-o", "prog", "prog.cpp"), dir, null);
                yield Files.exists(dir.resolve("prog")) || Files.exists(dir.resolve("prog.exe")) ? null : result;
            }
            case "c" -> {
                Files.writeString(dir.resolve("prog.c"), code);
                String result = runProcess(List.of("gcc", "-o", "prog", "prog.c"), dir, null);
                yield Files.exists(dir.resolve("prog")) || Files.exists(dir.resolve("prog.exe")) ? null : result;
            }
            case "python" -> {
                Files.writeString(dir.resolve("prog.py"), code);
                yield null; // interpreted, no compile step
            }
            case "js" -> {
                // Wrap code to read input from stdin line by line
                Files.writeString(dir.resolve("prog.js"), wrapJsCode(code));
                yield null;
            }
            default -> "Unsupported language: " + lang;
        };
    }

    private String runWithInput(String lang, String input, Path dir) {
        try {
            return switch (lang.toLowerCase()) {
                case "java" -> {
                    String className = extractJavaClassName(dirCodeOrOriginal(dir));
                    yield runProcess(List.of("java", className), dir, input);
                }
                case "cpp" -> {
                    String exe = dir.resolve(
                            Files.exists(dir.resolve("prog.exe")) ? "prog.exe" : "prog").toString();
                    yield runProcess(List.of(exe), dir, input);
                }
                case "c" -> {
                    String exe = dir.resolve(
                            Files.exists(dir.resolve("prog.exe")) ? "prog.exe" : "prog").toString();
                    yield runProcess(List.of(exe), dir, input);
                }
                case "python" -> runProcess(List.of("python", dir.resolve("prog.py").toString()), dir, input);
                case "js"     -> runProcess(List.of("node",   dir.resolve("prog.js").toString()),  dir, input);
                default -> "ERROR: Unsupported language";
            };
        } catch (IOException e) {
            return "IO Error: " + e.getMessage();
        }
    }

    private String dirCodeOrOriginal(Path dir) {
        try {
            Optional<Path> javaFile = Files.list(dir).filter(p -> p.toString().endsWith(".java")).findFirst();
            if (javaFile.isPresent()) {
                return Files.readString(javaFile.get());
            }
        } catch (Exception e) {}
        return "";
    }

    // ─── Java helper methods ───────────────────────────────────────────────────

    private String extractJavaClassName(String code) {
        if (code == null || code.isBlank()) return "Main";
        // Match "public class ClassName" or "class ClassName"
        java.util.regex.Pattern pattern = java.util.regex.Pattern.compile("(?:public\\s+)?class\\s+([A-Za-z0-9_]+)");
        java.util.regex.Matcher matcher = pattern.matcher(code);
        if (matcher.find()) {
            return matcher.group(1);
        }
        return "Main";
    }

    private String wrapJavaCode(String code, String className) {
        // If code already contains a class definition, return as-is
        if (code.contains("class ")) {
            return code;
        }
        // Otherwise wrap code inside a class with the given name and main method
        return """
                import java.util.*;
                import java.io.*;

                public class """ + className + """
                 {
                    public static void main(String[] args) throws Exception {
                        Scanner sc = new Scanner(System.in);
                """ + indent(code, "        ") + """
                    }
                }
                """;
    }

    // ─── Process runner ──────────────────────────────────────────────────────────

    /**
     * @return null on success (for compile steps), or stdout on run steps.
     *         Returns error text if process exits non-zero.
     */
    private String runProcess(List<String> cmd, Path workDir, String stdin) throws IOException {
        ProcessBuilder pb = new ProcessBuilder(cmd);
        pb.directory(workDir.toFile());
        pb.redirectErrorStream(true); // merge stderr into stdout

        Process process = pb.start();

        // Write stdin
        if (stdin != null && !stdin.isBlank()) {
            try (OutputStream os = process.getOutputStream()) {
                os.write((stdin + "\n").getBytes());
                os.flush();
            }
        } else {
            process.getOutputStream().close();
        }

        // Read stdout
        StringBuilder output = new StringBuilder();
        try (BufferedReader reader = new BufferedReader(
                new InputStreamReader(process.getInputStream()))) {
            String line;
            while ((line = reader.readLine()) != null) {
                output.append(line).append("\n");
            }
        }

        boolean finished;
        try {
            finished = process.waitFor(TIMEOUT_SECONDS, TimeUnit.SECONDS);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            process.destroyForcibly();
            return "TIMEOUT";
        }

        if (!finished) {
            process.destroyForcibly();
            return "TIMEOUT: execution exceeded " + TIMEOUT_SECONDS + " seconds";
        }

        int exitCode = process.exitValue();
        if (exitCode != 0) {
            // For compile step caller checks for non-null = error
            return output.toString().trim();
        }

        return output.toString().trim();
    }

    private String indent(String code, String prefix) {
        return Arrays.stream(code.split("\n"))
                .map(line -> prefix + line)
                .reduce("", (a, b) -> a + b + "\n");
    }

    private String wrapJsCode(String code) {
        // If user already has process.stdin or readline, use as-is
        if (code.contains("process.stdin") || code.contains("readline") || code.contains("require(")) {
            return code;
        }
        // Otherwise wrap in a readline block that provides input via lines array
        return """
                const readline = require('readline');
                const rl = readline.createInterface({ input: process.stdin });
                const lines = [];
                rl.on('line', (line) => lines.push(line.trim()));
                rl.on('close', () => {
                    const input = lines.join('\\n');
                """ + indent(code, "    ") + """
                });
                """;
    }

    // ─── Cleanup ─────────────────────────────────────────────────────────────────

    private void deleteSandbox(Path dir) {
        try {
            if (dir != null && Files.exists(dir)) {
                Files.walk(dir)
                        .sorted(Comparator.reverseOrder())
                        .map(Path::toFile)
                        .forEach(File::delete);
            }
        } catch (IOException e) {
            // best-effort cleanup
        }
    }
}
