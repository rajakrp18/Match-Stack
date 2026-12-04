import re
from typing import Any, Dict, List, Optional

from app.core.constants import EMAIL_REGEX, PHONE_REGEX, LINKEDIN_REGEX, TECH_SKILLS_DICTIONARY
from app.engine.ai_client import AIClient
from app.engine.matcher import JobMatcher


def flatten_structured_resume(resume: Dict[str, Any]) -> str:
    """Converts a structured resume JSON object back into plain ATS text for scoring & diffing."""
    parts: List[str] = []
    hdr = resume.get("header") or {}
    if hdr.get("full_name"):
        parts.append(hdr["full_name"])
    if hdr.get("headline"):
        parts.append(hdr["headline"])
    contacts = [hdr.get(k) for k in ("email", "phone", "location", "linkedin", "github", "portfolio") if hdr.get(k)]
    if contacts:
        parts.append(" | ".join(contacts))

    if resume.get("summary"):
        parts.append("\nPROFESSIONAL SUMMARY\n" + resume["summary"])

    if resume.get("skills"):
        parts.append("\nTECHNICAL SKILLS")
        for sk in resume["skills"]:
            cat = sk.get("category") or "Skills"
            items = sk.get("items") or ""
            if items:
                parts.append(f"{cat}: {items}")

    if resume.get("experience"):
        parts.append("\nWORK EXPERIENCE")
        for exp in resume["experience"]:
            header_line = " | ".join(x for x in [exp.get("title"), exp.get("company"), exp.get("location"), exp.get("dates")] if x)
            if header_line:
                parts.append(header_line)
            for b in exp.get("bullets") or []:
                parts.append(f"• {b}")

    if resume.get("projects"):
        parts.append("\nPROJECTS")
        for proj in resume["projects"]:
            header_line = " | ".join(x for x in [proj.get("name"), proj.get("tech_stack"), proj.get("dates"), proj.get("link")] if x)
            if header_line:
                parts.append(header_line)
            for b in proj.get("bullets") or []:
                parts.append(f"• {b}")

    if resume.get("education"):
        parts.append("\nEDUCATION")
        for edu in resume["education"]:
            line = " — ".join(x for x in [edu.get("degree"), edu.get("institution"), edu.get("year")] if x)
            if edu.get("details"):
                line = f"{line} ({edu['details']})"
            if line:
                parts.append(line)

    if resume.get("certifications"):
        parts.append("\nCERTIFICATIONS")
        for c in resume["certifications"]:
            if c:
                parts.append(f"• {c}")

    return "\n".join(parts).strip()


def _normalize_structure(data: Dict[str, Any], raw_text: str, hyperlinks: List[str]) -> Dict[str, Any]:
    """Ensures every required field exists cleanly with proper string/list types."""
    hdr = data.get("header") if isinstance(data.get("header"), dict) else {}

    # Preserve hyperlink annotations if missed by text extraction
    links_str = " ".join(hyperlinks or [])
    email_m = re.search(EMAIL_REGEX, raw_text)
    phone_m = re.search(PHONE_REGEX, raw_text)
    li_m = re.search(r"https?://(?:www\.)?linkedin\.com/in/[a-zA-Z0-9_-]+/?", raw_text + " " + links_str, re.I)
    gh_m = re.search(r"https?://(?:www\.)?github\.com/[a-zA-Z0-9_.-]+/?", raw_text + " " + links_str, re.I)

    portfolio_fallback = ""
    for link in hyperlinks or []:
        low = link.lower()
        if "linkedin.com" not in low and "github.com" not in low and not low.startswith("mailto:"):
            portfolio_fallback = link
            break

    clean_header = {
        "full_name": str(hdr.get("full_name") or "").strip() or (raw_text.splitlines()[0].strip() if raw_text.splitlines() else "Candidate Name"),
        "headline": str(hdr.get("headline") or "").strip(),
        "email": str(hdr.get("email") or (email_m.group(0) if email_m else "")).strip(),
        "phone": str(hdr.get("phone") or (phone_m.group(0) if phone_m else "")).strip(),
        "location": str(hdr.get("location") or "").strip(),
        "linkedin": str(hdr.get("linkedin") or (li_m.group(0) if li_m else "")).strip(),
        "github": str(hdr.get("github") or (gh_m.group(0) if gh_m else "")).strip(),
        "portfolio": str(hdr.get("portfolio") or portfolio_fallback).strip(),
    }

    skills = []
    for s in data.get("skills") or []:
        if isinstance(s, dict) and (s.get("items") or s.get("category")):
            items_val = s.get("items")
            if isinstance(items_val, list):
                items_val = ", ".join(str(x) for x in items_val)
            skills.append({"category": str(s.get("category") or "Technical Skills").strip(), "items": str(items_val or "").strip()})

    experience = []
    for e in data.get("experience") or []:
        if isinstance(e, dict) and (e.get("title") or e.get("company") or e.get("bullets")):
            bullets = [str(b).strip().lstrip("•-* ").strip() for b in (e.get("bullets") or []) if str(b).strip()]
            experience.append({
                "title": str(e.get("title") or "").strip(),
                "company": str(e.get("company") or "").strip(),
                "location": str(e.get("location") or "").strip(),
                "dates": str(e.get("dates") or "").strip(),
                "bullets": bullets,
            })

    projects = []
    for p in data.get("projects") or []:
        if isinstance(p, dict) and (p.get("name") or p.get("bullets")):
            bullets = [str(b).strip().lstrip("•-* ").strip() for b in (p.get("bullets") or []) if str(b).strip()]
            projects.append({
                "name": str(p.get("name") or "").strip(),
                "tech_stack": str(p.get("tech_stack") or "").strip(),
                "link": str(p.get("link") or "").strip(),
                "dates": str(p.get("dates") or "").strip(),
                "bullets": bullets,
            })

    education = []
    for ed in data.get("education") or []:
        if isinstance(ed, dict) and (ed.get("degree") or ed.get("institution")):
            education.append({
                "degree": str(ed.get("degree") or "").strip(),
                "institution": str(ed.get("institution") or "").strip(),
                "year": str(ed.get("year") or "").strip(),
                "details": str(ed.get("details") or "").strip(),
            })

    certs = [str(c).strip().lstrip("•-* ").strip() for c in (data.get("certifications") or []) if str(c).strip()]

    return {
        "header": clean_header,
        "summary": str(data.get("summary") or "").strip(),
        "skills": skills,
        "experience": experience,
        "projects": projects,
        "education": education,
        "certifications": certs,
    }


