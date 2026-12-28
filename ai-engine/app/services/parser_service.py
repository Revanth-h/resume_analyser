import re
import os

os.environ["KMP_DUPLICATE_LIB_OK"] = "TRUE"
os.environ["OMP_NUM_THREADS"] = "1"
os.environ["MKL_NUM_THREADS"] = "1"

try:
    import spacy
except Exception:
    spacy = None

try:
    from pdfminer.high_level import extract_text as pdf_extract
except Exception:
    pdf_extract = None

try:
    from docx import Document
except Exception:
    Document = None

GLiNER = None





nlp = None
transformer_ner_model = None
transformer_ner_load_attempted = False
# GLiNER is a transformer NER model that accepts domain labels at inference time.
# It avoids forcing resume concepts into generic PERSON/ORG/LOC labels.
TRANSFORMER_NER_MODEL = os.getenv("RESUME_NER_MODEL", "urchade/gliner_small-v2.1")
TRANSFORMER_NER_LABELS = [
    "skill",
    "work experience",
    "education",
    "certification",
    "job title",
    "organization",
]


def _load_spacy_nlp():
    global nlp
    if nlp is not None or spacy is None:
        return nlp
    try:
        nlp = spacy.load("en_core_web_sm")
    except OSError:
        try:
            from spacy.cli import download
            download("en_core_web_sm")
            nlp = spacy.load("en_core_web_sm")
        except Exception:
            nlp = None
    return nlp


def _load_transformer_ner_model():
    """Load the resume NER transformer once; parsing remains usable without it."""
    global transformer_ner_model, transformer_ner_load_attempted
    if transformer_ner_model is not None:
        return transformer_ner_model
    if transformer_ner_load_attempted or GLiNER is None:
        return None
    transformer_ner_load_attempted = True
    try:
        transformer_ner_model = GLiNER.from_pretrained(TRANSFORMER_NER_MODEL)
    except Exception:
        # Do not make model download/load failures affect the upload or reanalyze APIs.
        transformer_ner_model = None
    return transformer_ner_model

PHONE_RE = re.compile(r"(\+?\d[\d\s\-().]{7,}\d)")
EMAIL_RE = re.compile(r"[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+")
URL_RE   = re.compile(r"https?://[^\s]+|www\.[^\s]+|linkedin\.com/[^\s]+|github\.com/[^\s]+")

SECTION_HEADERS = {
    "education":      ["education", "academic", "qualification"],
    "experience":     ["experience", "employment", "work history", "professional experience"],
    "skills":         ["skills", "technical skills", "core competencies", "technologies"],
    "projects":       ["projects", "personal projects", "academic projects"],
    "certifications": ["certifications", "certificates", "courses", "training"],
    "achievements":   ["achievements", "awards", "honors", "accomplishments"],
    "internships":    ["internship", "internships", "industrial training"],
    "publications":   ["publications", "research", "papers"],
    "languages":      ["languages", "language proficiency"],
    "summary":        ["summary", "objective", "profile", "about"],
}

def extract_text(filepath: str) -> str:
    ext = os.path.splitext(filepath)[1].lower()
    if ext == ".pdf":
        if pdf_extract is None:
            return ""
        return pdf_extract(filepath) or ""
    elif ext in (".docx", ".doc"):
        if Document is None:
            return ""
        doc = Document(filepath)
        return "\n".join(p.text for p in doc.paragraphs)
    return ""

def parse_resume(filepath: str) -> dict:
    text = extract_text(filepath)
    return parse_resume_from_text(text)

def parse_resume_from_text(text: str) -> dict:
    lines = [l.strip() for l in text.splitlines() if l.strip()]
    sections = _extract_sections(lines)

    return {
        "raw_text": text,
        "name":     _extract_name(text, lines),
        "email":    _extract_email(text),
        "phone":    _extract_phone(text),
        "links":    _extract_links(text),
        "sections": sections,
        "entities": _extract_entities(text, lines, sections),
    }

