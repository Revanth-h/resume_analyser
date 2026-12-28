package com.resumeanalyser.dto;

public class ProgressRequest {
    private String taskKey;
    private String language;
    private String code;
    private String activeTab;
    private Integer quizOption;
    private boolean codeDone;
    private boolean quizDone;

    public String getTaskKey() { return taskKey; }
    public void setTaskKey(String taskKey) { this.taskKey = taskKey; }

    public String getLanguage() { return language; }
    public void setLanguage(String language) { this.language = language; }

    public String getCode() { return code; }
    public void setCode(String code) { this.code = code; }

    public String getActiveTab() { return activeTab; }
    public void setActiveTab(String activeTab) { this.activeTab = activeTab; }

    public Integer getQuizOption() { return quizOption; }
    public void setQuizOption(Integer quizOption) { this.quizOption = quizOption; }

    public boolean isCodeDone() { return codeDone; }
    public void setCodeDone(boolean codeDone) { this.codeDone = codeDone; }

    public boolean isQuizDone() { return quizDone; }
    public void setQuizDone(boolean quizDone) { this.quizDone = quizDone; }
}