def _deterministic_parse_resume(raw_text: str, hyperlinks: List[str] = None) -> Dict[str, Any]:
    """Clean rule-based fallback parser that separates Header, Summary, Skills, Experience, Projects, Education."""
    lines = [l.strip() for l in (raw_text or "").splitlines() if l.strip()]
    # Remove appended hyperlink marker block if present
    clean_lines: List[str] = []
    for l in lines:
        if l.startswith("Extracted Contact Links:"):
            break
        clean_lines.append(l)

    sections: Dict[str, List[str]] = {
        "header": [],
        "summary": [],
        "skills": [],
        "experience": [],
        "projects": [],
        "education": [],
        "certifications": [],
    }

    current_sec = "header"
    header_map = {
        "summary": ["summary", "professional summary", "profile", "objective", "about"],
        "skills": ["skills", "technical skills", "core competencies", "tech stack", "technologies"],
        "experience": ["experience", "work experience", "professional experience", "employment history", "work experience & projects"],
        "projects": ["projects", "selected projects", "personal projects", "technical projects", "key projects"],
        "education": ["education", "academic background", "qualifications"],
        "certifications": ["certifications", "certificates", "awards", "achievements"],
    }

    for line in clean_lines:
        low = re.sub(r"[:\-_]+$", "", line.lower()).strip()
        switched = False
        if len(line.split()) <= 5 and not line.startswith(("•", "-", "*")):
            for sec, aliases in header_map.items():
                if low in aliases:
                    current_sec = sec
                    switched = True
                    break
        if not switched:
            sections[current_sec].append(line)

    full_name = sections["header"][0] if sections["header"] else "Candidate Name"
    headline = ""
    if len(sections["header"]) > 1 and "@" not in sections["header"][1] and "http" not in sections["header"][1]:
        headline = sections["header"][1]

    # Parse skills lines
    skills_list: List[Dict[str, str]] = []
    for sl in sections["skills"]:
        if ":" in sl:
            cat, items = sl.split(":", 1)
            skills_list.append({"category": cat.strip(), "items": items.strip()})
        else:
            skills_list.append({"category": "Technical Skills", "items": sl})

    # Parse experience bullets grouped by role headers
    exp_items: List[Dict[str, Any]] = []
    curr_exp: Optional[Dict[str, Any]] = None
    for el in sections["experience"]:
        is_bullet = el.startswith(("•", "-", "*", "▪")) or (len(el) > 85 and not any(y in el for y in ["201", "202", "Present"]))
        if not is_bullet:
            if curr_exp:
                exp_items.append(curr_exp)
            parts = [p.strip() for p in re.split(r"\s*[—–|]\s*", el)]
            curr_exp = {
                "title": parts[0] if parts else el,
                "company": parts[1] if len(parts) > 1 else "",
                "dates": parts[-1] if len(parts) > 2 else "",
                "location": "",
                "bullets": [],
            }
        else:
            if not curr_exp:
                curr_exp = {"title": "Software Engineer", "company": "Experience", "dates": "", "location": "", "bullets": []}
            curr_exp["bullets"].append(el.lstrip("•-*▪ ").strip())
    if curr_exp:
        exp_items.append(curr_exp)

    # Parse project bullets
    proj_items: List[Dict[str, Any]] = []
    curr_proj: Optional[Dict[str, Any]] = None
    for pl in sections["projects"]:
        is_bullet = pl.startswith(("•", "-", "*", "▪"))
        if not is_bullet:
            if curr_proj:
                proj_items.append(curr_proj)
            parts = [p.strip() for p in re.split(r"\s*[—–|]\s*", pl)]
            curr_proj = {
                "name": parts[0] if parts else pl,
                "tech_stack": parts[1] if len(parts) > 1 else "",
                "link": "",
                "dates": parts[-1] if len(parts) > 2 else "",
                "bullets": [],
            }
        else:
            if not curr_proj:
                curr_proj = {"name": "Selected Project", "tech_stack": "", "link": "", "dates": "", "bullets": []}
            curr_proj["bullets"].append(pl.lstrip("•-*▪ ").strip())
    if curr_proj:
        proj_items.append(curr_proj)

    # Parse education
    edu_items: List[Dict[str, Any]] = []
    for ed in sections["education"]:
        parts = [p.strip() for p in re.split(r"\s*[—–|]\s*", ed)]
        edu_items.append({
            "degree": parts[0] if parts else ed,
            "institution": parts[1] if len(parts) > 1 else "",
            "year": parts[2] if len(parts) > 2 else "",
            "details": "",
        })

    return _normalize_structure(
        {
            "header": {"full_name": full_name, "headline": headline},
            "summary": " ".join(sections["summary"]),
            "skills": skills_list,
            "experience": exp_items,
            "projects": proj_items,
            "education": edu_items,
            "certifications": sections["certifications"],
        },
        raw_text,
        hyperlinks or [],
    )


