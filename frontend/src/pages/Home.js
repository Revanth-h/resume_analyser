import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

/* ─── Careerflow-inspired sections ─────────────────────────────────────────── */

const TYPED_WORDS = ["ATS Score", "LinkedIn Profile", "Skill Gaps", "Career Roadmap", "Dream Job"];

const TOOLS = [
  { icon: "📊", label: "ATS Resume Checker", desc: "Instant compatibility score against 1000+ ATS systems", badge: "Popular", to: "/upload" },
  { icon: "💼", label: "LinkedIn AI Optimizer", desc: "Audit headline, summary, and rank #1 in recruiter searches", badge: "New", to: "/linkedin-optimizer" },
  { icon: "🗺️", label: "Career Roadmap", desc: "Personalized 30-60-90 day milestone plan", badge: "", to: "/roadmap" },
  { icon: "💻", label: "Code Challenges", desc: "Live coding practice with custom input & test cases", badge: "Live", to: "/roadmap" },
  { icon: "📄", label: "Resume Analysis", desc: "AI-powered skill extraction and improvement tips", badge: "", to: "/upload" },
  { icon: "🧠", label: "LinkedIn Headline & Summary AI", desc: "Generate high-converting headlines and about sections", badge: "AI", to: "/linkedin-optimizer" },
];

const FEATURES_TABS = [
  {
    id: "ats",
    label: "ATS Checker",
    icon: "🎯",
    title: "Instant ATS Score — Know Before You Apply",
    desc: "Get a detailed ATS compatibility report in seconds. Our AI scans 50+ resume criteria including keywords, formatting, section structure, and more — giving you an exact score out of 100 with actionable improvement steps.",
    points: ["Real-time 0–100 ATS compatibility score", "Category-level breakdown (skills, formatting, keywords)", "Top missing keywords for your target roles", "One-click improvement suggestions"],
    color: "#6366f1",
  },
  {
    id: "linkedin",
    label: "LinkedIn Optimizer",
    icon: "💼",
    title: "Rank #1 in Recruiter LinkedIn Searches",
    desc: "Optimize your LinkedIn headline, summary, and skills section with AI. Recruiter-proven templates and headline generators to get 5x more profile views and direct job messages.",
    points: ["AI LinkedIn profile audit & 0-100 visibility score", "High-converting headline generator for target roles", "Professional About / Summary section writer", "Role-specific keyword & skill placement checklist"],
    color: "#06b6d4",
  },
  {
    id: "roadmap",
    label: "Career Roadmap",
    icon: "🗺️",
    title: "Your Personalized 30-60-90 Day Career Plan",
    desc: "Stop guessing what to do next. Our AI creates a milestone-based career roadmap tailored to your skills and target role — with weekly goals, curated learning resources, and live coding challenges built in.",
    points: ["Week-by-week milestone breakdown", "Role-specific learning paths & resources", "Live coding exercises with test cases", "Quiz-based progress validation"],
    color: "#a855f7",
  },
  {
    id: "analysis",
    label: "Resume Analysis",
    icon: "🧠",
    title: "Deep AI Analysis of Every Resume Line",
    desc: "Our NLP engine extracts 100+ technical and soft skills, identifies missing qualifications, and recommends exactly what to add — so your resume always tells the right story.",
    points: ["100+ skills automatically detected", "Missing skills vs. target role gap analysis", "AI-powered rewrite suggestions", "Industry-specific keyword optimization"],
    color: "#ec4899",
  },
];

const TESTIMONIALS = [
  { name: "Arjun Sharma", role: "SWE @ Google", avatar: "A", text: "The ATS checker helped me go from 45% to 91% score. Got 3 interviews in my first week of applying!", rating: 5 },
  { name: "Priya Nair", role: "PM @ Microsoft", avatar: "P", text: "The career roadmap was exactly what I needed. Structured, actionable, and the coding challenges were a bonus!", rating: 5 },
  { name: "Karthik Rao", role: "Data Scientist @ Amazon", avatar: "K", text: "ResuMate AI's skill extraction is incredibly accurate. It found gaps I didn't even know I had.", rating: 5 },
  { name: "Sneha Iyer", role: "Full Stack Dev @ Flipkart", avatar: "S", text: "From upload to interview call in 2 weeks. The resume analysis and improvement tips actually work.", rating: 5 },
];

