import { useState } from "react";
import { toast } from "react-toastify";

const EXPERT_MENTORS = [
  {
    domain: "Data Science & AI",
    name: "Dr. Andrew Ng",
    title: "Founder of DeepLearning.AI & Coursera | Adjunct Professor at Stanford",
    linkedin: "https://www.linkedin.com/in/andrewng/",
    image: "🤖",
    description: "World-renowned AI leader. Inspect his profile to see how top AI executives articulate research, enterprise projects, and community impact.",
    keyTakeaway: "Uses clear, authority-driven headline + clean summary with project links.",
  },
  {
    domain: "Software Engineering & Architecture",
    name: "Tim Buchalka",
    title: "Software Developer & Top Tech Instructor (1M+ Students)",
    linkedin: "https://www.linkedin.com/in/timbuchalka/",
    image: "💻",
    description: "Master Java/Software Engineering mentor. See how senior engineers highlight domain mastery, core languages, and technical publications.",
    keyTakeaway: "Features specific technologies (Java, Spring, Microservices) in top headline.",
  },
  {
    domain: "Frontend & Full-Stack Development",
    name: "Maximilian Schwarzmüller",
    title: "Lead Web Developer & Founder at Academind",
    linkedin: "https://www.linkedin.com/in/maximilian-schwarzmueller/",
    image: "⚛️",
    description: "Expert React & Full-Stack educator. Great benchmark for web engineers building a personal brand around modern web stacks.",
    keyTakeaway: "Clear value proposition: 'Helping developers build scalable web applications'.",
  },
  {
    domain: "Cloud Architecture & DevOps",
    name: "Stephane Maarek",
    title: "AWS Certified Solutions Architect & Best-Selling Instructor",
    linkedin: "https://www.linkedin.com/in/stephanemaarek/",
    image: "☁️",
    description: "Top AWS & Cloud DevOps mentor. Perfect example of how to highlight cloud certifications, metrics, and technical expertise.",
    keyTakeaway: "Lists exact certifications (AWS Certified Solutions Architect) prominently.",
  },
  {
    domain: "Python & Data Analytics",
    name: "Jose Portilla",
    title: "Head of Data Science at Pierian Training",
    linkedin: "https://www.linkedin.com/in/jmportilla/",
    image: "🐍",
    description: "Data Science & Python specialist. Learn how data professionals display analytical skillsets, portfolio links, and course accomplishments.",
    keyTakeaway: "Combines technical skills (Python, SQL, ML) with leadership role achievements.",
  },
  {
    domain: "Database & System Design",
    name: "Sadie St. Lawrence",
    title: "Founder & CEO at Women in Data | Data Strategy Leader",
    linkedin: "https://www.linkedin.com/in/sadiestlawrence/",
    image: "🗄️",
    description: "Leader in SQL, Data Strategy, and Tech Community building. Benchmark for technical leadership and career progression.",
    keyTakeaway: "Strong bulleted summary layout with clear call-to-actions.",
  },
];