async def parse_resume_to_structure(raw_text: str, hyperlinks: Optional[List[str]] = None) -> Dict[str, Any]:
    """Parses raw resume text + extracted PDF annotation hyperlinks into clean editable structured JSON."""
    links_note = f"\nExtracted Hyperlinks from PDF annotations:\n" + "\n".join(hyperlinks) if hyperlinks else ""

    system_prompt = (
        "You are a precise ATS Resume Data Extractor. Parse the resume into strict JSON without adding, "
        "inventing, or omitting any facts, companies, projects, or bullets. Preserve exact numbers, dates, and URLs."
    )
    user_prompt = f"""Extract this resume into strict JSON matching this exact schema:
{{
  "header": {{
    "full_name": "",
    "headline": "",
    "email": "",
    "phone": "",
    "location": "",
    "linkedin": "",
    "github": "",
    "portfolio": ""
  }},
  "summary": "",
  "skills": [
    {{"category": "Languages", "items": "Python, TypeScript, ..."}}
  ],
  "experience": [
    {{"title": "", "company": "", "location": "", "dates": "", "bullets": ["..."]}}
  ],
  "projects": [
    {{"name": "", "tech_stack": "", "link": "", "dates": "", "bullets": ["..."]}}
  ],
  "education": [
    {{"degree": "", "institution": "", "year": "", "details": ""}}
  ],
  "certifications": []
}}

Important rules:
- Distinguish clearly between Work Experience and Projects (if the source combined them under one heading, put named personal/portfolio projects into "projects" and jobs/internships into "experience").
- Strip leading bullet symbols ('•', '-', '*') from inside the bullet strings.
- Incorporate any matching LinkedIn/GitHub/Portfolio URLs from the extracted hyperlinks list.

RESUME TEXT:
{raw_text[:10000]}
{links_note}
"""
    parsed_ai, provider = await AIClient.generate_json(system_prompt, user_prompt, max_tokens=2800)
    if parsed_ai and isinstance(parsed_ai, dict):
        structured = _normalize_structure(parsed_ai, raw_text, hyperlinks or [])
        return {"structured_resume": structured, "parser_provider": provider}

    structured = _deterministic_parse_resume(raw_text, hyperlinks or [])
    return {"structured_resume": structured, "parser_provider": "deterministic-fallback"}


