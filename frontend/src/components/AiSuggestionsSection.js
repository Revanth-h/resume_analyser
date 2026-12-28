import { useState } from "react";
import { detectWeaknessSection } from "../utils/sectionUtils";

export default function AiSuggestionsSection({ suggestions, onWeaknessClick, learningData = {}, onOpenRoadmap }) {
  const [activeTab, setActiveTab] = useState("all");

  if (!suggestions || Object.keys(suggestions).length === 0) {
    return null;
  }


  const strengths = suggestions.strengths || [];
  const weaknesses = suggestions.weaknesses || [];
  const grammarSuggestions = suggestions.grammarSuggestions || suggestions.grammar_improvements || [];
  const wordingImprovements = suggestions.wordingImprovements || suggestions.wordingSuggestions || suggestions.better_wording_suggestions || [];
  const missingSections = suggestions.missingSections || suggestions.missing_sections || [];
  const atsSuggestions = suggestions.atsSuggestions || suggestions.ats_optimization_suggestions || [];
  const missingTechnicalSkills = suggestions.missingTechnicalSkills || suggestions.missing_technical_skills || [];
  const missingSoftSkills = suggestions.missingSoftSkills || suggestions.missing_soft_skills || [];
  const overallRecommendations = suggestions.overallRecommendations || suggestions.overall_recommendations || [];
  const availableSkills = learningData.skills?.all || [
    ...(learningData.skills?.soft_skills || []),
    ...Object.entries(learningData.skills || {})
      .filter(([key]) => key !== "all" && key !== "soft_skills")
      .flatMap(([, values]) => Array.isArray(values) ? values : []),
  ];
  const activeCareer = (learningData.careerRecommendations || []).reduce(
    (best, career) => Number(career.match_score || 0) > Number(best?.match_score || 0) ? career : best,
    null
  );

  const skillDetails = (skill, type) => getSkillDetails({
    skill, type, availableSkills, activeCareer,
    courses: learningData.courseRecommendations || [],
  });

  const tabs = [
    { id: "all", label: "All AI Suggestions" },
    { id: "strengths_weaknesses", label: "Strengths & Weaknesses" },
    { id: "grammar_wording", label: "Grammar & Wording" },
    { id: "ats_sections", label: "ATS & Sections" },
    { id: "skills", label: "Missing Skills" },
  ];

  return (
    <div style={s.container}>
      {/* Header */}
      <div style={s.header}>
        <div>
          <div style={s.badge}>✨ Powered by Gemini AI</div>
          <h2 style={s.title}>AI Resume Improvement Suggestions</h2>
          <p style={s.subtitle}>
            Real-time, section-by-section analysis displaying identified issues, recommended wording, and ATS fixes. Click any weakness below to edit & fix!
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div style={s.tabRow}>
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setActiveTab(t.id)}
            style={{
              ...s.tab,
              ...(activeTab === t.id ? s.activeTab : {}),
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Overall Recommendations */}
      {(activeTab === "all" || activeTab === "strengths_weaknesses") && overallRecommendations.length > 0 && (
        <div style={s.card}>
          <div style={s.cardHeader}>
            <span style={s.icon}>🎯</span>
            <h3 style={s.cardTitle}>Overall High-Impact Recommendations</h3>
          </div>
          <div style={s.recGrid}>
            {overallRecommendations.map((rec, i) => (
              <div key={i} style={s.recItem}>
                <span style={s.recNum}>{i + 1}</span>
                <p style={{ color: "#cbd5e1", fontSize: "0.88rem", lineHeight: 1.5 }}>{rec}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Strengths & Weaknesses */}
      {(activeTab === "all" || activeTab === "strengths_weaknesses") && (
        <div style={s.twoColGrid}>
          {/* Strengths */}
          <div style={{ ...s.card, borderTop: "3px solid #22c55e" }}>
            <div style={s.cardHeader}>
              <span style={s.icon}>✅</span>
              <h3 style={{ ...s.cardTitle, color: "#22c55e" }}>Resume Strengths</h3>
            </div>
            <ul style={s.list}>
              {strengths.map((item, idx) => (
                <li key={idx} style={s.listItem}>
                  <span style={{ color: "#22c55e", fontWeight: 700, marginRight: "0.5rem" }}>✓</span>
                  <span style={{ color: "#cbd5e1" }}>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Weaknesses */}
          <div style={{ ...s.card, borderTop: "3px solid #ef4444" }}>
            <div style={s.cardHeader}>
              <span style={s.icon}>⚠️</span>
              <h3 style={{ ...s.cardTitle, color: "#ef4444" }}>Areas to Improve (Click to Edit & Fix)</h3>
            </div>
            {weaknesses.length > 0 ? (
              <ul style={s.list}>
                {weaknesses.map((item, idx) => {
                  const textVal = typeof item === "string" ? item : item?.text || item?.problem || JSON.stringify(item);
                  const secKey = detectWeaknessSection(item);

                  return (
                    <li
                      key={idx}
                      onClick={() => onWeaknessClick && onWeaknessClick(textVal, secKey)}
                      style={s.clickableWeaknessItem}
                      title="Click to navigate to exact resume section, highlight, and edit text"
                    >
                      <div style={{ display: "flex", alignItems: "flex-start", gap: "0.5rem", flex: 1 }}>
                        <span style={{ color: "#ef4444", fontWeight: 700, marginTop: "2px" }}>!</span>
                        <span style={{ color: "#cbd5e1", fontSize: "0.88rem", lineHeight: 1.4 }}>{textVal}</span>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (onWeaknessClick) onWeaknessClick(textVal, secKey);
                        }}
                        style={{ ...s.fixBadgeBtn, position: "relative", zIndex: 99999, pointerEvents: "auto" }}
                      >
                        ⚡ Locate & Edit
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p style={{ color: "#22c55e", fontSize: "0.88rem", padding: "0.5rem 0" }}>
                🎉 Great news! No critical weaknesses detected in your resume.
              </p>
            )}
          </div>
        </div>
      )}

      {/* Grammar & Wording */}
      {(activeTab === "all" || activeTab === "grammar_wording") && (
        <>
          {/* Grammar Suggestions */}
          {grammarSuggestions.length > 0 && (
            <div style={s.card}>
              <div style={s.cardHeader}>
                <span style={s.icon}>✍️</span>
                <h3 style={s.cardTitle}>Grammar & Action Verb Improvements</h3>
              </div>
              <div style={s.sugStack}>
                {grammarSuggestions.map((item, idx) => (
                  <ComparisonCard key={idx} item={item} category="Grammar" />
                ))}
              </div>
            </div>
          )}

          {/* Wording Improvements */}
          {wordingImprovements.length > 0 && (
            <div style={s.card}>
              <div style={s.cardHeader}>
                <span style={s.icon}>💬</span>
                <h3 style={s.cardTitle}>Better Wording & Impact Enhancements</h3>
              </div>
              <div style={s.sugStack}>
                {wordingImprovements.map((item, idx) => (
                  <ComparisonCard key={idx} item={item} category="Wording" />
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {/* ATS & Missing Sections */}
      {(activeTab === "all" || activeTab === "ats_sections") && (
        <>
          {/* ATS Suggestions */}
          {atsSuggestions.length > 0 && (
            <div style={s.card}>
              <div style={s.cardHeader}>
                <span style={s.icon}>🤖</span>
                <h3 style={s.cardTitle}>ATS Optimization Suggestions</h3>
              </div>
              <div style={s.sugStack}>
                {atsSuggestions.map((item, idx) => (
                  <ComparisonCard key={idx} item={item} category="ATS Fix" />
                ))}
              </div>
            </div>
          )}

          {/* Missing Sections */}
          {missingSections.length > 0 && (
            <div style={s.card}>
              <div style={s.cardHeader}>
                <span style={s.icon}>📋</span>
                <h3 style={s.cardTitle}>Missing Resume Sections</h3>
              </div>
              <div style={s.gridContainer}>
                {missingSections.map((sec, idx) => (
                  <div key={idx} style={s.secBox}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.4rem" }}>
                      <span style={{ color: "#f8fafc", fontWeight: 700, fontSize: "0.9rem" }}>{sec.section}</span>
                      <span style={{
                        padding: "0.15rem 0.5rem", borderRadius: "999px", fontSize: "0.72rem", fontWeight: 700,
                        background: sec.importance === "High" ? "#ef444420" : "#f59e0b20",
                        color: sec.importance === "High" ? "#ef4444" : "#f59e0b",
                        border: `1px solid ${sec.importance === "High" ? "#ef444440" : "#f59e0b40"}`
                      }}>
                        {sec.importance} Priority
                      </span>
                    </div>
                    <p style={{ color: "#94a3b8", fontSize: "0.82rem", lineHeight: 1.4 }}>{sec.recommendation}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {/* Missing Skills */}
      {(activeTab === "all" || activeTab === "skills") && (
        <div style={s.twoColGrid}>
          {/* Technical Skills */}
          <div style={s.card}>
            <div style={s.cardHeader}>
              <span style={s.icon}>💻</span>
              <h3 style={s.cardTitle}>Recommended Technical Skills</h3>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.6rem" }}>
              {missingTechnicalSkills.map((t, idx) => (
                <RecommendedSkill key={idx} item={t} type="technical" accent="#38bdf8" details={skillDetails(t, "technical")} onOpenRoadmap={onOpenRoadmap} />
              ))}
            </div>
          </div>

          {/* Soft Skills */}
          <div style={s.card}>
            <div style={s.cardHeader}>
              <span style={s.icon}>🤝</span>
              <h3 style={s.cardTitle}>Recommended Soft Skills</h3>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.6rem" }}>
              {missingSoftSkills.map((s, idx) => (
                <RecommendedSkill key={idx} item={s} type="soft" accent="#a855f7" details={skillDetails(s, "soft")} onOpenRoadmap={onOpenRoadmap} />
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function RecommendedSkill({ item, type, accent, details, onOpenRoadmap }) {
  const [isOpen, setIsOpen] = useState(false);
  const skill = typeof item === "string" ? item : item?.skill;
  const reason = typeof item === "object" ? item?.reason : null;
  if (!skill) return null;

  return <div style={s.skillRecommendation}>
    <button type="button" onClick={() => setIsOpen((open) => !open)} style={{ ...s.skillSelectButton, borderLeft: `3px solid ${accent}` }} aria-expanded={isOpen}>
      <span style={{ color: accent, fontWeight: 700, fontSize: "0.88rem" }}>{skill}</span>
      <span style={s.skillReason}>{reason || "Select to view available learning details."}</span>
      <span style={{ color: accent, fontWeight: 700 }}>{isOpen ? "−" : "+"}</span>
    </button>
    {isOpen && <div style={s.skillDetailPanel}>
      <DetailRow label="Why recommended" value={reason || "No recommendation reason is available."} />
      <DetailRow label="Skill priority" value={typeof item === "object" && item?.priority ? item.priority : "Not specified"} />
      <DetailRow label="Current skill status" value={details.status} />
      <DetailRow label="Skill gap" value={details.gapStatus} />
      <DetailRow label="Recommended learning path" value={details.learningPath} />
      <div style={s.detailRow}>
        <span style={s.detailLabel}>Existing relevant courses</span>
        {details.courses.length > 0 ? <div style={s.courseLinks}>{details.courses.map((course) => <a key={`${course.title}-${course.url}`} href={course.url} target="_blank" rel="noreferrer" style={s.courseLink}>{course.title} · {course.platform}</a>)}</div> : <span style={s.detailValue}>Learning resources coming soon.</span>}
      </div>
      <DetailRow label="Suggested practice/project" value={details.project} />
      <DetailRow label="Progress" value="No progress data is available for this skill yet." />
      {details.hasRoadmap && onOpenRoadmap && <button type="button" onClick={() => onOpenRoadmap(skill, details.activeCareer)} style={s.roadmapButton}>Open existing Career Roadmap →</button>}
    </div>}
  </div>;
}

function DetailRow({ label, value }) {
  return <div style={s.detailRow}><span style={s.detailLabel}>{label}</span><span style={s.detailValue}>{value}</span></div>;
}

function getSkillDetails({ skill, type, availableSkills, activeCareer, courses }) {
  const matchesSkill = (value) => String(value || "").toLowerCase() === String(typeof skill === "string" ? skill : skill?.skill || "").toLowerCase();
  const isPresent = availableSkills.some(matchesSkill);
  const isRoleSkill = activeCareer?.missing_skills?.some(matchesSkill) || activeCareer?.required_skills?.some(matchesSkill);
  const relevantCourses = courses.filter((course) => matchesSkill(course.skill)).slice(0, 3);
  const hasRoadmap = type === "technical" && Boolean(activeCareer?.roadmap) && isRoleSkill;
  return {
    activeCareer, courses: relevantCourses, hasRoadmap,
    status: isPresent ? "Present in your extracted resume skills" : "Not detected in your extracted resume skills",
    gapStatus: isRoleSkill ? `Included in the existing ${activeCareer.role} skill gap.` : "Not listed in the available career skill gap.",
    learningPath: hasRoadmap ? `Use the existing ${activeCareer.role} 30-60-90 day roadmap: ${activeCareer.roadmap.month1 || "Foundation plan available."}` : "Learning resources coming soon.",
    project: hasRoadmap && activeCareer?.project_idea ? activeCareer.project_idea : "Learning resources coming soon.",
  };
}

function ComparisonCard({ item, category }) {
  const currentContent = item.currentContent || item.current || item.current_text || item.original || "";
  const problemIdentified = item.problemIdentified || item.problem || item.issue || "";
  const improvedVersion = item.improvedVersion || item.improved || item.suggestion || "";
  const reason = item.reason || item.reasonForChange || item.justification || "";

  return (
    <div style={s.compCard}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.75rem" }}>
        <span style={s.catBadge}>{category}</span>
      </div>
      <div style={s.compGrid}>
        {/* Current */}
        <div style={s.boxCurrent}>
          <div style={s.labelCurrent}>❌ Current Content</div>
          <p style={s.boxText}>{currentContent}</p>
        </div>

        {/* Problem */}
        <div style={s.boxProblem}>
          <div style={s.labelProblem}>⚠️ Problem Identified</div>
          <p style={s.boxText}>{problemIdentified}</p>
        </div>

        {/* Improved */}
        <div style={s.boxImproved}>
          <div style={s.labelImproved}>✨ Improved Version</div>
          <p style={s.boxText}>{improvedVersion}</p>
        </div>

        {/* Reason */}
        <div style={s.boxReason}>
          <div style={s.labelReason}>💡 Reason for Improvement</div>
          <p style={s.boxText}>{reason}</p>
        </div>
      </div>
    </div>
  );
}

const s = {
  container: { marginTop: "2rem", marginBottom: "2rem" },
  header: { marginBottom: "1.25rem" },
  badge: {
    display: "inline-block", background: "rgba(99,102,241,0.12)", border: "1px solid rgba(99,102,241,0.3)",
    color: "#a5b4fc", borderRadius: "999px", padding: "0.2rem 0.75rem", fontSize: "0.75rem", fontWeight: 700, marginBottom: "0.4rem"
  },
  title: { fontSize: "1.4rem", fontWeight: 800, color: "#f8fafc", letterSpacing: "-0.02em", marginBottom: "0.25rem" },
  subtitle: { fontSize: "0.85rem", color: "#64748b", maxWidth: 650 },
  tabRow: { display: "flex", gap: "0.4rem", flexWrap: "wrap", marginBottom: "1.25rem" },
  tab: {
    padding: "0.45rem 0.9rem", background: "rgba(255,255,255,0.03)", color: "#94a3b8",
    border: "1px solid rgba(255,255,255,0.08)", borderRadius: "8px", cursor: "pointer",
    fontWeight: 600, fontSize: "0.82rem", transition: "all 0.2s"
  },
  activeTab: { background: "#6366f1", color: "#fff", borderColor: "#6366f1" },
  card: { background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: "14px", padding: "1.25rem", marginBottom: "1.25rem" },
  cardHeader: { display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.85rem" },
  icon: { fontSize: "1.2rem" },
  cardTitle: { color: "#f1f5f9", fontSize: "1rem", fontWeight: 700 },
  recGrid: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "0.65rem" },
  recItem: { background: "rgba(15,23,42,0.6)", padding: "0.75rem", borderRadius: "8px", border: "1px solid rgba(255,255,255,0.05)", display: "flex", gap: "0.65rem", alignItems: "flex-start" },
  recNum: { background: "rgba(99,102,241,0.2)", color: "#a5b4fc", borderRadius: "50%", width: 22, height: 22, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.75rem", fontWeight: 700, flexShrink: 0 },
  twoColGrid: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "1.25rem", marginBottom: "1.25rem" },
  list: { listStyle: "none", padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: "0.6rem" },
  listItem: { display: "flex", alignItems: "flex-start", fontSize: "0.85rem", lineHeight: 1.4 },
  clickableWeaknessItem: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "0.75rem",
    background: "rgba(239, 68, 68, 0.08)",
    border: "1px solid rgba(239, 68, 68, 0.25)",
    padding: "0.65rem 0.85rem",
    borderRadius: "8px",
    cursor: "pointer",
    transition: "all 0.2s ease-in-out",
  },
  fixBadgeBtn: {
    background: "linear-gradient(135deg, #f59e0b, #d97706)",
    color: "#ffffff",
    border: "none",
    padding: "0.35rem 0.75rem",
    borderRadius: "6px",
    fontSize: "0.75rem",
    fontWeight: 700,
    cursor: "pointer",
    flexShrink: 0,
    boxShadow: "0 2px 6px rgba(245, 158, 11, 0.3)",
  },
  sugStack: { display: "flex", flexDirection: "column", gap: "1rem" },
  compCard: { background: "rgba(15,23,42,0.8)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: "10px", padding: "1rem" },
  catBadge: { background: "rgba(99,102,241,0.15)", color: "#a5b4fc", fontSize: "0.72rem", padding: "0.15rem 0.55rem", borderRadius: "6px", fontWeight: 700 },
  compGrid: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "0.65rem" },
  boxCurrent: { background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.25)", padding: "0.75rem", borderRadius: "8px" },
  labelCurrent: { color: "#ef4444", fontSize: "0.72rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.04em", marginBottom: "0.25rem" },
  boxProblem: { background: "rgba(245,158,11,0.08)", border: "1px solid rgba(245,158,11,0.25)", padding: "0.75rem", borderRadius: "8px" },
  labelProblem: { color: "#f59e0b", fontSize: "0.72rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.04em", marginBottom: "0.25rem" },
  boxImproved: { background: "rgba(34,197,94,0.08)", border: "1px solid rgba(34,197,94,0.25)", padding: "0.75rem", borderRadius: "8px" },
  labelImproved: { color: "#22c55e", fontSize: "0.72rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.04em", marginBottom: "0.25rem" },
  boxReason: { background: "rgba(56,189,248,0.08)", border: "1px solid rgba(56,189,248,0.25)", padding: "0.75rem", borderRadius: "8px" },
  labelReason: { color: "#38bdf8", fontSize: "0.72rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.04em", marginBottom: "0.25rem" },
  boxText: { color: "#f1f5f9", fontSize: "0.82rem", lineHeight: 1.45 },
  gridContainer: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "0.75rem" },
  secBox: { background: "rgba(15,23,42,0.6)", padding: "0.85rem", borderRadius: "8px", border: "1px solid rgba(255,255,255,0.06)" },
  skillRow: { background: "rgba(15,23,42,0.6)", padding: "0.6rem 0.85rem", borderRadius: "8px", border: "1px solid rgba(255,255,255,0.05)", display: "flex", gap: "0.65rem", alignItems: "center", flexWrap: "wrap" },
  skillRecommendation: { background: "rgba(15,23,42,0.6)", border: "1px solid rgba(255,255,255,0.05)", borderRadius: "8px", overflow: "hidden" },
  skillSelectButton: { width: "100%", display: "grid", gridTemplateColumns: "minmax(115px, 0.8fr) minmax(0, 2fr) auto", gap: "0.65rem", alignItems: "center", textAlign: "left", padding: "0.7rem 0.85rem", background: "transparent", borderTop: "none", borderRight: "none", borderBottom: "none", color: "inherit", cursor: "pointer" },
  skillReason: { color: "#94a3b8", fontSize: "0.8rem", lineHeight: 1.35 },
  skillDetailPanel: { padding: "0.85rem", borderTop: "1px solid rgba(255,255,255,0.08)", background: "rgba(2,6,23,0.35)", display: "flex", flexDirection: "column", gap: "0.65rem" },
  detailRow: { display: "grid", gridTemplateColumns: "minmax(145px, 0.8fr) minmax(0, 2fr)", gap: "0.7rem", alignItems: "start" },
  detailLabel: { color: "#94a3b8", fontSize: "0.75rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.03em" },
  detailValue: { color: "#cbd5e1", fontSize: "0.82rem", lineHeight: 1.45 },
  courseLinks: { display: "flex", flexDirection: "column", gap: "0.35rem" },
  courseLink: { color: "#38bdf8", fontSize: "0.82rem", textDecoration: "none", fontWeight: 600 },
  roadmapButton: { alignSelf: "flex-start", background: "#38bdf822", color: "#38bdf8", border: "1px solid #38bdf844", borderRadius: "6px", padding: "0.4rem 0.7rem", cursor: "pointer", fontWeight: 700, fontSize: "0.78rem" },
};
