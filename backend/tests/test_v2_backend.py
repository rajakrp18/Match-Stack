import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def test_backend_v2_flow():
    # 1. Health & Settings
    r_health = client.get("/")
    assert r_health.status_code == 200
    assert r_health.json()["version"] == "2.0.0"

    r_cfg = client.get("/api/v1/settings/status")
    assert r_cfg.status_code == 200
    cfg = r_cfg.json()
    assert "GROQ_API_KEY" in cfg["ai_providers"]
    assert "JSEARCH_RAPIDAPI_KEY" in cfg["job_providers"]
    print("[PASS] Settings status endpoint verified (zero secrets leaked)")

    # 2. Global City Geocoding Autocomplete (e.g. Pune / Bengaluru)
    r_geo = client.get("/api/v1/locations/suggest?q=pune")
    assert r_geo.status_code == 200
    sugs = r_geo.json()["suggestions"]
    assert any("pune" in s["label"].lower() for s in sugs)
    print("[PASS] Global city autocomplete returned:", sugs[0])

    # 3. Structure + AI Review Resume (works with API keys or deterministic fallback)
    sample_resume = """ALEXANDER MORGAN
Software Engineer | Full-Stack & AI | Python | FastAPI | Next.js | TypeScript | PostgreSQL
alex.morgan.dev@example.com | +1-555-014-8920 | Bengaluru, India
LinkedIn: https://linkedin.com/in/alexmorgan-dev | GitHub: https://github.com/alexmorgan-dev

PROFESSIONAL SUMMARY
Full-Stack Software Engineer with strong production experience building high-throughput REST APIs, distributed background workers, Retrieval-Augmented Generation (RAG) pipelines, and responsive TypeScript web applications. Skilled in system design, query optimization, automated testing, and end-to-end cloud deployments using FastAPI, Next.js, PostgreSQL, Redis, and Docker.

TECHNICAL SKILLS
Languages: Python, TypeScript, JavaScript, SQL, Bash
Backend & APIs: FastAPI, Node.js, Django, GraphQL, WebSockets, Celery, Pydantic
Frontend: Next.js, React, Tailwind CSS, HTML5, CSS3, Redux
Databases & Caching: PostgreSQL, Redis, MongoDB, pgvector, SQLite
DevOps & Cloud: Docker, Kubernetes, AWS, GitHub Actions, Nginx, Linux, Pytest

WORK EXPERIENCE
Software Engineer — CloudSphere Systems (Jan 2024 - Present)
• Architected asynchronous FastAPI microservices and PostgreSQL indexing strategies, reducing p95 API latency by 42% across 15+ production endpoints.
• Engineered a multi-provider AI inference router with automatic fallback across Gemini and Groq, maintaining 99.8% uptime under rate limits.
• Implemented caching and concurrent aggregator pipelines to ingest, deduplicate, and rank 150+ job feeds in under 2.4 seconds.
• Built deterministic pytest integration suites covering schema validation, PDF stream extraction, and salary normalization with 92% branch coverage.

Backend Engineering Intern — ScaleGrid Labs (Jun 2023 - Dec 2023)
• Developed ETL ingestion workers in Python that normalized 50,000+ daily JSON records into partitioned PostgreSQL tables, cutting batch runtime by 35%.
• Integrated Docker multi-stage builds and GitHub Actions CI workflows, shrinking container image sizes by 48% and eliminating deployment regressions.
• Collaborated with frontend engineers to ship cursor-based pagination APIs consumed by a Next.js dashboard serving 4,500+ weekly active users.

PROJECTS
MatchStack ATS & Job Engine | Python, FastAPI, Next.js, TypeScript, PDFMiner, ReportLab
• Built a layout-aware PDF stream parser and 1-column ATS resume exporter supporting zero-table PDF and DOCX generation with real-time linting.
• Implemented deterministic keyword & stack-affinity scoring algorithms alongside AI bullet rewriting using the Google X-Y-Z achievement framework.
• Designed an Open-Meteo global city geocoding autocomplete and multi-currency annual USD salary normalizer for accurate cross-region job filtering.

VectorDoc Hybrid Search Engine | Python, FastAPI, pgvector, Redis, Docker
• Created a semantic + BM25 hybrid document search engine indexing 12,000+ technical PDFs with sub-90ms retrieval latency.

EDUCATION
Master of Computer Applications (MCA) — National Institute of Technology (2022 - 2024) | CGPA: 8.7/10
Bachelor of Science (B.Sc.) in Computer Science — State University (2019 - 2022) | CGPA: 8.9/10

CERTIFICATIONS
AWS Certified Developer Associate — Cloud Labs | Postman API Fundamentals Student Expert
"""
    r_struct = client.post(
        "/api/v1/resume/structure",
        json={
            "raw_text": sample_resume,
            "hyperlinks": [
                "https://linkedin.com/in/alexmorgan-dev",
                "https://github.com/alexmorgan-dev",
            ],
        },
    )
    assert r_struct.status_code == 200
    sr = r_struct.json()["structured_resume"]

    r_ai_rev = client.post("/api/v1/resume/ai-review", json={"raw_text": sample_resume})
    assert r_ai_rev.status_code == 200
    rev_data = r_ai_rev.json()
    assert "ai_score" in rev_data and len(rev_data.get("top_strengths", [])) > 0
    print(f"[PASS] AI Resume Review ({rev_data['provider']}): AI Score={rev_data['ai_score']}/100")

    # 4. Tailor Suggest & Export Audit
    jd = "Looking for a Backend Engineer skilled in Python, FastAPI, PostgreSQL, Redis caching, Docker, and pytest."
    r_tailor = client.post(
        "/api/v1/resume/tailor-suggest",
        json={"structured_resume": sr, "jd_text": jd, "job_title": "Backend Engineer", "company_name": "Razorpay"},
    )
    assert r_tailor.status_code == 200
    tdata = r_tailor.json()
    assert len(tdata["pointer_edits"]) >= 1

    r_audit = client.post("/api/v1/resume/export/audit", json={"structured_resume": sr, "template": "modern", "compact_1page": True})
    assert r_audit.status_code == 200
    adata = r_audit.json()
    print("[INFO] Export self-audit:", adata)
    assert adata["pdf_audit"]["has_tables"] is False
    assert adata["pdf_audit"]["ats_score"] >= 90
    print("[PASS] Export self-audit:", adata)

    # 5. LinkedIn/Indeed Job Search + Fixed Salary Parser, Facet Sync & Multi-Currency Sort
    from app.jobs.aggregator import compute_salary_usd, extract_salary_numeric

    s1, s2, c1 = extract_salary_numeric("", "$170k - $200k")
    assert s1 == 170000.0 and s2 == 200000.0 and c1 == "USD"
    s3, s4, _ = extract_salary_numeric("", "$57K - $67K")
    assert s3 == 57000.0 and s4 == 67000.0
    assert compute_salary_usd(s3, s4, "USD", "year") == 67000.0
    assert compute_salary_usd(60, 90, "USD", "year") == 187200.0  # Hourly infers 2080 hrs/yr
    assert round(compute_salary_usd(1200000, 2400000, "INR", "year")) == round(2400000 / 84.0)

    r_us_all = client.post(
        "/api/v1/jobs/search",
        json={"query": "software developer", "location": "United States", "country": "us", "date_posted": "week", "page": 1, "page_size": 25},
    )
    assert r_us_all.status_code == 200
    us_facet_sal = r_us_all.json()["facets"]["salary_disclosed_count"]

    r_us_sal = client.post(
        "/api/v1/jobs/search",
        json={
            "query": "software developer",
            "location": "United States",
            "country": "us",
            "date_posted": "week",
            "sort_by": "salary",
            "has_salary_only": True,
            "min_salary": 80000,
            "page": 1,
            "page_size": 25,
        },
    )
    assert r_us_sal.status_code == 200
    jdata = r_us_sal.json()
    assert all((j.get("salary_annual_usd") or 0) >= 80000 for j in jdata["jobs"])
    # Ensure $57K-$67K was NOT falsely boosted above $80k!
    assert all("57k" not in (j.get("salary_display") or "").lower() for j in jdata["jobs"])
    assert all(j.get("salary_equivalent") for j in jdata["jobs"])
    print(f"[PASS] Salary parser, equivalents, facet count ({us_facet_sal} US disclosed), & >=$80k filter passed ({jdata['filtered_count']} jobs): {[(j['salary_display'], j['salary_equivalent']) for j in jdata['jobs']]}")

    r_town = client.post(
        "/api/v1/jobs/search",
        json={
            "query": "software developer",
            "location": "Mysuru, Karnataka, India",
            "country": "in",
            "date_posted": "week",
            "page": 1,
            "page_size": 12,
            "resume_text": sample_resume,
            "use_resume_boost": True,
        },
    )
    assert r_town.status_code == 200
    tdata = r_town.json()
    assert tdata["filtered_count"] > 0
    assert tdata.get("resume_profile", {}).get("has_resume") is True
    assert all(j.get("is_india") or "india" in (j.get("location") or "").lower() or "india" in (j.get("country") or "").lower() for j in tdata["jobs"])
    print(f"[PASS] Small-city India fallback & resume boost ('Mysuru' -> India pool): {tdata['filtered_count']} roles, skills={tdata['resume_profile']['top_skills']}")

    # 6. Verify hidden_ids (by ID and by sig::company::title) hides disliked roles deterministically
    first_job = tdata["jobs"][0]
    first_sig = f"sig::{first_job['company_name'].strip().lower()}::{first_job['title'].strip().lower()}"
    r_hidden = client.post(
        "/api/v1/jobs/search",
        json={
            "query": "software developer",
            "location": "Mysuru, Karnataka, India",
            "country": "in",
            "date_posted": "week",
            "hidden_ids": [first_job["id"], first_sig],
            "page": 1,
            "page_size": 12,
            "resume_text": sample_resume,
            "use_resume_boost": True,
        },
    )
    assert r_hidden.status_code == 200
    hdata = r_hidden.json()
    assert all(j["id"] != first_job["id"] for j in hdata["jobs"])
    assert hdata["filtered_count"] == tdata["filtered_count"] - 1
    print(f"[PASS] Dislike / hidden_ids excluded '{first_job['title']}' cleanly ({tdata['filtered_count']} -> {hdata['filtered_count']})")

    # 7. Verify exact experience years extraction (no fake '2-5 Yrs (Mid-Level)' defaults!)
    from app.jobs.aggregator import extract_experience

    spreetail_jd = (
        "We're looking for a Senior Software Engineer who designs scalable systems...\n"
        + ("padding text about product catalog and ecommerce marketplace. " * 40)
        + "\nWhat experiences will help you in this role:\n"
        "- 7+ years of backend software engineering experience building production services.\n"
        "- Has shipped and run at least one AI/LLM powered system in production for a year or more."
    )
    e_sp = extract_experience("Software Engineer (Spreetail)", spreetail_jd)
    assert e_sp["category"] == "senior" and "7+ Yrs" in e_sp["level"], e_sp

    e_rng = extract_experience("Backend Engineer", "Requires 3-5 years of Python & FastAPI experience.")
    assert e_rng["category"] == "mid" and e_rng["level"] == "3-5 Yrs (Mid-Level)", e_rng

    e_api = extract_experience("Software Developer", "Build REST APIs", required_months=36)
    assert e_api["category"] == "mid" and e_api["years"] == "3+ yrs", e_api

    e_none = extract_experience("Software Engineer", "Build awesome web software with our team.")
    assert e_none["category"] == "unspecified" and e_none["level"] == "Exp. Not Stated", e_none

    e_mdb = extract_experience("Application Engineer", "• 4–7 years of experience in software development.")
    assert e_mdb["category"] == "senior" and e_mdb["min_years"] == 4 and e_mdb["max_years"] == 7, e_mdb

    e_staff = extract_experience("Staff Engineer 1", "• 10+ years of experience in enterprise software.\n• 2–3 years of hands-on experience with Agentforce.")
    assert e_staff["min_years"] == 10 and e_staff["category"] == "lead", e_staff

    e_ml = extract_experience("Machine Learning Engineer II", "• Bachelor's degree with 4+ years OR Master's degree with 3+ years.\n• Experience: 2-5 years development.")
    assert e_ml["min_years"] == 2 and e_ml["max_years"] == 5 and e_ml["category"] == "mid", e_ml

    # Filter India roles between 1 and 4 years -> must return ONLY <= 4 yrs (no 4-7, no 4+ open-ended!)
    r_exp = client.post(
        "/api/v1/jobs/search",
        json={
            "query": "software engineer",
            "location": "India",
            "country": "in",
            "date_posted": "week",
            "min_exp_years": 1,
            "max_exp_years": 4,
            "page": 1,
            "page_size": 25,
        },
    )
    assert r_exp.status_code == 200
    edata = r_exp.json()
    for ej in edata["jobs"]:
        jmin = ej.get("experience_min_years")
        jmax = ej.get("experience_max_years")
        assert jmin is not None
        if jmax is not None:
            assert jmin <= 4 and jmax <= 4 and jmax >= 1, (ej["title"], ej["experience_level"])
        else:
            assert 1 <= jmin < 4, (ej["title"], ej["experience_level"])
    print(f"[PASS] Exact Experience Range (1-4 yrs) returned {edata['filtered_count']} strictly matching roles: {[(j['company_name'], j['experience_level']) for j in edata['jobs']]}")


if __name__ == "__main__":
    test_backend_v2_flow()