async def suggest_resume_edits(
    structured_resume: Dict[str, Any],
    jd_text: str,
    job_title: str = "",
    company_name: str = "",
) -> Dict[str, Any]:
    """
    Analyzes structured resume vs Target JD BEFORE generating any output file:
    1. Computes deterministic before_score, matched skills, missing skills, missing top keywords.
    2. Generates concrete, grounded edits across Headline, Summary, Work Experience, Projects (including new pointer ideas), and Skills.
    """
    flat_before = flatten_structured_resume(structured_resume)
    det_match = JobMatcher(resume_text=flat_before, resume_skills={}).match_against_jd(jd_text)
    before_score = det_match.get("match_score", 50)
    missing_skills = det_match.get("skills_analysis", {}).get("missing_skills", [])
    matched_skills = det_match.get("skills_analysis", {}).get("matched_skills", [])
    missing_keywords = det_match.get("missing_top_keywords", [])

    import json

    resume_json_str = json.dumps(structured_resume, indent=2)
    role_ctx = f"{job_title} at {company_name}".strip() if (job_title or company_name) else "the Target Job Description"

    system_prompt = (
        "You are an elite Staff Engineering Hiring Manager and ATS Optimization Architect. "
        "Your job is to inspect a candidate's ACTUAL structured resume alongside a target Job Description (JD) and propose "
        "specific, honest, high-ROI edits to maximize ATS keyword alignment and recruiter readability.\n"
        "CRITICAL TRUTH RULES:\n"
        "1. NEVER fabricate fake jobs, fake employers, fake degrees, or fake skills the candidate clearly doesn't have.\n"
        "2. Focus heavily on tailoring EXISTING project pointers & experience bullets to echo the JD's terminology, architecture patterns, and deliverables.\n"
        "3. Also suggest NEW project pointers (action: 'add_pointer') for existing projects when a project's stack clearly supports highlighting a missing JD theme (e.g. Redis caching, Pytest testing, CI/CD, API latency, system design). Keep metrics grounded or mark unmeasured targets cleanly as [e.g. X%].\n"
        "4. Return strict JSON matching the requested schema."
    )

    user_prompt = f"""TARGET ROLE: {role_ctx}
CURRENT DETERMINISTIC MATCH SCORE: {before_score}%
MISSING JD SKILLS DETECTED: {missing_skills}
MISSING HIGH-FREQUENCY JD TERMS: {missing_keywords}

TARGET JOB DESCRIPTION:
{jd_text[:5500]}

CANDIDATE STRUCTURED RESUME JSON:
{resume_json_str[:8000]}

Return JSON with this exact shape:
{{
  "summary_analysis": "2-sentence executive summary of the biggest resume gaps vs this JD and how these edits bridge them.",
  "headline_edit": {{
    "before": "...",
    "suggested": "...",
    "reason": "..."
  }},
  "summary_edit": {{
    "before": "...",
    "suggested": "...",
    "reason": "..."
  }},
  "pointer_edits": [
    {{
      "id": "edit_1",
      "section": "projects" | "experience",
      "item_index": 0,
      "item_title": "Exact Project Name or Company/Role",
      "bullet_index": 0,
      "action": "rewrite" | "add_pointer",
      "before": "Exact original bullet text (or empty string if action is add_pointer)",
      "suggested": "Crisp Google X-Y-Z bullet tailored for this JD (no leading bullet character)",
      "keywords_added": ["FastAPI", "Redis"],
      "reason": "Clear explanation of why this edit strengthens fit for this JD"
    }}
  ],
  "skills_suggestions": {{
    "skills_to_add_if_known": ["skill1", "skill2"],
    "suggested_skills_blocks": [
      {{"category": "Languages & Backend", "items": "..."}}
    ],
    "reason": "Why reordered/normalized this way for ATS"
  }},
  "estimated_after_score": 88
}}

Provide 4 to 8 high-impact pointer_edits covering both 'projects' and 'experience' (if present)."""

    ai_plan, provider = await AIClient.generate_json(system_prompt, user_prompt, max_tokens=3200)

    if ai_plan and isinstance(ai_plan, dict):
        pointer_edits = []
        for idx, pe in enumerate(ai_plan.get("pointer_edits") or []):
            if isinstance(pe, dict) and pe.get("suggested"):
                pointer_edits.append({
                    "id": str(pe.get("id") or f"edit_{idx+1}"),
                    "section": "experience" if str(pe.get("section")).lower() == "experience" else "projects",
                    "item_index": int(pe.get("item_index") or 0),
                    "item_title": str(pe.get("item_title") or "Resume Entry"),
                    "bullet_index": int(pe.get("bullet_index") if pe.get("bullet_index") is not None else -1),
                    "action": "add_pointer" if pe.get("action") == "add_pointer" else "rewrite",
                    "before": str(pe.get("before") or ""),
                    "suggested": str(pe.get("suggested") or "").lstrip("•-* ").strip(),
                    "keywords_added": [str(k) for k in (pe.get("keywords_added") or [])],
                    "reason": str(pe.get("reason") or "Aligns bullet phrasing to JD requirements."),
                })

        after_score = int(ai_plan.get("estimated_after_score") or min(96, before_score + max(12, len(missing_skills) * 4)))
        after_score = max(before_score, min(98, after_score))

        return {
            "provider": provider,
            "before_score": before_score,
            "projected_after_score": after_score,
            "matched_skills": matched_skills,
            "missing_skills": missing_skills,
            "missing_keywords": missing_keywords,
            "summary_analysis": str(ai_plan.get("summary_analysis") or ""),
            "headline_edit": ai_plan.get("headline_edit") or None,
            "summary_edit": ai_plan.get("summary_edit") or None,
            "pointer_edits": pointer_edits,
            "skills_suggestions": ai_plan.get("skills_suggestions") or None,
        }

    # Deterministic smart fallback if AI offline
    pointer_edits: List[Dict[str, Any]] = []
    top_missing = (missing_skills + missing_keywords)[:4]
    edit_id = 1
    for sec_key in ("projects", "experience"):
        for idx, item in enumerate(structured_resume.get(sec_key) or []):
            title_lbl = item.get("name") or f"{item.get('title')} @ {item.get('company')}"
            bullets = item.get("bullets") or []
            if bullets:
                orig = bullets[0]
                kw_hint = top_missing[0] if top_missing else "production scalability"
                pointer_edits.append({
                    "id": f"edit_{edit_id}",
                    "section": sec_key,
                    "item_index": idx,
                    "item_title": title_lbl,
                    "bullet_index": 0,
                    "action": "rewrite",
                    "before": orig,
                    "suggested": f"{orig.rstrip('.')}, incorporating {kw_hint} best practices to optimize reliability and end-to-end throughput.",
                    "keywords_added": [kw_hint] if top_missing else [],
                    "reason": f"Highlights JD alignment ('{kw_hint}') directly inside your existing accomplishment.",
                })
                edit_id += 1
            if top_missing:
                kw_add = ", ".join(top_missing[:2])
                pointer_edits.append({
                    "id": f"edit_{edit_id}",
                    "section": sec_key,
                    "item_index": idx,
                    "item_title": title_lbl,
                    "bullet_index": -1,
                    "action": "add_pointer",
                    "before": "",
                    "suggested": f"Implemented automated validation, modular error handling, and {kw_add} workflows (add verified metric e.g. 30% faster execution).",
                    "keywords_added": top_missing[:2],
                    "reason": "Optional pointer highlighting workflows directly requested in the target JD (verify before accepting).",
                })
                edit_id += 1

    hdr = structured_resume.get("header") or {}
    return {
        "provider": "deterministic-fallback",
        "before_score": before_score,
        "projected_after_score": min(94, before_score + 18),
        "matched_skills": matched_skills,
        "missing_skills": missing_skills,
        "missing_keywords": missing_keywords,
        "summary_analysis": f"Your resume covers {len(matched_skills)} core skills from the JD. Adding focus around {', '.join(missing_skills[:3]) or 'key JD workflows'} in your project bullets will boost ATS ranking.",
        "headline_edit": {
            "before": hdr.get("headline") or "",
            "suggested": f"{job_title or 'Software Engineer'} | {' | '.join((matched_skills or ['Python', 'FastAPI', 'TypeScript'])[:5])}",
            "reason": "Aligns top headline directly with target role title and primary JD stack.",
        },
        "summary_edit": {
            "before": structured_resume.get("summary") or "",
            "suggested": (structured_resume.get("summary") or "") + (f" Experienced with {', '.join(matched_skills[:4])} and focused on delivering scalable, tested production systems." if matched_skills else ""),
            "reason": "Weaves top JD priorities into your opening pitch.",
        },
        "pointer_edits": pointer_edits[:6],
        "skills_suggestions": {
            "skills_to_add_if_known": missing_skills[:5],
            "suggested_skills_blocks": structured_resume.get("skills") or [],
            "reason": "Verify which missing JD tools you have worked with and add them to Technical Skills.",
        },
    }