TECH_AND_TITLE_WORDS = {
    # Tech skills & languages
    "java", "python", "javascript", "js", "typescript", "ts", "react", "angular",
    "vue", "node", "nodejs", "express", "spring", "springboot", "django", "flask",
    "sql", "mysql", "postgres", "postgresql", "mongodb", "oracle", "aws", "azure",
    "gcp", "docker", "kubernetes", "devops", "html", "css", "php", "c", "cpp",
    "csharp", "dotnet", "git", "linux", "rest", "api", "microservices", "ml", "ai",
    "android", "ios", "flutter", "swift", "kotlin", "data", "science", "analytics",

    # Titles & Roles
    "engineer", "developer", "architect", "consultant", "analyst", "intern",
    "associate", "trainee", "fresher", "software", "programmer", "fullstack",
    "full", "stack", "backend", "frontend", "web", "ui", "ux", "qa", "lead",
    "manager", "specialist", "admin", "administrator", "scientist", "designer",
    "tester", "student", "graduate", "undergraduate", "pursuing",

    # Degrees & Academics
    "btech", "b.tech", "mtech", "m.tech", "be", "b.e", "me", "m.e", "bsc", "b.sc",
    "msc", "m.sc", "bca", "mca", "phd", "diploma", "school", "college", "university",

    # Document headers & locations
    "resume", "curriculum", "vitae", "cv", "profile", "summary", "objective",
    "contact", "address", "phone", "email", "mobile", "linkedin", "github", "portfolio",
    "india", "tamil", "nadu", "tamilnadu", "karnataka", "kerala", "andhra",
    "pradesh", "telangana", "maharashtra", "delhi", "mumbai", "bangalore",
    "bengaluru", "chennai", "hyderabad", "coimbatore", "madurai", "salem", "trichy",
    "usa", "california", "new", "york", "page", "location", "city", "state", "country",
    "pincode", "zipcode", "experience", "education", "skills", "projects", "certifications"
}

def _normalize_spaced_letters(text: str) -> str:
    """Collapses spaced letters like 'R E V A N T H' into 'REVANTH'."""
    def replace_spaced(match):
        return match.group(0).replace(" ", "")
    return re.sub(r"\b([A-Za-z]\s+){2,}[A-Za-z]\b", replace_spaced, text)

def _clean_name_string(name_str: str) -> str:
    """Removes trailing titles, tech keywords, pipeline separators, and extracts candidate name."""
    if not name_str:
        return ""

    name_str = _normalize_spaced_letters(name_str.strip())
    # Strip prefixes like "Name:", "Candidate Name:", "Name -", "Name :"
    name_str = re.sub(r"^(?:candidate\s+name|full\s+name|name|profile|cv|resume)\s*[:\-]\s*", "", name_str, flags=re.IGNORECASE)

    # Split by common header separators: |, -, /, (, ), ,
    parts = re.split(r"[|/,\(\)]", name_str)

    for part in parts:
        words = re.findall(r"\b[A-Za-z]+\.?", part.strip())
        cleaned_words = [w for w in words if w.lower().rstrip(".") not in TECH_AND_TITLE_WORDS]

        # Valid candidate name has between 1 and 5 words (e.g. "Revanth N M")
        if 1 <= len(cleaned_words) <= 5:
            # Ensure at least one word is >= 2 chars (not just single initials)
            if any(len(w.rstrip(".")) >= 2 for w in cleaned_words):
                result = " ".join(cleaned_words)
                if 2 <= len(result) <= 40:
                    return result

    # Fallback: Extract words across whole string filtering excluded terms
    words = re.findall(r"\b[A-Za-z]+\.?", name_str)
    name_words = [w for w in words if w.lower().rstrip(".") not in TECH_AND_TITLE_WORDS]
    if 1 <= len(name_words) <= 5 and any(len(w.rstrip(".")) >= 2 for w in name_words):
        result = " ".join(name_words)
        if 2 <= len(result) <= 40:
            return result

    return ""

