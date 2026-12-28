import { useState, useEffect } from "react";
import { jobMatchApi, resumeApi } from "../services/api";
import SkillBadges from "../components/SkillBadges";

export default function JobMatcher() {

  const [resumes, setResumes] = useState([]);
  const [selectedResumeId, setSelectedResumeId] = useState("");
  const [file, setFile] = useState(null);
  const [jobTitle, setJobTitle] = useState("");
  const [jobDescription, setJobDescription] = useState("");

  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    resumeApi.history()
      .then(({ data }) => {
        setResumes(data || []);
        if (data && data.length > 0) {
          setSelectedResumeId(data[0].id.toString());
        }
      })
      .catch(() => {});
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!jobDescription.trim()) {
      setError("Please paste a job description.");
      return;
    }
    if (!file && !selectedResumeId) {
      setError("Please select a past resume or upload a new resume file.");
      return;
    }

    setError("");
    setLoading(true);

    try {
      const payload = {
        jobDescription: jobDescription.trim(),
        jobTitle: jobTitle.trim(),
      };
      if (file) {
        payload.file = file;
      } else {
        payload.resumeId = selectedResumeId;
      }

      const res = await jobMatchApi.analyze(payload);
      setResult(res.data);
    } catch (err) {
      console.error("Job match failed:", err);
      setError(err.response?.data?.error || "Job match analysis failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={s.page}>
      <div style={s.glow} />
      <div style={s.container}>
        {/* Header */}
        <div style={s.header}>
          <div style={s.badge}>🎯 AI Matcher</div>
          <h1 style={s.title}>Resume vs Job Description Matcher</h1>
          <p style={s.subtitle}>
            Compare your resume directly against any target job description to get a real-time match score, ATS rating, missing skill keywords, and custom tailoring suggestions.
          </p>
        </div>

        {/* Match Form */}
        <div style={s.card}>
          <h2 style={s.cardTitle}>1. Provide Resume & Target Job Description</h2>
          <form onSubmit={handleSubmit} style={s.form}>
            {/* Resume Selection Mode */}
            <div style={s.inputGrid}>
              {/* Past Resume Dropdown */}
              <div style={s.field}>
                <label style={s.label}>Select Past Uploaded Resume</label>
                <select
                  value={selectedResumeId}
                  onChange={(e) => {
                    setSelectedResumeId(e.target.value);
                    if (e.target.value) setFile(null);
                  }}
                  style={s.select}
                  disabled={!!file}
                >
                  <option value="">-- Choose from History --</option>
                  {resumes.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.originalFilename} (ATS Score: {r.atsScore || "N/A"})
                    </option>
                  ))}
                </select>
              </div>

              {/* Or File Upload */}
              <div style={s.field}>
                <label style={s.label}>OR Upload New Resume File (.pdf, .docx)</label>
                <input
                  type="file"
                  accept=".pdf,.docx,.doc"
                  onChange={(e) => {
                    if (e.target.files[0]) {
                      setFile(e.target.files[0]);
                      setSelectedResumeId("");
                    }
                  }}
                  style={s.fileInput}
                />
              </div>
            </div>

            {/* Job Title */}
            <div style={s.field}>
              <label style={s.label}>Target Job Title (Optional)</label>
              <input
                type="text"
                placeholder="e.g. Senior Full Stack Developer, Data Scientist..."
                value={jobTitle}
                onChange={(e) => setJobTitle(e.target.value)}
                style={s.textInput}
              />
            </div>

            {/* Job Description Textarea */}
            <div style={s.field}>
              <label style={s.label}>Paste Target Job Description *</label>
              <textarea
                rows={6}
                placeholder="Paste the full job description requirements, responsibilities, and technical skill requirements here..."
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
                style={s.textarea}
              />
            </div>

            {error && <p style={s.errorText}>{error}</p>}

            <button type="submit" disabled={loading} style={s.submitBtn}>
              {loading ? "Analyzing Match Percentage & Keywords..." : "⚡ Analyze Resume vs Job Match"}
            </button>
          </form>
        </div>

        {/* Match Results */}
        {result && (() => {
          const matchPct = result.matchPercentage ?? result.match_percentage ?? 0;
          const atsScore = result.atsMatchScore ?? result.ats_match_score ?? Math.round(matchPct * 1.05);
          const matchingSkills = result.matchingSkills || result.matching_skills || result.matched_skills || [];
          const missingSkills = result.missingSkills || result.missing_skills || result.missing_required_skills || [];
          const missingPreferred = result.missing_preferred_skills || [];
          const matchedPreferred = result.matched_preferred_skills || [];
          const missingKeywords = result.missingKeywords || result.missing_keywords || [];
          const skillGapExplanation = result.skillGapExplanation || result.skill_gap_explanation || {};
          const suggestions = result.improvementSuggestions || result.suggestions || [];
          const expGap = result.experience_gap ?? null;
          const resumeExp = result.resume_experience_years ?? null;
          const jdExp = result.jd_experience_years ?? null;
          const eduDetail = result.education_detail ?? null;
          const semanticMethod = result.semantic_method ?? null;
          const matchedPhrases = result.matched_phrases || [];
          const scoreBreakdown = result.score_breakdown ?? null;
          const interviewQuestions = result.interviewQuestions || result.interview_questions || {};
          const technicalQuestions = interviewQuestions.technicalQuestions || interviewQuestions.technical_questions || [];
          const projectQuestions = interviewQuestions.projectQuestions || interviewQuestions.project_questions || [];
          const resumeQuestions = interviewQuestions.resumeQuestions || interviewQuestions.resume_questions || [];
          const missingSkillQuestions = interviewQuestions.missingSkillQuestions || interviewQuestions.missing_skill_questions || [];
          const behavioralQuestions = interviewQuestions.behavioralQuestions || interviewQuestions.behavioral_questions || [];

          return (
            <div style={{ marginTop: "2rem" }}>
              {/* Top Score Overview */}
              <div style={s.statsGrid}>
                <div style={{ ...s.statCard, borderTop: "3px solid #38bdf8" }}>
                  <span style={s.statIcon}>🎯</span>
                  <div>
                    <p style={s.statLabel}>Overall Job Match</p>
                    <p style={{ ...s.statVal, color: matchPct >= 70 ? "#22c55e" : matchPct >= 50 ? "#f59e0b" : "#ef4444" }}>
                      {matchPct}%
                    </p>
                    <p style={s.statSub}>Structured entity similarity match</p>
                  </div>
                </div>

                <div style={{ ...s.statCard, borderTop: "3px solid #a855f7" }}>
                  <span style={s.statIcon}>🤖</span>
                  <div>
                    <p style={s.statLabel}>ATS Match Score</p>
                    <p style={{ ...s.statVal, color: atsScore >= 70 ? "#22c55e" : "#f59e0b" }}>
                      {atsScore}/100
                    </p>
                    <p style={s.statSub}>Target JD parsing score</p>
                  </div>
                </div>

                <div style={{ ...s.statCard, borderTop: "3px solid #22c55e" }}>
                  <span style={s.statIcon}>✅</span>
                  <div>
                    <p style={s.statLabel}>Matching Skills</p>
                    <p style={{ ...s.statVal, color: "#22c55e" }}>
                      {matchingSkills.length} Found
                    </p>
                    <p style={s.statSub}>Verified in your resume</p>
                  </div>
                </div>

                <div style={{ ...s.statCard, borderTop: "3px solid #ef4444" }}>
                  <span style={s.statIcon}>⚠️</span>
                  <div>
                    <p style={s.statLabel}>Missing Skills</p>
                    <p style={{ ...s.statVal, color: "#ef4444" }}>
                      {missingSkills.length} Missing
                    </p>
                    <p style={s.statSub}>Requested in job spec</p>
                  </div>
                </div>
              </div>

              {/* Score Breakdown — Explainable */}
              {scoreBreakdown && (
                <div style={s.card}>
                  <h3 style={s.cardTitle}>📊 Score Breakdown</h3>
                  <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                    {[
                      { key: "technical_skills",   label: "Technical Skills",    weight: "40%", color: "#38bdf8",  icon: "⚙️" },
                      { key: "semantic_similarity", label: "Semantic Similarity", weight: "20%", color: "#6366f1",  icon: "🧠" },
                      { key: "experience",          label: "Experience",          weight: "13%", color: "#f59e0b",  icon: "💼" },
                      { key: "education",           label: "Education",           weight: "8%",  color: "#22c55e",  icon: "🎓" },
                      { key: "projects",            label: "Projects",            weight: "4%",  color: "#fb923c",  icon: "🗂️" },
                      { key: "certifications",      label: "Certifications",      weight: null,  color: "#a855f7",  icon: "📜" },
                      { key: "soft_skills",         label: "Soft Skills",         weight: null,  color: "#06b6d4",  icon: "🤝" },
                    ].map(({ key, label, weight, color, icon }) => {
                      const cat = scoreBreakdown[key];
                      if (!cat) return null;
                      const scoreValue = typeof cat.score === "number" ? cat.score : 0;
                      const scoreMax = typeof cat.max === "number" ? cat.max : null;
                      const pct = scoreMax ? Math.min((scoreValue / scoreMax) * 100, 100) : Math.min(scoreValue, 100);
                      const scoreLabel = scoreMax ? `${scoreValue}/${scoreMax}` : `${scoreValue}%`;
                      return (
                        <div key={key} style={s.bdRow}>
                          {/* Header row */}
                          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.4rem" }}>
                            <span style={{ fontSize: "1rem" }}>{icon}</span>
                            <span style={{ color: "#f1f5f9", fontWeight: 700, fontSize: "0.9rem", flex: 1 }}>
                              {label}{weight && <span style={{ color: "#475569", fontWeight: 400, fontSize: "0.78rem", marginLeft: "0.35rem" }}>({weight})</span>}
                            </span>
                            <span style={{ ...s.scorePill, background: `${color}22`, color, border: `1px solid ${color}55` }}>
                              {scoreLabel}
                            </span>
                          </div>
                          {/* Progress bar */}
                          <div style={{ background: "#1e293b", borderRadius: "4px", height: "5px", marginBottom: "0.55rem" }}>
                            <div style={{ width: `${pct}%`, background: color, height: "5px", borderRadius: "4px", transition: "width 0.6s" }} />
                          </div>
                          {/* Matched */}
                          {cat.matched && cat.matched.length > 0 ? (
                            <div style={{ marginBottom: "0.3rem" }}>
                              <span style={s.bdMatchedLabel}>✓ Matched:</span>
                              <span style={{ display: "inline-flex", flexWrap: "wrap", gap: "0.3rem", marginLeft: "0.4rem" }}>
                                {cat.matched.map((item, i) => (
                                  <span key={i} style={{ ...s.bdChip, background: "rgba(34,197,94,0.1)", color: "#4ade80", border: "1px solid rgba(34,197,94,0.25)" }}>{item}</span>
                                ))}
                              </span>
                            </div>
                          ) : (
                            <p style={{ color: "#94a3b8", fontSize: "0.78rem", marginBottom: "0.3rem" }}>No matched items detected for this category.</p>
                          )}
                          {/* Missing */}
                          {cat.missing && cat.missing.length > 0 ? (
                            <div>
                              <span style={s.bdMissingLabel}>✗ Missing:</span>
                              <span style={{ display: "inline-flex", flexWrap: "wrap", gap: "0.3rem", marginLeft: "0.4rem" }}>
                                {cat.missing.map((item, i) => (
                                  <span key={i} style={{ ...s.bdChip, background: "rgba(239,68,68,0.1)", color: "#f87171", border: "1px solid rgba(239,68,68,0.25)" }}>{item}</span>
                                ))}
                              </span>
                            </div>
                          ) : (
                            <p style={{ color: "#94a3b8", fontSize: "0.78rem" }}>No missing items detected for this category.</p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                  {semanticMethod && (
                    <p style={{ color: "#475569", fontSize: "0.72rem", marginTop: "0.75rem" }}>
                      Semantic engine: {semanticMethod === "lsa" ? "LSA (Latent Semantic Analysis)" : "TF-IDF fallback"}
                    </p>
                  )}
                </div>
              )}

              {/* Semantic Matched Phrases */}
              {matchedPhrases.length > 0 && (
                <div style={s.card}>
                  <h3 style={s.cardTitle}>🧠 Semantically Matched Phrases</h3>
                  <p style={{ color: "#64748b", fontSize: "0.82rem", marginBottom: "1rem" }}>
                    These resume phrases were semantically matched to JD requirements — even without exact keyword overlap.
                  </p>
                  <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                    {matchedPhrases.map((p, idx) => (
                      <div key={idx} style={s.phraseRow}>
                        <div style={{ flex: 1 }}>
                          <p style={{ color: "#94a3b8", fontSize: "0.72rem", fontWeight: 600, textTransform: "uppercase", marginBottom: "0.2rem" }}>JD Requirement</p>
                          <p style={{ color: "#e2e8f0", fontSize: "0.85rem" }}>{p.jd_phrase}</p>
                        </div>
                        <div style={s.phraseArrow}>↔</div>
                        <div style={{ flex: 1 }}>
                          <p style={{ color: "#94a3b8", fontSize: "0.72rem", fontWeight: 600, textTransform: "uppercase", marginBottom: "0.2rem" }}>Your Resume</p>
                          <p style={{ color: "#e2e8f0", fontSize: "0.85rem" }}>{p.resume_phrase}</p>
                        </div>
                        <div style={s.simBadge}>{Math.round(p.similarity * 100)}%</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Experience & Education */}
              {(resumeExp !== null || eduDetail) && (
                <div style={s.card}>
                  <h3 style={s.cardTitle}>🎓 Experience & Education</h3>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "1rem" }}>
                    {resumeExp !== null && (
                      <div style={s.infoBox}>
                        <p style={s.infoLabel}>💼 Experience</p>
                        <p style={s.infoVal}>Resume: <strong style={{ color: "#f1f5f9" }}>{resumeExp} yrs</strong></p>
                        <p style={s.infoVal}>JD Requires: <strong style={{ color: "#f1f5f9" }}>{jdExp > 0 ? `${jdExp} yrs` : "Not specified"}</strong></p>
                        {expGap > 0
                          ? <p style={{ color: "#f59e0b", fontSize: "0.82rem", marginTop: "0.3rem" }}>⚠️ Gap: {expGap} year{expGap !== 1 ? "s" : ""}</p>
                          : <p style={{ color: "#22c55e", fontSize: "0.82rem", marginTop: "0.3rem" }}>✓ Meets requirement</p>
                        }
                      </div>
                    )}
                    {eduDetail && (
                      <div style={s.infoBox}>
                        <p style={s.infoLabel}>🎓 Education</p>
                        <p style={s.infoVal}>Resume: <strong style={{ color: "#f1f5f9" }}>{eduDetail.resume_level}</strong></p>
                        <p style={s.infoVal}>JD Requires: <strong style={{ color: "#f1f5f9" }}>{eduDetail.required_level}</strong></p>
                        {eduDetail.meets_requirement
                          ? <p style={{ color: "#22c55e", fontSize: "0.82rem", marginTop: "0.3rem" }}>✓ Meets requirement</p>
                          : <p style={{ color: "#f59e0b", fontSize: "0.82rem", marginTop: "0.3rem" }}>⚠️ Below required level</p>
                        }
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Detailed Skills Breakdown */}
              <div style={s.card}>
                <h3 style={s.cardTitle}>Skill & Keyword Alignment</h3>

                <div style={{ marginBottom: "1.25rem" }}>
                  <p style={s.sectionSubtitle}>✅ Verified Matching Skills</p>
                  {matchingSkills.length > 0 ? (
                    <SkillBadges skills={matchingSkills} color="#22c55e" />
                  ) : (
                    <p style={{ color: "#94a3b8", fontSize: "0.88rem" }}>No exact matching skill keywords detected in the job description.</p>
                  )}
                </div>

                <div style={{ marginBottom: "1.25rem" }}>
                  <p style={s.sectionSubtitle}>⚠️ Missing Required Skills</p>
                  {missingSkills.length > 0 ? (
                    <SkillBadges skills={missingSkills} color="#ef4444" />
                  ) : (
                    <p style={{ color: "#22c55e", fontSize: "0.88rem" }}>🎉 Excellent! Your resume covers all key technical skills requested.</p>
                  )}
                </div>

                {missingPreferred.length > 0 && (
                  <div style={{ marginBottom: "1.25rem" }}>
                    <p style={s.sectionSubtitle}>🔶 Missing Preferred Skills (Nice-to-Have)</p>
                    <SkillBadges skills={missingPreferred} color="#f59e0b" />
                  </div>
                )}

                {matchedPreferred.length > 0 && (
                  <div style={{ marginBottom: "1.25rem" }}>
                    <p style={s.sectionSubtitle}>⭐ Matched Preferred Skills</p>
                    <SkillBadges skills={matchedPreferred} color="#a855f7" />
                  </div>
                )}

                {missingKeywords.length > 0 && (
                  <div>
                    <p style={s.sectionSubtitle}>🔍 Missing Job Posting Keywords</p>
                    <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                      {missingKeywords.map((kw, idx) => (
                        <span key={idx} style={s.kwTag}>+ {kw}</span>
                      ))}
                    </div>
                  </div>
                )}

                {(skillGapExplanation && (skillGapExplanation.why_they_matter || (skillGapExplanation.learn_first && skillGapExplanation.learn_first.length > 0))) && (
                  <div style={s.card}>
                    <h3 style={s.cardTitle}>📘 Skill Gap Summary</h3>
                    {skillGapExplanation.why_they_matter && (
                      <div style={{ marginBottom: "1rem" }}>
                        <p style={s.sectionSubtitle}>Why this gap matters</p>
                        <p style={{ color: "#cbd5e1", fontSize: "0.9rem", lineHeight: 1.6 }}>
                          {skillGapExplanation.why_they_matter}
                        </p>
                      </div>
                    )}
                    {skillGapExplanation.learn_first && skillGapExplanation.learn_first.length > 0 && (
                      <div>
                        <p style={s.sectionSubtitle}>Learn These First</p>
                        <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                          {skillGapExplanation.learn_first.map((skill, idx) => (
                            <span key={idx} style={s.learnFirstTag}>{skill}</span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

              </div>

              {/* Suggestions */}
              {suggestions.length > 0 && (
                <div style={s.card}>
                  <h3 style={s.cardTitle}>💡 Actionable Suggestions to Tailor Resume for this Job</h3>
                  <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                    {suggestions.map((sug, idx) => (
                      <div key={idx} style={s.sugRow}>
                        <span style={{ color: "#f59e0b", fontSize: "1.1rem", flexShrink: 0 }}>💡</span>
                        <p style={{ color: "#cbd5e1", fontSize: "0.9rem", lineHeight: 1.5 }}>{sug}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {(technicalQuestions.length > 0 || projectQuestions.length > 0 || resumeQuestions.length > 0 || missingSkillQuestions.length > 0 || behavioralQuestions.length > 0) && (
                <div style={s.card}>
                  <h3 style={s.cardTitle}>🎤 Gemini Interview Questions</h3>

                  {technicalQuestions.length > 0 && (
                    <div style={{ marginBottom: "1rem" }}>
                      <p style={s.sectionSubtitle}>🧠 Technical Questions</p>
                      {technicalQuestions.map((item, idx) => (
                        <div key={idx} style={s.questionRow}>
                          <span style={s.questionIndex}>Q{idx + 1}.</span>
                          <div>
                            <p style={s.questionText}>{item.question}</p>
                            <span style={s.difficultyBadge}>{item.difficulty || "Medium"}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {projectQuestions.length > 0 && (
                    <div style={{ marginBottom: "1rem" }}>
                      <p style={s.sectionSubtitle}>📁 Project Questions</p>
                      {projectQuestions.map((item, idx) => (
                        <div key={idx} style={s.questionRow}>
                          <span style={s.questionIndex}>Q{idx + 1}.</span>
                          <div>
                            <p style={s.questionText}>{item.question}</p>
                            <span style={s.difficultyBadge}>{item.difficulty || "Medium"}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {resumeQuestions.length > 0 && (
                    <div style={{ marginBottom: "1rem" }}>
                      <p style={s.sectionSubtitle}>📄 Resume-Based Questions</p>
                      {resumeQuestions.map((item, idx) => (
                        <div key={idx} style={s.questionRow}>
                          <span style={s.questionIndex}>Q{idx + 1}.</span>
                          <div>
                            <p style={s.questionText}>{item.question}</p>
                            <span style={s.difficultyBadge}>{item.difficulty || "Medium"}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {missingSkillQuestions.length > 0 && (
                    <div style={{ marginBottom: "1rem" }}>
                      <p style={s.sectionSubtitle}>⚠️ Missing Skill Questions</p>
                      {missingSkillQuestions.map((item, idx) => (
                        <div key={idx} style={s.questionRow}>
                          <span style={s.questionIndex}>Q{idx + 1}.</span>
                          <div>
                            <p style={s.questionText}>{item.question}</p>
                            <span style={s.difficultyBadge}>{item.difficulty || "Medium"}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {behavioralQuestions.length > 0 && (
                    <div>
                      <p style={s.sectionSubtitle}>🤝 Behavioral Questions</p>
                      {behavioralQuestions.map((item, idx) => (
                        <div key={idx} style={s.questionRow}>
                          <span style={s.questionIndex}>Q{idx + 1}.</span>
                          <div>
                            <p style={s.questionText}>{item.question}</p>
                            <span style={s.difficultyBadge}>{item.difficulty || "Medium"}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })()}
      </div>
    </div>
  );
}


const s = {
  page: { background: "#05080f", minHeight: "calc(100vh - 64px)", padding: "2rem 1.5rem", position: "relative" },
  glow: {
    position: "absolute", top: 0, left: "30%", width: 600, height: 400, borderRadius: "50%",
    background: "radial-gradient(ellipse, rgba(99,102,241,0.08) 0%, transparent 70%)",
    filter: "blur(60px)", pointerEvents: "none",
  },
  container: { maxWidth: "950px", margin: "0 auto", position: "relative", zIndex: 1 },
  header: { marginBottom: "1.75rem" },
  badge: {
    display: "inline-block", background: "rgba(99,102,241,0.12)", border: "1px solid rgba(99,102,241,0.3)",
    color: "#a5b4fc", borderRadius: "999px", padding: "0.2rem 0.75rem", fontSize: "0.75rem", fontWeight: 700, marginBottom: "0.5rem"
  },
  title: { fontSize: "1.9rem", fontWeight: 800, color: "#f8fafc", letterSpacing: "-0.02em", marginBottom: "0.3rem" },
  subtitle: { fontSize: "0.92rem", color: "#64748b", maxWidth: 650, lineHeight: 1.5 },
  card: { background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: "14px", padding: "1.5rem", marginBottom: "1.5rem" },
  cardTitle: { color: "#38bdf8", fontSize: "1.1rem", fontWeight: 700, marginBottom: "1rem" },
  form: { display: "flex", flexDirection: "column", gap: "1rem" },
  inputGrid: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "1rem" },
  field: { display: "flex", flexDirection: "column", gap: "0.4rem" },
  label: { color: "#cbd5e1", fontSize: "0.85rem", fontWeight: 600 },
  select: { background: "#0f172a", border: "1px solid #334155", color: "#f1f5f9", padding: "0.6rem", borderRadius: "8px", fontSize: "0.88rem" },
  fileInput: { background: "#0f172a", border: "1px solid #334155", color: "#94a3b8", padding: "0.5rem", borderRadius: "8px", fontSize: "0.85rem" },
  textInput: { background: "#0f172a", border: "1px solid #334155", color: "#f1f5f9", padding: "0.65rem", borderRadius: "8px", fontSize: "0.88rem" },
  textarea: { background: "#0f172a", border: "1px solid #334155", color: "#f1f5f9", padding: "0.75rem", borderRadius: "8px", fontSize: "0.88rem", resize: "vertical", fontFamily: "inherit" },
  errorText: { color: "#ef4444", fontSize: "0.85rem", fontWeight: 600 },
  submitBtn: {
    padding: "0.8rem", background: "linear-gradient(135deg, #6366f1, #a855f7)", color: "#fff",
    border: "none", borderRadius: "10px", fontWeight: 700, fontSize: "0.95rem", cursor: "pointer",
    boxShadow: "0 6px 20px rgba(99,102,241,0.35)", transition: "opacity 0.2s"
  },
  statsGrid: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "1rem", marginBottom: "1.5rem" },
  statCard: { background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: "12px", padding: "1rem", display: "flex", gap: "0.75rem", alignItems: "center" },
  statIcon: { fontSize: "1.6rem" },
  statLabel: { color: "#94a3b8", fontSize: "0.78rem", fontWeight: 600, textTransform: "uppercase" },
  statVal: { fontSize: "1.6rem", fontWeight: 800, lineHeight: 1.1 },
  statSub: { color: "#64748b", fontSize: "0.75rem" },
  sectionSubtitle: { color: "#f1f5f9", fontSize: "0.9rem", fontWeight: 600, marginBottom: "0.5rem" },
  kwTag: { background: "rgba(6,182,212,0.12)", color: "#38bdf8", border: "1px solid rgba(6,182,212,0.3)", padding: "0.25rem 0.65rem", borderRadius: "6px", fontSize: "0.8rem", fontWeight: 600 },
  learnFirstTag: { background: "rgba(163,230,53,0.15)", color: "#a3e635", border: "1px solid rgba(163,230,53,0.35)", padding: "0.25rem 0.6rem", borderRadius: "8px", fontSize: "0.8rem", fontWeight: 600 },
  sugRow: { background: "rgba(15,23,42,0.6)", padding: "0.85rem", borderRadius: "8px", border: "1px solid rgba(255,255,255,0.05)", display: "flex", gap: "0.75rem", alignItems: "flex-start" },
  infoBox: { background: "rgba(15,23,42,0.5)", border: "1px solid rgba(255,255,255,0.07)", borderRadius: "10px", padding: "1rem" },
  infoLabel: { color: "#38bdf8", fontSize: "0.82rem", fontWeight: 700, marginBottom: "0.5rem", textTransform: "uppercase" },
  infoVal: { color: "#94a3b8", fontSize: "0.85rem", marginBottom: "0.2rem" },
  phraseRow: { background: "rgba(99,102,241,0.06)", border: "1px solid rgba(99,102,241,0.15)", borderRadius: "10px", padding: "0.85rem", display: "flex", gap: "0.75rem", alignItems: "center" },
  questionRow: { display: "flex", gap: "0.75rem", alignItems: "flex-start", padding: "0.85rem", background: "rgba(15,23,42,0.55)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: "10px", marginBottom: "0.5rem" },
  questionIndex: { color: "#38bdf8", fontSize: "0.88rem", fontWeight: 700, minWidth: "2rem" },
  questionText: { color: "#cbd5e1", fontSize: "0.9rem", lineHeight: 1.5, margin: 0 },
  difficultyBadge: { background: "rgba(16,185,129,0.12)", color: "#4ade80", borderRadius: "999px", padding: "0.25rem 0.65rem", fontSize: "0.75rem", fontWeight: 700, marginTop: "0.35rem", display: "inline-block" },
  phraseArrow: { color: "#6366f1", fontSize: "1.2rem", fontWeight: 700, flexShrink: 0 },
  simBadge: { background: "rgba(99,102,241,0.2)", color: "#a5b4fc", border: "1px solid rgba(99,102,241,0.4)", borderRadius: "6px", padding: "0.2rem 0.5rem", fontSize: "0.78rem", fontWeight: 700, flexShrink: 0 },
  bdRow: { background: "rgba(15,23,42,0.5)", border: "1px solid rgba(255,255,255,0.06)", borderRadius: "10px", padding: "0.9rem 1rem" },
  scorePill: { borderRadius: "999px", padding: "0.15rem 0.6rem", fontSize: "0.8rem", fontWeight: 700 },
  bdMatchedLabel: { color: "#4ade80", fontSize: "0.75rem", fontWeight: 700 },
  bdMissingLabel: { color: "#f87171", fontSize: "0.75rem", fontWeight: 700 },
  bdChip: { borderRadius: "5px", padding: "0.15rem 0.5rem", fontSize: "0.78rem", fontWeight: 600 },
};
