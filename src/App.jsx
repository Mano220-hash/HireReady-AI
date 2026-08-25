import React, { useState, useEffect, useRef, useContext, createContext, useMemo } from "react";
import {
  FileText, Briefcase, Target, Map as MapIcon, MessageCircle, ListChecks, Code2, Mic,
  LayoutDashboard, Search, ChevronRight, ChevronLeft, Upload, CheckCircle2, XCircle,
  TrendingUp, Award, Sparkles, Send, Play, RotateCcw, Star, MapPin, Wallet, Clock,
  Menu, X, ArrowRight, Zap, BookOpen, GraduationCap, Brain, BarChart3, Bookmark,
  BookmarkCheck, MicOff, Volume2, ChevronDown, AlertCircle, Trophy, Filter as FilterIcon,
  KeyRound, Loader2, RefreshCw, Wand2, Sun, Moon
} from "lucide-react";
import {
  RadarChart, Radar, PolarGrid, PolarAngleAxis, ResponsiveContainer, BarChart, Bar,
  XAxis, YAxis, Tooltip, CartesianGrid, PieChart, Pie, Cell, LineChart, Line
} from "recharts";
import * as mammoth from "mammoth";
import { describeGeminiFailure } from "./gemini";

/* ---------------- PDF text extraction (loads pdf.js from CDN on demand) ---------------- */
let pdfjsLoadPromise = null;
function loadPdfJs() {
  if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
  if (pdfjsLoadPromise) return pdfjsLoadPromise;
  pdfjsLoadPromise = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js";
    script.onload = () => {
      const lib = window.pdfjsLib;
      lib.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
      resolve(lib);
    };
    script.onerror = () => reject(new Error("Could not load the PDF reader from the CDN."));
    document.head.appendChild(script);
  });
  return pdfjsLoadPromise;
}
async function extractPdfText(arrayBuffer) {
  const pdfjsLib = await loadPdfJs();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  let text = "";
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    text += content.items.map((it) => it.str).join(" ") + "\n";
  }
  return text;
}

/* ---------------- Gemini key: read from .env, never prompted in the UI ----------------
   Create a .env file (see .env.example) with:
     VITE_GEMINI_API_KEY=your_key_here
   and restart `npm run dev`. If it's not set, AI-generation features quietly fall
   back to the built-in question banks / rule-based chatbot — nothing is shown to
   the visitor asking them to paste a key. */
const ENV_GEMINI_KEY = (() => {
  try {
    return (import.meta && import.meta.env && import.meta.env.VITE_GEMINI_API_KEY) || "";
  } catch {
    return "";
  }
})();

/* ============================================================
   DESIGN TOKENS — see <style> block below
   Palette: near-black ink (#0a0b14) + violet→teal AI gradient
   Type: Space Grotesk (display) / Inter (body) / JetBrains Mono (data/code)
   Signature element: the "scan line" resume visualization on Home
   ============================================================ */

/* ---------------- Mock data (stands in for backend + AI) ---------------- */

const SKILL_BANK = [
  "python","javascript","typescript","react","node","sql","java","c++","aws","docker",
  "kubernetes","git","html","css","flask","django","machine learning","tensorflow",
  "pytorch","mongodb","postgresql","rest api","agile","figma","excel","tableau"
];

const ACTION_VERBS = [
  "led","built","developed","designed","implemented","created","managed","improved",
  "increased","reduced","optimized","launched","architected","automated","collaborated",
  "delivered","mentored","streamlined","spearheaded","owned"
];

const JOBS = [
  { id: 1, title: "Frontend Engineer", company: "Nimbus Labs", location: "Bengaluru, IN", remote: "Hybrid", salary: "₹12L–₹18L", experience: "2–4 yrs", posted: "2 days ago", skills: ["react","javascript","css","html","typescript"] },
  { id: 2, title: "Backend Developer", company: "Fintrail", location: "Remote", remote: "Remote", salary: "₹15L–₹22L", experience: "3–5 yrs", posted: "5 days ago", skills: ["python","flask","sql","docker","aws"] },
  { id: 3, title: "Data Analyst", company: "Chartwell Analytics", location: "Coimbatore, IN", remote: "On-site", salary: "₹8L–₹12L", experience: "0–2 yrs", posted: "1 day ago", skills: ["sql","python","excel","tableau"] },
  { id: 4, title: "Full Stack Developer", company: "Loopstack", location: "Pune, IN", remote: "Hybrid", salary: "₹14L–₹20L", experience: "2–5 yrs", posted: "3 days ago", skills: ["react","node","mongodb","javascript","rest api"] },
  { id: 5, title: "Machine Learning Engineer", company: "Vertex AI Co", location: "Remote", remote: "Remote", salary: "₹20L–₹30L", experience: "3–6 yrs", posted: "1 week ago", skills: ["python","tensorflow","pytorch","machine learning","sql"] },
  { id: 6, title: "DevOps Engineer", company: "CloudPeak", location: "Hyderabad, IN", remote: "On-site", salary: "₹16L–₹24L", experience: "3–5 yrs", posted: "4 days ago", skills: ["docker","kubernetes","aws","git","python"] },
  { id: 7, title: "Junior Software Engineer", company: "Bright Path", location: "Chennai, IN", remote: "Hybrid", salary: "₹6L–₹9L", experience: "0–1 yrs", posted: "6 hours ago", skills: ["java","sql","git","html","css"] },
  { id: 8, title: "Product Designer", company: "Studio Nine", location: "Remote", remote: "Remote", salary: "₹10L–₹16L", experience: "2–4 yrs", posted: "2 days ago", skills: ["figma","css","html"] },
  { id: 9, title: "Backend Engineer (Java)", company: "Meridian Systems", location: "Gurugram, IN", remote: "On-site", salary: "₹18L–₹26L", experience: "4–7 yrs", posted: "3 days ago", skills: ["java","sql","aws","git","rest api"] },
  { id: 10, title: "Data Scientist", company: "Northlake Insights", location: "Remote", remote: "Remote", salary: "₹22L–₹32L", experience: "4–6 yrs", posted: "5 days ago", skills: ["python","sql","machine learning","tensorflow"] },
];

const MCQ_BANK = {
  JavaScript: [
    { q: "What does `typeof null` return in JavaScript?", options: ["'null'", "'object'", "'undefined'", "'number'"], correct: 1, explanation: "This is a long-standing JS quirk — `typeof null` returns 'object' due to a bug preserved for backward compatibility." },
    { q: "Which method creates a new array with results of calling a function on every element?", options: ["forEach", "map", "filter", "reduce"], correct: 1, explanation: "`map` transforms each element and returns a new array of the same length." },
    { q: "What is a closure?", options: ["A loop that never ends", "A function bundled with its lexical scope", "A CSS property", "A type of promise"], correct: 1, explanation: "A closure lets an inner function access variables from its enclosing scope even after that scope has returned." },
    { q: "What does `===` check that `==` does not?", options: ["Nothing, they're identical", "Type, in addition to value", "Only reference equality for objects", "Only used for strings"], correct: 1, explanation: "`===` is strict equality — it compares both type and value, skipping type coercion." },
    { q: "Which keyword declares a block-scoped variable?", options: ["var", "let", "def", "static"], correct: 1, explanation: "`let` (and `const`) are block-scoped, unlike `var` which is function-scoped." },
    { q: "What does `Array.prototype.reduce` do?", options: ["Sorts an array", "Folds an array down to a single accumulated value", "Removes duplicates", "Reverses an array"], correct: 1, explanation: "`reduce` runs a reducer over each element, accumulating a single result." },
    { q: "What is the output of `[1,2,3] + [4,5,6]` in JavaScript?", options: ["[1,2,3,4,5,6]", "'1,2,34,5,6'", "NaN", "Error"], correct: 1, explanation: "Arrays are coerced to strings and concatenated, giving '1,2,3' + '4,5,6'." },
    { q: "Which of these is NOT a JavaScript primitive type?", options: ["string", "boolean", "array", "symbol"], correct: 2, explanation: "Arrays are objects, not primitives — string, boolean, number, symbol, bigint, null, undefined are primitives." },
    { q: "What does `Promise.all()` do?", options: ["Runs promises one after another", "Resolves when all given promises resolve (or rejects on first rejection)", "Cancels all promises", "Only works with 2 promises"], correct: 1, explanation: "`Promise.all` waits for every promise to resolve, returning an array of results, or rejects as soon as one fails." },
    { q: "What does the spread operator `...` do when copying an array?", options: ["Deep clones nested objects too", "Creates a shallow copy", "Mutates the original", "Only works on strings"], correct: 1, explanation: "Spread creates a shallow copy — top-level values are copied, but nested objects are still shared by reference." },
  ],
  Python: [
    { q: "Which data structure does NOT allow duplicate elements?", options: ["list", "tuple", "set", "dict values"], correct: 2, explanation: "A `set` automatically enforces uniqueness among its elements." },
    { q: "What does `len()` return for a dictionary?", options: ["Number of keys", "Number of values", "Sum of values", "Always 0"], correct: 0, explanation: "`len()` on a dict returns the number of key-value pairs (i.e., number of keys)." },
    { q: "What is the output of `3 // 2` in Python?", options: ["1.5", "1", "2", "Error"], correct: 1, explanation: "`//` is floor division — it discards the remainder, giving `1`." },
    { q: "Which keyword is used to define a function?", options: ["func", "def", "function", "lambda only"], correct: 1, explanation: "Python functions are defined with the `def` keyword." },
    { q: "What does a list comprehension `[x*2 for x in range(3)]` produce?", options: ["[0,2,4]", "[0,1,2]", "[2,4,6]", "Error"], correct: 0, explanation: "range(3) yields 0,1,2 — each doubled gives [0, 2, 4]." },
    { q: "What does `*args` let a function accept?", options: ["A fixed number of keyword arguments", "A variable number of positional arguments", "Only strings", "Nothing, it's invalid syntax"], correct: 1, explanation: "`*args` collects any number of extra positional arguments into a tuple." },
    { q: "Which of these is mutable in Python?", options: ["tuple", "string", "list", "int"], correct: 2, explanation: "Lists can be changed in place; tuples, strings, and ints are immutable." },
    { q: "What does `with open('f.txt') as f:` guarantee?", options: ["Nothing extra", "The file is automatically closed after the block", "The file is opened in write mode", "It reads the whole file into memory eagerly"], correct: 1, explanation: "The context manager (`with`) ensures the file is closed automatically, even if an exception occurs." },
    { q: "What is the result of `bool([])` in Python?", options: ["True", "False", "Error", "None"], correct: 1, explanation: "Empty containers are falsy in Python, so `bool([])` evaluates to `False`." },
    { q: "Which module is commonly used for DataFrame-based data analysis in Python?", options: ["numpy only", "pandas", "matplotlib", "requests"], correct: 1, explanation: "pandas provides the DataFrame structure used for tabular data analysis; numpy underlies it but isn't DataFrame-based itself." },
  ],
  SQL: [
    { q: "Which clause filters rows before grouping?", options: ["HAVING", "WHERE", "GROUP BY", "ORDER BY"], correct: 1, explanation: "`WHERE` filters rows before aggregation; `HAVING` filters after `GROUP BY`." },
    { q: "Which JOIN returns only matching rows from both tables?", options: ["LEFT JOIN", "RIGHT JOIN", "INNER JOIN", "FULL JOIN"], correct: 2, explanation: "`INNER JOIN` returns only rows with matches in both tables." },
    { q: "What does `DISTINCT` do?", options: ["Sorts results", "Removes duplicate rows", "Deletes a table", "Renames a column"], correct: 1, explanation: "`DISTINCT` filters out duplicate rows from the result set." },
    { q: "Which statement adds a new row to a table?", options: ["UPDATE", "INSERT", "ALTER", "CREATE"], correct: 1, explanation: "`INSERT INTO` adds new rows to an existing table." },
    { q: "What does a PRIMARY KEY guarantee?", options: ["Fast queries only", "Uniqueness and non-null values", "Automatic backups", "Encrypted storage"], correct: 1, explanation: "A primary key uniquely identifies each row and cannot contain NULLs." },
    { q: "What does an index primarily improve?", options: ["Write speed only", "Read/lookup speed on the indexed column(s)", "Storage compression", "Data validation"], correct: 1, explanation: "Indexes speed up lookups and filtering at the cost of some extra write overhead and storage." },
    { q: "What does `GROUP BY` do?", options: ["Sorts rows", "Aggregates rows sharing the same value(s) into summary rows", "Removes NULLs", "Joins two tables"], correct: 1, explanation: "`GROUP BY` clusters rows with matching values so aggregate functions (COUNT, SUM, AVG) can summarize each group." },
    { q: "Which clause limits the number of rows returned?", options: ["LIMIT", "TOP ONLY", "MAX ROWS", "CAP"], correct: 0, explanation: "`LIMIT` (or `TOP` in some dialects) restricts the number of returned rows." },
    { q: "What is a foreign key used for?", options: ["Encrypting a column", "Linking a row to a primary key in another table", "Speeding up all queries", "Renaming a table"], correct: 1, explanation: "A foreign key enforces a relationship by referencing a primary key in another table." },
  ],
  Aptitude: [
    { q: "If a train travels 60 km in 45 minutes, what is its speed in km/h?", options: ["60 km/h", "80 km/h", "75 km/h", "90 km/h"], correct: 1, explanation: "60 km in 0.75 hr → 60/0.75 = 80 km/h." },
    { q: "What is 15% of 240?", options: ["36", "24", "42", "30"], correct: 0, explanation: "0.15 × 240 = 36." },
    { q: "A is twice as old as B. If B is 14, how old is A?", options: ["7", "28", "24", "16"], correct: 1, explanation: "A = 2 × 14 = 28." },
    { q: "Next number in series 2, 6, 12, 20, 30, ?", options: ["40", "42", "36", "44"], correct: 1, explanation: "Differences increase by 2 each time (4,6,8,10,12) → 30+12 = 42." },
    { q: "If 5 machines make 5 items in 5 minutes, how long for 100 machines to make 100 items?", options: ["100 minutes", "5 minutes", "20 minutes", "1 minute"], correct: 1, explanation: "Each machine makes 1 item in 5 minutes regardless of count — still 5 minutes." },
    { q: "A sum of money doubles itself in 8 years at simple interest. What is the rate of interest?", options: ["10%", "12.5%", "8%", "15%"], correct: 1, explanation: "Doubling means interest = principal over 8 years, so rate = 100/8 = 12.5%." },
    { q: "The average of 5 numbers is 20. If one number is removed, the average becomes 18. What was the removed number?", options: ["24", "28", "20", "18"], correct: 1, explanation: "Sum of 5 = 100, sum of remaining 4 = 72, removed = 100 − 72 = 28." },
    { q: "In a class, 60% are boys. If there are 24 girls, how many students total?", options: ["48", "60", "40", "56"], correct: 1, explanation: "Girls are 40% of total → 24 / 0.4 = 60 students." },
    { q: "A can do a job in 10 days, B in 15 days. Working together, how many days?", options: ["6 days", "5 days", "12 days", "25 days"], correct: 0, explanation: "Combined rate = 1/10 + 1/15 = 1/6 → 6 days." },
  ],
};

