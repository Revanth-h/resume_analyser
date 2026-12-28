import re
from .skill_database import SKILL_DB

# Each category: weight out of 100 total ATS points
WEIGHTS = {
    "contact_info":   10,
    "skills":         25,
    "experience":     20,
    "education":      15,
    "projects":       15,
    "certifications": 10,
    "formatting":      5,
}

# Human-readable labels
LABELS = {
    "contact_info":   "Contact Info",
    "skills":         "Skills",
    "experience":     "Experience",
    "education":      "Education",
    "projects":       "Projects",
    "certifications": "Certifications",
    "formatting":     "Formatting",
}


def calculate_ats_score(parsed: dict, skills: dict) -> dict:
    text     = parsed.get("raw_text", "")
    sections = parsed.get("sections", {})

    breakdown = {
        "contact_info":   _score_contact(parsed),
        "skills":         _score_skills(skills),
        "experience":     _score_experience(sections.get("experience", []), text),
        "education":      _score_education(sections.get("education", []), text),
        "projects":       _score_projects(sections.get("projects", []), text),
        "certifications": _score_certifications(sections.get("certifications", [])),
        "formatting":     _score_formatting(text),
    }

    # Weighted contribution per category
    contributions = {
        k: round(breakdown[k] / 100 * WEIGHTS[k], 1)
        for k in WEIGHTS
    }
    total = min(round(sum(contributions.values())), 100)

    # Per-category detailed feedback
    details = {k: _category_detail(k, breakdown[k], parsed, skills, sections, text) for k in WEIGHTS}

    return {
        "total":         total,
        "breakdown":     breakdown,       # raw 0-100 score per category
        "contributions": contributions,   # actual points contributed (e.g. 8.5 / 10)
        "weights":       WEIGHTS,
        "labels":        LABELS,
        "details":       details,         # per-category: what was found, what's missing, how to fix
    }


# ── Scoring functions ──────────────────────────────────────────────────────────

def _score_contact(parsed: dict) -> int:
    score = 0
    if parsed.get("name"):  score += 25
    if parsed.get("email"): score += 25
    if parsed.get("phone"): score += 25
    if parsed.get("links"): score += 25
    return score

def _score_skills(skills: dict) -> int:
    total = len(skills.get("all", []))
    if total >= 15: return 100
    if total >= 10: return 80
    if total >= 6:  return 60
    if total >= 3:  return 40
    if total >= 1:  return 20
    return 0

def _score_experience(lines: list, text: str) -> int:
    if not lines: return 0
    score = min(len(lines) * 8, 60)
    # Bonus for action verbs and metrics
    action_verbs = ["developed", "built", "led", "managed", "designed", "implemented",
                    "improved", "reduced", "increased", "created", "deployed", "optimized"]
    text_lower = text.lower()
    verb_count = sum(1 for v in action_verbs if v in text_lower)
    score += min(verb_count * 5, 20)
    # Bonus for measurable results (numbers/%)
    if re.search(r"\d+\s*%", text): score += 10
    if re.search(r"\d+\s*(users|clients|projects|systems)", text_lower): score += 10
    return min(score, 100)

def _score_education(lines: list, text: str) -> int:
    if not lines: return 0
    score = 50
    text_lower = text.lower()
    degrees = ["bachelor", "master", "b.e", "b.tech", "m.tech", "b.sc", "m.sc",
               "phd", "mba", "diploma", "degree"]
    if any(d in text_lower for d in degrees): score += 30
    if re.search(r"\b(19|20)\d{2}\b", text):  score += 20
    return min(score, 100)

def _score_projects(lines: list, text: str) -> int:
    if not lines: return 0
    score = min(len(lines) * 8, 60)
    text_lower = text.lower()
    # Bonus for tech stack mentions in projects
    tech_keywords = ["github", "deployed", "built with", "tech stack", "using", "api", "database"]
    score += sum(5 for kw in tech_keywords if kw in text_lower)
    return min(score, 100)

def _score_certifications(lines: list) -> int:
    if not lines: return 0
    return min(len(lines) * 25, 100)

def _score_formatting(text: str) -> int:
    score = 0
    word_count = len(text.split())
    # Ideal resume: 300–800 words
    if 300 <= word_count <= 800:   score += 40
    elif 200 <= word_count <= 1000: score += 20
    # Has dates
    if re.search(r"\b(19|20)\d{2}\b", text): score += 30
    # Has section headers (lines < 30 chars that are all caps or title case)
    headers = [l.strip() for l in text.splitlines()
               if l.strip() and len(l.strip()) < 30 and l.strip() == l.strip().upper()]
    if len(headers) >= 3: score += 30
    return min(score, 100)


# ── Per-category detail generator ─────────────────────────────────────────────