def _extract_name(text: str, lines: list) -> str:
    if not lines:
        return ""

    # Strategy 0: Explicit "Name: <Candidate Name>" in top 15 lines
    for line in lines[:15]:
        match = re.search(r"(?:candidate\s+name|full\s+name|name)\s*[:\-]\s*([A-Za-z\s.]+)", line, re.IGNORECASE)
        if match:
            candidate = _clean_name_string(match.group(1))
            if candidate:
                return candidate

    # Strategy 1: Examine top 8 lines of resume for a valid candidate name line
    for line in lines[:8]:
        clean_line = line.strip()
        lower_line = clean_line.lower()

        # Skip lines containing email, digits, URLs, or section headers
        if "@" in clean_line or re.search(r"\d", clean_line) or "http" in lower_line or "linkedin" in lower_line or "github" in lower_line:
            continue

        candidate = _clean_name_string(clean_line)
        if candidate and 2 <= len(candidate) <= 40:
            return candidate

    # Strategy 2: spaCy/transformer NER fallback on top text
    top_text = "\n".join(lines[:12])
    spacy_nlp = _load_spacy_nlp()
    if spacy_nlp is not None:
        doc = spacy_nlp(top_text)
        for ent in doc.ents:
            if ent.label_ == "PERSON":
                candidate = _clean_name_string(ent.text.strip())
                if candidate and 2 <= len(candidate) <= 40:
                    return candidate

    # Strategy 3: First non-empty line fallback
    for line in lines[:3]:
        candidate = _clean_name_string(line)
        if candidate:
            return candidate

    return "Candidate"

def _extract_email(text: str) -> str:
    match = EMAIL_RE.search(text)
    return match.group(0) if match else ""

def _extract_phone(text: str) -> str:
    match = PHONE_RE.search(text)
    return match.group(0).strip() if match else ""

def _extract_links(text: str) -> list:
    return URL_RE.findall(text)

def _extract_sections(lines: list) -> dict:
    sections = {k: [] for k in SECTION_HEADERS}
    current = None
    for line in lines:
        lower = line.lower()
        matched = False
        for section, keywords in SECTION_HEADERS.items():
            if any(kw in lower for kw in keywords) and len(line) < 60:
                current = section
                matched = True
                break
        if not matched and current:
            sections[current].append(line)
    return sections


def _extract_entities(text: str, lines: list, sections: dict) -> dict:
    entities = {
        "skills": [],
        "experience": [],
        "education": [],
        "certifications": [],
        "job_titles": [],
        "organizations": [],
    }

    transformer_entities = _extract_transformer_entities(text)
    entities["skills"] = _dedupe(
        _extract_skills_from_sections(sections.get("skills", [])) +
        [value for category, value in transformer_entities if category == "skills"]
    )
    entities["experience"] = _dedupe(
        sections.get("experience", []) +
        [value for category, value in transformer_entities if category == "experience"]
    )
    entities["education"] = _dedupe(
        sections.get("education", []) +
        [value for category, value in transformer_entities if category == "education"]
    )
    entities["certifications"] = _dedupe(
        _extract_certifications_from_sections(sections.get("certifications", [])) +
        [value for category, value in transformer_entities if category == "certifications"]
    )
    entities["job_titles"] = _dedupe(
        _extract_job_titles(lines, sections) +
        [value for category, value in transformer_entities if category == "job_titles"]
    )
    entities["organizations"] = _dedupe(
        _extract_organizations(text, lines, sections) +
        [value for category, value in transformer_entities if category == "organizations"]
    )
    return entities


def _dedupe(values: list) -> list:
    seen = set()
    result = []
    for value in values:
        cleaned = _clean_entity_text(value)
        if not cleaned:
            continue
        key = cleaned.lower()
        if key in seen:
            continue
        seen.add(key)
        result.append(cleaned)
    return result


def _clean_entity_text(value: str) -> str:
    if not value:
        return ""
    cleaned = re.sub(r"\s+", " ", str(value).strip())
    cleaned = cleaned.strip(" -•*•\t\n")
    cleaned = re.sub(r"^[\-•*\d\.]+\s*", "", cleaned)
    cleaned = re.sub(r"\s{2,}", " ", cleaned)
    return cleaned.strip(".,;:")


def _extract_skills_from_sections(section_lines: list) -> list:
    skills = []
    for line in section_lines:
        if not line:
            continue
        lower = line.lower()
        if lower in {"skills", "technical skills", "core competencies", "technologies"}:
            continue
        for part in re.split(r"[,;|/]+", line):
            token = _clean_entity_text(part)
            if not token:
                continue
            if token.lower() in {"skills", "technical", "technologies", "core", "competencies"}:
                continue
            if _looks_like_skill(token):
                skills.append(token)
    return skills


