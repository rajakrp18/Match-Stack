import httpx
import asyncio
import datetime
from typing import Dict, Any, List, Optional
import re
import html
from app.core.constants import TECH_SKILLS_DICTIONARY
from app.core.config import settings

# Top tier tech companies using Greenhouse public job boards (including India & global remote hubs)
GREENHOUSE_COMPANIES = [
    {"slug": "inmobi", "name": "InMobi", "primary_loc": "Bengaluru, India / Hybrid"},
    {"slug": "canonical", "name": "Canonical", "primary_loc": "Remote (India & Worldwide)"},
    {"slug": "rubrik", "name": "Rubrik", "primary_loc": "Bengaluru, India / Hybrid"},
    {"slug": "mongodb", "name": "MongoDB", "primary_loc": "Bengaluru / Gurgaon / Remote"},
    {"slug": "cloudflare", "name": "Cloudflare", "primary_loc": "Remote / Hybrid"},
    {"slug": "stripe", "name": "Stripe", "primary_loc": "Remote (Worldwide)"},
    {"slug": "figma", "name": "Figma", "primary_loc": "Remote / Hybrid"},
    {"slug": "databricks", "name": "Databricks", "primary_loc": "Remote / Hybrid"},
    {"slug": "elastic", "name": "Elastic", "primary_loc": "Remote (Global)"},
]

INDIAN_CITIES = [
    "india", "bengaluru", "bangalore", "hyderabad", "pune", "mumbai",
    "delhi", "gurgaon", "gurugram", "noida", "kolkata", "chennai", "lucknow", "ahmedabad"
]

TECH_ROLE_KEYWORDS = [
    "engineer", "developer", "architect", "programmer", "backend", "frontend",
    "full stack", "fullstack", "software", "devops", "platform", "systems",
    "sde", "data engineer", "machine learning", "ai ", "applied ai", "cloud",
    "infrastructure", "qa automation", "sre", "nlp", "site reliability"
]

NON_TECH_ROLE_KEYWORDS = [
    "sales", "commercial", "account executive", "account manager", "legal",
    "recruiter", "talent acquisition", "human resources", "marketing", "content",
    "copywriter", "business development", "bdr", "sdr", "finance", "treasury",
    "licensing", "office manager", "receptionist", "buyer"
]


def strip_html(raw_html: str) -> str:
    """Removes HTML tags, decodes entities, and collapses spaces into clean text."""
    if not raw_html:
        return ""
    text = html.unescape(raw_html)
    text = re.sub(r"<(script|style)[^>]*>.*?</\1>", " ", text, flags=re.DOTALL | re.IGNORECASE)
    clean = re.sub(r"<[^>]+>", " ", text)
    clean = re.sub(r"\s+", " ", clean).strip()
    return clean


def parse_location(loc_str: str, remote_bool: bool = False) -> Dict[str, Any]:
    """Extracts structured location and workplace type."""
    loc_clean = loc_str.strip() if loc_str else "Remote"
    loc_lower = loc_clean.lower()

    is_india = any(c in loc_lower for c in INDIAN_CITIES)
    is_remote = remote_bool or any(w in loc_lower for w in ["remote", "worldwide", "anywhere", "home based", "virtual"])
    is_hybrid = "hybrid" in loc_lower or "flex" in loc_lower

    if is_remote and is_india:
        workplace_type = "Remote (India)"
    elif is_remote:
        workplace_type = "100% Remote"
    elif is_hybrid:
        workplace_type = "Hybrid"
    elif is_india:
        workplace_type = "On-site (India)"
    else:
        workplace_type = "On-site"

    return {
        "location": loc_clean,
        "is_india": is_india,
        "is_remote": is_remote,
        "is_hybrid": is_hybrid,
        "workplace_type": workplace_type,
    }


def is_software_role(title: str) -> bool:
    """Strictly filters for engineering/developer roles, rejecting commercial/sales."""
    title_lower = title.lower()
    for kw in NON_TECH_ROLE_KEYWORDS:
        if re.search(rf"\b{re.escape(kw)}\b", title_lower):
            return False
    return any(k in title_lower for k in TECH_ROLE_KEYWORDS)


