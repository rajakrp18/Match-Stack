# MatchStack ⚡
### Deterministic ATS Resume Linter & Freshness-First Job Radar

> **Stop getting swallowed by the ATS black hole.** Most "AI resume checkers" hallucinate random numbers by passing a PDF to an LLM. Real enterprise ATS platforms (Workday, Greenhouse, Lever, Taleo) do not read layouts with AI—they run deterministic, sequential text stream extractors.
>
> **MatchStack** pairs **layout-aware code-based ATS linting** with a **freshness-first job radar** that catches listings in the high-callback 24–48 hour early-applicant window.

---

## 🚀 Key Architectural Pillars

### 1. Deterministic ATS Parser & Stream Inspector
- **Raw Stream Visualization:** Displays the exact, sequential plain-text reading order an ATS text extractor sees.
- **Multi-Column Scrambling Detection:** Identifies two-column layouts where text bounding boxes overlap vertically, warning you when your bullet points get scrambled horizontally across columns.
- **Table & Graphics Trap Auditing:** Flags tables, text boxes, and invisible/scanned vector graphics that cause enterprise ATS parsers to discard work history.
- **Standard Hierarchy Enforcement:** Verifies standard section headings (`Experience`, `Skills`, `Education`, `Projects`) and flags non-standard headers (`Who I am`, `My Journey`) that get dumped into the unclassified reject bucket.

### 2. Bullet Point Quality & Google X-Y-Z Linter
- **Metric & Impact Density:** Detects numbers, percentages (`%`), latency (`ms`), dollar values (`$`), and scale metrics (`rps`, `users`).
- **Strong Action Verbs:** Checks whether bullets lead with high-impact engineering verbs (`Architected`, `Engineered`, `Optimized`, `Spearheaded`).
- **Passive Phrase Detection:** Highlights weak phrasing (`Responsible for`, `Worked on`, `Assisted with`) and provides one-click rewrites using the Google X-Y-Z formula: *Accomplished [X], measured by [Y], by doing [Z]*.

### 3. Job Description Keyword Gap Scorer
- Compares your parsed resume directly against any pasted Job Description.
- Identifies **Matching Skills**, **Missing Core Requirements**, and **High-Frequency JD Terms**.
- Produces an honest, weighted match score (0–100%) so you know whether you satisfy screening thresholds before applying.

### 4. Freshness-First Job Radar (24h - 48h Window)
- Ingests fresh postings from live developer job APIs.
- Filters strictly by posting age: **Past 24 Hours** (Early Apply Window), **Past 48 Hours**, and **Past 7 Days**.
- Ranks live postings in real-time by their match score against your uploaded resume.

### 5. Tailored Recruiter Outreach Generator
- Generates a concise, zero-fluff LinkedIn connection request and cold email pitch tailored to the company, role, and your matching skills.

---

## 🛠️ Tech Stack

- **Backend:** FastAPI, Python 3.13, Pydantic, `pdfplumber`, `pypdf`, `python-docx`, `httpx`
- **Frontend:** Next.js 14, React, Tailwind CSS, Lucide Icons
- **Storage & Vector Ready:** PostgreSQL + `pgvector` schema integration

---

## ⚡ Quickstart Guide

### 1. Backend Setup
```bash
# Navigate to backend
cd backend

# Create & activate virtual environment
python -m venv .venv
# Windows:
.\.venv\Scripts\activate
# Mac/Linux:
source .venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Start FastAPI server
uvicorn app.main:app --reload --port 8000
```
FastAPI documentation will be live at `http://127.0.0.1:8000/docs`.

### 2. Frontend Setup
```bash
# Navigate to frontend
cd frontend

# Install dependencies
npm install
npm install lucide-react

# Start Next.js development server
npm run dev
```
Open `http://localhost:3000` in your browser.

---

## 🧪 Testing the Engine
```bash
# Run deterministic ATS linter and job matcher test suite
$env:PYTHONPATH="backend"; .\backend\.venv\Scripts\python backend/tests/test_engine.py
```
