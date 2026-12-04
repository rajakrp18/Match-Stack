import re
from typing import Dict, Any, List, Set, Tuple
from app.core.constants import (
    STANDARD_SECTIONS,
    UNRECOMMENDED_HEADERS,
    STRONG_ACTION_VERBS,
    WEAK_PHRASES,
    TECH_SKILLS_DICTIONARY,
    METRIC_PATTERNS,
    EMAIL_REGEX,
    PHONE_REGEX,
    LINKEDIN_REGEX,
    GITHUB_REGEX,
    PORTFOLIO_REGEX
)

class BulletAnalysis:
    def __init__(self, text: str):
        self.text = text.strip()
        self.word_count = len(re.findall(r"\b\w+\b", self.text))
        self.has_metric = self._check_metric()
        self.lead_verb, self.is_strong_verb = self._check_lead_verb()
        self.weak_phrase_found = self._check_weak_phrase()
        self.is_optimal_length = 12 <= self.word_count <= 45

    def _check_metric(self) -> bool:
        for pat in METRIC_PATTERNS:
            if re.search(pat, self.text, re.IGNORECASE):
                return True
        return False

    def _check_lead_verb(self) -> Tuple[str, bool]:
        words = re.findall(r"\b[a-zA-Z]+(?:-[a-zA-Z]+)?\b", self.text)
        if not words:
            return "", False
        first_word = words[0].lower()
        return first_word, first_word in STRONG_ACTION_VERBS

    def _check_weak_phrase(self) -> str | None:
        text_lower = self.text.lower()
        for phrase in WEAK_PHRASES:
            if phrase in text_lower:
                return phrase
        return None

    def to_dict(self) -> Dict[str, Any]:
        return {
            "text": self.text,
            "original_text": self.text,
            "word_count": self.word_count,
            "has_metric": self.has_metric,
            "lead_verb": self.lead_verb,
            "is_strong_verb": self.is_strong_verb,
            "weak_phrase_found": self.weak_phrase_found,
            "is_optimal_length": self.is_optimal_length
        }

