import { useState, useCallback } from "react";
import { useDropzone } from "react-dropzone";
import { useNavigate } from "react-router-dom";
import { resumeApi } from "../services/api";
import { toast } from "react-toastify";

export default function Upload() {
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const navigate = useNavigate();

  const onDrop = useCallback((accepted) => {
    if (accepted[0]) setFile(accepted[0]);
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      "application/pdf": [".pdf"],
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [".docx"],
    },
    maxSize: 10 * 1024 * 1024,
    multiple: false,
  });

  const handleUpload = async () => {
    if (!file) return;
    setLoading(true);
    setProgress(0);
    const ticker = setInterval(() => setProgress((p) => Math.min(p + 8, 90)), 400);
    try {
      // Optional GitHub profile prompt — user can paste username or profile URL
      const githubProfile = window.prompt("Optional: Enter your public GitHub username or profile URL to verify skills (leave blank to skip):", "");
      const { data } = githubProfile ? await resumeApi.uploadWithGithub(file, githubProfile) : await resumeApi.upload(file);
      clearInterval(ticker);
      setProgress(100);
      toast.success("Resume analyzed successfully!");
      setTimeout(() => navigate("/analysis", { state: { result: data } }), 400);
    } catch (err) {
      clearInterval(ticker);
      setProgress(0);
      const msg = err.response?.data?.error || err.message || "Upload failed";
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const fileSizeKB = file ? (file.size / 1024).toFixed(1) : null;

  return (
    <div style={s.page}>
      <div style={s.glow1} />
      <div style={s.glow2} />

      <div style={s.container}>
        {/* Header */}
        <div style={s.header}>
          <div style={s.tag}>AI Analysis</div>
          <h1 style={s.title}>Upload Your Resume</h1>
          <p style={s.sub}>Get an instant ATS score, skill analysis, and personalized career roadmap in seconds.</p>
        </div>

        <div style={s.content}>
          {/* Drop Zone */}
          <div {...getRootProps()} style={{
            ...s.dropzone,
            borderColor: isDragActive ? "#6366f1" : file ? "#22c55e" : "rgba(255,255,255,0.12)",
            background: isDragActive ? "rgba(99,102,241,0.07)" : file ? "rgba(34,197,94,0.04)" : "rgba(255,255,255,0.02)",
            boxShadow: isDragActive ? "0 0 0 3px rgba(99,102,241,0.2)" : "none",
          }}>
            <input {...getInputProps()} />

            {file ? (
              <div style={s.filePreview}>
                <div style={s.fileIconBig}>
                  <span style={{ fontSize: "2.5rem" }}>📄</span>
                </div>
                <div style={s.fileDetails}>
                  <p style={s.fileName}>{file.name}</p>
                  <p style={s.fileMeta}>{fileSizeKB} KB · {file.type.includes("pdf") ? "PDF" : "DOCX"}</p>
                </div>
                <button onClick={(e) => { e.stopPropagation(); setFile(null); setProgress(0); }} style={s.removeBtn}>✕</button>
              </div>
            ) : (
              <div style={s.dropContent}>
                <div style={s.dropIconWrap}>
                  <span style={{ fontSize: "2.5rem" }}>{isDragActive ? "📂" : "☁️"}</span>
                </div>
                <p style={s.dropTitle}>{isDragActive ? "Drop your file here" : "Drag & drop your resume"}</p>
                <p style={s.dropSub}>or <span style={s.dropBrowse}>click to browse</span></p>
                <div style={s.formatBadges}>
                  {["PDF", "DOCX"].map((f) => (
                    <span key={f} style={s.formatBadge}>{f}</span>
                  ))}
                  <span style={s.formatBadge}>Max 10MB</span>
                </div>
              </div>
            )}
          </div>

          {/* Progress bar */}
          {loading && (
            <div style={s.progressWrap}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.4rem" }}>
                <span style={{ fontSize: "0.8rem", color: "#94a3b8" }}>Analyzing with AI...</span>
                <span style={{ fontSize: "0.8rem", color: "#6366f1", fontWeight: 700 }}>{progress}%</span>
              </div>
              <div style={s.progressTrack}>
                <div style={{ ...s.progressFill, width: `${progress}%` }} />
              </div>
            </div>
          )}

          {/* Analyze Button */}
          {file && (
            <button style={{ ...s.analyzeBtn, opacity: loading ? 0.75 : 1 }} onClick={handleUpload} disabled={loading}>
              {loading ? (
                <span style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "0.6rem" }}>
                  <span style={s.spinner} /> Analyzing Resume...
                </span>
              ) : (
                "✦ Analyze Resume with AI →"
              )}
            </button>
          )}

          {/* Tips */}
          <div style={s.tips}>
            <p style={s.tipsTitle}>💡 Tips for best results</p>
            <ul style={s.tipsList}>
              <li>Use a clean, single-column resume layout</li>
              <li>Include specific skills and technologies used</li>
              <li>Add quantifiable achievements (e.g., "improved performance by 40%")</li>
              <li>Ensure contact information is clearly visible</li>
            </ul>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
}

