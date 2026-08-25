# HireReady AI

A modern AI career-prep platform: resume analysis with ATS scoring, job matching,
live job vacancies, skill-gap analysis, a career roadmap generator, mock
interviews (including a voice mode), MCQ practice, coding challenges, and an
AI chatbot — all in one app, no login required.

## Run it locally

Requires Node.js 18+.

```bash
npm install
npm run dev
```

Then open the URL Vite prints (usually http://localhost:5173).

To build a production bundle:

```bash
npm run build
npm run preview
```

## Enabling live Gemini AI (optional)

The Gemini key is **never entered in the website UI** — it's read from an
environment file so it stays out of the app entirely:

1. Copy `.env.example` to `.env`.
2. Grab a free key from Google AI Studio (https://aistudio.google.com/apikey)
   and paste it in:
   ```
   VITE_GEMINI_API_KEY=your_key_here
   ```
3. Restart `npm run dev`.

With the key set, the **chatbot**, **MCQ Practice**, and **Interview Prep**
pages call Gemini directly from the browser for live, non-repeating content.
The sidebar shows a small "Gemini AI connected" / "Gemini AI not configured"
status dot — that's the only place the key's presence is ever surfaced.
Without a key, everything still works fully off the built-in question banks
and rule-based chatbot; nothing is degraded or blocked.

`.env` is git-ignored by default so the real key never gets committed.

## What's real vs. simulated

- **Real, runs entirely in your browser:** resume analysis, .pdf/.docx
  parsing (via pdf.js and mammoth — legacy .doc and scanned/image PDFs
  are detected and you're prompted to paste text instead), skill-gap
  matching, in-browser code execution for coding challenges, and voice
  recognition/synthesis (browser-dependent — Chrome has the best support).
- **Real, hits live public APIs:** "Fetch live jobs" on the Jobs page calls
  Remotive's public jobs API (no key required) for real, current remote
  listings with working Apply links.
- **Optional real AI:** see above — Gemini, via your own .env key.

## Theme & motion

- A dark/light theme toggle sits in the top bar (sun/moon icon); all colors
  are CSS custom properties, so the switch animates smoothly instead of
  snapping.
- Floating gradient shapes drift slowly behind the UI, cards and grids
  animate in with a staggered fade-up on mount, and page switches get a
  short fade/slide transition.

## Project structure

```
hireready-ai/
├── index.html
├── package.json
├── vite.config.js
├── .env.example
└── src/
    ├── main.jsx      # React entry point
    └── App.jsx       # The entire app (components, mock data, styles)
```

## Extending it into a full backend

The original brief called for a Flask backend (PyMuPDF/pdfplumber resume
parsing, Adzuna/JSearch/Remotive job APIs, OpenAI/Gemini for generation,
SQLite/MongoDB for persistence). This frontend is built to slot in front of
that later — callGemini() in App.jsx is the one place an LLM call happens,
and the job-fetching logic in the Jobs page is the one place to swap in
additional job APIs or a /api/jobs route once a backend exists.