class ATSLinter:
    def __init__(self, raw_text: str, lines: List[str], layout_warnings: List[Dict[str, Any]] = None):
        self.raw_text = raw_text
        self.lines = lines
        self.layout_warnings = layout_warnings or []
        self.findings: List[Dict[str, Any]] = []

    def lint(self) -> Dict[str, Any]:
        contact_info, contact_score = self._audit_contacts()
        detected_sections, non_standard_headers, section_score = self._audit_sections()
        bullet_stats, bullet_score = self._audit_bullets()
        detected_skills = self._extract_skills()
        layout_score = self._audit_layout()
        depth_score = self._audit_depth()

        # Total ATS Score (0 - 100)
        total_score = round(contact_score + section_score + layout_score + bullet_score + depth_score)
        total_score = max(5, min(100, total_score))

        # Categorize findings into Critical, Warnings, Passed
        summary_verdict = self._get_verdict(total_score)

        return {
            "ats_score": total_score,
            "score_breakdown": {
                "contact_info": {"score": round(contact_score), "max": 20},
                "section_hierarchy": {"score": round(section_score), "max": 20},
                "layout_parseability": {"score": round(layout_score), "max": 25},
                "bullet_impact_metrics": {"score": round(bullet_score), "max": 20},
                "content_depth_length": {"score": round(depth_score), "max": 15}
            },
            "summary_verdict": summary_verdict,
            "contact_info": contact_info,
            "sections": {
                "detected": detected_sections,
                "missing": [sec for sec in ["experience", "skills", "education"] if sec not in detected_sections],
                "non_standard_headers": non_standard_headers
            },
            "detected_skills": detected_skills,
            "bullet_analysis": bullet_stats,
            "findings": self.findings
        }

    def _audit_contacts(self) -> Tuple[Dict[str, Any], float]:
        score = 0.0
        email_match = re.search(EMAIL_REGEX, self.raw_text)
        phone_match = re.search(PHONE_REGEX, self.raw_text)
        linkedin_match = re.search(LINKEDIN_REGEX, self.raw_text, re.IGNORECASE)
        github_match = re.search(GITHUB_REGEX, self.raw_text, re.IGNORECASE)
        portfolio_match = re.search(PORTFOLIO_REGEX, self.raw_text, re.IGNORECASE)

        contact = {
            "email": email_match.group(0) if email_match else None,
            "phone": phone_match.group(0) if phone_match else None,
            "linkedin": linkedin_match.group(0) if linkedin_match else None,
            "github": github_match.group(0) if github_match else None,
            "portfolio": portfolio_match.group(0) if portfolio_match else None
        }

        # Email check
        if contact["email"]:
            score += 8.0
            self.findings.append({
                "category": "contact",
                "severity": "pass",
                "title": "Email Address Detected",
                "message": f"Valid email found ({contact['email']}). ATS contact parsing will succeed."
            })
        else:
            self.findings.append({
                "category": "contact",
                "severity": "critical",
                "title": "Missing Email Address",
                "message": "No valid email address detected. Automated ATS candidate ingestion will immediately reject or mark the profile uncontactable."
            })

        # Phone check
        if contact["phone"]:
            score += 5.0
            self.findings.append({
                "category": "contact",
                "severity": "pass",
                "title": "Phone Number Detected",
                "message": f"Valid contact phone number found ({contact['phone']})."
            })
        else:
            self.findings.append({
                "category": "contact",
                "severity": "warning",
                "title": "Phone Number Missing or Non-standard",
                "message": "No standard phone number found. Recruiters using one-click dialer extensions may skip your profile."
            })

        # LinkedIn check
        if contact["linkedin"]:
            score += 4.0
            self.findings.append({
                "category": "contact",
                "severity": "pass",
                "title": "LinkedIn Profile Linked",
                "message": f"LinkedIn profile found ({contact['linkedin']})."
            })
        else:
            self.findings.append({
                "category": "contact",
                "severity": "warning",
                "title": "LinkedIn Profile Not Linked",
                "message": "Modern technical recruiters verify your employment background on LinkedIn before scheduling screens."
            })

        # GitHub / Portfolio (bonus)
        if contact["github"] or contact["portfolio"]:
            score += 3.0
            self.findings.append({
                "category": "contact",
                "severity": "pass",
                "title": "GitHub / Portfolio Found",
                "message": "Public technical footprint provides verifiable proof of engineering competency."
            })
        else:
            score += 1.0

        return contact, min(20.0, score)

    def _audit_sections(self) -> Tuple[List[str], List[str], float]:
        detected = set()
        non_standard = []
        score = 0.0

        # Scan lines to find section headings
        for line in self.lines:
            clean = line.strip().lower()
            if len(clean) > 40:
                continue
            
            # Check for non-recommended headers
            for unrec in UNRECOMMENDED_HEADERS:
                if unrec in clean:
                    non_standard.append(line.strip())
                    self.findings.append({
                        "category": "sections",
                        "severity": "warning",
                        "title": f"Non-Standard Header: '{line.strip()}'",
                        "message": f"Header '{line.strip()}' may cause ATS parsing bots to misclassify or completely omit content under this section."
                    })

            # Check standard sections
            for sec_name, aliases in STANDARD_SECTIONS.items():
                for alias in aliases:
                    if clean == alias or clean == alias + ":" or clean.startswith(alias + " "):
                        detected.add(sec_name)

        detected_list = list(detected)

        # Evaluate critical sections
        if "experience" in detected:
            score += 8.0
            self.findings.append({
                "category": "sections",
                "severity": "pass",
                "title": "Work Experience Section Found",
                "message": "Standard Work Experience header verified."
            })
        else:
            self.findings.append({
                "category": "sections",
                "severity": "critical",
                "title": "Missing Work Experience Section",
                "message": "Could not identify standard 'Experience' or 'Work Experience' header. ATS will fail to extract career progression."
            })

        if "skills" in detected:
            score += 6.0
            self.findings.append({
                "category": "sections",
                "severity": "pass",
                "title": "Technical Skills Section Found",
                "message": "Dedicated skills section detected for automated keyword indexing."
            })
        else:
            self.findings.append({
                "category": "sections",
                "severity": "warning",
                "title": "Skills Section Missing or Embedded",
                "message": "No dedicated 'Skills' section found. Dedicated skills sections score higher on automated keyword density checks."
            })

        if "education" in detected:
            score += 4.0
        else:
            self.findings.append({
                "category": "sections",
                "severity": "warning",
                "title": "Missing Education Section",
                "message": "Many corporate ATS filters have a hard gate checking for degree/education status."
            })

        if "projects" in detected or "summary" in detected:
            score += 2.0

        return detected_list, non_standard, min(20.0, score)

    def _audit_bullets(self) -> Tuple[Dict[str, Any], float]:
        bullets: List[BulletAnalysis] = []
        
        # Regex to capture bulleted lines
        bullet_prefix_pat = r"^(\s*[-*•–—►▪▫]|[0-9]+\.)\s*(.+)"

        def is_header_or_date(text: str) -> bool:
            clean = text.strip().lower()
            if not clean:
                return False
            for aliases in STANDARD_SECTIONS.values():
                if clean in aliases or any(clean.startswith(a + " ") for a in aliases) or any(clean.startswith(a + ":") for a in aliases):
                    return True
            for unrec in UNRECOMMENDED_HEADERS:
                if unrec in clean:
                    return True
            if re.search(r"\b(20\d\d|19\d\d)\b.*(present|\b20\d\d\b)", clean, re.IGNORECASE):
                return True
            return False

        raw_bullets: List[str] = []
        current_bullet: List[str] = []
        
        for line in self.lines:
            stripped = line.strip()
            if not stripped or is_header_or_date(stripped):
                if current_bullet:
                    raw_bullets.append(" ".join(current_bullet))
                    current_bullet = []
                continue

            m = re.match(bullet_prefix_pat, stripped)
            if m:
                if current_bullet:
                    raw_bullets.append(" ".join(current_bullet))
                current_bullet = [m.group(2).strip()]
            elif any(stripped.lower().startswith(v + " ") for v in STRONG_ACTION_VERBS):
                if current_bullet:
                    raw_bullets.append(" ".join(current_bullet))
                current_bullet = [stripped]
            elif current_bullet:
                # Continuation of multi-line bullet
                current_bullet.append(stripped)

        if current_bullet:
            raw_bullets.append(" ".join(current_bullet))

        for b_raw in raw_bullets:
            clean_b = re.sub(r"\s+", " ", b_raw).strip()
            if len(clean_b) > 15:
                bullets.append(BulletAnalysis(clean_b))

        if not bullets:
            self.findings.append({
                "category": "bullets",
                "severity": "critical",
                "title": "No Clear Bullet Points Detected",
                "message": "Could not find structured bullet points. Paragraph blocks on resumes reduce recruiter readability and fail ATS impact scoring."
            })
            return {
                "total_bullets": 0,
                "quantified_count": 0,
                "quantified_ratio": 0.0,
                "strong_verb_count": 0,
                "strong_verb_ratio": 0.0,
                "weak_phrases_count": 0,
                "samples": []
            }, 5.0

        total_count = len(bullets)
        quantified_count = sum(1 for b in bullets if b.has_metric)
        strong_verb_count = sum(1 for b in bullets if b.is_strong_verb)
        weak_count = sum(1 for b in bullets if b.weak_phrase_found)

        quantified_ratio = quantified_count / total_count
        strong_verb_ratio = strong_verb_count / total_count

        # Score calculation (max 20)
        score = (strong_verb_ratio * 8.0) + (quantified_ratio * 10.0)
        score = max(4.0, score - (weak_count * 1.5))
        score = min(20.0, score)

        # Add findings
        if quantified_ratio >= 0.40:
            self.findings.append({
                "category": "bullets",
                "severity": "pass",
                "title": "High Quantifiable Impact",
                "message": f"{round(quantified_ratio * 100)}% of bullets contain measurable metrics (%, $, latency, scale, user count)."
            })
        elif quantified_ratio < 0.20:
            self.findings.append({
                "category": "bullets",
                "severity": "warning",
                "title": "Low Quantifiable Impact (Duty vs Impact Trap)",
                "message": f"Only {round(quantified_ratio * 100)}% of your bullet points contain measurable metrics. Resumes with numbers get 2.4x more interview callbacks. Use the Google X-Y-Z formula: Accomplished [X], measured by [Y], by doing [Z]."
            })

        if weak_count > 0:
            self.findings.append({
                "category": "bullets",
                "severity": "warning",
                "title": f"Weak Passive Phrasing Detected ({weak_count} occurrences)",
                "message": "Found passive phrases like 'Responsible for', 'Worked on', or 'Assisted with'. Replace with active verbs like 'Architected', 'Engineered', 'Streamlined'."
            })

        return {
            "total_bullets": total_count,
            "quantified_count": quantified_count,
            "quantified_ratio": round(quantified_ratio, 2),
            "strong_verb_count": strong_verb_count,
            "strong_verb_ratio": round(strong_verb_ratio, 2),
            "weak_phrases_count": weak_count,
            "samples": [b.to_dict() for b in bullets[:15]]
        }, score

    def _extract_skills(self) -> Dict[str, List[str]]:
        text_lower = self.raw_text.lower()
        extracted: Dict[str, List[str]] = {
            "backend": [],
            "frontend": [],
            "database": [],
            "devops_cloud": [],
            "concepts_architecture": [],
            "ai_data": []
        }

        category_map = {
            "python": "backend", "fastapi": "backend", "django": "backend", "flask": "backend",
            "golang": "backend", "rust": "backend", "java": "backend", "c++": "backend",
            "c#": "backend", "node.js": "backend", "typescript": "backend", "javascript": "backend",
            "react": "frontend", "next.js": "frontend", "vue": "frontend", "angular": "frontend",
            "tailwind css": "frontend", "html5": "frontend", "css3": "frontend",
            "postgresql": "database", "mysql": "database", "mongodb": "database",
            "redis": "database", "sqlite": "database", "elasticsearch": "database", "pgvector": "database",
            "docker": "devops_cloud", "kubernetes": "devops_cloud", "aws": "devops_cloud",
            "gcp": "devops_cloud", "azure": "devops_cloud", "terraform": "devops_cloud",
            "ci/cd": "devops_cloud", "linux": "devops_cloud", "git": "devops_cloud",
            "microservices": "concepts_architecture", "rest api": "concepts_architecture",
            "graphql": "concepts_architecture", "grpc": "concepts_architecture",
            "message queues": "concepts_architecture", "system design": "concepts_architecture",
            "llm": "ai_data", "embeddings": "ai_data", "machine learning": "ai_data"
        }

        for canonical_name, aliases in TECH_SKILLS_DICTIONARY.items():
            for alias in aliases:
                # Use word boundaries
                pattern = rf"\b{re.escape(alias)}\b"
                if re.search(pattern, text_lower):
                    cat = category_map.get(canonical_name, "backend")
                    if canonical_name not in extracted[cat]:
                        extracted[cat].append(canonical_name)
                    break

        return extracted

    def _audit_layout(self) -> float:
        score = 25.0
        for warn in self.layout_warnings:
            if warn.get("severity") == "critical":
                score -= 15.0
                self.findings.append({
                    "category": "layout",
                    "severity": "critical",
                    "title": "Critical Parsing Layout Fault",
                    "message": warn.get("message")
                })
            elif warn.get("severity") == "high":
                score -= 8.0
                self.findings.append({
                    "category": "layout",
                    "severity": "warning",
                    "title": "High Risk Layout Artifact",
                    "message": warn.get("message")
                })
            else:
                score -= 3.0
                self.findings.append({
                    "category": "layout",
                    "severity": "warning",
                    "title": "Layout Warning",
                    "message": warn.get("message")
                })

        if score == 25.0:
            self.findings.append({
                "category": "layout",
                "severity": "pass",
                "title": "Clean Single-Column Layout",
                "message": "No multi-column text-scrambling or inaccessible table structures detected. Standard stream parsing is verified."
            })

        return max(5.0, score)

    def _audit_depth(self) -> float:
        words = len(re.findall(r"\b\w+\b", self.raw_text))
        score = 15.0

        if words < 250:
            score = 5.0
            self.findings.append({
                "category": "length",
                "severity": "warning",
                "title": "Resume Too Short (< 250 words)",
                "message": f"Resume contains only {words} words. Lacks depth and technical detail required to pass keyword thresholds."
            })
        elif words > 1200:
            score = 9.0
            self.findings.append({
                "category": "length",
                "severity": "warning",
                "title": "Resume Too Wordy (> 1,200 words)",
                "message": f"Resume contains {words} words. Recruiters spend an average of 7.4 seconds on an initial scan. Condense into high-impact bullets."
            })
        else:
            self.findings.append({
                "category": "length",
                "severity": "pass",
                "title": "Optimal Content Length",
                "message": f"Resume length ({words} words) falls within the industry sweet spot (400-900 words)."
            })

        return score

    def _get_verdict(self, score: int) -> Dict[str, str]:
        if score >= 85:
            return {
                "badge": "ATS-Ready (Shortlist Tier)",
                "color": "emerald",
                "summary": "Your resume cleanly passes enterprise text extractors, uses industry-standard section headings, and features strong quantified bullet points."
            }
        elif score >= 70:
            return {
                "badge": "Competitive (Minor Fixes Needed)",
                "color": "blue",
                "summary": "Solid core content, but fix weak action verbs, add measurable numbers to duty bullets, or resolve layout risks to guarantee high ranking."
            }
        elif score >= 50:
            return {
                "badge": "At Risk (Filters May Drop)",
                "color": "amber",
                "summary": "Significant ATS friction detected (e.g. multi-column layout risk, missing contact/section headers, or low metric density). Likely getting filtered out before recruiter human review."
            }
        else:
            return {
                "badge": "Critical ATS Failure",
                "color": "rose",
                "summary": "Severe formatting or content issues. Automated parsing engines are likely dropping your resume into the unparseable rejection queue."
            }
