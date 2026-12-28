package com.resumeanalyser.dto;

import java.util.List;

public class ExecuteResponse {
    private boolean passed;
    private String message;
    private List<TestResult> results;

    public static class TestResult {
        private int index;
        private String input;
        private String expectedOutput;
        private String actualOutput;
        private boolean passed;
        private String error; // optional: compile/runtime error message

        public TestResult(int index, String input, String expectedOutput, String actualOutput, boolean passed) {
            this.index = index;
            this.input = input;
            this.expectedOutput = expectedOutput;
            this.actualOutput = actualOutput;
            this.passed = passed;
        }

        public int getIndex() { return index; }
        public String getInput() { return input; }
        public String getExpectedOutput() { return expectedOutput; }
        public String getActualOutput() { return actualOutput; }
        public boolean isPassed() { return passed; }
        public String getError() { return error; }
        public void setError(String error) { this.error = error; }
    }

    public ExecuteResponse(boolean passed, String message, List<TestResult> results) {
        this.passed = passed;
        this.message = message;
        this.results = results;
    }

    public boolean isPassed() { return passed; }
    public String getMessage() { return message; }
    public List<TestResult> getResults() { return results; }
}
