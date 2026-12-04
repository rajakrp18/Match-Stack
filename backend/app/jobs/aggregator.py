import asyncio
import datetime
import hashlib
import html
import re
from collections import Counter
from typing import Any, Dict, List, Optional, Tuple
from urllib.parse import urlparse

import httpx

from app.core.config import settings
from app.core.constants import TECH_SKILLS_DICTIONARY
from app.jobs.cache import job_cache

# Direct Greenhouse ATS companies (including strong India & global remote engineering hubs)
GREENHOUSE_COMPANIES = [
    {"slug": "inmobi", "name": "InMobi", "primary_loc": "Bengaluru, India / Hybrid"},
    {"slug": "rubrik", "name": "Rubrik", "primary_loc": "Bengaluru, India / Hybrid"},
    {"slug": "mongodb", "name": "MongoDB", "primary_loc": "Bengaluru / Gurgaon / Remote"},
    {"slug": "canonical", "name": "Canonical", "primary_loc": "Remote (India & Worldwide)"},
    {"slug": "cloudflare", "name": "Cloudflare", "primary_loc": "Remote / Hybrid"},
    {"slug": "stripe", "name": "Stripe", "primary_loc": "Remote (Worldwide)"},
    {"slug": "databricks", "name": "Databricks", "primary_loc": "Remote / Hybrid"},
    {"slug": "elastic", "name": "Elastic", "primary_loc": "Remote (Global)"},
    {"slug": "groww", "name": "Groww", "primary_loc": "Bengaluru, India"},
    {"slug": "gitlab", "name": "GitLab", "primary_loc": "100% Remote (Worldwide)"},
    {"slug": "reddit", "name": "Reddit", "primary_loc": "Remote / Hybrid"},
    {"slug": "affirm", "name": "Affirm", "primary_loc": "Remote / Hybrid"},
    {"slug": "coinbase", "name": "Coinbase", "primary_loc": "100% Remote (Global)"},
    {"slug": "okta", "name": "Okta", "primary_loc": "Remote / Hybrid"},
    {"slug": "datadog", "name": "Datadog", "primary_loc": "Remote / Hybrid"},
    {"slug": "figma", "name": "Figma", "primary_loc": "Remote / Hybrid"},
    {"slug": "brex", "name": "Brex", "primary_loc": "Remote / Hybrid"},
    {"slug": "cockroachlabs", "name": "Cockroach Labs", "primary_loc": "Remote (US & Global)"},
]

COUNTRY_DATA = {
    "india": {
        "name": "India",
        "code": "in",
        "keywords": [
            "india", "bengaluru", "bangalore", "hyderabad", "pune", "mumbai", "delhi",
            "new delhi", "gurgaon", "gurugram", "noida", "kolkata", "chennai",
            "ahmedabad", "jaipur", "kochi", "indore", "chandigarh", "karnataka",
            "maharashtra", "telangana", "west bengal", "uttar pradesh", "haryana", "tamil nadu"
        ],
        "default_city": "Bengaluru",
    },
    "us": {
        "name": "United States",
        "code": "us",
        "keywords": [
            "usa", "united states", "u.s.", "san francisco", "bay area", "new york",
            "nyc", "seattle", "austin", "boston", "chicago", "los angeles", "california",
            "texas", "washington", "atlanta", "denver", "miami", "remote - us", "americas"
        ],
        "default_city": "San Francisco",
    },
    "uk": {
        "name": "United Kingdom",
        "code": "gb",
        "keywords": [
            "uk", "united kingdom", "london", "manchester", "birmingham",
            "edinburgh", "cambridge", "bristol", "england", "scotland"
        ],
        "default_city": "London",
    },
    "de": {
        "name": "Germany / EU",
        "code": "de",
        "keywords": [
            "germany", "deutschland", "berlin", "munich", "münchen", "hamburg",
            "frankfurt", "amsterdam", "netherlands", "europe", "dublin", "ireland",
            "paris", "france", "emea", "spain", "portugal", "poland", "greece"
        ],
        "default_city": "Berlin",
    },
    "ca": {
        "name": "Canada",
        "code": "ca",
        "keywords": ["canada", "toronto", "vancouver", "montreal", "ottawa", "ontario", "british columbia"],
        "default_city": "Toronto",
    },
}

TECH_ROLE_KEYWORDS = [
    "engineer", "developer", "architect", "programmer", "backend", "frontend",
    "full stack", "fullstack", "full-stack", "software", "devops", "platform",
    "systems", "sde", "data engineer", "machine learning", "ai ", "applied ai",
    "gen ai", "genai", "llm", "cloud", "infrastructure", "qa automation", "sdet",
    "sre", "nlp", "site reliability", "mobile", "android", "ios", "react", "python"
]

NON_TECH_ROLE_KEYWORDS = [
    "sales", "commercial", "account executive", "account manager", "legal",
    "recruiter", "talent acquisition", "human resources", "marketing", "content writer",
    "copywriter", "business development", "bdr", "sdr", "finance", "treasury",
    "licensing", "office manager", "receptionist", "buyer", "payroll", "attorney"
]


def strip_html(raw_html: str, preserve_lines: bool = False) -> str:
    """Sanitizes HTML into clean readable text, optionally preserving paragraph/bullet breaks."""
    if not raw_html:
        return ""
    text = html.unescape(raw_html)
    text = re.sub(r"<(script|style)[^>]*>.*?</\1>", " ", text, flags=re.DOTALL | re.IGNORECASE)
    if preserve_lines:
        text = re.sub(r"<li[^>]*>", "\n• ", text, flags=re.IGNORECASE)
        text = re.sub(r"</(p|div|h[1-6]|li|tr|ul|ol)>|<br\s*/?>", "\n", text, flags=re.IGNORECASE)
        clean = re.sub(r"<[^>]+>", " ", text)
        clean = re.sub(r"[ \t]+", " ", clean)
        clean = re.sub(r"\n{3,}", "\n\n", clean)
        return "\n".join(line.strip() for line in clean.splitlines() if line.strip()).strip()
    clean = re.sub(r"<[^>]+>", " ", text)
    clean = re.sub(r"\s+", " ", clean).strip()
    return clean


def parse_location(loc_str: str, remote_bool: bool = False) -> Dict[str, Any]:
    """Extracts structured country, city, and canonical workplace mode ('Remote' | 'Hybrid' | 'On-site')."""
    loc_clean = (loc_str or "Remote").strip()
    loc_lower = loc_clean.lower()

    detected_country = "Worldwide"
    detected_city = "Remote"

    if any(re.search(rf"\b{re.escape(c)}\b", loc_lower) if len(c) <= 3 else (c in loc_lower) for c in COUNTRY_DATA["india"]["keywords"]):
        detected_country = "India"
        for city in ["bengaluru", "bangalore", "hyderabad", "pune", "mumbai", "delhi", "new delhi", "gurgaon", "gurugram", "noida", "kolkata", "chennai", "ahmedabad", "jaipur", "kochi"]:
            if city in loc_lower:
                detected_city = "Bengaluru" if city == "bangalore" else ("Gurgaon" if city == "gurugram" else city.title())
                break
        if detected_city == "Remote":
            detected_city = "India (Pan-India)"
    elif any(re.search(rf"\b{re.escape(c)}\b", loc_lower) if len(c) <= 3 else (c in loc_lower) for c in COUNTRY_DATA["us"]["keywords"]):
        detected_country = "United States"
        for city in ["san francisco", "new york", "seattle", "austin", "boston", "chicago", "los angeles", "atlanta", "denver"]:
            if city in loc_lower:
                detected_city = city.title()
                break
        if detected_city == "Remote":
            detected_city = "United States"
    elif any(re.search(rf"\b{re.escape(c)}\b", loc_lower) if len(c) <= 3 else (c in loc_lower) for c in COUNTRY_DATA["uk"]["keywords"]):
        detected_country = "United Kingdom"
        detected_city = "London" if "london" in loc_lower else ("Manchester" if "manchester" in loc_lower else "United Kingdom")
    elif any(c in loc_lower for c in COUNTRY_DATA["de"]["keywords"]):
        detected_country = "Germany / EU"
        for city in ["berlin", "munich", "amsterdam", "dublin", "paris", "hamburg", "zurich"]:
            if city in loc_lower:
                detected_city = city.title()
                break
        if detected_city == "Remote":
            detected_city = "Europe"
    elif any(c in loc_lower for c in COUNTRY_DATA["ca"]["keywords"]):
        detected_country = "Canada"
        for city in ["toronto", "vancouver", "montreal", "ottawa"]:
            if city in loc_lower:
                detected_city = city.title()
                break
        if detected_city == "Remote":
            detected_city = "Canada"

    is_india = detected_country == "India"
    is_hybrid = "hybrid" in loc_lower or "flex" in loc_lower
    is_remote = (
        bool(remote_bool)
        or any(w in loc_lower for w in ["remote", "worldwide", "anywhere", "home based", "virtual", "work from home", "wfh"])
    ) and not is_hybrid

    if is_hybrid:
        workplace_mode = "Hybrid"
        workplace_type = f"Hybrid ({detected_city})" if detected_city != "Remote" else "Hybrid"
    elif is_remote:
        workplace_mode = "Remote"
        workplace_type = f"Remote ({detected_country})" if detected_country != "Worldwide" else "100% Remote"
    else:
        workplace_mode = "On-site"
        workplace_type = f"On-site ({detected_city})" if detected_city != "Remote" else "On-site"

    return {
        "location": loc_clean,
        "is_india": is_india,
        "is_remote": is_remote or workplace_mode == "Remote",
        "is_hybrid": is_hybrid,
        "country": detected_country,
        "city": detected_city,
        "workplace_mode": workplace_mode,
        "workplace_type": workplace_type,
    }


def is_software_role(title: str) -> bool:
    """Strictly filters for software/AI/engineering roles while rejecting non-tech roles."""
    title_lower = (title or "").lower()
    for kw in NON_TECH_ROLE_KEYWORDS:
        if re.search(rf"\b{re.escape(kw)}\b", title_lower):
            return False
    return any(k in title_lower for k in TECH_ROLE_KEYWORDS)


