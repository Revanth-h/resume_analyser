"""Build a PII-free, qualification-only context for candidate scoring.

The original resume is never changed; this is an in-memory scoring view only.
"""
import re


PHONE_RE = re.compile(r"\+?\d[\d\s().-]{7,}\d")
EMAIL_RE = re.compile(r"\b[\w.+-]+@[\w-]+(?:\.[\w-]+)+\b")
AGE_RE = re.compile(r"\b(?:age\s*[:.-]?\s*\d{1,3}|\d{1,3}\s*(?:years?\s*old|yo))\b", re.IGNORECASE)
GENDER_RE = re.compile(r"\b(?:gender\s*[:.-]?\s*)?(?:male|female|non[ -]?binary|man|woman|transgender|prefer not to say)\b", re.IGNORECASE)
PHOTO_RE = re.compile(r"\b(?:photo|photograph|profile picture|headshot)\b|\[\s*(?:image|img).*?\]", re.IGNORECASE)
CONTACT_OR_ADDRESS_RE = re.compile(
    r"\b(?:address|location|city|state|country|postal\s*code|zip\s*code|pincode|phone|email|linkedin|github|portfolio)\b",
    re.IGNORECASE,
)
STREET_ADDRESS_RE = re.compile(r"\b\d+[\w/-]*\s+.{0,40}\b(?:street|st\.?|road|rd\.?|avenue|ave\.?|lane|ln\.?|nagar)\b", re.IGNORECASE)
ROLE_WORDS = {
    "engineer", "developer", "analyst", "manager", "designer", "architect",
    "consultant", "scientist", "intern", "student", "administrator", "lead",
    "director", "specialist", "tester", "recruiter",
}


def build_scoring_context(resume_text: str) -> str:
    """Exclude identifiers and demographics while preserving qualifications."""
    if not resume_text:
        return ""

    retained = []
    for index, raw_line in enumerate(resume_text.splitlines()):
        line = raw_line.strip()
        if not line or _is_pii_only_line(line, index):
            continue
        line = PHONE_RE.sub("", line)
        line = EMAIL_RE.sub("", line)
        line = AGE_RE.sub("", line)
        line = GENDER_RE.sub("", line)
        line = re.sub(r"\s*[|,;:-]\s*(?:[|,;:-]\s*)+", " ", line).strip(" |,;:-")
        if line:
            retained.append(line)
    return "\n".join(retained)


def _is_pii_only_line(line: str, index: int) -> bool:
    lower = line.lower()
    if PHOTO_RE.search(line) or AGE_RE.fullmatch(line) or GENDER_RE.fullmatch(line):
        return True
    if lower.startswith(("name:", "candidate name:", "full name:", "address:", "location:", "city:", "gender:", "phone:", "email:")):
        return True
    if STREET_ADDRESS_RE.search(line):
        return True
    if (PHONE_RE.search(line) or EMAIL_RE.search(line)) and CONTACT_OR_ADDRESS_RE.search(line):
        return True
    return index < 3 and _looks_like_name(line)


def _looks_like_name(line: str) -> bool:
    words = re.findall(r"[A-Za-z]+", line)
    if not 2 <= len(words) <= 4 or any(word.lower() in ROLE_WORDS for word in words):
        return False
    return all(word[0].isupper() for word in words if word)
