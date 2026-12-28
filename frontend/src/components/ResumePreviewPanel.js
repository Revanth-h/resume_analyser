import React, { useState, useEffect, useRef } from "react";
import InlineEditor from "./InlineEditor";
import { normalizeSectionKey } from "../utils/sectionUtils";


export default function ResumePreviewPanel({
  rawText,
  parsedSections,
  highlightedSection,
  onSaveFullText,
  onApplyLocalText,
  onSaveToServer,
  onDownload,
  hasUnsavedChanges,
  downloadingFormat,
  isSaving,
  isAnalyzing,
}) {
  const [editingSectionKey, setEditingSectionKey] = useState(null);
  const sectionRefs = useRef({});

  // Helper to segment rawText into section blocks
  const sections = parseRawTextToSections(rawText, parsedSections);

  // Auto-scroll & pulse highlight when highlightedSection changes
  useEffect(() => {
    if (!highlightedSection) return;
    // Normalize the incoming key before looking up sectionRefs
    const normalizedKey = normalizeSectionKey(highlightedSection);
    console.log("ResumePreviewPanel highlightedSection:", highlightedSection, "-> normalized:", normalizedKey);
    console.log("ResumePreviewPanel available refs:", Object.keys(sectionRefs.current));
    const ref = sectionRefs.current[normalizedKey];
    if (ref) {
      ref.scrollIntoView({ behavior: "smooth", block: "center" });
      setEditingSectionKey(normalizedKey);
    } else {
      // Fallback: if still no match, open the formatting (full-text) section
      console.warn("No ref for normalized key:", normalizedKey, "— falling back to 'formatting'");
      const fallbackRef = sectionRefs.current["formatting"];
      if (fallbackRef) {
        fallbackRef.scrollIntoView({ behavior: "smooth", block: "center" });
        setEditingSectionKey("formatting");
      }
    }
  }, [highlightedSection]);

  const handleApplySection = (sectionKey, updatedSectionText) => {
    const newFullText = reconstructRawText(rawText, sections, sectionKey, updatedSectionText);
    setEditingSectionKey(null);
    if (onApplyLocalText) {
      onApplyLocalText(newFullText);
    }
  };

  return (
    <div style={styles.card} id="resume-preview-panel">
      <div style={styles.cardHeader}>
        <div>
          <h3 style={styles.cardTitle}>📄 Interactive Resume Inspector & Live Editor</h3>
          <p style={styles.subtitle}>
            Click any issue in the <strong>Weaknesses</strong> section to auto-locate, highlight, and inline edit the resume text below.
          </p>
        </div>
        <button
          onClick={() => onSaveToServer && onSaveToServer(rawText)}
          disabled={isSaving}
          style={{
            ...styles.saveGlobalBtn,
            opacity: isSaving ? 0.7 : 1,
            cursor: isSaving ? "not-allowed" : "pointer"
          }}
        >
          {isSaving ? "⏳ Saving..." : "💾 Save Changes"}
        </button>
        <div style={styles.downloadActions}>
          <button
            type="button"
            onClick={() => onDownload && onDownload("pdf")}
            disabled={Boolean(downloadingFormat)}
            style={{ ...styles.downloadBtn, opacity: downloadingFormat ? 0.7 : 1 }}
          >
            {downloadingFormat === "pdf" ? "Generating PDF..." : "Download PDF"}
          </button>
          <button
            type="button"
            onClick={() => onDownload && onDownload("docx")}
            disabled={Boolean(downloadingFormat)}
            style={{ ...styles.downloadBtn, opacity: downloadingFormat ? 0.7 : 1 }}
          >
            {downloadingFormat === "docx" ? "Generating Word document..." : "Download Word"}
          </button>
          {hasUnsavedChanges && <span style={styles.unsavedHint}>Save changes before downloading</span>}
        </div>
      </div>

      <div style={styles.container}>
        {sections.map((sec) => {
          const isHighlighted = highlightedSection === sec.key;
          const isEditing = editingSectionKey === sec.key;

          return (
            <div
              key={sec.key}
              ref={(el) => {
                console.log("SECTION REF CALLBACK:", sec.key, el);
                if (el) {
                  sectionRefs.current[sec.key] = el;
                }
              }}
              style={{
                ...styles.sectionBlock,
                ...(isHighlighted ? styles.highlightedBlock : {}),
              }}
            >
              <div style={styles.sectionHeader}>
                <div style={styles.sectionTitleRow}>
                  <span style={{
                    ...styles.sectionTitle,
                    color: isHighlighted ? "#f59e0b" : "#38bdf8",
                  }}>
                    {sec.title}
                  </span>
                  {isHighlighted && (
                    <span style={styles.pulseBadge}>⚠️ Targeted Issue Area</span>
                  )}
                </div>

                {!isEditing && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setEditingSectionKey(sec.key);
                    }}
                    style={{
                      ...styles.editBtn,
                      ...(isHighlighted ? styles.editBtnHighlighted : {}),
                    }}
                  >
                    ✏️ Edit Section
                  </button>
                )}
              </div>

              {isEditing ? (
                <InlineEditor
                  sectionTitle={sec.title}
                  initialText={sec.content}
                  onSave={(newText) => handleApplySection(sec.key, newText)}
                  onCancel={() => setEditingSectionKey(null)}
                />
              ) : (
                <pre style={{
                  ...styles.preText,
                  ...(isHighlighted ? styles.preTextHighlighted : {}),
                }}>
                  {sec.content.trim() || "(No text content found for this section)"}
                </pre>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// Splits raw resume text into sections based on recognized headers or parsed sections
function parseRawTextToSections(rawText, parsedSections) {
  const result = [];
  const HEADER_PATTERNS = [
    {
      key: "contact_info",
      title: "CONTACT & HEADER INFO",
      keywords: ["contact", "personal information", "personal info", "phone", "email", "address", "linkedin", "github", "header"],
    },
    {
      key: "summary",
      title: "SUMMARY / OBJECTIVE",
      keywords: ["summary", "profile", "objective", "about me", "professional summary", "career objective", "professional profile", "overview"],
    },
    {
      key: "experience",
      title: "WORK EXPERIENCE",
      keywords: ["experience", "work history", "employment", "professional experience", "work experience", "career history", "employment history", "work_experience", "positions held"],
    },
    {
      key: "skills",
      title: "SKILLS & TECHNOLOGIES",
      keywords: ["skills", "technical skills", "core competencies", "technologies", "tech stack", "tools", "expertise", "technical_skills", "competencies"],
    },
    {
      key: "education",
      title: "EDUCATION",
      keywords: ["education", "academic", "academic background", "qualifications", "academic qualifications", "educational background"],
    },
    {
      key: "projects",
      title: "PROJECTS",
      keywords: ["projects", "personal projects", "academic projects", "key projects", "portfolio", "side projects"],
    },
    {
      key: "certifications",
      title: "CERTIFICATIONS & COURSES",
      keywords: ["certifications", "certificates", "courses", "training", "licenses", "awards", "achievements", "accomplishments"],
    },
    {
      key: "formatting",
      title: "FORMATTING & OVERALL RESUME TEXT",
      keywords: ["formatting", "format", "layout", "style", "structure"],
    },
  ];

  if (rawText) {
    const lines = rawText.split("\n");
    let currentKey = "contact_info";
    let currentTitle = "CONTACT & HEADER INFO";
    let currentLines = [];

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const trimmed = line.trim().toLowerCase();

      let matchedHeader = null;
      if (trimmed.length > 0 && trimmed.length < 60) {
        for (const pattern of HEADER_PATTERNS) {
          if (pattern.keywords.some((kw) =>
            trimmed === kw ||
            trimmed.startsWith(kw + ":") ||
            trimmed.endsWith(kw) ||
            trimmed.replace(/[^a-z\s]/g, "").trim() === kw
          )) {
            matchedHeader = pattern;
            break;
          }
        }
      }

      if (matchedHeader && currentLines.length > 0) {
        result.push({ key: currentKey, title: currentTitle, content: currentLines.join("\n") });
        currentKey = matchedHeader.key;
        currentTitle = matchedHeader.title;
        currentLines = [line];
      } else {
        currentLines.push(line);
      }
    }

    if (currentLines.length > 0) {
      result.push({ key: currentKey, title: currentTitle, content: currentLines.join("\n") });
    }
  }

  // Deduplicate by key: merge content of sections with the same key
  const dedupedMap = new Map();
  for (const sec of result) {
    if (dedupedMap.has(sec.key)) {
      dedupedMap.get(sec.key).content += "\n" + sec.content;
    } else {
      dedupedMap.set(sec.key, { ...sec });
    }
  }
  const deduped = Array.from(dedupedMap.values());

  // Ensure all standard section keys exist if missing
  const existingKeys = new Set(deduped.map((r) => r.key));
  let fallbackFormattingText = rawText;

  if (!fallbackFormattingText && parsedSections) {
    fallbackFormattingText = Object.values(parsedSections)
      .flat()
      .filter((l) => typeof l === "string")
      .join("\n");
  }

  for (const hp of HEADER_PATTERNS) {
    if (!existingKeys.has(hp.key)) {
      if (hp.key === "formatting") {
        deduped.push({ key: "formatting", title: hp.title, content: fallbackFormattingText || "No text available." });
      } else {
        const parsedContent = parsedSections?.[hp.key];
        if (parsedContent && Array.isArray(parsedContent) && parsedContent.length > 0) {
          deduped.push({ key: hp.key, title: hp.title, content: parsedContent.join("\n") });
        }
      }
    }
  }

  return deduped;
}

// Reconstructs raw text when one section is edited
function reconstructRawText(originalRawText, sections, editedKey, newSectionContent) {
  const targetSection = sections.find((sec) => sec.key === editedKey);
  if (editedKey === "formatting" && targetSection && targetSection.content === originalRawText) {
    return newSectionContent;
  }

  const updatedSections = sections
    .filter((sec) => sec.key !== "formatting" || editedKey === "formatting")
    .map((sec) => {
      if (sec.key === editedKey) {
        return newSectionContent;
      }
      return sec.content;
    });

  return updatedSections.filter(Boolean).join("\n\n");
}

const styles = {
  card: {
    background: "#1e293b",
    borderRadius: "12px",
    padding: "1.5rem",
    marginTop: "2rem",
    marginBottom: "2rem",
    border: "1px solid #334155",
  },
  cardHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: "1.2rem",
  },
  downloadActions: {
    display: "flex",
    flexWrap: "wrap",
    justifyContent: "flex-end",
    gap: "0.5rem",
    alignItems: "center",
  },
  downloadBtn: {
    background: "#0f766e",
    color: "#ffffff",
    border: "none",
    borderRadius: "6px",
    padding: "0.55rem 0.8rem",
    fontSize: "0.8rem",
    fontWeight: 700,
    cursor: "pointer",
  },
  unsavedHint: {
    color: "#fbbf24",
    fontSize: "0.75rem",
    flexBasis: "100%",
    textAlign: "right",
  },
  cardTitle: {
    color: "#38bdf8",
    fontSize: "1.2rem",
    fontWeight: 700,
    marginBottom: "0.25rem",
  },
  subtitle: {
    color: "#94a3b8",
    fontSize: "0.85rem",
  },
  container: {
    display: "flex",
    flexDirection: "column",
    gap: "1rem",
  },
  sectionBlock: {
    background: "#0f172a",
    borderRadius: "8px",
    padding: "1rem 1.25rem",
    border: "1px solid #334155",
    transition: "all 0.3s ease",
  },
  highlightedBlock: {
    borderColor: "#f59e0b",
    background: "rgba(245, 158, 11, 0.08)",
    boxShadow: "0 0 20px rgba(245, 158, 11, 0.25)",
  },
  sectionHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "0.6rem",
    paddingBottom: "0.4rem",
    borderBottom: "1px solid #1e293b",
  },
  sectionTitleRow: {
    display: "flex",
    alignItems: "center",
    gap: "0.75rem",
  },
  sectionTitle: {
    fontWeight: 700,
    fontSize: "0.92rem",
    letterSpacing: "0.05em",
  },
  pulseBadge: {
    background: "#f59e0b25",
    color: "#f59e0b",
    border: "1px solid #f59e0b66",
    fontSize: "0.72rem",
    fontWeight: 700,
    padding: "0.15rem 0.55rem",
    borderRadius: "999px",
  },
  editBtn: {
    background: "rgba(56, 189, 248, 0.12)",
    color: "#38bdf8",
    border: "1px solid rgba(56, 189, 248, 0.3)",
    borderRadius: "6px",
    padding: "0.3rem 0.75rem",
    fontSize: "0.78rem",
    fontWeight: 600,
    cursor: "pointer",
    transition: "all 0.2s",
    position: "relative",
    zIndex: 99999,
    pointerEvents: "auto",
  },
  editBtnHighlighted: {
    background: "linear-gradient(135deg, #f59e0b, #d97706)",
    color: "#ffffff",
    border: "none",
    fontWeight: 700,
    boxShadow: "0 2px 8px rgba(245, 158, 11, 0.4)",
    position: "relative",
    zIndex: 99999,
    pointerEvents: "auto",
  },
  preText: {
    color: "#cbd5e1",
    fontSize: "0.86rem",
    lineHeight: "1.55",
    fontFamily: "monospace, 'Fira Code', sans-serif",
    whiteSpace: "pre-wrap",
    wordBreak: "break-word",
    margin: 0,
    position: "relative",
    zIndex: 1,
  },
  preTextHighlighted: {
    color: "#fff",
  },
};
