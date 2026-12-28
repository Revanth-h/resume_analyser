import { RadialBarChart, RadialBar, PolarAngleAxis } from "recharts";

export default function AtsGauge({ score }) {
  const color = score >= 70 ? "#22c55e" : score >= 40 ? "#f59e0b" : "#ef4444";
  const data = [{ value: score, fill: color }];

  return (
    <div style={styles.wrapper}>
      <RadialBarChart width={200} height={200} cx={100} cy={100}
        innerRadius={60} outerRadius={90} data={data} startAngle={90} endAngle={-270}>
        <PolarAngleAxis type="number" domain={[0, 100]} angleAxisId={0} tick={false} />
        <RadialBar background dataKey="value" cornerRadius={10} angleAxisId={0} />
      </RadialBarChart>
      <div style={{ ...styles.label, color }}>
        <span style={styles.score}>{score}</span>
        <span style={styles.sub}>ATS Score</span>
      </div>
    </div>
  );
}

const styles = {
  wrapper: { position: "relative", display: "inline-block" },
  label: { position: "absolute", top: "50%", left: "50%",
    transform: "translate(-50%, -50%)", textAlign: "center" },
  score: { display: "block", fontSize: "2rem", fontWeight: "bold" },
  sub: { display: "block", fontSize: "0.75rem", color: "#94a3b8" },
};
