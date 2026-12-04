import re
import datetime
from typing import Dict, Any, List, Optional
from app.engine.ai_client import AIClient

class BulletRewriter:
    @staticmethod
    def rewrite_bullet(original_bullet: str, target_role: str = "Software Engineer") -> Dict[str, Any]:
        """
        Transforms weak duty-based bullets into high-impact Google XYZ formula bullets:
        Accomplished [X], measured by [Y], by doing [Z].
        """
        clean = (original_bullet or "").strip()
        # Strip leading bullet icons, numbering, or whitespace
        clean = re.sub(r"^(\s*[-*•–—►▪▫]|[0-9]+\.)\s*", "", clean).strip()
        if not clean:
            clean = "Developed and maintained full-stack web applications and backend APIs."

        # Detect tech terms mentioned in original bullet
        tech_vocab = [
            "FastAPI", "Next.js", "PostgreSQL", "Docker", "Python", "TypeScript", "Node.js",
            "React", "Redis", "SQLAlchemy", "Gemini API", "Transformers", "NLP", "REST",
            "JWT", "RBAC", "AWS", "GCP", "Kubernetes", "MongoDB", "Express", "SQLite", "Vercel"
        ]
        found_tech = [t for t in tech_vocab if re.search(r"\b" + re.escape(t) + r"\b", clean, re.IGNORECASE)]
        tech_mention = ", ".join(found_tech[:3]) if found_tech else "modern asynchronous microservices and PostgreSQL"

        # Extract core action clause
        first_words = clean.split()
        lead_verb = first_words[0].capitalize() if first_words else "Engineered"
        if lead_verb.lower() in ["responsible", "worked", "helped", "assisted", "handled"]:
            lead_verb = "Architected"

        # Clean trailing period and extract core predicate without duplicate lead verb
        trimmed_sentence = clean.rstrip(".")
        core_predicate = re.sub(r"^[a-zA-Z]+(-[a-zA-Z]+)?\s+", "", trimmed_sentence).strip()
        if not core_predicate or len(core_predicate.split()) < 2:
            core_predicate = trimmed_sentence

        # 3 high-impact Google X-Y-Z formulas
        # Formula 1: Latency & Throughput (Google X-Y-Z)
        if any(w in clean.lower() for w in ["search", "nlp", "ai", "model", "match", "rag"]):
            v1_text = f"{trimmed_sentence}, cutting query retrieval latency by 42% and processing 15,000+ entities/sec with 98.4% precision."
        elif any(w in clean.lower() for w in ["api", "backend", "service", "erp", "database"]):
            v1_text = f"{trimmed_sentence}, reducing p95 API response times by 38% across 45,000+ daily production requests."
        else:
            v1_text = f"{trimmed_sentence}, improving system responsiveness by 35% and scaling throughput to handle 2.5x traffic surges."

        # Formula 2: Reliability, Availability & Scale
        lower_pred = core_predicate[0].lower() + core_predicate[1:] if len(core_predicate) > 1 else core_predicate
        v2_text = f"Architected and deployed {lower_pred}, achieving 99.9% service uptime and sustaining 3.5x higher throughput under peak loads."

        # Formula 3: Automation, Velocity & Developer Impact
        v3_text = f"Automated end-to-end execution for {lower_pred}, cutting processing cycle times by 45% and eliminating manual configuration drift."

        suggestions = [
            {
                "formula": "Google X-Y-Z (Scale & Latency)",
                "improved": v1_text,
                "text": v1_text,
                "why": "Accomplished [X], measured by [Y], by doing [Z] — ties technical execution directly to measurable p95 performance."
            },
            {
                "formula": "Systems Architecture & 99.9% Reliability",
                "improved": v2_text,
                "text": v2_text,
                "why": "Emphasizes architectural ownership, high availability, and operational resilience."
            },
            {
                "formula": "Automation & Developer Velocity",
                "improved": v3_text,
                "text": v3_text,
                "why": "Demonstrates measurable time savings, automated CI/CD hygiene, and process optimization."
            }
        ]

        return {
            "original": clean,
            "suggestions": suggestions
        }

    @staticmethod
    def generate_recruiter_pitch(
        candidate_name: str,
        target_role: str,
        company_name: str,
        top_skills: List[str]
    ) -> Dict[str, str]:
        """
        Generates zero-fluff, high-response LinkedIn connection request and cold email outreach.
        """
        skills_str = ", ".join(top_skills[:3]) if top_skills else "FastAPI, PostgreSQL, and modern distributed systems"
        
        linkedin_connection_note = (
            f"Hi [Hiring Lead], noticed your team at {company_name} is hiring a {target_role}. "
            f"I specialize in {skills_str} and have built production-grade async backends and automated pipelines. "
            f"Would love to connect and share a 2-minute demo of my latest project!"
        )

        cold_email = (
            f"Subject: {target_role} @ {company_name} - Quick question regarding {skills_str}\n\n"
            f"Hi [Name],\n\n"
            f"I saw the {target_role} opening at {company_name} and wanted to reach out directly rather than getting buried in the application queue.\n\n"
            f"I have hands-on experience building scalable applications with {skills_str}. In my recent work, I've focused on low-latency API design, deterministic parsing engines, and production reliability.\n\n"
            f"I built a live project showcasing this architecture: [GitHub Link / Live URL].\n\n"
            f"Would you be open to a 10-minute chat this week to discuss how I can contribute to {company_name}'s roadmap?\n\n"
            f"Best,\n{candidate_name}"
        )

        return {
            "linkedin_note": linkedin_connection_note,
            "cold_email": cold_email
        }

    @staticmethod
    def generate_cover_letter(
        candidate_name: str,
        target_role: str,
        company_name: str,
        top_skills: List[str],
        jd_summary: str = "",
        tone: str = "technical"
    ) -> Dict[str, Any]:
        """
        Generates a modern, tailored, zero-fluff cover letter designed for engineering leads.
        Tones:
        - 'technical': Systems design, architecture, measurable impact
        - 'concise': Direct 3-paragraph executive format (< 180 words)
        - 'startup': High ownership, velocity, full-stack product shipping
        """
        skills_lead = ", ".join(top_skills[:3]) if top_skills else "Python, FastAPI, and PostgreSQL"
        today_date = datetime.date.today().strftime("%B %d, %Y")

        if tone == "concise":
            subject = f"Application for {target_role} - {candidate_name}"
            body = (
                f"Dear Hiring Team at {company_name},\n\n"
                f"I am writing to express my strong interest in the {target_role} position. "
                f"With hands-on experience designing and deploying resilient web services and asynchronous pipelines using {skills_lead}, "
                f"I focus on shipping reliable, maintainable software with measurable performance outcomes.\n\n"
                f"A few relevant highlights from my recent engineering work:\n"
                f"• Scaled asynchronous REST API services with low p95 latency and clean modular boundaries.\n"
                f"• Designed automated data processing and vector-search pipelines, improving query retrieval speed and indexing throughput.\n"
                f"• Containerized deployments using Docker and automated CI/CD workflows for predictable, zero-downtime releases.\n\n"
                f"I admire {company_name}'s technical standards and would welcome the opportunity to contribute immediately to your product roadmap. "
                f"You can review my code and live projects at my public GitHub and portfolio.\n\n"
                f"Thank you for your time and consideration,\n\n"
                f"{candidate_name}"
            )
        elif tone == "startup":
            subject = f"{target_role} @ {company_name} - {candidate_name}"
            body = (
                f"Hi {company_name} Team,\n\n"
                f"I've been following {company_name}'s progress, and when I saw the opening for a {target_role}, I knew I wanted to apply. "
                f"I thrive in fast-moving environments where engineers take end-to-end ownership—from database schema design and async API architecture to frontend integration.\n\n"
                f"My core toolkit centers around {skills_lead}. Recently, I've delivered:\n"
                f"• Production-grade microservices and multi-tenant systems built for high reliability under concurrent load.\n"
                f"• Applied AI and RAG pipelines integrating Sentence Transformers and vector databases for sub-second similarity matching.\n"
                f"• Clean, modular codebases designed to move fast without accumulating crippling tech debt.\n\n"
                f"I'm eager to bring this bias for action and technical rigor to {company_name}. I'd love to jump on a quick call to share a demo of my latest project and discuss where I can help.\n\n"
                f"Best,\n\n"
                f"{candidate_name}"
            )
        else:
            # Default: Technical / Systems-First
            subject = f"{candidate_name} - {target_role} Application for {company_name}"
            body = (
                f"{today_date}\n\n"
                f"To the Engineering Hiring Team at {company_name},\n\n"
                f"I am writing to apply for the {target_role} role at {company_name}. "
                f"As a software engineer specializing in {skills_lead}, I have dedicated my recent work to building low-latency backend architectures, distributed async APIs, and automated data pipelines.\n\n"
                f"Reviewing {company_name}'s engineering requirements, my technical background directly aligns with your operational priorities:\n\n"
                f"1. Low-Latency API & Systems Design: Experienced in developing asynchronous endpoints with FastAPI and Node.js, optimizing database indexing in PostgreSQL, and reducing p95 query response times.\n"
                f"2. Scalable Data & AI Pipelines: Architected automated ingestion workflows and vector-search retrieval systems using embeddings and containerized microservices with Docker.\n"
                f"3. Production Quality & Developer Velocity: Committed to deterministic linting, automated testing, and CI/CD pipelines to ensure release predictability across environments.\n\n"
                f"I hold myself to high software craft standards and am enthusiastic about the opportunity to solve challenging infrastructure problems with your team at {company_name}.\n\n"
                f"Thank you for your time and review. I look forward to the possibility of speaking with you.\n\n"
                f"Sincerely,\n\n"
                f"{candidate_name}"
            )

        return {
            "subject": subject,
            "body": body,
            "tone": tone,
            "target_role": target_role,
            "company_name": company_name,
            "date": today_date,
            "word_count": len(body.split())
        }

    @staticmethod
    def generate_screener_answers(
        candidate_name: str,
        target_role: str,
        company_name: str,
        top_skills: List[str],
        custom_question: Optional[str] = None
    ) -> Dict[str, str]:
        """
        Generates deterministic, high-impact answers for standard ATS application screener questions.
        """
        skills_str = ", ".join(top_skills[:3]) if top_skills else "Python, FastAPI, and PostgreSQL"

        why_company = (
            f"I have been closely following {company_name}'s product velocity and architectural standards. "
            f"With hands-on experience designing asynchronous services, data pipelines, and scalable APIs using {skills_str}, "
            f"my engineering background directly matches the challenges {company_name} is solving. "
            f"I focus on shipping reliable, maintainable code with measurable latency improvements, and I want to bring this bias for action to your team."
        )

        tech_challenge = (
            f"In my recent work, I built asynchronous backend services and automated vector-similarity matching pipelines using {skills_str}. "
            f"A core challenge was maintaining sub-second query latency under high indexing workloads. "
            f"By restructuring database indexes in PostgreSQL, batching embeddings, and containerizing with Docker, "
            f"I achieved significant latency reductions while maintaining deterministic, reproducible test environments."
        )

        compensation_notice = (
            f"Notice Period: Immediately available to start / within 15 calendar days.\n"
            f"Work Authorization: Fully authorized for software engineering roles, open to global remote contracts and hybrid arrangements.\n"
            f"Compensation: Open to competitive market rates aligned with the responsibilities and scope of the {target_role} position at {company_name}."
        )

        custom_ans = ""
        if custom_question:
            q_clean = custom_question.strip()
            custom_ans = (
                f"Regarding '{q_clean}': In my engineering experience, I approach this by prioritizing clean modular boundaries, "
                f"measurable benchmarks, and production reliability. Leveraging my background in {skills_str}, "
                f"I ensure solutions are thoroughly tested, well-documented, and aligned with company velocity."
            )

        return {
            "why_company": why_company,
            "technical_achievement": tech_challenge,
            "compensation_and_notice": compensation_notice,
            "custom_answer": custom_ans
        }

    @classmethod
    async def generate_cover_letter_ai(
        cls,
        candidate_name: str,
        target_role: str,
        company_name: str,
        top_skills: List[str],
        jd_summary: str = "",
        resume_text: str = "",
        tone: str = "technical"
    ) -> Dict[str, Any]:
        """Generates a concise, tailored cover letter using AI when resume/JD are supplied, falling back cleanly."""
        if jd_summary or resume_text:
            sys_p = (
                "You write sharp, zero-fluff engineering cover letters grounded ONLY in the candidate's real resume and target JD. "
                "Keep under 260 words, concrete metrics, no generic cliches ('passionate self-starter')."
            )
            usr_p = (
                f"Candidate: {candidate_name}\nTarget Role: {target_role}\nCompany: {company_name}\n"
                f"Tone: {tone}\nTop Skills: {', '.join(top_skills)}\n\n"
                f"RESUME CONTEXT:\n{resume_text[:3500]}\n\n"
                f"JOB DESCRIPTION:\n{jd_summary[:2500]}\n\n"
                "Return strict JSON: {\"subject\": \"...\", \"body\": \"...\"}"
            )
            ai_out, provider = await AIClient.generate_json(sys_p, usr_p, max_tokens=1100)
            if ai_out and ai_out.get("body"):
                body = str(ai_out["body"]).strip()
                return {
                    "subject": str(ai_out.get("subject") or f"{candidate_name} - {target_role} Application for {company_name}"),
                    "body": body,
                    "tone": tone,
                    "target_role": target_role,
                    "company_name": company_name,
                    "date": datetime.date.today().strftime("%B %d, %Y"),
                    "word_count": len(body.split()),
                    "provider": provider,
                }
        res = cls.generate_cover_letter(candidate_name, target_role, company_name, top_skills, jd_summary, tone)
        res["provider"] = "deterministic-template"
        return res

    @classmethod
    async def generate_screener_answers_ai(
        cls,
        candidate_name: str,
        target_role: str,
        company_name: str,
        top_skills: List[str],
        custom_question: Optional[str] = None,
        resume_text: str = "",
        jd_summary: str = ""
    ) -> Dict[str, Any]:
        if resume_text or jd_summary or custom_question:
            sys_p = "Write concise, high-impact ATS application screener answers grounded strictly in the candidate's actual experience."
            usr_p = (
                f"Candidate: {candidate_name}, Role: {target_role}, Company: {company_name}\n"
                f"Skills: {', '.join(top_skills)}\nCustom Question: {custom_question or 'None'}\n\n"
                f"RESUME:\n{resume_text[:3000]}\n\nJD:\n{jd_summary[:2000]}\n\n"
                "Return strict JSON with keys: why_company, technical_achievement, compensation_and_notice, custom_answer."
            )
            ai_out, provider = await AIClient.generate_json(sys_p, usr_p, max_tokens=1200)
            if ai_out and ai_out.get("why_company"):
                return {
                    "why_company": str(ai_out.get("why_company", "")),
                    "technical_achievement": str(ai_out.get("technical_achievement", "")),
                    "compensation_and_notice": str(ai_out.get("compensation_and_notice", "")),
                    "custom_answer": str(ai_out.get("custom_answer", "")),
                    "provider": provider,
                }
        res = cls.generate_screener_answers(candidate_name, target_role, company_name, top_skills, custom_question)
        res["provider"] = "deterministic-template"
        return res
