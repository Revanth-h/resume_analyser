import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { toast } from "react-toastify";

export default function Login() {
  const [form, setForm] = useState({ email: "", password: "" });
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const user = await login(form.email, form.password);
      toast.success(`Welcome back, ${user.name}!`);
      navigate(user.role === "ADMIN" ? "/admin" : "/dashboard");
    } catch (err) {
      toast.error(err.response?.data?.error || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={s.page}>
      {/* Background glows */}
      <div style={s.glow1} />
      <div style={s.glow2} />

      <div style={s.card}>
        <Link to="/" style={{ color: "#a5b4fc", fontSize: "0.85rem", textDecoration: "none", fontWeight: 600, display: "inline-block", marginBottom: "1rem" }}>
          ← Back to Homepage
        </Link>

        {/* Header */}
        <div style={s.cardHeader}>
          <div style={s.logoMini}>✦</div>
          <h1 style={s.title}>Welcome back</h1>
          <p style={s.sub}>Sign in to continue your career journey</p>
        </div>

        <form onSubmit={handleSubmit} style={s.form}>
          <div style={s.fieldGroup}>
            <label style={s.label}>Email address</label>
            <input
              style={s.input}
              type="email"
              placeholder="you@example.com"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              required
            />
          </div>
          <div style={s.fieldGroup}>
            <label style={s.label}>Password</label>
            <input
              style={s.input}
              type="password"
              placeholder="••••••••"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              required
            />
          </div>
          <button style={{ ...s.btn, opacity: loading ? 0.7 : 1 }} disabled={loading}>
            {loading ? (
              <span style={{ display: "flex", alignItems: "center", gap: "0.5rem", justifyContent: "center" }}>
                <span style={s.spinner} /> Signing in...
              </span>
            ) : "Sign In →"}
          </button>
        </form>

        <div style={s.divider}><span style={s.dividerText}>New to ResuMate AI?</span></div>
        <Link to="/register" style={s.registerLink}>Create a free account</Link>
      </div>

      <style>{`
        input:focus { outline: none; border-color: rgba(99,102,241,0.7) !important; box-shadow: 0 0 0 3px rgba(99,102,241,0.15) !important; }
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
}

const s = {
  page: {
    minHeight: "calc(100vh - 64px)",
    display: "flex", alignItems: "center", justifyContent: "center",
    background: "#05080f", padding: "2rem 1rem", position: "relative", overflow: "hidden",
  },
  glow1: {
    position: "absolute", top: "20%", left: "20%",
    width: 400, height: 400, borderRadius: "50%",
    background: "radial-gradient(circle, rgba(99,102,241,0.15) 0%, transparent 70%)",
    filter: "blur(40px)", pointerEvents: "none",
  },
  glow2: {
    position: "absolute", bottom: "20%", right: "20%",
    width: 350, height: 350, borderRadius: "50%",
    background: "radial-gradient(circle, rgba(168,85,247,0.12) 0%, transparent 70%)",
    filter: "blur(40px)", pointerEvents: "none",
  },
  card: {
    position: "relative", zIndex: 1,
    width: "100%", maxWidth: 420,
    background: "rgba(255,255,255,0.03)",
    border: "1px solid rgba(255,255,255,0.09)",
    borderRadius: "20px", padding: "2.5rem",
    backdropFilter: "blur(20px)",
    boxShadow: "0 25px 50px rgba(0,0,0,0.4)",
    animation: "fadeInUp 0.5s ease both",
  },
  cardHeader: { textAlign: "center", marginBottom: "2rem" },
  logoMini: {
    fontSize: "2rem", fontWeight: 900,
    background: "linear-gradient(135deg, #6366f1, #a855f7)",
    WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text",
    display: "block", marginBottom: "1rem",
  },
  title: { fontSize: "1.75rem", fontWeight: 800, color: "#f8fafc", marginBottom: "0.4rem", letterSpacing: "-0.02em" },
  sub: { fontSize: "0.9rem", color: "#64748b" },
  form: { display: "flex", flexDirection: "column", gap: "1.25rem" },
  fieldGroup: { display: "flex", flexDirection: "column", gap: "0.4rem" },
  label: { fontSize: "0.82rem", fontWeight: 600, color: "#94a3b8", letterSpacing: "0.02em" },
  input: {
    padding: "0.8rem 1rem", borderRadius: "10px",
    border: "1px solid rgba(255,255,255,0.1)",
    background: "rgba(255,255,255,0.04)", color: "#f8fafc",
    fontSize: "0.95rem", transition: "all 0.2s",
    outline: "none",
  },
  btn: {
    padding: "0.9rem",
    background: "linear-gradient(135deg, #6366f1, #a855f7)",
    color: "#fff", border: "none", borderRadius: "10px",
    cursor: "pointer", fontWeight: 700, fontSize: "1rem",
    boxShadow: "0 8px 25px rgba(99,102,241,0.35)",
    transition: "all 0.2s", marginTop: "0.25rem",
  },
  divider: {
    textAlign: "center", margin: "1.5rem 0 1rem",
    position: "relative",
  },
  dividerText: { fontSize: "0.83rem", color: "#475569" },
  registerLink: {
    display: "block", textAlign: "center",
    padding: "0.75rem", borderRadius: "10px",
    border: "1px solid rgba(255,255,255,0.09)",
    color: "#a5b4fc", fontWeight: 600, fontSize: "0.9rem",
    background: "rgba(99,102,241,0.06)", transition: "all 0.2s",
    textDecoration: "none",
  },
  spinner: {
    width: 16, height: 16, border: "2px solid rgba(255,255,255,0.3)",
    borderTop: "2px solid #fff", borderRadius: "50%",
    display: "inline-block", animation: "spin 0.7s linear infinite",
  },
};
