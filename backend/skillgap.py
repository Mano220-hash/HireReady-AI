"""skillgap.py — compares resume skills against a job's required skills."""

import re

from flask import Blueprint, jsonify, request

from jobs import JOBS
from resume import SKILL_BANK

skillgap_bp = Blueprint("skillgap", __name__)


def extract_skills_from_text(text: str):
    lower = (text or "").lower()
    return [s for s in SKILL_BANK if s in lower]


@skillgap_bp.route("/skill-gap", methods=["POST"])
def skill_gap():
    """
    Body: either
      {"resume_skills": [...], "job_id": 3}                — compare against a board job, or
      {"resume_skills": [...], "job_description": "..."}   — compare against pasted JD text
    """
    data = request.get_json(silent=True) or {}
    resume_skills = [s.lower() for s in data.get("resume_skills", [])]

    if data.get("job_id") is not None:
        job = next((j for j in JOBS if j["id"] == data["job_id"]), None)
        if not job:
            return jsonify({"error": f"No job with id {data['job_id']}"}), 404
        jd_skills = job["skills"]
    else:
        jd_skills = extract_skills_from_text(data.get("job_description", ""))

    matched = [s for s in jd_skills if s in resume_skills]
    missing = [s for s in jd_skills if s not in resume_skills]
    pct = round((len(matched) / len(jd_skills)) * 100) if jd_skills else 0

    suggestions = [
        f"{s}: start with the official docs or a focused course, then build one small project using it."
        for s in missing
    ]

    return jsonify({
        "jdSkills": jd_skills,
        "matched": matched,
        "missing": missing,
        "matchPercent": pct,
        "suggestions": suggestions,
    })
