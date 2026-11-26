import re
from typing import Dict, Any, List, Set
from collections import Counter
from app.core.constants import TECH_SKILLS_DICTIONARY

class JobMatcher:
    def __init__(self, resume_text: str, resume_skills: Dict[str, List[str]]):
        self.resume_text = resume_text.lower()
        # Flatten all detected resume skills into a single set
        self.resume_skill_set = set()
        for cat_skills in resume_skills.values():
            for s in cat_skills:
                self.resume_skill_set.add(s.lower())

    def match_against_jd(self, jd_text: str) -> Dict[str, Any]:
        jd_lower = jd_text.lower()
        
        # 1. Extract required skills from Job Description
        jd_skills_found = self._extract_skills_from_text(jd_lower)
        
        # 2. Extract years of experience requirement from JD
        years_required = self._extract_years_experience(jd_text)
        
        # 3. Categorize matching vs missing skills
        matched_skills = []
        missing_skills = []
        
        for skill in jd_skills_found:
            if skill in self.resume_skill_set:
                matched_skills.append(skill)
            else:
                # Double-check if the raw resume text contains this skill directly
                aliases = TECH_SKILLS_DICTIONARY.get(skill, [skill])
                found_in_text = False
                for alias in aliases:
                    if re.search(rf"\b{re.escape(alias)}\b", self.resume_text):
                        found_in_text = True
                        break
                if found_in_text:
                    matched_skills.append(skill)
                else:
                    missing_skills.append(skill)

        # 4. Keyword frequency analysis in JD to find high-priority terms
        jd_words = re.findall(r"\b[a-z]{3,}\b", jd_lower)
        stopwords = {
            "and", "the", "with", "for", "that", "this", "you", "will", "are",
            "our", "have", "from", "your", "work", "team", "years", "experience",
            "working", "ability", "strong", "preferred", "plus", "must", "skills",
            "looking", "role", "help", "join", "about", "what", "their", "each",
            "growing", "requirements", "familiarity", "expertise", "knowledge",
            "proven", "track", "record", "improving", "join", "hands-on", "deep"
        }
        filtered_words = [w for w in jd_words if w not in stopwords and len(w) > 3]
        top_jd_keywords = [word for word, count in Counter(filtered_words).most_common(12)]

        # Find which top keywords are missing from resume
        missing_keywords = [
            kw for kw in top_jd_keywords 
            if not re.search(rf"\b{re.escape(kw)}\b", self.resume_text)
        ][:6]

        # 5. Compute Match Score (0 - 100)
        total_jd_skills = len(jd_skills_found)
        if total_jd_skills > 0:
            skill_match_ratio = len(matched_skills) / total_jd_skills
            skill_score = skill_match_ratio * 70.0
        else:
            # If JD doesn't mention specific tech keywords in our dictionary, use keyword overlap
            resume_words = set(re.findall(r"\b[a-z]{3,}\b", self.resume_text))
            jd_keywords_set = set(filtered_words[:30])
            overlap = resume_words.intersection(jd_keywords_set)
            skill_score = (len(overlap) / max(1, len(jd_keywords_set))) * 70.0

        # Keyword density score (max 30)
        keyword_overlap = [kw for kw in top_jd_keywords if re.search(rf"\b{re.escape(kw)}\b", self.resume_text)]
        keyword_score = (len(keyword_overlap) / max(1, len(top_jd_keywords))) * 30.0

        total_match_score = round(min(100.0, skill_score + keyword_score))
        total_match_score = max(10, total_match_score)

        return {
            "match_score": total_match_score,
            "verdict": self._get_match_verdict(total_match_score),
            "years_experience_required": years_required,
            "skills_analysis": {
                "total_skills_detected_in_jd": total_jd_skills,
                "matched_count": len(matched_skills),
                "matched_skills": sorted(matched_skills),
                "missing_count": len(missing_skills),
                "missing_skills": sorted(missing_skills)
            },
            "missing_top_keywords": missing_keywords,
            "recommendations": self._generate_match_recommendations(
                total_match_score, missing_skills, missing_keywords
            )
        }

    def _extract_skills_from_text(self, text: str) -> List[str]:
        found = []
        for canonical_name, aliases in TECH_SKILLS_DICTIONARY.items():
            for alias in aliases:
                pattern = rf"\b{re.escape(alias)}\b"
                if re.search(pattern, text):
                    found.append(canonical_name)
                    break
        return found

    def _extract_years_experience(self, text: str) -> str | None:
        patterns = [
            r"(\d+\+?\s*(?:to\s*\d+)?\s*years?(?:\s*of)?\s*experience)",
            r"((?:minimum|at\s*least)\s*\d+\s*years?)",
            r"(\d+\+?\s*yrs?\s*(?:of)?\s*exp)"
        ]
        for pat in patterns:
            m = re.search(pat, text, re.IGNORECASE)
            if m:
                return m.group(1).strip()
        return None

    def _get_match_verdict(self, score: int) -> Dict[str, str]:
        if score >= 75:
            return {
                "badge": "Strong Shortlist Match (>75%)",
                "color": "emerald",
                "message": "High technical stack overlap. Your resume aligns with the core requirements of this role."
            }
        elif score >= 55:
            return {
                "badge": "Moderate Match (Gap Identified)",
                "color": "blue",
                "message": "Good foundation, but you are missing key technical skills or terms explicitly emphasized in the JD."
            }
        else:
            return {
                "badge": "Low Match (High Filter Risk)",
                "color": "amber",
                "message": "Critical skill gaps. ATS keyword ranking will likely rank your profile low unless tailored."
            }

    def _generate_match_recommendations(
        self, score: int, missing_skills: List[str], missing_keywords: List[str]
    ) -> List[Dict[str, str]]:
        recs = []
        if missing_skills:
            top_missing = missing_skills[:4]
            recs.append({
                "type": "add_skills",
                "priority": "high",
                "action": f"Incorporate missing core skills: {', '.join(top_missing)}",
                "detail": "If you have experience with these tools or equivalent frameworks, add them to your Skills section and reference them in relevant project bullet points."
            })
        if missing_keywords:
            recs.append({
                "type": "add_keywords",
                "priority": "medium",
                "action": f"Include high-frequency JD terms: {', '.join(missing_keywords[:3])}",
                "detail": "These terms appear multiple times in the job posting and are heavily weighted by ATS relevancy algorithms."
            })
        if score >= 75:
            recs.append({
                "type": "apply_now",
                "priority": "high",
                "action": "Submit application within 24 hours",
                "detail": "Your resume is primed for this role. Early applicants (first 48 hours) receive 3x the interview invite rate of late applicants."
            })
        return recs