def extract_experience(title: str, desc: str = "", required_months: Any = None) -> Dict[str, Any]:
    """Extracts exact years of experience & seniority cleanly from JDs, API metadata, and titles."""
    title_lower = (title or "").lower()
    desc_full = (desc or "")[:12000].lower()

    is_intern = any(k in title_lower for k in ["intern", "internship", "trainee", "apprentice"])
    if is_intern:
        return {"level": "Internship", "category": "internship", "years": "0 yrs", "min_years": 0, "max_years": 0}

    is_lead_title = any(
        re.search(rf"\b{re.escape(k)}\b", title_lower)
        for k in ["lead", "principal", "staff", "architect", "head of", "director", "vp", "fellow", "engineering manager"]
    )
    is_senior_title = any(
        re.search(rf"\b{re.escape(k)}\b", title_lower)
        for k in ["senior", "sr", "iii", "iv", "sde 3", "sde iii", "sde-3", "engineer iii", "engineer 3"]
    ) or bool(re.search(r"\b(?:looking for|seeking|hiring)\s+(?:a|an)\s+senior\b", desc_full[:800]))
    is_entry_title = any(
        re.search(rf"\b{re.escape(k)}\b", title_lower)
        for k in ["junior", "jr", "entry", "associate", "graduate", "early career", "fresher", "sde 1", "sde i", "sde-1", "engineer i", "engineer 1"]
    )
    is_mid_title = any(
        re.search(rf"\b{re.escape(k)}\b", title_lower)
        for k in ["sde 2", "sde ii", "sde-2", "engineer ii", "engineer 2", "mid-level", "mid level", "medior"]
    )

    def _classify(min_y: int, max_y: Optional[int] = None, is_plus: bool = False) -> Dict[str, Any]:
        yr_str = f"{min_y}-{max_y} yrs" if (max_y is not None and max_y > min_y) else (f"{min_y}+ yrs" if is_plus else f"{min_y} yrs")
        yr_label = f"{min_y}-{max_y} Yrs" if (max_y is not None and max_y > min_y) else (f"{min_y}+ Yrs" if is_plus else f"{min_y} Yrs")
        out_max = max_y if (max_y is not None and max_y >= min_y) else None

        if is_lead_title or (min_y >= 8 and not is_senior_title):
            cat, tier = "lead", "Lead / Staff"
        elif min_y >= 5 or (out_max is not None and out_max >= 6 and min_y >= 3) or is_senior_title:
            cat, tier = "senior", "Senior"
        elif min_y <= 1 and ((out_max is not None and out_max <= 2) or (out_max is None and min_y <= 1)):
            cat, tier = "entry", "Entry / Junior"
        else:
            cat, tier = "mid", "Mid-Level"

        return {
            "level": f"{yr_label} ({tier})",
            "category": cat,
            "years": yr_str,
            "min_years": min_y,
            "max_years": out_max,
        }

    # 1. Structured API required_experience_in_months (e.g. JSearch)
    if required_months is not None:
        try:
            m_val = float(required_months)
            if 0 < m_val <= 240:
                y_api = max(1, round(m_val / 12.0))
                return _classify(y_api, is_plus=True)
        except Exception:
            pass

    def _valid_exp_ctx(snippet_ctx: str) -> bool:
        bad = ["company history", "founded", "in business", "for over", "celebrating", "old", "warranty", "lease", "visa"]
        return not any(b in snippet_ctx for b in bad)

    def _clause_ctx(start: int, end: int) -> str:
        ls = max(desc_full.rfind("\n", 0, start) + 1, desc_full.rfind("•", 0, start) + 1, 0)
        nl = desc_full.find("\n", end)
        le = nl if nl != -1 else len(desc_full)
        return desc_full[max(ls, start - 50) : min(le, end + 65)]

    def _ctx_weight(snippet_ctx: str) -> int:
        w = 0
        if any(
            k in snippet_ctx
            for k in [
                "experience:",
                "required experience",
                "of experience",
                "of professional",
                "of software",
                "of backend",
                "of front-end",
                "of engineering",
                "in software",
                "enterprise software",
                "development experience",
            ]
        ):
            w += 3
        if any(k in snippet_ctx for k in ["bachelor", "master", "ph.d", "degree with"]):
            w -= 3
        if any(k in snippet_ctx for k in ["hands-on experience with", "experience with"]):
            w -= 2
        return w

    # 2. Collect ALL candidate year ranges AND N+ year phrases across full JD
    # Score strictly within the current bullet/line so prior lines cannot bleed in!
    all_candidates: List[Tuple[int, int, Optional[int], bool]] = []

    for m in re.finditer(r"\b(\d{1,2})\s*(?:-|to|–)\s*(\d{1,2})\s*\+?\s*(?:years?|yrs?)\b", desc_full):
        lo, hi = int(m.group(1)), int(m.group(2))
        if 0 <= lo <= hi <= 18 and hi > 0:
            ctx = _clause_ctx(m.start(), m.end())
            if _valid_exp_ctx(ctx):
                all_candidates.append((_ctx_weight(ctx), lo, hi, False))

    for m in re.finditer(
        r"(?:\b(\d{1,2})\s*\+\s*(?:years?|yrs?)\b|(?:minimum|min\.?|at\s+least|minimum\s+of|requires?|with)\s+(\d{1,2})\s*\+?\s*(?:years?|yrs?)\b|\b(\d{1,2})\s*\+?\s*(?:years?|yrs?)\s*(?:of|in)?\s*(?:[\w/\-,]+\s+){0,5}(?:experience|exp)\b)",
        desc_full,
    ):
        raw_num = m.group(1) or m.group(2) or m.group(3)
        if not raw_num:
            continue
        y = int(raw_num)
        if 0 < y <= 18:
            ctx = _clause_ctx(m.start(), m.end())
            if _valid_exp_ctx(ctx):
                # Avoid splitting an already captured "2-5 years" tail ("5 years")
                prefix_chk = desc_full[max(0, m.start() - 6) : m.start()]
                if re.search(r"\d+\s*(?:-|to|–)\s*$", prefix_chk):
                    continue
                all_candidates.append((_ctx_weight(ctx), y, None, True))

    if all_candidates:
        # Pick highest priority context, then highest minimum required years
        _, best_min, best_max, best_plus = max(all_candidates, key=lambda c: (c[0], c[1], c[2] or 0))
        return _classify(best_min, best_max, is_plus=best_plus)

    # 3. Seniority from title or introductory role statement when exact years weren't disclosed
    if is_lead_title:
        return {"level": "Lead / Staff (7+ Yrs est.)", "category": "lead", "years": "7+ yrs (est.)", "min_years": 7, "max_years": None}
    if is_senior_title:
        return {"level": "Senior (5+ Yrs est.)", "category": "senior", "years": "5+ yrs (est.)", "min_years": 5, "max_years": None}
    if is_entry_title:
        return {"level": "Entry / Junior (0-2 Yrs)", "category": "entry", "years": "0-2 yrs", "min_years": 0, "max_years": 2}
    if is_mid_title:
        return {"level": "Mid-Level (2-5 Yrs est.)", "category": "mid", "years": "2-5 yrs (est.)", "min_years": 2, "max_years": 5}

    return {"level": "Exp. Not Stated", "category": "unspecified", "years": "Not stated", "min_years": None, "max_years": None}


def extract_skills_list(title: str, desc: str = "", raw_tags: Optional[List[str]] = None) -> List[str]:
    """Detects normalized technical stack keywords present in title + tags + JD."""
    tags_text = " ".join(str(t) for t in (raw_tags or []) if t)
    corpus = f"{title} {tags_text} {desc}".lower()
    found = []
    for canonical, aliases in TECH_SKILLS_DICTIONARY.items():
        for alias in aliases:
            if re.search(rf"\b{re.escape(alias)}\b", corpus):
                found.append(canonical)
                break
    return found


def normalize_employment_type(raw_type: Any, title: str = "") -> str:
    val = str(raw_type or "").lower()
    t_low = title.lower()
    if "intern" in val or "intern" in t_low:
        return "Internship"
    if "contract" in val or "freelance" in val:
        return "Contract"
    if "part" in val:
        return "Part-time"
    return "Full-time"


def format_relative_time(hours_ago: int) -> str:
    if hours_ago <= 1:
        return "Just now"
    if hours_ago < 24:
        return f"{hours_ago}h ago"
    days = max(1, round(hours_ago / 24))
    if days == 1:
        return "1 day ago"
    if days < 30:
        return f"{days} days ago"
    return "30+ days ago"


def parse_posted_text_hours(posted_str: str) -> int:
    s = (posted_str or "").lower()
    if "just" in s or "minute" in s or "min" in s:
        return 1
    m_hour = re.search(r"(\d+)\s*hour", s)
    if m_hour:
        return max(1, int(m_hour.group(1)))
    m_day = re.search(r"(\d+)\s*day", s)
    if m_day:
        return max(24, int(m_day.group(1)) * 24)
    m_week = re.search(r"(\d+)\s*week", s)
    if m_week:
        return max(168, int(m_week.group(1)) * 168)
    m_month = re.search(r"(\d+)\s*month", s)
    if m_month:
        return max(720, int(m_month.group(1)) * 720)
    return 24


def matches_search_query(query: str, title: str, company: str, tags: Optional[list] = None, description: str = "") -> bool:
    """Semantic role expansion + multi-token keyword search (supports simple AND/OR or phrase tokens)."""
    if not query or not query.strip():
        return True

    q = query.lower().strip()
    title_lower = title.lower()
    comp_lower = company.lower()
    tags_lower = " ".join(str(t) for t in (tags or []) if t).lower()
    desc_sample = (description or "")[:900].lower()
    full_text = f"{title_lower} {comp_lower} {tags_lower} {desc_sample}"

    if q in full_text:
        return True

    software_synonyms = ["software developer", "software engineer", "developer", "programmer", "sde", "software dev"]
    if any(syn in q for syn in software_synonyms):
        extra_tokens = [
            t for t in re.split(r"[\s,\-]+", q)
            if t and t not in {"software", "developer", "engineer", "role", "jobs", "job", "position", "dev", "in"}
        ]
        if not extra_tokens:
            return is_software_role(title)
        if all(tok in full_text for tok in extra_tokens) and is_software_role(title):
            return True

    words = [
        w for w in re.split(r"[\s,\-\+]+", q)
        if len(w) > 1 and w not in {"the", "a", "an", "and", "or", "in", "for", "with", "jobs", "job", "at"}
    ]
    if words and all(w in full_text for w in words):
        return True

    # Soft OR fallback when multiple words exist (if query includes e.g. tech stack + title)
    if len(words) >= 2 and any(w in title_lower or w in tags_lower for w in words):
        return True

    return False


def _stable_id(prefix: str, seed: str) -> str:
    digest = hashlib.md5((seed or "").encode("utf-8", errors="ignore")).hexdigest()[:12]
    return f"{prefix}_{digest}"


def _to_float(val: Any) -> Optional[float]:
    if val is None or val == "":
        return None
    if isinstance(val, (int, float)):
        return float(val) if val > 0 else None
    s = re.sub(r"[^0-9.]", "", str(val))
    try:
        v = float(s)
        return v if v > 0 else None
    except Exception:
        return None


def compute_salary_usd(
    min_sal: Any,
    max_sal: Any,
    currency: Optional[str],
    period: Optional[str],
) -> float:
    """Normalizes any salary into estimated annual USD float so filtering & sorting never fail across currencies."""
    hi = _to_float(max_sal)
    lo = _to_float(min_sal)
    # Guard against corrupted cached ranges where min was parsed in thousands (e.g. 57000) and max missed its 'k' (67)
    if lo and hi and lo >= 1000 and hi < 500:
        hi = hi * 1000.0
    val = hi or lo
    if not val:
        return 0.0

    cur = (currency or "USD").upper().strip()
    per = (period or "").lower()
    if "hour" in per or "hr" in per or (val < 400 and cur in {"USD", "$", "EUR", "€", "GBP", "£", "CAD", "AUD"}):
        val = val * 2080.0
    elif "month" in per or (cur in {"INR", "₹"} and 5000 <= val < 90000 and not ("lpa" in per or "year" in per)):
        val = val * 12.0

    rates = {
        "INR": 1.0 / 84.0,
        "₹": 1.0 / 84.0,
        "EUR": 1.08,
        "€": 1.08,
        "GBP": 1.27,
        "£": 1.27,
        "CAD": 0.72,
        "AUD": 0.65,
        "USD": 1.0,
        "$": 1.0,
    }
    return round(val * rates.get(cur, 1.0), 2)