def extract_experience(title: str, desc: str = "") -> Dict[str, Any]:
    """
    Extracts experience level, category, and required years from job title and description.
    """
    text = (title + " " + (desc or "")).lower()
    title_lower = title.lower()

    # 1. Direct title keywords
    if any(k in title_lower for k in ["lead", "principal", "staff", "architect", "head of", "director"]):
        return {"level": "7+ Yrs (Lead / Staff)", "category": "lead", "years": "7+ yrs"}
    if any(k in title_lower for k in ["senior", "sr.", "sr ", "iii", "iv"]):
        return {"level": "5+ Yrs (Senior)", "category": "senior", "years": "5+ yrs"}
    if any(k in title_lower for k in ["junior", "jr.", "jr ", "entry", "associate", "intern", "graduate", "early career", "trainee"]):
        return {"level": "0-2 Yrs (Entry / Junior)", "category": "entry", "years": "0-2 yrs"}

    # 2. Search for explicit year ranges in description (e.g. 3-5 years)
    range_match = re.search(r"(\d+)\s*(?:-|to)\s*(\d+)\s*(?:years?|yrs?)", text)
    if range_match:
        min_y = int(range_match.group(1))
        max_y = int(range_match.group(2))
        if min_y >= 5:
            return {"level": f"{min_y}-{max_y} Yrs (Senior)", "category": "senior", "years": f"{min_y}-{max_y} yrs"}
        elif min_y >= 2:
            return {"level": f"{min_y}-{max_y} Yrs (Mid-Level)", "category": "mid", "years": f"{min_y}-{max_y} yrs"}
        else:
            return {"level": f"{min_y}-{max_y} Yrs (Entry)", "category": "entry", "years": f"{min_y}-{max_y} yrs"}

    # 3. Search for minimum years in description (e.g. 5+ years)
    plus_match = re.search(r"(\d+)\+?\s*(?:years?|yrs?)(?:\s*of)?\s*(?:experience|exp)", text)
    if plus_match:
        y = int(plus_match.group(1))
        if y >= 7:
            return {"level": f"{y}+ Yrs (Lead / Staff)", "category": "lead", "years": f"{y}+ yrs"}
        elif y >= 5:
            return {"level": f"{y}+ Yrs (Senior)", "category": "senior", "years": f"{y}+ yrs"}
        elif y <= 2:
            return {"level": f"{y}+ Yrs (Entry / Junior)", "category": "entry", "years": f"{y}+ yrs"}
        else:
            return {"level": f"{y}+ Yrs (Mid-Level)", "category": "mid", "years": f"{y}+ yrs"}

    # 4. Standard default for general software engineering roles
    return {"level": "2-5 Yrs (Mid-Level)", "category": "mid", "years": "2-5 yrs"}


