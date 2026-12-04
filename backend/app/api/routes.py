import datetime
import json
import re
from typing import Any, Dict, List, Optional

import httpx
from dotenv import set_key
from fastapi import APIRouter, File, HTTPException, Response, UploadFile
from pydantic import BaseModel

from app.core.config import ENV_PATH, settings
from app.engine.ai_client import AIClient
from app.engine.ats_linter import ATSLinter
from app.engine.exporter import (
    generate_ats_docx,
    generate_ats_pdf,
    self_audit_exported_docx,
    self_audit_exported_pdf,
)
from app.engine.matcher import JobMatcher
from app.engine.rewriter import BulletRewriter
from app.engine.tailor import (
    flatten_structured_resume,
    parse_resume_to_structure,
    suggest_resume_edits,
)
from app.jobs.aggregator import JobAggregator
from app.jobs.cache import job_cache
from app.parsers.docx_parser import DocxParser
from app.parsers.pdf_parser import PDFParser

router = APIRouter()


class TextResumeRequest(BaseModel):
    raw_text: str
    hyperlinks: Optional[List[str]] = None


class StructureResumeRequest(BaseModel):
    raw_text: str
    hyperlinks: Optional[List[str]] = None


class TailorSuggestRequest(BaseModel):
    structured_resume: Dict[str, Any]
    jd_text: str
    job_title: Optional[str] = ""
    company_name: Optional[str] = ""


class RescoreRequest(BaseModel):
    structured_resume: Dict[str, Any]
    jd_text: Optional[str] = ""


class ExportResumeRequest(BaseModel):
    structured_resume: Dict[str, Any]
    template: Optional[str] = "classic"
    compact_1page: Optional[bool] = False
    filename: Optional[str] = "MatchStack_Tailored_Resume"


class JDMatchRequest(BaseModel):
    resume_text: str
    jd_text: str
    detected_skills: Optional[Dict[str, List[str]]] = None


class BulletRewriteRequest(BaseModel):
    bullet: Optional[str] = ""
    target_role: Optional[str] = "Software Engineer"


class OutreachRequest(BaseModel):
    candidate_name: str
    target_role: str
    company_name: str
    top_skills: List[str]


class CoverLetterRequest(BaseModel):
    candidate_name: str = "Candidate"
    target_role: str = "Software Engineer"
    company_name: str = "Company"
    top_skills: List[str] = []
    jd_text: Optional[str] = ""
    resume_text: Optional[str] = ""
    tone: Optional[str] = "technical"


class AutoApplyAnswersRequest(BaseModel):
    candidate_name: str = "Candidate"
    target_role: str = "Software Engineer"
    company_name: str = "Target Company"
    top_skills: List[str] = ["Python", "FastAPI", "PostgreSQL"]
    custom_question: Optional[str] = None
    jd_text: Optional[str] = ""
    resume_text: Optional[str] = ""


class JobSearchRequest(BaseModel):
    query: Optional[str] = "software developer"
    location: Optional[str] = "India"
    country: Optional[str] = "in"
    date_posted: Optional[str] = "week"
    custom_date_from: Optional[str] = None
    workplace_types: Optional[List[str]] = None
    experience_levels: Optional[List[str]] = None
    min_exp_years: Optional[float] = None
    max_exp_years: Optional[float] = None
    employment_types: Optional[List[str]] = None
    companies: Optional[List[str]] = None
    skills: Optional[List[str]] = None
    publishers: Optional[List[str]] = None
    min_salary: Optional[float] = None
    has_salary_only: bool = False
    direct_ats_only: bool = False
    include_deep_web: bool = False
    hidden_ids: Optional[List[str]] = None
    sort_by: Optional[str] = "relevance"
    page: int = 1
    page_size: int = 12
    force_refresh: bool = False
    resume_text: Optional[str] = ""
    detected_skills: Optional[Dict[str, List[str]]] = None
    use_resume_boost: bool = True


class JobRadarRequest(BaseModel):
    resume_text: str
    detected_skills: Dict[str, List[str]]
    query: Optional[str] = "python"
    max_hours: Optional[int] = 48
    location: Optional[str] = "all"
    country: Optional[str] = "all"
    city: Optional[str] = "all"
    role: Optional[str] = "all"
    experience: Optional[str] = "all"
    custom_date_from: Optional[str] = None
    custom_date_to: Optional[str] = None
    target_role: Optional[str] = None


