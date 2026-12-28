export default function SkillBadges({ skills = [], color = "#3b82f6" }) {
  if (!skills.length) return <p style={{ color: "#94a3b8" }}>None detected</p>;
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
      {skills.map((s) => (
        <span key={s} style={{ ...styles.badge, background: color + "22", color }}>
          {s}
        </span>
      ))}
    </div>
  );
}

const styles = {
  badge: { padding: "0.25rem 0.75rem", borderRadius: "999px",
    fontSize: "0.8rem", fontWeight: 500 },
};
