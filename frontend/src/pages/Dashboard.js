import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { jobMatchApi, resumeApi } from "../services/api";

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [history, setHistory] = useState([]);
  const [latestAnalysis, setLatestAnalysis] = useState(null);
  const [latestJobMatch, setLatestJobMatch] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      resumeApi.history(),
      jobMatchApi.history().catch(() => ({ data: [] }))
    ])
      .then(async ([{ data: historyData }, { data: jobMatchData }]) => {
        const resumes = historyData || [];
        setHistory(resumes);
        setLatestJobMatch((jobMatchData || [])[0] || null);

        if (resumes[0]?.id) {
          try {
            const { data } = await resumeApi.analysis(resumes[0].id);
            setLatestAnalysis(data);
          } catch {
            setLatestAnalysis(null);
          }
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);


  const avgAts = history.length
    ? Math.round(history.reduce((s, r) => s + (r.atsScore || 0), 0) / history.length)
    : 0;

  const latestScore = history[0]?.atsScore || null;
  const getScoreColor = (score) => score >= 80 ? "#22c55e" : score >= 60 ? "#f59e0b" : "#ef4444";
  const previousScore = history[1]?.atsScore ?? null;
  const atsImprovement = latestScore !== null && previousScore !== null ? latestScore - previousScore : null;
  const latestJobResult = parseStoredResult(latestJobMatch?.resultJson);
  const jobMatchScore = latestJobMatch?.matchPercentage ?? latestJobResult.match_percentage ?? latestJobResult.matchPercentage ?? null;
  const careerMatches = latestAnalysis?.career_recommendations || [];
  const bestCareerMatch = careerMatches.reduce(
    (best, career) => Number(career.match_score ?? career.matchPercentage ?? 0) > Number(best?.match_score ?? best?.matchPercentage ?? 0) ? career : best,
    null
  );
  const missingSkills = (latestJobResult.missing_skills || latestJobResult.missingSkills || latestJobResult.missing_required_skills || bestCareerMatch?.missing_skills || []).slice(0, 4);

  const viewAiSuggestions = () => {
    if (latestAnalysis) {
      navigate("/analysis", { state: { result: latestAnalysis } });
    } else if (history[0]?.id) {
      resumeApi.analysis(history[0].id)
        .then(({ data }) => navigate("/analysis", { state: { result: data } }))
        .catch(() => navigate("/history"));
    } else {
      navigate("/upload");
    }
  };

  return (
    <div style={s.page}>
      {/* Background glows */}
      <div style={s.glow} />

      <div style={s.container}>
        {/* Welcome Banner */}
        <div style={s.welcomeBanner}>
          <div>
            <div style={s.welcomeTag}>Dashboard</div>
            <h1 style={s.welcomeTitle}>
              Welcome back, <span style={s.userName}>{user?.name?.split(" ")[0]}</span> 👋
            </h1>
            <p style={s.welcomeSub}>Here's an overview of your career progress</p>
          </div>
          <Link to="/upload" style={s.uploadBtn}>
            <span>+ Analyze New Resume</span>
          </Link>
        </div>

        {/* Stat Cards */}
        <div style={s.statsGrid}>
          <StatCard
            label="Resumes Analyzed"
            value={history.length}
            icon="📄"
            accent="#6366f1"
            sub={history.length === 0 ? "Upload your first resume" : `${history.length} total submission${history.length !== 1 ? "s" : ""}`}
          />
          <StatCard
            label="Average ATS Score"
            value={history.length ? `${avgAts}/100` : "—"}
            icon="🎯"
            accent="#a855f7"
            sub={avgAts >= 70 ? "Above target threshold" : avgAts > 0 ? "Needs improvement" : "No data yet"}
          />
          <StatCard
            label="Latest Score"
            value={latestScore ? `${latestScore}/100` : "—"}
            icon="⚡"
            accent={latestScore ? getScoreColor(latestScore) : "#475569"}
            sub={latestScore ? (latestScore >= 70 ? "Strong ATS compatibility" : "Consider improving") : "No uploads yet"}
          />
        </div>

        {/* Quick Actions */}
        <div style={s.actionsSection}>
          <h2 style={s.sectionTitle}>Quick Actions</h2>
          <div style={s.actionsGrid}>
            {[
              { to: "/upload", icon: "📤", label: "Upload Resume", desc: "Analyze a new resume with AI", accent: "#6366f1" },
              { to: "/job-match", icon: "🎯", label: "Job Description Matcher", desc: "Compare resume vs target job spec", accent: "#f59e0b" },
              { to: "/linkedin-optimizer", icon: "💼", label: "LinkedIn Optimizer", desc: "Audit headline & profile for recruiters", accent: "#06b6d4" },
              { to: "/roadmap", icon: "🗺️", label: "Career Roadmap", desc: "View your personalized 90-day plan", accent: "#a855f7" },
              { to: "/history", icon: "📋", label: "Resume History", desc: "Browse all past analysis reports", accent: "#ec4899" },
            ].map((a) => (



              <Link key={a.to} to={a.to} style={s.actionCard} className="action-card">
                <div style={{ ...s.actionIconBox, background: `${a.accent}18`, border: `1px solid ${a.accent}30` }}>
                  <span style={{ fontSize: "1.5rem" }}>{a.icon}</span>
                </div>
                <div>
                  <div style={s.actionLabel}>{a.label}</div>
                  <div style={s.actionDesc}>{a.desc}</div>
                </div>
                <span style={{ ...s.actionArrow, color: a.accent }}>→</span>
              </Link>
            ))}
          </div>
        </div>

        {/* Resume Performance Overview replaces dashboard-level detailed AI suggestions. */}
        {!loading && (
          <section style={s.performanceSection}>
            <div style={s.performanceHeader}>
              <div>
                <h2 style={s.sectionTitle}>Resume Performance Overview</h2>
                <p style={s.performanceSub}>Track qualification signals from your latest resume and job-match analyses.</p>
              </div>
              <button type="button" onClick={viewAiSuggestions} style={s.suggestionsBtn}>
                View AI Suggestions →
              </button>
            </div>
            <div style={s.performanceGrid}>
              <PerformanceItem label="Current ATS Score" value={formatScore(latestScore)} accent={getScoreColor(latestScore || 0)} />
              <PerformanceItem label="Previous ATS Score" value={formatScore(previousScore)} accent="#a855f7" />
              <PerformanceItem
                label="ATS Improvement"
                value={atsImprovement === null ? "—" : `${atsImprovement >= 0 ? "+" : ""}${atsImprovement}`}
                accent={atsImprovement === null ? "#64748b" : atsImprovement >= 0 ? "#22c55e" : "#ef4444"}
              />
              <PerformanceItem label="Job Match Score" value={formatScore(jobMatchScore)} accent="#f59e0b" />
              <PerformanceItem
                label="Top Missing Skills"
                value={missingSkills.length ? missingSkills.join(", ") : "No match data yet"}
                accent="#ec4899"
                compact
              />
              <PerformanceItem
                label="Best Career Match"
                value={bestCareerMatch ? `${bestCareerMatch.role} (${formatScore(bestCareerMatch.match_score ?? bestCareerMatch.matchPercentage)})` : "No career data yet"}
                accent="#06b6d4"
                compact
              />
              <PerformanceItem
                label="Recent Resume Analysis"
                value={history[0] ? history[0].originalFilename : "No resumes analyzed"}
                detail={history[0]?.uploadedAt ? new Date(history[0].uploadedAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "Upload a resume to begin"}
                accent="#6366f1"
                compact
              />
            </div>
          </section>
        )}

        {/* Recent Uploads */}
        {!loading && history.length > 0 && (
          <div style={s.recentSection}>
            <div style={s.recentHeader}>
              <h2 style={s.sectionTitle}>Recent Uploads</h2>
              <Link to="/history" style={s.viewAll}>View all →</Link>
            </div>
            <div style={s.recentList}>
              {history.slice(0, 5).map((r, i) => (
                <div key={r.id} style={{ ...s.recentRow, animationDelay: `${i * 0.05}s` }}
                  onClick={() => navigate("/history")} className="recent-row">
                  <div style={s.fileIcon}>📄</div>
                  <div style={s.fileInfo}>
                    <span style={s.fileName}>{r.originalFilename}</span>
                    <span style={s.fileDate}>{new Date(r.uploadedAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</span>
                  </div>
                  <div style={{ ...s.scoreBadge, background: `${getScoreColor(r.atsScore)}15`, color: getScoreColor(r.atsScore), border: `1px solid ${getScoreColor(r.atsScore)}40` }}>
                    {r.atsScore || "—"}/100
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {!loading && history.length === 0 && (
          <div style={s.emptyState}>
            <div style={s.emptyIcon}>🚀</div>
            <h3 style={s.emptyTitle}>Ready to launch your career?</h3>
            <p style={s.emptyDesc}>Upload your first resume to get an instant ATS score, skill analysis, and personalized roadmap.</p>
            <Link to="/upload" style={s.emptyBtn}>Upload Your First Resume →</Link>
          </div>
        )}
      </div>

      <style>{`
        .action-card:hover { transform: translateY(-3px) !important; border-color: rgba(99,102,241,0.35) !important; }
        .recent-row:hover { background: rgba(255,255,255,0.05) !important; cursor: pointer; }
      `}</style>
    </div>
  );
}

function parseStoredResult(value) {
  if (!value) return {};
  if (typeof value === "object") return value;
  try { return JSON.parse(value); } catch { return {}; }
}

function formatScore(score) {
  return score === null || score === undefined ? "—" : `${Math.round(Number(score))}/100`;
}

function PerformanceItem({ label, value, detail, accent, compact = false }) {
  return (
    <div style={{ ...s.performanceItem, borderLeft: `3px solid ${accent}` }}>
      <p style={s.performanceLabel}>{label}</p>
      <p style={{ ...s.performanceValue, color: accent, fontSize: compact ? "0.95rem" : "1.45rem" }}>{value}</p>
      {detail && <p style={s.performanceDetail}>{detail}</p>}
    </div>
  );
}

function StatCard({ label, value, icon, accent, sub }) {
  return (
    <div style={{ ...ss.card, borderTop: `2px solid ${accent}` }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "0.75rem" }}>
        <span style={{ fontSize: "1.5rem" }}>{icon}</span>
        <div style={{ ...ss.accentDot, background: accent + "22", border: `1px solid ${accent}44` }}>
          <div style={{ width: 6, height: 6, borderRadius: "50%", background: accent }} />
        </div>
      </div>
      <p style={{ ...ss.value, color: accent }}>{value}</p>
      <p style={ss.label}>{label}</p>
      <p style={ss.sub}>{sub}</p>
    </div>
  );
}

const ss = {
  card: {
    background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)",
    borderRadius: "16px", padding: "1.5rem",
  },
  accentDot: { width: 28, height: 28, borderRadius: "8px", display: "flex", alignItems: "center", justifyContent: "center" },
  value: { fontSize: "2.25rem", fontWeight: 800, letterSpacing: "-0.03em", lineHeight: 1 },
  label: { fontSize: "0.85rem", color: "#94a3b8", fontWeight: 600, marginTop: "0.4rem" },
  sub: { fontSize: "0.78rem", color: "#475569", marginTop: "0.25rem" },
};

const s = {
  page: { background: "#05080f", minHeight: "calc(100vh - 64px)", padding: "2rem 1.5rem", position: "relative" },
  glow: {
    position: "absolute", top: 0, left: "30%",
    width: 600, height: 400, borderRadius: "50%",
    background: "radial-gradient(ellipse, rgba(99,102,241,0.08) 0%, transparent 70%)",
    filter: "blur(60px)", pointerEvents: "none",
  },
  container: { maxWidth: "1000px", margin: "0 auto", position: "relative", zIndex: 1 },
  welcomeBanner: {
    display: "flex", justifyContent: "space-between", alignItems: "center",
    flexWrap: "wrap", gap: "1rem", marginBottom: "2rem",
  },
  welcomeTag: {
    display: "inline-block",
    background: "rgba(99,102,241,0.12)", border: "1px solid rgba(99,102,241,0.25)",
    color: "#a5b4fc", borderRadius: "999px", padding: "0.2rem 0.75rem",
    fontSize: "0.75rem", fontWeight: 600, marginBottom: "0.5rem",
  },
  welcomeTitle: { fontSize: "1.9rem", fontWeight: 800, color: "#f8fafc", letterSpacing: "-0.02em", marginBottom: "0.25rem" },
  userName: {
    background: "linear-gradient(135deg, #6366f1, #a855f7)",
    WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text",
  },
  welcomeSub: { fontSize: "0.9rem", color: "#64748b" },
  uploadBtn: {
    padding: "0.7rem 1.5rem",
    background: "linear-gradient(135deg, #6366f1, #a855f7)",
    color: "#fff", borderRadius: "10px", fontWeight: 700, fontSize: "0.9rem",
    textDecoration: "none", boxShadow: "0 6px 20px rgba(99,102,241,0.35)",
    whiteSpace: "nowrap",
  },
  statsGrid: {
    display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
    gap: "1rem", marginBottom: "2rem",
  },
  actionsSection: { marginBottom: "2rem" },
  performanceSection: {
    marginBottom: "2rem", padding: "1.25rem",
    background: "rgba(255,255,255,0.025)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: "16px",
  },
  performanceHeader: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: "1rem", flexWrap: "wrap", marginBottom: "1rem" },
  performanceSub: { color: "#64748b", fontSize: "0.82rem", marginTop: "-0.65rem" },
  suggestionsBtn: {
    border: "1px solid rgba(99,102,241,0.4)", background: "rgba(99,102,241,0.14)", color: "#c7d2fe",
    borderRadius: "9px", padding: "0.65rem 0.9rem", fontSize: "0.82rem", fontWeight: 700, cursor: "pointer", whiteSpace: "nowrap",
  },
  performanceGrid: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: "0.7rem" },
  performanceItem: { minHeight: 84, padding: "0.8rem 0.9rem", background: "rgba(15,23,42,0.5)", borderRadius: "9px" },
  performanceLabel: { color: "#94a3b8", fontSize: "0.72rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.04em", marginBottom: "0.45rem" },
  performanceValue: { fontWeight: 800, lineHeight: 1.25, overflowWrap: "anywhere" },
  performanceDetail: { color: "#64748b", fontSize: "0.72rem", marginTop: "0.3rem" },
  sectionTitle: { fontSize: "1.1rem", fontWeight: 700, color: "#f1f5f9", marginBottom: "1rem" },
  actionsGrid: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "0.75rem" },
  actionCard: {
    display: "flex", alignItems: "center", gap: "1rem",
    background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)",
    borderRadius: "14px", padding: "1.1rem 1.25rem",
    textDecoration: "none", transition: "all 0.25s",
  },
  actionIconBox: { width: 46, height: 46, borderRadius: "12px", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 },
  actionLabel: { fontSize: "0.95rem", fontWeight: 700, color: "#f1f5f9", marginBottom: "0.15rem" },
  actionDesc: { fontSize: "0.78rem", color: "#64748b" },
  actionArrow: { marginLeft: "auto", fontSize: "1.1rem", flexShrink: 0 },
  recentSection: { marginBottom: "2rem" },
  recentHeader: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.75rem" },
  viewAll: { fontSize: "0.85rem", color: "#a5b4fc", fontWeight: 600, textDecoration: "none" },
  recentList: {
    background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.07)",
    borderRadius: "14px", overflow: "hidden",
  },
  recentRow: {
    display: "flex", alignItems: "center", gap: "1rem",
    padding: "0.9rem 1.25rem", borderBottom: "1px solid rgba(255,255,255,0.05)",
    transition: "background 0.2s",
  },
  fileIcon: { fontSize: "1.25rem", flexShrink: 0 },
  fileInfo: { flex: 1, display: "flex", flexDirection: "column", gap: "0.15rem", minWidth: 0 },
  fileName: { color: "#cbd5e1", fontSize: "0.88rem", fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
  fileDate: { color: "#475569", fontSize: "0.75rem" },
  scoreBadge: { padding: "0.2rem 0.65rem", borderRadius: "999px", fontSize: "0.78rem", fontWeight: 700, whiteSpace: "nowrap" },
  emptyState: {
    textAlign: "center", padding: "4rem 2rem",
    background: "rgba(255,255,255,0.02)", border: "1px dashed rgba(99,102,241,0.25)",
    borderRadius: "20px",
  },
  emptyIcon: { fontSize: "3rem", marginBottom: "1rem" },
  emptyTitle: { fontSize: "1.4rem", fontWeight: 700, color: "#f1f5f9", marginBottom: "0.5rem" },
  emptyDesc: { color: "#64748b", fontSize: "0.9rem", maxWidth: 420, margin: "0 auto 1.75rem", lineHeight: 1.6 },
  emptyBtn: {
    display: "inline-block", padding: "0.8rem 1.75rem",
    background: "linear-gradient(135deg, #6366f1, #a855f7)",
    color: "#fff", borderRadius: "10px", fontWeight: 700, fontSize: "0.9rem",
    textDecoration: "none", boxShadow: "0 8px 25px rgba(99,102,241,0.35)",
  },
};