const INTERVIEW_QUESTIONS = {
  Technical: [
    { q: "Explain the difference between a stack and a queue.", difficulty: "Easy", tip: "Mention LIFO vs FIFO and give one real use case for each." },
    { q: "What is the time complexity of binary search, and why?", difficulty: "Easy", tip: "State O(log n) and explain the halving of the search space." },
    { q: "How would you design a URL shortener?", difficulty: "Hard", tip: "Cover hashing/encoding scheme, storage, and read-heavy scaling." },
    { q: "What's the difference between SQL and NoSQL databases?", difficulty: "Medium", tip: "Contrast schema rigidity, scaling model, and consistency guarantees." },
    { q: "Explain how garbage collection works in your language of choice.", difficulty: "Medium", tip: "Reference mark-and-sweep or reference counting concretely." },
    { q: "What is REST, and what makes an API RESTful?", difficulty: "Easy", tip: "Cover statelessness, resources, and standard HTTP verbs." },
    { q: "What's the difference between processes and threads?", difficulty: "Medium", tip: "Processes have separate memory; threads share memory within a process." },
    { q: "How does indexing improve database query performance?", difficulty: "Medium", tip: "Mention the tradeoff: faster reads, slightly slower writes, extra storage." },
    { q: "What's the difference between authentication and authorization?", difficulty: "Easy", tip: "Authentication confirms identity; authorization determines permissions." },
  ],
  HR: [
    { q: "Tell me about yourself.", difficulty: "Easy", tip: "Keep it under 90 seconds: present role, relevant past, why this role next." },
    { q: "Why do you want to work here?", difficulty: "Easy", tip: "Tie 1–2 things specific to the company to your own goals." },
    { q: "Where do you see yourself in 5 years?", difficulty: "Medium", tip: "Show ambition that's plausible and aligned with the role's growth path." },
    { q: "What's your expected salary?", difficulty: "Medium", tip: "Give a researched range, not a single number, and stay flexible." },
    { q: "Why are you leaving your current job?", difficulty: "Medium", tip: "Stay forward-looking; avoid criticizing your current employer." },
    { q: "What are your greatest strengths?", difficulty: "Easy", tip: "Pick 2 strengths directly relevant to this role and back each with a quick example." },
    { q: "What is your biggest weakness?", difficulty: "Medium", tip: "Name a real, non-disqualifying weakness and show the concrete step you're taking to improve it." },
    { q: "Do you have any questions for us?", difficulty: "Easy", tip: "Always have 2-3 ready — about the team, success metrics, or what's next for the role." },
  ],
  Behavioral: [
    { q: "Describe a time you disagreed with a teammate. How did you handle it?", difficulty: "Medium", tip: "Use STAR: Situation, Task, Action, Result." },
    { q: "Tell me about a project that failed. What did you learn?", difficulty: "Medium", tip: "Own the failure honestly, then pivot to the concrete lesson applied since." },
    { q: "Describe a time you had to learn something quickly.", difficulty: "Easy", tip: "Focus on your learning process, not just the outcome." },
    { q: "Tell me about a time you had to convince someone of your idea.", difficulty: "Hard", tip: "Emphasize data/evidence you used, not just persistence." },
    { q: "Describe how you handle tight deadlines.", difficulty: "Easy", tip: "Give a concrete prioritization method (e.g., impact vs effort)." },
    { q: "Tell me about a time you took initiative without being asked.", difficulty: "Medium", tip: "Highlight the gap you noticed and the measurable result of acting on it." },
    { q: "Describe a time you received tough feedback. How did you respond?", difficulty: "Medium", tip: "Show you took it constructively and made a concrete change afterward." },
  ],
  Coding: [
    { q: "Write a function to check if a string is a palindrome.", difficulty: "Easy", tip: "Two-pointer approach runs in O(n) time, O(1) space." },
    { q: "Find the first non-repeating character in a string.", difficulty: "Medium", tip: "A hashmap of counts, then a second pass, gets O(n)." },
    { q: "Given an array, find two numbers that sum to a target.", difficulty: "Medium", tip: "A single-pass hashmap beats the O(n²) brute force." },
    { q: "Reverse a linked list in place.", difficulty: "Hard", tip: "Track prev/curr/next pointers; watch the head/tail edge cases." },
    { q: "Detect a cycle in a linked list.", difficulty: "Medium", tip: "Floyd's tortoise-and-hare (two pointers at different speeds) does it in O(n) time, O(1) space." },
    { q: "Merge two sorted arrays into one sorted array.", difficulty: "Easy", tip: "A two-pointer merge from the front runs in O(n+m) time." },
  ],
  Aptitude: [
    { q: "A shopkeeper marks up goods 40% then gives a 20% discount. What's the net profit %?", difficulty: "Medium", tip: "Net = (1.4 × 0.8 − 1) × 100 = 12%." },
    { q: "Two pipes fill a tank in 6 and 8 hours. How long together?", difficulty: "Medium", tip: "Combined rate = 1/6 + 1/8 → invert for time (~3.43 hrs)." },
    { q: "If today is Wednesday, what day is it 100 days from now?", difficulty: "Easy", tip: "100 mod 7 = 2 → Wednesday + 2 = Friday." },
  ],
};

const CODING_PROBLEMS = [
  {
    id: "two-sum",
    title: "Two Sum",
    difficulty: "Easy",
    prompt: "Write a function `solve(nums, target)` that returns the indices of the two numbers that add up to target.",
    starter: "function solve(nums, target) {\n  // your code here\n}",
    tests: [
      { args: [[2, 7, 11, 15], 9], expected: [0, 1] },
      { args: [[3, 2, 4], 6], expected: [1, 2] },
      { args: [[3, 3], 6], expected: [0, 1] },
    ],
    complexityHint: "Optimal: O(n) time using a hashmap, O(n) space.",
    orderIndependent: true,
  },
  {
    id: "reverse-string",
    title: "Reverse a String",
    difficulty: "Easy",
    prompt: "Write a function `solve(str)` that returns the string reversed.",
    starter: "function solve(str) {\n  // your code here\n}",
    tests: [
      { args: ["hello"], expected: "olleh" },
      { args: ["AI"], expected: "IA" },
      { args: [""], expected: "" },
    ],
    complexityHint: "Optimal: O(n) time, O(n) space for the output string.",
  },
  {
    id: "fizzbuzz",
    title: "FizzBuzz Count",
    difficulty: "Easy",
    prompt: "Write a function `solve(n)` that returns how many numbers from 1..n are divisible by 3 or 5.",
    starter: "function solve(n) {\n  let count = 0;\n  // your code here\n  return count;\n}",
    tests: [
      { args: [15], expected: 7 },
      { args: [1], expected: 0 },
      { args: [30], expected: 14 },
    ],
    complexityHint: "Optimal: O(n) time, O(1) space.",
  },
  {
    id: "valid-palindrome",
    title: "Valid Palindrome",
    difficulty: "Easy",
    prompt: "Write a function `solve(str)` that returns true if str reads the same forwards and backwards (case-insensitive).",
    starter: "function solve(str) {\n  // your code here\n}",
    tests: [
      { args: ["racecar"], expected: true },
      { args: ["hello"], expected: false },
      { args: ["Level"], expected: true },
    ],
    complexityHint: "Optimal: O(n) time, O(1) extra space with two pointers.",
  },
  {
    id: "max-subarray",
    title: "Maximum Subarray Sum",
    difficulty: "Medium",
    prompt: "Write a function `solve(nums)` that returns the largest possible sum of a contiguous subarray.",
    starter: "function solve(nums) {\n  // your code here\n}",
    tests: [
      { args: [[-2, 1, -3, 4, -1, 2, 1, -5, 4]], expected: 6 },
      { args: [[1]], expected: 1 },
      { args: [[5, 4, -1, 7, 8]], expected: 23 },
    ],
    complexityHint: "Optimal: Kadane's algorithm, O(n) time, O(1) space.",
  },
  {
    id: "count-vowels",
    title: "Count Vowels",
    difficulty: "Easy",
    prompt: "Write a function `solve(str)` that returns the number of vowels (a, e, i, o, u — case-insensitive) in str.",
    starter: "function solve(str) {\n  // your code here\n}",
    tests: [
      { args: ["Hello World"], expected: 3 },
      { args: ["xyz"], expected: 0 },
      { args: ["AEIOUaeiou"], expected: 10 },
    ],
    complexityHint: "Optimal: O(n) time, O(1) space.",
  },
];

const ROADMAPS = {
  "Frontend Developer": [
    { title: "HTML & CSS Fundamentals", desc: "Semantic markup, box model, flexbox, grid.", resources: ["MDN Web Docs", "freeCodeCamp Responsive Web Design"] },
    { title: "JavaScript (ES6+)", desc: "Closures, async/await, array methods, the DOM.", resources: ["javascript.info", "Eloquent JavaScript"] },
    { title: "Git & GitHub", desc: "Branching, PRs, resolving merge conflicts.", resources: ["Git official docs", "GitHub Skills"] },
    { title: "React", desc: "Components, hooks, state management.", resources: ["react.dev", "Epic React"] },
    { title: "TypeScript", desc: "Static typing for safer, larger codebases.", resources: ["typescriptlang.org handbook"] },
    { title: "Build Tools & Testing", desc: "Vite/Webpack, Jest, React Testing Library.", resources: ["Vite docs", "Testing Library docs"] },
    { title: "Deployment", desc: "CI/CD basics, Vercel/Netlify, performance audits.", resources: ["web.dev", "Vercel docs"] },
    { title: "Interview Preparation", desc: "DSA fundamentals + system design basics for frontend.", resources: ["This app's Interview Prep tab"] },
  ],
  "Backend Developer": [
    { title: "Programming Fundamentals", desc: "Python or Java, data structures, OOP.", resources: ["Python docs", "CS50"] },
    { title: "SQL & Databases", desc: "Schema design, joins, indexing.", resources: ["PostgreSQL tutorial", "SQLBolt"] },
    { title: "APIs (REST)", desc: "Flask/Django/Express, status codes, auth.", resources: ["Flask docs", "REST API design guide"] },
    { title: "Git & Version Control", desc: "Branching strategy, code review workflow.", resources: ["Git docs"] },
    { title: "Docker", desc: "Containerizing services for consistent environments.", resources: ["Docker docs"] },
    { title: "Cloud (AWS basics)", desc: "EC2, S3, IAM fundamentals.", resources: ["AWS free tier docs"] },
    { title: "System Design Basics", desc: "Caching, load balancing, scaling reads/writes.", resources: ["Designing Data-Intensive Applications"] },
    { title: "Interview Preparation", desc: "DSA + backend system design mocks.", resources: ["This app's Interview Prep tab"] },
  ],
  "Full Stack Developer": [
    { title: "HTML/CSS/JS Core", desc: "The building blocks of the web.", resources: ["MDN Web Docs"] },
    { title: "React Frontend", desc: "Component architecture and state.", resources: ["react.dev"] },
    { title: "Node & Express", desc: "Server-side JS, routing, middleware.", resources: ["Express docs"] },
    { title: "Databases (SQL + NoSQL)", desc: "PostgreSQL and MongoDB basics.", resources: ["MongoDB University"] },
    { title: "Authentication", desc: "Sessions, JWTs, OAuth basics.", resources: ["Auth0 blog"] },
    { title: "Docker & Deployment", desc: "Containerize and ship both tiers.", resources: ["Docker docs"] },
    { title: "Testing End-to-End", desc: "Unit + integration + E2E with Cypress/Playwright.", resources: ["Playwright docs"] },
    { title: "Interview Preparation", desc: "Full-stack system design + DSA.", resources: ["This app's Interview Prep tab"] },
  ],
  "Data Analyst": [
    { title: "Excel & Spreadsheets", desc: "Pivot tables, formulas, data cleaning.", resources: ["ExcelJet"] },
    { title: "SQL", desc: "Aggregations, joins, window functions.", resources: ["SQLBolt", "Mode SQL tutorial"] },
    { title: "Python for Analysis", desc: "pandas, numpy, data wrangling.", resources: ["Python for Data Analysis (book)"] },
    { title: "Data Visualization", desc: "Tableau or Power BI dashboards.", resources: ["Tableau Public gallery"] },
    { title: "Statistics Fundamentals", desc: "Distributions, hypothesis testing, correlation.", resources: ["Khan Academy Statistics"] },
    { title: "Storytelling with Data", desc: "Turning analysis into decisions.", resources: ["Storytelling with Data (book)"] },
    { title: "Interview Preparation", desc: "Case studies + SQL/Excel drills.", resources: ["This app's Interview Prep tab"] },
  ],
  "Data Scientist": [
    { title: "Python & Statistics", desc: "numpy, pandas, probability foundations.", resources: ["Python for Data Analysis"] },
    { title: "SQL", desc: "Querying at scale for feature extraction.", resources: ["SQLBolt"] },
    { title: "Machine Learning Basics", desc: "Regression, classification, evaluation metrics.", resources: ["scikit-learn docs"] },
    { title: "Deep Learning", desc: "Neural nets with TensorFlow/PyTorch.", resources: ["deeplearning.ai"] },
    { title: "Feature Engineering", desc: "Turning raw data into model-ready signals.", resources: ["Kaggle Learn"] },
    { title: "Model Deployment", desc: "Serving models via APIs, monitoring drift.", resources: ["MLOps guides"] },
    { title: "Interview Preparation", desc: "ML theory + take-home case studies.", resources: ["This app's Interview Prep tab"] },
  ],
  "DevOps Engineer": [
    { title: "Linux & Shell", desc: "File system, permissions, shell scripting.", resources: ["Linux Journey"] },
    { title: "Git & CI/CD", desc: "Pipelines with GitHub Actions/Jenkins.", resources: ["GitHub Actions docs"] },
    { title: "Docker", desc: "Images, containers, multi-stage builds.", resources: ["Docker docs"] },
    { title: "Kubernetes", desc: "Pods, services, deployments, scaling.", resources: ["kubernetes.io docs"] },
    { title: "Cloud (AWS)", desc: "VPC, EC2, IAM, S3 at a working level.", resources: ["AWS docs"] },
    { title: "Monitoring & Logging", desc: "Prometheus, Grafana, centralized logs.", resources: ["Prometheus docs"] },
    { title: "Interview Preparation", desc: "Infra troubleshooting scenarios.", resources: ["This app's Interview Prep tab"] },
  ],
};

const CHATBOT_RULES = [
  { keys: ["improve my resume", "resume better", "fix my resume"], a: "A few high-leverage moves: lead bullets with strong action verbs, add quantified impact (%, ₹, time saved), and mirror the exact keywords from job descriptions you're targeting. The Resume Analyzer tab will score you on all three." },
  { keys: ["skills should i learn", "what skills", "learn next"], a: "It depends on your target role, but SQL + one scripting language (Python or JS) covers most paths. Head to the Skill Gap tab, paste a job description you like, and I'll show exactly what's missing from your resume." },
  { keys: ["jobs suit me", "which job", "job for me", "job recommend"], a: "Upload or paste your resume in the Resume Analyzer first — the Jobs tab then ranks openings by how well your skills match, highest match % first." },
  { keys: ["tcs", "crack tcs", "tcs interview"], a: "TCS NQT-style interviews usually cover: aptitude (arithmetic + logical reasoning), a coding round (arrays/strings), and an HR round on communication + culture fit. Practice all three in the MCQ, Coding, and Interview Prep tabs." },
  { keys: ["ats score", "ats", "applicant tracking"], a: "ATS systems mostly parse plain text, so: avoid tables/columns/images for critical info, use standard section headers (Experience, Education, Skills), and include exact keywords from the job post. Check your ATS score in Resume Analyzer." },
  { keys: ["roadmap", "career path", "become a"], a: "Tell me the role — e.g. 'Frontend Developer' or 'Data Scientist' — and open the Roadmap tab. I'll lay out the skill sequence step by step with resources for each stage." },
  { keys: ["salary", "negotiate"], a: "Research a market range first (Glassdoor/Levels.fyi-style data), then anchor slightly above your target and justify it with your strongest quantified wins from your resume." },
  { keys: ["hello", "hi", "hey"], a: "Hey! I'm your career assistant. Ask me about your resume, a job you're eyeing, interview prep, or a skill roadmap." },
  { keys: ["cover letter"], a: "Keep it to 3 short paragraphs: why this company specifically, your single strongest matching achievement with a number attached, and a confident closing line asking for the conversation." },
  { keys: ["linkedin"], a: "Match your headline to the role you want (not just your current title), add 3-5 bullet achievements to your latest role, and post or comment occasionally — recruiters do look at recent activity." },
  { keys: ["no experience", "fresher", "no job experience"], a: "Lean on projects, internships, coursework, and any freelance/volunteer work — frame them exactly like job experience with action verbs and measurable outcomes. The Roadmap tab can also show you what to build next." },
  { keys: ["reject", "rejected", "got rejected"], a: "Rejections are noisy signal, not a verdict — ask for feedback if the company offers it, review your resume's keyword match for that specific posting, and keep your application volume steady rather than pausing." },
  { keys: ["referral"], a: "A short, specific ask works best: mention the exact role, why you're a fit in one line, and make it easy to forward — attach your resume rather than asking them to hunt for it." },
  { keys: ["portfolio"], a: "3-4 well-documented projects beat 10 unfinished ones. For each: a one-line problem statement, your role, the stack, and a live link or short demo video." },
  { keys: ["mock interview", "practice interview"], a: "Try the Interview Prep tab — pick Technical, HR, Behavioral, Coding, or Aptitude, and there's also a voice-practice mode that scores your spoken answers." },
  { keys: ["nervous", "interview anxiety", "confidence"], a: "Practice out loud, not just in your head — the voice interview mode in Interview Prep is built for exactly this. Also prepare 2-3 stories in advance so you're recalling, not improvising, under pressure." },
  { keys: ["switch career", "career change", "switching fields"], a: "Identify the 20% of your current skills that transfer directly, then use the Roadmap tab for your target role to see the concrete gap — usually smaller than it feels." },
  { keys: ["internship"], a: "Apply broadly and early — internship cycles move fast. A tailored one-paragraph note to the hiring manager on LinkedIn often outperforms a cold application alone." },
  { keys: ["gap year", "employment gap", "career gap"], a: "Be direct and brief about it in interviews — one sentence on the reason, then pivot immediately to what you did with the time or what you're bringing now." },
  { keys: ["thank you", "thanks"], a: "Anytime — good luck out there." },
];

