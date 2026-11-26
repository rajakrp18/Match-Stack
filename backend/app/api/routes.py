from fastapi import APIRouter, UploadFile, File, Form, HTTPException
from pydantic import BaseModel
from typing import Optional, List, Dict, Any

from app.parsers.pdf_parser import PDFParser
from app.parsers.docx_parser import DocxParser
from app.engine.ats_linter import ATSLinter
from app.engine.matcher import JobMatcher
from app.engine.rewriter import BulletRewriter
from app.jobs.aggregator import JobAggregator

router = APIRouter()

class TextResumeRequest(BaseModel):
    raw_text: str

class JDMatchRequest(BaseModel):
    resume_text: str
    jd_text: str
    detected_skills: Optional[Dict[str, List[str]]] = None

class BulletRewriteRequest(BaseModel):
    bullet: str
    target_role: Optional[str] = "Software Engineer"

class OutreachRequest(BaseModel):
    candidate_name: str
    target_role: str
    company_name: str
    top_skills: List[str]

class CoverLetterRequest(BaseModel):
    candidate_name: str = "Raj Poddar"
    target_role: str = "Software Engineer"
    company_name: str = "Company"
    top_skills: List[str] = []
    jd_text: Optional[str] = ""
    tone: Optional[str] = "technical"

class AutoApplyAnswersRequest(BaseModel):
    candidate_name: str = "Raj Poddar"
    target_role: str = "Software Engineer"
    company_name: str = "Target Company"
    top_skills: List[str] = ["Python", "FastAPI", "PostgreSQL"]
    custom_question: Optional[str] = None

class JobRadarRequest(BaseModel):
    resume_text: str
    detected_skills: Dict[str, List[str]]
    query: Optional[str] = "python"
    max_hours: Optional[int] = 48
    location: Optional[str] = "all"
    role: Optional[str] = "all"
    experience: Optional[str] = "all"

@router.post("/resume/upload")
async def upload_resume(file: UploadFile = File(...)):
    """
    Parses PDF or DOCX file, extracts the raw text stream as read by ATS,
    and runs deterministic ATS linting rules.
    """
    filename = file.filename.lower()
    contents = await file.read()

    if filename.endswith(".pdf"):
        parse_result = PDFParser.extract(contents)
    elif filename.endswith(".docx") or filename.endswith(".doc"):
        parse_result = DocxParser.extract(contents)
    else:
        raise HTTPException(
            status_code=400,
            detail="Unsupported file format. Please upload a PDF (.pdf) or Word document (.docx)."
        )

    linter = ATSLinter(
        raw_text=parse_result.raw_text,
        lines=parse_result.lines,
        layout_warnings=parse_result.layout_warnings
    )
    report = linter.lint()

    return {
        "filename": file.filename,
        "parse_details": parse_result.to_dict(),
        "ats_report": report
    }

@router.post("/resume/lint-text")
async def lint_resume_text(req: TextResumeRequest):
    """
    Directly lints raw pasted resume text.
    """
    lines = [line.strip() for line in req.raw_text.splitlines() if line.strip()]
    linter = ATSLinter(raw_text=req.raw_text, lines=lines)
    report = linter.lint()
    return {
        "parse_details": {
            "raw_text": req.raw_text,
            "lines_preview": lines[:50],
            "page_count": 1,
            "layout_warnings": [],
            "detected_columns": 1,
            "has_tables": False,
            "char_count": len(req.raw_text),
            "word_count": len(req.raw_text.split())
        },
        "ats_report": report
    }

@router.post("/match/job-description")
async def match_job_description(req: JDMatchRequest):
    """
    Compares resume text against a Job Description, identifying matching skills,
    missing critical skills, top missing JD keywords, and match score.
    """
    skills = req.detected_skills or {}
    matcher = JobMatcher(resume_text=req.resume_text, resume_skills=skills)
    result = matcher.match_against_jd(req.jd_text)
    return result

@router.post("/bullets/rewrite")
async def rewrite_bullet(req: BulletRewriteRequest):
    """
    Transforms weak duty bullets into quantified Google XYZ formula bullets.
    """
    return BulletRewriter.rewrite_bullet(req.bullet, req.target_role)

@router.post("/outreach/generate")
async def generate_outreach(req: OutreachRequest):
    """
    Generates tailored, high-converting recruiter LinkedIn and cold email pitches.
    """
    return BulletRewriter.generate_recruiter_pitch(
        req.candidate_name, req.target_role, req.company_name, req.top_skills
    )

@router.post("/cover-letter/generate")
async def generate_cover_letter(req: CoverLetterRequest):
    """
    Generates tailored, high-impact engineering cover letters.
    """
    return BulletRewriter.generate_cover_letter(
        candidate_name=req.candidate_name,
        target_role=req.target_role,
        company_name=req.company_name,
        top_skills=req.top_skills,
        jd_summary=req.jd_text or "",
        tone=req.tone or "technical"
    )

@router.get("/jobs/fresh")
async def get_fresh_jobs(query: str = "python", max_hours: int = 48):
    """
    Retrieves newly posted jobs strictly posted within the last 24 to 48 hours.
    """
    jobs = await JobAggregator.fetch_fresh_jobs(query=query, max_hours=max_hours)
    return {"count": len(jobs), "max_hours": max_hours, "jobs": jobs}

@router.post("/jobs/radar")
async def get_job_radar(req: JobRadarRequest):
    """
    Fetches fresh postings and automatically computes match scores and skill alignments
    against the user's parsed resume with location and role filters.
    """
    jobs = await JobAggregator.fetch_fresh_jobs(
        query=req.query,
        max_hours=req.max_hours or 48,
        location_filter=req.location or "all",
        role_filter=req.role or "all",
        experience_filter=req.experience or "all"
    )
    scored_jobs = JobAggregator.match_jobs_with_resume(
        jobs=jobs,
        resume_text=req.resume_text,
        resume_skills=req.detected_skills
    )
    return {
        "total_jobs": len(scored_jobs),
        "high_match_count": sum(1 for j in scored_jobs if j["match_score"] >= 75),
        "early_apply_count": sum(1 for j in scored_jobs if j["is_early_apply_window"]),
        "jobs": scored_jobs
    }

@router.post("/auto-apply/answers")
async def generate_auto_apply_answers(req: AutoApplyAnswersRequest):
    """
    Generates tailored, high-conversion answers for ATS screener questions (Why company, tech challenge, etc.).
    """
    return BulletRewriter.generate_screener_answers(
        candidate_name=req.candidate_name,
        target_role=req.target_role,
        company_name=req.company_name,
        top_skills=req.top_skills,
        custom_question=req.custom_question
    )