const s = {
  page: {
    background: "#05080f", minHeight: "calc(100vh - 64px)",
    display: "flex", alignItems: "flex-start", justifyContent: "center",
    padding: "3rem 1.5rem", position: "relative",
  },
  glow1: {
    position: "fixed", top: "20%", left: "15%",
    width: 400, height: 400, borderRadius: "50%",
    background: "radial-gradient(circle, rgba(99,102,241,0.12) 0%, transparent 70%)",
    filter: "blur(50px)", pointerEvents: "none",
  },
  glow2: {
    position: "fixed", bottom: "20%", right: "15%",
    width: 350, height: 350, borderRadius: "50%",
    background: "radial-gradient(circle, rgba(168,85,247,0.10) 0%, transparent 70%)",
    filter: "blur(50px)", pointerEvents: "none",
  },
  container: { width: "100%", maxWidth: 580, position: "relative", zIndex: 1 },
  header: { textAlign: "center", marginBottom: "2.5rem" },
  tag: {
    display: "inline-block",
    background: "rgba(99,102,241,0.12)", border: "1px solid rgba(99,102,241,0.25)",
    color: "#a5b4fc", borderRadius: "999px", padding: "0.25rem 0.85rem",
    fontSize: "0.78rem", fontWeight: 600, marginBottom: "0.85rem",
  },
  title: { fontSize: "2rem", fontWeight: 800, color: "#f8fafc", letterSpacing: "-0.02em", marginBottom: "0.5rem" },
  sub: { fontSize: "0.9rem", color: "#64748b", lineHeight: 1.6 },
  content: { display: "flex", flexDirection: "column", gap: "1.25rem" },
  dropzone: {
    border: "2px dashed", borderRadius: "16px",
    cursor: "pointer", transition: "all 0.25s",
    minHeight: 200, display: "flex", alignItems: "center", justifyContent: "center",
    padding: "2rem",
  },
  dropContent: { textAlign: "center" },
  dropIconWrap: {
    width: 72, height: 72, borderRadius: "20px", margin: "0 auto 1rem",
    background: "rgba(99,102,241,0.1)", border: "1px solid rgba(99,102,241,0.2)",
    display: "flex", alignItems: "center", justifyContent: "center",
  },
  dropTitle: { color: "#f1f5f9", fontWeight: 700, fontSize: "1rem", marginBottom: "0.4rem" },
  dropSub: { color: "#64748b", fontSize: "0.88rem", marginBottom: "1rem" },
  dropBrowse: { color: "#6366f1", fontWeight: 600 },
  formatBadges: { display: "flex", gap: "0.5rem", justifyContent: "center", flexWrap: "wrap" },
  formatBadge: {
    padding: "0.2rem 0.65rem", borderRadius: "999px",
    background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)",
    fontSize: "0.75rem", color: "#94a3b8", fontWeight: 600,
  },
  filePreview: {
    display: "flex", alignItems: "center", gap: "1rem",
    width: "100%",
  },
  fileIconBig: {
    width: 60, height: 60, borderRadius: "14px",
    background: "rgba(34,197,94,0.1)", border: "1px solid rgba(34,197,94,0.2)",
    display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
  },
  fileDetails: { flex: 1, minWidth: 0 },
  fileName: { color: "#f1f5f9", fontWeight: 700, fontSize: "0.9rem", marginBottom: "0.25rem", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
  fileMeta: { color: "#22c55e", fontSize: "0.78rem", fontWeight: 600 },
  removeBtn: {
    background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.2)",
    color: "#ef4444", borderRadius: "8px", padding: "0.35rem 0.65rem",
    cursor: "pointer", fontSize: "0.85rem", flexShrink: 0,
  },
  progressWrap: {
    background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)",
    borderRadius: "10px", padding: "0.85rem 1rem",
  },
  progressTrack: { height: 6, background: "rgba(255,255,255,0.08)", borderRadius: 3, overflow: "hidden" },
  progressFill: {
    height: "100%", borderRadius: 3,
    background: "linear-gradient(90deg, #6366f1, #a855f7)",
    transition: "width 0.4s ease",
  },
  analyzeBtn: {
    width: "100%", padding: "1rem",
    background: "linear-gradient(135deg, #6366f1, #a855f7)",
    color: "#fff", border: "none", borderRadius: "12px",
    cursor: "pointer", fontWeight: 700, fontSize: "1rem",
    boxShadow: "0 8px 30px rgba(99,102,241,0.4)",
    transition: "all 0.2s",
  },
  tips: {
    background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.07)",
    borderRadius: "14px", padding: "1.25rem 1.5rem",
  },
  tipsTitle: { color: "#a5b4fc", fontWeight: 700, fontSize: "0.88rem", marginBottom: "0.75rem" },
  tipsList: { paddingLeft: "1.1rem", display: "flex", flexDirection: "column", gap: "0.4rem" },
  spinner: {
    width: 16, height: 16, border: "2px solid rgba(255,255,255,0.3)",
    borderTop: "2px solid #fff", borderRadius: "50%",
    display: "inline-block", animation: "spin 0.7s linear infinite",
  },
};
