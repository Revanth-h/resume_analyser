import sys

def log(msg):
    print(msg, flush=True)

log("R1. Importing parse_resume from parser_service...")
from app.services.parser_service import parse_resume, parse_resume_from_text
log("R1 SUCCESS")

log("R2. Importing extract_skills from skill_service...")
from app.services.skill_service import extract_skills
log("R2 SUCCESS")

log("R3. Importing calculate_ats_score from ats_service...")
from app.services.ats_service import calculate_ats_score
log("R3 SUCCESS")

log("R4. Importing recommend_careers from recommendation_service...")
from app.services.recommendation_service import recommend_careers, recommend_courses, verify_github_profile
log("R4 SUCCESS")

log("R5. All resume_routes dependencies imported successfully!")
