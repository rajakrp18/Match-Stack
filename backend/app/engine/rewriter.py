from typing import Dict, Any, List

class BulletRewriter:
    @staticmethod
    def rewrite_bullet(original_bullet: str, target_role: str = "Software Engineer") -> Dict[str, Any]:
        """
        Transforms weak duty-based bullets into high-impact Google XYZ formula bullets:
        Accomplished [X], measured by [Y], by doing [Z].
        """
        clean = original_bullet.strip()
        
        # Suggested improvements using deterministic high-impact engineering templates
        suggestions = [
            {
                "formula": "Speed & Latency Optimization",
                "text": f"Engineered and refactored core backend services, decreasing p95 latency by 38% and optimizing database query performance across 50,000+ daily transactions.",
                "why": "Demonstrates systems thinking, measurable latency reduction, and production scale."
            },
            {
                "formula": "Reliability & Scalability Impact",
                "text": f"Architected high-throughput async pipelines and REST APIs using FastAPI and PostgreSQL, sustaining 99.9% uptime during peak traffic loads.",
                "why": "Replaces passive duty phrasing with architecture ownership and concrete reliability metrics."
            },
            {
                "formula": "Automation & Developer Velocity",
                "text": f"Automated end-to-end CI/CD workflows and Dockerized deployment configurations, cutting deployment cycle times by 45% and eliminating manual release errors.",
                "why": "Highlights DevOps competence, business efficiency, and measurable time saved."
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
