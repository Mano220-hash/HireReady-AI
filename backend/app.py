"""
app.py — HireReady AI backend entrypoint.

Wires the feature blueprints together under /api and starts a dev server.
This is the optional real backend the frontend can be pointed at later —
today the frontend runs entirely client-side (see ../src/App.jsx) and
doesn't call any of these routes yet.

Run:
    pip install -r requirements.txt
    cp .env.example .env   # then fill in GEMINI_API_KEY if you want live AI
    python app.py
"""

import os

from flask import Flask, jsonify
from flask_cors import CORS
from dotenv import load_dotenv

from resume import resume_bp
from jobs import jobs_bp
from skillgap import skillgap_bp
from roadmap import roadmap_bp
from interview import interview_bp
from mcq import mcq_bp

load_dotenv()

app = Flask(__name__)
CORS(app)  # tighten this to your frontend's origin before deploying

app.register_blueprint(resume_bp, url_prefix="/api")
app.register_blueprint(jobs_bp, url_prefix="/api")
app.register_blueprint(skillgap_bp, url_prefix="/api")
app.register_blueprint(roadmap_bp, url_prefix="/api")
app.register_blueprint(interview_bp, url_prefix="/api")
app.register_blueprint(mcq_bp, url_prefix="/api")


@app.get("/api/health")
def health():
    return jsonify({"status": "ok", "gemini_configured": bool(os.environ.get("GEMINI_API_KEY"))})


if __name__ == "__main__":
    app.run(debug=True, port=5000)