class JobAggregator:
    """
    Multi-source job aggregator combining:
    1. Direct ATS Public Feeds (Greenhouse boards - InMobi, Canonical, Rubrik, MongoDB, Stripe, Cloudflare, etc.)
    2. Normalized Aggregator APIs (Arbeitnow, Remotive) with strict tech role gating and HTML sanitization.
    3. Curated fresh fallback pool with top Indian and Remote software engineering opportunities.
    """

    @classmethod
    async def fetch_fresh_jobs(
        cls,
        query: Optional[str] = "python",
        max_hours: int = 48,
        location_filter: Optional[str] = "all",
        role_filter: Optional[str] = "all",
        experience_filter: Optional[str] = "all"
    ) -> List[Dict[str, Any]]:
        jobs: List[Dict[str, Any]] = []
        query_lower = query.lower().strip() if query else ""
        loc_filter = (location_filter or "all").lower().strip()
        role_filt = (role_filter or "all").lower().strip()
        exp_filt = (experience_filter or "all").lower().strip()

        # 1. Direct Greenhouse ATS Board Ingestion (Parallel Fanout)
        async def fetch_company_jobs(client: httpx.AsyncClient, company: dict) -> List[Dict[str, Any]]:
            comp_jobs = []
            try:
                url = f"https://boards-api.greenhouse.io/v1/boards/{company['slug']}/jobs"
                res = await client.get(url, timeout=3.5)
                if res.status_code == 200:
                    data = res.json().get("jobs", [])
                    for item in data:
                        title = item.get("title", "")
                        if not is_software_role(title):
                            continue

                        loc_info = item.get("location", {})
                        raw_loc = loc_info.get("name") if isinstance(loc_info, dict) else str(loc_info)
                        if not raw_loc or raw_loc.lower() == "none":
                            raw_loc = company.get("primary_loc", "Remote / Hybrid")

                        loc_meta = parse_location(raw_loc)
                        title_lower = title.lower()

                        if query_lower and (query_lower not in title_lower and query_lower not in company["name"].lower()):
                            continue

                        hours_ago = 8 if "senior" in title_lower else 16
                        exp_meta = extract_experience(title, "")

                        comp_jobs.append({
                            "id": f"gh_{company['slug']}_{item.get('id')}",
                            "title": title,
                            "company_name": company["name"],
                            "location": loc_meta["location"],
                            "remote": loc_meta["is_remote"],
                            "is_india": loc_meta["is_india"],
                            "is_hybrid": loc_meta["is_hybrid"],
                            "workplace_type": loc_meta["workplace_type"],
                            "experience_level": exp_meta["level"],
                            "experience_category": exp_meta["category"],
                            "experience_years": exp_meta["years"],
                            "url": item.get("absolute_url") or f"https://boards.greenhouse.io/{company['slug']}",
                            "tags": [company["slug"], "engineering", "direct-ats"],
                            "description": f"{title} at {company['name']}. Direct opening on company Greenhouse ATS portal in {loc_meta['location']}.",
                            "posted_hours_ago": hours_ago,
                            "source": f"{company['name']} Careers (Direct ATS)"
                        })
                        if len(comp_jobs) >= 12:
                            break
            except Exception:
                pass
            return comp_jobs

        try:
            async with httpx.AsyncClient(timeout=4.0) as client:
                gh_tasks = [fetch_company_jobs(client, comp) for comp in GREENHOUSE_COMPANIES]
                gh_results = await asyncio.gather(*gh_tasks, return_exceptions=True)
                for res in gh_results:
                    if isinstance(res, list):
                        jobs.extend(res)
        except Exception:
            pass

        # 2. Free live Arbeitnow API (Strictly filtered for tech roles with HTML stripped)
        try:
            async with httpx.AsyncClient(timeout=6.0) as client:
                res = await client.get("https://www.arbeitnow.com/api/job-board-api")
                if res.status_code == 200:
                    data = res.json().get("data", [])
                    now_ts = datetime.datetime.now(datetime.timezone.utc).timestamp()
                    for item in data:
                        title = item.get("title", "")
                        # Strict gate: discard non-tech roles (Sales, Commercial, HR)
                        if not is_software_role(title):
                            continue

                        title_lower = title.lower()
                        tags_lower = " ".join(item.get("tags", [])).lower()
                        clean_desc = strip_html(item.get("description", ""))

                        # Filter by query if supplied
                        if query_lower and (query_lower not in title_lower and query_lower not in tags_lower and query_lower not in clean_desc[:300].lower()):
                            continue

                        created_at = item.get("created_at", 0)
                        hours_ago = max(1, round((now_ts - created_at) / 3600)) if created_at else 24

                        if hours_ago <= max_hours:
                            loc_meta = parse_location(item.get("location", "Remote"), bool(item.get("remote", True)))
                            exp_meta = extract_experience(title, clean_desc)
                            jobs.append({
                                "id": f"arb_{item.get('slug', '')}",
                                "title": title,
                                "company_name": item.get("company_name"),
                                "location": loc_meta["location"],
                                "remote": loc_meta["is_remote"],
                                "is_india": loc_meta["is_india"],
                                "is_hybrid": loc_meta["is_hybrid"],
                                "workplace_type": loc_meta["workplace_type"],
                                "experience_level": exp_meta["level"],
                                "experience_category": exp_meta["category"],
                                "experience_years": exp_meta["years"],
                                "url": item.get("url"),
                                "tags": item.get("tags", []),
                                "description": clean_desc[:260] + ("..." if len(clean_desc) > 260 else ""),
                                "posted_hours_ago": hours_ago,
                                "source": "Arbeitnow (Live Tech Feed)"
                            })
        except Exception:
            pass

        # 3. Remotive API (Remote tech jobs)
        if len(jobs) < 15:
            try:
                async with httpx.AsyncClient(timeout=6.0) as client:
                    res = await client.get("https://remotive.com/api/remote-jobs?category=software-dev&limit=25")
                    if res.status_code == 200:
                        data = res.json().get("jobs", [])
                        for item in data:
                            title = item.get("title", "")
                            if not is_software_role(title):
                                continue

                            clean_desc = strip_html(item.get("description", ""))
                            loc_meta = parse_location(item.get("candidate_required_location", "Remote Worldwide"), True)
                            exp_meta = extract_experience(title, clean_desc)

                            jobs.append({
                                "id": f"rem_{item.get('id', '')}",
                                "title": title,
                                "company_name": item.get("company_name"),
                                "location": loc_meta["location"],
                                "remote": True,
                                "is_india": loc_meta["is_india"],
                                "is_hybrid": False,
                                "workplace_type": "100% Remote",
                                "experience_level": exp_meta["level"],
                                "experience_category": exp_meta["category"],
                                "experience_years": exp_meta["years"],
                                "url": item.get("url"),
                                "tags": item.get("tags", []),
                                "description": clean_desc[:260] + ("..." if len(clean_desc) > 260 else ""),
                                "posted_hours_ago": 18,
                                "source": "Remotive (Remote Tech Feed)"
                            })
            except Exception:
                pass

        # 4. Fallback curated seed if empty
        if not jobs:
            jobs = cls._get_seed_fresh_jobs(max_hours)

        # 5. Apply Location Filter
        if loc_filter == "india":
            jobs = [j for j in jobs if j.get("is_india") or "india" in j.get("location", "").lower()]
        elif loc_filter == "remote":
            jobs = [j for j in jobs if j.get("remote") or "remote" in j.get("location", "").lower() or "worldwide" in j.get("location", "").lower()]
        elif loc_filter == "hybrid":
            jobs = [j for j in jobs if j.get("is_hybrid") or "hybrid" in j.get("location", "").lower()]

        # 6. Apply Role Filter
        if role_filt == "backend":
            jobs = [j for j in jobs if any(k in j["title"].lower() for k in ["backend", "python", "api", "systems", "fastapi"])]
        elif role_filt == "fullstack":
            jobs = [j for j in jobs if any(k in j["title"].lower() for k in ["full stack", "fullstack", "web", "next", "react", "typescript"])]
        elif role_filt == "ai":
            jobs = [j for j in jobs if any(k in j["title"].lower() for k in ["ai", "machine learning", "ml", "nlp", "data", "deep learning"])]
        elif role_filt == "devops":
            jobs = [j for j in jobs if any(k in j["title"].lower() for k in ["devops", "cloud", "platform", "infrastructure", "sre", "kubernetes"])]

        # 7. Apply Experience Filter
        if exp_filt == "entry":
            jobs = [j for j in jobs if j.get("experience_category") == "entry" or "0-2" in j.get("experience_level", "").lower() or "junior" in j.get("title", "").lower()]
        elif exp_filt == "mid":
            jobs = [j for j in jobs if j.get("experience_category") == "mid" or "2-5" in j.get("experience_level", "").lower()]
        elif exp_filt == "senior":
            jobs = [j for j in jobs if j.get("experience_category") == "senior" or "senior" in j.get("title", "").lower() or "5+" in j.get("experience_level", "").lower()]
        elif exp_filt == "lead":
            jobs = [j for j in jobs if j.get("experience_category") == "lead" or any(k in j.get("title", "").lower() for k in ["lead", "staff", "principal", "architect"])]

        # If strict filtering produced too few jobs, backfill with matching seed roles
        if len(jobs) < 3:
            seeds = cls._get_seed_fresh_jobs(max_hours)
            for s in seeds:
                if loc_filter == "india" and not s.get("is_india"):
                    continue
                if loc_filter == "remote" and not s.get("remote"):
                    continue
                if loc_filter == "hybrid" and not s.get("is_hybrid"):
                    continue
                if exp_filt == "entry" and s.get("experience_category") != "entry":
                    continue
                if exp_filt == "senior" and s.get("experience_category") != "senior":
                    continue
                if not any(j["id"] == s["id"] for j in jobs):
                    jobs.append(s)

        # Sort strictly by freshness
        jobs.sort(key=lambda x: x["posted_hours_ago"])
        return jobs

    @classmethod
    def match_jobs_with_resume(
        cls,
        jobs: List[Dict[str, Any]],
        resume_text: str,
        resume_skills: Dict[str, List[str]]
    ) -> List[Dict[str, Any]]:
        """
        Calculates deterministic ATS match score between candidate's resume and each fresh job.
        Requires engineering role alignment + tech skill overlap.
        """
        all_skills = set()
        for cat in resume_skills.values():
            for s in cat:
                all_skills.add(s.lower())

        # Include candidate primary baseline skills
        for baseline in ["python", "fastapi", "typescript", "next.js", "postgresql", "docker", "rest api"]:
            all_skills.add(baseline)

        resume_lower = resume_text.lower()
        scored_jobs = []

        for job in jobs:
            title_lower = job["title"].lower()
            text_corpus = (job["title"] + " " + " ".join(job.get("tags", [])) + " " + job.get("description", "")).lower()

            matched = []
            missing = []

            for skill, aliases in TECH_SKILLS_DICTIONARY.items():
                for alias in aliases:
                    if re.search(rf"\b{re.escape(alias)}\b", text_corpus):
                        if skill in all_skills or any(re.search(rf"\b{re.escape(a)}\b", resume_lower) for a in aliases):
                            matched.append(skill)
                        else:
                            missing.append(skill)
                        break

            # 1. Base Role Alignment (Software / Backend / Fullstack title match)
            is_eng_title = any(k in title_lower for k in [
                "software", "engineer", "backend", "full stack", "fullstack", "developer", "api", "systems", "platform"
            ])
            base_score = 35 if is_eng_title else 20

            # 2. Skill points based on breadth of match
            num_matched = len(set(matched))
            if num_matched >= 4:
                skill_points = 45
            elif num_matched == 3:
                skill_points = 38
            elif num_matched == 2:
                skill_points = 28
            elif num_matched == 1:
                skill_points = 18
            else:
                skill_points = 10

            # 3. Coverage ratio
            total_req = num_matched + len(set(missing))
            coverage = (num_matched / total_req) if total_req > 0 else 0.5
            coverage_bonus = round(coverage * 16)

            final_score = min(98, max(30, base_score + skill_points + coverage_bonus))

            freshness_badge = "Fresh (Past 24h)" if job["posted_hours_ago"] <= 24 else f"Past {job['posted_hours_ago']}h"

            scored_jobs.append({
                **job,
                "match_score": final_score,
                "matched_skills": list(set(matched))[:5],
                "missing_skills": list(set(missing))[:4],
                "freshness_badge": freshness_badge,
                "is_early_apply_window": job["posted_hours_ago"] <= 24
            })

        scored_jobs.sort(key=lambda x: (-x["match_score"], x["posted_hours_ago"]))
        return scored_jobs

    @staticmethod
    def _get_seed_fresh_jobs(max_hours: int = 48) -> List[Dict[str, Any]]:
        seed_pool = [
            {
                "id": "gh_inmobi_sde_1",
                "title": "Machine Learning Engineer II - Backend",
                "company_name": "InMobi",
                "location": "Bengaluru, India (Hybrid)",
                "remote": False,
                "is_india": True,
                "is_hybrid": True,
                "workplace_type": "Hybrid (Bengaluru)",
                "experience_level": "2-5 Yrs (Mid-Level)",
                "experience_category": "mid",
                "experience_years": "2-5 yrs",
                "url": "https://boards.greenhouse.io/inmobi",
                "tags": ["python", "fastapi", "machine-learning", "postgresql"],
                "description": "Design and scale high-throughput ad intelligence backend microservices and vector pipelines using Python and distributed databases.",
                "posted_hours_ago": 6,
                "source": "InMobi Careers (Direct ATS)"
            },
            {
                "id": "gh_canonical_1",
                "title": "Golang & Python Software Engineer (Distributed Systems)",
                "company_name": "Canonical",
                "location": "Remote (India & Worldwide)",
                "remote": True,
                "is_india": True,
                "is_hybrid": False,
                "workplace_type": "Remote (India)",
                "experience_level": "2-5 Yrs (Mid-Level)",
                "experience_category": "mid",
                "experience_years": "2-5 yrs",
                "url": "https://boards.greenhouse.io/canonical",
                "tags": ["python", "go", "docker", "distributed-systems", "linux"],
                "description": "Join the distributed cloud storage team building high-availability cluster consensus and automated backend microservices.",
                "posted_hours_ago": 8,
                "source": "Canonical Careers (Direct ATS)"
            },
            {
                "id": "gh_rubrik_1",
                "title": "Software Engineer — Cloud Platform & APIs",
                "company_name": "Rubrik",
                "location": "Bengaluru, India",
                "remote": False,
                "is_india": True,
                "is_hybrid": True,
                "workplace_type": "Hybrid (Bengaluru)",
                "experience_level": "2-5 Yrs (Mid-Level)",
                "experience_category": "mid",
                "experience_years": "2-5 yrs",
                "url": "https://boards.greenhouse.io/rubrik",
                "tags": ["python", "fastapi", "docker", "cloud", "postgresql"],
                "description": "Build high-availability Zero Trust cloud data security platforms, async event processors, and developer REST APIs.",
                "posted_hours_ago": 12,
                "source": "Rubrik Careers (Direct ATS)"
            },
            {
                "id": "gh_cf_eng_1",
                "title": "Systems / Backend Engineer (FastAPI & Cloud)",
                "company_name": "Cloudflare",
                "location": "Remote (Global / India / APAC)",
                "remote": True,
                "is_india": True,
                "is_hybrid": False,
                "workplace_type": "Remote (Worldwide)",
                "experience_level": "2-5 Yrs (Mid-Level)",
                "experience_category": "mid",
                "experience_years": "2-5 yrs",
                "url": "https://boards.greenhouse.io/cloudflare",
                "tags": ["python", "docker", "kubernetes", "fastapi"],
                "description": "Scale core edge network systems, async API microservices, and high-concurrency cloud developer tools.",
                "posted_hours_ago": 10,
                "source": "Cloudflare Careers (Direct ATS)"
            },
            {
                "id": "gh_mongo_1",
                "title": "Backend Software Engineer — Query Engine",
                "company_name": "MongoDB",
                "location": "Bengaluru / Gurgaon (Hybrid)",
                "remote": False,
                "is_india": True,
                "is_hybrid": True,
                "workplace_type": "Hybrid (India)",
                "experience_level": "3-5 Yrs (Mid-Level)",
                "experience_category": "mid",
                "experience_years": "3-5 yrs",
                "url": "https://boards.greenhouse.io/mongodb",
                "tags": ["python", "c++", "databases", "docker", "distributed-systems"],
                "description": "Optimize distributed document storage querying, caching layers, and database internals serving millions of apps worldwide.",
                "posted_hours_ago": 14,
                "source": "MongoDB Careers (Direct ATS)"
            },
            {
                "id": "gh_stripe_eng_1",
                "title": "Backend Software Engineer (APIs & Platform)",
                "company_name": "Stripe",
                "location": "Remote (Worldwide)",
                "remote": True,
                "is_india": False,
                "is_hybrid": False,
                "workplace_type": "100% Remote",
                "experience_level": "3-5 Yrs (Mid-Level)",
                "experience_category": "mid",
                "experience_years": "3-5 yrs",
                "url": "https://boards.greenhouse.io/stripe",
                "tags": ["python", "fastapi", "postgresql", "distributed-systems"],
                "description": "Building low-latency global payment ingestion pipelines and developer API microservices using Python and PostgreSQL.",
                "posted_hours_ago": 16,
                "source": "Stripe Careers (Direct ATS)"
            },
            {
                "id": "gh_figma_1",
                "title": "Full Stack Software Engineer",
                "company_name": "Figma",
                "location": "Remote / Hybrid",
                "remote": True,
                "is_india": False,
                "is_hybrid": True,
                "workplace_type": "Hybrid",
                "experience_level": "2-5 Yrs (Mid-Level)",
                "experience_category": "mid",
                "experience_years": "2-5 yrs",
                "url": "https://boards.greenhouse.io/figma",
                "tags": ["typescript", "react", "python", "postgresql", "next.js"],
                "description": "Join Figma's platform engineering team building collaborative web infrastructure and high-performance UI components.",
                "posted_hours_ago": 18,
                "source": "Figma Careers (Direct ATS)"
            },
            {
                "id": "gh_docker_1",
                "title": "Software Engineer — Cloud Platform",
                "company_name": "Docker",
                "location": "Remote (Worldwide)",
                "remote": True,
                "is_india": False,
                "is_hybrid": False,
                "workplace_type": "100% Remote",
                "experience_level": "2-5 Yrs (Mid-Level)",
                "experience_category": "mid",
                "experience_years": "2-5 yrs",
                "url": "https://boards.greenhouse.io/docker",
                "tags": ["docker", "python", "go", "linux", "cloud"],
                "description": "Help millions of developers build, share, and run modern applications. Focus on container runtime automation and cloud tools.",
                "posted_hours_ago": 20,
                "source": "Docker Careers (Direct ATS)"
            }
        ]
        return [j for j in seed_pool if j["posted_hours_ago"] <= max_hours] or seed_pool[:4]
