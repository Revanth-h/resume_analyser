"""
JD Parser Service
-----------------
Parses a raw job description string into structured fields:
  job_title, required_skills, preferred_skills, experience,
  education, certifications, responsibilities, soft_skills, technologies

Does NOT touch parser_service.py (resume parser) at all.
Reuses SKILL_DB and extract_skills from the existing skill_service.
"""

import re
from .skill_database import SKILL_DB
from .skill_service import extract_skills

# ---------------------------------------------------------------------------
# Soft-skill keyword list (extends SKILL_DB soft_skills for JD context)
# ---------------------------------------------------------------------------
SOFT_SKILL_KEYWORDS = [
    "communication", "leadership", "teamwork", "problem solving", "problem-solving",
    "critical thinking", "time management", "adaptability", "creativity",
    "collaboration", "presentation", "interpersonal", "analytical", "detail-oriented",
    "self-motivated", "proactive", "multitasking", "decision making", "decision-making",
    "conflict resolution", "mentoring", "coaching", "negotiation", "empathy",
    "accountability", "ownership", "initiative", "fast learner", "quick learner",
    "attention to detail", "organizational", "written communication",
    "verbal communication", "cross-functional", "stakeholder management",
]

# ---------------------------------------------------------------------------
# Certification keyword patterns
# ---------------------------------------------------------------------------
CERT_PATTERNS = [
    r'\b(?:aws|azure|gcp|google)\s+certified\b',
    r'\bcertified\s+\w+(?:\s+\w+){0,3}',
    r'\b(?:pmp|cka|ckad|cks|cissp|ceh|oscp|ccna|ccnp|rhce|rhcsa)\b',
    r'\b(?:oracle|microsoft|cisco|comptia|scrum|safe|itil)\s+\w+(?:\s+\w+){0,2}\s+certif\w*',
    r'\bcertification[s]?\s+(?:in\s+)?\w+(?:\s+\w+){0,3}',
    r'\b(?:aws|azure|gcp)\s+(?:solutions?\s+architect|developer|sysops|devops|data)\b',
]

# ---------------------------------------------------------------------------
# Section header patterns for splitting JD into logical blocks
# ---------------------------------------------------------------------------
SECTION_PATTERNS = {
    "responsibilities": [
        r'responsibilities', r'what you.ll do', r'your role', r'key duties',
        r'job duties', r'role overview', r'what we expect', r'duties',
        r'you will', r'the role', r'about the role',
    ],
    "required": [
        r'required qualifications?', r'requirements?', r'must.have',
        r'mandatory', r'essential', r'minimum qualifications?',
        r'basic qualifications?', r'what you.ll need', r'what we.re looking for',
        r'required skills?', r'technical requirements?',
    ],
    "preferred": [
        r'preferred qualifications?', r'nice.to.have', r'bonus', r'plus',
        r'good.to.have', r'desired', r'advantageous', r'preferred skills?',
        r'additional qualifications?', r'would be great',
    ],
    "education": [
        r'education', r'academic', r'degree', r'qualification',
    ],
    "certifications": [
        r'certifications?', r'certificates?', r'licenses?',
    ],
}


def _split_jd_into_sections(jd: str) -> dict:
    """
    Split JD text into named sections by detecting header lines.
    Returns dict: section_name -> text block.
    Unmatched text goes into 'general'.
    """
    lines = jd.splitlines()
    sections = {"general": [], "responsibilities": [], "required": [],
                "preferred": [], "education": [], "certifications": []}
    current = "general"

    for line in lines:
        stripped = line.strip()
        lower = stripped.lower()
        matched_section = None

        for sec, patterns in SECTION_PATTERNS.items():
            for pat in patterns:
                if re.search(pat, lower) and len(stripped) < 80:
                    matched_section = sec
                    break
            if matched_section:
                break

        if matched_section:
            current = matched_section
        else:
            sections[current].append(stripped)

    return {k: "\n".join(v) for k, v in sections.items()}