/* ---------------- Gemini API helper (used only if the user supplies their own key) ---------------- */

async function callGemini(apiKey, prompt, { json = false } = {}) {
  // First try a server-side proxy (recommended for Vercel deployments).
  try {
    const proxyRes = await fetch("/api/gemini", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt, json }),
    });
    if (proxyRes.ok) {
      const j = await proxyRes.json();
      if (j && typeof j.text === "string") return j.text;
      // fallback to raw text if proxy returned it
      const raw = await proxyRes.text();
      if (raw) return raw;
    }
  } catch (e) {
    // proxy not available or failed; fall back to direct client-side call
  }

  // Fallback: attempt client-side direct calls (use only for local/dev or trusted keys)
  const models = ["gemini-3.6-flash", "gemini-3.5-flash", "gemini-2.5-flash", "gemini-2.0-flash", "gemini-1.5-flash"];
  let lastError = null;
  for (const model of models) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const body = {
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: json ? { responseMimeType: "application/json" } : {},
      };
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const errText = await res.text().catch(() => "");
        lastError = new Error(`Gemini API error (${res.status}): ${errText.slice(0, 200) || res.statusText}`);
        if (res.status === 429 || res.status === 404) continue;
        throw lastError;
      }
      const data = await res.json();
      const text = data?.candidates?.[0]?.content?.parts?.map((p) => p.text).join("") || "";
      if (!text) throw new Error("Gemini returned an empty response.");
      return text;
    } catch (err) {
      lastError = err;
      if (err.message && (err.message.includes("429") || err.message.includes("404"))) continue;
      throw err;
    }
  }
  throw lastError || new Error("All Gemini models failed or rate-limited.");
}

function tryParseJsonArray(text) {
  const cleaned = text.replace(/```json/gi, "").replace(/```/g, "").trim();
  try {
    const parsed = JSON.parse(cleaned);
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    const match = cleaned.match(/\[[\s\S]*\]/);
    if (match) { try { return JSON.parse(match[0]); } catch { return null; } }
    return null;
  }
}

/* ---------------- Resume analysis heuristic (stands in for an LLM call) ---------------- */

function analyzeResume(text) {
  const clean = text.trim();
  const words = clean.split(/\s+/).filter(Boolean);
  const wordCount = words.length;
  const lower = clean.toLowerCase();

  const sections = {
    Contact: /@|\+\d{1,3}[\s-]?\d{5,}|phone|linkedin/i.test(clean),
    Education: /education|degree|university|college|b\.?tech|bachelor|master|diploma/i.test(clean),
    Experience: /experience|worked|internship|employed|responsibilities/i.test(clean),
    Skills: /skills|proficient|technologies|tech stack/i.test(clean),
    Projects: /project/i.test(clean),
  };
  const sectionCount = Object.values(sections).filter(Boolean).length;

  const verbHits = ACTION_VERBS.filter((v) => lower.includes(v));
  const quantHits = (clean.match(/\d+%|₹\d+|\$\d+|\d+x\b|\d+\+/gi) || []).length;
  const foundSkills = SKILL_BANK.filter((s) => lower.includes(s));
  const missingSkills = SKILL_BANK.filter((s) => !foundSkills.includes(s)).slice(0, 8);

  const bulletLines = clean.split("\n").filter((l) => /^\s*[-•*]/.test(l)).length;
  const longSentences = clean.split(/[.!?]/).filter((s) => s.split(/\s+/).length > 40).length;
  const repeatedWords = (clean.match(/\b(\w+)\s+\1\b/gi) || []).length;

  let resumeScore = 30;
  resumeScore += sectionCount * 8;
  resumeScore += Math.min(verbHits.length, 8) * 2;
  resumeScore += Math.min(quantHits, 6) * 2;
  resumeScore += Math.min(foundSkills.length, 10) * 1;
  resumeScore = Math.max(5, Math.min(100, Math.round(resumeScore)));

  let atsScore = 25;
  atsScore += sections.Contact ? 15 : 0;
  atsScore += sections.Skills ? 15 : 0;
  atsScore += sections.Experience ? 15 : 0;
  atsScore += wordCount >= 250 && wordCount <= 900 ? 15 : 5;
  atsScore += bulletLines >= 3 ? 15 : 5;
  atsScore = Math.max(5, Math.min(100, Math.round(atsScore)));

  const grammarIssues = [];
  if (longSentences > 0) grammarIssues.push(`${longSentences} sentence(s) longer than 40 words — split for readability.`);
  if (repeatedWords > 0) grammarIssues.push(`${repeatedWords} instance(s) of an accidentally repeated word.`);
  if (bulletLines === 0) grammarIssues.push("No bullet points detected — dense paragraphs are harder to scan.");
  if (grammarIssues.length === 0) grammarIssues.push("No obvious grammar red flags detected in this pass.");

  const strengths = [];
  if (verbHits.length >= 5) strengths.push("Strong use of action verbs across bullets.");
  if (quantHits >= 3) strengths.push("Good use of quantified, measurable impact.");
  if (sectionCount >= 4) strengths.push("Resume covers all key sections recruiters expect.");
  if (foundSkills.length >= 6) strengths.push("Solid breadth of listed technical skills.");
  if (strengths.length === 0) strengths.push("Resume has a baseline structure to build on.");

  const weaknesses = [];
  if (verbHits.length < 5) weaknesses.push("Too few strong action verbs — several bullets likely start passively.");
  if (quantHits < 3) weaknesses.push("Limited quantified impact — add numbers, %, or scale wherever possible.");
  if (!sections.Projects) weaknesses.push("No clear Projects section — valuable even with formal experience.");
  if (bulletLines < 3) weaknesses.push("Few or no bullet points — consider restructuring into scannable bullets.");
  if (weaknesses.length === 0) weaknesses.push("No major structural weaknesses detected.");

  const suggestions = [
    "Start each bullet with a strong action verb (Led, Built, Reduced, Automated).",
    "Quantify results wherever possible — %, ₹, time saved, users impacted.",
    missingSkills.length ? `Consider adding in-demand skills you actually have: ${missingSkills.slice(0, 4).join(", ")}.` : "Skill coverage looks solid — keep it updated per role.",
    "Mirror exact keywords from target job descriptions to improve ATS match.",
    "Keep resume length to 1–2 pages (roughly 400–800 words) for readability.",
  ];

  const breakdown = [
    { subject: "Structure", value: Math.round((sectionCount / 5) * 100) },
    { subject: "Impact", value: Math.min(100, quantHits * 18) },
    { subject: "Action Verbs", value: Math.min(100, verbHits.length * 13) },
    { subject: "Keywords", value: Math.min(100, foundSkills.length * 10) },
    { subject: "Readability", value: Math.max(10, 100 - longSentences * 15 - repeatedWords * 10) },
  ];

  return {
    resumeScore, atsScore, wordCount, sections, foundSkills, missingSkills,
    grammarIssues, strengths, weaknesses, suggestions, breakdown,
  };
}

function extractSkillsFromText(text) {
  const lower = (text || "").toLowerCase();
  return SKILL_BANK.filter((s) => lower.includes(s));
}

/* ---------------- Shared context ---------------- */

const AppContext = createContext(null);
const useApp = () => useContext(AppContext);

/* ---------------- Small shared UI ---------------- */

function ScoreRing({ value, size = 96, label }) {
  const r = (size - 12) / 2;
  const c = 2 * Math.PI * r;
  const offset = c - (Math.min(100, Math.max(0, value)) / 100) * c;
  const color = value >= 75 ? "var(--success)" : value >= 50 ? "var(--warning)" : "var(--danger)";
  return (
    <div className="score-ring" style={{ width: size, height: size }}>
      <svg width={size} height={size}>
        <circle cx={size / 2} cy={size / 2} r={r} stroke="rgba(255,255,255,0.08)" strokeWidth="10" fill="none" />
        <circle
          cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth="10" fill="none"
          strokeDasharray={c} strokeDashoffset={offset} strokeLinecap="round"
          transform={`rotate(-90 ${size / 2} ${size / 2})`} style={{ transition: "stroke-dashoffset 1s ease" }}
        />
      </svg>
      <div className="score-ring-label">
        <div className="score-ring-value">{value}</div>
        {label && <div className="score-ring-sub">{label}</div>}
      </div>
    </div>
  );
}

function Bar1({ value, colorVar = "--violet" }) {
  return (
    <div className="bar1-track">
      <div className="bar1-fill" style={{ width: `${Math.min(100, Math.max(0, value))}%`, background: `var(${colorVar})` }} />
    </div>
  );
}

function Tag({ children, tone = "default" }) {
  return <span className={`tag tag-${tone}`}>{children}</span>;
}

function Card({ children, className = "", style, ...rest }) {
  return <div className={`card ${className}`} style={style} {...rest}>{children}</div>;
}

function EmptyState({ icon: Icon, title, body, cta }) {
  return (
    <div className="empty-state">
      <div className="empty-icon"><Icon size={26} /></div>
      <h3>{title}</h3>
      <p>{body}</p>
      {cta}
    </div>
  );
}

function SectionHeading({ eyebrow, title, sub }) {
  return (
    <div className="section-heading">
      {eyebrow && <div className="eyebrow">{eyebrow}</div>}
      <h2>{title}</h2>
      {sub && <p>{sub}</p>}
    </div>
  );
}

/* ============================================================
   PAGE: HOME
   ============================================================ */

function HomePage({ go }) {
  const [scanPct, setScanPct] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setScanPct((p) => (p >= 100 ? 0 : p + 1)), 40);
    return () => clearInterval(id);
  }, []);

  const features = [
    { icon: FileText, title: "Resume Analyzer", desc: "ATS scoring, grammar checks, and keyword gaps in seconds.", page: "resume" },
    { icon: Briefcase, title: "Job Matching", desc: "Live openings ranked by how well your skills actually fit.", page: "jobs" },
    { icon: Target, title: "Skill Gap Analysis", desc: "See exactly what separates your resume from the job you want.", page: "skillgap" },
    { icon: MapIcon, title: "Career Roadmap", desc: "A step-by-step path from where you are to where you're going.", page: "roadmap" },
    { icon: Mic, title: "Voice Interview", desc: "Practice out loud and get scored on clarity and confidence.", page: "interview" },
    { icon: MessageCircle, title: "Career Chatbot", desc: "Ask anything — resumes, interviews, negotiation, roadmaps.", page: "chatbot" },
  ];

  const testimonials = [
    { name: "Ananya R.", role: "Frontend Engineer @ a Series B startup", quote: "Rewrote three bullets after the skill-gap report and started getting callbacks the same week." },
    { name: "Devansh K.", role: "Recent CS Graduate", quote: "The mock interview questions were closer to what I actually got asked than any prep book." },
    { name: "Priya M.", role: "Data Analyst", quote: "Watching my ATS score move from 54 to 88 as I edited was oddly addictive." },
  ];

  return (
    <div className="page-home">
      <section className="hero">
        <div className="hero-copy">
          <div className="eyebrow"><Sparkles size={13} /> AI-powered career toolkit</div>
          <h1>Your resume, decoded.<br />Your next job, mapped.</h1>
          <p>Upload once. Get an ATS score, a skill gap report, matched openings, and interview
            practice — no account, no waiting.</p>
          <div className="hero-cta">
            <button className="btn btn-primary" onClick={() => go("resume")}>
              <Upload size={16} /> Analyze my resume
            </button>
            <button className="btn btn-ghost" onClick={() => go("chatbot")}>
              Ask the career bot <ArrowRight size={15} />
            </button>
          </div>
          <div className="hero-stats">
            <div><strong>12+</strong><span>AI-assisted tools</span></div>
            <div><strong>0</strong><span>Signups required</span></div>
            <div><strong>~2 min</strong><span>To your first score</span></div>
          </div>
        </div>
        <div className="hero-visual">
          <div className="scan-card-wrap">
            <div className="scan-doc">
              <div className="scan-line" style={{ top: `${scanPct}%` }} />
              {["Contact", "Summary", "Experience", "Projects", "Skills", "Education"].map((s, i) => (
                <div className="scan-row" key={s} style={{ opacity: scanPct >= i * 15 ? 1 : 0.25 }}>
                  <span>{s}</span>
                  <CheckCircle2 size={13} className="scan-check" style={{ opacity: scanPct >= i * 15 + 10 ? 1 : 0 }} />
                </div>
              ))}
            </div>
            <div className="scan-orbit orbit-1">React</div>
            <div className="scan-orbit orbit-2">SQL</div>
            <div className="scan-orbit orbit-3">Python</div>
          </div>
        </div>
      </section>

      <section className="features">
        <SectionHeading eyebrow="Everything in one place" title="One toolkit, every stage of the search" />
        <div className="feature-grid">
          {features.map((f) => (
            <button key={f.title} className="feature-card" onClick={() => go(f.page)}>
              <div className="feature-icon"><f.icon size={19} /></div>
              <h3>{f.title}</h3>
              <p>{f.desc}</p>
              <span className="feature-link">Open <ChevronRight size={14} /></span>
            </button>
          ))}
        </div>
      </section>

      <section className="testimonials">
        <SectionHeading eyebrow="Trusted by job seekers" title="What people are saying" />
        <div className="testimonial-grid">
          {testimonials.map((t) => (
            <Card key={t.name} className="testimonial-card">
              <div className="stars">{Array.from({ length: 5 }).map((_, i) => <Star key={i} size={13} fill="var(--warning)" color="var(--warning)" />)}</div>
              <p>&ldquo;{t.quote}&rdquo;</p>
              <div className="testimonial-person">
                <div className="avatar">{t.name[0]}</div>
                <div><strong>{t.name}</strong><span>{t.role}</span></div>
              </div>
            </Card>
          ))}
        </div>
      </section>

      <footer className="site-footer">
        <div>
          <div className="brand"><Brain size={16} /> HireReady AI</div>
          <p>A demo-quality prototype — resume analysis, matching, and question generation
            run on client-side heuristics rather than a live LLM in this environment.</p>
        </div>
        <div className="footer-cols">
          <div><h4>Product</h4><a onClick={() => go("resume")}>Resume Analyzer</a><a onClick={() => go("jobs")}>Jobs</a><a onClick={() => go("dashboard")}>Dashboard</a></div>
          <div><h4>Practice</h4><a onClick={() => go("interview")}>Interview Prep</a><a onClick={() => go("mcq")}>MCQ Practice</a><a onClick={() => go("coding")}>Coding Practice</a></div>
        </div>
      </footer>
    </div>
  );
}

/* ============================================================
   PAGE: RESUME ANALYZER
   ============================================================ */

const SAMPLE_RESUME = `Ananya Sharma
ananya.sharma@email.com | +91 98765 43210 | linkedin.com/in/ananyasharma

EDUCATION
B.Tech in Computer Science, PSG College of Technology, 2024

EXPERIENCE
Frontend Intern, Nimbus Labs (Jun 2023 - Dec 2023)
- Built 4 reusable React components used across 3 product teams, reducing UI dev time by 20%
- Led migration of legacy CSS to Tailwind, improving Lighthouse performance score by 18%
- Collaborated with 2 designers to implement a responsive dashboard used by 500+ daily users

PROJECTS
Personal Finance Tracker - React, Node, MongoDB
- Designed and built a full stack expense tracker with JWT authentication
- Automated monthly reports using a Python script, saving users ~2 hours/month

SKILLS
JavaScript, TypeScript, React, Node, HTML, CSS, Git, SQL, Figma`;