class APIKeysUpdateRequest(BaseModel):
    GEMINI_API_KEY: Optional[str] = None
    GROQ_API_KEY: Optional[str] = None
    SERPER_API_KEY: Optional[str] = None
    SEARCHAPI_API_KEY: Optional[str] = None
    JSEARCH_RAPIDAPI_KEY: Optional[str] = None
    ADZUNA_APP_ID: Optional[str] = None
    ADZUNA_APP_KEY: Optional[str] = None


def _mask_secret(val: Optional[str]) -> Dict[str, Any]:
    if not val:
        return {"configured": False, "preview": ""}
    s = str(val).strip()
    return {"configured": True, "preview": f"••••{s[-4:]}" if len(s) > 4 else "••••"}


@router.get("/settings/status")
def get_settings_status():
    """Returns configured status (never exposing raw secrets) for all integrated AI and job search providers."""
    return {
        "ai_providers": {
            "GEMINI_API_KEY": _mask_secret(settings.GEMINI_API_KEY),
            "GROQ_API_KEY": _mask_secret(settings.GROQ_API_KEY),
        },
        "job_providers": {
            "JSEARCH_RAPIDAPI_KEY": _mask_secret(settings.JSEARCH_RAPIDAPI_KEY),
            "SERPER_API_KEY": _mask_secret(settings.SERPER_API_KEY),
            "SEARCHAPI_API_KEY": _mask_secret(settings.SEARCHAPI_API_KEY),
            "ADZUNA_APP_ID": _mask_secret(settings.ADZUNA_APP_ID),
        },
        "zero_key_feeds": ["Greenhouse Direct ATS", "Himalayas", "Jobicy", "Remotive"],
    }


@router.post("/settings/keys")
def update_api_keys(req: APIKeysUpdateRequest):
    """Updates runtime API keys and persists them to backend/.env cleanly."""
    ENV_PATH.parent.mkdir(parents=True, exist_ok=True)
    if not ENV_PATH.exists():
        ENV_PATH.write_text("", encoding="utf-8")

    updated = []
    for field in [
        "GEMINI_API_KEY",
        "GROQ_API_KEY",
        "SERPER_API_KEY",
        "SEARCHAPI_API_KEY",
        "JSEARCH_RAPIDAPI_KEY",
        "ADZUNA_APP_ID",
        "ADZUNA_APP_KEY",
    ]:
        val = getattr(req, field, None)
        if val is not None and val.strip():
            clean_val = val.strip()
            setattr(settings, field, clean_val)
            set_key(str(ENV_PATH), field, clean_val)
            updated.append(field)

    return {"updated": updated, "status": get_settings_status()}


@router.post("/resume/upload")
async def upload_resume(file: UploadFile = File(...)):
    """Parses PDF or DOCX file, extracts ATS text stream + links, and runs deterministic ATS linting."""
    filename = (file.filename or "resume.pdf").lower()
    contents = await file.read()

    if filename.endswith(".pdf"):
        parse_result = PDFParser.extract(contents)
        hyperlinks = parse_result.hyperlinks
    elif filename.endswith(".docx") or filename.endswith(".doc"):
        parse_result = DocxParser.extract(contents)
        hyperlinks = []
    else:
        raise HTTPException(
            status_code=400,
            detail="Unsupported file format. Please upload a PDF (.pdf) or Word document (.docx).",
        )

    linter = ATSLinter(
        raw_text=parse_result.raw_text,
        lines=parse_result.lines,
        layout_warnings=parse_result.layout_warnings,
    )
    report = linter.lint()

    return {
        "filename": file.filename,
        "parse_details": parse_result.to_dict(),
        "ats_report": report,
        "hyperlinks": hyperlinks,
    }


@router.post("/resume/upload-structured")
async def upload_and_structure_resume(file: UploadFile = File(...)):
    """Uploads PDF/DOCX, runs deterministic ATS audit, and converts directly into structured editable JSON."""
    res = await upload_resume(file)
    structured_res = await parse_resume_to_structure(
        res["parse_details"]["raw_text"],
        res.get("hyperlinks") or res["parse_details"].get("hyperlinks") or [],
    )
    return {
        **res,
        **structured_res,
    }