def _extract_job_title(jd: str, sections: dict) -> str:
    """
    Extract job title from the first non-empty lines or explicit patterns.
    """
    # Pattern 1: explicit "Job Title: ..." or "Position: ..." line
    for pat in [r'(?:job\s+title|position|role)\s*[:\-]\s*(.+)', r'(?:hiring\s+for|we.re\s+hiring)\s+(?:a\s+|an\s+)?(.+)']:
        m = re.search(pat, jd[:500], re.IGNORECASE)
        if m:
            title = m.group(1).strip().split('\n')[0].strip(' .,')
            if 3 < len(title) < 80:
                return title

    # Pattern 2: first short line that looks like a title (no verbs, < 60 chars)
    for line in jd.splitlines()[:6]:
        line = line.strip()
        if 5 < len(line) < 70 and not re.search(r'[.!?]', line) and not re.search(
                r'\b(?:we are|we\'re|our|about|join|apply|company)\b', line, re.IGNORECASE):
            # Must contain at least one title-like word
            if re.search(r'\b(?:engineer|developer|analyst|scientist|designer|manager|'
                         r'architect|consultant|lead|specialist|intern|associate)\b',
                         line, re.IGNORECASE):
                return line

    return ""


def _extract_experience_string(jd: str) -> dict:
    """
    Extract experience requirement as both a raw string and numeric years.
    """
    patterns = [
        r'(\d+(?:\.\d+)?)\s*[\-–]\s*(\d+(?:\.\d+)?)\s*\+?\s*years?\s+(?:of\s+)?(?:experience|exp)',
        r'(\d+(?:\.\d+)?)\s*\+\s*years?\s+(?:of\s+)?(?:experience|exp)',
        r'(\d+(?:\.\d+)?)\s*\+?\s*years?\s+(?:of\s+)?(?:experience|exp)',
        r'experience\s+(?:of\s+)?(\d+(?:\.\d+)?)\s*\+?\s*years?',
        r'minimum\s+(?:of\s+)?(\d+(?:\.\d+)?)\s*years?',
        r'at\s+least\s+(\d+(?:\.\d+)?)\s*years?',
    ]
    for pat in patterns:
        m = re.search(pat, jd.lower())
        if m:
            groups = [g for g in m.groups() if g is not None]
            min_years = float(groups[0])
            max_years = float(groups[1]) if len(groups) > 1 else None
            raw = m.group(0).strip()
            return {
                "raw": raw,
                "min_years": min_years,
                "max_years": max_years,
            }
    return {"raw": "Not specified", "min_years": 0, "max_years": None}


def _extract_education_string(jd: str, edu_section: str) -> dict:
    """
    Extract education requirement as structured dict.
    """
    text = (edu_section + "\n" + jd).lower()

    degree_map = [
        (r'\bph\.?d\b|\bdoctor(?:ate)?\b', "PhD"),
        (r'\bm\.?tech\b|\bm\.?e\.?\b|\bmaster(?:\'s)?\b|\bmsc\b|\bm\.sc\b', "Master's"),
        (r'\bb\.?tech\b|\bb\.?e\.?\b|\bbachelor(?:\'s)?\b|\bbsc\b|\bb\.sc\b|\bundergrad\b', "Bachelor's"),
        (r'\bdiploma\b', "Diploma"),
        (r'\bhigh\s+school\b|\b12th\b|\bintermediate\b', "High School"),
    ]

    degree = "Not specified"
    for pat, label in degree_map:
        if re.search(pat, text):
            degree = label
            break

    # Field of study
    field_patterns = [
        r'(?:in|of)\s+(computer\s+science|information\s+technology|software\s+engineering|'
        r'electronics|electrical|mechanical|data\s+science|mathematics|statistics|'
        r'computer\s+engineering|it|cse|ece)',
    ]
    field = ""
    for pat in field_patterns:
        m = re.search(pat, text, re.IGNORECASE)
        if m:
            field = m.group(1).strip().title()
            break

    return {
        "required_degree": degree,
        "field_of_study": field,
        "raw": (edu_section.strip() or degree) if degree != "Not specified" else "Not specified",
    }


def _extract_certifications(jd: str, cert_section: str) -> list:
    """
    Extract certification mentions from JD.
    """
    search_text = cert_section + "\n" + jd
    found = []
    seen = set()
    for pat in CERT_PATTERNS:
        for m in re.finditer(pat, search_text, re.IGNORECASE):
            cert = m.group(0).strip()
            key = cert.lower()
            if key not in seen and len(cert) > 3:
                seen.add(key)
                found.append(cert)
    return found[:10]


