import { useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import AtsGauge from "../components/AtsGauge";
import SkillBadges from "../components/SkillBadges";
import AiSuggestionsSection from "../components/AiSuggestionsSection";
import ResumePreviewPanel from "../components/ResumePreviewPanel";
import { geminiApi, resumeApi } from "../services/api";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from "recharts";


const STATUS_COLOR = { good: "#22c55e", average: "#f59e0b", poor: "#ef4444" };
const STATUS_BG    = { good: "#22c55e18", average: "#f59e0b18", poor: "#ef444418" };

const PROJECT_PHASE_RULES = [
  { matches: ["rest api", "restful api", "api"], title: "Backend API" },
  { matches: ["spring boot"], title: "Spring Boot Service" },
  { matches: ["microservice"], title: "Service Architecture" },
  { matches: ["redis"], title: "Redis Queue" },
  { matches: ["queue", "worker", "async", "job processing"], title: "Worker Service" },
  { matches: ["postgres", "postgresql", "mysql", "database", "dynamodb", "sql"], title: "Database Persistence" },
  { matches: ["docker", "container"], title: "Docker Deployment" },
  { matches: ["ci/cd", "github actions", "jenkins", "pipeline"], title: "CI/CD Pipeline" },
  { matches: ["jwt", "authentication", "auth"], title: "Authentication" },
  { matches: ["websocket"], title: "Real-time Updates" },
  { matches: ["chart", "analytics"], title: "Analytics Dashboard" },
  { matches: ["accessibility", "a11y"], title: "Accessibility Review" },
  { matches: ["feature engineering"], title: "Feature Engineering" },
  { matches: ["xgboost", "classification"], title: "Model Training" },
  { matches: ["flask", "fastapi", "streamlit"], title: "Application Interface" },
  { matches: ["rag", "langchain"], title: "RAG Pipeline" },
  { matches: ["embedding"], title: "Embeddings" },
  { matches: ["chromadb", "vector database"], title: "Vector Store" },
  { matches: ["kubernetes"], title: "Kubernetes Deployment" },
  { matches: ["terraform"], title: "Infrastructure Provisioning" },
  { matches: ["lambda", "serverless"], title: "Serverless Services" },
  { matches: ["cloudfront", "cdn"], title: "Content Delivery" },
];

function getProjectRationale(activeRole, projectSkills) {
  const suppliedRationale = activeRole.project_rationale || activeRole.project_reason || activeRole.projectRecommendationReason;
  if (suppliedRationale) return suppliedRationale;

  const missingSkills = activeRole.missing_skills || [];
  const relevantSkills = projectSkills.length > 0 ? projectSkills : missingSkills.slice(0, 4);
  if (activeRole.role && relevantSkills.length > 0) {
    return `This project is recommended for the ${activeRole.role} role because it is a role-aligned way to address your missing skills in ${relevantSkills.join(", ")}.`;
  }

  return "Recommendation rationale is not available.";
}

function getProjectPhases(activeRole) {
  const configuredPhases = activeRole.project_phases || activeRole.projectPhases || activeRole.project_plan || activeRole.projectPlan;
  if (Array.isArray(configuredPhases) && configuredPhases.length > 0) {
    return configuredPhases.map((phase, index) => ({
      title: typeof phase === "string" ? phase : phase?.title || phase?.name || `Phase ${index + 1}`,
      detail: typeof phase === "object" ? phase?.detail || phase?.description || "" : "",
    }));
  }

  const projectText = String(activeRole.project_idea || "").toLowerCase();
  return PROJECT_PHASE_RULES
    .filter(({ matches }) => matches.some((term) => projectText.includes(term)))
    .filter((rule, index, rules) => rules.findIndex((candidate) => candidate.title === rule.title) === index)
    .map(({ title }) => ({ title, detail: "" }));
}

const FALLBACK_FIXES = {
  contact_info: [
    "Ensure your full name, email address, phone number, and location are clearly listed at the top.",
    "Add active links to your LinkedIn profile, GitHub portfolio, and personal website."
  ],
  skills: [
    "Include 15+ relevant technical skills categorized by Languages, Frameworks, Databases, and Tools.",
    "Add key soft skills like Communication, Teamwork, Leadership, and Problem Solving."
  ],
  experience: [
    "Start bullet points with strong action verbs: Developed, Architected, Led, Optimized, Managed.",
    "Quantify your achievements with metrics (e.g. 'Improved performance by 35%', 'Managed 5+ projects').",
    "Detail your main responsibilities and technologies used in each role."
  ],
  education: [
    "Specify your degree clearly (e.g., Bachelor of Science in Computer Science, Master of Tech).",
    "Include institution name, graduation year, and GPA if relevant."
  ],
  projects: [
    "List at least 2-3 technical projects with clear titles, tech stacks, and GitHub repository links.",
    "Explain key features, your personal contribution, and technical challenges overcome."
  ],
  certifications: [
    "Add industry-recognized certifications (e.g., AWS, Azure, GCP, Coursera, Meta, NPTEL).",
    "Mention certification title, issuing organization, and issue/expiry dates."
  ],
  formatting: [
    "Use standard ATS-friendly ALL-CAPS section headers: EDUCATION, EXPERIENCE, SKILLS, PROJECTS.",
    "Keep resume length optimal (300–800 words, 1–2 pages).",
    "Avoid tables, multi-column graphics, icons, or images that standard ATS parsers cannot extract."
  ]
};

const FALLBACK_FOUND = {
  contact_info: ["✓ Basic contact information format"],
  skills: ["✓ Skill keywords evaluated"],
  experience: ["✓ Experience section processed"],
  education: ["✓ Education entry evaluated"],
  projects: ["✓ Projects section evaluated"],
  certifications: ["✓ Certifications section processed"],
  formatting: ["✓ Basic text structure analyzed"]
};

export default function Analysis() {
  const { state } = useLocation();
  const navigate  = useNavigate();
  const [result, setResult] = useState(state?.result);
  console.log("RESULT RESUME ID:", result?.resume_id, "RESULT ID:", result?.id);
  
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [downloadingFormat, setDownloadingFormat] = useState(null);
  const savedRawTextRef = useRef(state?.result?.raw_text || state?.result?.parsed?.raw_text || "");
  const [openCategory, setOpenCategory] = useState(null);
  const [activeCareerIndex, setActiveCareerIndex] = useState(0);
  const [highlightedSection, setHighlightedSection] = useState(null);
  const [isProjectBlueprintOpen, setIsProjectBlueprintOpen] = useState(false);
  const [openInterviewQuestion, setOpenInterviewQuestion] = useState(null);
  const [openInterviewAnswer, setOpenInterviewAnswer] = useState(null);
  const [generatedInterviewAnswers, setGeneratedInterviewAnswers] = useState({});
  const [generatingInterviewAnswers, setGeneratingInterviewAnswers] = useState({});
  const [interviewAnswerErrors, setInterviewAnswerErrors] = useState({});

  if (!result) { navigate("/upload"); return null; }

  const handleWeaknessClick = (weaknessText, sectionKey) => {
    console.log("Analysis.js handleWeaknessClick CALLED! sectionKey:", sectionKey);
    setHighlightedSection(null);
    setTimeout(() => {
      console.log("Analysis.js setting highlightedSection to:", sectionKey);
      setHighlightedSection(sectionKey);
    }, 50);
  };

  const handleGenerateInterviewAnswer = async (questionKey, question, activeRole) => {
    setOpenInterviewAnswer(questionKey);
    setGeneratingInterviewAnswers((current) => ({ ...current, [questionKey]: true }));
    setInterviewAnswerErrors((current) => ({ ...current, [questionKey]: "" }));

    try {
      const response = await geminiApi.generateInterviewAnswer({
        question,
        target_role: activeRole.role,
        job_description: result.job_description || result.jobDescription || result.target_job_description || "",
        missing_skills: activeRole.missing_skills || [],
      });
      const generatedAnswer = response.data?.answer;
      if (typeof generatedAnswer !== "string" || !generatedAnswer.trim()) {
        throw new Error("Empty interview answer");
      }
      setGeneratedInterviewAnswers((current) => ({ ...current, [questionKey]: generatedAnswer }));
    } catch (error) {
      const message = error.response?.data?.error || "Try again.";
      setInterviewAnswerErrors((current) => ({ ...current, [questionKey]: message }));
    } finally {
      setGeneratingInterviewAnswers((current) => ({ ...current, [questionKey]: false }));
    }
  };

  const handleSaveFullText = async (newRawText) => {
    const resumeId = result.resume_id || result.id;
    if (!resumeId) {
      toast.error("Resume ID is missing");
      return;
    }
    
    setIsAnalyzing(true);
    try {
      const res = await resumeApi.reanalyze({
        raw_text: newRawText,
        resume_id: resumeId,
      });
      setResult(res.data);
      savedRawTextRef.current = newRawText;
      setHighlightedSection(null);
      toast.success("✨ Resume updated! ATS score & AI analysis regenerated!");
    } catch (err) {
      toast.error(err.response?.data?.error || "Failed to re-analyze resume.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleApplyLocalText = (newRawText) => {
    // Update local state without reanalyzing
    setResult((prev) => {
      const updated = { ...prev, raw_text: newRawText };
      if (updated.parsed) {
        updated.parsed = { ...updated.parsed, raw_text: newRawText };
      }
      return updated;
    });
  };

  const handleSaveToServer = async (currentRawText) => {
    console.log("SAVE RESULT:", result);
    console.log("SAVE RESUME ID:", result?.resume_id);
    
    const resumeId = result.resume_id || result.id;
    console.log("HANDLE SAVE RESUME ID:", resumeId);
    console.log("SAVE URL:", `/api/resumes/${resumeId}/text`);
    
    if (!resumeId) {
      toast.error("Resume ID is missing");
      return;
    }
    
    setIsSaving(true);
    try {
      await resumeApi.updateText(resumeId, currentRawText);
      savedRawTextRef.current = currentRawText;
      toast.success("✓ Resume saved successfully");
    } catch (err) {
      toast.error("❌ Failed to save resume");
    } finally {
      setIsSaving(false);
    }
  };

  const handleDownloadResume = async (format) => {
    const currentRawText = result?.raw_text || result?.parsed?.raw_text || "";
    if (currentRawText !== savedRawTextRef.current) {
      toast.error("Please save your changes before downloading.");
      return;
    }

    const resumeId = result.resume_id || result.id;
    if (!resumeId) {
      toast.error("Resume ID is missing");
      return;
    }

    setDownloadingFormat(format);
    try {
      const response = await resumeApi.download(resumeId, format);
      const fileName = format === "pdf" ? "Edited_Resume.pdf" : "Edited_Resume.docx";
      const url = window.URL.createObjectURL(new Blob([response.data], { type: response.headers["content-type"] }));
      const link = document.createElement("a");
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      toast.error(`Failed to generate the ${format === "pdf" ? "PDF" : "Word document"}. Please try again.`);
    } finally {
      setDownloadingFormat(null);
    }
  };

  const DEFAULT_WEIGHTS = {
    contact_info: 10,
    skills: 25,
    experience: 20,
    education: 15,
    projects: 15,
    certifications: 10,
    formatting: 5,
  };

  const { parsed, skills, ats_score, career_recommendations, course_recommendations } = result;
  const details       = ats_score?.details || {};
  const contributions = ats_score?.contributions || {};
  const weights       = ats_score?.weights || {};
  const labels        = ats_score?.labels || {};

  const chartData = Object.entries(ats_score?.breakdown || {}).map(([key, val]) => {
    const max = weights[key] ?? DEFAULT_WEIGHTS[key] ?? 0;
    let earned = 0;
    if (typeof contributions[key] === "number" && contributions[key] > 0) {
      earned = contributions[key];
    } else if (typeof details[key]?.earned_points === "number" && details[key].earned_points > 0) {
      earned = details[key].earned_points;
    } else {
      earned = Math.round((val / 100) * max * 10) / 10;
    }

    return {
      key,
      name:   (labels[key] || key).replace(/_/g, " "),
      score:  val,
      earned,
      max,
      color:  val >= 80 ? "#22c55e" : val >= 50 ? "#f59e0b" : "#ef4444",
    };
  });

  return (
    <div style={styles.page}>
      <div style={styles.container}>
        <h2 style={styles.heading}>Resume Analysis Report</h2>

        {/* Candidate Info */}
        <section style={styles.card}>
          <h3 style={styles.cardTitle}>Candidate Info</h3>
          <p style={styles.info}><b>Name:</b> {parsed?.name || "—"}</p>
          <p style={styles.info}><b>Email:</b> {parsed?.email || "—"}</p>
          <p style={styles.info}><b>Phone:</b> {parsed?.phone || "—"}</p>
          {parsed?.links?.length > 0 && (
            <p style={styles.info}><b>Links:</b> {parsed.links.join(", ")}</p>
          )}
        </section>

        {/* ATS Score Overview */}
        <section style={styles.card}>
          <h3 style={styles.cardTitle}>ATS Score Overview</h3>
          <div style={styles.atsTop}>
            <AtsGauge score={ats_score?.total || 0} />
            <div style={styles.atsRight}>
              <p style={styles.atsFormula}>
                <b style={{ color: "#38bdf8" }}>How it's calculated:</b> Each category has a max weight.
                Your raw score (0–100) × weight ÷ 100 = points earned. All points sum to your ATS score.
              </p>
              <div style={styles.formulaGrid}>
                {chartData.map((c) => (
                  <div key={c.key} style={{ ...styles.formulaRow, borderLeft: `3px solid ${c.color}` }}>
                    <span style={{ color: "#f1f5f9", fontWeight: 600, fontSize: "0.85rem" }}>{c.name}</span>
                    <span style={{ color: "#94a3b8", fontSize: "0.8rem" }}>
                      {c.score}/100 × {c.max} = <b style={{ color: c.color }}>{c.earned} pts</b>
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Bar chart */}
          <div style={{ marginTop: "1.5rem" }}>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={chartData} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
                <XAxis dataKey="name" tick={{ fill: "#94a3b8", fontSize: 11 }} />
                <YAxis domain={[0, 100]} tick={{ fill: "#94a3b8", fontSize: 11 }} />
                <Tooltip
                  contentStyle={{ background: "#0f172a", border: "1px solid #334155", borderRadius: 8 }}
                  formatter={(val, name, props) => [
                    `${val}/100 (${props.payload.earned}/${props.payload.max} pts)`, "Score"
                  ]}
                />
                <Bar dataKey="score" radius={[4, 4, 0, 0]}>
                  {chartData.map((c) => <Cell key={c.key} fill={c.color} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Per-Category Detailed Breakdown */}
        <section style={styles.card}>
          <h3 style={styles.cardTitle}>Category Breakdown — Click to see how to improve</h3>
          <div style={styles.categoryList}>
            {chartData.map((c) => {
              const detail = details[c.key] || {};
              const isOpen = openCategory === c.key;
              const status = detail.status || (c.score >= 80 ? "good" : c.score >= 50 ? "average" : "poor");

              let found = detail.found && detail.found.length > 0 ? detail.found : [];
              if (found.length === 0 && c.score > 0) {
                found = FALLBACK_FOUND[c.key] || ["✓ Section detected and evaluated"];
              }

              let fixes = detail.fixes && detail.fixes.length > 0 ? detail.fixes : [];
              if (fixes.length === 0 && c.score < 100) {
                fixes = FALLBACK_FIXES[c.key] || ["Add more relevant details and keywords to maximize score in this section."];
              }

              const ptsAvailable = Math.max(0, Math.round((c.max - c.earned) * 10) / 10);

              return (
                <div key={c.key} style={styles.categoryItem}>
                  {/* Header row — always visible */}
                  <div
                    style={{ ...styles.categoryHeader, borderLeft: `4px solid ${c.color}` }}
                    onClick={() => setOpenCategory(isOpen ? null : c.key)}
                  >
                    <div style={styles.catLeft}>
                      <span style={{ color: "#f1f5f9", fontWeight: 600 }}>{c.name}</span>
                      <span style={{ ...styles.statusBadge,
                        background: STATUS_BG[status] || STATUS_BG.poor,
                        color: STATUS_COLOR[status] || STATUS_COLOR.poor }}>
                        {status}
                      </span>
                    </div>
                    <div style={styles.catRight}>
                      {/* Progress bar */}
                      <div style={styles.progressTrack}>
                        <div style={{ ...styles.progressFill,
                          width: `${c.score}%`, background: c.color }} />
                      </div>
                      <span style={{ color: c.color, fontWeight: 700, minWidth: 48, textAlign: "right" }}>
                        {c.score}/100
                      </span>
                      <span style={{ color: "#94a3b8", fontSize: "0.8rem", minWidth: 60, textAlign: "right" }}>
                        {c.earned}/{c.max} pts
                      </span>
                      <span style={{ color: "#64748b", marginLeft: "0.5rem" }}>{isOpen ? "▲" : "▼"}</span>
                    </div>
                  </div>

                  {/* Expanded detail panel */}
                  {isOpen && (
                    <div style={styles.detailPanel}>
                      {/* What was found */}
                      {found.length > 0 && (
                        <div style={styles.detailSection}>
                          <p style={styles.detailLabel}>✅ What was detected</p>
                          {found.map((f, i) => (
                            <p key={i} style={{ color: "#22c55e", fontSize: "0.88rem", marginBottom: "0.2rem" }}>{f}</p>
                          ))}
                        </div>
                      )}

                      {/* How to improve */}
                      {fixes.length > 0 ? (
                        <div style={styles.detailSection}>
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.4rem" }}>
                            <p style={styles.detailLabel}>
                              🔧 How to improve ({c.score < 100 ? `+${ptsAvailable} pts available` : "Max score reached"})
                            </p>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleWeaknessClick(null, c.key);
                              }}
                              style={{
                                background: "#38bdf822",
                                color: "#38bdf8",
                                border: "1px solid #38bdf844",
                                padding: "0.25rem 0.65rem",
                                borderRadius: "4px",
                                cursor: "pointer",
                                fontSize: "0.78rem",
                                fontWeight: 600,
                                position: "relative",
                                zIndex: 10,
                                pointerEvents: "auto",
                              }}
                            >
                              ✏️ Edit Section
                            </button>
                          </div>
                          {fixes.map((fix, i) => (
                            <div key={i} style={styles.fixRow}>
                              <span style={styles.fixBullet}>→</span>
                              <span style={{ color: "#cbd5e1", fontSize: "0.88rem" }}>{fix}</span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                          <p style={{ color: "#22c55e", fontSize: "0.88rem" }}>
                            🎉 This section looks great! No improvements needed.
                          </p>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleWeaknessClick(null, c.key);
                            }}
                            style={{
                              background: "#38bdf822",
                              color: "#38bdf8",
                              border: "1px solid #38bdf844",
                              padding: "0.25rem 0.65rem",
                              borderRadius: "4px",
                              cursor: "pointer",
                              fontSize: "0.78rem",
                              fontWeight: 600,
                              position: "relative",
                              zIndex: 99999,
                              pointerEvents: "auto",
                            }}
                          >
                            ✏️ Edit Section
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Skills */}
        <section style={styles.card}>
          <h3 style={styles.cardTitle}>Extracted Skills</h3>
          {Object.entries(skills || {})
            .filter(([k]) => k !== "all" && k !== "soft_skills" && skills[k]?.length > 0)
            .map(([cat, list]) => (
              <div key={cat} style={{ marginBottom: "1rem" }}>
                <p style={styles.catLabel}>{cat.replace(/_/g, " ")}</p>
                <SkillBadges skills={list} color="#3b82f6" />
              </div>
            ))}
          {skills?.soft_skills?.length > 0 && (
            <div>
              <p style={styles.catLabel}>Soft Skills</p>
              <SkillBadges skills={skills.soft_skills} color="#a855f7" />
            </div>
          )}
        </section>

        {/* GitHub Verification */}
        {result?.github_verification && (
          <section style={styles.card}>
            <h3 style={styles.cardTitle}>GitHub Verification</h3>
            <p style={{ color: "#94a3b8", marginTop: 0 }}>Profile: {result.github_verification.profile} — {result.github_verification.valid ? "Verified" : "Not verified"}</p>
            <div style={{ display: "flex", gap: "1rem", flexWrap: "wrap", marginTop: "0.6rem" }}>
              <div style={{ minWidth: 220 }}>
                <p style={styles.catLabel}>Verified Skills</p>
                <SkillBadges skills={result.github_verification.verified_skills || []} color="#22c55e" />
              </div>
              <div style={{ minWidth: 220 }}>
                <p style={styles.catLabel}>Partially Verified</p>
                <SkillBadges skills={result.github_verification.partially_verified_skills || []} color="#f59e0b" />
              </div>
              <div style={{ minWidth: 220 }}>
                <p style={styles.catLabel}>Resume Only</p>
                <SkillBadges skills={result.github_verification.resume_only_skills || []} color="#64748b" />
              </div>
            </div>

            {result.github_verification.repositories?.length > 0 && (
              <div style={{ marginTop: "1rem" }}>
                <p style={styles.catLabel}>Repository Evidence</p>
                {result.github_verification.repositories.map((r) => (
                  <div key={r.url} style={{ marginBottom: "0.6rem" }}>
                    <a href={r.url} target="_blank" rel="noreferrer" style={{ color: "#38bdf8", fontWeight: 700 }}>{r.name}</a>
                    <div style={{ color: "#94a3b8", fontSize: "0.9rem" }}>{r.description}</div>
                    <div style={{ marginTop: "0.25rem" }}>
                      <SkillBadges skills={r.matched_skills || []} color="#3b82f6" />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* AI Resume Improvement Suggestions Section */}
        <AiSuggestionsSection
          suggestions={
            (() => {
              let suggs = result?.ai_suggestions;
              if (typeof suggs === 'string') {
                try { suggs = JSON.parse(suggs); } catch (e) { suggs = null; }
              }
              if (!suggs && result?.improvement_suggestions) {
                suggs = Array.isArray(result.improvement_suggestions)
                  ? { weaknesses: result.improvement_suggestions }
                  : result.improvement_suggestions;
              }
              return suggs;
            })()
          }
          onWeaknessClick={handleWeaknessClick}
          learningData={{
            skills,
            careerRecommendations: career_recommendations,
            courseRecommendations: course_recommendations,
          }}
          onOpenRoadmap={(selectedSkill, activeRole) => navigate("/roadmap", {
            state: { result, activeRole, selectedSkill }
          })}
        />

        {console.log("Analysis.js pass to ResumePreviewPanel - rawText:", result?.raw_text || result?.parsed?.raw_text || "")}
        {console.log("Analysis.js pass to ResumePreviewPanel - parsedSections:", parsed?.sections)}
        {/* Interactive Resume Inspector & Live Text Editor */}
        <ResumePreviewPanel
          rawText={result?.raw_text || result?.parsed?.raw_text || ""}
          parsedSections={parsed?.sections}
          highlightedSection={highlightedSection}
          onSaveFullText={handleSaveFullText}
          onApplyLocalText={handleApplyLocalText}
          onSaveToServer={handleSaveToServer}
          onDownload={handleDownloadResume}
          hasUnsavedChanges={(result?.raw_text || result?.parsed?.raw_text || "") !== savedRawTextRef.current}
          downloadingFormat={downloadingFormat}
          isSaving={isSaving}
          isAnalyzing={isAnalyzing}
        />

        {/* Loading overlay during re-analysis */}
        {isAnalyzing && (
          <div style={styles.loadingOverlay}>
            <div style={styles.loadingBox}>
              <div style={styles.spinner} />
              <h3 style={{ color: "#f8fafc", margin: "0.75rem 0 0.25rem 0" }}>Re-analyzing Resume...</h3>
              <p style={{ color: "#94a3b8", fontSize: "0.85rem", margin: 0 }}>
                Updating ATS scores, strengths, weaknesses, and recommendations in real-time.
              </p>
            </div>
          </div>
        )}

        {/* Career Guidance & Development Hub */}


        <section style={styles.card}>
          <h3 style={styles.cardTitle}>🚀 Career Guidance & Development Hub</h3>
          <p style={{ color: "#94a3b8", fontSize: "0.88rem", marginBottom: "1.2rem" }}>
            Select a target career path below to explore salary benchmarks, market demand, 30-60-90 day skill roadmaps, portfolio blueprints, and interview preparation.
          </p>

          {career_recommendations?.length > 0 ? (
            <div>
              {/* Role selector tabs */}
              <div style={styles.roleTabs}>
                {career_recommendations.map((c, i) => (
                  <button
                    key={c.role}
                    onClick={() => setActiveCareerIndex(i)}
                    style={{
                      ...styles.roleTab,
                      background: activeCareerIndex === i ? "#38bdf8" : "#0f172a",
                      color: activeCareerIndex === i ? "#0f172a" : "#cbd5e1",
                      borderColor: activeCareerIndex === i ? "#38bdf8" : "#334155",
                    }}
                  >
                    {c.role} ({c.match_score}%)
                  </button>
                ))}
              </div>

              {/* Active Role Details */}
              {(() => {
                const activeRole = career_recommendations[activeCareerIndex] || career_recommendations[0];
                if (!activeRole) return null;

                const roadmap = activeRole.roadmap || {};
                const interviewQ = activeRole.interview_questions || [];
                const projectReasons = Array.isArray(activeRole.reasons)
                  ? activeRole.reasons.filter(Boolean)
                  : [];
                const projectText = String(activeRole.project_idea || "").toLowerCase();
                const projectSkills = (activeRole.missing_skills || []).filter((skill) => projectText.includes(String(skill).toLowerCase()));
                const projectRationale = getProjectRationale(activeRole, projectSkills);
                const projectPhases = getProjectPhases(activeRole);

                return (
                  <div style={styles.guidanceBox}>
                    {/* Header Benchmarks */}
                    <div style={styles.benchmarkGrid}>
                      <div style={styles.benchmarkCard}>
                        <span style={styles.benchmarkIcon}>💰</span>
                        <div>
                          <p style={styles.benchmarkLabel}>Expected Salary Range</p>
                          <p style={styles.benchmarkVal}>{activeRole.salary_range || "₹6 - ₹18 LPA"}</p>
                        </div>
                      </div>
                      <div style={styles.benchmarkCard}>
                        <span style={styles.benchmarkIcon}>📈</span>
                        <div>
                          <p style={styles.benchmarkLabel}>Market Demand & Growth</p>
                          <p style={styles.benchmarkVal}>{activeRole.growth_outlook || "High Demand"}</p>
                        </div>
                      </div>
                      <div style={styles.benchmarkCard}>
                        <span style={styles.benchmarkIcon}>🎯</span>
                        <div>
                          <p style={styles.benchmarkLabel}>Skill Match</p>
                          <p style={{ ...styles.benchmarkVal, color: activeRole.match_score >= 60 ? "#22c55e" : "#f59e0b" }}>
                            {activeRole.match_score}% Match
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Skill Gap Analysis */}
                    <div style={{ marginTop: "1.2rem" }}>
                      <p style={styles.sectionSubtitle}>⚡ Skill Gap & Readiness Assessment</p>
                      {activeRole.missing_skills?.length > 0 ? (
                        <div>
                          <p style={{ color: "#ef4444", fontSize: "0.85rem", marginBottom: "0.4rem" }}>Missing skills to acquire for this role:</p>
                          <SkillBadges skills={activeRole.missing_skills} color="#ef4444" />
                        </div>
                      ) : (
                        <p style={{ color: "#22c55e", fontSize: "0.88rem" }}>🎉 Excellent! You have all the core skills required for this role.</p>
                      )}
                    </div>

                    {/* 30-60-90 Day Roadmap */}
                    <div style={{ marginTop: "1.5rem" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.6rem", flexWrap: "wrap", gap: "0.5rem" }}>
                        <p style={styles.sectionSubtitle}>🗺️ Actionable 30-60-90 Day Career Roadmap</p>
                        <button
                          onClick={() => navigate("/roadmap", { state: { result, activeRole } })}
                          style={{
                            background: "#38bdf822",
                            color: "#38bdf8",
                            border: "1px solid #38bdf844",
                            padding: "0.4rem 0.9rem",
                            borderRadius: "6px",
                            cursor: "pointer",
                            fontWeight: 600,
                            fontSize: "0.85rem",
                            transition: "all 0.2s"
                          }}
                        >
                          Open Detailed 30-60-90 Roadmap Page →
                        </button>
                      </div>
                      <div
                        style={{ ...styles.roadmapGrid, cursor: "pointer" }}
                        onClick={() => navigate("/roadmap", { state: { result, activeRole } })}
                        title="Click to view complete 30-60-90 Day Detailed Roadmap"
                      >
                        <div style={styles.roadmapCard}>
                          <span style={styles.stepBadge}>Day 1 – 30</span>
                          <p style={styles.stepTitle}>Month 1: Core Skills & Foundation</p>
                          <p style={styles.stepDesc}>{roadmap.month1 || "Master core missing skills and strengthen domain fundamentals."}</p>
                          <span style={{ color: "#38bdf8", fontSize: "0.78rem", fontWeight: 600, marginTop: "0.5rem", display: "inline-block" }}>Explore Month 1 Plan →</span>
                        </div>
                        <div style={styles.roadmapCard}>
                          <span style={styles.stepBadge}>Day 31 – 60</span>
                          <p style={styles.stepTitle}>Month 2: Build & Portfolio Project</p>
                          <p style={styles.stepDesc}>{roadmap.month2 || "Construct a high-impact production project to prove technical capability."}</p>
                          <span style={{ color: "#38bdf8", fontSize: "0.78rem", fontWeight: 600, marginTop: "0.5rem", display: "inline-block" }}>Explore Month 2 Plan →</span>
                        </div>
                        <div style={styles.roadmapCard}>
                          <span style={styles.stepBadge}>Day 61 – 90</span>
                          <p style={styles.stepTitle}>Month 3: Interview Prep & Hiring</p>
                          <p style={styles.stepDesc}>{roadmap.month3 || "Target applications, practice system design & mock interviews."}</p>
                          <span style={{ color: "#38bdf8", fontSize: "0.78rem", fontWeight: 600, marginTop: "0.5rem", display: "inline-block" }}>Explore Month 3 Plan →</span>
                        </div>
                      </div>
                    </div>

                    {/* Recommended Portfolio Project Idea */}
                    {activeRole.project_idea && (
                      <div style={styles.projectBox}>
                        <p style={styles.sectionSubtitle}>💡 Recommended Portfolio Project Blueprint</p>
                        <p style={{ color: "#38bdf8", fontWeight: 600, fontSize: "0.95rem", marginBottom: "0.3rem" }}>
                          {activeRole.project_idea}
                        </p>
                        <p style={{ color: "#cbd5e1", fontSize: "0.85rem" }}>
                          Building this project demonstrates real-world application of missing keywords and significantly boosts candidate credibility.
                        </p>
                        <button
                          type="button"
                          onClick={() => setIsProjectBlueprintOpen((open) => !open)}
                          style={styles.projectExpandButton}
                          aria-expanded={isProjectBlueprintOpen}
                        >
                          {isProjectBlueprintOpen ? "Hide Project Details" : "Explore Project Blueprint"}
                        </button>
                        {isProjectBlueprintOpen && (
                          <div style={styles.projectDetails}>
                            <div style={styles.projectDetailRow}>
                              <p style={styles.projectDetailLabel}>Why this project is recommended</p>
                              <p style={styles.projectDetailValue}>{projectRationale}</p>
                              {projectReasons.length > 0 && (
                                <ul style={styles.projectReasonList}>
                                  {projectReasons.map((reason, index) => <li key={index}>{reason}</li>)}
                                </ul>
                              )}
                            </div>
                            <div style={styles.projectDetailRow}>
                              <p style={styles.projectDetailLabel}>Missing skills it addresses</p>
                              {activeRole.missing_skills?.length > 0 ? <SkillBadges skills={activeRole.missing_skills} color="#ef4444" /> : <p style={styles.projectDetailValue}>No missing skills are recorded for this role.</p>}
                            </div>
                            <div style={styles.projectDetailRow}>
                              <p style={styles.projectDetailLabel}>Project implementation plan</p>
                              {projectPhases.length > 0 ? (
                                <div style={styles.projectPhaseGrid}>
                                  {projectPhases.map((phase, index) => (
                                    <div key={`${phase.title}-${index}`} style={styles.projectPhase}>
                                      <span style={styles.stepBadge}>Phase {index + 1}</span>
                                      <p style={styles.projectPhaseTitle}>{phase.title}</p>
                                      {phase.detail && <p style={styles.projectDetailValue}>{phase.detail}</p>}
                                    </div>
                                  ))}
                                </div>
                              ) : <p style={styles.projectDetailValue}>Project implementation phases are not available for this recommendation.</p>}
                            </div>
                            <button type="button" onClick={() => navigate("/roadmap", { state: { result, activeRole } })} style={styles.projectRoadmapButton}>
                              View Roadmap →
                            </button>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Top Interview Questions */}
                    {interviewQ.length > 0 && (
                      <div style={{ marginTop: "1.5rem" }}>
                        <p style={styles.sectionSubtitle}>❓ High-Frequency Technical Interview Questions</p>
                        <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                          {interviewQ.map((questionItem, idx) => {
                            const question = typeof questionItem === "string" ? questionItem : questionItem?.question || questionItem?.text;
                            const existingAnswer = typeof questionItem === "object" ? questionItem?.answer || questionItem?.sample_answer || questionItem?.sampleAnswer : null;
                            const questionKey = `${activeRole.role}-${idx}`;
                            const generatedAnswer = generatedInterviewAnswers[questionKey];
                            const answer = existingAnswer || generatedAnswer;
                            const hasAnswer = typeof answer === "string" && answer.trim().length > 0;
                            const isGeneratingAnswer = generatingInterviewAnswers[questionKey];
                            const hasAnswerError = interviewAnswerErrors[questionKey];
                            const expanded = openInterviewQuestion === questionKey;
                            const showAnswer = openInterviewAnswer === questionKey;
                            return (
                              <div key={questionKey} style={styles.interviewExpandable}>
                                <button type="button" onClick={() => setOpenInterviewQuestion(expanded ? null : questionKey)} style={styles.interviewQuestionButton} aria-expanded={expanded}>
                                  <span style={{ color: "#38bdf8", fontWeight: 700 }}>Q{idx + 1}.</span>
                                  <span style={{ color: "#cbd5e1", fontSize: "0.88rem", flex: 1, textAlign: "left" }}>{question}</span>
                                  <span style={{ color: "#38bdf8", fontWeight: 700 }}>{expanded ? "−" : "+"}</span>
                                </button>
                                {expanded && <div style={styles.interviewDetailPanel}>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (showAnswer) {
                                        setOpenInterviewAnswer(null);
                                      } else if (hasAnswer) {
                                        setOpenInterviewAnswer(questionKey);
                                      } else {
                                        handleGenerateInterviewAnswer(questionKey, question, activeRole);
                                      }
                                    }}
                                    style={styles.showAnswerButton}
                                    disabled={isGeneratingAnswer}
                                  >
                                    {isGeneratingAnswer ? "Generating answer..." : showAnswer ? "Hide Answer" : "Show Answer"}
                                  </button>
                                  {isGeneratingAnswer && <p style={styles.answerUnavailable}>Generating answer...</p>}
                                  {hasAnswerError && !isGeneratingAnswer && <p style={styles.interviewAnswerError}>Unable to generate answer. {hasAnswerError}</p>}
                                  {showAnswer && hasAnswer && <p style={styles.interviewAnswer}>{answer}</p>}
                                </div>}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Resume Impact Strategy */}
                    {activeRole.resume_tip && (
                      <div style={styles.resumeTipBox}>
                        <span style={{ fontSize: "1.3rem" }}>📝</span>
                        <div>
                          <p style={{ color: "#f59e0b", fontWeight: 600, fontSize: "0.88rem" }}>Resume Optimization Strategy</p>
                          <p style={{ color: "#cbd5e1", fontSize: "0.85rem" }}>{activeRole.resume_tip}</p>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>
          ) : (
            <p style={{ color: "#94a3b8" }}>No career recommendations available for the current skills profile.</p>
          )}
        </section>

        {/* Course Recommendations */}
        {course_recommendations?.length > 0 && (
          <section style={styles.card}>
            <h3 style={styles.cardTitle}>🎓 Recommended Upskilling Courses & Domain Experts</h3>
            <p style={{ color: "#94a3b8", fontSize: "0.9rem", marginBottom: "1.25rem" }}>
              Learn from industry-leading instructors and explore their LinkedIn profiles to see how top experts structure their career path and experience.
            </p>
            <div style={styles.courseGrid}>
              {course_recommendations.map((c, i) => (
                <div key={i} style={{ ...styles.courseCard, display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
                  <div>
                    <a href={c.url} target="_blank" rel="noreferrer" style={{ textDecoration: "none" }}>
                      <p style={styles.courseTitle}>{c.title}</p>
                    </a>
                    <div style={{ display: "flex", gap: "0.5rem", alignItems: "center", margin: "0.4rem 0" }}>
                      <span style={{ background: "rgba(99,102,241,0.15)", color: "#a5b4fc", fontSize: "0.75rem", padding: "0.15rem 0.5rem", borderRadius: "6px", fontWeight: 600 }}>
                        {c.platform}
                      </span>
                      <span style={{ color: "#94a3b8", fontSize: "0.8rem" }}>Skill: {c.skill}</span>
                    </div>
                  </div>

                  {c.expert_name && (
                    <div style={{ marginTop: "1rem", paddingTop: "0.75rem", borderTop: "1px solid rgba(255,255,255,0.08)" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.4rem" }}>
                        <span style={{ fontSize: "1.1rem" }}>👤</span>
                        <div>
                          <p style={{ color: "#f8fafc", fontSize: "0.85rem", fontWeight: 700 }}>{c.expert_name}</p>
                          <p style={{ color: "#64748b", fontSize: "0.75rem" }}>{c.expert_title}</p>
                        </div>
                      </div>
                      <a
                        href={c.expert_linkedin}
                        target="_blank"
                        rel="noreferrer"
                        style={{
                          display: "inline-flex", alignItems: "center", gap: "0.35rem",
                          marginTop: "0.35rem", padding: "0.35rem 0.75rem",
                          background: "rgba(6,182,212,0.12)", color: "#38bdf8",
                          border: "1px solid rgba(6,182,212,0.25)", borderRadius: "6px",
                          fontSize: "0.78rem", fontWeight: 600, textDecoration: "none",
                        }}
                      >
                        👔 View Expert LinkedIn Profile →
                      </a>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

const styles = {
  page:          { background: "#0f172a", minHeight: "calc(100vh - 64px)", padding: "2rem" },
  container:     { maxWidth: "960px", margin: "0 auto" },
  heading:       { color: "#f1f5f9", marginBottom: "1.5rem", fontSize: "1.6rem" },
  card:          { background: "#1e293b", borderRadius: "12px", padding: "1.5rem", marginBottom: "1.5rem" },
  cardTitle:     { color: "#38bdf8", marginBottom: "1rem", fontSize: "1.1rem" },
  info:          { color: "#cbd5e1", marginBottom: "0.3rem" },
  atsTop:        { display: "flex", gap: "2rem", alignItems: "flex-start", flexWrap: "wrap" },
  atsRight:      { flex: 1, minWidth: "260px" },
  atsFormula:    { color: "#94a3b8", fontSize: "0.88rem", lineHeight: 1.6, marginBottom: "1rem",
                   background: "#0f172a", padding: "0.75rem", borderRadius: "8px" },
  formulaGrid:   { display: "flex", flexDirection: "column", gap: "0.4rem" },
  formulaRow:    { padding: "0.4rem 0.75rem", background: "#0f172a", borderRadius: "6px",
                   display: "flex", justifyContent: "space-between", alignItems: "center" },
  categoryList:  { display: "flex", flexDirection: "column", gap: "0.6rem" },
  categoryItem:  { borderRadius: "8px", overflow: "hidden", border: "1px solid #334155" },
  categoryHeader:{ display: "flex", justifyContent: "space-between", alignItems: "center",
                   padding: "0.85rem 1rem", background: "#0f172a", cursor: "pointer",
                   gap: "1rem", flexWrap: "wrap" },
  catLeft:       { display: "flex", alignItems: "center", gap: "0.75rem" },
  catRight:      { display: "flex", alignItems: "center", gap: "0.75rem", flexWrap: "wrap" },
  statusBadge:   { padding: "0.15rem 0.6rem", borderRadius: "999px", fontSize: "0.75rem", fontWeight: 600 },
  progressTrack: { width: "100px", height: "6px", background: "#1e293b", borderRadius: "3px", overflow: "hidden" },
  progressFill:  { height: "100%", borderRadius: "3px", transition: "width 0.4s" },
  detailPanel:   { padding: "1rem 1.2rem", background: "#1e293b",
                   borderTop: "1px solid #334155", display: "flex", flexDirection: "column", gap: "1rem" },
  detailSection: { display: "flex", flexDirection: "column", gap: "0.3rem" },
  detailLabel:   { color: "#f1f5f9", fontWeight: 600, fontSize: "0.88rem", marginBottom: "0.3rem" },
  fixRow:        { display: "flex", gap: "0.5rem", alignItems: "flex-start" },
  fixBullet:     { color: "#f59e0b", fontWeight: 700, marginTop: "1px", flexShrink: 0 },
  catLabel:      { color: "#94a3b8", fontSize: "0.8rem", textTransform: "uppercase",
                   letterSpacing: "0.05em", marginBottom: "0.4rem" },
  roleTabs:        { display: "flex", gap: "0.5rem", flexWrap: "wrap", marginBottom: "1.2rem" },
  roleTab:         { padding: "0.5rem 1rem", borderRadius: "8px", border: "1px solid", cursor: "pointer", fontWeight: 600, fontSize: "0.85rem", transition: "all 0.2s" },
  guidanceBox:     { background: "#0f172a", borderRadius: "10px", padding: "1.2rem", border: "1px solid #334155" },
  benchmarkGrid:   { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "0.75rem" },
  benchmarkCard:   { background: "#1e293b", padding: "0.85rem", borderRadius: "8px", display: "flex", gap: "0.75rem", alignItems: "center" },
  benchmarkIcon:   { fontSize: "1.4rem" },
  benchmarkLabel:  { color: "#94a3b8", fontSize: "0.75rem", textTransform: "uppercase", letterSpacing: "0.04em" },
  benchmarkVal:    { color: "#f1f5f9", fontWeight: 700, fontSize: "0.95rem" },
  sectionSubtitle: { color: "#f1f5f9", fontWeight: 600, fontSize: "1rem", marginBottom: "0.6rem" },
  roadmapGrid:     { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "0.75rem" },
  roadmapCard:     { background: "#1e293b", padding: "0.85rem", borderRadius: "8px", borderLeft: "3px solid #38bdf8" },
  stepBadge:       { background: "#38bdf822", color: "#38bdf8", fontSize: "0.75rem", fontWeight: 700, padding: "0.1rem 0.5rem", borderRadius: "4px" },
  stepTitle:       { color: "#f1f5f9", fontWeight: 600, fontSize: "0.9rem", margin: "0.4rem 0 0.2rem 0" },
  stepDesc:        { color: "#cbd5e1", fontSize: "0.82rem", lineHeight: 1.5 },
  projectBox:      { marginTop: "1.5rem", background: "#1e293b", padding: "1rem", borderRadius: "8px", border: "1px dashed #38bdf8" },
  interviewRow:    { background: "#1e293b", padding: "0.6rem 0.85rem", borderRadius: "6px", display: "flex", gap: "0.6rem" },
  projectExpandButton: { background: "#38bdf822", color: "#38bdf8", border: "1px solid #38bdf844", borderRadius: "6px", padding: "0.4rem 0.75rem", cursor: "pointer", fontSize: "0.78rem", fontWeight: 700 },
  projectDetails: { borderTop: "1px solid #334155", marginTop: "0.9rem", paddingTop: "0.9rem", display: "flex", flexDirection: "column", gap: "0.9rem" },
  projectDetailRow: { display: "flex", flexDirection: "column", gap: "0.35rem" },
  projectDetailLabel: { color: "#94a3b8", fontSize: "0.75rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.03em" },
  projectDetailValue: { color: "#cbd5e1", fontSize: "0.85rem", lineHeight: 1.45 },
  projectReasonList: { color: "#cbd5e1", fontSize: "0.85rem", lineHeight: 1.45, margin: "0", paddingLeft: "1.2rem" },
  projectPhaseGrid: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: "0.6rem" },
  projectPhase: { background: "#0f172a", borderRadius: "7px", padding: "0.7rem", borderLeft: "3px solid #38bdf8" },
  projectPhaseTitle: { color: "#f1f5f9", fontWeight: 600, fontSize: "0.85rem", margin: "0.45rem 0 0" },
  projectRoadmapButton: { alignSelf: "flex-start", background: "#38bdf822", color: "#38bdf8", border: "1px solid #38bdf844", borderRadius: "6px", padding: "0.45rem 0.8rem", cursor: "pointer", fontWeight: 700, fontSize: "0.8rem" },
  interviewExpandable: { background: "#1e293b", borderRadius: "6px", overflow: "hidden" },
  interviewQuestionButton: { width: "100%", display: "flex", alignItems: "center", gap: "0.6rem", background: "transparent", border: "none", color: "inherit", padding: "0.65rem 0.85rem", cursor: "pointer" },
  interviewDetailPanel: { borderTop: "1px solid #334155", padding: "0.65rem 0.85rem", background: "#0f172a" },
  showAnswerButton: { background: "#a855f722", color: "#c084fc", border: "1px solid #a855f744", borderRadius: "5px", padding: "0.3rem 0.6rem", cursor: "pointer", fontSize: "0.75rem", fontWeight: 700 },
  interviewAnswer: { color: "#cbd5e1", fontSize: "0.85rem", lineHeight: 1.45, marginTop: "0.6rem", whiteSpace: "pre-line" },
  interviewAnswerError: { color: "#fca5a5", fontSize: "0.8rem", margin: "0.6rem 0 0" },
  answerUnavailable: { color: "#94a3b8", fontSize: "0.8rem", margin: 0 },
  resumeTipBox:    { marginTop: "1.5rem", background: "#f59e0b15", padding: "0.85rem", borderRadius: "8px", border: "1px solid #f59e0b44", display: "flex", gap: "0.75rem", alignItems: "center" },
  courseGrid:      { display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: "1rem" },
  courseCard:      { background: "#0f172a", borderRadius: "8px", padding: "1rem", textDecoration: "none", display: "block" },
  courseTitle:     { color: "#f1f5f9", fontWeight: 600, marginBottom: "0.3rem" },
  coursePlatform:  { color: "#38bdf8", fontSize: "0.85rem", marginBottom: "0.2rem" },
  courseSkill:     { color: "#94a3b8", fontSize: "0.8rem" },
  loadingOverlay: {
    position: "fixed",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    background: "rgba(15, 23, 42, 0.85)",
    backdropFilter: "blur(6px)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 9999,
  },
  loadingBox: {
    background: "#1e293b",
    border: "1px solid #38bdf8",
    borderRadius: "14px",
    padding: "2rem",
    textAlign: "center",
    boxShadow: "0 10px 30px rgba(0,0,0,0.5)",
    maxWidth: "400px",
  },
  spinner: {
    width: "48px",
    height: "48px",
    margin: "0 auto",
    border: "4px solid rgba(56, 189, 248, 0.2)",
    borderTop: "4px solid #38bdf8",
    borderRadius: "50%",
    animation: "spin 1s linear infinite",
  },
};
