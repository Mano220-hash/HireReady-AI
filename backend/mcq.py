"""mcq.py — multiple-choice question bank, filtering, and optional AI-generated extras."""

import json
import re

import requests
from flask import Blueprint, jsonify, request

mcq_bp = Blueprint("mcq", __name__)

MCQ_BANK = {
    "JavaScript": [
        {"q": "What does `typeof null` return in JavaScript?", "options": ["'null'", "'object'", "'undefined'", "'number'"], "correct": 1, "explanation": "A long-standing JS quirk — `typeof null` returns 'object' for backward compatibility."},
        {"q": "Which method creates a new array with results of calling a function on every element?", "options": ["forEach", "map", "filter", "reduce"], "correct": 1, "explanation": "`map` transforms each element and returns a new array of the same length."},
        {"q": "What is a closure?", "options": ["A loop that never ends", "A function bundled with its lexical scope", "A CSS property", "A type of promise"], "correct": 1, "explanation": "A closure lets an inner function access variables from its enclosing scope after that scope returns."},
        {"q": "What does `===` check that `==` does not?", "options": ["Nothing, they're identical", "Type, in addition to value", "Only reference equality for objects", "Only used for strings"], "correct": 1, "explanation": "`===` is strict equality — it skips type coercion."},
        {"q": "Which keyword declares a block-scoped variable?", "options": ["var", "let", "def", "static"], "correct": 1, "explanation": "`let`/`const` are block-scoped, unlike `var`."},
    ],
    "Python": [
        {"q": "Which data structure does NOT allow duplicate elements?", "options": ["list", "tuple", "set", "dict values"], "correct": 2, "explanation": "A `set` automatically enforces uniqueness."},
        {"q": "What does `len()` return for a dictionary?", "options": ["Number of keys", "Number of values", "Sum of values", "Always 0"], "correct": 0, "explanation": "`len()` on a dict returns its number of key-value pairs."},
        {"q": "What is the output of `3 // 2` in Python?", "options": ["1.5", "1", "2", "Error"], "correct": 1, "explanation": "`//` is floor division, discarding the remainder."},
        {"q": "Which keyword is used to define a function?", "options": ["func", "def", "function", "lambda only"], "correct": 1, "explanation": "Python functions are defined with `def`."},
        {"q": "What does `*args` let a function accept?", "options": ["A fixed number of keyword arguments", "A variable number of positional arguments", "Only strings", "Nothing, it's invalid syntax"], "correct": 1, "explanation": "`*args` collects extra positional arguments into a tuple."},
    ],
    "SQL": [
        {"q": "Which clause filters rows before grouping?", "options": ["HAVING", "WHERE", "GROUP BY", "ORDER BY"], "correct": 1, "explanation": "`WHERE` filters before aggregation; `HAVING` filters after `GROUP BY`."},
        {"q": "Which JOIN returns only matching rows from both tables?", "options": ["LEFT JOIN", "RIGHT JOIN", "INNER JOIN", "FULL JOIN"], "correct": 2, "explanation": "`INNER JOIN` returns only rows with matches in both tables."},
        {"q": "What does `DISTINCT` do?", "options": ["Sorts results", "Removes duplicate rows", "Deletes a table", "Renames a column"], "correct": 1, "explanation": "`DISTINCT` filters out duplicate rows."},
        {"q": "Which statement adds a new row to a table?", "options": ["UPDATE", "INSERT", "ALTER", "CREATE"], "correct": 1, "explanation": "`INSERT INTO` adds new rows."},
        {"q": "What does a PRIMARY KEY guarantee?", "options": ["Fast queries only", "Uniqueness and non-null values", "Automatic backups", "Encrypted storage"], "correct": 1, "explanation": "A primary key uniquely identifies each row and disallows NULLs."},
    ],
    "Aptitude": [
        {"q": "If a train travels 60 km in 45 minutes, what is its speed in km/h?", "options": ["60 km/h", "80 km/h", "75 km/h", "90 km/h"], "correct": 1, "explanation": "60 km in 0.75 hr → 60/0.75 = 80 km/h."},
        {"q": "What is 15% of 240?", "options": ["36", "24", "42", "30"], "correct": 0, "explanation": "0.15 × 240 = 36."},
        {"q": "A is twice as old as B. If B is 14, how old is A?", "options": ["7", "28", "24", "16"], "correct": 1, "explanation": "A = 2 × 14 = 28."},
        {"q": "Next number in series 2, 6, 12, 20, 30, ?", "options": ["40", "42", "36", "44"], "correct": 1, "explanation": "Differences increase by 2 each time → 30+12 = 42."},
        {"q": "If 5 machines make 5 items in 5 minutes, how long for 100 machines to make 100 items?", "options": ["100 minutes", "5 minutes", "20 minutes", "1 minute"], "correct": 1, "explanation": "Each machine still takes 5 minutes for 1 item, regardless of count."},
    ],
}


@mcq_bp.route("/mcq", methods=["GET"])
def get_mcqs():
    category = request.args.get("category", "JavaScript")
    if category not in MCQ_BANK:
        return jsonify({"error": f"Unknown category '{category}'.", "categories": list(MCQ_BANK.keys())}), 404
    return jsonify({"category": category, "questions": MCQ_BANK[category]})


@mcq_bp.route("/mcq/generate", methods=["POST"])
def generate_mcqs():
    """Body: {"category": "Python", "gemini_key": "AIza..."} — 5 fresh AI-generated MCQs."""
    data = request.get_json(silent=True) or {}
    category = data.get("category", "JavaScript")
    api_key = data.get("gemini_key")
    if not api_key:
        return jsonify({"error": "No Gemini API key provided — pass 'gemini_key' in the request body."}), 400

    prompt = (
        f'Generate 5 multiple-choice interview-prep questions for the category "{category}". '
        'Return ONLY a JSON array, no prose, no markdown fences. Each item exactly like: '
        '{"q": "question text", "options": ["a","b","c","d"], "correct": 0, "explanation": "why, under 30 words"}. '
        '"correct" is the zero-based index into "options". Avoid repeating common textbook examples.'
    )
    fallback_questions = MCQ_BANK.get(category, MCQ_BANK["JavaScript"])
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
            "Gemini quota exceeded. Returning local fallback MCQs instead."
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