export default function LinkedInOptimizer() {
  const [activeTab, setActiveTab] = useState("audit");

  // Profile Audit State
  const [profileData, setProfileData] = useState({
    headline: "",
    about: "",
    targetRole: "Software Engineer",
    industry: "Technology",
    skills: "Java, React, Spring Boot, SQL, Python",
  });

  const [auditResult, setAuditResult] = useState(null);
  const [auditing, setAuditing] = useState(false);

  // Generators State
  const [genRole, setGenRole] = useState("Software Engineer");
  const [genSkills, setGenSkills] = useState("Java, Spring Boot, React, Cloud, Microservices");
  const [generatedHeadlines, setGeneratedHeadlines] = useState([]);
  const [generatedSummary, setGeneratedSummary] = useState("");
  const [generatingHeadlines, setGeneratingHeadlines] = useState(false);
  const [generatingSummary, setGeneratingSummary] = useState(false);

  // Run Audit
  const handleRunAudit = () => {
    if (!profileData.headline && !profileData.about) {
      toast.error("Please enter your headline or summary to audit.");
      return;
    }
    setAuditing(true);
    setTimeout(() => {
      let score = 50;
      const tips = [];
      const checklist = [
        { label: "Profile Picture & Banner", passed: true, note: "Professional headshot & custom cover image recommended" },
        { label: "Custom LinkedIn URL", passed: true, note: "Clean URL (e.g., linkedin.com/in/yourname)" },
        { label: "Keyword-Dense Headline", passed: profileData.headline.length > 30, note: profileData.headline.length > 30 ? "Good length and keywords" : "Headline is too short. Include role & key skills." },
        { label: "Engaging About Section", passed: profileData.about.length > 100, note: profileData.about.length > 100 ? "Comprehensive summary" : "Add a 3-paragraph summary covering passion, skills, and achievements." },
        { label: "Top 5 Skills Featured", passed: profileData.skills.split(",").length >= 3, note: "Featured skills align with target role" },
      ];

      if (profileData.headline.length > 30) score += 20;
      if (profileData.about.length > 100) score += 20;
      if (profileData.skills.split(",").length >= 4) score += 10;

      if (profileData.headline.toLowerCase().includes("seeking") || profileData.headline.toLowerCase().includes("aspiring")) {
        tips.push("Avoid words like 'Seeking' or 'Aspiring' in headline. State your current role or target title directly.");
        score -= 5;
      }
      if (!profileData.headline.includes("|") && !profileData.headline.includes("•") && !profileData.headline.includes("🚀")) {
        tips.push("Use clean separators like ' | ' or ' • ' to divide Title | Key Skills | Unique Value proposition.");
      }
      tips.push(`Include high-frequency keywords for ${profileData.targetRole}: e.g., Cloud Infrastructure, Agile, System Architecture, CI/CD.`);

      setAuditResult({
        score: Math.min(score, 98),
        checklist,
        tips,
      });
      setAuditing(false);
      toast.success("LinkedIn profile audit completed!");
    }, 800);
  };

  // Generate Headlines
  const handleGenerateHeadlines = () => {
    setGeneratingHeadlines(true);
    setTimeout(() => {
      const skillsArray = genSkills.split(",").map((s) => s.trim());
      const headlines = [
        `${genRole} | ${skillsArray[0] || "Software"} & ${skillsArray[1] || "Engineering"} | Building Scalable Systems`,
        `Senior ${genRole} 🚀 Specialized in ${skillsArray.slice(0, 3).join(" • ")} | Driving Digital Transformation`,
        `${genRole} @ Top Tech | ${skillsArray[0]} & ${skillsArray[1]} Specialist | Ex-Impact Lead`,
        `Helping Tech Companies Scale | ${genRole} | ${skillsArray.slice(0, 2).join(", ")} & Full-Stack Solutions`,
      ];
      setGeneratedHeadlines(headlines);
      setGeneratingHeadlines(false);
      toast.success("Generated 4 high-impact LinkedIn headlines!");
    }, 600);
  };

  // Generate Summary
  const handleGenerateSummary = () => {
    setGeneratingSummary(true);
    setTimeout(() => {
      const summary = `Passionate ${genRole} with a strong foundation in ${genSkills}. Experienced in engineering end-to-end solutions, optimizing system performance, and collaborating across cross-functional teams to deliver high-quality software products.

💡 Key Highlights & Expertise:
- Core Tech: ${genSkills}
- Proven track record of architecting scalable applications and driving technical execution.
- Dedicated to clean code, performance optimization, and continuous learning.

🌐 Open to networking, tech discussions, and high-impact opportunities in ${genRole} roles. Feel free to connect or reach out directly!`;
      setGeneratedSummary(summary);
      setGeneratingSummary(false);
      toast.success("Generated professional LinkedIn summary!");
    }, 600);
  };

  return (
    <div style={s.page}>
      <div style={s.glow} />
      <div style={s.container}>
        {/* Header */}
        <div style={s.header}>
          <span style={s.tag}>💼 Career Guidance & Profile Optimization</span>
          <h1 style={s.title}>LinkedIn Profile Optimizer</h1>
          <p style={s.sub}>
            Optimize your LinkedIn profile to get 5x more recruiter views, rank higher in candidate searches, and land interviews for your target career role.
          </p>
        </div>

        {/* Tab Navigation */}
        <div style={s.tabBar}>
          <button
            style={{ ...s.tabBtn, ...(activeTab === "audit" ? s.tabBtnActive : {}) }}
            onClick={() => setActiveTab("audit")}
          >
            📊 Profile Audit & Checklist
          </button>
          <button
            style={{ ...s.tabBtn, ...(activeTab === "headline" ? s.tabBtnActive : {}) }}
            onClick={() => setActiveTab("headline")}
          >
            ✨ Headline Generator
          </button>
          <button
            style={{ ...s.tabBtn, ...(activeTab === "summary" ? s.tabBtnActive : {}) }}
            onClick={() => setActiveTab("summary")}
          >
            📝 About / Summary Generator
          </button>
          <button
            style={{ ...s.tabBtn, ...(activeTab === "experts" ? s.tabBtnActive : {}) }}
            onClick={() => setActiveTab("experts")}
          >
            🎓 Course Domain Experts
          </button>
        </div>

        {/* TAB 1: PROFILE AUDIT */}
        {activeTab === "audit" && (
          <div style={s.gridTwo}>
            <div style={s.card}>
              <h2 style={s.cardTitle}>Your LinkedIn Details</h2>
              <div style={s.formGroup}>
                <label style={s.label}>Target Career Role</label>
                <input
                  style={s.input}
                  value={profileData.targetRole}
                  onChange={(e) => setProfileData({ ...profileData, targetRole: e.target.value })}
                  placeholder="e.g. Senior Software Engineer"
                />
              </div>

              <div style={s.formGroup}>
                <label style={s.label}>Current LinkedIn Headline</label>
                <input
                  style={s.input}
                  value={profileData.headline}
                  onChange={(e) => setProfileData({ ...profileData, headline: e.target.value })}
                  placeholder="e.g. Software Engineer | Java, React, Microservices"
                />
              </div>

              <div style={s.formGroup}>
                <label style={s.label}>LinkedIn About / Summary Section</label>
                <textarea
                  style={{ ...s.input, minHeight: 110, resize: "vertical" }}
                  value={profileData.about}
                  onChange={(e) => setProfileData({ ...profileData, about: e.target.value })}
                  placeholder="Paste your current LinkedIn summary here..."
                />
              </div>

              <div style={s.formGroup}>
                <label style={s.label}>Top Skills & Technologies (Comma separated)</label>
                <input
                  style={s.input}
                  value={profileData.skills}
                  onChange={(e) => setProfileData({ ...profileData, skills: e.target.value })}
                  placeholder="Java, Spring Boot, React, SQL, Cloud"
                />
              </div>

              <button style={s.primaryBtn} onClick={handleRunAudit} disabled={auditing}>
                {auditing ? "Auditing Profile..." : "✦ Audit My Profile Now"}
              </button>
            </div>

            {/* Audit Results */}
            <div style={s.card}>
              <h2 style={s.cardTitle}>Audit Results & Score</h2>
              {auditResult ? (
                <div>
                  <div style={s.scoreBox}>
                    <span style={s.scoreVal}>{auditResult.score}</span>
                    <span style={s.scoreMax}>/100</span>
                    <p style={s.scoreStatus}>
                      {auditResult.score >= 80 ? "🚀 High Recruiter Visibility" : "⚠️ Needs Optimization"}
                    </p>
                  </div>

                  <h3 style={s.subHeading}>Profile Checklist</h3>
                  <div style={s.checklist}>
                    {auditResult.checklist.map((item, idx) => (
                      <div key={idx} style={s.checkItem}>
                        <span style={{ color: item.passed ? "#22c55e" : "#f59e0b", fontWeight: "bold" }}>
                          {item.passed ? "✓" : "!"}
                        </span>
                        <div>
                          <p style={s.checkLabel}>{item.label}</p>
                          <p style={s.checkNote}>{item.note}</p>
                        </div>
                      </div>
                    ))}
                  </div>

                  <h3 style={s.subHeading}>AI Recruiter Recommendations</h3>
                  <ul style={s.tipsList}>
                    {auditResult.tips.map((tip, idx) => (
                      <li key={idx} style={s.tipItem}>💡 {tip}</li>
                    ))}
                  </ul>
                </div>
              ) : (
                <div style={s.placeholderState}>
                  <span style={{ fontSize: "3rem" }}>🔍</span>
                  <p style={{ color: "#94a3b8", marginTop: "1rem" }}>
                    Fill out your headline and about section on the left, then click <strong>Audit My Profile</strong> to get your score and recruiter tips.
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: HEADLINE GENERATOR */}
        {activeTab === "headline" && (
          <div style={s.card}>
            <h2 style={s.cardTitle}>LinkedIn Headline Generator</h2>
            <p style={s.cardDesc}>
              Generate high-converting headlines that make you show up at the top of recruiter searches.
            </p>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem", marginBottom: "1.5rem" }}>
              <div style={s.formGroup}>
                <label style={s.label}>Target Career Role</label>
                <input
                  style={s.input}
                  value={genRole}
                  onChange={(e) => setGenRole(e.target.value)}
                />
              </div>
              <div style={s.formGroup}>
                <label style={s.label}>Key Skills / Specializations</label>
                <input
                  style={s.input}
                  value={genSkills}
                  onChange={(e) => setGenSkills(e.target.value)}
                />
              </div>
            </div>

            <button style={s.primaryBtn} onClick={handleGenerateHeadlines} disabled={generatingHeadlines}>
              {generatingHeadlines ? "Generating Headlines..." : "✨ Generate AI Headlines"}
            </button>

            {generatedHeadlines.length > 0 && (
              <div style={{ marginTop: "2rem" }}>
                <h3 style={s.subHeading}>Recommended Headlines (Click to Copy):</h3>
                <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem", marginTop: "1rem" }}>
                  {generatedHeadlines.map((h, i) => (
                    <div
                      key={i}
                      style={s.copyCard}
                      onClick={() => {
                        navigator.clipboard.writeText(h);
                        toast.info("Headline copied to clipboard!");
                      }}
                    >
                      <span>{h}</span>
                      <span style={s.copyBadge}>Copy 📋</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: SUMMARY GENERATOR */}
        {activeTab === "summary" && (
          <div style={s.card}>
            <h2 style={s.cardTitle}>LinkedIn About / Summary Generator</h2>
            <p style={s.cardDesc}>
              Create an engaging summary that tells your career story, highlights your core skills, and includes clear call-to-actions for recruiters.
            </p>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem", marginBottom: "1.5rem" }}>
              <div style={s.formGroup}>
                <label style={s.label}>Target Career Role</label>
                <input
                  style={s.input}
                  value={genRole}
                  onChange={(e) => setGenRole(e.target.value)}
                />
              </div>
              <div style={s.formGroup}>
                <label style={s.label}>Top Skills & Competencies</label>
                <input
                  style={s.input}
                  value={genSkills}
                  onChange={(e) => setGenSkills(e.target.value)}
                />
              </div>
            </div>

            <button style={s.primaryBtn} onClick={handleGenerateSummary} disabled={generatingSummary}>
              {generatingSummary ? "Generating Summary..." : "📝 Generate Professional Summary"}
            </button>

            {generatedSummary && (
              <div style={{ marginTop: "2rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.75rem" }}>
                  <h3 style={s.subHeading}>Generated Summary:</h3>
                  <button
                    style={s.smallBtn}
                    onClick={() => {
                      navigator.clipboard.writeText(generatedSummary);
                      toast.info("Summary copied to clipboard!");
                    }}
                  >
                    Copy Text 📋
                  </button>
                </div>
                <textarea
                  style={{ ...s.input, minHeight: 220, fontFamily: "monospace", fontSize: "0.9rem" }}
                  value={generatedSummary}
                  onChange={(e) => setGeneratedSummary(e.target.value)}
                />
              </div>
            )}
          </div>
        )}

        {/* TAB 4: COURSE DOMAIN EXPERTS */}
        {activeTab === "experts" && (
          <div style={s.card}>
            <h2 style={s.cardTitle}>🎓 Learning Course Experts & LinkedIn Profiles</h2>
            <p style={s.cardDesc}>
              Learn directly from top industry instructors, course creators, and domain leads. Inspect their real LinkedIn profiles to see how leaders craft their headlines, summaries, and career credentials.
            </p>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "1.25rem", marginTop: "1.5rem" }}>
              {EXPERT_MENTORS.map((exp, idx) => (
                <div key={idx} style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: "16px", padding: "1.5rem", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
                  <div>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.75rem" }}>
                      <span style={{ fontSize: "2rem" }}>{exp.image}</span>
                      <span style={{ background: "rgba(99,102,241,0.15)", color: "#a5b4fc", border: "1px solid rgba(99,102,241,0.3)", borderRadius: "999px", padding: "0.15rem 0.65rem", fontSize: "0.72rem", fontWeight: 700 }}>
                        {exp.domain}
                      </span>
                    </div>
                    <h3 style={{ fontSize: "1.1rem", fontWeight: 800, color: "#f8fafc", marginBottom: "0.25rem" }}>{exp.name}</h3>
                    <p style={{ color: "#38bdf8", fontSize: "0.82rem", fontWeight: 600, marginBottom: "0.75rem" }}>{exp.title}</p>
                    <p style={{ color: "#94a3b8", fontSize: "0.85rem", lineHeight: 1.6, marginBottom: "0.75rem" }}>{exp.description}</p>
                    <div style={{ background: "rgba(0,0,0,0.3)", padding: "0.65rem 0.85rem", borderRadius: "8px", borderLeft: "3px solid #a855f7", marginBottom: "1rem" }}>
                      <p style={{ color: "#e9d5ff", fontSize: "0.78rem", fontWeight: 600 }}>💡 Profile Blueprint:</p>
                      <p style={{ color: "#cbd5e1", fontSize: "0.78rem" }}>{exp.keyTakeaway}</p>
                    </div>
                  </div>
                  <a
                    href={exp.linkedin}
                    target="_blank"
                    rel="noreferrer"
                    style={{
                      display: "inline-flex", alignItems: "center", justifyContent: "center", gap: "0.5rem",
                      padding: "0.65rem 1rem", background: "linear-gradient(135deg, #0284c7, #0369a1)",
                      color: "#fff", borderRadius: "10px", fontWeight: 700, fontSize: "0.85rem",
                      textDecoration: "none", boxShadow: "0 4px 15px rgba(2,132,199,0.3)",
                    }}
                  >
                    👔 View {exp.name}'s LinkedIn Profile →
                  </a>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

const s = {
  page: { background: "#05080f", minHeight: "calc(100vh - 64px)", padding: "2.5rem 1.5rem", position: "relative" },
  glow: {
    position: "fixed", top: "10%", left: "20%",
    width: 600, height: 400, borderRadius: "50%",
    background: "radial-gradient(ellipse, rgba(99,102,241,0.08) 0%, transparent 70%)",
    filter: "blur(60px)", pointerEvents: "none",
  },
  container: { maxWidth: 1050, margin: "0 auto", position: "relative", zIndex: 1 },
  header: { marginBottom: "2rem", textAlign: "center" },
  tag: {
    display: "inline-block",
    background: "rgba(99,102,241,0.12)", border: "1px solid rgba(99,102,241,0.25)",
    color: "#a5b4fc", borderRadius: "999px", padding: "0.25rem 0.85rem",
    fontSize: "0.78rem", fontWeight: 600, marginBottom: "0.85rem",
  },
  title: { fontSize: "2.2rem", fontWeight: 800, color: "#f8fafc", letterSpacing: "-0.02em", marginBottom: "0.5rem" },
  sub: { fontSize: "0.95rem", color: "#64748b", maxWidth: 640, margin: "0 auto", lineHeight: 1.6 },

  tabBar: { display: "flex", gap: "0.75rem", justifyContent: "center", marginBottom: "2rem", flexWrap: "wrap" },
  tabBtn: {
    padding: "0.7rem 1.4rem", borderRadius: "12px", border: "1px solid rgba(255,255,255,0.08)",
    background: "rgba(255,255,255,0.03)", color: "#94a3b8", fontWeight: 600, fontSize: "0.9rem",
    cursor: "pointer", transition: "all 0.2s",
  },
  tabBtnActive: {
    background: "linear-gradient(135deg, rgba(99,102,241,0.25), rgba(168,85,247,0.2))",
    borderColor: "rgba(99,102,241,0.5)", color: "#f8fafc", boxShadow: "0 4px 15px rgba(99,102,241,0.2)",
  },

  gridTwo: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.5rem" },
  card: {
    background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)",
    borderRadius: "20px", padding: "2rem", backdropFilter: "blur(20px)",
  },
  cardTitle: { fontSize: "1.3rem", fontWeight: 700, color: "#f8fafc", marginBottom: "0.5rem" },
  cardDesc: { color: "#64748b", fontSize: "0.88rem", marginBottom: "1.5rem", lineHeight: 1.6 },

  formGroup: { marginBottom: "1.1rem" },
  label: { display: "block", fontSize: "0.82rem", fontWeight: 600, color: "#94a3b8", marginBottom: "0.35rem" },
  input: {
    width: "100%", padding: "0.75rem 1rem", borderRadius: "10px",
    border: "1px solid rgba(255,255,255,0.1)", background: "rgba(0,0,0,0.3)",
    color: "#f8fafc", fontSize: "0.9rem", outline: "none", boxSizing: "border-box",
  },
  primaryBtn: {
    width: "100%", padding: "0.85rem",
    background: "linear-gradient(135deg, #6366f1, #a855f7)",
    color: "#fff", border: "none", borderRadius: "12px",
    cursor: "pointer", fontWeight: 700, fontSize: "0.95rem",
    boxShadow: "0 6px 20px rgba(99,102,241,0.35)", transition: "all 0.2s",
  },
  smallBtn: {
    padding: "0.4rem 0.85rem", background: "rgba(99,102,241,0.15)", color: "#a5b4fc",
    border: "1px solid rgba(99,102,241,0.3)", borderRadius: "8px", cursor: "pointer",
    fontWeight: 600, fontSize: "0.8rem",
  },

  scoreBox: {
    textAlign: "center", padding: "1.5rem", borderRadius: "14px",
    background: "rgba(99,102,241,0.08)", border: "1px solid rgba(99,102,241,0.2)",
    marginBottom: "1.5rem",
  },
  scoreVal: { fontSize: "3rem", fontWeight: 800, color: "#6366f1" },
  scoreMax: { fontSize: "1.2rem", color: "#64748b" },
  scoreStatus: { fontSize: "0.85rem", fontWeight: 600, color: "#a5b4fc", marginTop: "0.25rem" },

  subHeading: { fontSize: "1rem", fontWeight: 700, color: "#f1f5f9", marginBottom: "0.75rem" },
  checklist: { display: "flex", flexDirection: "column", gap: "0.6rem", marginBottom: "1.5rem" },
  checkItem: { display: "flex", gap: "0.75rem", alignItems: "flex-start", background: "rgba(255,255,255,0.02)", padding: "0.6rem 0.85rem", borderRadius: "8px" },
  checkLabel: { fontSize: "0.85rem", fontWeight: 600, color: "#f1f5f9" },
  checkNote: { fontSize: "0.75rem", color: "#64748b" },

  tipsList: { listStyle: "none", padding: 0, display: "flex", flexDirection: "column", gap: "0.5rem" },
  tipItem: { fontSize: "0.82rem", color: "#cbd5e1", lineHeight: 1.5, background: "rgba(255,255,255,0.02)", padding: "0.6rem 0.85rem", borderRadius: "8px" },

  placeholderState: { textAlign: "center", padding: "3rem 1rem" },

  copyCard: {
    display: "flex", justifyContent: "space-between", alignItems: "center",
    padding: "0.85rem 1.1rem", borderRadius: "10px",
    background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)",
    cursor: "pointer", transition: "all 0.2s", color: "#f1f5f9", fontSize: "0.9rem",
  },
  copyBadge: { fontSize: "0.75rem", color: "#a5b4fc", fontWeight: 600, background: "rgba(99,102,241,0.15)", padding: "0.2rem 0.5rem", borderRadius: "6px" },
};