@router.post("/resume/lint-text")
async def lint_resume_text(req: TextResumeRequest):
    lines = [line.strip() for line in req.raw_text.splitlines() if line.strip()]
    linter = ATSLinter(raw_text=req.raw_text, lines=lines)
    report = linter.lint()
    return {
        "parse_details": {
            "raw_text": req.raw_text,
            "lines_preview": lines[:100],
            "page_count": 1,
            "layout_warnings": [],
            "detected_columns": 1,
            "has_tables": False,
            "char_count": len(req.raw_text),
            "word_count": len(req.raw_text.split()),
            "hyperlinks": req.hyperlinks or [],
        },
        "ats_report": report,
    }


@router.post("/resume/structure")
async def structure_resume(req: StructureResumeRequest):
    """Converts pasted or uploaded resume text into editable structured sections (Header, Summary, Skills, Experience, Projects, Education)."""
    return await parse_resume_to_structure(req.raw_text, req.hyperlinks or [])


@router.post("/resume/tailor-suggest")
async def suggest_tailor_edits(req: TailorSuggestRequest):
    """Analyzes structured resume vs Target JD and suggests specific pointer/project/skill edits BEFORE generating."""
    if not req.jd_text.strip():
        raise HTTPException(status_code=400, detail="Job description text is required.")
    return await suggest_resume_edits(
        structured_resume=req.structured_resume,
        jd_text=req.jd_text,
        job_title=req.job_title or "",
        company_name=req.company_name or "",
    )


@router.post("/resume/rescore")
async def rescore_structured_resume(req: RescoreRequest):
    """Recalculates both ATS readability score and JD keyword match score after user accepts/edits suggestions."""
    flat = flatten_structured_resume(req.structured_resume)
    lines = [l.strip() for l in flat.splitlines() if l.strip()]
    ats_report = ATSLinter(raw_text=flat, lines=lines).lint()
    jd_report = None
    if req.jd_text and req.jd_text.strip():
        jd_report = JobMatcher(resume_text=flat, resume_skills=ats_report.get("detected_skills", {})).match_against_jd(req.jd_text)
    return {
        "flattened_text": flat,
        "ats_report": ats_report,
        "jd_report": jd_report,
    }


@router.post("/resume/export/audit")
async def audit_resume_before_export(req: ExportResumeRequest):
    """Generates both PDF and DOCX internally and returns real self-audit verification metrics (zero tables, 1 col, page count)."""
    pdf_bytes = generate_ats_pdf(
        req.structured_resume,
        template=req.template or "classic",
        compact_1page=bool(req.compact_1page),
    )
    docx_bytes = generate_ats_docx(
        req.structured_resume,
        template=req.template or "classic",
        compact_1page=bool(req.compact_1page),
    )
    return {
        "pdf_audit": self_audit_exported_pdf(pdf_bytes),
        "docx_audit": self_audit_exported_docx(docx_bytes),
    }


@router.post("/resume/export/pdf")
async def export_resume_pdf(req: ExportResumeRequest):
    """Generates a glitch-free, single-column selectable vector ATS PDF with clickable links."""
    pdf_bytes = generate_ats_pdf(
        req.structured_resume,
        template=req.template or "classic",
        compact_1page=bool(req.compact_1page),
    )
    audit = self_audit_exported_pdf(pdf_bytes)
    safe_name = re.sub(r"[^a-zA-Z0-9_\-]", "_", req.filename or "MatchStack_Resume").strip("_") or "MatchStack_Resume"
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={
            "Content-Disposition": f'attachment; filename="{safe_name}.pdf"',
            "X-ATS-Audit": json.dumps(audit),
        },
    )


@router.post("/resume/export/docx")
async def export_resume_docx(req: ExportResumeRequest):
    """Generates a clean, editable Microsoft Word (.docx) ATS resume without tables or layout traps."""
    docx_bytes = generate_ats_docx(
        req.structured_resume,
        template=req.template or "classic",
        compact_1page=bool(req.compact_1page),
    )
    audit = self_audit_exported_docx(docx_bytes)
    safe_name = re.sub(r"[^a-zA-Z0-9_\-]", "_", req.filename or "MatchStack_Resume").strip("_") or "MatchStack_Resume"
    return Response(
        content=docx_bytes,
        media_type="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        headers={
            "Content-Disposition": f'attachment; filename="{safe_name}.docx"',
            "X-ATS-Audit": json.dumps(audit),
        },
    )