const FAQS = [
  { q: "How accurate is the ATS score?", a: "Our ATS engine has a 98% accuracy rate, trained on thousands of job descriptions across 50+ industries." },
  { q: "What file formats are supported?", a: "We support PDF and DOCX files up to 10MB. PDF format gives the most accurate analysis." },
  { q: "Is my resume data secure?", a: "Absolutely. Your data is encrypted in transit and at rest. We never share your resume with third parties." },
  { q: "How is the career roadmap personalized?", a: "Our AI analyzes your current skills, target role, and industry to create a custom milestone-based 30-60-90 day plan." },
  { q: "Can I analyze multiple resumes?", a: "Yes! You can upload and analyze as many resumes as you want and compare them in your history dashboard." },
];

/* ─── Component ─────────────────────────────────────────────────────────────── */
export default function Home() {
  const { user } = useAuth();
  const [typedText, setTypedText] = useState("");
  const [wordIdx, setWordIdx] = useState(0);
  const [charIdx, setCharIdx] = useState(0);
  const [deleting, setDeleting] = useState(false);
  const [activeTab, setActiveTab] = useState("ats");
  const [openFaq, setOpenFaq] = useState(null);
  const heroRef = useRef(null);

  // Typing effect
  useEffect(() => {
    const word = TYPED_WORDS[wordIdx];
    const speed = deleting ? 60 : 120;
    const timer = setTimeout(() => {
      if (!deleting) {
        setTypedText(word.slice(0, charIdx + 1));
        if (charIdx + 1 === word.length) {
          setTimeout(() => setDeleting(true), 1500);
        } else {
          setCharIdx((c) => c + 1);
        }
      } else {
        setTypedText(word.slice(0, charIdx - 1));
        if (charIdx - 1 === 0) {
          setDeleting(false);
          setWordIdx((w) => (w + 1) % TYPED_WORDS.length);
          setCharIdx(0);
        } else {
          setCharIdx((c) => c - 1);
        }
      }
    }, speed);
    return () => clearTimeout(timer);
  }, [charIdx, deleting, wordIdx]);

  const activeFeature = FEATURES_TABS.find((t) => t.id === activeTab);

  return (
    <div style={s.page}>
      {/* ── HERO ── */}
      <section ref={heroRef} style={s.hero}>
        <div style={s.heroGlow1} />
        <div style={s.heroGlow2} />
        <div style={s.heroGlow3} />
        <div style={s.heroInner}>
          <div style={s.heroBadge}>
            <span style={s.badgePulse} />
            Trusted by 10,000+ Job Seekers
          </div>
          <h1 style={s.heroTitle}>
            Your AI Copilot to<br />
            Discover Your{" "}
            <span style={{ ...s.typed, borderRight: "3px solid #6366f1" }}>
              {typedText}
            </span>
          </h1>
          <p style={s.heroSub}>
            Upload your resume and instantly get an ATS score, personalized skill gap
            analysis, 30-60-90 day career roadmap, and live coding challenges —
            everything you need to land your dream job faster.
          </p>
          <div style={s.heroCtas}>
            {user ? (
              <Link to="/upload" style={s.primaryBtn}>✦ Analyze My Resume Free</Link>
            ) : (
              <>
                <Link to="/register" style={s.primaryBtn}>✦ Get Started — It's Free</Link>
                <Link to="/login" style={s.ghostBtn}>Sign In</Link>
              </>
            )}
          </div>
          <p style={s.heroNote}>🔒 No credit card required · Instant results · 100% private</p>

          {/* Mini stats */}
          <div style={s.heroStats}>
            {[["10K+", "Users"], ["98%", "ATS Accuracy"], ["2 mins", "Avg. Analysis Time"], ["Free", "To Get Started"]].map(([v, l]) => (
              <div key={l} style={s.heroStat}>
                <span style={s.heroStatVal}>{v}</span>
                <span style={s.heroStatLabel}>{l}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── TOOLS GRID ── */}
      <section style={s.toolsSection}>
        <div style={s.sectionWrap}>
          <div style={s.sectionEyebrow}>All-in-one platform</div>
          <h2 style={s.sectionTitle}>Every Tool You Need to Land Your Job</h2>
          <p style={s.sectionSub}>From resume analysis to live coding practice — ResuMate AI gives you everything careerflow.ai has, plus more.</p>
          <div style={s.toolsGrid}>
            {TOOLS.map((t) => (
              <Link key={t.label} to={user ? t.to : "/register"} style={{ textDecoration: "none" }}>
                <div style={s.toolCard} className="tool-card">
                  <div style={s.toolTop}>
                    <div style={s.toolIconBox}>{t.icon}</div>
                    {t.badge && <span style={s.toolBadge}>{t.badge}</span>}
                  </div>
                  <h3 style={s.toolLabel}>{t.label}</h3>
                  <p style={s.toolDesc}>{t.desc}</p>
                  <div style={s.toolArrow}>Explore Tool →</div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ── FEATURES TABS ── */}
      <section style={s.featuresSection}>
        <div style={s.sectionWrap}>
          <div style={s.sectionEyebrow}>Deep dive</div>
          <h2 style={s.sectionTitle}>Powerful AI Features, Simple to Use</h2>
          <div style={s.tabBar}>
            {FEATURES_TABS.map((tab) => (
              <button key={tab.id} style={{ ...s.tabBtn, ...(activeTab === tab.id ? s.tabBtnActive : {}) }}
                onClick={() => setActiveTab(tab.id)}>
                {tab.icon} {tab.label}
              </button>
            ))}
          </div>
          <div style={s.featurePanel}>
            <div style={s.featurePanelLeft}>
              <div style={{ ...s.featurePanelAccent, background: activeFeature.color }} />
              <h3 style={s.featurePanelTitle}>{activeFeature.title}</h3>
              <p style={s.featurePanelDesc}>{activeFeature.desc}</p>
              <ul style={s.featurePanelList}>
                {activeFeature.points.map((pt) => (
                  <li key={pt} style={s.featurePanelItem}>
                    <span style={{ ...s.featureCheckIcon, color: activeFeature.color }}>✓</span>
                    {pt}
                  </li>
                ))}
              </ul>
              <Link to={user ? "/upload" : "/register"} style={{ ...s.featureCta, background: activeFeature.color }}>
                Try {activeFeature.label} →
              </Link>
            </div>
            <div style={{ ...s.featurePanelRight, border: `1px solid ${activeFeature.color}30` }}>
              <div style={{ ...s.featureMockup, background: `${activeFeature.color}10` }}>
                <span style={{ fontSize: "4rem" }}>{activeFeature.icon}</span>
                <p style={{ color: "#94a3b8", marginTop: "1rem", fontSize: "0.9rem" }}>{activeFeature.label} Preview</p>
                <div style={{ marginTop: "1.5rem", display: "flex", flexDirection: "column", gap: "0.5rem", width: "100%" }}>
                  {activeFeature.points.slice(0, 3).map((pt) => (
                    <div key={pt} style={s.mockupRow}>
                      <div style={{ ...s.mockupDot, background: activeFeature.color }} />
                      <div style={s.mockupBar} />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── HOW IT WORKS ── */}
      <section style={s.howSection}>
        <div style={s.sectionWrap}>
          <div style={s.sectionEyebrow}>Simple process</div>
          <h2 style={s.sectionTitle}>Get Results in 3 Simple Steps</h2>
          <div style={s.stepsGrid}>
            {[
              { step: "01", icon: "📤", title: "Upload Resume", desc: "Drop your PDF or DOCX resume. We accept any format up to 10MB." },
              { step: "02", icon: "🤖", title: "AI Analysis", desc: "Our AI engine scans your resume against 50+ ATS criteria in seconds." },
              { step: "03", icon: "🚀", title: "Get Your Roadmap", desc: "Receive your ATS score, skill gaps, improvement tips, and personalized 90-day plan." },
            ].map((step, i) => (
              <div key={step.step} style={s.stepCard}>
                <div style={s.stepNum}>{step.step}</div>
                <div style={s.stepIconBox}>{step.icon}</div>
                <h3 style={s.stepTitle}>{step.title}</h3>
                <p style={s.stepDesc}>{step.desc}</p>
                {i < 2 && <div style={s.stepArrow}>→</div>}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── TESTIMONIALS ── */}
      <section style={s.testSection}>
        <div style={s.sectionWrap}>
          <div style={s.sectionEyebrow}>Success stories</div>
          <h2 style={s.sectionTitle}>Join Thousands Who Landed Their Dream Jobs</h2>
          <div style={s.testGrid}>
            {TESTIMONIALS.map((t) => (
              <div key={t.name} style={s.testCard} className="test-card">
                <div style={s.stars}>{"⭐".repeat(t.rating)}</div>
                <p style={s.testText}>"{t.text}"</p>
                <div style={s.testAuthor}>
                  <div style={s.testAvatar}>{t.avatar}</div>
                  <div>
                    <p style={s.testName}>{t.name}</p>
                    <p style={s.testRole}>{t.role}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── FAQ ── */}
      <section style={s.faqSection}>
        <div style={{ ...s.sectionWrap, maxWidth: 720 }}>
          <div style={s.sectionEyebrow}>FAQ</div>
          <h2 style={s.sectionTitle}>Frequently Asked Questions</h2>
          <div style={s.faqList}>
            {FAQS.map((faq, i) => (
              <div key={i} style={s.faqItem} onClick={() => setOpenFaq(openFaq === i ? null : i)}>
                <div style={s.faqQ}>
                  <span>{faq.q}</span>
                  <span style={{ ...s.faqChevron, transform: openFaq === i ? "rotate(180deg)" : "rotate(0deg)" }}>▾</span>
                </div>
                {openFaq === i && <p style={s.faqA}>{faq.a}</p>}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── FINAL CTA ── */}
      <section style={s.ctaSection}>
        <div style={s.ctaGlow} />
        <div style={s.ctaInner}>
          <h2 style={s.ctaTitle}>Start Your AI-Powered Job Search Today</h2>
          <p style={s.ctaSub}>Join 10,000+ professionals accelerating their careers with ResuMate AI</p>
          <div style={{ display: "flex", gap: "1rem", justifyContent: "center", flexWrap: "wrap" }}>
            {user ? (
              <Link to="/upload" style={s.ctaBtn}>Analyze My Resume →</Link>
            ) : (
              <>
                <Link to="/register" style={s.ctaBtn}>Get Started Free →</Link>
                <Link to="/login" style={s.ctaBtnOutline}>Sign In</Link>
              </>
            )}
          </div>
          <p style={{ color: "#475569", fontSize: "0.8rem", marginTop: "1rem" }}>No credit card required</p>
        </div>
      </section>

      {/* ── FOOTER ── */}
      <footer style={s.footer}>
        <div style={s.footerTop}>
          <div style={s.footerBrand}>
            <div style={s.footerLogo}>✦ ResuMate AI</div>
            <p style={s.footerTagline}>Your AI Career Copilot</p>
            <p style={s.footerDesc}>AI-powered resume analysis, career roadmaps, and coding practice to accelerate your job search.</p>
          </div>
          <div style={s.footerLinks}>
            {[
              { heading: "Product", links: [["ATS Checker", "/upload"], ["Career Roadmap", "/roadmap"], ["Analysis", "/analysis"], ["History", "/history"]] },
              { heading: "Account", links: [["Dashboard", "/dashboard"], ["Sign In", "/login"], ["Register", "/register"]] },
              { heading: "Company", links: [["About", "#"], ["Privacy Policy", "#"], ["Terms of Service", "#"]] },
            ].map((col) => (
              <div key={col.heading} style={s.footerCol}>
                <h4 style={s.footerColHead}>{col.heading}</h4>
                {col.links.map(([label, to]) => (
                  <Link key={label} to={to} style={s.footerLink}>{label}</Link>
                ))}
              </div>
            ))}
          </div>
        </div>
        <div style={s.footerBottom}>
          <span style={s.footerCopy}>© 2025 ResuMate AI · All Rights Reserved</span>
          <span style={s.footerMade}>Built with ❤️ for job seekers</span>
        </div>
      </footer>

      <style>{`
        .tool-card:hover { transform: translateY(-5px) !important; border-color: rgba(99,102,241,0.4) !important; box-shadow: 0 16px 48px rgba(99,102,241,0.12) !important; }
        .test-card:hover { transform: translateY(-4px) !important; border-color: rgba(99,102,241,0.3) !important; }
        @keyframes blink { 0%,100%{opacity:1} 50%{opacity:0} }
        @keyframes fadeInUp { from{opacity:0;transform:translateY(24px)} to{opacity:1;transform:translateY(0)} }
        @keyframes gradientShift { 0%{background-position:0% 50%} 50%{background-position:100% 50%} 100%{background-position:0% 50%} }
      `}</style>
    </div>
  );
}

/* ─── Styles ─────────────────────────────────────────────────────────────────── */
const s = {
  page: { background: "#05080f", color: "#f8fafc", fontFamily: "'Onest','Inter',sans-serif", overflowX: "hidden" },

  /* Hero */
  hero: { position: "relative", minHeight: "calc(100vh - 64px)", display: "flex", alignItems: "center", justifyContent: "center", padding: "4rem 1.5rem", overflow: "hidden" },
  heroGlow1: { position: "absolute", top: "-5%", left: "25%", width: 700, height: 700, borderRadius: "50%", background: "radial-gradient(circle, rgba(99,102,241,0.2) 0%, transparent 65%)", filter: "blur(40px)", pointerEvents: "none" },
  heroGlow2: { position: "absolute", top: "30%", right: "5%", width: 450, height: 450, borderRadius: "50%", background: "radial-gradient(circle, rgba(168,85,247,0.15) 0%, transparent 65%)", filter: "blur(40px)", pointerEvents: "none" },
  heroGlow3: { position: "absolute", bottom: "5%", left: "5%", width: 400, height: 400, borderRadius: "50%", background: "radial-gradient(circle, rgba(6,182,212,0.12) 0%, transparent 65%)", filter: "blur(40px)", pointerEvents: "none" },
  heroInner: { position: "relative", zIndex: 1, maxWidth: 800, textAlign: "center", animation: "fadeInUp 0.8s ease both" },
  heroBadge: { display: "inline-flex", alignItems: "center", gap: "0.5rem", background: "rgba(99,102,241,0.12)", border: "1px solid rgba(99,102,241,0.3)", borderRadius: "999px", padding: "0.35rem 1rem", fontSize: "0.8rem", fontWeight: 600, color: "#a5b4fc", marginBottom: "1.5rem" },
  badgePulse: { width: 8, height: 8, borderRadius: "50%", background: "#22c55e", display: "inline-block", boxShadow: "0 0 0 3px rgba(34,197,94,0.3)", animation: "pulse-glow 2s infinite" },
  heroTitle: { fontSize: "clamp(2.2rem, 6vw, 4.2rem)", fontWeight: 800, lineHeight: 1.15, letterSpacing: "-0.03em", color: "#f8fafc", marginBottom: "1.5rem" },
  typed: { background: "linear-gradient(135deg, #6366f1, #a855f7)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text", paddingRight: "2px" },
  heroSub: { fontSize: "1.05rem", color: "#94a3b8", lineHeight: 1.8, maxWidth: 640, margin: "0 auto 2.25rem" },
  heroCtas: { display: "flex", gap: "1rem", justifyContent: "center", flexWrap: "wrap", marginBottom: "1rem" },
  primaryBtn: { display: "inline-flex", alignItems: "center", padding: "0.9rem 2rem", background: "linear-gradient(135deg, #6366f1, #a855f7)", color: "#fff", borderRadius: "12px", fontWeight: 700, fontSize: "1rem", textDecoration: "none", boxShadow: "0 8px 30px rgba(99,102,241,0.45)", transition: "all 0.2s", letterSpacing: "-0.01em" },
  ghostBtn: { padding: "0.9rem 2rem", background: "rgba(255,255,255,0.05)", color: "#cbd5e1", border: "1px solid rgba(255,255,255,0.12)", borderRadius: "12px", fontWeight: 600, fontSize: "1rem", textDecoration: "none" },
  heroNote: { fontSize: "0.8rem", color: "#475569", marginBottom: "2.5rem" },
  heroStats: { display: "flex", gap: "0rem", justifyContent: "center", borderTop: "1px solid rgba(255,255,255,0.07)", paddingTop: "2rem", flexWrap: "wrap" },
  heroStat: { display: "flex", flexDirection: "column", alignItems: "center", gap: "0.2rem", padding: "0 2rem", borderRight: "1px solid rgba(255,255,255,0.07)" },
  heroStatVal: { fontSize: "1.6rem", fontWeight: 800, background: "linear-gradient(135deg, #6366f1, #a855f7)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text" },
  heroStatLabel: { fontSize: "0.78rem", color: "#64748b", fontWeight: 500 },

  /* Shared Section */
  sectionWrap: { maxWidth: 1140, margin: "0 auto", padding: "0 1.5rem" },
  sectionEyebrow: { display: "inline-block", background: "rgba(99,102,241,0.12)", border: "1px solid rgba(99,102,241,0.25)", color: "#a5b4fc", borderRadius: "999px", padding: "0.25rem 0.9rem", fontSize: "0.78rem", fontWeight: 700, marginBottom: "1rem", textTransform: "uppercase", letterSpacing: "0.06em" },
  sectionTitle: { fontSize: "clamp(1.7rem, 3.5vw, 2.6rem)", fontWeight: 800, color: "#f8fafc", letterSpacing: "-0.02em", marginBottom: "1rem", lineHeight: 1.2 },
  sectionSub: { fontSize: "0.95rem", color: "#64748b", lineHeight: 1.7, maxWidth: 580, marginBottom: "3rem" },

  /* Tools */
  toolsSection: { padding: "5rem 0", borderTop: "1px solid rgba(255,255,255,0.05)" },
  toolsGrid: { display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(290px, 1fr))", gap: "1rem", marginTop: "2rem" },
  toolCard: { position: "relative", background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: "16px", padding: "1.5rem", transition: "all 0.28s", cursor: "pointer" },
  toolTop: { display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "0.75rem" },
  toolIconBox: { fontSize: "1.75rem" },
  toolBadge: { background: "rgba(99,102,241,0.15)", border: "1px solid rgba(99,102,241,0.3)", color: "#a5b4fc", borderRadius: "999px", padding: "0.15rem 0.6rem", fontSize: "0.72rem", fontWeight: 700 },
  toolLabel: { color: "#f1f5f9", fontWeight: 700, fontSize: "1rem", marginBottom: "0.35rem" },
  toolDesc: { color: "#64748b", fontSize: "0.85rem", lineHeight: 1.6, marginBottom: "1rem" },
  toolArrow: { color: "#6366f1", fontWeight: 700, fontSize: "1rem" },

  /* Feature Tabs */
  featuresSection: { padding: "5rem 0", background: "rgba(255,255,255,0.01)" },
  tabBar: { display: "flex", gap: "0.5rem", flexWrap: "wrap", marginBottom: "2.5rem", padding: "0.35rem", background: "rgba(255,255,255,0.04)", borderRadius: "12px", width: "fit-content" },
  tabBtn: { padding: "0.55rem 1.1rem", borderRadius: "8px", border: "none", background: "none", color: "#64748b", fontWeight: 600, fontSize: "0.88rem", cursor: "pointer", fontFamily: "inherit", transition: "all 0.2s" },
  tabBtnActive: { background: "rgba(99,102,241,0.2)", color: "#a5b4fc", border: "1px solid rgba(99,102,241,0.3)" },
  featurePanel: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "3rem", alignItems: "center" },
  featurePanelLeft: { position: "relative" },
  featurePanelAccent: { width: 48, height: 4, borderRadius: 2, marginBottom: "1.25rem" },
  featurePanelTitle: { fontSize: "1.6rem", fontWeight: 800, color: "#f8fafc", letterSpacing: "-0.02em", marginBottom: "1rem", lineHeight: 1.25 },
  featurePanelDesc: { color: "#94a3b8", fontSize: "0.92rem", lineHeight: 1.75, marginBottom: "1.25rem" },
  featurePanelList: { listStyle: "none", padding: 0, display: "flex", flexDirection: "column", gap: "0.6rem", marginBottom: "2rem" },
  featurePanelItem: { display: "flex", alignItems: "flex-start", gap: "0.6rem", color: "#cbd5e1", fontSize: "0.9rem" },
  featureCheckIcon: { fontWeight: 900, fontSize: "1rem", flexShrink: 0, marginTop: "1px" },
  featureCta: { display: "inline-block", padding: "0.7rem 1.5rem", color: "#fff", borderRadius: "10px", fontWeight: 700, fontSize: "0.9rem", textDecoration: "none", boxShadow: "0 6px 20px rgba(99,102,241,0.3)" },
  featurePanelRight: { borderRadius: "20px", padding: "1.5rem", background: "rgba(255,255,255,0.02)" },
  featureMockup: { borderRadius: "14px", padding: "2.5rem 2rem", textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center" },
  mockupRow: { display: "flex", alignItems: "center", gap: "0.75rem" },
  mockupDot: { width: 8, height: 8, borderRadius: "50%", flexShrink: 0 },
  mockupBar: { height: 8, background: "rgba(255,255,255,0.07)", borderRadius: 4, flex: 1 },

  /* How It Works */
  howSection: { padding: "5rem 0" },
  stepsGrid: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "1.5rem", marginTop: "2rem" },
  stepCard: { position: "relative", background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)", borderRadius: "16px", padding: "2rem 1.5rem", textAlign: "center" },
  stepNum: { fontSize: "3rem", fontWeight: 900, background: "linear-gradient(135deg, rgba(99,102,241,0.15), rgba(168,85,247,0.1))", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text", marginBottom: "1rem", lineHeight: 1 },
  stepIconBox: { fontSize: "2rem", marginBottom: "1rem" },
  stepTitle: { color: "#f1f5f9", fontWeight: 700, fontSize: "1.05rem", marginBottom: "0.5rem" },
  stepDesc: { color: "#64748b", fontSize: "0.875rem", lineHeight: 1.65 },
  stepArrow: { position: "absolute", top: "50%", right: "-1rem", transform: "translateY(-50%)", fontSize: "1.25rem", color: "#334155", display: "none" },

  /* Testimonials */
  testSection: { padding: "5rem 0", background: "rgba(255,255,255,0.015)" },
  testGrid: { display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: "1rem", marginTop: "2rem" },
  testCard: { background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: "16px", padding: "1.5rem", transition: "all 0.25s" },
  stars: { fontSize: "0.85rem", marginBottom: "0.75rem" },
  testText: { color: "#94a3b8", fontSize: "0.88rem", lineHeight: 1.7, marginBottom: "1.25rem", fontStyle: "italic" },
  testAuthor: { display: "flex", alignItems: "center", gap: "0.75rem" },
  testAvatar: { width: 36, height: 36, borderRadius: "50%", background: "linear-gradient(135deg, #6366f1, #a855f7)", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: "0.9rem", color: "#fff", flexShrink: 0 },
  testName: { color: "#f1f5f9", fontWeight: 700, fontSize: "0.88rem" },
  testRole: { color: "#64748b", fontSize: "0.78rem" },

  /* FAQ */
  faqSection: { padding: "5rem 0" },
  faqList: { display: "flex", flexDirection: "column", gap: "0.5rem", marginTop: "2rem" },
  faqItem: { background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: "12px", padding: "1.1rem 1.25rem", cursor: "pointer", transition: "border-color 0.2s" },
  faqQ: { display: "flex", justifyContent: "space-between", alignItems: "center", color: "#f1f5f9", fontWeight: 600, fontSize: "0.95rem", gap: "1rem" },
  faqChevron: { color: "#64748b", transition: "transform 0.2s", flexShrink: 0 },
  faqA: { color: "#94a3b8", fontSize: "0.88rem", lineHeight: 1.7, marginTop: "0.75rem", paddingTop: "0.75rem", borderTop: "1px solid rgba(255,255,255,0.07)" },

  /* Final CTA */
  ctaSection: { position: "relative", margin: "0 1.5rem 5rem", borderRadius: "24px", background: "linear-gradient(135deg, rgba(99,102,241,0.18), rgba(168,85,247,0.12), rgba(6,182,212,0.08))", border: "1px solid rgba(99,102,241,0.25)", padding: "5rem 2rem", textAlign: "center", overflow: "hidden" },
  ctaGlow: { position: "absolute", top: "50%", left: "50%", transform: "translate(-50%,-50%)", width: 600, height: 400, background: "radial-gradient(ellipse, rgba(99,102,241,0.2) 0%, transparent 70%)", filter: "blur(40px)", pointerEvents: "none" },
  ctaInner: { position: "relative", zIndex: 1 },
  ctaTitle: { fontSize: "clamp(1.8rem, 4vw, 2.8rem)", fontWeight: 800, color: "#f8fafc", letterSpacing: "-0.02em", marginBottom: "0.75rem" },
  ctaSub: { color: "#94a3b8", fontSize: "1rem", marginBottom: "2rem" },
  ctaBtn: { display: "inline-block", padding: "0.9rem 2rem", background: "linear-gradient(135deg, #6366f1, #a855f7)", color: "#fff", borderRadius: "12px", fontWeight: 700, fontSize: "1rem", textDecoration: "none", boxShadow: "0 8px 30px rgba(99,102,241,0.45)" },
  ctaBtnOutline: { display: "inline-block", padding: "0.9rem 2rem", background: "rgba(255,255,255,0.06)", color: "#cbd5e1", border: "1px solid rgba(255,255,255,0.14)", borderRadius: "12px", fontWeight: 600, fontSize: "1rem", textDecoration: "none" },

  /* Footer */
  footer: { borderTop: "1px solid rgba(255,255,255,0.07)", padding: "3rem 1.5rem 1.5rem" },
  footerTop: { maxWidth: 1140, margin: "0 auto", display: "grid", gridTemplateColumns: "1.5fr 2fr", gap: "3rem", marginBottom: "2.5rem" },
  footerBrand: {},
  footerLogo: { fontSize: "1.2rem", fontWeight: 800, background: "linear-gradient(135deg, #6366f1, #a855f7)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text", marginBottom: "0.35rem" },
  footerTagline: { color: "#64748b", fontSize: "0.82rem", fontWeight: 600, marginBottom: "0.75rem" },
  footerDesc: { color: "#475569", fontSize: "0.82rem", lineHeight: 1.65, maxWidth: 260 },
  footerLinks: { display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "1.5rem" },
  footerCol: { display: "flex", flexDirection: "column", gap: "0.5rem" },
  footerColHead: { color: "#f1f5f9", fontWeight: 700, fontSize: "0.85rem", marginBottom: "0.25rem" },
  footerLink: { color: "#475569", fontSize: "0.82rem", textDecoration: "none", transition: "color 0.2s" },
  footerBottom: { maxWidth: 1140, margin: "0 auto", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem", paddingTop: "1.5rem", borderTop: "1px solid rgba(255,255,255,0.05)" },
  footerCopy: { color: "#334155", fontSize: "0.78rem" },
  footerMade: { color: "#334155", fontSize: "0.78rem" },
};
