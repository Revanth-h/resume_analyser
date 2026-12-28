import { useState, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => setMenuOpen(false), [location]);

  const handleLogout = () => { logout(); navigate("/login"); };
  const isActive = (path) => location.pathname === path;

  return (
    <nav style={{ ...s.nav, ...(scrolled ? s.navScrolled : {}) }}>
      <div style={s.inner}>
        {/* Logo */}
        <Link to="/" style={s.logo}>
          <span style={s.logoIcon}>✦</span>
          <span style={s.logoText}>ResuMate <span style={s.logoAi}>AI</span></span>
        </Link>

        {/* Desktop Nav */}
        <div style={s.links}>
          {user ? (
            <>
              {[
                { to: "/", label: "Home" },
                { to: "/dashboard", label: "Dashboard" },
                { to: "/upload", label: "Upload" },
                { to: "/job-match", label: "Job Matcher" },
                { to: "/roadmap", label: "Roadmap" },
                { to: "/linkedin-optimizer", label: "LinkedIn AI" },
                { to: "/history", label: "History" },
              ].map(({ to, label }) => (
                <Link key={to} to={to} style={{ ...s.link, ...(isActive(to) ? s.linkActive : {}) }}>
                  {label}
                  {isActive(to) && <span style={s.activeDot} />}
                </Link>
              ))}
              {user.role === "ADMIN" && (
                <Link to="/admin" style={{ ...s.link, ...(isActive("/admin") ? s.linkActive : {}) }}>
                  Admin
                </Link>
              )}
              <div style={s.divider} />
              <div style={s.userChip}>
                <span style={s.userAvatar}>{user.name?.[0]?.toUpperCase() || "U"}</span>
                <span style={s.userName}>{user.name?.split(" ")[0]}</span>
              </div>
              <button onClick={handleLogout} style={s.logoutBtn}>Sign Out</button>
            </>
          ) : (
            <>
              <Link to="/" style={{ ...s.link, ...(isActive("/") ? s.linkActive : {}) }}>Home</Link>
              <Link to="/login" style={{ ...s.link, ...(isActive("/login") ? s.linkActive : {}) }}>Sign In</Link>
              <Link to="/register" style={s.ctaBtn}>Get Started Free</Link>
            </>
          )}
        </div>

        {/* Mobile hamburger */}
        <button style={s.hamburger} onClick={() => setMenuOpen(!menuOpen)}>
          <span style={s.hamburgerBar} />
          <span style={s.hamburgerBar} />
          <span style={s.hamburgerBar} />
        </button>
      </div>

      {/* Mobile Menu */}
      {menuOpen && (
        <div style={s.mobileMenu}>
          {user ? (
            <>
              {[
                { to: "/", label: "Home" },
                { to: "/dashboard", label: "Dashboard" },
                { to: "/upload", label: "Upload" },
                { to: "/job-match", label: "Job Matcher" },
                { to: "/roadmap", label: "Roadmap" },
                { to: "/linkedin-optimizer", label: "LinkedIn AI" },
                { to: "/history", label: "History" },
              ].map(({ to, label }) => (
                <Link key={to} to={to} style={s.mobileLink}>
                  {label}
                </Link>
              ))}
              {user.role === "ADMIN" && <Link to="/admin" style={s.mobileLink}>Admin</Link>}
              <button onClick={handleLogout} style={{ ...s.mobileLink, background: "none", border: "none", textAlign: "left", cursor: "pointer", color: "#ef4444" }}>
                Sign Out
              </button>
            </>
          ) : (
            <>
              <Link to="/" style={s.mobileLink}>Home</Link>
              <Link to="/login" style={s.mobileLink}>Sign In</Link>
              <Link to="/register" style={s.mobileLink}>Get Started Free</Link>
            </>
          )}
        </div>
      )}
    </nav>
  );
}

