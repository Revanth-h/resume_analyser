import React, { useState } from "react";

export default function InlineEditor({ sectionTitle, initialText, onSave, onCancel }) {
  const [text, setText] = useState(initialText || "");

  const lineCount = text.split("\n").length;
  const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <span style={styles.title}>✏️ Editing Section: <strong>{sectionTitle}</strong></span>
        <span style={styles.stats}>{lineCount} lines | {wordCount} words</span>
      </div>

      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={Math.max(5, Math.min(lineCount + 2, 18))}
        style={styles.textarea}
        placeholder={`Enter updated content for ${sectionTitle}...`}
      />

      <div style={styles.actions}>
        <button
          type="button"
          onClick={() => onSave(text)}
          style={styles.saveBtn}
        >
          ✓ Apply to Resume
        </button>
        <button
          type="button"
          onClick={onCancel}
          style={styles.cancelBtn}
        >
          Cancel
        </button>
      </div>
    </div>
  );
}

const styles = {
  container: {
    background: "#0f172a",
    border: "2px solid #38bdf8",
    borderRadius: "10px",
    padding: "1rem",
    marginTop: "0.5rem",
    boxShadow: "0 0 20px rgba(56, 189, 248, 0.25)",
  },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "0.6rem",
  },
  title: {
    color: "#f8fafc",
    fontSize: "0.9rem",
  },
  stats: {
    color: "#94a3b8",
    fontSize: "0.78rem",
  },
  textarea: {
    width: "100%",
    background: "#1e293b",
    color: "#f1f5f9",
    border: "1px solid #475569",
    borderRadius: "8px",
    padding: "0.75rem",
    fontFamily: "monospace, 'Fira Code', sans-serif",
    fontSize: "0.88rem",
    lineHeight: "1.5",
    resize: "vertical",
    outline: "none",
    boxSizing: "border-box",
  },
  actions: {
    display: "flex",
    gap: "0.6rem",
    justifyContent: "flex-end",
    marginTop: "0.75rem",
  },
  saveBtn: {
    background: "linear-gradient(135deg, #22c55e, #16a34a)",
    color: "#ffffff",
    border: "none",
    padding: "0.5rem 1.2rem",
    borderRadius: "6px",
    fontWeight: 700,
    fontSize: "0.85rem",
    cursor: "pointer",
    boxShadow: "0 2px 8px rgba(34, 197, 94, 0.3)",
    transition: "all 0.2s",
  },
  cancelBtn: {
    background: "transparent",
    color: "#94a3b8",
    border: "1px solid #475569",
    padding: "0.5rem 1rem",
    borderRadius: "6px",
    fontWeight: 600,
    fontSize: "0.85rem",
    cursor: "pointer",
  },
};
