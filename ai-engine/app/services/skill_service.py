import re
from .skill_database import SKILL_DB

def extract_skills(text: str) -> dict:
    text_lower = text.lower()
    found = {category: [] for category in SKILL_DB}

    for category, skills in SKILL_DB.items():
        for skill in skills:
            pattern = r"\b" + re.escape(skill.lower()) + r"\b"
            if re.search(pattern, text_lower):
                found[category].append(skill)

    found["all"] = list({s for skills in found.values() for s in skills})
    return found

def get_missing_skills(user_skills: list, target_role: str) -> dict:
    from .skill_database import ROLE_SKILLS
    required = ROLE_SKILLS.get(target_role, [])
    user_lower = [s.lower() for s in user_skills]
    missing = [s for s in required if s.lower() not in user_lower]
    return {
        "required": required,
        "missing": missing,
        "match_percentage": round((len(required) - len(missing)) / max(len(required), 1) * 100, 1),
    }
