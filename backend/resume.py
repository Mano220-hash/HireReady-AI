"""
resume.py — resume text extraction and analysis.

- extract_text(file_storage): pulls plain text out of an uploaded .pdf, .docx, or .txt file.
- analyze_resume(text): the same heuristic scoring the original frontend did in
  JavaScript, ported to Python so it can run server-side (and later be swapped
  for a real LLM call without touching the API contract).
"""

import io
import re

from flask import Blueprint, jsonify, request

try:
    import fitz  # PyMuPDF — preferred if installed
    HAS_FITZ = True
except ImportError:
    HAS_FITZ = False

import pdfplumber
import docx  # python-docx

resume_bp = Blueprint("resume", __name__)

SKILL_BANK = [
    "python", "javascript", "typescript", "react", "node", "sql", "java", "c++", "aws", "docker",
    "kubernetes", "git", "html", "css", "flask", "django", "machine learning", "tensorflow",
    "pytorch", "mongodb", "postgresql", "rest api", "agile", "figma", "excel", "tableau",
]

ACTION_VERBS = [
    "led", "built", "developed", "designed", "implemented", "created", "managed", "improved",
    "increased", "reduced", "optimized", "launched", "architected", "automated", "collaborated",
    "delivered", "mentored", "streamlined", "spearheaded", "owned",
]


def extract_text(file_storage):
    """Extract plain text from an uploaded Werkzeug FileStorage (.pdf / .docx / .txt)."""
    filename = (file_storage.filename or "").lower()
    raw = file_storage.read()

    if filename.endswith(".txt"):
        return raw.decode("utf-8", errors="ignore")

    if filename.endswith(".pdf"):
        if HAS_FITZ:
            doc = fitz.open(stream=raw, filetype="pdf")
            return "\n".join(page.get_text() for page in doc)
        with pdfplumber.open(io.BytesIO(raw)) as pdf:
            return "\n".join(page.extract_text() or "" for page in pdf.pages)

    if filename.endswith(".docx"):
        document = docx.Document(io.BytesIO(raw))
        return "\n".join(p.text for p in document.paragraphs)

    raise ValueError(f"Unsupported file type: {filename or 'unknown'} — use .pdf, .docx, or .txt")


