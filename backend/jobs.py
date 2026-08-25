"""jobs.py — mock job board, resume-based recommendations, and a live jobs proxy."""

import requests
from flask import Blueprint, jsonify, request

jobs_bp = Blueprint("jobs", __name__)

JOBS = [
    {"id": 1, "title": "Frontend Engineer", "company": "Nimbus Labs", "location": "Bengaluru, IN", "remote": "Hybrid", "salary": "₹12L–₹18L", "experience": "2–4 yrs", "posted": "2 days ago", "skills": ["react", "javascript", "css", "html", "typescript"]},
    {"id": 2, "title": "Backend Developer", "company": "Fintrail", "location": "Remote", "remote": "Remote", "salary": "₹15L–₹22L", "experience": "3–5 yrs", "posted": "5 days ago", "skills": ["python", "flask", "sql", "docker", "aws"]},
    {"id": 3, "title": "Data Analyst", "company": "Chartwell Analytics", "location": "Coimbatore, IN", "remote": "On-site", "salary": "₹8L–₹12L", "experience": "0–2 yrs", "posted": "1 day ago", "skills": ["sql", "python", "excel", "tableau"]},
    {"id": 4, "title": "Full Stack Developer", "company": "Loopstack", "location": "Pune, IN", "remote": "Hybrid", "salary": "₹14L–₹20L", "experience": "2–5 yrs", "posted": "3 days ago", "skills": ["react", "node", "mongodb", "javascript", "rest api"]},
    {"id": 5, "title": "Machine Learning Engineer", "company": "Vertex AI Co", "location": "Remote", "remote": "Remote", "salary": "₹20L–₹30L", "experience": "3–6 yrs", "posted": "1 week ago", "skills": ["python", "tensorflow", "pytorch", "machine learning", "sql"]},
    {"id": 6, "title": "DevOps Engineer", "company": "CloudPeak", "location": "Hyderabad, IN", "remote": "On-site", "salary": "₹16L–₹24L", "experience": "3–5 yrs", "posted": "4 days ago", "skills": ["docker", "kubernetes", "aws", "git", "python"]},
    {"id": 7, "title": "Junior Software Engineer", "company": "Bright Path", "location": "Chennai, IN", "remote": "Hybrid", "salary": "₹6L–₹9L", "experience": "0–1 yrs", "posted": "6 hours ago", "skills": ["java", "sql", "git", "html", "css"]},
    {"id": 8, "title": "Product Designer", "company": "Studio Nine", "location": "Remote", "remote": "Remote", "salary": "₹10L–₹16L", "experience": "2–4 yrs", "posted": "2 days ago", "skills": ["figma", "css", "html"]},
    {"id": 9, "title": "Backend Engineer (Java)", "company": "Meridian Systems", "location": "Gurugram, IN", "remote": "On-site", "salary": "₹18L–₹26L", "experience": "4–7 yrs", "posted": "3 days ago", "skills": ["java", "sql", "aws", "git", "rest api"]},
    {"id": 10, "title": "Data Scientist", "company": "Northlake Insights", "location": "Remote", "remote": "Remote", "salary": "₹22L–₹32L", "experience": "4–6 yrs", "posted": "5 days ago", "skills": ["python", "sql", "machine learning", "tensorflow"]},
]


def _with_match(job, resume_skills):
    overlap = [s for s in job["skills"] if s in resume_skills]
    match = round((len(overlap) / len(job["skills"])) * 100) if resume_skills else 0
    return {**job, "match": match, "overlap": overlap}


@jobs_bp.route("/recommend-jobs", methods=["POST"])
def recommend_jobs():
    """Body: {"skills": ["python", "sql", ...]} — ranks the mock job board by overlap."""
    data = request.get_json(silent=True) or {}
    resume_skills = [s.lower() for s in data.get("skills", [])]
    ranked = sorted((_with_match(j, resume_skills) for j in JOBS), key=lambda j: -j["match"])
    ranked = [j for j in ranked if j["match"] > 0] if resume_skills else ranked
    return jsonify({"jobs": ranked})


@jobs_bp.route("/live-jobs", methods=["GET"])
def live_jobs():
    """
    Proxies Remotive's public, no-key jobs API (https://remotive.com/api/remote-jobs).
    Query params: ?search=python&limit=25
    Falls back to a clear error (not fake data) if the upstream call fails, so the
    frontend can tell the difference between "no results" and "network problem".
    """
    search = request.args.get("search", "")
    limit = request.args.get("limit", "25")
    try:
        resp = requests.get(
            "https://remotive.com/api/remote-jobs",
            params={"search": search, "limit": limit} if search else {"limit": limit},
            timeout=8,
        )
        resp.raise_for_status()
        data = resp.json()
    except requests.RequestException as exc:
        return jsonify({"error": f"Couldn't reach the live job feed: {exc}"}), 502

    mapped = [
        {
            "id": f"live-{j['id']}",
            "title": j.get("title"),
            "company": j.get("company_name"),
            "location": j.get("candidate_required_location") or "Anywhere",
            "remote": "Remote",
            "salary": j.get("salary") or "Not disclosed",
            "experience": j.get("job_type") or "—",
            "posted": j.get("publication_date"),
            "skills": [t.lower() for t in (j.get("tags") or [])][:6],
            "url": j.get("url"),
            "live": True,
        }
        for j in data.get("jobs", [])
    ]
    return jsonify({"jobs": mapped, "count": len(mapped)})
