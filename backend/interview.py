"""interview.py — interview question bank, filtering, and optional AI-generated extras."""

import json
import re

import requests
from flask import Blueprint, jsonify, request

interview_bp = Blueprint("interview", __name__)

INTERVIEW_QUESTIONS = {
    "Technical": [
        {"q": "Explain the difference between a stack and a queue.", "difficulty": "Easy", "tip": "Mention LIFO vs FIFO and give one real use case for each."},
        {"q": "What is the time complexity of binary search, and why?", "difficulty": "Easy", "tip": "State O(log n) and explain the halving of the search space."},
        {"q": "How would you design a URL shortener?", "difficulty": "Hard", "tip": "Cover hashing/encoding scheme, storage, and read-heavy scaling."},
        {"q": "What's the difference between SQL and NoSQL databases?", "difficulty": "Medium", "tip": "Contrast schema rigidity, scaling model, and consistency guarantees."},
        {"q": "Explain how garbage collection works in your language of choice.", "difficulty": "Medium", "tip": "Reference mark-and-sweep or reference counting concretely."},
        {"q": "What is REST, and what makes an API RESTful?", "difficulty": "Easy", "tip": "Cover statelessness, resources, and standard HTTP verbs."},
        {"q": "What's the difference between processes and threads?", "difficulty": "Medium", "tip": "Processes have separate memory; threads share memory within a process."},
        {"q": "How does indexing improve database query performance?", "difficulty": "Medium", "tip": "Mention the tradeoff: faster reads, slightly slower writes, extra storage."},
    ],
    "HR": [
        {"q": "Tell me about yourself.", "difficulty": "Easy", "tip": "Keep it under 90 seconds: present role, relevant past, why this role next."},
        {"q": "Why do you want to work here?", "difficulty": "Easy", "tip": "Tie 1–2 things specific to the company to your own goals."},
        {"q": "Where do you see yourself in 5 years?", "difficulty": "Medium", "tip": "Show ambition that's plausible and aligned with the role's growth path."},
        {"q": "What's your expected salary?", "difficulty": "Medium", "tip": "Give a researched range, not a single number, and stay flexible."},
        {"q": "Why are you leaving your current job?", "difficulty": "Medium", "tip": "Stay forward-looking; avoid criticizing your current employer."},
        {"q": "What are your greatest strengths?", "difficulty": "Easy", "tip": "Pick 2 strengths directly relevant to this role and back each with a quick example."},
        {"q": "What is your biggest weakness?", "difficulty": "Medium", "tip": "Name a real, non-disqualifying weakness and show the concrete step you're taking to improve it."},
    ],
    "Behavioral": [
        {"q": "Describe a time you disagreed with a teammate. How did you handle it?", "difficulty": "Medium", "tip": "Use STAR: Situation, Task, Action, Result."},
        {"q": "Tell me about a project that failed. What did you learn?", "difficulty": "Medium", "tip": "Own the failure honestly, then pivot to the concrete lesson applied since."},
        {"q": "Describe a time you had to learn something quickly.", "difficulty": "Easy", "tip": "Focus on your learning process, not just the outcome."},
        {"q": "Tell me about a time you had to convince someone of your idea.", "difficulty": "Hard", "tip": "Emphasize data/evidence you used, not just persistence."},
        {"q": "Describe how you handle tight deadlines.", "difficulty": "Easy", "tip": "Give a concrete prioritization method (e.g., impact vs effort)."},
    ],
    "Coding": [
        {"q": "Write a function to check if a string is a palindrome.", "difficulty": "Easy", "tip": "Two-pointer approach runs in O(n) time, O(1) space."},
        {"q": "Find the first non-repeating character in a string.", "difficulty": "Medium", "tip": "A hashmap of counts, then a second pass, gets O(n)."},
        {"q": "Given an array, find two numbers that sum to a target.", "difficulty": "Medium", "tip": "A single-pass hashmap beats the O(n²) brute force."},
        {"q": "Reverse a linked list in place.", "difficulty": "Hard", "tip": "Track prev/curr/next pointers; watch the head/tail edge cases."},
    ],
    "Aptitude": [
        {"q": "A shopkeeper marks up goods 40% then gives a 20% discount. What's the net profit %?", "difficulty": "Medium", "tip": "Net = (1.4 × 0.8 − 1) × 100 = 12%."},
        {"q": "Two pipes fill a tank in 6 and 8 hours. How long together?", "difficulty": "Medium", "tip": "Combined rate = 1/6 + 1/8 → invert for time (~3.43 hrs)."},
        {"q": "If today is Wednesday, what day is it 100 days from now?", "difficulty": "Easy", "tip": "100 mod 7 = 2 → Wednesday + 2 = Friday."},
    ],
}


@interview_bp.route("/interview-question", methods=["GET"])
def get_interview_questions():
    category = request.args.get("category", "Technical")
    difficulty = request.args.get("difficulty", "All")
    if category not in INTERVIEW_QUESTIONS:
        return jsonify({"error": f"Unknown category '{category}'.", "categories": list(INTERVIEW_QUESTIONS.keys())}), 404
    questions = INTERVIEW_QUESTIONS[category]
    if difficulty != "All":
        questions = [q for q in questions if q["difficulty"] == difficulty]
    return jsonify({"category": category, "difficulty": difficulty, "questions": questions})


@interview_bp.route("/interview-question/generate", methods=["POST"])
def generate_interview_questions():
    """
    Body: {"category": "Technical", "gemini_key": "AIza..."}
    Calls Gemini server-side to generate 5 fresh questions. Requires outbound
    network access from wherever this Flask app is actually running.
    """
    data = request.get_json(silent=True) or {}
    category = data.get("category", "Technical")
    api_key = data.get("gemini_key")
    if not api_key:
        return jsonify({"error": "No Gemini API key provided — pass 'gemini_key' in the request body."}), 400

    prompt = (
        f'Generate 5 realistic job interview questions for the "{category}" category. '
        'Return ONLY a JSON array, no prose, no markdown fences. Each item exactly like: '
        '{"q": "question text", "difficulty": "Easy|Medium|Hard", "tip": "one-sentence coaching tip, under 25 words"}. '
        "Make them realistic and varied — avoid the most cliché textbook examples."
    )
    fallback_questions = INTERVIEW_QUESTIONS.get(category, INTERVIEW_QUESTIONS["Technical"])
    try:
        resp = requests.post(
            f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key={api_key}",
            json={"contents": [{"parts": [{"text": prompt}]}], "generationConfig": {"responseMimeType": "application/json"}},
            timeout=20,
        )
        resp.raise_for_status()
        text = resp.json()["candidates"][0]["content"]["parts"][0]["text"]
        cleaned = re.sub(r"```json|```", "", text).strip()
        questions = json.loads(cleaned)
    except requests.HTTPError as exc:
        status_code = exc.response.status_code if exc.response is not None else None
        warning = (
            "Gemini quota exceeded. Returning local fallback questions instead."
            if status_code == 429
            else f"Gemini request failed: {exc}"
        )
        return jsonify({"category": category, "questions": fallback_questions, "warning": warning, "source": "fallback"}), 200
    except requests.RequestException as exc:
        warning = f"Gemini request failed: {exc}"
        return jsonify({"category": category, "questions": fallback_questions, "warning": warning, "source": "fallback"}), 200
    except (KeyError, IndexError, json.JSONDecodeError) as exc:
        warning = f"Couldn't parse Gemini's response: {exc}"
        return jsonify({"category": category, "questions": fallback_questions, "warning": warning, "source": "fallback"}), 200

    return jsonify({"category": category, "questions": questions, "source": "gemini"})