def analyze_resume(text: str) -> dict:
    clean = text.strip()
    words = clean.split()
    word_count = len(words)
    lower = clean.lower()

    sections = {
        "Contact": bool(re.search(r"@|\+\d{1,3}[\s-]?\d{5,}|phone|linkedin", clean, re.I)),
        "Education": bool(re.search(r"education|degree|university|college|b\.?tech|bachelor|master|diploma", clean, re.I)),
        "Experience": bool(re.search(r"experience|worked|internship|employed|responsibilities", clean, re.I)),
        "Skills": bool(re.search(r"skills|proficient|technologies|tech stack", clean, re.I)),
        "Projects": bool(re.search(r"project", clean, re.I)),
    }
    section_count = sum(sections.values())

    verb_hits = [v for v in ACTION_VERBS if v in lower]
    quant_hits = len(re.findall(r"\d+%|₹\d+|\$\d+|\d+x\b|\d+\+", clean, re.I))
    found_skills = [s for s in SKILL_BANK if s in lower]
    missing_skills = [s for s in SKILL_BANK if s not in found_skills][:8]

    bullet_lines = len([l for l in clean.split("\n") if re.match(r"^\s*[-•*]", l)])
    long_sentences = len([s for s in re.split(r"[.!?]", clean) if len(s.split()) > 40])
    repeated_words = len(re.findall(r"\b(\w+)\s+\1\b", clean, re.I))

    resume_score = 30
    resume_score += section_count * 8
    resume_score += min(len(verb_hits), 8) * 2
    resume_score += min(quant_hits, 6) * 2
    resume_score += min(len(found_skills), 10) * 1
    resume_score = max(5, min(100, round(resume_score)))

    ats_score = 25
    ats_score += 15 if sections["Contact"] else 0
    ats_score += 15 if sections["Skills"] else 0
    ats_score += 15 if sections["Experience"] else 0
    ats_score += 15 if 250 <= word_count <= 900 else 5
    ats_score += 15 if bullet_lines >= 3 else 5
    ats_score = max(5, min(100, round(ats_score)))

    grammar_issues = []
    if long_sentences > 0:
        grammar_issues.append(f"{long_sentences} sentence(s) longer than 40 words — split for readability.")
    if repeated_words > 0:
        grammar_issues.append(f"{repeated_words} instance(s) of an accidentally repeated word.")
    if bullet_lines == 0:
        grammar_issues.append("No bullet points detected — dense paragraphs are harder to scan.")
    if not grammar_issues:
        grammar_issues.append("No obvious grammar red flags detected in this pass.")

    strengths = []
    if len(verb_hits) >= 5:
        strengths.append("Strong use of action verbs across bullets.")
    if quant_hits >= 3:
        strengths.append("Good use of quantified, measurable impact.")
    if section_count >= 4:
        strengths.append("Resume covers all key sections recruiters expect.")
    if len(found_skills) >= 6:
        strengths.append("Solid breadth of listed technical skills.")
    if not strengths:
        strengths.append("Resume has a baseline structure to build on.")

    weaknesses = []
    if len(verb_hits) < 5:
        weaknesses.append("Too few strong action verbs — several bullets likely start passively.")
    if quant_hits < 3:
        weaknesses.append("Limited quantified impact — add numbers, %, or scale wherever possible.")
    if not sections["Projects"]:
        weaknesses.append("No clear Projects section — valuable even with formal experience.")
    if bullet_lines < 3:
        weaknesses.append("Few or no bullet points — consider restructuring into scannable bullets.")
    if not weaknesses:
        weaknesses.append("No major structural weaknesses detected.")

    suggestions = [
        "Start each bullet with a strong action verb (Led, Built, Reduced, Automated).",
        "Quantify results wherever possible — %, ₹, time saved, users impacted.",
        (f"Consider adding in-demand skills you actually have: {', '.join(missing_skills[:4])}."
         if missing_skills else "Skill coverage looks solid — keep it updated per role."),
        "Mirror exact keywords from target job descriptions to improve ATS match.",
        "Keep resume length to 1–2 pages (roughly 400–800 words) for readability.",
    ]

    breakdown = [
        {"subject": "Structure", "value": round((section_count / 5) * 100)},
        {"subject": "Impact", "value": min(100, quant_hits * 18)},
        {"subject": "Action Verbs", "value": min(100, len(verb_hits) * 13)},
        {"subject": "Keywords", "value": min(100, len(found_skills) * 10)},
        {"subject": "Readability", "value": max(10, 100 - long_sentences * 15 - repeated_words * 10)},
    ]

    return {
        "resumeScore": resume_score,
        "atsScore": ats_score,
        "wordCount": word_count,
        "sections": sections,
        "foundSkills": found_skills,
        "missingSkills": missing_skills,
        "grammarIssues": grammar_issues,
        "strengths": strengths,
        "weaknesses": weaknesses,
        "suggestions": suggestions,
        "breakdown": breakdown,
    }


@resume_bp.route("/upload-resume", methods=["POST"])
def upload_resume():
    """Accepts a multipart file upload, returns the extracted plain text."""
    if "file" not in request.files:
        return jsonify({"error": "No file provided — send it as multipart form field 'file'."}), 400
    file = request.files["file"]
    if not file.filename:
        return jsonify({"error": "Empty filename."}), 400
    try:
        text = extract_text(file)
    except Exception as exc:  # noqa: BLE001 — surfaced to the client on purpose
        return jsonify({"error": str(exc)}), 400
    return jsonify({"text": text, "filename": file.filename})


@resume_bp.route("/analyze-resume", methods=["POST"])
def analyze_resume_route():
    """
    Accepts either:
      - multipart form with a 'file' field (.pdf/.docx/.txt), or
      - JSON body: {"text": "..."}
    Returns the same analysis shape the frontend's ScoreRing/Radar chart expect.
    """
    text = None

    if "file" in request.files:
        try:
            text = extract_text(request.files["file"])
        except Exception as exc:  # noqa: BLE001
            return jsonify({"error": str(exc)}), 400
    else:
        data = request.get_json(silent=True) or {}
        text = data.get("text", "")

    if not text or not text.strip():
        return jsonify({"error": "No resume text found — upload a file or send {'text': '...'}."}), 400

    return jsonify(analyze_resume(text))
