import os
import uuid
from flask import Blueprint, request, jsonify, current_app
from ..services.parser_service import parse_resume, parse_resume_from_text
from ..services.skill_service import extract_skills
from ..services.ats_service import calculate_ats_score
from ..services.recommendation_service import recommend_careers, recommend_courses, verify_github_profile

resume_bp = Blueprint("resume", __name__)

ALLOWED_EXTENSIONS = {".pdf", ".docx", ".doc"}

def _allowed(filename: str) -> bool:
    return os.path.splitext(filename)[1].lower() in ALLOWED_EXTENSIONS

@resume_bp.route("/upload", methods=["POST"])
def upload_resume():
    if "file" not in request.files:
        return jsonify({"error": "No file provided"}), 400

    file = request.files["file"]
    if not file.filename or not _allowed(file.filename):
        return jsonify({"error": "Only PDF and DOCX files are supported"}), 400

    ext = os.path.splitext(file.filename)[1].lower()
    filename = f"{uuid.uuid4().hex}{ext}"
    filepath = os.path.join(current_app.config["UPLOAD_FOLDER"], filename)
    file.save(filepath)

    try:
        parsed   = parse_resume(filepath)
        skills   = extract_skills(parsed["raw_text"])
        github_profile = (request.form.get("github_profile") or "").strip()
        ats      = calculate_ats_score(parsed, skills)
        careers  = recommend_careers(skills["all"], parsed["sections"])
        github_verification = verify_github_profile(skills["all"], github_profile)
        all_missing = careers[0]["missing_skills"] if careers else []
        courses  = recommend_courses(all_missing)

        return jsonify({
            "file_id":        filename,
            "raw_text":       parsed.get("raw_text", ""),
            "parsed":         parsed,
            "skills":         skills,
            "ats_score":      ats,
            "career_recommendations": careers,
            "course_recommendations": courses,
            **({"github_verification": github_verification} if github_verification else {}),
        })

    except Exception as e:
        return jsonify({"error": str(e)}), 500
    finally:
        if os.path.exists(filepath):
            os.remove(filepath)

@resume_bp.route("/reanalyze", methods=["POST"])
def reanalyze_resume():
    data = request.get_json() or {}
    raw_text = data.get("raw_text", "").strip()

    if not raw_text:
        return jsonify({"error": "raw_text is required"}), 400

    try:
        parsed   = parse_resume_from_text(raw_text)
        skills   = extract_skills(parsed["raw_text"])
        github_profile = (data.get("github_profile") or "").strip()
        ats      = calculate_ats_score(parsed, skills)
        careers  = recommend_careers(skills["all"], parsed["sections"])
        github_verification = verify_github_profile(skills["all"], github_profile)
        all_missing = careers[0]["missing_skills"] if careers else []
        courses  = recommend_courses(all_missing)

        return jsonify({
            "file_id":        "reanalyzed",
            "raw_text":       parsed.get("raw_text", ""),
            "parsed":         parsed,
            "skills":         skills,
            "ats_score":      ats,
            "career_recommendations": careers,
            "course_recommendations": courses,
            **({"github_verification": github_verification} if github_verification else {}),
        })
    except Exception as e:
        return jsonify({"error": str(e)}), 500