def _category_detail(key: str, score: int, parsed: dict, skills: dict,
                     sections: dict, text: str) -> dict:
    """Returns: { score, max_points, earned_points, status, what_was_found, fixes }"""
    weight   = WEIGHTS[key]
    earned   = round(score / 100 * weight, 1)
    status   = "good" if score >= 80 else "average" if score >= 50 else "poor"
    found    = []
    fixes    = []

    if key == "contact_info":
        if parsed.get("name"):  found.append("✓ Name detected")
        else:                   fixes.append("Add your full name at the top of the resume.")
        if parsed.get("email"): found.append("✓ Email detected")
        else:                   fixes.append("Add a professional email address.")
        if parsed.get("phone"): found.append("✓ Phone number detected")
        else:                   fixes.append("Add your phone number.")
        if parsed.get("links"): found.append(f"✓ {len(parsed['links'])} link(s) detected")
        else:                   fixes.append("Add your LinkedIn profile and GitHub URL.")

    elif key == "skills":
        all_skills = skills.get("all", [])
        found.append(f"✓ {len(all_skills)} skills detected")
        if len(all_skills) < 15:
            gap = 15 - len(all_skills)
            fixes.append(f"Add {gap} more skills to reach the recommended 15+.")
        cats_missing = [c for c in ["programming_languages","web_frameworks","databases","cloud","ml_ai"]
                        if not skills.get(c)]
        for c in cats_missing[:3]:
            fixes.append(f"Add skills in: {c.replace('_', ' ').title()}.")
        if not skills.get("soft_skills"):
            fixes.append("Add soft skills like Communication, Leadership, Teamwork.")

    elif key == "experience":
        lines = sections.get("experience", [])
        found.append(f"✓ {len(lines)} experience line(s) detected")
        if not lines:
            fixes.append("Add a Work Experience section with job title, company, dates, and responsibilities.")
        else:
            action_verbs = ["developed","built","led","managed","designed","implemented",
                            "improved","reduced","increased","created","deployed","optimized"]
            used = [v for v in action_verbs if v in text.lower()]
            if len(used) < 3:
                fixes.append("Start bullet points with strong action verbs: Developed, Built, Led, Optimized.")
            if not re.search(r"\d+\s*%", text):
                fixes.append("Add measurable achievements e.g. 'Improved performance by 30%'.")
            if not re.search(r"\d+\s*(users|clients|projects)", text.lower()):
                fixes.append("Quantify impact e.g. 'Served 500+ users', 'Delivered 3 projects'.")

    elif key == "education":
        lines = sections.get("education", [])
        found.append(f"✓ {len(lines)} education line(s) detected")
        if not lines:
            fixes.append("Add an Education section with degree, institution, and graduation year.")
        else:
            degrees = ["bachelor","master","b.e","b.tech","m.tech","b.sc","phd","mba","diploma"]
            if not any(d in text.lower() for d in degrees):
                fixes.append("Mention your degree name clearly e.g. 'B.Tech in Computer Science'.")
            if not re.search(r"\b(19|20)\d{2}\b", text):
                fixes.append("Add graduation year to your education entry.")

    elif key == "projects":
        lines = sections.get("projects", [])
        found.append(f"✓ {len(lines)} project line(s) detected")
        if not lines:
            fixes.append("Add a Projects section with project name, description, and tech stack used.")
        else:
            if "github" not in text.lower():
                fixes.append("Add GitHub links to your projects for credibility.")
            if not any(kw in text.lower() for kw in ["built with","tech stack","using","technologies"]):
                fixes.append("Mention the technologies used in each project e.g. 'Built with React, Node.js, MySQL'.")
            if len(lines) < 3:
                fixes.append(f"Add {3 - len(lines)} more project(s). Aim for at least 3 projects.")

    elif key == "certifications":
        lines = sections.get("certifications", [])
        found.append(f"✓ {len(lines)} certification(s) detected")
        if not lines:
            fixes.append("Add certifications e.g. AWS, Google, Microsoft, Coursera, or NPTEL certificates.")
        elif len(lines) < 2:
            fixes.append("Add more certifications. Even free Coursera/NPTEL certificates count.")

    elif key == "formatting":
        word_count = len(text.split())
        found.append(f"✓ {word_count} words detected")
        if word_count < 300:
            fixes.append(f"Resume is too short ({word_count} words). Add more detail to reach 300–800 words.")
        elif word_count > 1000:
            fixes.append(f"Resume is too long ({word_count} words). Trim to 300–800 words for ATS.")
        else:
            found.append("✓ Word count is in ideal range (300–800)")
        if not re.search(r"\b(19|20)\d{2}\b", text):
            fixes.append("Add dates to experience and education entries.")
        headers = [l.strip() for l in text.splitlines()
                   if l.strip() and len(l.strip()) < 30 and l.strip() == l.strip().upper()]
        if len(headers) < 3:
            fixes.append("Use clear ALL-CAPS section headers: EDUCATION, EXPERIENCE, SKILLS, PROJECTS.")

    return {
        "score":        score,
        "max_points":   weight,
        "earned_points": earned,
        "status":       status,
        "found":        found,
        "fixes":        fixes,
    }
