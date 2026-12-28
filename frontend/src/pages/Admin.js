import { useEffect, useState } from "react";
import { adminApi } from "../services/api";
import { toast } from "react-toastify";

export default function Admin() {
  const [users, setUsers] = useState([]);
  const [analytics, setAnalytics] = useState({});

  useEffect(() => {
    adminApi.users().then(({ data }) => setUsers(data)).catch(() => {});
    adminApi.analytics().then(({ data }) => setAnalytics(data)).catch(() => {});
  }, []);

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this user?")) return;
    try {
      await adminApi.deleteUser(id);
      setUsers((prev) => prev.filter((u) => u.id !== id));
      toast.success("User deleted");
    } catch {
      toast.error("Delete failed");
    }
  };

  return (
    <div style={styles.page}>
      <div style={styles.container}>
        <h2 style={styles.heading}>Admin Panel</h2>

        <div style={styles.statsGrid}>
          <div style={styles.statCard}>
            <p style={{ color: "#94a3b8" }}>Total Users</p>
            <p style={styles.statVal}>{analytics.totalUsers || 0}</p>
          </div>
          <div style={styles.statCard}>
            <p style={{ color: "#94a3b8" }}>Total Resumes</p>
            <p style={styles.statVal}>{analytics.totalResumes || 0}</p>
          </div>
        </div>

        <section style={styles.card}>
          <h3 style={styles.cardTitle}>User Management</h3>
          <div style={styles.headerRow}>
            <span>Name</span><span>Email</span><span>Role</span><span>Status</span><span>Action</span>
          </div>
          {users.map((u) => (
            <div key={u.id} style={styles.row}>
              <span style={{ color: "#cbd5e1" }}>{u.name}</span>
              <span style={{ color: "#94a3b8" }}>{u.email}</span>
              <span style={{ color: u.role === "ADMIN" ? "#f59e0b" : "#3b82f6" }}>{u.role}</span>
              <span style={{ color: u.enabled ? "#22c55e" : "#ef4444" }}>
                {u.enabled ? "Active" : "Unverified"}
              </span>
              <button style={styles.delBtn} onClick={() => handleDelete(u.id)}>Delete</button>
            </div>
          ))}
        </section>
      </div>
    </div>
  );
}

const styles = {
  page: { background: "#0f172a", minHeight: "calc(100vh - 64px)", padding: "2rem" },
  container: { maxWidth: "1000px", margin: "0 auto" },
  heading: { color: "#f1f5f9", marginBottom: "1.5rem" },
  statsGrid: { display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))",
    gap: "1rem", marginBottom: "1.5rem" },
  statCard: { background: "#1e293b", borderRadius: "10px", padding: "1.2rem" },
  statVal: { color: "#38bdf8", fontSize: "2rem", fontWeight: "bold" },
  card: { background: "#1e293b", borderRadius: "12px", padding: "1.5rem" },
  cardTitle: { color: "#38bdf8", marginBottom: "1rem" },
  headerRow: { display: "grid", gridTemplateColumns: "1fr 2fr 1fr 1fr 1fr",
    padding: "0.6rem 0", color: "#94a3b8", fontSize: "0.85rem", fontWeight: 600,
    borderBottom: "1px solid #334155" },
  row: { display: "grid", gridTemplateColumns: "1fr 2fr 1fr 1fr 1fr",
    padding: "0.7rem 0", borderBottom: "1px solid #1e293b", alignItems: "center" },
  delBtn: { padding: "0.3rem 0.8rem", background: "#ef4444", color: "#fff",
    border: "none", borderRadius: "6px", cursor: "pointer", fontSize: "0.85rem" },
};
