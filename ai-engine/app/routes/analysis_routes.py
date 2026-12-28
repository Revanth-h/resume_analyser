from flask import Blueprint, request, jsonify
from ..services.skill_service import extract_skills, get_missing_skills
from ..services.recommendation_service import recommend_courses
from ..services.jd_parser_service import parse_job_description
from ..services.semantic_service import compute_semantic_similarity
from ..services.pii_service import build_scoring_context

analysis_bp = Blueprint("analysis", __name__)

import re
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

# ---------------------------------------------------------------------------
# Synonym groups: any term in a group is treated as equivalent to any other.
# This fixes the core 0% bug where "RESTful services" != "REST API".
# ---------------------------------------------------------------------------
SYNONYM_GROUPS = [
    {"rest api", "restful", "rest", "restful api", "restful services", "rest services", "api development"},
    {"spring boot", "spring", "spring framework", "springboot"},
    {"node.js", "nodejs", "node js"},
    {"react", "reactjs", "react.js"},
    {"vue", "vuejs", "vue.js"},
    {"angular", "angularjs", "angular.js"},
    {"next.js", "nextjs", "next js"},
    {"postgresql", "postgres"},
    {"mongodb", "mongo"},
    {"javascript", "js", "ecmascript"},
    {"typescript", "ts"},
    {"python", "py"},
    {"machine learning", "ml"},
    {"artificial intelligence", "ai"},
    {"continuous integration", "ci/cd", "cicd", "ci cd", "continuous deployment"},
    {"kubernetes", "k8s"},
    {"docker", "containerization", "containers"},
    {"aws", "amazon web services"},
    {"azure", "microsoft azure"},
    {"gcp", "google cloud", "google cloud platform"},
    {"git", "github", "gitlab", "version control"},
    {"sql", "mysql", "structured query language"},
    {"html", "html5"},
    {"css", "css3"},
    {"agile", "scrum", "agile methodology"},
    {"microservices", "micro services", "microservice architecture"},
    {"object oriented", "oop", "object-oriented", "oops"},
    {"data structures", "dsa", "algorithms"},
]

# Build a lookup: canonical_term -> set of synonyms (including itself)
def _build_synonym_map():
    mapping = {}
    for group in SYNONYM_GROUPS:
        for term in group:
            mapping[term] = group
    return mapping

SYNONYM_MAP = _build_synonym_map()


def _skill_in_text(skill: str, text_lower: str) -> bool:
    """Return True if skill OR any of its synonyms appear in text_lower."""
    skill_l = skill.lower()
    candidates = SYNONYM_MAP.get(skill_l, {skill_l})
    for c in candidates:
        if re.search(r'\b' + re.escape(c) + r'\b', text_lower):
            return True
    return False


def _extract_years_of_experience(text: str) -> float:
    """Parse the largest experience figure mentioned in text (resume or JD)."""
    patterns = [
        r'(\d+(?:\.\d+)?)\s*\+?\s*years?\s+(?:of\s+)?(?:experience|exp)',
        r'experience\s+(?:of\s+)?(\d+(?:\.\d+)?)\s*\+?\s*years?',
        r'(\d+(?:\.\d+)?)\s*\+?\s*yrs?\s+(?:of\s+)?(?:experience|exp)',
    ]
    found = []
    for pat in patterns:
        for m in re.finditer(pat, text.lower()):
            try:
                found.append(float(m.group(1)))
            except ValueError:
                pass
    return max(found) if found else 0.0


EDU_LEVELS = [
    (r'\bph\.?d\b|\bdoctor', 5),
    (r'\bm\.?tech\b|\bm\.?e\.?\b|\bmaster', 4),
    (r'\bb\.?tech\b|\bb\.?e\.?\b|\bbachelor|\bundergrad|\bbsc\b|\bb\.sc', 3),
    (r'\bdiploma\b', 2),
    (r'\bhigh school\b|\b12th\b|\bintermediate\b', 1),
]


def _extract_edu_level(text: str) -> int:
    t = text.lower()
    for pattern, level in EDU_LEVELS:
        if re.search(pattern, t):
            return level
    return 0


def _parse_jd_sections(jd: str):
    """Return (required_skills, preferred_skills) by delegating to jd_parser_service."""
    parsed = parse_job_description(jd)
    return parsed["required_skills"], parsed["preferred_skills"]


def _parse_jd_full(jd: str) -> dict:
    """Return full parsed JD dict."""
    return parse_job_description(jd)