@router.post("/match/job-description")
async def match_job_description(req: JDMatchRequest):
    skills = req.detected_skills or {}
    matcher = JobMatcher(resume_text=req.resume_text, resume_skills=skills)
    return matcher.match_against_jd(req.jd_text)


@router.post("/bullets/rewrite")
async def rewrite_bullet(req: BulletRewriteRequest):
    return BulletRewriter.rewrite_bullet(req.bullet, req.target_role)


@router.post("/outreach/generate")
async def generate_outreach(req: OutreachRequest):
    return BulletRewriter.generate_recruiter_pitch(
        req.candidate_name, req.target_role, req.company_name, req.top_skills
    )


@router.post("/cover-letter/generate")
async def generate_cover_letter(req: CoverLetterRequest):
    return await BulletRewriter.generate_cover_letter_ai(
        candidate_name=req.candidate_name,
        target_role=req.target_role,
        company_name=req.company_name,
        top_skills=req.top_skills,
        jd_summary=req.jd_text or "",
        resume_text=req.resume_text or "",
        tone=req.tone or "technical",
    )


@router.post("/auto-apply/answers")
async def generate_auto_apply_answers(req: AutoApplyAnswersRequest):
    return await BulletRewriter.generate_screener_answers_ai(
        candidate_name=req.candidate_name,
        target_role=req.target_role,
        company_name=req.company_name,
        top_skills=req.top_skills,
        custom_question=req.custom_question,
        resume_text=req.resume_text or "",
        jd_summary=req.jd_text or "",
    )


@router.post("/jobs/search")
async def search_jobs_advanced(req: JobSearchRequest):
    """LinkedIn + Indeed style dynamic multi-source job search with live facet counts and SQLite caching."""
    return await JobAggregator.search_jobs(
        query=req.query or "software developer",
        location=req.location or "India",
        country=req.country or "in",
        date_posted=req.date_posted or "week",
        custom_date_from=req.custom_date_from,
        workplace_types=req.workplace_types,
        experience_levels=req.experience_levels,
        min_exp_years=req.min_exp_years,
        max_exp_years=req.max_exp_years,
        employment_types=req.employment_types,
        companies=req.companies,
        skills=req.skills,
        publishers=req.publishers,
        min_salary=req.min_salary,
        has_salary_only=req.has_salary_only,
        direct_ats_only=req.direct_ats_only,
        include_deep_web=req.include_deep_web,
        hidden_ids=req.hidden_ids,
        sort_by=req.sort_by or "relevance",
        page=req.page,
        page_size=req.page_size,
        resume_text=req.resume_text or "",
        detected_skills=req.detected_skills or {},
        use_resume_boost=req.use_resume_boost,
        force_refresh=req.force_refresh,
    )


@router.post("/jobs/cache/clear")
def clear_job_cache():
    removed = job_cache.clear_all()
    return {"cleared_entries": removed}


@router.get("/jobs/fresh")
async def get_fresh_jobs(query: str = "python", max_hours: int = 48):
    jobs = await JobAggregator.fetch_fresh_jobs(query=query, max_hours=max_hours)
    return {"count": len(jobs), "max_hours": max_hours, "jobs": jobs}


@router.post("/jobs/radar")
async def get_job_radar(req: JobRadarRequest):
    effective_hours = req.max_hours or 48
    if req.custom_date_from:
        try:
            from_dt = datetime.datetime.fromisoformat(req.custom_date_from.replace("Z", ""))
            now_dt = datetime.datetime.now()
            effective_hours = max(24, int((now_dt - from_dt).total_seconds() / 3600))
        except Exception:
            pass

    date_p = "24h" if effective_hours <= 24 else ("3d" if effective_hours <= 72 else ("7d" if effective_hours <= 168 else "month"))
    loc = req.city if (req.city and req.city != "all") else ("India" if req.country == "india" or req.location == "india" else "")
    res = await JobAggregator.search_jobs(
        query=req.query or "python",
        location=loc,
        country=req.country or "in",
        date_posted=date_p,
        custom_date_from=req.custom_date_from,
        workplace_types=["Remote"] if req.location == "remote" else (["Hybrid"] if req.location == "hybrid" else None),
        experience_levels=[req.experience] if (req.experience and req.experience != "all") else None,
        page_size=50,
        resume_text=req.resume_text,
        detected_skills=req.detected_skills,
    )
    return {
        "total_jobs": res["filtered_count"],
        "high_match_count": res["high_match_count"],
        "early_apply_count": res["early_apply_count"],
        "jobs": res["jobs"],
        "facets": res["facets"],
    }