def format_salary_equivalent(salary_annual_usd: float, raw_currency: Optional[str] = None) -> Optional[str]:
    """Formats cross-currency annual equivalent (~₹15.7 LPA / ~₹1.4 Cr or ~$21k/yr)."""
    if not salary_annual_usd or salary_annual_usd <= 0:
        return None
    cur = (raw_currency or "USD").upper().strip()
    if cur in {"INR", "₹"}:
        usd_k = salary_annual_usd / 1000.0
        return f"~${usd_k:.1f}k/yr" if usd_k < 100 else f"~${round(usd_k)}k/yr"
    inr_total = salary_annual_usd * 84.0
    lpa = inr_total / 100000.0
    if lpa >= 100.0:
        cr = lpa / 100.0
        return f"~₹{cr:.2f} Cr/yr" if cr < 10 else f"~₹{cr:.1f} Cr/yr"
    return f"~₹{lpa:.1f} LPA"


def format_salary_display(
    min_sal: Any,
    max_sal: Any,
    currency: Optional[str],
    period: Optional[str],
    raw_string: Optional[str] = None,
) -> Optional[str]:
    if raw_string and str(raw_string).strip():
        rs = str(raw_string).strip()
        if any(ch.isdigit() for ch in rs):
            return rs
    lo = _to_float(min_sal)
    hi = _to_float(max_sal)
    if lo and hi and lo >= 1000 and hi < 500:
        hi = hi * 1000.0
    if lo or hi:
        sym_map = {"USD": "$", "INR": "₹", "EUR": "€", "GBP": "£", "CAD": "C$", "AUD": "A$"}
        raw_cur = (currency or "USD").strip()
        cur = sym_map.get(raw_cur.upper(), raw_cur if len(raw_cur) <= 2 else f"{raw_cur} ")
        sample_val = hi or lo or 0
        per_str = (period or "").lower()
        if "hour" in per_str or "hr" in per_str or (sample_val < 400 and raw_cur.upper() in {"USD", "$", "EUR", "€", "GBP", "£", "CAD", "AUD"}):
            per = "/hr"
        elif "month" in per_str:
            per = "/mo"
        elif per_str:
            per = f"/{per_str}"
        else:
            per = ""
        if lo and hi:
            return f"{cur}{int(lo):,} - {cur}{int(hi):,}{per}"
        val = lo or hi
        return f"{cur}{int(val):,}{per}"
    return None


def extract_salary_numeric(desc: str, salary_string: Optional[str] = None) -> Tuple[Optional[float], Optional[float], Optional[str]]:
    text = f"{salary_string or ''} {(desc or '')[:2200]}"
    # Match USD/EUR/GBP range: $170k - $200k, $57K - $67K, $120,000 - $160,000, $120-160k, €60k-€80k
    m_fx = re.search(
        r"([\$€£])\s*(\d{2,3}\s*k|\d{1,3}(?:,\d{3})+|\d{2,3})\s*(?:-|to|–|—)\s*[\$€£]?\s*(\d{2,3}\s*k|\d{1,3}(?:,\d{3})+)\b",
        text,
        re.IGNORECASE,
    )
    if m_fx:
        sym = m_fx.group(1)
        cur = {"€": "EUR", "£": "GBP"}.get(sym, "USD")
        g1, g2 = m_fx.group(2).lower().replace(",", "").replace(" ", ""), m_fx.group(3).lower().replace(",", "").replace(" ", "")
        v2 = float(g2[:-1]) * 1000.0 if g2.endswith("k") else float(g2)
        if g1.endswith("k"):
            v1 = float(g1[:-1]) * 1000.0
        else:
            v1 = float(g1) * 1000.0 if (g2.endswith("k") and float(g1) < 1000) else float(g1)
        return v1, v2, cur

    # Match USD hourly range: $50 - $90/hr or $60/hour
    m_hr = re.search(r"\$\s*(\d{2,3}(?:\.\d+)?)\s*(?:(?:-|to|–)\s*\$?\s*(\d{2,3}(?:\.\d+)?))?\s*/?\s*(?:hr|hour)\b", text, re.IGNORECASE)
    if m_hr:
        v1 = float(m_hr.group(1))
        v2 = float(m_hr.group(2)) if m_hr.group(2) else v1
        return v1, v2, "USD"

    # Match single USD/EUR/GBP annual figure like $140,000 or $140k
    m_fx_single = re.search(r"([\$€£])\s*(\d{1,3}(?:,\d{3})+|\d{2,3}\s*k)\b", text, re.IGNORECASE)
    if m_fx_single:
        cur = {"€": "EUR", "£": "GBP"}.get(m_fx_single.group(1), "USD")
        s_c = m_fx_single.group(2).lower().replace(",", "").replace(" ", "")
        val = float(s_c[:-1]) * 1000.0 if s_c.endswith("k") else float(s_c)
        return val, val, cur

    # Match INR LPA style: 12 - 24 LPA, 12L - 18L, 12 - 20 Lakhs, ₹12,00,000 - ₹20,00,000
    m_inr = re.search(r"(\d{1,2}(?:\.\d+)?)\s*L?\s*(?:-|to|–)\s*(\d{1,2}(?:\.\d+)?)\s*(?:LPA|Lakhs?|Lacs?|L)\b", text, re.IGNORECASE)
    if m_inr:
        return float(m_inr.group(1)) * 100000.0, float(m_inr.group(2)) * 100000.0, "INR"
    m_inr_s = re.search(r"\b(\d{1,2}(?:\.\d+)?)\s*(?:LPA|Lakhs?|Lacs?)\b", text, re.IGNORECASE)
    if m_inr_s:
        val = float(m_inr_s.group(1)) * 100000.0
        return val, val, "INR"
    m_inr_num = re.search(r"(?:₹|INR|Rs\.?)\s*(\d{1,2}(?:,\d{2})*,\d{3})(?:\s*(?:-|to|–)\s*(?:₹|INR|Rs\.?)?\s*(\d{1,2}(?:,\d{2})*,\d{3}))?", text, re.IGNORECASE)
    if m_inr_num:
        v1 = float(m_inr_num.group(1).replace(",", ""))
        v2 = float(m_inr_num.group(2).replace(",", "")) if m_inr_num.group(2) else v1
        return v1, v2, "INR"
    return None, None, None