def _extract_responsibilities(resp_section: str, general_section: str) -> list:
    """
    Extract bullet-point responsibilities from the responsibilities section.
    Falls back to general section sentences that start with action verbs.
    """
    ACTION_VERBS = {
        "design", "develop", "build", "implement", "create", "maintain", "manage",
        "lead", "collaborate", "work", "write", "test", "deploy", "monitor",
        "optimize", "analyze", "review", "ensure", "support", "deliver",
        "architect", "integrate", "own", "drive", "define", "establish",
        "coordinate", "communicate", "mentor", "troubleshoot", "debug",
    }

    results = []
    seen = set()

    def _add(line: str):
        line = re.sub(r'^[\s\-•*►▸▶◆◉○●\d.]+', '', line).strip()
        if len(line) > 15 and line.lower() not in seen:
            seen.add(line.lower())
            results.append(line)

    # Primary: responsibilities section
    for line in resp_section.splitlines():
        line = line.strip()
        if len(line) > 15:
            _add(line)

    # Fallback: general section lines starting with action verbs
    if len(results) < 3:
        for line in general_section.splitlines():
            line = line.strip()
            first_word = line.split()[0].lower().rstrip('s') if line.split() else ""
            if first_word in ACTION_VERBS:
                _add(line)

    return results[:12]


def _extract_soft_skills(jd: str) -> list:
    """
    Extract soft skills mentioned anywhere in the JD.
    """
    jd_lower = jd.lower()
    found = []
    seen = set()
    for skill in SOFT_SKILL_KEYWORDS:
        if re.search(r'\b' + re.escape(skill) + r'\b', jd_lower):
            key = skill.lower()
            if key not in seen:
                seen.add(key)
                found.append(skill.title())
    # Also check SKILL_DB soft_skills
    for skill in SKILL_DB.get("soft_skills", []):
        if re.search(r'\b' + re.escape(skill.lower()) + r'\b', jd_lower):
            key = skill.lower()
            if key not in seen:
                seen.add(key)
                found.append(skill)
    return found


def _extract_technologies(jd: str, required_skills: list, preferred_skills: list) -> list:
    """
    Extract tools/technologies from SKILL_DB categories: tools, cloud, databases.
    Deduplicates against required/preferred skill lists.
    """
    skills_dict = extract_skills(jd)
    tech_categories = ["tools", "cloud", "databases", "web_frameworks", "ml_ai"]
    known = {s.lower() for s in required_skills + preferred_skills}
    techs = []
    seen = set()
    for cat in tech_categories:
        for skill in skills_dict.get(cat, []):
            if skill.lower() not in known and skill.lower() not in seen:
                seen.add(skill.lower())
                techs.append(skill)
    return techs


def parse_job_description(jd_text: str) -> dict:
    """
    Main entry point. Returns structured dict with all 9 fields.
    """
    if not jd_text or not jd_text.strip():
        return {
            "job_title": "",
            "required_skills": [],
            "preferred_skills": [],
            "experience": {"raw": "Not specified", "min_years": 0, "max_years": None},
            "education": {"required_degree": "Not specified", "field_of_study": "", "raw": "Not specified"},
            "certifications": [],
            "responsibilities": [],
            "soft_skills": [],
            "technologies": [],
        }

    sections = _split_jd_into_sections(jd_text)

    # ── Required skills: from required + general sections ──────────────────
    req_text = sections["required"] + "\n" + sections["general"]
    req_skills_dict = extract_skills(req_text)
    required_skills = list(dict.fromkeys(req_skills_dict.get("all", [])))

    # ── Preferred skills: from preferred section only ──────────────────────
    pref_skills_dict = extract_skills(sections["preferred"])
    preferred_skills = [s for s in pref_skills_dict.get("all", [])
                        if s not in required_skills]

    # ── Remove soft skills from technical skill lists ──────────────────────
    soft_lower = {s.lower() for s in SOFT_SKILL_KEYWORDS}
    required_skills = [s for s in required_skills
                       if s.lower() not in soft_lower]
    preferred_skills = [s for s in preferred_skills
                        if s.lower() not in soft_lower]

    return {
        "job_title":        _extract_job_title(jd_text, sections),
        "required_skills":  required_skills,
        "preferred_skills": preferred_skills,
        "experience":       _extract_experience_string(jd_text),
        "education":        _extract_education_string(jd_text, sections["education"]),
        "certifications":   _extract_certifications(jd_text, sections["certifications"]),
        "responsibilities": _extract_responsibilities(
                                sections["responsibilities"], sections["general"]),
        "soft_skills":      _extract_soft_skills(jd_text),
        "technologies":     _extract_technologies(
                                jd_text, required_skills, preferred_skills),
    }
