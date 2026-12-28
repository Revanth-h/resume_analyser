import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { resumeApi } from "../services/api";
import { toast } from "react-toastify";

export default function History() {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    resumeApi.history()
      .then(({ data }) => setHistory(data))
      .catch(() => toast.error("Failed to load history"))
      .finally(() => setLoading(false));
  }, []);

  const handleView = async (id) => {
    try {
      const { data } = await resumeApi.analysis(id);
      console.log("GET ANALYSIS RESPONSE:", data);
      navigate("/analysis", { state: { result: data } });
    } catch {
      toast.error("Failed to load analysis");
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this resume?")) return;
    try {
      await resumeApi.delete(id);
      setHistory((prev) => prev.filter((r) => r.id !== id));
      toast.success("Deleted successfully");
    } catch {
      toast.error("Delete failed");
    }
  };

  const handleToggleSelect = (id) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return Array.from(next).slice(0, 2);
    });
  };

  const handleCompare = async () => {
    if (selected.length !== 2) {
      toast.error("Select exactly two resumes to compare");
      return;
    }
    try {
      const { data } = await resumeApi.compare(selected[0], selected[1]);
      navigate("/compare", { state: { comparison: data } });
    } catch (e) {
      toast.error("Failed to compare resumes");
    }
  };

  const filtered = history.filter((r) =>
    r.originalFilename?.toLowerCase().includes(search.toLowerCase())
  );

  const getScoreColor = (score) =>
    score >= 80 ? "#22c55e" : score >= 60 ? "#f59e0b" : "#ef4444";

  return (
    <div style={s.page}>
      <div style={s.glow} />

      <div style={s.container}>
        {/* Header */}
        <div style={s.header}>
          <div>
            <div style={s.tag}>Resume History</div>
            <h1 style={s.title}>Your Resume Archive</h1>
            <p style={s.sub}>Browse, view, and manage all your past resume analyses</p>
          </div>
          <button onClick={() => navigate("/upload")} style={s.uploadBtn}>
            + Upload New
          </button>
        </div>

        {/* Search */}
        {history.length > 0 && (
          <div style={s.searchWrap}>
            <span style={s.searchIcon}>🔍</span>
            <input
              style={s.searchInput}
              placeholder="Search by filename..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        )}

        {/* Content */}
        {loading ? (
          <div style={s.loadingState}>
            <div style={s.loadingSpinner} />
            <p style={{ color: "#64748b", marginTop: "1rem" }}>Loading your history...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div style={s.emptyState}>
            <span style={{ fontSize: "3rem" }}>📂</span>
            <h3 style={s.emptyTitle}>{search ? "No results found" : "No resumes yet"}</h3>
            <p style={s.emptyDesc}>{search ? "Try a different search term" : "Upload your first resume to start tracking your progress"}</p>
            {!search && (
              <button onClick={() => navigate("/upload")} style={s.emptyBtn}>Upload Resume →</button>
            )}
          </div>
        ) : (
          <div style={s.tableWrap}>
            {/* Table Header */}
            <div style={s.tableHeader}>
              <span style={s.colFile}>Resume File</span>
              <span style={s.colDate}>Uploaded</span>
              <span style={s.colScore}>ATS Score</span>
              <span style={s.colActions}>Actions</span>
            </div>

            {/* Table Rows */}
            {filtered.map((r, i) => (
              <div key={r.id} style={{ ...s.row, animationDelay: `${i * 0.04}s` }} className="hist-row">
                <div style={s.colFile}>
                  <div style={s.fileIconBox}>📄</div>
                  <div>
                    <p style={s.fileName}>{r.originalFilename}</p>
                    <p style={s.fileSize}>{r.id ? `ID: ${r.id}` : ""}</p>
                  </div>
                </div>
                <div style={s.colDate}>
                  <p style={s.dateMain}>
                    {new Date(r.uploadedAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                  </p>
                  <p style={s.dateTime}>
                    {new Date(r.uploadedAt).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}
                  </p>
                </div>
                <div style={s.colScore}>
                  <span style={{
                    ...s.scoreBadge,
                    background: `${getScoreColor(r.atsScore)}15`,
                    color: getScoreColor(r.atsScore),
                    border: `1px solid ${getScoreColor(r.atsScore)}40`,
                  }}>
                    {r.atsScore || "—"}/100
                  </span>
                </div>
                <div style={{ ...s.colActions, display: "flex", gap: "0.5rem", alignItems: "center" }}>
                  <input type="checkbox" checked={selected.includes(r.id)} onChange={() => handleToggleSelect(r.id)} />
                  <button style={s.viewBtn} onClick={() => handleView(r.id)}>View</button>
                  <button style={s.delBtn} onClick={() => handleDelete(r.id)}>Delete</button>
                </div>
              </div>
            ))}
          </div>
        )}

        {filtered.length > 0 && (
          <>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "1rem" }}>
              <p style={s.footNote}>{filtered.length} resume{filtered.length !== 1 ? "s" : ""} found</p>
              <div>
                <button onClick={handleCompare} style={{ ...s.uploadBtn, padding: "0.5rem 0.9rem", marginLeft: "0.5rem" }} disabled={selected.length !== 2}>Compare Selected</button>
              </div>
            </div>
          </>
        )}
      </div>

      <style>{`
        .hist-row:hover { background: rgba(255,255,255,0.04) !important; }
        input:focus { outline: none; border-color: rgba(99,102,241,0.6) !important; }
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
}

const s = {
  page: { background: "#05080f", minHeight: "calc(100vh - 64px)", padding: "2.5rem 1.5rem", position: "relative" },
  glow: {
    position: "fixed", top: "10%", right: "20%",
    width: 500, height: 400, borderRadius: "50%",
    background: "radial-gradient(ellipse, rgba(99,102,241,0.07) 0%, transparent 70%)",
    filter: "blur(60px)", pointerEvents: "none",
  },
  container: { maxWidth: 1000, margin: "0 auto", position: "relative", zIndex: 1 },
  header: {
    display: "flex", justifyContent: "space-between", alignItems: "flex-start",
    gap: "1rem", marginBottom: "2rem", flexWrap: "wrap",
  },
  tag: {
    display: "inline-block",
    background: "rgba(99,102,241,0.12)", border: "1px solid rgba(99,102,241,0.25)",
    color: "#a5b4fc", borderRadius: "999px", padding: "0.2rem 0.75rem",
    fontSize: "0.75rem", fontWeight: 600, marginBottom: "0.5rem",
  },
  title: { fontSize: "1.9rem", fontWeight: 800, color: "#f8fafc", letterSpacing: "-0.02em", marginBottom: "0.25rem" },
  sub: { fontSize: "0.88rem", color: "#64748b" },
  uploadBtn: {
    padding: "0.65rem 1.25rem",
    background: "linear-gradient(135deg, #6366f1, #a855f7)",
    color: "#fff", border: "none", borderRadius: "10px",
    cursor: "pointer", fontWeight: 700, fontSize: "0.88rem",
    boxShadow: "0 6px 20px rgba(99,102,241,0.35)", whiteSpace: "nowrap",
  },
  searchWrap: {
    display: "flex", alignItems: "center", gap: "0.75rem",
    background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.09)",
    borderRadius: "12px", padding: "0.6rem 1rem", marginBottom: "1.5rem",
  },
  searchIcon: { fontSize: "1rem" },
  searchInput: {
    flex: 1, background: "none", border: "none", color: "#f8fafc",
    fontSize: "0.9rem", outline: "none",
  },
  tableWrap: {
    background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.07)",
    borderRadius: "16px", overflow: "hidden",
  },
  tableHeader: {
    display: "grid", gridTemplateColumns: "2.5fr 1.2fr 1fr 1.1fr",
    padding: "0.8rem 1.25rem", gap: "0.5rem",
    background: "rgba(0,0,0,0.3)",
    fontSize: "0.75rem", fontWeight: 700, color: "#475569",
    textTransform: "uppercase", letterSpacing: "0.06em",
    borderBottom: "1px solid rgba(255,255,255,0.06)",
  },
  row: {
    display: "grid", gridTemplateColumns: "2.5fr 1.2fr 1fr 1.1fr",
    padding: "0.9rem 1.25rem", gap: "0.5rem",
    borderBottom: "1px solid rgba(255,255,255,0.05)",
    alignItems: "center", transition: "background 0.2s",
  },
  colFile: { display: "flex", alignItems: "center", gap: "0.75rem", minWidth: 0 },
  colDate: {},
  colScore: { display: "flex", alignItems: "center" },
  colActions: { display: "flex", gap: "0.5rem", alignItems: "center" },
  fileIconBox: { fontSize: "1.4rem", flexShrink: 0 },
  fileName: { color: "#cbd5e1", fontSize: "0.88rem", fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
  fileSize: { color: "#475569", fontSize: "0.72rem", marginTop: "0.1rem" },
  dateMain: { color: "#94a3b8", fontSize: "0.85rem" },
  dateTime: { color: "#475569", fontSize: "0.72rem", marginTop: "0.1rem" },
  scoreBadge: { padding: "0.25rem 0.7rem", borderRadius: "999px", fontSize: "0.78rem", fontWeight: 700 },
  viewBtn: {
    padding: "0.35rem 0.85rem",
    background: "rgba(99,102,241,0.15)", color: "#a5b4fc",
    border: "1px solid rgba(99,102,241,0.25)", borderRadius: "7px",
    cursor: "pointer", fontSize: "0.8rem", fontWeight: 600, whiteSpace: "nowrap",
  },
  delBtn: {
    padding: "0.35rem 0.75rem",
    background: "rgba(239,68,68,0.1)", color: "#f87171",
    border: "1px solid rgba(239,68,68,0.2)", borderRadius: "7px",
    cursor: "pointer", fontSize: "0.8rem", fontWeight: 600, whiteSpace: "nowrap",
  },
  loadingState: { textAlign: "center", padding: "4rem 2rem" },
  loadingSpinner: {
    width: 40, height: 40, border: "3px solid rgba(99,102,241,0.2)",
    borderTop: "3px solid #6366f1", borderRadius: "50%",
    animation: "spin 0.8s linear infinite", margin: "0 auto",
  },
  emptyState: {
    textAlign: "center", padding: "4rem 2rem",
    background: "rgba(255,255,255,0.02)", border: "1px dashed rgba(99,102,241,0.2)",
    borderRadius: "16px", display: "flex", flexDirection: "column", alignItems: "center", gap: "0.5rem",
  },
  emptyTitle: { fontSize: "1.25rem", fontWeight: 700, color: "#f1f5f9", marginTop: "0.5rem" },
  emptyDesc: { fontSize: "0.88rem", color: "#64748b", maxWidth: 350, textAlign: "center", lineHeight: 1.6 },
  emptyBtn: {
    marginTop: "1rem", padding: "0.7rem 1.5rem",
    background: "linear-gradient(135deg, #6366f1, #a855f7)",
    color: "#fff", border: "none", borderRadius: "10px",
    cursor: "pointer", fontWeight: 700, fontSize: "0.88rem",
    textDecoration: "none",
  },
  footNote: { color: "#334155", fontSize: "0.78rem", marginTop: "1rem", textAlign: "right" },
};