class JobAggregator:
    """
    LinkedIn & Indeed-grade Multi-Source Job Search Engine:
    - Primary Meta-Search: JSearch (RapidAPI v5 - LinkedIn/Indeed/Naukri/Glassdoor via Google Jobs)
    - Deep Web ATS Discovery: Serper.dev (live Greenhouse / Lever / Ashby board search)
    - Optional Deep Boost: SearchApi Google Jobs
    - Zero-Key Direct ATS & Tech Feeds: Greenhouse (?content=true), Himalayas, Jobicy, Remotive, Arbeitnow
    - Backed by SQLite query cache to preserve API quotas across rapid dynamic filtering & sorting.
    """

    @staticmethod
    def _country_code_from_filters(country_filter: str, location_query: str) -> str:
        c = (country_filter or "all").lower().strip()
        loc = (location_query or "").lower().strip()
        if c in ["in", "india"] or any(k in loc for k in COUNTRY_DATA["india"]["keywords"]):
            return "in"
        if c in ["us", "usa", "united states"] or any(k in loc for k in ["usa", "united states", "san francisco", "new york", "chicago", "seattle", "austin"]):
            return "us"
        if c in ["uk", "gb", "united kingdom"] or any(k in loc for k in ["uk", "london", "manchester"]):
            return "gb"
        if c in ["de", "germany", "eu"] or any(k in loc for k in ["germany", "berlin", "munich", "amsterdam"]):
            return "de"
        if c in ["ca", "canada"] or any(k in loc for k in ["canada", "toronto", "vancouver"]):
            return "ca"
        return "in"  # Smart default for India-based user when location is unspecified

    @classmethod
    async def _fetch_jsearch(
        cls,
        client: httpx.AsyncClient,
        query: str,
        location_query: str,
        country_code: str,
        date_posted: str,
    ) -> List[Dict[str, Any]]:
        if not settings.JSEARCH_RAPIDAPI_KEY:
            return []

        q_clean = (query or "software engineer").strip()
        loc_clean = (location_query or "").strip()
        if loc_clean and loc_clean.lower() not in {"all", "all locations", "worldwide", "anywhere"}:
            search_str = f"{q_clean} in {loc_clean}"
        else:
            search_str = f"{q_clean} in India" if country_code == "in" else q_clean

        date_map = {"24h": "today", "today": "today", "3d": "3days", "48h": "3days", "7d": "week", "week": "week", "14d": "month", "30d": "month", "month": "month"}
        j_date = date_map.get((date_posted or "all").lower(), "all")

        results: List[Dict[str, Any]] = []
        try:
            async def _run_js(q_str: str) -> List[Dict[str, Any]]:
                r = await client.get(
                    "https://jsearch.p.rapidapi.com/search-v2",
                    params={
                        "query": q_str,
                        "num_pages": "1",
                        "country": country_code,
                        "date_posted": j_date,
                    },
                    headers={
                        "x-rapidapi-host": "jsearch.p.rapidapi.com",
                        "x-rapidapi-key": settings.JSEARCH_RAPIDAPI_KEY,
                    },
                    timeout=12.0,
                )
                if r.status_code != 200:
                    return []
                p = r.json()
                db = p.get("data")
                return db.get("jobs", []) if isinstance(db, dict) else (db if isinstance(db, list) else [])

            items = await _run_js(search_str)
            # If searching a smaller regional town returned zero exact hits, fall back cleanly to country hub
            if not items and loc_clean and loc_clean.lower() not in {"india", "all", "remote", "united states", "uk", "canada"}:
                fallback_loc = "India" if country_code == "in" else ""
                fb_query = f"{q_clean} in {fallback_loc}".strip() if fallback_loc else q_clean
                if fb_query.lower() != search_str.lower():
                    items = await _run_js(fb_query)

            now_ts = datetime.datetime.now(datetime.timezone.utc).timestamp()
            for item in items:
                title = item.get("job_title") or ""
                if not title:
                    continue
                comp = item.get("employer_name") or "Hiring Company"
                desc = (item.get("job_description") or "").strip()
                raw_loc = item.get("job_location") or ", ".join(p for p in [item.get("job_city"), item.get("job_state"), item.get("job_country")] if p) or "Remote"
                is_rem = bool(item.get("job_is_remote", False))
                loc_meta = parse_location(raw_loc, is_rem)
                req_months = (item.get("job_required_experience") or {}).get("required_experience_in_months") if isinstance(item.get("job_required_experience"), dict) else None
                exp_meta = extract_experience(title, desc, required_months=req_months)

                posted_ts = item.get("job_posted_at_timestamp")
                if posted_ts:
                    hours_ago = max(1, round((now_ts - float(posted_ts)) / 3600))
                else:
                    hours_ago = parse_posted_text_hours(item.get("job_posted_at", ""))

                min_s = item.get("job_min_salary")
                max_s = item.get("job_max_salary")
                cur = item.get("job_salary_currency")
                per = item.get("job_salary_period")
                sal_disp = format_salary_display(min_s, max_s, cur, per, item.get("job_salary_string"))
                if not (min_s or max_s):
                    min_s, max_s, ext_cur = extract_salary_numeric(desc, sal_disp)
                    cur = cur or ext_cur

                publisher = item.get("job_publisher") or "Google Jobs"
                emp_type = normalize_employment_type(item.get("job_employment_type"), title)
                skills = extract_skills_list(title, desc)
                apply_opts = [
                    {
                        "publisher": o.get("publisher", publisher),
                        "apply_link": o.get("apply_link"),
                        "is_direct": bool(o.get("is_direct", False)),
                    }
                    for o in (item.get("apply_options") or [])
                    if o.get("apply_link")
                ]

                results.append({
                    "id": f"js_{item.get('job_id')}" if item.get("job_id") else _stable_id("js", f"{title}|{comp}"),
                    "title": title,
                    "company_name": comp,
                    "company_logo": item.get("employer_logo"),
                    "location": loc_meta["location"],
                    "city": item.get("job_city") or loc_meta["city"],
                    "state": item.get("job_state") or "",
                    "country": loc_meta["country"],
                    "remote": loc_meta["is_remote"],
                    "is_india": loc_meta["is_india"],
                    "is_hybrid": loc_meta["is_hybrid"],
                    "workplace_mode": loc_meta["workplace_mode"],
                    "workplace_type": loc_meta["workplace_type"],
                    "employment_type": emp_type,
                    "experience_level": exp_meta["level"],
                    "experience_category": exp_meta["category"],
                    "experience_years": exp_meta["years"],
                    "salary_min": min_s,
                    "salary_max": max_s,
                    "salary_currency": cur,
                    "salary_period": per,
                    "salary_display": sal_disp,
                    "posted_hours_ago": hours_ago,
                    "posted_at_label": item.get("job_posted_at") or format_relative_time(hours_ago),
                    "url": item.get("job_apply_link") or item.get("job_google_link") or "#",
                    "apply_options": apply_opts,
                    "is_direct_ats": bool(item.get("job_apply_is_direct", False)),
                    "publisher": publisher,
                    "source": f"{publisher} (via JSearch)",
                    "description": desc,
                    "description_snippet": re.sub(r"\s+", " ", desc)[:240] + ("..." if len(desc) > 240 else ""),
                    "highlights": item.get("job_highlights") or {},
                    "tags": skills,
                })
        except Exception:
            pass
        return results

    @classmethod
    async def _fetch_searchapi(
        cls,
        client: httpx.AsyncClient,
        query: str,
        location_query: str,
        country_code: str,
    ) -> List[Dict[str, Any]]:
        if not settings.SEARCHAPI_API_KEY:
            return []

        loc_param = (location_query or "").strip()
        if not loc_param or loc_param.lower() in {"all", "worldwide"}:
            loc_param = "India" if country_code == "in" else "United States"

        results: List[Dict[str, Any]] = []
        try:
            res = await client.get(
                "https://www.searchapi.io/api/v1/search",
                params={
                    "engine": "google_jobs",
                    "q": (query or "software developer").strip(),
                    "location": loc_param,
                    "api_key": settings.SEARCHAPI_API_KEY,
                },
                timeout=12.0,
            )
            if res.status_code != 200:
                return []
            items = res.json().get("jobs", [])
            for idx, item in enumerate(items):
                title = item.get("title") or ""
                if not title:
                    continue
                comp = item.get("company_name") or "Hiring Company"
                desc = (item.get("description") or "").strip()
                ext = item.get("detected_extensions") or {}
                extensions = item.get("extensions") or []
                raw_loc = item.get("location") or loc_param
                is_rem = bool(ext.get("work_from_home", False)) or any("work from home" in str(e).lower() or "remote" in str(e).lower() for e in extensions)
                loc_meta = parse_location(raw_loc, is_rem)
                exp_meta = extract_experience(title, desc)
                posted_label = ext.get("posted_at") or "1 day ago"
                hours_ago = parse_posted_text_hours(posted_label)
                emp_type = normalize_employment_type(ext.get("schedule"), title)
                sal_disp = ext.get("salary")
                min_s, max_s, cur = extract_salary_numeric(desc, sal_disp)
                via = (item.get("via") or "Google Jobs").replace("via ", "").strip()
                skills = extract_skills_list(title, desc)

                results.append({
                    "id": f"sa_{item.get('job_id', idx)}",
                    "title": title,
                    "company_name": comp,
                    "company_logo": item.get("thumbnail"),
                    "location": loc_meta["location"],
                    "city": loc_meta["city"],
                    "state": "",
                    "country": loc_meta["country"],
                    "remote": loc_meta["is_remote"],
                    "is_india": loc_meta["is_india"],
                    "is_hybrid": loc_meta["is_hybrid"],
                    "workplace_mode": loc_meta["workplace_mode"],
                    "workplace_type": loc_meta["workplace_type"],
                    "employment_type": emp_type,
                    "experience_level": exp_meta["level"],
                    "experience_category": exp_meta["category"],
                    "experience_years": exp_meta["years"],
                    "salary_min": min_s,
                    "salary_max": max_s,
                    "salary_currency": cur,
                    "salary_period": None,
                    "salary_display": sal_disp,
                    "posted_hours_ago": hours_ago,
                    "posted_at_label": posted_label,
                    "url": item.get("apply_link") or item.get("sharing_link") or "#",
                    "apply_options": [{"publisher": via, "apply_link": item.get("apply_link"), "is_direct": False}] if item.get("apply_link") else [],
                    "is_direct_ats": False,
                    "publisher": via,
                    "source": f"{via} (via SearchApi)",
                    "description": desc,
                    "description_snippet": re.sub(r"\s+", " ", desc)[:240] + ("..." if len(desc) > 240 else ""),
                    "highlights": {},
                    "tags": skills,
                })
        except Exception:
            pass
        return results

    @classmethod
    async def _fetch_serper_ats(
        cls,
        client: httpx.AsyncClient,
        query: str,
        location_query: str,
        country_code: str,
        date_posted: str,
        boost_skills: Optional[List[str]] = None,
    ) -> List[Dict[str, Any]]:
        """Uses Serper.dev Google Search to discover fresh, real Direct ATS portals (Greenhouse/Lever/Ashby)."""
        if not settings.SERPER_API_KEY:
            return []

        q_clean = (query or "software engineer").strip()
        loc_hint = (location_query or "").strip()
        if not loc_hint and country_code == "in":
            loc_hint = "India"

        skill_clause = ""
        if boost_skills:
            clean_sk = [s for s in boost_skills[:3] if s.lower() not in q_clean.lower()]
            if clean_sk:
                skill_clause = "(" + " OR ".join(f'"{s}"' if " " in s or "." in s else s for s in clean_sk) + ")"

        search_q = f'(site:boards.greenhouse.io OR site:jobs.lever.co OR site:jobs.ashbyhq.com) "{q_clean}" {skill_clause} {loc_hint}'.strip()
        tbs_map = {"24h": "qdr:d", "today": "qdr:d", "3d": "qdr:w", "7d": "qdr:w", "week": "qdr:w", "14d": "qdr:m", "30d": "qdr:m", "month": "qdr:m"}
        payload: Dict[str, Any] = {"q": search_q, "gl": country_code, "num": 10}
        if (date_posted or "").lower() in tbs_map:
            payload["tbs"] = tbs_map[(date_posted or "").lower()]

        results: List[Dict[str, Any]] = []
        try:
            res = await client.post(
                "https://google.serper.dev/search",
                headers={"X-API-KEY": settings.SERPER_API_KEY, "Content-Type": "application/json"},
                json=payload,
                timeout=8.0,
            )
            if res.status_code != 200:
                return []
            organic = res.json().get("organic", [])

            async def _enrich_ats(item: Dict[str, Any]) -> Optional[Dict[str, Any]]:
                link = item.get("link", "")
                raw_title = item.get("title", "")
                snippet = item.get("snippet", "")
                if not link or not raw_title:
                    return None

                parsed = urlparse(link)
                host = parsed.netloc.lower()
                parts = [p for p in parsed.path.split("/") if p]
                comp_slug = parts[0] if parts else "Company"
                comp_name = comp_slug.replace("-", " ").title()

                ats_name = "Greenhouse ATS" if "greenhouse" in host else ("Lever ATS" if "lever" in host else "Ashby ATS")
                title_segments = [s.strip() for s in re.split(r"\s+(?:[-|–—])\s+|\s*\|\s*", raw_title) if s.strip()]
                role_seg = next(
                    (
                        s for s in title_segments
                        if s.lower() not in {comp_name.lower(), comp_slug.lower(), "jobs", "careers", "greenhouse", "lever", "ashby"}
                        and not any(s.lower().startswith(p) for p in ["job application for ", "jobs at "])
                    ),
                    title_segments[0] if title_segments else raw_title,
                )
                # Strip prefix like "Job Application for " if matched segment wasn't skipped
                role_seg = re.sub(r"^job application for\s+", "", role_seg, flags=re.IGNORECASE).strip()
                title_clean = role_seg if role_seg.lower() not in {comp_name.lower(), "jobs", "careers"} else f"{q_clean.title()} ({comp_name})"

                full_desc = snippet
                loc_raw = loc_hint or snippet
                is_rem_hint = "remote" in snippet.lower()
                sal_min, sal_max, sal_cur = None, None, None

                # Live fetch public un-gated Lever / Greenhouse single-job JSON APIs to get exact title, location & full JD!
                try:
                    if "lever.co" in host and len(parts) >= 2:
                        job_uuid = parts[1]
                        lr = await client.get(f"https://api.lever.co/v0/postings/{comp_slug}/{job_uuid}", timeout=3.5)
                        if lr.status_code == 200:
                            ld = lr.json()
                            if ld.get("text"):
                                title_clean = ld["text"].strip()
                            cats = ld.get("categories") or {}
                            if cats.get("location"):
                                loc_raw = cats["location"]
                            wp_t = (ld.get("workplaceType") or "").lower()
                            if wp_t == "remote" or "remote" in str(loc_raw).lower():
                                is_rem_hint = True
                            sections = [ld.get("descriptionPlain") or ""]
                            for sec in ld.get("lists") or []:
                                if sec.get("text"):
                                    sections.append(f"\n{sec['text']}:")
                                if sec.get("content"):
                                    sections.append(strip_html(sec["content"], preserve_lines=True))
                            if ld.get("additionalPlain"):
                                sections.append(ld["additionalPlain"])
                            joined = "\n".join(s for s in sections if s).strip()
                            if len(joined) > len(full_desc):
                                full_desc = joined
                    elif "greenhouse.io" in host and "jobs" in parts:
                        j_idx = parts.index("jobs")
                        if j_idx + 1 < len(parts):
                            jid = re.sub(r"\D+", "", parts[j_idx + 1])
                            if jid:
                                gr = await client.get(
                                    f"https://boards-api.greenhouse.io/v1/boards/{comp_slug}/jobs/{jid}?content=true",
                                    timeout=3.5,
                                )
                                if gr.status_code == 200:
                                    gd = gr.json()
                                    if gd.get("title"):
                                        title_clean = gd["title"].strip()
                                    gloc = (gd.get("location") or {}).get("name")
                                    if gloc:
                                        loc_raw = gloc
                                        is_rem_hint = "remote" in gloc.lower()
                                    if gd.get("content"):
                                        gtxt = strip_html(gd["content"], preserve_lines=True)
                                        if len(gtxt) > len(full_desc):
                                            full_desc = gtxt
                except Exception:
                    pass

                loc_meta = parse_location(loc_raw, is_rem_hint)
                exp_meta = extract_experience(title_clean, full_desc)
                skills = extract_skills_list(title_clean, full_desc)
                sal_min, sal_max, sal_cur = extract_salary_numeric(full_desc)

                return {
                    "id": _stable_id("serp", link),
                    "title": title_clean,
                    "company_name": comp_name,
                    "company_logo": None,
                    "location": loc_meta["location"],
                    "city": loc_meta["city"],
                    "state": "",
                    "country": loc_meta["country"],
                    "remote": loc_meta["is_remote"],
                    "is_india": loc_meta["is_india"],
                    "is_hybrid": loc_meta["is_hybrid"],
                    "workplace_mode": loc_meta["workplace_mode"],
                    "workplace_type": loc_meta["workplace_type"],
                    "employment_type": normalize_employment_type("full-time", title_clean),
                    "experience_level": exp_meta["level"],
                    "experience_category": exp_meta["category"],
                    "experience_years": exp_meta["years"],
                    "salary_min": sal_min,
                    "salary_max": sal_max,
                    "salary_currency": sal_cur,
                    "salary_period": "year" if (sal_min or sal_max) else None,
                    "salary_display": format_salary_display(sal_min, sal_max, sal_cur, "year"),
                    "posted_hours_ago": 18,
                    "posted_at_label": item.get("date") or "Fresh ATS Link",
                    "url": link,
                    "apply_options": [{"publisher": ats_name, "apply_link": link, "is_direct": True}],
                    "is_direct_ats": True,
                    "publisher": ats_name,
                    "source": f"{comp_name} ({ats_name})",
                    "description": full_desc,
                    "description_snippet": re.sub(r"\s+", " ", full_desc)[:240] + ("..." if len(full_desc) > 240 else ""),
                    "highlights": {},
                    "tags": skills,
                }

            enriched = await asyncio.gather(*[_enrich_ats(item) for item in organic[:10]], return_exceptions=True)
            for row in enriched:
                if isinstance(row, dict):
                    results.append(row)
        except Exception:
            pass
        return results

    @classmethod
    async def _fetch_greenhouse_boards(cls, client: httpx.AsyncClient, query: str) -> List[Dict[str, Any]]:
        """Fetches Direct Greenhouse boards with ?content=true to get REAL full JDs and timestamps."""
        q_lower = (query or "").lower().strip()
        now_dt = datetime.datetime.now(datetime.timezone.utc)

        async def _one(company: dict) -> List[Dict[str, Any]]:
            comp_jobs = []
            try:
                url = f"https://boards-api.greenhouse.io/v1/boards/{company['slug']}/jobs?content=true"
                res = await client.get(url, timeout=5.5)
                if res.status_code != 200:
                    return []
                data = res.json().get("jobs", [])
                for item in data:
                    title = item.get("title", "")
                    if not is_software_role(title):
                        continue

                    raw_content = item.get("content", "")
                    clean_desc = strip_html(raw_content, preserve_lines=True) if raw_content else f"{title} at {company['name']}."
                    if q_lower and not matches_search_query(q_lower, title, company["name"], [company["slug"]], clean_desc):
                        continue

                    loc_info = item.get("location", {})
                    raw_loc = loc_info.get("name") if isinstance(loc_info, dict) else str(loc_info)
                    if not raw_loc or raw_loc.lower() == "none":
                        raw_loc = company.get("primary_loc", "Remote / Hybrid")
                    loc_meta = parse_location(raw_loc)
                    exp_meta = extract_experience(title, clean_desc)

                    hours_ago = 24
                    updated_str = item.get("updated_at") or item.get("first_published")
                    if updated_str:
                        try:
                            upd_dt = datetime.datetime.fromisoformat(updated_str.replace("Z", "+00:00"))
                            hours_ago = max(1, round((now_dt - upd_dt).total_seconds() / 3600))
                        except Exception:
                            pass

                    min_s, max_s, cur = extract_salary_numeric(clean_desc)
                    sal_disp = format_salary_display(min_s, max_s, cur, "year") if (min_s or max_s) else None
                    skills = extract_skills_list(title, clean_desc)
                    apply_url = item.get("absolute_url") or f"https://boards.greenhouse.io/{company['slug']}"

                    comp_jobs.append({
                        "id": f"gh_{company['slug']}_{item.get('id')}",
                        "title": title,
                        "company_name": company["name"],
                        "company_logo": None,
                        "location": loc_meta["location"],
                        "city": loc_meta["city"],
                        "state": "",
                        "country": loc_meta["country"],
                        "remote": loc_meta["is_remote"],
                        "is_india": loc_meta["is_india"],
                        "is_hybrid": loc_meta["is_hybrid"],
                        "workplace_mode": loc_meta["workplace_mode"],
                        "workplace_type": loc_meta["workplace_type"],
                        "employment_type": normalize_employment_type("full-time", title),
                        "experience_level": exp_meta["level"],
                        "experience_category": exp_meta["category"],
                        "experience_years": exp_meta["years"],
                        "salary_min": min_s,
                        "salary_max": max_s,
                        "salary_currency": cur,
                        "salary_period": "year" if (min_s or max_s) else None,
                        "salary_display": sal_disp,
                        "posted_hours_ago": hours_ago,
                        "posted_at_label": format_relative_time(hours_ago),
                        "url": apply_url,
                        "apply_options": [{"publisher": "Greenhouse Direct", "apply_link": apply_url, "is_direct": True}],
                        "is_direct_ats": True,
                        "publisher": "Greenhouse ATS",
                        "source": f"{company['name']} (Direct ATS)",
                        "description": clean_desc,
                        "description_snippet": re.sub(r"\s+", " ", clean_desc)[:240] + ("..." if len(clean_desc) > 240 else ""),
                        "highlights": {},
                        "tags": skills,
                    })
                    if len(comp_jobs) >= 8:
                        break
            except Exception:
                pass
            return comp_jobs

        tasks = [_one(c) for c in GREENHOUSE_COMPANIES]
        batches = await asyncio.gather(*tasks, return_exceptions=True)
        out: List[Dict[str, Any]] = []
        for b in batches:
            if isinstance(b, list):
                out.extend(b)
        return out

    @classmethod
    async def _fetch_himalayas_remotive_jobicy(cls, client: httpx.AsyncClient, query: str) -> List[Dict[str, Any]]:
        """Pulls zero-key global & remote developer jobs from Himalayas, Jobicy, and Remotive."""
        q_lower = (query or "").lower().strip()
        out: List[Dict[str, Any]] = []
        now_ts = datetime.datetime.now(datetime.timezone.utc).timestamp()

        async def _himalayas():
            res_list = []
            try:
                r = await client.get("https://himalayas.app/jobs/api?limit=35", timeout=6.0)
                if r.status_code == 200:
                    for item in r.json().get("jobs", []):
                        title = item.get("title", "")
                        if not is_software_role(title):
                            continue
                        comp = item.get("companyName") or "Remote Co"
                        desc = strip_html(item.get("description", ""), preserve_lines=True)
                        cats = item.get("categories", [])
                        if q_lower and not matches_search_query(q_lower, title, comp, cats, desc):
                            continue
                        locs = item.get("locationRestrictions") or ["Worldwide Remote"]
                        loc_str = ", ".join(str(x) for x in locs[:3]) if isinstance(locs, list) else str(locs)
                        loc_meta = parse_location(loc_str or "Remote", True)
                        exp_meta = extract_experience(title, desc)
                        pub_date = item.get("pubDate")
                        hours_ago = max(1, round((now_ts - float(pub_date)) / 3600)) if isinstance(pub_date, (int, float)) else 20
                        min_s = item.get("minSalary")
                        max_s = item.get("maxSalary")
                        cur = item.get("currency") or ("USD" if (min_s or max_s) else None)
                        sample_v = _to_float(max_s) or _to_float(min_s) or 0
                        per_h = "hour" if (sample_v > 0 and sample_v < 400 and (cur or "USD").upper() in {"USD", "EUR", "GBP", "CAD", "AUD"}) else "year"
                        sal_disp = format_salary_display(min_s, max_s, cur, per_h)
                        url = item.get("applicationLink") or item.get("guid") or "https://himalayas.app"
                        skills = extract_skills_list(title, desc, cats)
                        res_list.append({
                            "id": _stable_id("him", f"{url}|{title}"),
                            "title": title,
                            "company_name": comp,
                            "company_logo": item.get("companyLogo"),
                            "location": loc_meta["location"],
                            "city": loc_meta["city"],
                            "state": "",
                            "country": loc_meta["country"],
                            "remote": True,
                            "is_india": loc_meta["is_india"],
                            "is_hybrid": False,
                            "workplace_mode": "Remote",
                            "workplace_type": "100% Remote",
                            "employment_type": normalize_employment_type(item.get("employmentType"), title),
                            "experience_level": exp_meta["level"],
                            "experience_category": exp_meta["category"],
                            "experience_years": exp_meta["years"],
                            "salary_min": min_s,
                            "salary_max": max_s,
                            "salary_currency": cur,
                            "salary_period": per_h if (min_s or max_s) else None,
                            "salary_display": sal_disp,
                            "posted_hours_ago": hours_ago,
                            "posted_at_label": format_relative_time(hours_ago),
                            "url": url,
                            "apply_options": [{"publisher": "Himalayas", "apply_link": url, "is_direct": True}],
                            "is_direct_ats": False,
                            "publisher": "Himalayas",
                            "source": f"{comp} (Himalayas Feed)",
                            "description": desc,
                            "description_snippet": re.sub(r"\s+", " ", desc)[:240] + ("..." if len(desc) > 240 else ""),
                            "highlights": {},
                            "tags": skills,
                        })
            except Exception:
                pass
            return res_list

        async def _jobicy():
            res_list = []
            try:
                r = await client.get("https://jobicy.com/api/v2/remote-jobs?count=40&industry=engineering", timeout=6.0)
                if r.status_code == 200:
                    for item in r.json().get("jobs", []):
                        title = item.get("jobTitle", "")
                        if not is_software_role(title):
                            continue
                        comp = item.get("companyName") or "Remote Co"
                        desc = strip_html(item.get("jobDescription") or item.get("jobExcerpt") or "", preserve_lines=True)
                        geo = item.get("jobGeo") or "Worldwide"
                        if q_lower and not matches_search_query(q_lower, title, comp, [geo], desc):
                            continue
                        loc_meta = parse_location(geo, True)
                        exp_meta = extract_experience(title, desc)
                        url = item.get("url") or item.get("jobUrl") or "#"
                        skills = extract_skills_list(title, desc)
                        res_list.append({
                            "id": f"jobicy_{item.get('id')}" if item.get("id") else _stable_id("jobicy", f"{title}|{comp}"),
                            "title": title,
                            "company_name": comp,
                            "company_logo": item.get("companyLogo"),
                            "location": loc_meta["location"],
                            "city": loc_meta["city"],
                            "state": "",
                            "country": loc_meta["country"],
                            "remote": True,
                            "is_india": loc_meta["is_india"],
                            "is_hybrid": False,
                            "workplace_mode": "Remote",
                            "workplace_type": "100% Remote",
                            "employment_type": normalize_employment_type(item.get("jobType"), title),
                            "experience_level": exp_meta["level"],
                            "experience_category": exp_meta["category"],
                            "experience_years": exp_meta["years"],
                            "salary_min": item.get("annualSalaryMin"),
                            "salary_max": item.get("annualSalaryMax"),
                            "salary_currency": item.get("salaryCurrency"),
                            "salary_period": "year" if item.get("annualSalaryMin") else None,
                            "salary_display": format_salary_display(item.get("annualSalaryMin"), item.get("annualSalaryMax"), item.get("salaryCurrency"), "year"),
                            "posted_hours_ago": 14,
                            "posted_at_label": "14h ago",
                            "url": url,
                            "apply_options": [{"publisher": "Jobicy", "apply_link": url, "is_direct": False}],
                            "is_direct_ats": False,
                            "publisher": "Jobicy",
                            "source": f"{comp} (Jobicy Tech)",
                            "description": desc,
                            "description_snippet": re.sub(r"\s+", " ", desc)[:240] + ("..." if len(desc) > 240 else ""),
                            "highlights": {},
                            "tags": skills,
                        })
            except Exception:
                pass
            return res_list

        async def _remotive():
            res_list = []
            try:
                r = await client.get("https://remotive.com/api/remote-jobs?category=software-dev&limit=35", timeout=6.0)
                if r.status_code == 200:
                    for item in r.json().get("jobs", []):
                        title = item.get("title", "")
                        if not is_software_role(title):
                            continue
                        comp = item.get("company_name") or "Remote Co"
                        desc = strip_html(item.get("description", ""), preserve_lines=True)
                        raw_tags = item.get("tags", [])
                        if q_lower and not matches_search_query(q_lower, title, comp, raw_tags, desc):
                            continue
                        loc_meta = parse_location(item.get("candidate_required_location", "Remote Worldwide"), True)
                        exp_meta = extract_experience(title, desc)
                        url = item.get("url") or "#"
                        skills = extract_skills_list(title, desc, raw_tags)
                        res_list.append({
                            "id": f"rem_{item.get('id')}" if item.get("id") else _stable_id("rem", f"{title}|{comp}"),
                            "title": title,
                            "company_name": comp,
                            "company_logo": item.get("company_logo"),
                            "location": loc_meta["location"],
                            "city": loc_meta["city"],
                            "state": "",
                            "country": loc_meta["country"],
                            "remote": True,
                            "is_india": loc_meta["is_india"],
                            "is_hybrid": False,
                            "workplace_mode": "Remote",
                            "workplace_type": "100% Remote",
                            "employment_type": normalize_employment_type(item.get("job_type"), title),
                            "experience_level": exp_meta["level"],
                            "experience_category": exp_meta["category"],
                            "experience_years": exp_meta["years"],
                            "salary_min": None,
                            "salary_max": None,
                            "salary_currency": None,
                            "salary_period": None,
                            "salary_display": item.get("salary") or None,
                            "posted_hours_ago": 18,
                            "posted_at_label": "18h ago",
                            "url": url,
                            "apply_options": [{"publisher": "Remotive", "apply_link": url, "is_direct": False}],
                            "is_direct_ats": False,
                            "publisher": "Remotive",
                            "source": f"{comp} (Remotive Tech)",
                            "description": desc,
                            "description_snippet": re.sub(r"\s+", " ", desc)[:240] + ("..." if len(desc) > 240 else ""),
                            "highlights": {},
                            "tags": skills,
                        })
            except Exception:
                pass
            return res_list

        batches = await asyncio.gather(_himalayas(), _jobicy(), _remotive(), return_exceptions=True)
        for b in batches:
            if isinstance(b, list):
                out.extend(b)
        return out

    @classmethod
    def extract_resume_search_profile(
        cls,
        resume_text: str,
        resume_skills: Optional[Dict[str, List[str]]] = None,
    ) -> Dict[str, Any]:
        """Extracts candidate's core skills, experience tier, and suggested search query from resume."""
        all_skills: List[str] = []
        seen = set()
        for cat in (resume_skills or {}).values():
            for s in cat:
                sl = s.strip().lower()
                if sl and sl not in seen:
                    seen.add(sl)
                    all_skills.append(sl)
        resume_lower = (resume_text or "").lower()
        for canonical, aliases in TECH_SKILLS_DICTIONARY.items():
            if canonical not in seen and any(re.search(rf"\b{re.escape(a)}\b", resume_lower) for a in aliases):
                seen.add(canonical)
                all_skills.append(canonical)

        # Rank distinctive technical frameworks/languages higher than generic tools like git/html/css
        generic = {"git", "html5", "css3", "linux", "rest api", "sql"}
        distinctive = [s for s in all_skills if s not in generic] + [s for s in all_skills if s in generic]
        top_skills = distinctive[:6]

        cand_is_senior = any(k in resume_lower for k in ["senior engineer", "lead engineer", "staff engineer", "architect", "tech lead", "10+ years", "8+ years", "7+ years"])
        cand_is_entry = any(k in resume_lower for k in ["fresher", "intern", "student", "graduate", "0-1 year", "0-2 years"]) or ("2024" in resume_lower and "2022" in resume_lower)
        exp_tier = "senior" if cand_is_senior else ("entry" if cand_is_entry else "mid")

        inferred_role = "Software Engineer"
        if any(s in seen for s in ["next.js", "react"]) and any(s in seen for s in ["fastapi", "node.js", "django", "python"]):
            inferred_role = "Full Stack Software Engineer"
        elif any(s in seen for s in ["llm", "rag", "machine learning", "pytorch"]):
            inferred_role = "AI / Backend Software Engineer"
        elif any(s in seen for s in ["fastapi", "django", "postgresql", "golang"]):
            inferred_role = "Backend Software Engineer"

        return {
            "has_resume": bool((resume_text or "").strip()),
            "top_skills": top_skills,
            "skill_count": len(all_skills),
            "exp_tier": exp_tier,
            "inferred_role": inferred_role,
        }

    @classmethod
    def match_jobs_with_resume(
        cls,
        jobs: List[Dict[str, Any]],
        resume_text: str,
        resume_skills: Dict[str, List[str]],
        query: str = "",
        target_role: str = "",
    ) -> List[Dict[str, Any]]:
        """Computes multi-dimensional ATS & role match score (title + skills + seniority + domain fit + freshness)."""
        all_skills = set()
        for cat in (resume_skills or {}).values():
            for s in cat:
                all_skills.add(s.lower())

        resume_lower = (resume_text or "").lower()
        for canonical, aliases in TECH_SKILLS_DICTIONARY.items():
            if any(re.search(rf"\b{re.escape(a)}\b", resume_lower) for a in aliases):
                all_skills.add(canonical)

        query_terms = [t for t in re.findall(r"\w+", (query or "").lower()) if len(t) > 2]

        cand_is_senior = any(k in resume_lower for k in ["senior engineer", "lead engineer", "staff engineer", "architect", "tech lead", "10+ years", "8+ years", "7+ years"])
        cand_is_entry = any(k in resume_lower for k in ["fresher", "intern", "student", "graduate", "0-1 year", "0-2 years"]) or ("2024" in resume_lower and "2022" in resume_lower)
        cand_exp_tier = "senior" if cand_is_senior else ("entry" if cand_is_entry else "mid")

        # Detect specialized role tracks so unrelated tracks (e.g. Data Engineer, Salesforce, WordPress) don't over-score
        cand_tracks = {
            "data_eng": any(k in resume_lower for k in ["data engineer", "spark", "airflow", "snowflake", "dbt", "kafka", "databricks", "etl pipeline"]),
            "salesforce": any(k in resume_lower for k in ["salesforce", "apex", "visualforce"]),
            "wordpress": "wordpress" in resume_lower,
            "mobile": any(k in resume_lower for k in ["swift", "kotlin", "flutter", "react native", "android studio", "ios developer"]),
        }

        scored = []
        for job in jobs:
            title_lower = job["title"].lower()
            desc_lower = (job.get("description") or "").lower()
            tags = job.get("tags") or []
            flat_tags = [str(t) for t in tags if t]
            text_corpus = f"{title_lower} {' '.join(flat_tags)} {desc_lower}"

            matched: List[str] = []
            missing: List[str] = []

            for skill, aliases in TECH_SKILLS_DICTIONARY.items():
                if skill in flat_tags or any(re.search(rf"\b{re.escape(a)}\b", text_corpus) for a in aliases):
                    if skill in all_skills:
                        matched.append(skill)
                    else:
                        missing.append(skill)

            # 1. Title & Query Fit (up to 35)
            title_score = 15
            if query_terms:
                hits = [t for t in query_terms if t in title_lower]
                if hits:
                    title_score += round(16 * (len(hits) / len(query_terms)))
                elif any(t in text_corpus for t in query_terms):
                    title_score += 8
                elif is_software_role(job["title"]):
                    title_score += 10
            elif is_software_role(job["title"]):
                title_score += 14
            if any(nw in title_lower for nw in NON_TECH_ROLE_KEYWORDS):
                title_score -= 25
            if "data engineer" in title_lower and not cand_tracks["data_eng"]:
                title_score -= 10
            if "salesforce" in title_lower and not cand_tracks["salesforce"]:
                title_score -= 14
            if "wordpress" in title_lower and not cand_tracks["wordpress"]:
                title_score -= 12
            if any(m in title_lower for m in ["ios ", "android ", "flutter"]) and not cand_tracks["mobile"]:
                title_score -= 10
            title_score = max(5, min(35, title_score))

            # 2. Skill Overlap (up to 40)
            m_cnt = len(set(matched))
            miss_cnt = len(set(missing))
            total_det = m_cnt + miss_cnt
            cov = (m_cnt / total_det) if total_det > 0 else 0.45
            if m_cnt >= 6:
                s_base = 31
            elif m_cnt >= 4:
                s_base = 26
            elif m_cnt == 3:
                s_base = 21
            elif m_cnt == 2:
                s_base = 16
            elif m_cnt == 1:
                s_base = 10
            else:
                s_base = 6
            skill_pts = min(40, round(s_base + cov * 9))

            # 3. Seniority Alignment (up to 15)
            exp_cat = job.get("experience_category", "mid")
            if exp_cat == cand_exp_tier:
                exp_pts = 15
            elif cand_exp_tier in ["entry", "mid"] and exp_cat in ["entry", "mid", "internship"]:
                exp_pts = 12
            elif cand_exp_tier in ["entry", "mid"] and exp_cat == "senior":
                exp_pts = 2
            elif cand_exp_tier in ["entry", "mid"] and exp_cat == "lead":
                exp_pts = -12
            else:
                exp_pts = 8

            # 4. Freshness (up to 10)
            hours = job.get("posted_hours_ago", 24)
            fresh_pts = 10 if hours <= 12 else (8 if hours <= 24 else (5 if hours <= 72 else 2))

            final_score = min(98, max(32, title_score + skill_pts + exp_pts + fresh_pts))
            freshness_badge = "Past 24h" if hours <= 24 else ("Past 3d" if hours <= 72 else format_relative_time(hours))

            reasons = []
            if m_cnt > 0:
                reasons.append(f"Matched {m_cnt} of {max(m_cnt, total_det)} detected tech skills")
            if exp_pts >= 12:
                reasons.append(f"Strong experience tier fit ({job.get('experience_level', 'Mid-Level')})")
            elif exp_pts < 5:
                reasons.append(f"Seniority stretch ({job.get('experience_level', 'Senior+')})")
            if hours <= 24:
                reasons.append("Early applicant window (posted within 24h)")

            scored.append({
                **job,
                "match_score": final_score,
                "matched_skills": sorted(set(matched))[:8],
                "missing_skills": sorted(set(missing))[:6],
                "freshness_badge": freshness_badge,
                "is_early_apply_window": hours <= 24,
                "match_reasons": reasons,
            })

        return scored

    @staticmethod
    def compute_facets(jobs: List[Dict[str, Any]]) -> Dict[str, Any]:
        """Builds dynamic LinkedIn/Indeed-style filter facets and live counts from the active result pool."""
        companies = Counter(j.get("company_name") for j in jobs if j.get("company_name"))
        workplace = Counter(j.get("workplace_mode") or "On-site" for j in jobs)
        exp = Counter(j.get("experience_category") or "mid" for j in jobs)
        emp = Counter(j.get("employment_type") or "Full-time" for j in jobs)
        publishers = Counter(j.get("publisher") or "Other" for j in jobs)
        locations = Counter(j.get("city") for j in jobs if j.get("city") and j.get("city") != "Remote")

        skill_counter: Counter = Counter()
        for j in jobs:
            for s in set(j.get("tags") or []):
                skill_counter[s] += 1

        exp_labels = {
            "internship": "Internship",
            "entry": "Entry Level (0-2 yrs)",
            "mid": "Mid-Level (2-5 yrs)",
            "senior": "Senior (5+ yrs)",
            "lead": "Lead / Staff (7+ yrs)",
            "unspecified": "Exp. Not Stated",
        }

        return {
            "companies": [{"id": k, "label": k, "count": v} for k, v in companies.most_common(25)],
            "workplace_types": [{"id": k, "label": k, "count": workplace.get(k, 0)} for k in ["Remote", "Hybrid", "On-site"] if workplace.get(k, 0) > 0],
            "experience_levels": [{"id": k, "label": exp_labels.get(k, k.title()), "count": exp.get(k, 0)} for k in ["internship", "entry", "mid", "senior", "lead", "unspecified"] if exp.get(k, 0) > 0],
            "employment_types": [{"id": k, "label": k, "count": v} for k, v in emp.most_common(6)],
            "publishers": [{"id": k, "label": k, "count": v} for k, v in publishers.most_common(12)],
            "skills": [{"id": k, "label": k, "count": v} for k, v in skill_counter.most_common(18)],
            "locations": [{"id": k, "label": k, "count": v} for k, v in locations.most_common(15)],
            "salary_disclosed_count": sum(
                1 for j in jobs
                if (j.get("salary_annual_usd") or 0) > 0
                or _to_float(j.get("salary_min"))
                or _to_float(j.get("salary_max"))
                or (j.get("salary_display") and any(ch.isdigit() for ch in str(j.get("salary_display"))))
            ),
            "direct_ats_count": sum(1 for j in jobs if j.get("is_direct_ats")),
        }

    @classmethod
    async def search_jobs(
        cls,
        query: str = "software developer",
        location: str = "India",
        country: str = "in",
        date_posted: str = "week",
        custom_date_from: Optional[str] = None,
        workplace_types: Optional[List[str]] = None,
        experience_levels: Optional[List[str]] = None,
        min_exp_years: Optional[float] = None,
        max_exp_years: Optional[float] = None,
        employment_types: Optional[List[str]] = None,
        companies: Optional[List[str]] = None,
        skills: Optional[List[str]] = None,
        publishers: Optional[List[str]] = None,
        min_salary: Optional[float] = None,
        has_salary_only: bool = False,
        direct_ats_only: bool = False,
        include_deep_web: bool = False,
        hidden_ids: Optional[List[str]] = None,
        sort_by: str = "relevance",
        page: int = 1,
        page_size: int = 12,
        resume_text: str = "",
        detected_skills: Optional[Dict[str, List[str]]] = None,
        use_resume_boost: bool = True,
        force_refresh: bool = False,
    ) -> Dict[str, Any]:
        resume_profile = cls.extract_resume_search_profile(resume_text, detected_skills)
        boost_skills = resume_profile["top_skills"][:3] if (use_resume_boost and resume_profile["has_resume"]) else []

        q_raw = (query or "").strip()
        q_norm = q_raw or (resume_profile["inferred_role"] if (use_resume_boost and resume_profile["has_resume"]) else "software developer")
        loc_norm = (location or "").strip()
        c_code = cls._country_code_from_filters(country, loc_norm)
        date_norm = (date_posted or "all").lower().strip()
        cache_q = f"{q_norm}::{'+'.join(boost_skills)}" if boost_skills else q_norm

        cached_hit = None if force_refresh else job_cache.get(cache_q, loc_norm, c_code, date_norm, include_deep_web)
        if cached_hit:
            raw_jobs = cached_hit["jobs"]
            providers_used = cached_hit["providers_used"]
            is_cached = True
        else:
            providers_used: List[str] = []
            async with httpx.AsyncClient(timeout=12.0) as client:
                tasks = [
                    cls._fetch_jsearch(client, q_norm, loc_norm, c_code, date_norm),
                    cls._fetch_serper_ats(client, q_norm, loc_norm, c_code, date_norm, boost_skills=boost_skills),
                    cls._fetch_greenhouse_boards(client, q_norm),
                    cls._fetch_himalayas_remotive_jobicy(client, q_norm),
                ]
                if include_deep_web:
                    tasks.append(cls._fetch_searchapi(client, q_norm, loc_norm, c_code))

                results = await asyncio.gather(*tasks, return_exceptions=True)

                jsearch_jobs = results[0] if isinstance(results[0], list) else []
                serper_jobs = results[1] if isinstance(results[1], list) else []
                gh_jobs = results[2] if isinstance(results[2], list) else []
                zero_key_jobs = results[3] if isinstance(results[3], list) else []
                sa_jobs = results[4] if (include_deep_web and len(results) > 4 and isinstance(results[4], list)) else []

                if jsearch_jobs:
                    providers_used.append("JSearch (LinkedIn/Indeed/Google Jobs)")
                if serper_jobs:
                    providers_used.append("Serper.dev (Direct ATS Discovery)")
                if gh_jobs:
                    providers_used.append("Greenhouse Direct ATS")
                if zero_key_jobs:
                    providers_used.append("Himalayas / Jobicy / Remotive")
                if sa_jobs:
                    providers_used.append("SearchApi (Google Jobs)")

                combined = jsearch_jobs + sa_jobs + serper_jobs + gh_jobs + zero_key_jobs

                # Only fall back to SearchApi automatically if primary sources found fewer than 8 roles
                if len(combined) < 8 and not include_deep_web and settings.SEARCHAPI_API_KEY:
                    auto_sa = await cls._fetch_searchapi(client, q_norm, loc_norm, c_code)
                    if auto_sa:
                        combined.extend(auto_sa)
                        providers_used.append("SearchApi (Auto Fallback)")

            # Emergency offline seed only if zero network results came back
            if not combined:
                combined = cls._get_seed_fresh_jobs(720)
                providers_used.append("Offline Fallback Pool")

            # Deduplicate cleanly by (company, title)
            raw_jobs = []
            seen = set()
            for j in combined:
                key = (re.sub(r"\W+", "", (j.get("company_name") or "").lower()), re.sub(r"\W+", "", (j.get("title") or "").lower()))
                if key not in seen:
                    seen.add(key)
                    raw_jobs.append(j)

            job_cache.set(cache_q, loc_norm, c_code, date_norm, include_deep_web, providers_used, raw_jobs)
            is_cached = False

        # Score every job against the active resume
        scored_jobs = cls.match_jobs_with_resume(
            jobs=raw_jobs,
            resume_text=resume_text,
            resume_skills=detected_skills or {},
            query=q_norm,
        )

        # Exclude dismissed / hidden jobs first (match both ID and stable company::title signature)
        hidden_set = {str(h).lower() for h in (hidden_ids or []) if h}
        def _is_hidden(j: Dict[str, Any]) -> bool:
            jid = str(j.get("id") or "").lower()
            jsig = f"sig::{(j.get('company_name') or '').strip().lower()}::{(j.get('title') or '').strip().lower()}"
            return jid in hidden_set or jsig in hidden_set
        base_pool = [j for j in scored_jobs if not _is_hidden(j)]

        # Normalize salary fields & exact numeric experience bounds across ALL pool items before facets or filtering
        for j in base_pool:
            if "experience_min_years" not in j:
                exp_meta = extract_experience(j.get("title", ""), j.get("description", ""))
                j["experience_level"] = exp_meta["level"]
                j["experience_category"] = exp_meta["category"]
                j["experience_years"] = exp_meta["years"]
                j["experience_min_years"] = exp_meta["min_years"]
                j["experience_max_years"] = exp_meta["max_years"]
            s_min = _to_float(j.get("salary_min"))
            s_max = _to_float(j.get("salary_max"))
            s_cur = j.get("salary_currency")
            s_per = j.get("salary_period")
            # Re-parse if missing OR corrupted cached pair (e.g. 170000 and 200)
            if (not (s_min or s_max)) or (s_min and s_max and s_min >= 1000 and s_max < 500):
                p_min, p_max, ext_cur = extract_salary_numeric(j.get("description", ""), j.get("salary_display"))
                if p_min or p_max:
                    s_min, s_max = p_min, p_max
                    s_cur = s_cur or ext_cur
            # Fix legacy cached "USD60 - USD90/year" display strings -> "$60 - $90/hr"
            hi_chk = s_max or s_min or 0
            if hi_chk and hi_chk < 400 and (s_cur or "USD").upper() in {"USD", "$", "EUR", "€", "GBP", "£", "CAD", "AUD"}:
                s_per = "hour"
                if j.get("salary_display") and "/year" in str(j.get("salary_display")):
                    j["salary_display"] = format_salary_display(s_min, s_max, s_cur, "hour")
            j["salary_min"] = s_min
            j["salary_max"] = s_max
            j["salary_currency"] = s_cur
            j["salary_period"] = s_per
            j["salary_annual_usd"] = compute_salary_usd(s_min, s_max, s_cur, s_per)
            j["salary_equivalent"] = format_salary_equivalent(j["salary_annual_usd"], s_cur)
            if not j.get("salary_display") and (s_min or s_max):
                j["salary_display"] = format_salary_display(s_min, s_max, s_cur, s_per)

        # Apply primary Location & Date Window scope BEFORE computing facets
        # so facet counts (especially Has Salary, Companies, Skills, Direct ATS) accurately match this region & date!
        filtered = base_pool

        if loc_norm and loc_norm.lower() not in {"all", "all locations", "worldwide", "anywhere"}:
            loc_low = loc_norm.lower()
            loc_tokens = [t.strip() for t in re.split(r"[,\s]+", loc_low) if len(t.strip()) > 1]
            # 1. Try matching primary city/location token across all jobs first
            strict_loc = []
            for j in filtered:
                j_loc_str = f"{j.get('location', '')} {j.get('city', '')} {j.get('state', '')} {j.get('country', '')}".lower()
                if loc_low in j_loc_str or (loc_tokens and loc_tokens[0] in j_loc_str):
                    strict_loc.append(j)
                elif loc_low == "india" and j.get("is_india"):
                    strict_loc.append(j)
            # 2. If exact small town (1 token OR multi-token "City, State, Country") has 0 hits,
            #    fall back cleanly to that country/region so global US/Brazil listings aren't dumped unexpectedly!
            if not strict_loc:
                tail_tok = loc_tokens[-1] if len(loc_tokens) > 1 else ""
                for j in filtered:
                    j_loc_str = f"{j.get('location', '')} {j.get('city', '')} {j.get('state', '')} {j.get('country', '')}".lower()
                    if ("india" in loc_low or c_code == "in") and j.get("is_india"):
                        strict_loc.append(j)
                    elif tail_tok and tail_tok in j_loc_str:
                        strict_loc.append(j)
                    elif c_code == "us" and ("united states" in j_loc_str or "usa" in j_loc_str):
                        strict_loc.append(j)
                    elif c_code == "gb" and ("united kingdom" in j_loc_str or "london" in j_loc_str):
                        strict_loc.append(j)
                    elif c_code == "ca" and "canada" in j_loc_str:
                        strict_loc.append(j)
                    elif c_code == "de" and ("germany" in j_loc_str or "europe" in j_loc_str):
                        strict_loc.append(j)
            if strict_loc:
                filtered = strict_loc

        # Date window filter
        max_hours_map = {"24h": 24, "today": 24, "3d": 72, "48h": 48, "7d": 168, "week": 168, "14d": 336, "30d": 720, "month": 720}
        if custom_date_from:
            try:
                from_dt = datetime.datetime.fromisoformat(custom_date_from.replace("Z", ""))
                max_h = max(24, int((datetime.datetime.now() - from_dt).total_seconds() / 3600))
                filtered = [j for j in filtered if j.get("posted_hours_ago", 24) <= max_h]
            except Exception:
                pass
        elif date_norm in max_hours_map:
            max_h = max_hours_map[date_norm]
            # Keep within horizon unless doing so wipes out non-dated feeds unreasonably
            within_h = [j for j in filtered if j.get("posted_hours_ago", 24) <= max_h]
            if within_h or date_norm in {"24h", "today"}:
                filtered = within_h

        # Compute live facets from active location+date pool BEFORE narrow multi-select filters
        facets = cls.compute_facets(filtered)

        if workplace_types:
            wp_set = {w.lower() for w in workplace_types}
            filtered = [j for j in filtered if (j.get("workplace_mode") or "").lower() in wp_set]

        if experience_levels:
            exp_set = {e.lower() for e in experience_levels}
            filtered = [j for j in filtered if (j.get("experience_category") or "").lower() in exp_set]

        if min_exp_years is not None or max_exp_years is not None:
            u_min = float(min_exp_years) if min_exp_years is not None else 0.0
            u_max = float(max_exp_years) if max_exp_years is not None else 30.0
            exact_exp = []
            for j in filtered:
                j_min = j.get("experience_min_years")
                j_max = j.get("experience_max_years")
                if j_min is None:
                    continue
                if j_max is not None:
                    # Closed range (e.g. 1-2, 2-4): must overlap [u_min, u_max] and stay within u_max
                    if j_max >= u_min and j_min <= u_max and j_max <= u_max:
                        exact_exp.append(j)
                else:
                    # Open-ended "N+ yrs" (e.g. 4+): exclude 4+ when user caps strictly at u_max=4 unless u_min >= j_min or max_exp_years omitted
                    if max_exp_years is None:
                        if j_min >= u_min:
                            exact_exp.append(j)
                    elif j_min >= u_min and (j_min < u_max or (u_min >= j_min and u_max >= j_min)):
                        exact_exp.append(j)
            filtered = exact_exp

        if employment_types:
            emp_set = {e.lower() for e in employment_types}
            filtered = [j for j in filtered if (j.get("employment_type") or "").lower() in emp_set]

        if companies:
            comp_set = {c.lower() for c in companies}
            filtered = [j for j in filtered if (j.get("company_name") or "").lower() in comp_set]

        if publishers:
            pub_set = {p.lower() for p in publishers}
            filtered = [j for j in filtered if (j.get("publisher") or "").lower() in pub_set]

        if skills:
            req_skills = {s.lower() for s in skills}
            filtered = [
                j for j in filtered
                if req_skills.issubset({t.lower() for t in (j.get("tags") or [])})
            ]

        if direct_ats_only:
            filtered = [j for j in filtered if j.get("is_direct_ats")]

        if has_salary_only:
            filtered = [
                j for j in filtered
                if (j.get("salary_annual_usd") or 0) > 0
                or (j.get("salary_display") and any(ch.isdigit() for ch in str(j.get("salary_display"))))
            ]

        if min_salary and min_salary > 0:
            filtered = [
                j for j in filtered
                if (j.get("salary_annual_usd") or 0) >= float(min_salary)
            ]

        # Sorting (Type-safe numeric keys)
        if sort_by == "date":
            filtered.sort(key=lambda x: (int(x.get("posted_hours_ago") or 999), -int(x.get("match_score") or 0)))
        elif sort_by == "salary":
            filtered.sort(key=lambda x: (-float(x.get("salary_annual_usd") or 0.0), -int(x.get("match_score") or 0)))
        else:
            filtered.sort(key=lambda x: (-int(x.get("match_score") or 0), int(x.get("posted_hours_ago") or 999)))

        total_filtered = len(filtered)
        page_safe = max(1, page)
        size_safe = max(1, min(50, page_size))
        total_pages = max(1, (total_filtered + size_safe - 1) // size_safe)
        start = (page_safe - 1) * size_safe
        paged_jobs = filtered[start : start + size_safe]

        return {
            "total_pool": len(base_pool),
            "filtered_count": total_filtered,
            "page": page_safe,
            "page_size": size_safe,
            "total_pages": total_pages,
            "cached": is_cached,
            "providers_used": providers_used,
            "high_match_count": sum(1 for j in filtered if j.get("match_score", 0) >= 75),
            "early_apply_count": sum(1 for j in filtered if j.get("is_early_apply_window")),
            "facets": facets,
            "resume_profile": resume_profile,
            "jobs": paged_jobs,
        }

    # Backwards-compatible wrapper
    @classmethod
    async def fetch_fresh_jobs(
        cls,
        query: Optional[str] = "python",
        max_hours: int = 48,
        location_filter: Optional[str] = "all",
        role_filter: Optional[str] = "all",
        experience_filter: Optional[str] = "all",
        country_filter: Optional[str] = "all",
        city_filter: Optional[str] = "all",
    ) -> List[Dict[str, Any]]:
        date_p = "24h" if max_hours <= 24 else ("3d" if max_hours <= 72 else ("7d" if max_hours <= 168 else "month"))
        loc = city_filter if (city_filter and city_filter != "all") else ("India" if country_filter == "india" or location_filter == "india" else "")
        res = await cls.search_jobs(
            query=query or "python",
            location=loc,
            country=country_filter or "in",
            date_posted=date_p,
            workplace_types=["Remote"] if location_filter == "remote" else (["Hybrid"] if location_filter == "hybrid" else None),
            experience_levels=[experience_filter] if (experience_filter and experience_filter != "all") else None,
            page_size=50,
        )
        return res["jobs"]

    @staticmethod
    def _get_seed_fresh_jobs(max_hours: int = 48) -> List[Dict[str, Any]]:
        return [
            {
                "id": "seed_razorpay_1",
                "title": "Junior Backend Engineer (Python / FastAPI)",
                "company_name": "Razorpay",
                "company_logo": None,
                "location": "Bengaluru, India (Hybrid)",
                "city": "Bengaluru",
                "state": "Karnataka",
                "country": "India",
                "remote": False,
                "is_india": True,
                "is_hybrid": True,
                "workplace_mode": "Hybrid",
                "workplace_type": "Hybrid (Bengaluru)",
                "employment_type": "Full-time",
                "experience_level": "0-2 Yrs (Entry / Junior)",
                "experience_category": "entry",
                "experience_years": "0-2 yrs",
                "salary_min": 1400000,
                "salary_max": 2200000,
                "salary_currency": "INR",
                "salary_period": "year",
                "salary_display": "14 - 22 LPA",
                "posted_hours_ago": 6,
                "posted_at_label": "6h ago",
                "url": "https://razorpay.com/jobs",
                "apply_options": [{"publisher": "Razorpay Careers", "apply_link": "https://razorpay.com/jobs", "is_direct": True}],
                "is_direct_ats": True,
                "publisher": "Razorpay Careers",
                "source": "Fallback Pool",
                "description": "Build high-throughput payment processing APIs, webhook ingestion pipelines, and asynchronous database services with Python, FastAPI, PostgreSQL, Redis, and Docker.",
                "description_snippet": "Build high-throughput payment processing APIs and async services with Python, FastAPI, PostgreSQL, Redis, and Docker.",
                "highlights": {},
                "tags": ["python", "fastapi", "postgresql", "redis", "docker"],
            }
        ]