def _looks_like_skill(token: str) -> bool:
    normalized = token.lower().strip()
    if not normalized or len(normalized) < 2:
        return False
    if normalized in {"skills", "experience", "education", "certifications", "projects", "summary", "profile", "objective"}:
        return False
    if any(marker in normalized for marker in ["http://", "https://", "www.", "@", ".com", ".org"]):
        return False
    if normalized in TECH_AND_TITLE_WORDS:
        return True
    if any(word in TECH_AND_TITLE_WORDS for word in re.split(r"\s+", normalized) if len(word) > 1):
        return True
    return False


def _extract_certifications_from_sections(section_lines: list) -> list:
    certs = []
    for line in section_lines:
        cleaned = _clean_entity_text(line)
        if not cleaned:
            continue
        lower = cleaned.lower()
        if lower in {"certifications", "certificates", "courses", "training"}:
            continue
        if "certified" in lower or "certificate" in lower or "aws" in lower or "azure" in lower or "oracle" in lower:
            certs.append(cleaned)
    return certs


def _extract_job_titles(lines: list, sections: dict) -> list:
    job_titles = []
    for line in lines[:15] + sections.get("experience", []):
        cleaned = _clean_entity_text(line)
        if not cleaned:
            continue
        for match in re.finditer(r"\b(senior|junior|lead|principal|staff|associate|manager|director|architect|engineer|developer|analyst|consultant|specialist|intern|graduate|trainee|designer|tester|scientist|programmer|administrator|student)\b[^\n,;:]{0,40}", cleaned, re.IGNORECASE):
            candidate = _clean_entity_text(match.group(0))
            if candidate and len(candidate) < 80:
                job_titles.append(candidate)
    return job_titles


def _extract_transformer_entities(text: str) -> list:
    model = _load_transformer_ner_model()
    if model is None or not text.strip():
        return []

    recognized = []
    # GLiNER has a finite input window, so process bounded line-aware chunks.
    for chunk in _ner_text_chunks(text):
        try:
            raw_entities = model.predict_entities(
                chunk,
                TRANSFORMER_NER_LABELS,
                threshold=0.45,
            )
        except Exception:
            # A single malformed/oversized chunk must not discard regex output.
            continue

        for entity in raw_entities:
            category = _transformer_label_to_category(entity.get("label", ""))
            value = _clean_entity_text(entity.get("text", ""))
            if category and value:
                recognized.append((category, value))
    return recognized


def _ner_text_chunks(text: str, max_chars: int = 1800) -> list:
    """Produce bounded, line-aware chunks for transformer NER."""
    chunks, current = [], ""
    for line in text.splitlines() or [text]:
        line = line.strip()
        if not line:
            continue
        candidate = f"{current}\n{line}".strip()
        if current and len(candidate) > max_chars:
            chunks.append(current)
            current = line
        else:
            current = candidate
    if current:
        chunks.append(current)
    return chunks or [text[:max_chars]]


def _transformer_label_to_category(label: str) -> str:
    return {
        "skill": "skills",
        "work experience": "experience",
        "education": "education",
        "certification": "certifications",
        "job title": "job_titles",
        "organization": "organizations",
    }.get(str(label).strip().lower())


def _extract_organizations(text: str, lines: list, sections: dict) -> list:
    organizations = []

    for line in lines[:20] + sections.get("experience", []) + sections.get("education", []):
        cleaned = _clean_entity_text(line)
        if not cleaned:
            continue
        for match in re.finditer(r"\b(?:at|for|from|with)\s+([A-Z][A-Za-z0-9&.\- ]{2,})", cleaned):
            organizations.append(_clean_entity_text(match.group(1)))
        for match in re.finditer(r"\b([A-Z][A-Za-z0-9&.\- ]{2,}(?:Inc|LLC|Ltd|University|College|Technologies|Systems|Labs|Solutions|Institute|Institute of))\b", cleaned):
            organizations.append(_clean_entity_text(match.group(1)))

    return organizations
