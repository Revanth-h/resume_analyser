import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { toast } from "react-toastify";

export default function Register() {
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.password.length < 8) {
      toast.error("Password must be at least 8 characters");
      return;
    }
    setLoading(true);
    try {
      await register(form.name, form.email, form.password);
      toast.success("Account created! Please check your email to verify.");
      navigate("/login");
    } catch (err) {
      toast.error(err.response?.data?.error || "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  const strength = form.password.length === 0 ? 0 : form.password.length < 8 ? 1 : form.password.length < 12 ? 2 : 3;
  const strengthColors = ["#334155", "#ef4444", "#f59e0b", "#22c55e"];
  const strengthLabels = ["", "Weak", "Good", "Strong"];

  return (
    <div style={s.page}>
      <div style={s.glow1} />
      <div style={s.glow2} />

      <div style={s.card}>
        <Link to="/" style={{ color: "#a5b4fc", fontSize: "0.85rem", textDecoration: "none", fontWeight: 600, display: "inline-block", marginBottom: "1rem" }}>
          ← Back to Homepage
        </Link>

        <div style={s.cardHeader}>
          <div style={s.logoMini}>✦</div>
          <h1 style={s.title}>Create your account</h1>
          <p style={s.sub}>Start your AI-powered career journey today</p>
        </div>

        <form onSubmit={handleSubmit} style={s.form}>
          <div style={s.fieldGroup}>
            <label style={s.label}>Full Name</label>
            <input style={s.input} placeholder="Revanth N M"
              value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          </div>
          <div style={s.fieldGroup}>
            <label style={s.label}>Email Address</label>
            <input style={s.input} type="email" placeholder="you@example.com"
              value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
          </div>
          <div style={s.fieldGroup}>
            <label style={s.label}>Password</label>
            <input style={s.input} type="password" placeholder="Min. 8 characters"
              value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
            {form.password.length > 0 && (
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginTop: "0.35rem" }}>
                <div style={s.strengthBar}>
                  {[1, 2, 3].map((i) => (
                    <div key={i} style={{
                      ...s.strengthSegment,
                      background: strength >= i ? strengthColors[strength] : "#1e293b",
                      transition: "background 0.3s",
                    }} />
                  ))}
                </div>
                <span style={{ fontSize: "0.75rem", color: strengthColors[strength], fontWeight: 600 }}>
                  {strengthLabels[strength]}
                </span>
              </div>
            )}
          </div>
          <button style={{ ...s.btn, opacity: loading ? 0.7 : 1 }} disabled={loading}>
            {loading ? "Creating Account..." : "Create Account →"}
          </button>
        </form>

        <div style={s.terms}>
          By creating an account, you agree to our{" "}
          <span style={{ color: "#a5b4fc" }}>Terms of Service</span>
        </div>

        <div style={{ textAlign: "center", marginTop: "1rem" }}>
          <Link to="/login" style={s.signinLink}>Already have an account? Sign in</Link>
        </div>
      </div>

      <style>{`
        input:focus { outline: none; border-color: rgba(99,102,241,0.7) !important; box-shadow: 0 0 0 3px rgba(99,102,241,0.15) !important; }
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
    position: "absolute", top: "15%", right: "15%",
    width: 450, height: 450, borderRadius: "50%",
    background: "radial-gradient(circle, rgba(168,85,247,0.14) 0%, transparent 70%)",
    filter: "blur(40px)", pointerEvents: "none",
  },
  glow2: {
    position: "absolute", bottom: "15%", left: "15%",
    width: 350, height: 350, borderRadius: "50%",
    background: "radial-gradient(circle, rgba(6,182,212,0.10) 0%, transparent 70%)",
    filter: "blur(40px)", pointerEvents: "none",
  },
  card: {
    position: "relative", zIndex: 1,
    width: "100%", maxWidth: 430,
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
  title: { fontSize: "1.65rem", fontWeight: 800, color: "#f8fafc", marginBottom: "0.4rem", letterSpacing: "-0.02em" },
  sub: { fontSize: "0.88rem", color: "#64748b" },
  form: { display: "flex", flexDirection: "column", gap: "1.1rem" },
  fieldGroup: { display: "flex", flexDirection: "column", gap: "0.4rem" },
  label: { fontSize: "0.82rem", fontWeight: 600, color: "#94a3b8", letterSpacing: "0.02em" },
  input: {
    padding: "0.8rem 1rem", borderRadius: "10px",
    border: "1px solid rgba(255,255,255,0.1)",
    background: "rgba(255,255,255,0.04)", color: "#f8fafc",
    fontSize: "0.95rem", transition: "all 0.2s", outline: "none",
  },
  strengthBar: { display: "flex", gap: "4px", flex: 1 },
  strengthSegment: { height: 4, flex: 1, borderRadius: 2 },
  btn: {
    padding: "0.9rem",
    background: "linear-gradient(135deg, #6366f1, #a855f7)",
    color: "#fff", border: "none", borderRadius: "10px",
    cursor: "pointer", fontWeight: 700, fontSize: "1rem",
    boxShadow: "0 8px 25px rgba(99,102,241,0.35)",
    transition: "all 0.2s", marginTop: "0.25rem",
  },
  terms: { fontSize: "0.78rem", color: "#475569", textAlign: "center", marginTop: "1.25rem" },
  signinLink: { fontSize: "0.88rem", color: "#a5b4fc", fontWeight: 600, textDecoration: "none" },
};
