"""roadmap.py — step-by-step skill sequences per target role."""

from flask import Blueprint, jsonify, request

roadmap_bp = Blueprint("roadmap", __name__)

ROADMAPS = {
    "Frontend Developer": [
        {"title": "HTML & CSS Fundamentals", "desc": "Semantic markup, box model, flexbox, grid.", "resources": ["MDN Web Docs", "freeCodeCamp Responsive Web Design"]},
        {"title": "JavaScript (ES6+)", "desc": "Closures, async/await, array methods, the DOM.", "resources": ["javascript.info", "Eloquent JavaScript"]},
        {"title": "Git & GitHub", "desc": "Branching, PRs, resolving merge conflicts.", "resources": ["Git official docs", "GitHub Skills"]},
        {"title": "React", "desc": "Components, hooks, state management.", "resources": ["react.dev", "Epic React"]},
        {"title": "TypeScript", "desc": "Static typing for safer, larger codebases.", "resources": ["typescriptlang.org handbook"]},
        {"title": "Build Tools & Testing", "desc": "Vite/Webpack, Jest, React Testing Library.", "resources": ["Vite docs", "Testing Library docs"]},
        {"title": "Deployment", "desc": "CI/CD basics, Vercel/Netlify, performance audits.", "resources": ["web.dev", "Vercel docs"]},
        {"title": "Interview Preparation", "desc": "DSA fundamentals + system design basics for frontend.", "resources": ["This app's Interview Prep tab"]},
    ],
    "Backend Developer": [
        {"title": "Programming Fundamentals", "desc": "Python or Java, data structures, OOP.", "resources": ["Python docs", "CS50"]},
        {"title": "SQL & Databases", "desc": "Schema design, joins, indexing.", "resources": ["PostgreSQL tutorial", "SQLBolt"]},
        {"title": "APIs (REST)", "desc": "Flask/Django/Express, status codes, auth.", "resources": ["Flask docs", "REST API design guide"]},
        {"title": "Git & Version Control", "desc": "Branching strategy, code review workflow.", "resources": ["Git docs"]},
        {"title": "Docker", "desc": "Containerizing services for consistent environments.", "resources": ["Docker docs"]},
        {"title": "Cloud (AWS basics)", "desc": "EC2, S3, IAM fundamentals.", "resources": ["AWS free tier docs"]},
        {"title": "System Design Basics", "desc": "Caching, load balancing, scaling reads/writes.", "resources": ["Designing Data-Intensive Applications"]},
        {"title": "Interview Preparation", "desc": "DSA + backend system design mocks.", "resources": ["This app's Interview Prep tab"]},
    ],
    "Full Stack Developer": [
        {"title": "HTML/CSS/JS Core", "desc": "The building blocks of the web.", "resources": ["MDN Web Docs"]},
        {"title": "React Frontend", "desc": "Component architecture and state.", "resources": ["react.dev"]},
        {"title": "Node & Express", "desc": "Server-side JS, routing, middleware.", "resources": ["Express docs"]},
        {"title": "Databases (SQL + NoSQL)", "desc": "PostgreSQL and MongoDB basics.", "resources": ["MongoDB University"]},
        {"title": "Authentication", "desc": "Sessions, JWTs, OAuth basics.", "resources": ["Auth0 blog"]},
        {"title": "Docker & Deployment", "desc": "Containerize and ship both tiers.", "resources": ["Docker docs"]},
        {"title": "Testing End-to-End", "desc": "Unit + integration + E2E with Cypress/Playwright.", "resources": ["Playwright docs"]},
        {"title": "Interview Preparation", "desc": "Full-stack system design + DSA.", "resources": ["This app's Interview Prep tab"]},
    ],
    "Data Analyst": [
        {"title": "Excel & Spreadsheets", "desc": "Pivot tables, formulas, data cleaning.", "resources": ["ExcelJet"]},
        {"title": "SQL", "desc": "Aggregations, joins, window functions.", "resources": ["SQLBolt", "Mode SQL tutorial"]},
        {"title": "Python for Analysis", "desc": "pandas, numpy, data wrangling.", "resources": ["Python for Data Analysis (book)"]},
        {"title": "Data Visualization", "desc": "Tableau or Power BI dashboards.", "resources": ["Tableau Public gallery"]},
        {"title": "Statistics Fundamentals", "desc": "Distributions, hypothesis testing, correlation.", "resources": ["Khan Academy Statistics"]},
        {"title": "Storytelling with Data", "desc": "Turning analysis into decisions.", "resources": ["Storytelling with Data (book)"]},
        {"title": "Interview Preparation", "desc": "Case studies + SQL/Excel drills.", "resources": ["This app's Interview Prep tab"]},
    ],
    "Data Scientist": [
        {"title": "Python & Statistics", "desc": "numpy, pandas, probability foundations.", "resources": ["Python for Data Analysis"]},
        {"title": "SQL", "desc": "Querying at scale for feature extraction.", "resources": ["SQLBolt"]},
        {"title": "Machine Learning Basics", "desc": "Regression, classification, evaluation metrics.", "resources": ["scikit-learn docs"]},
        {"title": "Deep Learning", "desc": "Neural nets with TensorFlow/PyTorch.", "resources": ["deeplearning.ai"]},
        {"title": "Feature Engineering", "desc": "Turning raw data into model-ready signals.", "resources": ["Kaggle Learn"]},
        {"title": "Model Deployment", "desc": "Serving models via APIs, monitoring drift.", "resources": ["MLOps guides"]},
        {"title": "Interview Preparation", "desc": "ML theory + take-home case studies.", "resources": ["This app's Interview Prep tab"]},
    ],
    "DevOps Engineer": [
        {"title": "Linux & Shell", "desc": "File system, permissions, shell scripting.", "resources": ["Linux Journey"]},
        {"title": "Git & CI/CD", "desc": "Pipelines with GitHub Actions/Jenkins.", "resources": ["GitHub Actions docs"]},
        {"title": "Docker", "desc": "Images, containers, multi-stage builds.", "resources": ["Docker docs"]},
        {"title": "Kubernetes", "desc": "Pods, services, deployments, scaling.", "resources": ["kubernetes.io docs"]},
        {"title": "Cloud (AWS)", "desc": "VPC, EC2, IAM, S3 at a working level.", "resources": ["AWS docs"]},
        {"title": "Monitoring & Logging", "desc": "Prometheus, Grafana, centralized logs.", "resources": ["Prometheus docs"]},
        {"title": "Interview Preparation", "desc": "Infra troubleshooting scenarios.", "resources": ["This app's Interview Prep tab"]},
    ],
}


@roadmap_bp.route("/roadmap", methods=["GET"])
def get_roadmap():
    role = request.args.get("role", "Frontend Developer")
    if role not in ROADMAPS:
        return jsonify({"error": f"Unknown role '{role}'.", "availableRoles": list(ROADMAPS.keys())}), 404
    return jsonify({"role": role, "steps": ROADMAPS[role]})


@roadmap_bp.route("/roadmap/roles", methods=["GET"])
def list_roles():
    return jsonify({"roles": list(ROADMAPS.keys())})