function ResumeAnalyzerPage() {
  const { resumeText, setResumeText, analysis, setAnalysis, setScores } = useApp();
  const [dragOver, setDragOver] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [parsing, setParsing] = useState(false);
  const [parseError, setParseError] = useState("");
  const fileRef = useRef(null);

  const handleFile = async (file) => {
    if (!file) return;
    setParseError("");
    setAnalysis(null);
    const name = file.name.toLowerCase();
    try {
      if (name.endsWith(".txt") || file.type === "text/plain") {
        const text = await file.text();
        setResumeText(text);
      } else if (name.endsWith(".docx")) {
        setParsing(true);
        const buf = await file.arrayBuffer();
        const { value } = await mammoth.extractRawText({ arrayBuffer: buf });
        if (!value.trim()) throw new Error("No readable text found in this .docx file.");
        setResumeText(value);
      } else if (name.endsWith(".doc")) {
        setParseError("Legacy .doc files can't be parsed in-browser. In Word, use File → Save As → .docx (or PDF), then re-upload — or just paste your resume text below.");
      } else if (name.endsWith(".pdf")) {
        setParsing(true);
        const buf = await file.arrayBuffer();
        const text = await extractPdfText(buf);
        if (text.trim().length < 40) {
          setParseError("This PDF doesn't have selectable text — it's likely a scanned image. Please paste your resume text directly below instead.");
        } else {
          setResumeText(text);
        }
      } else {
        setParseError("Unsupported file type — please upload a .pdf, .docx, or .txt file.");
      }
    } catch (err) {
      setParseError(`Couldn't read that file: ${err.message}. Try pasting the text directly instead.`);
    } finally {
      setParsing(false);
    }
  };

  const runAnalysis = () => {
    if (!resumeText.trim()) return;
    setAnalyzing(true);
    // setTimeout only to show the (very fast) "Analyzing..." state — the scoring itself is synchronous below
    setTimeout(() => {
      const result = analyzeResume(resumeText);
      setAnalysis(result);
      setScores((s) => ({ ...s, resume: result.resumeScore, ats: result.atsScore }));
      setAnalyzing(false);
    }, 500);
  };

  return (
    <div className="page-pad">
      <SectionHeading eyebrow="Step 1" title="Resume Analyzer" sub="Paste your resume text (or drop a .txt file) for an instant score, keyword check, and section-by-section breakdown." />

      <div className="grid-2">
        <Card>
          <div
            className={`dropzone ${dragOver ? "dropzone-active" : ""}`}
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => { e.preventDefault(); setDragOver(false); handleFile(e.dataTransfer.files[0]); }}
            onClick={() => fileRef.current?.click()}
          >
            {parsing ? <Loader2 size={22} className="spin" /> : <Upload size={22} />}
            <p><strong>Drag & drop</strong> your resume — PDF, Word (.docx), or .txt all work</p>
            <span className="dropzone-hint">{parsing ? "Reading file..." : "Parsed entirely in your browser — nothing is uploaded anywhere"}</span>
            <input ref={fileRef} type="file" accept=".txt,.pdf,.docx,.doc" hidden onChange={(e) => handleFile(e.target.files[0])} />
          </div>
          {parseError && <div className="notice"><AlertCircle size={14} /> {parseError}</div>}

          <textarea
            className="textarea"
            rows={14}
            placeholder="Paste your resume text here..."
            value={resumeText}
            onChange={(e) => setResumeText(e.target.value)}
          />
          <div className="row-between">
            <button className="btn btn-subtle" onClick={() => setResumeText(SAMPLE_RESUME)}>Load sample resume</button>
            <button className="btn btn-primary" disabled={!resumeText.trim() || analyzing} onClick={runAnalysis}>
              {analyzing ? "Analyzing..." : <>Analyze Resume <Sparkles size={15} /></>}
            </button>
          </div>
        </Card>

        <div className="stack-gap">
          {!analysis && (
            <Card>
              <EmptyState icon={FileText} title="No analysis yet" body="Paste a resume and hit Analyze to see your ATS score, strengths, and gaps here." />
            </Card>
          )}
          {analysis && (
            <>
              <Card className="score-row">
                <ScoreRing value={analysis.resumeScore} label="Resume Score" />
                <ScoreRing value={analysis.atsScore} label="ATS Score" />
                <div className="score-meta">
                  <div><span>Word count</span><strong>{analysis.wordCount}</strong></div>
                  <div><span>Skills detected</span><strong>{analysis.foundSkills.length}</strong></div>
                  <div><span>Sections found</span><strong>{Object.values(analysis.sections).filter(Boolean).length}/5</strong></div>
                </div>
              </Card>

              <Card>
                <h4 className="card-title">Score breakdown</h4>
                <div style={{ width: "100%", height: 220 }}>
                  <ResponsiveContainer>
                    <RadarChart data={analysis.breakdown}>
                      <PolarGrid stroke="rgba(255,255,255,0.12)" />
                      <PolarAngleAxis dataKey="subject" tick={{ fill: "#9498a8", fontSize: 11 }} />
                      <Radar dataKey="value" stroke="#8b5cf6" fill="#8b5cf6" fillOpacity={0.35} />
                    </RadarChart>
                  </ResponsiveContainer>
                </div>
              </Card>
            </>
          )}
        </div>
      </div>

      {analysis && (
        <div className="grid-3 mt">
          <Card>
            <h4 className="card-title"><CheckCircle2 size={15} color="var(--success)" /> Strengths</h4>
            <ul className="bullet-list">{analysis.strengths.map((s, i) => <li key={i}>{s}</li>)}</ul>
          </Card>
          <Card>
            <h4 className="card-title"><AlertCircle size={15} color="var(--warning)" /> Weaknesses</h4>
            <ul className="bullet-list">{analysis.weaknesses.map((s, i) => <li key={i}>{s}</li>)}</ul>
          </Card>
          <Card>
            <h4 className="card-title"><XCircle size={15} color="var(--danger)" /> Grammar & Formatting</h4>
            <ul className="bullet-list">{analysis.grammarIssues.map((s, i) => <li key={i}>{s}</li>)}</ul>
          </Card>

          <Card>
            <h4 className="card-title">Missing / suggested skills</h4>
            <div className="tag-wrap">{analysis.missingSkills.map((s) => <Tag key={s} tone="warning">{s}</Tag>)}</div>
          </Card>
          <Card>
            <h4 className="card-title">Detected skills</h4>
            <div className="tag-wrap">{analysis.foundSkills.length ? analysis.foundSkills.map((s) => <Tag key={s} tone="success">{s}</Tag>) : <span className="muted">None detected</span>}</div>
          </Card>
          <Card>
            <h4 className="card-title">Suggestions</h4>
            <ul className="bullet-list">{analysis.suggestions.map((s, i) => <li key={i}>{s}</li>)}</ul>
          </Card>
        </div>
      )}
    </div>
  );
}

/* ============================================================
   PAGE: JOBS (Recommendations + Live Vacancies)
   ============================================================ */