const s = {
  nav: {
    position: "sticky", top: 0, zIndex: 999,
    background: "rgba(5, 8, 15, 0.7)",
    backdropFilter: "blur(20px)",
    WebkitBackdropFilter: "blur(20px)",
    borderBottom: "1px solid rgba(255,255,255,0.06)",
    transition: "all 0.3s ease",
  },
  navScrolled: {
    background: "rgba(5, 8, 15, 0.92)",
    boxShadow: "0 4px 30px rgba(0,0,0,0.4)",
  },
  inner: {
    maxWidth: "1200px", margin: "0 auto",
    display: "flex", alignItems: "center", justifyContent: "space-between",
    padding: "0.9rem 1.5rem",
  },
  logo: {
    display: "flex", alignItems: "center", gap: "0.5rem",
    textDecoration: "none",
  },
  logoIcon: {
    fontSize: "1.3rem",
    background: "linear-gradient(135deg, #6366f1, #a855f7)",
    WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text",
    fontWeight: 900,
  },
  logoText: {
    fontSize: "1.25rem", fontWeight: 700, color: "#f8fafc", letterSpacing: "-0.02em",
  },
  logoAi: {
    background: "linear-gradient(135deg, #6366f1, #06b6d4)",
    WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text",
  },
  links: {
    display: "flex", alignItems: "center", gap: "0.25rem",
  },
  link: {
    position: "relative",
    color: "#94a3b8", fontSize: "0.9rem", fontWeight: 500,
    padding: "0.45rem 0.85rem", borderRadius: "8px",
    textDecoration: "none",
    transition: "color 0.2s, background 0.2s",
    display: "flex", flexDirection: "column", alignItems: "center",
  },
  linkActive: {
    color: "#f8fafc", background: "rgba(99,102,241,0.1)",
  },
  activeDot: {
    position: "absolute", bottom: 3, left: "50%", transform: "translateX(-50%)",
    width: 4, height: 4, borderRadius: "50%",
    background: "linear-gradient(135deg, #6366f1, #a855f7)",
  },
  divider: {
    width: 1, height: 20, background: "rgba(255,255,255,0.1)", margin: "0 0.5rem",
  },
  userChip: {
    display: "flex", alignItems: "center", gap: "0.5rem",
    background: "rgba(99,102,241,0.1)", border: "1px solid rgba(99,102,241,0.25)",
    borderRadius: "999px", padding: "0.25rem 0.75rem 0.25rem 0.25rem",
  },
  userAvatar: {
    width: 26, height: 26, borderRadius: "50%",
    background: "linear-gradient(135deg, #6366f1, #a855f7)",
    display: "flex", alignItems: "center", justifyContent: "center",
    fontSize: "0.75rem", fontWeight: 700, color: "#fff",
  },
  userName: { fontSize: "0.85rem", color: "#cbd5e1", fontWeight: 500 },
  logoutBtn: {
    padding: "0.4rem 1rem", background: "rgba(239,68,68,0.1)",
    color: "#ef4444", border: "1px solid rgba(239,68,68,0.25)",
    borderRadius: "8px", cursor: "pointer", fontSize: "0.85rem", fontWeight: 600,
    transition: "all 0.2s",
  },
  ctaBtn: {
    padding: "0.5rem 1.1rem",
    background: "linear-gradient(135deg, #6366f1, #a855f7)",
    color: "#fff", borderRadius: "8px", fontSize: "0.88rem", fontWeight: 600,
    textDecoration: "none", transition: "opacity 0.2s",
    boxShadow: "0 4px 15px rgba(99,102,241,0.35)",
  },
  hamburger: {
    display: "none", flexDirection: "column", gap: 5, background: "none",
    border: "none", cursor: "pointer", padding: "4px",
  },
  hamburgerBar: {
    width: 22, height: 2, background: "#94a3b8", borderRadius: 2, display: "block",
  },
  mobileMenu: {
    display: "flex", flexDirection: "column", gap: "0.25rem",
    padding: "0.75rem 1.5rem 1rem",
    borderTop: "1px solid rgba(255,255,255,0.06)",
    background: "rgba(5,8,15,0.97)",
  },
  mobileLink: {
    padding: "0.7rem 0.85rem", color: "#94a3b8", fontSize: "0.95rem",
    fontWeight: 500, borderRadius: "8px", display: "block",
    transition: "background 0.2s", textDecoration: "none",
  },
};