def _score_projects(resume_text: str, jd_text: str) -> float:
    """Score project relevance: what fraction of JD tech terms appear in resume projects section."""
    # Extract project section from resume
    proj_match = re.search(
        r'(?:projects?|personal projects?|academic projects?)[:\s]*(.+?)(?=\n[A-Z]|\Z)',
        resume_text, re.IGNORECASE | re.DOTALL
    )
    project_text = proj_match.group(1) if proj_match else resume_text

    jd_tokens = set(re.findall(r'\b[A-Za-z][A-Za-z0-9+#.\-]{2,}\b', jd_text.lower()))
    proj_tokens = set(re.findall(r'\b[A-Za-z][A-Za-z0-9+#.\-]{2,}\b', project_text.lower()))
    if not jd_tokens:
        return 50.0
    overlap = len(jd_tokens & proj_tokens) / len(jd_tokens)
    return round(min(overlap * 300, 100.0), 1)  # scale up — overlap is naturally small


@analysis_bp.route("/job-match", methods=["POST"])
def job_match():
    data = request.get_json() or {}
    resume_text = data.get("resume_text", "").strip()
    job_description = data.get("job_description", "").strip()

    if not resume_text or not job_description:
        return jsonify({"error": "resume_text and job_description required"}), 400

    # The submitted resume is preserved; every scoring feature below receives
    # only its PII-free, qualification-focused context.
    resume_text = build_scoring_context(resume_text)
    res_lower = resume_text.lower()
    jd_lower  = job_description.lower()

    # ── 1. Skill matching with synonym expansion ──────────────────────────
    jd_parsed = _parse_jd_full(job_description)
    required_skills  = jd_parsed["required_skills"]
    preferred_skills = jd_parsed["preferred_skills"]
    jd_certifications = jd_parsed["certifications"]
    jd_soft_skills    = jd_parsed["soft_skills"]

    matched_required  = [s for s in required_skills  if _skill_in_text(s, res_lower)]
    missing_required  = [s for s in required_skills  if not _skill_in_text(s, res_lower)]
    matched_preferred = [s for s in preferred_skills if _skill_in_text(s, res_lower)]
    missing_preferred = [s for s in preferred_skills if not _skill_in_text(s, res_lower)]

    all_jd_skills = required_skills + preferred_skills
    all_matched   = matched_required + matched_preferred

    skill_score = (len(matched_required) / max(len(required_skills), 1)) * 100

    # ── 2. TF-IDF similarity ──────────────────────────────────────────────
    try:
        vec = TfidfVectorizer(stop_words="english", ngram_range=(1, 2))
        tfidf = vec.fit_transform([resume_text, job_description])
        tfidf_score = float(cosine_similarity(tfidf[0:1], tfidf[1:2])[0][0]) * 100
    except Exception:
        tfidf_score = 30.0

    # ── 3. Semantic similarity (LSA) ──────────────────────────────────────
    semantic_result = compute_semantic_similarity(resume_text, job_description)
    semantic_score  = semantic_result["semantic_score"]
    semantic_method = semantic_result["method"]
    matched_phrases = semantic_result["matched_phrases"]

    # ── 3. Experience match ───────────────────────────────────────────────
    resume_exp = _extract_years_of_experience(resume_text)
    jd_exp     = _extract_years_of_experience(job_description)

    if jd_exp == 0:
        exp_score = 80.0          # JD doesn't specify — no penalty
        exp_gap   = 0.0
    elif resume_exp >= jd_exp:
        exp_score = 100.0
        exp_gap   = 0.0
    else:
        exp_gap   = round(jd_exp - resume_exp, 1)
        exp_score = round(max((resume_exp / jd_exp) * 100, 0), 1)

    # ── 4. Education match ────────────────────────────────────────────────
    resume_edu = _extract_edu_level(resume_text)
    jd_edu     = _extract_edu_level(job_description)

    if jd_edu == 0 or resume_edu >= jd_edu:
        edu_score   = 100.0
        edu_match   = True
    else:
        edu_score   = round((resume_edu / jd_edu) * 100, 1)
        edu_match   = False

    edu_labels = {0: "Not specified", 1: "High School", 2: "Diploma",
                  3: "Bachelor's", 4: "Master's", 5: "PhD"}
    edu_detail = {
        "resume_level": edu_labels.get(resume_edu, "Not specified"),
        "required_level": edu_labels.get(jd_edu, "Not specified"),
        "meets_requirement": edu_match,
    }

    # ── 5. Project relevance ──────────────────────────────────────────────
    project_score = _score_projects(resume_text, job_description)

    # ── 5b. Certifications ────────────────────────────────────────────────
    from ..services.skill_service import extract_skills as _extract_skills
    resume_skills_dict = _extract_skills(resume_text)
    resume_all_skills  = {s.lower() for s in resume_skills_dict.get("all", [])}

    matched_certs = [c for c in jd_certifications if any(
        tok in res_lower for tok in re.findall(r'[a-z0-9]+', c.lower()) if len(tok) > 2
    )]
    missing_certs = [c for c in jd_certifications if c not in matched_certs]
    cert_score = (len(matched_certs) / max(len(jd_certifications), 1)) * 100 if jd_certifications else 100.0

    # ── 5c. Soft skills ───────────────────────────────────────────────────
    matched_soft = [s for s in jd_soft_skills if re.search(r'\b' + re.escape(s.lower()) + r'\b', res_lower)]
    missing_soft = [s for s in jd_soft_skills if s not in matched_soft]
    soft_score   = (len(matched_soft) / max(len(jd_soft_skills), 1)) * 100 if jd_soft_skills else 80.0

    # ── 6. Weighted overall score ─────────────────────────────────────────
    # Weights: skills 40%, semantic 20%, tfidf 15%, experience 13%, education 8%, projects 4%
    overall = round(
        0.40 * skill_score    +
        0.20 * semantic_score +
        0.15 * tfidf_score    +
        0.13 * exp_score      +
        0.08 * edu_score      +
        0.04 * project_score,
        1
    )

    # ── 6b. Explainability breakdown ──────────────────────────────────────
    # Project matched/missing: JD tech terms found/absent in resume projects section
    proj_match = re.search(
        r'(?:projects?|personal projects?|academic projects?)[:\s]*(.+?)(?=\n[A-Z]|\Z)',
        resume_text, re.IGNORECASE | re.DOTALL
    )
    project_text = proj_match.group(1) if proj_match else resume_text
    jd_tech_tokens = list(dict.fromkeys(
        w for w in re.findall(r'\b[A-Za-z][A-Za-z0-9+#.\-]{2,}\b', job_description)
        if w.lower() not in {
            "the","and","for","that","this","with","from","have","will","your",
            "must","work","team","years","role","requirements","about","their",
            "experience","ability","strong","knowledge","working","using","such",
            "should","would","could","preferred","plus","required","skills",
        }
    ))[:20]
    proj_tokens_lower = set(re.findall(r'\b[A-Za-z][A-Za-z0-9+#.\-]{2,}\b', project_text.lower()))
    matched_proj_terms = [w for w in jd_tech_tokens if w.lower() in proj_tokens_lower]
    missing_proj_terms = [w for w in jd_tech_tokens if w.lower() not in proj_tokens_lower]

    score_breakdown = {
        "technical_skills": {
            "score":   round(skill_score, 1),
            "max":     40,
            "matched": matched_required + matched_preferred,
            "missing": missing_required,
        },
        "semantic_similarity": {
            "score":   round(semantic_score, 1),
            "max":     20,
            "matched": [p["jd_phrase"][:80] for p in matched_phrases],
            "missing": [],
        },
        "experience": {
            "score":   round(exp_score, 1),
            "max":     13,
            "matched": ([f"{resume_exp} yrs (required: {jd_exp} yrs)"] if resume_exp >= jd_exp and jd_exp > 0
                        else [f"{resume_exp} yrs found"] if resume_exp > 0 else []),
            "missing": ([f"{exp_gap} yr gap (need {jd_exp} yrs)"] if exp_gap > 0 else []),
        },
        "education": {
            "score":   round(edu_score, 1),
            "max":     8,
            "matched": ([edu_detail["resume_level"]] if edu_detail["meets_requirement"] else []),
            "missing": ([edu_detail["required_level"]] if not edu_detail["meets_requirement"] else []),
        },
        "projects": {
            "score":   round(project_score, 1),
            "max":     4,
            "matched": matched_proj_terms[:8],
            "missing": missing_proj_terms[:8],
        },
        "certifications": {
            "score":   round(cert_score, 1),
            "max":     100,
            "matched": matched_certs,
            "missing": missing_certs,
        },
        "soft_skills": {
            "score":   round(soft_score, 1),
            "max":     100,
            "matched": matched_soft,
            "missing": missing_soft,
        },
    }
    overall = min(overall, 100.0)

    ats_match = min(round(overall * 1.03 + 3), 100)

    # ── 7. Missing keywords (non-skill JD terms absent from resume) ───────
    STOPWORDS = {
        "the","and","for","that","this","with","from","have","will","your",
        "must","work","team","years","role","requirements","about","their",
        "they","been","looking","candidate","responsibilities","experience",
        "ability","strong","knowledge","working","using","such","well","good",
        "should","would","could","preferred","plus","required","skills",
        "building","create","managing","management","support","development",
        "developer","position","job","company","apply","application",
    }
    resume_tokens = set(re.findall(r'\b[A-Za-z0-9+#.\-]{2,}\b', res_lower))
    seen_kw: set = set()
    missing_kw = []
    for w in re.findall(r'\b[A-Za-z0-9+#.\-]{3,}\b', job_description):
        wl = w.lower()
        if wl not in STOPWORDS and wl not in seen_kw and wl not in resume_tokens:
            seen_kw.add(wl)
            missing_kw.append(w)
        if len(missing_kw) >= 12:
            break

    # ── 8. Suggestions ────────────────────────────────────────────────────
    suggestions = []
    if missing_required:
        suggestions.append(
            f"Add these required skills to your resume: {', '.join(missing_required[:5])}."
        )
    if missing_preferred:
        suggestions.append(
            f"Consider adding preferred skills to stand out: {', '.join(missing_preferred[:4])}."
        )
    if exp_gap > 0:
        suggestions.append(
            f"The JD requires {jd_exp} years of experience; your resume shows {resume_exp}. "
            f"Highlight internships, freelance, or project work to bridge the {exp_gap}-year gap."
        )
    if not edu_match:
        suggestions.append(
            f"The JD prefers {edu_detail['required_level']}; consider highlighting relevant "
            f"certifications or coursework to compensate."
        )
    if missing_kw:
        suggestions.append(
            f"Include these JD keywords in your bullet points: {', '.join(missing_kw[:6])}."
        )
    if overall < 50:
        suggestions.append(
            "Your resume needs significant alignment with this JD. "
            "Rewrite your summary and experience bullets to mirror the job requirements."
        )
    elif overall < 70:
        suggestions.append(
            "Tailor your resume summary and project descriptions to reflect the "
            "responsibilities listed in this job posting."
        )
    if not re.search(r'\d+\s*%', resume_text):
        suggestions.append(
            "Add quantifiable achievements (e.g. 'Reduced latency by 30%') to strengthen impact."
        )
    if not suggestions:
        suggestions.append(
            "Strong match! Ensure your resume summary directly mirrors the job title and key responsibilities."
        )

    return jsonify({
        # ── existing keys preserved for backward compatibility ──
        "match_percentage":    overall,
        "ats_match_score":     ats_match,
        "matched_skills":      all_matched,
        "matching_skills":     all_matched,
        "missing_skills":      missing_required,
        "missing_keywords":    missing_kw,
        "suggestions":         suggestions,
        "courses":             recommend_courses(missing_required),
        # ── new detailed fields ──
        "missing_required_skills":  missing_required,
        "missing_preferred_skills": missing_preferred,
        "matched_preferred_skills": matched_preferred,
        "skill_score":         round(skill_score, 1),
        "tfidf_score":         round(tfidf_score, 1),
        "semantic_score":      round(semantic_score, 1),
        "semantic_method":     semantic_method,
        "matched_phrases":     matched_phrases,
        "experience_score":    round(exp_score, 1),
        "education_score":     round(edu_score, 1),
        "project_score":       round(project_score, 1),
        "resume_experience_years": resume_exp,
        "jd_experience_years":     jd_exp,
        "experience_gap":          exp_gap,
        "education_detail":        edu_detail,
        "score_breakdown":         score_breakdown,
    })



@analysis_bp.route("/parse-jd", methods=["POST"])
def parse_jd():
    """Parse a raw job description into structured JSON.
    Body: { "job_description": "<text>" }
    """
    data = request.get_json() or {}
    jd_text = data.get("job_description", "").strip()
    if not jd_text:
        return jsonify({"error": "job_description is required"}), 400
    result = parse_job_description(jd_text)
    return jsonify(result)


@analysis_bp.route("/skill-gap", methods=["POST"])
def skill_gap():
    data = request.get_json()
    if not data or "skills" not in data or "target_role" not in data:
        return jsonify({"error": "skills and target_role required"}), 400

    result = get_missing_skills(data["skills"], data["target_role"])
    result["courses"] = recommend_courses(result["missing"])
    return jsonify(result)