@router.get("/locations/suggest")
async def suggest_locations(q: str = ""):
    """Global city, town & region autocomplete powered by Open-Meteo Geocoding API (zero-key)."""
    query = (q or "").strip()
    base_hubs = [
        {"label": "India", "country": "in", "sub": "All India"},
        {"label": "Remote", "country": "all", "sub": "Worldwide Remote"},
        {"label": "Bengaluru, Karnataka, India", "country": "in", "sub": "Tech Hub"},
        {"label": "Kolkata, West Bengal, India", "country": "in", "sub": "Metro"},
        {"label": "Noida, Uttar Pradesh, India", "country": "in", "sub": "Delhi NCR"},
        {"label": "Hyderabad, Telangana, India", "country": "in", "sub": "Tech Hub"},
        {"label": "Pune, Maharashtra, India", "country": "in", "sub": "Tech Hub"},
        {"label": "Mumbai, Maharashtra, India", "country": "in", "sub": "Metro"},
        {"label": "United States", "country": "us", "sub": "Nationwide"},
        {"label": "London, United Kingdom", "country": "uk", "sub": "UK"},
    ]
    if len(query) < 2:
        return {"suggestions": base_hubs}

    q_low = query.lower()
    matched_hubs = [h for h in base_hubs if q_low in h["label"].lower()]
    remote_results: List[Dict[str, str]] = []

    try:
        async with httpx.AsyncClient(timeout=3.5) as client:
            r = await client.get(
                "https://geocoding-api.open-meteo.com/v1/search",
                params={"name": query, "count": 7, "language": "en", "format": "json"},
            )
            if r.status_code == 200:
                for item in r.json().get("results", []):
                    name = item.get("name", "")
                    admin1 = item.get("admin1", "")
                    country = item.get("country", "")
                    cc = (item.get("country_code") or "in").lower()
                    if cc == "gb":
                        cc = "uk"
                    parts = [p for p in [name, admin1 if admin1 != name else "", country] if p]
                    label = ", ".join(parts)
                    if label and not any(x["label"].lower() == label.lower() for x in matched_hubs + remote_results):
                        sub = "India" if cc == "in" else country
                        remote_results.append({"label": label, "country": cc, "sub": sub})
    except Exception:
        pass

    return {"suggestions": (matched_hubs + remote_results)[:8]}


@router.post("/resume/ai-review")
async def ai_resume_review(req: TextResumeRequest):
    """Generates AI executive resume critique alongside deterministic ATS score."""
    if not req.raw_text.strip():
        raise HTTPException(status_code=400, detail="Resume text required")
    sys_p = (
        "You are a technical recruiter and ATS specialist. Review the candidate resume honestly and concisely."
    )
    usr_p = f"""Review this resume and return strict JSON:
{{
  "ai_score": 82,
  "headline_verdict": "Strong Full-Stack & FastAPI foundation; needs more explicit production testing & cloud metrics",
  "top_strengths": ["...", "...", "..."],
  "critical_improvements": ["...", "...", "..."],
  "role_fit_tags": ["Backend Engineer", "Full-Stack Developer", "Applied AI Engineer"]
}}

RESUME:
{req.raw_text[:7000]}
"""
    ai_data, provider = await AIClient.generate_json(sys_p, usr_p, max_tokens=1000)
    if ai_data and isinstance(ai_data, dict):
        return {"provider": provider, **ai_data}
    return {
        "provider": "deterministic-fallback",
        "ai_score": 78,
        "headline_verdict": "Solid engineering structure. Focus on quantifying p95 latency, scale, and test coverage in project bullets.",
        "top_strengths": ["Clear section headers", "Relevant full-stack & backend skills"],
        "critical_improvements": ["Add measurable performance numbers to remaining bullets", "Include unit testing / CI-CD tools explicitly"],
        "role_fit_tags": ["Software Engineer", "Backend Developer"],
    }