function JobsPage() {
  const { analysis, savedJobs, toggleSaveJob } = useApp();
  const [tab, setTab] = useState("recommended");
  const [query, setQuery] = useState("");
  const [remoteFilter, setRemoteFilter] = useState("All");
  const [sortBy, setSortBy] = useState("match");
  const [page, setPage] = useState(1);
  const [liveJobs, setLiveJobs] = useState([]);
  const [liveLoading, setLiveLoading] = useState(false);
  const [liveError, setLiveError] = useState("");
  const [liveFetched, setLiveFetched] = useState(false);
  const perPage = 5;

  const resumeSkills = analysis?.foundSkills || [];

  const fetchLiveJobs = async (search) => {
    setLiveLoading(true);
    setLiveError("");
    try {
      const url = `https://remotive.com/api/remote-jobs?limit=25${search ? `&search=${encodeURIComponent(search)}` : ""}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error(`Remotive API responded with ${res.status}`);
      const data = await res.json();
      const mapped = (data.jobs || []).map((j) => ({
        id: `live-${j.id}`,
        title: j.title,
        company: j.company_name,
        location: j.candidate_required_location || "Anywhere",
        
        remote: "Remote",
        salary: j.salary || "Not disclosed",
        experience: j.job_type || "—",
        posted: new Date(j.publication_date).toLocaleDateString(),
        skills: (j.tags || []).map((t) => t.toLowerCase()).slice(0, 6),
        url: j.url,
        live: true,
      }));
      setLiveJobs(mapped);
      setLiveFetched(true);
    } catch (err) {
      setLiveError(`Couldn't reach the live job feed (${err.message}). This preview's sandbox may be blocking outside network calls — the same code works fine when this app is run in a normal browser tab or deployed.`);
    } finally {
      setLiveLoading(false);
    }
  };

  const jobSource = tab === "live" && liveFetched && liveJobs.length ? liveJobs : JOBS;

  const enriched = useMemo(() => {
    return jobSource.map((j) => {
      const overlap = j.skills.filter((s) => resumeSkills.includes(s));
      const match = resumeSkills.length ? Math.round((overlap.length / j.skills.length) * 100) : 0;
      return { ...j, match, overlap };
    });
  }, [jobSource, resumeSkills]);

  const filtered = useMemo(() => {
    let list = enriched;
    if (tab === "recommended") list = list.filter((j) => j.match > 0);
    if (query.trim()) {
      const q = query.toLowerCase();
      list = list.filter((j) => j.title.toLowerCase().includes(q) || j.company.toLowerCase().includes(q) || j.skills.some((s) => s.includes(q)));
    }
    if (remoteFilter !== "All") list = list.filter((j) => j.remote === remoteFilter);
    list = [...list].sort((a, b) => (sortBy === "match" ? b.match - a.match : a.title.localeCompare(b.title)));
    return list;
  }, [enriched, tab, query, remoteFilter, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
  const pageItems = filtered.slice((page - 1) * perPage, page * perPage);

  return (
    <div className="page-pad">
      <SectionHeading eyebrow="Step 2" title="Jobs" sub="Recommended openings are ranked against the skills detected in your resume. Live Vacancies shows the full board." />

      <div className="tabs">
        <button className={`tab ${tab === "recommended" ? "tab-active" : ""}`} onClick={() => { setTab("recommended"); setPage(1); }}>Recommended for you</button>
        <button className={`tab ${tab === "live" ? "tab-active" : ""}`} onClick={() => { setTab("live"); setPage(1); }}>Live Vacancies</button>
      </div>

      {tab === "recommended" && !resumeSkills.length && (
        <Card className="mt"><EmptyState icon={Briefcase} title="Analyze your resume first" body="Head to the Resume Analyzer tab so we can detect your skills and rank matches for you." /></Card>
      )}

      {tab === "live" && (
        <Card className="mt live-banner">
          <div className="row-between">
            <div>
              <h4 className="card-title" style={{ marginBottom: 2 }}><Zap size={14} color="var(--teal)" /> {liveFetched ? `${liveJobs.length} real openings loaded from Remotive` : "Pull real, currently-open remote roles"}</h4>
              <p className="muted" style={{ fontSize: 12 }}>No API key needed — this hits Remotive's public jobs feed directly from your browser.</p>
            </div>
            <button className="btn btn-primary btn-sm" disabled={liveLoading} onClick={() => fetchLiveJobs(query)}>
              {liveLoading ? <><Loader2 size={14} className="spin" /> Fetching...</> : <><RefreshCw size={14} /> {liveFetched ? "Refresh live jobs" : "Fetch live jobs"}</>}
            </button>
          </div>
          {liveError && <div className="notice mt-sm"><AlertCircle size={14} /> {liveError}</div>}
        </Card>
      )}

      <div className="filter-bar mt">
        <div className="search-box"><Search size={15} /><input placeholder="Search title, company, or skill" value={query} onChange={(e) => { setQuery(e.target.value); setPage(1); }} /></div>
        <select value={remoteFilter} onChange={(e) => { setRemoteFilter(e.target.value); setPage(1); }}>
          {["All", "Remote", "Hybrid", "On-site"].map((o) => <option key={o}>{o}</option>)}
        </select>
        <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
          <option value="match">Sort: Best match</option>
          <option value="title">Sort: Title A–Z</option>
        </select>
      </div>

      <div className="job-list mt">
        {pageItems.length === 0 && <Card><EmptyState icon={Search} title="No jobs match" body="Try adjusting your search or filters." /></Card>}
        {pageItems.map((j) => (
          <Card key={j.id} className="job-card">
            <div className="job-logo">{j.company[0]}</div>
            <div className="job-main">
              <div className="job-top">
                <h3>{j.title}</h3>
                {tab === "recommended" && <Tag tone={j.match >= 60 ? "success" : j.match >= 30 ? "warning" : "default"}>{j.match}% match</Tag>}
                {j.live && <Tag tone="success">Live</Tag>}
              </div>
              <div className="job-sub">{j.company} · {j.location} · {j.remote}</div>
              <div className="job-meta">
                <span><Wallet size={13} /> {j.salary}</span>
                <span><Clock size={13} /> {j.posted}</span>
                <span>{j.experience}</span>
              </div>
              <div className="tag-wrap mt-sm">{j.skills.map((s) => <Tag key={s} tone={j.overlap?.includes(s) ? "success" : "default"}>{s}</Tag>)}</div>
            </div>
            <div className="job-actions">
              <button className="icon-btn" onClick={() => toggleSaveJob(j)} title="Save job">
                {savedJobs.some((s) => s.id === j.id) ? <BookmarkCheck size={17} color="var(--teal)" /> : <Bookmark size={17} />}
              </button>
              <button className="btn btn-primary btn-sm" onClick={() => j.url && window.open(j.url, "_blank", "noopener")}>Apply <ArrowRight size={13} /></button>
            </div>
          </Card>
        ))}
      </div>

      {filtered.length > perPage && (
        <div className="pagination">
          <button className="icon-btn" disabled={page === 1} onClick={() => setPage((p) => p - 1)}><ChevronLeft size={16} /></button>
          <span>Page {page} of {totalPages}</span>
          <button className="icon-btn" disabled={page === totalPages} onClick={() => setPage((p) => p + 1)}><ChevronRight size={16} /></button>
        </div>
      )}
    </div>
  );
}

/* ============================================================
   PAGE: SKILL GAP ANALYSIS
   ============================================================ */

function SkillGapPage() {
  const { analysis } = useApp();
  const [selectedJob, setSelectedJob] = useState(JOBS[0].id);
  const [customJD, setCustomJD] = useState("");
  const [useCustom, setUseCustom] = useState(false);

  const jdSkills = useCustom ? extractSkillsFromText(customJD) : JOBS.find((j) => j.id === selectedJob)?.skills || [];
  const resumeSkills = analysis?.foundSkills || [];
  const matched = jdSkills.filter((s) => resumeSkills.includes(s));
  const missing = jdSkills.filter((s) => !resumeSkills.includes(s));
  const pct = jdSkills.length ? Math.round((matched.length / jdSkills.length) * 100) : 0;

  const chartData = jdSkills.map((s) => ({ skill: s, have: resumeSkills.includes(s) ? 1 : 0 }));

  return (
    <div className="page-pad">
      <SectionHeading eyebrow="Step 3" title="Skill Gap Analysis" sub="Compare your resume against a specific job to see exactly what's missing." />

      {!analysis && <Card className="mb"><EmptyState icon={Target} title="Analyze your resume first" body="Skill gap needs your resume's detected skills — visit the Resume Analyzer tab." /></Card>}

      <Card>
        <div className="row-between">
          <div className="tabs tabs-compact">
            <button className={`tab ${!useCustom ? "tab-active" : ""}`} onClick={() => setUseCustom(false)}>Pick from job board</button>
            <button className={`tab ${useCustom ? "tab-active" : ""}`} onClick={() => setUseCustom(true)}>Paste a job description</button>
          </div>
        </div>
        {!useCustom ? (
          <select className="select-full mt-sm" value={selectedJob} onChange={(e) => setSelectedJob(Number(e.target.value))}>
            {JOBS.map((j) => <option key={j.id} value={j.id}>{j.title} — {j.company}</option>)}
          </select>
        ) : (
          <textarea className="textarea mt-sm" rows={5} placeholder="Paste a job description here..." value={customJD} onChange={(e) => setCustomJD(e.target.value)} />
        )}
      </Card>

      {jdSkills.length > 0 && (
        <div className="grid-2 mt">
          <Card>
            <div className="row-between">
              <h4 className="card-title">Match overview</h4>
              <Tag tone={pct >= 60 ? "success" : pct >= 30 ? "warning" : "default"}>{pct}% skill match</Tag>
            </div>
            <Bar1 value={pct} colorVar={pct >= 60 ? "--success" : "--teal"} />
            <div className="grid-2 mt-sm">
              <div>
                <h5 className="mini-title"><CheckCircle2 size={13} color="var(--success)" /> Matched ({matched.length})</h5>
                <div className="tag-wrap">{matched.length ? matched.map((s) => <Tag key={s} tone="success">{s}</Tag>) : <span className="muted">None yet</span>}</div>
              </div>
              <div>
                <h5 className="mini-title"><XCircle size={13} color="var(--danger)" /> Missing ({missing.length})</h5>
                <div className="tag-wrap">{missing.length ? missing.map((s) => <Tag key={s} tone="warning">{s}</Tag>) : <span className="muted">None — full coverage</span>}</div>
              </div>
            </div>
          </Card>
          <Card>
            <h4 className="card-title">Skill coverage</h4>
            <div style={{ width: "100%", height: 240 }}>
              <ResponsiveContainer>
                <BarChart data={chartData} layout="vertical" margin={{ left: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" horizontal={false} />
                  <XAxis type="number" domain={[0, 1]} hide />
                  <YAxis type="category" dataKey="skill" tick={{ fill: "#9498a8", fontSize: 11 }} width={90} />
                  <Tooltip cursor={{ fill: "rgba(255,255,255,0.04)" }} contentStyle={{ background: "#14162280", border: "1px solid rgba(255,255,255,0.1)" }} formatter={(v) => (v ? "Have it" : "Missing")} />
                  <Bar dataKey="have" radius={[0, 6, 6, 0]}>
                    {chartData.map((d, i) => <Cell key={i} fill={d.have ? "#2dd4bf" : "#fb7185"} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
          {missing.length > 0 && (
            <Card className="grid-span-2">
              <h4 className="card-title">Learning suggestions</h4>
              <ul className="bullet-list">
                {missing.map((s) => <li key={s}><strong>{s}</strong> — start with the official docs or a focused freeCodeCamp / Coursera module, then build one small project using it.</li>)}
              </ul>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}

/* ============================================================
   PAGE: ROADMAP
   ============================================================ */

function RoadmapPage() {
  const [role, setRole] = useState("Frontend Developer");
  const [openStep, setOpenStep] = useState(0);
  const steps = ROADMAPS[role];

  return (
    <div className="page-pad">
      <SectionHeading eyebrow="Step 4" title="AI Career Roadmap" sub="Pick a target role to get a step-by-step skill sequence." />
      <div className="role-picker">
        {Object.keys(ROADMAPS).map((r) => (
          <button key={r} className={`chip ${role === r ? "chip-active" : ""}`} onClick={() => { setRole(r); setOpenStep(0); }}>{r}</button>
        ))}
      </div>

      <div className="roadmap">
        {steps.map((s, i) => (
          <div className="roadmap-step" key={s.title}>
            <div className="roadmap-node">
              <div className="roadmap-dot">{i + 1}</div>
              {i < steps.length - 1 && <div className="roadmap-line" />}
            </div>
            <Card className={`roadmap-card ${openStep === i ? "roadmap-card-open" : ""}`} onClick={() => setOpenStep(openStep === i ? -1 : i)}>
              <div className="row-between">
                <h4>{s.title}</h4>
                <ChevronDown size={16} style={{ transform: openStep === i ? "rotate(180deg)" : "none", transition: "transform .2s" }} />
              </div>
              <p className="muted">{s.desc}</p>
              {openStep === i && (
                <div className="roadmap-resources">
                  <span className="mini-title"><BookOpen size={13} /> Resources</span>
                  <div className="tag-wrap">{s.resources.map((r) => <Tag key={r}>{r}</Tag>)}</div>
                </div>
              )}
            </Card>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ============================================================
   PAGE: INTERVIEW PREP (incl. Voice Interview mode)
   ============================================================ */

function InterviewPrepPage() {
  const { setScores, apiKey } = useApp();
  const categories = Object.keys(INTERVIEW_QUESTIONS);
  const [category, setCategory] = useState(categories[0]);
  const [idx, setIdx] = useState(0);
  const [difficulty, setDifficulty] = useState("All");
  const [voiceMode, setVoiceMode] = useState(false);
  const [extra, setExtra] = useState({});
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState("");

  const allForCategory = [...INTERVIEW_QUESTIONS[category], ...(extra[category] || [])];
  const questions = allForCategory.filter((q) => difficulty === "All" || q.difficulty === difficulty);
  const q = questions[Math.min(idx, questions.length - 1)] || questions[0];

  useEffect(() => setIdx(0), [category, difficulty]);

  const generateMore = async () => {
    if (!apiKey) {
      setGenError(describeGeminiFailure("No Gemini key configured"));
      return;
    }
    setGenerating(true);
    setGenError("");
    try {
      const prompt = `Generate 5 realistic job interview questions for the "${category}" category.
Return ONLY a JSON array, no prose, no markdown fences. Each item exactly like:
{"q":"question text","difficulty":"Easy|Medium|Hard","tip":"one-sentence coaching tip for answering it well, under 25 words"}
Make them realistic and varied — avoid repeating the most cliché textbook examples.`;
      const raw = await callGemini(apiKey, prompt, { json: true });
      const parsed = tryParseJsonArray(raw);
      if (!parsed || !parsed.length) throw new Error("Couldn't parse a question set from the response.");
      const clean = parsed.filter((p) => p && p.q && p.tip);
      if (!clean.length) throw new Error("Response didn't match the expected question format.");
      setExtra((prev) => ({ ...prev, [category]: [...(prev[category] || []), ...clean] }));
    } catch (err) {
      setGenError(describeGeminiFailure(err?.message || String(err)));
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="page-pad">
      <SectionHeading eyebrow="Practice" title="Interview Preparation" sub="Question bank across five categories, plus a voice-practice mode." />

      <div className="tabs">
        {categories.map((c) => <button key={c} className={`tab ${category === c ? "tab-active" : ""}`} onClick={() => setCategory(c)}>{c}</button>)}
      </div>

      <div className="filter-bar mt-sm">
        <select value={difficulty} onChange={(e) => setDifficulty(e.target.value)}>
          {["All", "Easy", "Medium", "Hard"].map((d) => <option key={d}>{d}</option>)}
        </select>
        <button className={`btn ${voiceMode ? "btn-primary" : "btn-subtle"} btn-sm`} onClick={() => setVoiceMode((v) => !v)}>
          <Mic size={14} /> {voiceMode ? "Voice mode on" : "Try voice interview"}
        </button>
        <button className="btn btn-subtle btn-sm" disabled={!apiKey || generating} onClick={generateMore}>
          {generating ? <><Loader2 size={14} className="spin" /> Generating...</> : <><Wand2 size={14} /> Generate 5 more with AI</>}
        </button>
        <span className="muted">{questions.length} questions{extra[category]?.length ? ` (${extra[category].length} AI-generated)` : ""}</span>
      </div>
      {!apiKey && (
        <div className="muted mt-sm" style={{ fontSize: "0.92rem" }}>
          Gemini isn't configured yet, so AI generation is disabled. Add <code>VITE_GEMINI_API_KEY</code> to your .env file and restart the app, or keep using the built-in practice bank.
        </div>
      )}
      {genError && (
        <div className="notice mt-sm">
          <div className="row-between" style={{ alignItems: "flex-start" }}>
            <div style={{ display: "flex", gap: "8px", alignItems: "flex-start" }}>
              <AlertCircle size={14} style={{ marginTop: "3px" }} />
              <div>
                <div>{genError}</div>
                <div className="muted mt-sm" style={{ fontSize: "0.92rem" }}>
                  Fix: check your Gemini API key, make sure billing/quota is enabled, and restart the app. If you do not want live AI, the built-in practice bank will keep working.
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {!q ? (
        <Card className="mt"><EmptyState icon={FilterIcon} title="No questions at this difficulty" body="Try a different difficulty filter." /></Card>
      ) : voiceMode ? (
        <VoiceInterviewCard question={q} onScored={(s) => setScores((prev) => ({ ...prev, interview: s }))} />
      ) : (
        <Card className="mt interview-card">
          <div className="row-between">
            <Tag tone={q.difficulty === "Easy" ? "success" : q.difficulty === "Medium" ? "warning" : "danger"}>{q.difficulty}</Tag>
            <span className="muted">{idx + 1} / {questions.length}</span>
          </div>
          <h3 className="interview-q">{q.q}</h3>
          <div className="tip-box"><Zap size={14} /> {q.tip}</div>
          <div className="row-between mt">
            <button className="btn btn-subtle btn-sm" disabled={idx === 0} onClick={() => setIdx((i) => Math.max(0, i - 1))}><ChevronLeft size={14} /> Previous</button>
            <button className="btn btn-primary btn-sm" disabled={idx >= questions.length - 1} onClick={() => setIdx((i) => Math.min(questions.length - 1, i + 1))}>Next <ChevronRight size={14} /></button>
          </div>
        </Card>
      )}
    </div>
  );
}

function VoiceInterviewCard({ question, onScored }) {
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [report, setReport] = useState(null);
  const [supported, setSupported] = useState(true);
  const recognitionRef = useRef(null);

  useEffect(() => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { setSupported(false); return; }
    const rec = new SR();
    rec.continuous = true;
    rec.interimResults = true;
    rec.onresult = (e) => {
      let text = "";
      for (let i = 0; i < e.results.length; i++) text += e.results[i][0].transcript + " ";
      setTranscript(text.trim());
    };
    rec.onend = () => setListening(false);
    recognitionRef.current = rec;
  }, []);

  const speakQuestion = () => {
    if (!window.speechSynthesis) return;
    const utter = new SpeechSynthesisUtterance(question.q);
    window.speechSynthesis.speak(utter);
  };

  const toggleListen = () => {
    if (!recognitionRef.current) return;
    if (listening) { recognitionRef.current.stop(); setListening(false); }
    else { setTranscript(""); setReport(null); recognitionRef.current.start(); setListening(true); }
  };

  const scoreAnswer = () => {
    const words = transcript.trim().split(/\s+/).filter(Boolean);
    const wc = words.length;
    const fillerWords = (transcript.match(/\b(um|uh|like|you know)\b/gi) || []).length;
    const communication = Math.max(20, Math.min(100, 40 + wc * 1.2 - fillerWords * 6));
    const confidence = Math.max(20, Math.min(100, 100 - fillerWords * 8 - (wc < 15 ? 25 : 0)));
    const grammar = Math.max(20, Math.min(100, 95 - fillerWords * 5));
    const technical = Math.max(20, Math.min(100, 30 + Math.min(wc, 60)));
    const overall = Math.round((communication + confidence + grammar + technical) / 4);
    const r = { communication: Math.round(communication), confidence: Math.round(confidence), grammar: Math.round(grammar), technical: Math.round(technical), overall };
    setReport(r);
    onScored(overall);
  };

  return (
    <Card className="mt voice-card">
      <h3 className="interview-q">{question.q}</h3>
      <div className="tip-box"><Zap size={14} /> {question.tip}</div>

      {!supported && (
        <div className="notice"><AlertCircle size={14} /> Your browser doesn't expose the Web Speech API here (common inside sandboxed iframes). Type your answer instead — scoring still works.</div>
      )}

      <div className="voice-controls">
        <button className="btn btn-subtle btn-sm" onClick={speakQuestion}><Volume2 size={14} /> Hear question</button>
        {supported && (
          <button className={`btn btn-sm ${listening ? "btn-danger" : "btn-primary"}`} onClick={toggleListen}>
            {listening ? <><MicOff size={14} /> Stop</> : <><Mic size={14} /> Answer by voice</>}
          </button>
        )}
      </div>

      <textarea className="textarea mt-sm" rows={5} placeholder="Your answer (auto-fills from voice, or type directly)..." value={transcript} onChange={(e) => setTranscript(e.target.value)} />
      <div className="row-between mt-sm">
        <span className="muted">{transcript.trim().split(/\s+/).filter(Boolean).length} words</span>
        <button className="btn btn-primary btn-sm" disabled={!transcript.trim()} onClick={scoreAnswer}>Get feedback <Sparkles size={14} /></button>
      </div>

      {report && (
        <div className="voice-report mt">
          {[["Confidence", report.confidence], ["Communication", report.communication], ["Grammar", report.grammar], ["Technical", report.technical]].map(([label, val]) => (
            <div key={label} className="voice-metric">
              <span>{label}</span>
              <Bar1 value={val} colorVar="--teal" />
              <strong>{val}</strong>
            </div>
          ))}
          <div className="voice-overall">Overall score: <strong>{report.overall}/100</strong></div>
        </div>
      )}
    </Card>
  );
}

/* ============================================================
   PAGE: MCQ PRACTICE
   ============================================================ */

function McqPage() {
  const { setScores, apiKey } = useApp();
  const categories = Object.keys(MCQ_BANK);
  const [category, setCategory] = useState(categories[0]);
  const [idx, setIdx] = useState(0);
  const [selected, setSelected] = useState(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const [extra, setExtra] = useState({});
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState("");

  const questions = [...MCQ_BANK[category], ...(extra[category] || [])];
  const q = questions[idx];

  const reset = (cat) => { setCategory(cat); setIdx(0); setSelected(null); setScore(0); setFinished(false); setGenError(""); };

  const generateMore = async () => {
    if (!apiKey) {
      setGenError(describeGeminiFailure("No Gemini key configured"));
      return;
    }
    setGenerating(true);
    setGenError("");
    try {
      const prompt = `Generate 5 multiple-choice interview-prep questions for the category "${category}" for a job seeker.
Return ONLY a JSON array, no prose, no markdown fences. Each item must look exactly like:
{"q":"question text","options":["a","b","c","d"],"correct":0,"explanation":"why the correct option is right, under 30 words"}
"correct" is the zero-based index into "options". Make them different from common textbook examples and from each other.`;
      const raw = await callGemini(apiKey, prompt, { json: true });
      const parsed = tryParseJsonArray(raw);
      if (!parsed || !parsed.length) throw new Error("Couldn't parse a question set from the response.");
      const clean = parsed.filter((p) => p && Array.isArray(p.options) && p.options.length === 4 && typeof p.correct === "number");
      if (!clean.length) throw new Error("Response didn't match the expected question format.");
      setExtra((prev) => ({ ...prev, [category]: [...(prev[category] || []), ...clean] }));
    } catch (err) {
      setGenError(describeGeminiFailure(err?.message || String(err)));
    } finally {
      setGenerating(false);
    }
  };

  const choose = (i) => {
    if (selected !== null) return;
    setSelected(i);
    if (i === q.correct) setScore((s) => s + 1);
  };

  const next = () => {
    if (idx < questions.length - 1) { setIdx((i) => i + 1); setSelected(null); }
    else { setFinished(true); setScores((prev) => ({ ...prev, mcq: Math.round(((score + (selected === q.correct ? 1 : 0)) / questions.length) * 100) })); }
  };

  const leaderboard = [
    { name: "You", score: finished ? Math.round((score / questions.length) * 100) : null },
    { name: "Rohan V.", score: 92 }, { name: "Sneha T.", score: 86 }, { name: "Karthik B.", score: 78 }, { name: "Isha D.", score: 71 },
  ].filter((r) => r.score !== null).sort((a, b) => b.score - a.score);

  return (
    <div className="page-pad">
      <SectionHeading eyebrow="Practice" title="MCQ Practice" sub="Five categories, instant feedback, and explanations for every answer." />
      <div className="tabs">{categories.map((c) => <button key={c} className={`tab ${category === c ? "tab-active" : ""}`} onClick={() => reset(c)}>{c}</button>)}</div>
      <div className="row-between mt-sm">
        <span className="muted">{questions.length} questions in this set{extra[category]?.length ? ` (${extra[category].length} AI-generated)` : ""}</span>
        <button className="btn btn-subtle btn-sm" disabled={!apiKey || generating} onClick={generateMore}>
          {generating ? <><Loader2 size={14} className="spin" /> Generating...</> : <><Wand2 size={14} /> Generate 5 more with AI</>}
        </button>
      </div>
      {!apiKey && (
        <div className="muted mt-sm" style={{ fontSize: "0.92rem" }}>
          Gemini isn't configured yet, so AI generation is disabled. Add <code>VITE_GEMINI_API_KEY</code> to your .env file and restart the app, or keep using the built-in practice bank.
        </div>
      )}
      {genError && (
        <div className="notice mt-sm">
          <div className="row-between" style={{ alignItems: "flex-start" }}>
            <div style={{ display: "flex", gap: "8px", alignItems: "flex-start" }}>
              <AlertCircle size={14} style={{ marginTop: "3px" }} />
              <div>
                <div>{genError}</div>
                <div className="muted mt-sm" style={{ fontSize: "0.92rem" }}>
                  Fix: check your Gemini API key, make sure billing/quota is enabled, and restart the app. If you do not want live AI, the built-in practice bank will keep working.
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {!finished ? (
        <Card className="mt">
          <div className="row-between">
            <span className="muted">Question {idx + 1} of {questions.length}</span>
            <span className="muted">Score: {score}</span>
          </div>
          <div className="progress-track mt-sm"><div className="progress-fill" style={{ width: `${(idx / questions.length) * 100}%` }} /></div>
          <h3 className="interview-q mt">{q.q}</h3>
          <div className="mcq-options">
            {q.options.map((opt, i) => {
              let cls = "mcq-option";
              if (selected !== null) {
                if (i === q.correct) cls += " mcq-correct";
                else if (i === selected) cls += " mcq-wrong";
              }
              return <button key={i} className={cls} onClick={() => choose(i)}>{opt}</button>;
            })}
          </div>
          {selected !== null && (
            <div className="explain-box mt-sm">
              {selected === q.correct ? <CheckCircle2 size={14} color="var(--success)" /> : <XCircle size={14} color="var(--danger)" />}
              <span>{q.explanation}</span>
            </div>
          )}
          <div className="row-between mt">
            <span />
            <button className="btn btn-primary btn-sm" disabled={selected === null} onClick={next}>{idx < questions.length - 1 ? "Next question" : "Finish"} <ChevronRight size={14} /></button>
          </div>
        </Card>
      ) : (
        <div className="grid-2 mt">
          <Card>
            <div className="finish-score"><Trophy size={30} color="var(--warning)" /><h2>{score}/{questions.length}</h2><p>{Math.round((score / questions.length) * 100)}% correct in {category}</p></div>
            <button className="btn btn-primary" onClick={() => reset(category)}><RotateCcw size={14} /> Try again</button>
          </Card>
          <Card>
            <h4 className="card-title"><Trophy size={15} color="var(--warning)" /> Leaderboard (demo)</h4>
            <div className="leaderboard">
              {leaderboard.map((r, i) => (
                <div key={r.name} className={`leaderboard-row ${r.name === "You" ? "leaderboard-you" : ""}`}>
                  <span className="lb-rank">#{i + 1}</span><span className="lb-name">{r.name}</span><span className="lb-score">{r.score}</span>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}

/* ============================================================
   PAGE: CODING PRACTICE
   ============================================================ */

function CodingPage() {
  const { setScores } = useApp();
  const [problemIdx, setProblemIdx] = useState(0);
  const problem = CODING_PROBLEMS[problemIdx];
  const [code, setCode] = useState(problem.starter);
  const [results, setResults] = useState(null);
  const [finalScore, setFinalScore] = useState(null);

  const selectProblem = (i) => { setProblemIdx(i); setCode(CODING_PROBLEMS[i].starter); setResults(null); setFinalScore(null); };
  const resetToStarter = () => { setCode(problem.starter); setResults(null); setFinalScore(null); };

  const optimizationHints = (src) => {
    const hints = [];
    if (/for[\s\S]*for/.test(src)) hints.push("Nested loops detected — consider whether a hashmap/set can flatten this to O(n).");
    if ((src.match(/\n/g) || []).length > 40) hints.push("Solution is fairly long for this problem — look for redundant logic.");
    if (!/const|let/.test(src)) hints.push("Consider using const/let for clarity instead of implicit globals.");
    if (hints.length === 0) hints.push("No obvious red flags — looks reasonably tight.");
    return hints;
  };

  const valuesMatch = (actual, expected, orderIndependent) => {
    if (orderIndependent && Array.isArray(actual) && Array.isArray(expected)) {
      return JSON.stringify([...actual].sort()) === JSON.stringify([...expected].sort());
    }
    return JSON.stringify(actual) === JSON.stringify(expected);
  };

  const runCode = () => {
    if (!/function\s+solve/.test(code)) {
      setResults([{ error: "I can't find a `function solve(...)` in your code — the runner calls that exact function name." }]);
      return;
    }
    try {
      // eslint-disable-next-line no-new-func
      const factory = new Function(`"use strict";\n${code}\nreturn solve;`);
      const fn = factory();
      if (typeof fn !== "function") throw new Error("`solve` isn't a function after running your code.");
      const cases = problem.tests.map((t) => {
        let actual;
        try { actual = fn(...t.args); } catch (e) { actual = `Error: ${e.message}`; }
        const pass = valuesMatch(actual, t.expected, problem.orderIndependent);
        return { ...t, actual, pass };
      });
      setResults(cases);
      const passCount = cases.filter((c) => c.pass).length;
      const score = Math.round((passCount / cases.length) * 100);
      setFinalScore(score);
      setScores((prev) => ({ ...prev, coding: Math.max(prev.coding || 0, score) }));
    } catch (e) {
      const hint = /unsafe-eval|EvalError|Content Security Policy/i.test(e.message)
        ? " This browser tab's security policy may be blocking dynamic code execution — try opening this artifact in its own tab/window if that's available."
        : "";
      setResults([{ error: `${e.message}${hint}` }]);
    }
  };

  return (
    <div className="page-pad">
      <SectionHeading eyebrow="Practice" title="Coding Practice" sub="Real in-browser execution against test cases — plus complexity notes." />

      <div className="role-picker">
        {CODING_PROBLEMS.map((p, i) => (
          <button key={p.id} className={`chip ${problemIdx === i ? "chip-active" : ""}`} onClick={() => selectProblem(i)}>{p.title}</button>
        ))}
      </div>

      <div className="grid-2 mt">
        <Card>
          <div className="row-between">
            <h3>{problem.title}</h3>
            <Tag tone="success">{problem.difficulty}</Tag>
          </div>
          <p className="muted">{problem.prompt}</p>
          <textarea className="textarea code-editor" rows={12} value={code} onChange={(e) => setCode(e.target.value)} spellCheck={false} />
          <div className="row-between mt-sm">
            <span className="muted">{problem.complexityHint}</span>
            <div style={{ display: "flex", gap: 8 }}>
              <button className="btn btn-subtle btn-sm" onClick={resetToStarter}><RotateCcw size={14} /> Reset</button>
              <button className="btn btn-primary btn-sm" onClick={runCode}><Play size={14} /> Run & Submit</button>
            </div>
          </div>
        </Card>

        <Card>
          <h4 className="card-title">Results</h4>
          {!results && <EmptyState icon={Code2} title="No run yet" body="Click Run & Submit to test your solution against the sample cases." />}
          {results && !results[0]?.error && (
            <>
              <div className="test-results">
                {results.map((r, i) => (
                  <div key={i} className={`test-row ${r.pass ? "test-pass" : "test-fail"}`}>
                    {r.pass ? <CheckCircle2 size={14} /> : <XCircle size={14} />}
                    <span>Test {i + 1}: args={JSON.stringify(r.args)} → expected {JSON.stringify(r.expected)}, got {JSON.stringify(r.actual)}</span>
                  </div>
                ))}
              </div>
              {finalScore !== null && (
                <div className="finish-score mt">
                  <h2>{finalScore}/100</h2>
                  <p>{results.filter((r) => r.pass).length} of {results.length} test cases passed</p>
                </div>
              )}
              <h5 className="mini-title mt">Optimization suggestions</h5>
              <ul className="bullet-list">{optimizationHints(code).map((h, i) => <li key={i}>{h}</li>)}</ul>
            </>
          )}
          {results && results[0]?.error && <div className="notice"><AlertCircle size={14} /> {results[0].error}</div>}
        </Card>
      </div>
    </div>
  );
}

/* ============================================================
   PAGE: CHATBOT
   ============================================================ */

function chatbotReply(input) {
  const lower = input.toLowerCase();
  const hit = CHATBOT_RULES.find((r) => r.keys.some((k) => lower.includes(k)));
  if (hit) return hit.a;
  return "I don't have a canned answer for that in this demo, but in production this would be routed to an LLM with your resume and target role as context. Try asking about your resume, a skill roadmap, interview prep, or ATS score.";
}

function ChatbotPage() {
  const { apiKey, analysis } = useApp();
  const [messages, setMessages] = useState([
    { role: "bot", text: "Hey! I'm your career assistant. Ask me about your resume, a job you're eyeing, interview prep, or a skill roadmap." },
  ]);
  const [input, setInput] = useState("");
  const [thinking, setThinking] = useState(false);
  const [aiError, setAiError] = useState("");
  const endRef = useRef(null);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, thinking]);

  const examples = [
    "How can I improve my resume?", "Which skills should I learn?", "What jobs suit me?",
    "How do I crack TCS interview?", "How do I improve ATS score?", "How do I negotiate salary?",
    "What should my LinkedIn headline say?", "How do I explain a career gap?",
  ];

  const send = async (text) => {
    const t = (text ?? input).trim();
    if (!t) return;
    const history = [...messages, { role: "user", text: t }];
    setMessages(history);
    setInput("");
    setAiError("");

    if (apiKey) {
      setThinking(true);
      try {
        const contextLine = analysis
          ? `Their resume was analyzed with a resume score of ${analysis.resumeScore}/100, ATS score of ${analysis.atsScore}/100, and these detected skills: ${analysis.foundSkills.join(", ") || "none detected"}.`
          : "They haven't analyzed a resume in this app yet.";
        const convo = history.slice(-8).map((m) => `${m.role === "user" ? "User" : "Assistant"}: ${m.text}`).join("\n");
        const prompt = `You are a friendly, concise career coach embedded in a job-seeker's toolkit web app. ${contextLine}
Answer the user's latest message directly and practically in 2-5 sentences, plain text, no markdown headers.
Conversation so far:
${convo}
Assistant:`;
        const reply = await callGemini(apiKey, prompt);
        setMessages((m) => [...m, { role: "bot", text: reply.trim() }]);
      } catch (err) {
        setAiError(err.message);
        setMessages((m) => [...m, { role: "bot", text: `${chatbotReply(t)}\n\n(Gemini call failed — showing the built-in answer instead. ${err.message})` }]);
      } finally {
        setThinking(false);
      }
    } else {
      setThinking(true);
      setTimeout(() => {
        setMessages((m) => [...m, { role: "bot", text: chatbotReply(t) }]);
        setThinking(false);
      }, 450);
    }
  };

  return (
    <div className="page-pad">
      <SectionHeading
        eyebrow="Ask anything"
        title="AI Career Chatbot"
        sub={apiKey ? "Connected to Gemini — answers are generated live, not canned." : "Running on the built-in rule bank. Add VITE_GEMINI_API_KEY to your .env file for open-ended, non-repeating answers."}
      />
      <Card className="chat-card">
        <div className="chat-window">
          {messages.map((m, i) => (
            <div key={i} className={`chat-bubble ${m.role === "user" ? "chat-user" : "chat-bot"}`}>{m.text}</div>
          ))}
          {thinking && <div className="chat-bubble chat-bot chat-thinking"><Loader2 size={14} className="spin" /> Thinking...</div>}
          <div ref={endRef} />
        </div>
        {(!apiKey || aiError) && (
          <div className="notice mt-sm">
            <div className="row-between" style={{ alignItems: "flex-start" }}>
              <div style={{ display: "flex", gap: "8px", alignItems: "flex-start" }}>
                <AlertCircle size={14} style={{ marginTop: "3px" }} />
                <div>
                  <div>{describeGeminiFailure(apiKey ? aiError : "No Gemini key configured")}</div>
                  <div className="muted mt-sm" style={{ fontSize: "0.92rem" }}>
                    Fix: check your Gemini API key, make sure billing/quota is enabled, and restart the app. If you do not want live AI, the built-in practice bank will keep working.
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
        <div className="chat-examples">
          {examples.map((ex) => <button key={ex} className="chip" onClick={() => send(ex)}>{ex}</button>)}
        </div>
        <div className="chat-input-row">
          <input placeholder="Ask about your career..." value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => e.key === "Enter" && send()} />
          <button className="btn btn-primary btn-sm" disabled={thinking} onClick={() => send()}><Send size={14} /></button>
        </div>
      </Card>
    </div>
  );
}

/* ============================================================
   PAGE: DASHBOARD
   ============================================================ */

function DashboardPage({ go }) {
  const { analysis, scores, savedJobs } = useApp();
  const metrics = [
    { label: "Resume Score", value: scores.resume, icon: FileText, page: "resume" },
    { label: "ATS Score", value: scores.ats, icon: Target, page: "resume" },
    { label: "Interview Score", value: scores.interview, icon: Mic, page: "interview" },
    { label: "Coding Score", value: scores.coding, icon: Code2, page: "coding" },
    { label: "MCQ Score", value: scores.mcq, icon: ListChecks, page: "mcq" },
  ];

  const chartData = metrics.map((m) => ({ name: m.label.replace(" Score", ""), value: m.value || 0 }));
  const overall = Math.round(metrics.reduce((a, m) => a + (m.value || 0), 0) / metrics.length);

  const badges = [
    { label: "Resume Reviewed", earned: !!scores.resume },
    { label: "ATS Ready (70+)", earned: (scores.ats || 0) >= 70 },
    { label: "Interview Practiced", earned: !!scores.interview },
    { label: "Coding Solved", earned: !!scores.coding },
    { label: "Quiz Completed", earned: !!scores.mcq },
    { label: "Job Saved", earned: savedJobs.length > 0 },
  ];

  const PIE_COLORS = ["#8b5cf6", "#2dd4bf", "#fbbf24", "#fb7185", "#60a5fa"];

  return (
    <div className="page-pad">
      <SectionHeading eyebrow="Overview" title="Dashboard" sub="Every score from this session, in one place." />

      <div className="dash-grid">
        {metrics.map((m) => (
          <Card key={m.label} className="dash-metric" onClick={() => go(m.page)}>
            <div className="dash-metric-top"><m.icon size={16} /> <span>{m.label}</span></div>
            <div className="dash-metric-value">{m.value != null ? m.value : "—"}</div>
            <Bar1 value={m.value || 0} />
          </Card>
        ))}
      </div>

      <div className="grid-2 mt">
        <Card>
          <h4 className="card-title">Score comparison</h4>
          <div style={{ width: "100%", height: 240 }}>
            <ResponsiveContainer>
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                <XAxis dataKey="name" tick={{ fill: "#9498a8", fontSize: 11 }} />
                <YAxis tick={{ fill: "#9498a8", fontSize: 11 }} domain={[0, 100]} />
                <Tooltip contentStyle={{ background: "#14162280", border: "1px solid rgba(255,255,255,0.1)" }} />
                <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                  {chartData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card>
          <h4 className="card-title">Badges</h4>
          <div className="badge-grid">
            {badges.map((b) => (
              <div key={b.label} className={`badge ${b.earned ? "badge-earned" : ""}`}>
                <Award size={16} /><span>{b.label}</span>
              </div>
            ))}
          </div>
          <div className="overall-line">Overall readiness: <strong>{overall || 0}/100</strong></div>
        </Card>
      </div>

      <Card className="mt">
        <h4 className="card-title"><Bookmark size={15} /> Saved jobs ({savedJobs.length})</h4>
        {savedJobs.length === 0 ? <p className="muted">No saved jobs yet — bookmark roles from the Jobs tab.</p> : (
          <div className="tag-wrap">{savedJobs.map((j) => <Tag key={j.id}>{j.title} · {j.company}</Tag>)}</div>
        )}
      </Card>
    </div>
  );
}

/* ============================================================
   SHELL: Sidebar / Topbar / App
   ============================================================ */

const NAV = [
  { id: "home", label: "Home", icon: Sparkles },
  { id: "resume", label: "Resume Analyzer", icon: FileText },
  { id: "jobs", label: "Jobs", icon: Briefcase },
  { id: "skillgap", label: "Skill Gap", icon: Target },
  { id: "roadmap", label: "Career Roadmap", icon: MapIcon },
  { id: "interview", label: "Interview Prep", icon: Mic },
  { id: "mcq", label: "MCQ Practice", icon: ListChecks },
  { id: "coding", label: "Coding Practice", icon: Code2 },
  { id: "chatbot", label: "Career Chatbot", icon: MessageCircle },
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
];

export default function App() {
  const [page, setPage] = useState("home");
  const [navOpen, setNavOpen] = useState(false);
  const [theme, setTheme] = useState("dark");
  const [resumeText, setResumeText] = useState("");
  const [analysis, setAnalysis] = useState(null);
  const [scores, setScores] = useState({ resume: null, ats: null, interview: null, coding: null, mcq: null });
  const [savedJobs, setSavedJobs] = useState([]);
  const apiKey = ENV_GEMINI_KEY;

  const toggleSaveJob = (job) => {
    setSavedJobs((prev) => prev.some((j) => j.id === job.id) ? prev.filter((j) => j.id !== job.id) : [...prev, job]);
  };

  const go = (p) => { setPage(p); setNavOpen(false); window.scrollTo?.({ top: 0, behavior: "smooth" }); };

  const ctx = { resumeText, setResumeText, analysis, setAnalysis, scores, setScores, savedJobs, toggleSaveJob, apiKey };

  const renderPage = () => {
    switch (page) {
      case "home": return <HomePage go={go} />;
      case "resume": return <ResumeAnalyzerPage />;
      case "jobs": return <JobsPage />;
      case "skillgap": return <SkillGapPage />;
      case "roadmap": return <RoadmapPage />;
      case "interview": return <InterviewPrepPage />;
      case "mcq": return <McqPage />;
      case "coding": return <CodingPage />;
      case "chatbot": return <ChatbotPage />;
      case "dashboard": return <DashboardPage go={go} />;
      default: return <HomePage go={go} />;
    }
  };

  return (
    <AppContext.Provider value={ctx}>
      <div className="app-shell" data-theme={theme}>
        <style>{CSS}</style>
        <div className="bg-mesh">
          <span className="float-shape shape-1" />
          <span className="float-shape shape-2" />
          <span className="float-shape shape-3" />
        </div>

        <aside className={`sidebar ${navOpen ? "sidebar-open" : ""}`}>
          <div className="sidebar-brand"><Brain size={18} /> HireReady AI</div>
          <nav>
            {NAV.map((n) => (
              <button key={n.id} className={`nav-item ${page === n.id ? "nav-active" : ""}`} onClick={() => go(n.id)}>
                <n.icon size={16} /> {n.label}
              </button>
            ))}
          </nav>
          <div className="sidebar-foot">
            <div className="ai-status">
              <span className={`ai-dot ${apiKey ? "ai-dot-on" : ""}`} />
              {apiKey ? "Gemini AI connected" : "Gemini AI not configured — built-in practice bank is available"}
            </div>
            No login required — everything runs in this session.
          </div>
        </aside>

        <div className="main-col">
          <header className="topbar">
            <button className="icon-btn only-mobile" onClick={() => setNavOpen((o) => !o)}>{navOpen ? <X size={18} /> : <Menu size={18} />}</button>
            <div className="topbar-title">{NAV.find((n) => n.id === page)?.label}</div>
            <div className="topbar-right">
              <button className="icon-btn theme-toggle" onClick={() => setTheme((t) => (t === "dark" ? "light" : "dark"))} title="Toggle theme">
                {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
              </button>
              <button className="btn btn-subtle btn-sm" onClick={() => go("resume")}><Upload size={14} /> Upload resume</button>
            </div>
          </header>
          <main>
            <div key={page} className="page-anim">{renderPage()}</div>
          </main>
        </div>
      </div>
    </AppContext.Provider>
  );
}

/* ============================================================
   STYLES
   ============================================================ */

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap');

:root{
  --bg:#0a0b14; --bg-alt:#0d0f1a; --surface:rgba(255,255,255,0.045); --surface-hover:rgba(255,255,255,0.075);
  --border:rgba(255,255,255,0.09); --text:#f2f2f6; --text-dim:#9498a8; --text-faint:#5d6175;
  --violet:#8b5cf6; --teal:#2dd4bf; --gradient:linear-gradient(135deg,#8b5cf6 0%,#6d6ff2 45%,#2dd4bf 100%);
  --success:#34d399; --warning:#fbbf24; --danger:#fb7185; --radius:16px; --topbar-bg:rgba(10,11,20,0.7);
  --font-display:'Space Grotesk',sans-serif; --font-body:'Inter',sans-serif; --font-mono:'JetBrains Mono',monospace;
}
.app-shell[data-theme="light"]{
  --bg:#f6f6fb; --bg-alt:#ffffff; --surface:rgba(20,21,35,0.04); --surface-hover:rgba(20,21,35,0.07);
  --border:rgba(20,21,35,0.10); --text:#15161f; --text-dim:#585d72; --text-faint:#8a8ea3;
  --violet:#7c3aed; --teal:#0d9488; --gradient:linear-gradient(135deg,#7c3aed 0%,#6d28d9 45%,#0d9488 100%);
  --success:#0f9d68; --warning:#b45309; --danger:#dc2626; --topbar-bg:rgba(255,255,255,0.75);
}
*{box-sizing:border-box;}
.app-shell{ font-family:var(--font-body); background:var(--bg); color:var(--text); min-height:100vh; min-width:100vw; width:100%; display:flex; position:relative; overflow-x:hidden;
  transition: background-color .4s ease, color .4s ease; }
html, body, #root{ min-height:100%; min-width:100%; width:100%; margin:0; padding:0; }
body{ background:var(--bg); }
.app-shell, .app-shell *{ transition: background-color .3s ease, color .3s ease, border-color .3s ease; }
.bg-mesh{ position:fixed; inset:0; z-index:0; pointer-events:none; overflow:hidden;
  background: radial-gradient(600px circle at 15% 10%, rgba(139,92,246,0.16), transparent 55%),
              radial-gradient(500px circle at 90% 30%, rgba(45,212,191,0.12), transparent 55%),
              radial-gradient(700px circle at 50% 100%, rgba(139,92,246,0.08), transparent 60%);
  animation: meshDrift 22s ease-in-out infinite alternate;
}
.float-shape{ position:absolute; border-radius:100%; filter:blur(60px); opacity:0.5; }
.shape-1{ width:280px; height:280px; top:-60px; left:8%; background:radial-gradient(circle,var(--violet),transparent 70%); animation:floatShape 16s ease-in-out infinite; }
.shape-2{ width:220px; height:220px; top:40%; right:6%; background:radial-gradient(circle,var(--teal),transparent 70%); animation:floatShape 20s ease-in-out infinite reverse; }
.shape-3{ width:200px; height:200px; bottom:-40px; left:40%; background:radial-gradient(circle,var(--violet),transparent 70%); animation:floatShape 24s ease-in-out infinite; }
@keyframes meshDrift{ from{ transform:translate3d(0,0,0) scale(1); } to{ transform:translate3d(-1.5%,1.5%,0) scale(1.04); } }
@keyframes floatShape{ 0%,100%{ transform:translate(0,0) scale(1); } 50%{ transform:translate(24px,-28px) scale(1.08); } }
@keyframes pageFade{ from{ opacity:0; transform:translateY(8px); } to{ opacity:1; transform:translateY(0); } }
.page-anim{ animation:pageFade .35s ease both; }
@keyframes fadeInUp{ from{ opacity:0; transform:translateY(14px); } to{ opacity:1; transform:translateY(0); } }
.ai-status{ display:flex; align-items:center; gap:6px; font-weight:600; color:var(--text-dim); margin-bottom:6px; }
.ai-dot{ width:7px; height:7px; border-radius:100%; background:var(--text-faint); flex-shrink:0; }
.ai-dot-on{ background:var(--success); box-shadow:0 0 6px 1px var(--success); animation:pulseDot 2s ease-in-out infinite; }
@keyframes pulseDot{ 0%,100%{ opacity:1; } 50%{ opacity:0.4; } }
.theme-toggle svg{ transition: transform .4s ease; }
.theme-toggle:hover svg{ transform: rotate(20deg); }
h1,h2,h3,h4,h5{ font-family:var(--font-display); margin:0; font-weight:600; letter-spacing:-0.01em; }
p{ margin:0; color:var(--text-dim); line-height:1.6; }
button{ font-family:var(--font-body); cursor:pointer; }
select,input,textarea{ font-family:var(--font-body); }
.muted{ color:var(--text-faint); font-size:13px; }

/* Sidebar */
.sidebar{ width:238px; flex-shrink:0; background:var(--bg-alt); border-right:1px solid var(--border); padding:22px 14px; display:flex; flex-direction:column; position:sticky; top:0; height:100vh; z-index:10; }
.sidebar-brand{ font-family:var(--font-display); font-weight:700; font-size:15px; display:flex; align-items:center; gap:8px; padding:6px 10px 20px; color:var(--text); }
.sidebar-brand svg{ color:var(--violet); }
.sidebar nav{ display:flex; flex-direction:column; gap:3px; flex:1; }
.nav-item{ display:flex; align-items:center; gap:10px; background:transparent; border:none; color:var(--text-dim); padding:10px 12px; border-radius:10px; font-size:13.5px; text-align:left; transition:all .15s; }
.nav-item:hover{ background:var(--surface); color:var(--text); }
.nav-active{ background:var(--surface-hover); color:var(--text); box-shadow:inset 0 0 0 1px var(--border); }
.nav-active svg{ color:var(--violet); }
.sidebar-foot{ font-size:11px; color:var(--text-faint); padding:10px; border-top:1px solid var(--border); margin-top:10px; }

/* Topbar */
.main-col{ flex:1; min-width:0; position:relative; z-index:1; }
.topbar{ height:60px; display:flex; align-items:center; gap:12px; padding:0 26px; border-bottom:1px solid var(--border); backdrop-filter:blur(10px); background:var(--topbar-bg); position:sticky; top:0; z-index:5; }
.topbar-title{ font-family:var(--font-display); font-weight:600; font-size:15px; }
.topbar-right{ margin-left:auto; display:flex; align-items:center; gap:10px; }
.only-mobile{ display:none; }

.page-pad{ padding:32px 40px 60px; max-width:1180px; }

/* Section heading */
.section-heading{ margin-bottom:22px; }
.eyebrow{ display:inline-flex; align-items:center; gap:6px; font-size:11.5px; text-transform:uppercase; letter-spacing:0.08em; color:var(--teal); font-weight:600; margin-bottom:10px; }
.section-heading h2{ font-size:26px; margin-bottom:6px; }
.section-heading p{ max-width:560px; }

/* Cards / layout helpers */
.card{ background:var(--surface); border:1px solid var(--border); border-radius:var(--radius); padding:20px; animation:fadeInUp .5s ease both; }
.grid-2{ display:grid; grid-template-columns:1fr 1fr; gap:18px; }
.grid-3{ display:grid; grid-template-columns:repeat(3,1fr); gap:18px; }
.grid-span-2{ grid-column:span 2; }
.stack-gap{ display:flex; flex-direction:column; gap:18px; }
.mt{ margin-top:18px; } .mt-sm{ margin-top:10px; } .mb{ margin-bottom:18px; }
.row-between{ display:flex; align-items:center; justify-content:space-between; gap:10px; }
.card-title{ display:flex; align-items:center; gap:7px; font-size:13.5px; margin-bottom:12px; color:var(--text); }
.mini-title{ display:flex; align-items:center; gap:5px; font-size:12px; color:var(--text-dim); margin-bottom:6px; font-weight:600; }

/* Buttons */
.btn{ display:inline-flex; align-items:center; gap:7px; padding:11px 18px; border-radius:10px; border:1px solid transparent; font-size:13.5px; font-weight:600; transition:all .15s; }
.btn:active{ transform:scale(.96); }
.btn-primary{ background:var(--gradient); color:#0a0b14; }
.btn-primary:hover{ filter:brightness(1.08); transform:translateY(-1px); }
.btn-primary:disabled{ opacity:0.45; cursor:not-allowed; transform:none; }
.btn-ghost{ background:transparent; color:var(--text); border-color:var(--border); }
.btn-ghost:hover{ background:var(--surface); }
.btn-subtle{ background:var(--surface); color:var(--text); border-color:var(--border); }
.btn-subtle:hover{ background:var(--surface-hover); }
.btn-danger{ background:var(--danger); color:#1a0a0d; }
.btn-sm{ padding:8px 13px; font-size:12.5px; }
.icon-btn{ background:var(--surface); border:1px solid var(--border); color:var(--text-dim); width:34px; height:34px; border-radius:9px; display:inline-flex; align-items:center; justify-content:center; }
.icon-btn:hover{ background:var(--surface-hover); color:var(--text); }
.icon-btn:disabled{ opacity:0.35; }

/* Tags / chips */
.tag{ font-size:11.5px; padding:4px 10px; border-radius:100px; border:1px solid var(--border); background:var(--surface); color:var(--text-dim); }
.tag-success{ color:var(--success); border-color:rgba(52,211,153,0.3); background:rgba(52,211,153,0.08); }
.tag-warning{ color:var(--warning); border-color:rgba(251,191,36,0.3); background:rgba(251,191,36,0.08); }
.tag-danger{ color:var(--danger); border-color:rgba(251,113,133,0.3); background:rgba(251,113,133,0.08); }
.tag-wrap{ display:flex; flex-wrap:wrap; gap:6px; }
.chip{ padding:8px 14px; border-radius:100px; border:1px solid var(--border); background:var(--surface); color:var(--text-dim); font-size:12.5px; white-space:nowrap; }
.chip-active{ background:var(--gradient); color:#0a0b14; border-color:transparent; font-weight:600; }
.role-picker{ display:flex; gap:8px; flex-wrap:wrap; margin-bottom:20px; }

/* Home hero */
.hero{ display:grid; grid-template-columns:1.1fr 0.9fr; gap:40px; padding:60px 40px 30px; align-items:center; }
.hero-copy h1{ font-size:42px; line-height:1.12; margin-bottom:16px; }
.hero-copy p{ font-size:15px; max-width:460px; margin-bottom:26px; }
.hero-cta{ display:flex; gap:12px; margin-bottom:34px; }
.hero-stats{ display:flex; gap:34px; }
.hero-stats div{ display:flex; flex-direction:column; }
.hero-stats strong{ font-family:var(--font-display); font-size:20px; }
.hero-stats span{ font-size:11.5px; color:var(--text-faint); }

.hero-visual{ display:flex; justify-content:center; align-items:center; }
.scan-card-wrap{ position:relative; padding:18px 26px; }
.scan-doc{ position:relative; width:280px; background:var(--surface); border:1px solid var(--border); border-radius:18px; padding:24px; overflow:hidden; box-shadow:0 30px 60px -20px rgba(139,92,246,0.25); }
.scan-line{ position:absolute; left:0; right:0; height:2px; background:linear-gradient(90deg,transparent,var(--teal),transparent); box-shadow:0 0 16px 2px rgba(45,212,191,0.6); }
.scan-row{ display:flex; justify-content:space-between; align-items:center; padding:9px 0; border-bottom:1px dashed var(--border); font-size:12.5px; color:var(--text-dim); transition:opacity .3s; }
.scan-check{ color:var(--success); transition:opacity .3s; }
.scan-orbit{ position:absolute; font-size:11px; font-weight:500; padding:5px 12px; border-radius:100px; background:rgba(139,92,246,0.22); border:1px solid rgba(139,92,246,0.45); color:#ddd6fe; box-shadow:0 8px 20px rgba(0,0,0,0.3); backdrop-filter:blur(8px); z-index:10; }
.orbit-1{ top:2px; right:4px; } .orbit-2{ bottom:45px; right:-2px; } .orbit-3{ bottom:2px; left:12px; }

.features{ padding:50px 40px; }
.feature-grid{ display:grid; grid-template-columns:repeat(3,1fr); gap:16px; }
.feature-card{ text-align:left; background:var(--surface); border:1px solid var(--border); border-radius:var(--radius); padding:20px; color:var(--text); display:flex; flex-direction:column; gap:8px; transition:all .15s; }
.feature-card{ animation:fadeInUp .6s ease both; }
.feature-grid .feature-card:nth-child(1){animation-delay:.03s}.feature-grid .feature-card:nth-child(2){animation-delay:.09s}.feature-grid .feature-card:nth-child(3){animation-delay:.15s}.feature-grid .feature-card:nth-child(4){animation-delay:.21s}.feature-grid .feature-card:nth-child(5){animation-delay:.27s}.feature-grid .feature-card:nth-child(6){animation-delay:.33s}
.feature-card:hover{ background:var(--surface-hover); transform:translateY(-2px); border-color:rgba(139,92,246,0.35); }
.feature-icon{ width:36px; height:36px; border-radius:10px; background:var(--gradient); display:flex; align-items:center; justify-content:center; color:#0a0b14; }
.feature-card h3{ font-size:15px; }
.feature-card p{ font-size:12.5px; }
.feature-link{ margin-top:auto; font-size:12px; color:var(--teal); display:flex; align-items:center; gap:3px; }

.testimonials{ padding:20px 40px 50px; }
.testimonial-grid{ display:grid; grid-template-columns:repeat(3,1fr); gap:16px; }
.testimonial-card p{ font-size:13.5px; color:var(--text); margin:10px 0 16px; }
.testimonial-card{ animation:fadeInUp .6s ease both; }
.testimonial-grid .testimonial-card:nth-child(1){animation-delay:.03s}.testimonial-grid .testimonial-card:nth-child(2){animation-delay:.1s}.testimonial-grid .testimonial-card:nth-child(3){animation-delay:.17s}
.stars{ display:flex; gap:2px; }
.testimonial-person{ display:flex; align-items:center; gap:10px; }
.avatar{ width:32px; height:32px; border-radius:100px; background:var(--gradient); color:#0a0b14; font-weight:700; display:flex; align-items:center; justify-content:center; font-size:13px; }
.testimonial-person strong{ font-size:12.5px; display:block; }
.testimonial-person span{ font-size:11px; color:var(--text-faint); }

.site-footer{ display:flex; justify-content:space-between; gap:40px; padding:40px; border-top:1px solid var(--border); flex-wrap:wrap; }
.site-footer .brand{ display:flex; align-items:center; gap:7px; font-family:var(--font-display); font-weight:600; margin-bottom:10px; }
.site-footer p{ max-width:340px; font-size:12px; }
.footer-cols{ display:flex; gap:50px; }
.footer-cols h4{ font-size:12px; color:var(--text); margin-bottom:10px; }
.footer-cols a{ display:block; font-size:12.5px; color:var(--text-dim); margin-bottom:8px; cursor:pointer; }
.footer-cols a:hover{ color:var(--teal); }

/* Score ring */
.score-row{ display:flex; align-items:center; gap:24px; flex-wrap:wrap; }
.score-ring{ position:relative; }
.score-ring-label{ position:absolute; inset:0; display:flex; flex-direction:column; align-items:center; justify-content:center; }
.score-ring-value{ font-family:var(--font-display); font-size:22px; font-weight:700; }
.score-ring-sub{ font-size:10px; color:var(--text-faint); text-align:center; max-width:70px; }
.score-meta{ display:flex; flex-direction:column; gap:10px; font-size:12.5px; }
.score-meta div{ display:flex; justify-content:space-between; gap:20px; min-width:150px; }
.score-meta span{ color:var(--text-faint); }

/* Bars */
.bar1-track{ width:100%; height:8px; background:rgba(255,255,255,0.07); border-radius:100px; overflow:hidden; margin-top:8px; }
.bar1-fill{ height:100%; border-radius:100px; transition:width .6s ease; }
.progress-track{ width:100%; height:6px; background:rgba(255,255,255,0.07); border-radius:100px; overflow:hidden; }
.progress-fill{ height:100%; background:var(--gradient); transition:width .3s; }

/* Dropzone / textarea */
.dropzone{ border:1.5px dashed var(--border); border-radius:12px; padding:26px; text-align:center; cursor:pointer; transition:all .15s; margin-bottom:14px; }
.dropzone:hover, .dropzone-active{ border-color:var(--violet); background:rgba(139,92,246,0.06); }
.dropzone svg{ color:var(--violet); margin-bottom:8px; }
.dropzone p{ color:var(--text); font-size:13px; }
.dropzone-hint{ font-size:11px; color:var(--text-faint); }
.textarea{ width:100%; background:var(--bg); border:1px solid var(--border); border-radius:10px; padding:14px; color:var(--text); font-size:13px; line-height:1.6; resize:vertical; margin-bottom:12px; }
.textarea:focus, .select-full:focus, input:focus{ outline:none; border-color:var(--violet); }
.code-editor{ font-family:var(--font-mono); font-size:12.5px; background:#08090f; }
.bullet-list{ margin:0; padding-left:18px; display:flex; flex-direction:column; gap:7px; font-size:13px; color:var(--text-dim); }

/* Tabs */
.tabs{ display:flex; gap:6px; flex-wrap:wrap; border-bottom:1px solid var(--border); padding-bottom:12px; margin-bottom:4px; }
.tabs-compact{ border:none; padding:0; margin:0; }
.tab{ background:transparent; border:1px solid transparent; color:var(--text-dim); padding:8px 14px; border-radius:9px; font-size:13px; }
.tab:hover{ background:var(--surface); }
.tab-active{ background:var(--surface-hover); color:var(--text); border-color:var(--border); font-weight:600; }

/* Filters */
.filter-bar{ display:flex; gap:10px; flex-wrap:wrap; align-items:center; }
.search-box{ display:flex; align-items:center; gap:8px; background:var(--surface); border:1px solid var(--border); border-radius:9px; padding:9px 12px; flex:1; min-width:200px; }
.search-box input{ background:transparent; border:none; color:var(--text); font-size:13px; width:100%; }
.search-box input:focus{ outline:none; }
.search-box svg{ color:var(--text-faint); }
select, .select-full{ background:var(--surface); border:1px solid var(--border); color:var(--text); border-radius:9px; padding:9px 12px; font-size:13px; }
.select-full{ width:100%; }

/* Job cards */
.job-list{ display:flex; flex-direction:column; gap:12px; }
.job-card{ display:flex; gap:14px; align-items:flex-start; }
.job-card{ animation:fadeInUp .45s ease both; transition:transform .15s, background .15s; }
.job-card:hover{ transform:translateY(-2px); background:var(--surface-hover); }
.job-list .job-card:nth-child(1){animation-delay:.02s}.job-list .job-card:nth-child(2){animation-delay:.07s}.job-list .job-card:nth-child(3){animation-delay:.12s}.job-list .job-card:nth-child(4){animation-delay:.17s}.job-list .job-card:nth-child(5){animation-delay:.22s}
.job-logo{ width:42px; height:42px; border-radius:10px; background:var(--gradient); color:#0a0b14; font-weight:700; display:flex; align-items:center; justify-content:center; flex-shrink:0; }
.job-main{ flex:1; }
.job-top{ display:flex; align-items:center; gap:10px; }
.job-top h3{ font-size:15px; }
.job-sub{ font-size:12.5px; color:var(--text-dim); margin:3px 0 8px; }
.job-meta{ display:flex; gap:16px; font-size:12px; color:var(--text-faint); }
.job-meta span{ display:flex; align-items:center; gap:4px; }
.job-actions{ display:flex; flex-direction:column; gap:8px; align-items:flex-end; }
.pagination{ display:flex; align-items:center; justify-content:center; gap:14px; margin-top:20px; font-size:12.5px; color:var(--text-dim); }

/* Roadmap */
.roadmap{ display:flex; flex-direction:column; }
.roadmap-step{ display:flex; gap:16px; }
.roadmap-node{ display:flex; flex-direction:column; align-items:center; }
.roadmap-dot{ width:30px; height:30px; border-radius:100px; background:var(--gradient); color:#0a0b14; font-weight:700; font-size:12.5px; display:flex; align-items:center; justify-content:center; flex-shrink:0; }
.roadmap-line{ width:2px; flex:1; background:var(--border); margin:4px 0; min-height:20px; }
.roadmap-card{ flex:1; margin-bottom:14px; cursor:pointer; }
.roadmap-card{ animation:fadeInUp .5s ease both; transition:transform .15s,background .15s; }
.roadmap-card:hover{ transform:translateX(3px); background:var(--surface-hover); }

.roadmap-card h4{ font-size:14px; }
.roadmap-resources{ margin-top:12px; padding-top:12px; border-top:1px solid var(--border); }

/* Interview */
.interview-card{ max-width:640px; }
.interview-q{ font-size:19px; margin:14px 0; }
.tip-box{ display:flex; gap:8px; align-items:flex-start; font-size:12.5px; color:var(--text-dim); background:rgba(45,212,191,0.06); border:1px solid rgba(45,212,191,0.2); border-radius:9px; padding:10px 12px; }
.tip-box svg{ color:var(--teal); flex-shrink:0; margin-top:1px; }
.voice-card{ max-width:640px; }
.voice-controls{ display:flex; gap:10px; margin-top:14px; }
.voice-report{ display:flex; flex-direction:column; gap:10px; }
.voice-metric{ display:grid; grid-template-columns:110px 1fr 34px; align-items:center; gap:10px; font-size:12.5px; }
.voice-overall{ border-top:1px solid var(--border); padding-top:10px; margin-top:4px; font-size:13.5px; }
.notice{ display:flex; gap:8px; align-items:flex-start; font-size:12.5px; color:var(--warning); background:rgba(251,191,36,0.08); border:1px solid rgba(251,191,36,0.25); border-radius:9px; padding:10px 12px; margin:12px 0; }

/* MCQ */
.mcq-options{ display:flex; flex-direction:column; gap:9px; margin-top:14px; }
.mcq-option{ text-align:left; padding:12px 14px; border-radius:10px; border:1px solid var(--border); background:var(--surface); color:var(--text); font-size:13.5px; }
.mcq-option{ animation:fadeInUp .35s ease both; transition:transform .12s,background .12s,border-color .12s; }
.mcq-option:hover{ transform:translateX(2px); }
.mcq-options .mcq-option:nth-child(1){animation-delay:.02s}.mcq-options .mcq-option:nth-child(2){animation-delay:.06s}.mcq-options .mcq-option:nth-child(3){animation-delay:.1s}.mcq-options .mcq-option:nth-child(4){animation-delay:.14s}
.mcq-option:hover{ background:var(--surface-hover); }
.mcq-correct{ border-color:var(--success); background:rgba(52,211,153,0.1); }
.mcq-wrong{ border-color:var(--danger); background:rgba(251,113,133,0.1); }
.explain-box{ display:flex; gap:8px; align-items:flex-start; font-size:12.5px; color:var(--text-dim); background:var(--bg); border:1px solid var(--border); border-radius:9px; padding:10px 12px; }
.finish-score{ text-align:center; padding:10px 0 18px; }
.finish-score h2{ font-size:34px; margin:8px 0 4px; }
.finish-score p{ font-size:12.5px; }
.leaderboard{ display:flex; flex-direction:column; gap:6px; }
.leaderboard-row{ display:grid; grid-template-columns:34px 1fr 40px; align-items:center; padding:9px 10px; border-radius:8px; font-size:13px; }
.leaderboard-you{ background:rgba(139,92,246,0.12); border:1px solid rgba(139,92,246,0.3); }
.lb-rank{ color:var(--text-faint); }
.lb-score{ text-align:right; font-weight:600; }

/* Coding */
.test-results{ display:flex; flex-direction:column; gap:8px; }
.test-row{ display:flex; gap:8px; align-items:flex-start; font-size:12px; font-family:var(--font-mono); padding:8px 10px; border-radius:8px; }
.test-pass{ color:var(--success); background:rgba(52,211,153,0.08); }
.test-fail{ color:var(--danger); background:rgba(251,113,133,0.08); }

/* Chatbot */
.chat-card{ max-width:680px; display:flex; flex-direction:column; height:560px; }
.chat-window{ flex:1; overflow-y:auto; display:flex; flex-direction:column; gap:10px; padding-right:4px; }
.chat-bubble{ max-width:80%; padding:11px 14px; border-radius:14px; font-size:13.5px; line-height:1.5; }
.chat-bot{ align-self:flex-start; background:var(--surface); border:1px solid var(--border); border-bottom-left-radius:4px; }
.chat-user{ align-self:flex-end; background:var(--gradient); color:#0a0b14; border-bottom-right-radius:4px; font-weight:500; }
.chat-examples{ display:flex; flex-wrap:wrap; gap:6px; margin:12px 0; }
.chat-input-row{ display:flex; gap:8px; border-top:1px solid var(--border); padding-top:12px; }
.chat-input-row input{ flex:1; background:var(--surface); border:1px solid var(--border); border-radius:9px; padding:10px 12px; color:var(--text); font-size:13px; }
.chat-input-row input:focus{ outline:none; border-color:var(--violet); }

/* Dashboard */
.dash-grid{ display:grid; grid-template-columns:repeat(5,1fr); gap:14px; }
.dash-metric{ cursor:pointer; transition:all .15s; }
.dash-metric{ animation:fadeInUp .5s ease both; }
.dash-grid .dash-metric:nth-child(1){animation-delay:.02s}.dash-grid .dash-metric:nth-child(2){animation-delay:.07s}.dash-grid .dash-metric:nth-child(3){animation-delay:.12s}.dash-grid .dash-metric:nth-child(4){animation-delay:.17s}.dash-grid .dash-metric:nth-child(5){animation-delay:.22s}
.dash-metric:hover{ background:var(--surface-hover); }
.dash-metric-top{ display:flex; align-items:center; gap:7px; font-size:12px; color:var(--text-dim); margin-bottom:10px; }
.dash-metric-value{ font-family:var(--font-display); font-size:26px; margin-bottom:4px; }
.badge-grid{ display:grid; grid-template-columns:1fr 1fr; gap:10px; }
.badge{ display:flex; align-items:center; gap:8px; padding:9px 12px; border-radius:9px; border:1px solid var(--border); color:var(--text-faint); font-size:12px; }
.badge{ animation:fadeInUp .5s ease both; transition:transform .15s; }
.badge:hover{ transform:translateY(-1px); }
.badge-grid .badge:nth-child(1){animation-delay:.02s}.badge-grid .badge:nth-child(2){animation-delay:.06s}.badge-grid .badge:nth-child(3){animation-delay:.10s}.badge-grid .badge:nth-child(4){animation-delay:.14s}.badge-grid .badge:nth-child(5){animation-delay:.18s}.badge-grid .badge:nth-child(6){animation-delay:.22s}
.badge-earned{ color:var(--warning); border-color:rgba(251,191,36,0.3); background:rgba(251,191,36,0.06); }
.overall-line{ margin-top:14px; padding-top:14px; border-top:1px solid var(--border); font-size:13px; color:var(--text-dim); }

.modal-overlay{ position:fixed; inset:0; background:rgba(5,6,10,0.7); backdrop-filter:blur(3px); display:flex; align-items:center; justify-content:center; z-index:50; padding:20px; }
.modal{ background:var(--bg-alt); border:1px solid var(--border); border-radius:16px; padding:24px; max-width:440px; width:100%; box-shadow:0 30px 70px -20px rgba(0,0,0,0.6); }
.modal h3{ display:flex; align-items:center; gap:8px; font-size:15px; margin-bottom:10px; }
.modal p{ font-size:12.5px; margin-bottom:12px; }
.modal-input{ width:100%; background:var(--surface); border:1px solid var(--border); border-radius:9px; padding:10px 12px; color:var(--text); font-size:13px; margin-bottom:10px; }
.modal-input:focus{ outline:none; border-color:var(--violet); }
.spin{ animation:spin 1s linear infinite; }
@keyframes spin{ to{ transform:rotate(360deg); } }
.chat-thinking{ display:flex; align-items:center; gap:7px; color:var(--text-faint); font-style:italic; }
.live-banner{ border-color:rgba(45,212,191,0.25); background:rgba(45,212,191,0.04); }
.empty-state{ text-align:center; padding:36px 16px; }
.empty-icon{ width:48px; height:48px; border-radius:12px; background:var(--surface); border:1px solid var(--border); display:flex; align-items:center; justify-content:center; margin:0 auto 14px; color:var(--text-faint); }
.empty-state h3{ font-size:14.5px; margin-bottom:6px; }
.empty-state p{ font-size:12.5px; max-width:280px; margin:0 auto; }

@media (max-width: 980px){
  .hero{ grid-template-columns:1fr; padding:36px 20px; }
  .feature-grid, .testimonial-grid, .grid-3{ grid-template-columns:1fr; }
  .grid-2{ grid-template-columns:1fr; }
  .grid-span-2{ grid-column:span 1; }
  .dash-grid{ grid-template-columns:repeat(2,1fr); }
  .page-pad{ padding:22px 18px 50px; }
  .sidebar{ position:fixed; left:-260px; transition:left .2s; box-shadow:20px 0 40px rgba(0,0,0,0.4); }
  .sidebar-open{ left:0; }
  .only-mobile{ display:inline-flex; }
}
`;
