import { useLocation, useNavigate } from "react-router-dom";
import { useEffect } from "react";

export default function Compare() {
  const { state } = useLocation();
  const navigate = useNavigate();
  const cmp = state?.comparison;
  useEffect(() => {
    if (!cmp) navigate('/history');
  }, []);

  if (!cmp) return null;

  const { ats, skills, projects, education, certifications, jd_match, improved_sections, a_analysis, b_analysis } = cmp;

  return (
    <div style={{ padding: 24 }}>
      <h1>Resume Comparison</h1>
      <section style={{ marginTop: 16 }}>
        <h3>Summary</h3>
        <p>ATS: {ats.a} → {ats.b} (Δ {ats.delta})</p>
        <p>Jobs Match: {jd_match.a} → {jd_match.b} (Δ {jd_match.delta})</p>
        <p>Improved: {improved_sections.join(', ')}</p>
      </section>

      <section style={{ marginTop: 16 }}>
        <h3>Skills</h3>
        <div style={{ display: 'flex', gap: 16 }}>
          <div>
            <h4>Added ({(skills.added || []).length})</h4>
            <ul>{Array.from(skills.added || []).map(s => <li key={s}>{s}</li>)}</ul>
          </div>
          <div>
            <h4>Removed ({(skills.removed || []).length})</h4>
            <ul>{Array.from(skills.removed || []).map(s => <li key={s}>{s}</li>)}</ul>
          </div>
        </div>
      </section>

      <section style={{ marginTop: 16 }}>
        <h3>Projects</h3>
        <div style={{ display: 'flex', gap: 16 }}>
          <div>
            <h4>Added ({(projects.added || []).length})</h4>
            <ul>{Array.from(projects.added || []).map(s => <li key={s}>{s}</li>)}</ul>
          </div>
          <div>
            <h4>Removed ({(projects.removed || []).length})</h4>
            <ul>{Array.from(projects.removed || []).map(s => <li key={s}>{s}</li>)}</ul>
          </div>
        </div>
      </section>

      <section style={{ marginTop: 16 }}>
        <h3>Education</h3>
        <div style={{ display: 'flex', gap: 16 }}>
          <div>
            <h4>Added ({(education.added || []).length})</h4>
            <ul>{Array.from(education.added || []).map(s => <li key={s}>{s}</li>)}</ul>
          </div>
          <div>
            <h4>Removed ({(education.removed || []).length})</h4>
            <ul>{Array.from(education.removed || []).map(s => <li key={s}>{s}</li>)}</ul>
          </div>
        </div>
      </section>

      <section style={{ marginTop: 16 }}>
        <h3>Certifications</h3>
        <div style={{ display: 'flex', gap: 16 }}>
          <div>
            <h4>Added ({(certifications.added || []).length})</h4>
            <ul>{Array.from(certifications.added || []).map(s => <li key={s}>{s}</li>)}</ul>
          </div>
          <div>
            <h4>Removed ({(certifications.removed || []).length})</h4>
            <ul>{Array.from(certifications.removed || []).map(s => <li key={s}>{s}</li>)}</ul>
          </div>
        </div>
      </section>

    </div>
  );
}
