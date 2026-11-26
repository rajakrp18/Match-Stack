import os
import sys

# Ensure backend is in path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app.engine.ats_linter import ATSLinter
from app.engine.matcher import JobMatcher
from app.engine.rewriter import BulletRewriter

SAMPLE_RESUME = """
ALEXANDER MORGAN
Email: alex.morgan.dev@gmail.com | Phone: (555) 234-5678
LinkedIn: linkedin.com/in/alexmorgan-dev | GitHub: github.com/alexmorgan-code

PROFESSIONAL SUMMARY
Results-driven Senior Backend Engineer with 5+ years of experience designing and deploying distributed microservices with Python, FastAPI, and PostgreSQL.

WORK EXPERIENCE
Senior Backend Engineer — TechPulse Systems (2022 - Present)
• Architected async REST microservices using FastAPI and PostgreSQL, reducing p95 API response times by 42% across 12,000 requests/sec.
• Engineered automated data ingestion pipelines using Docker and Redis, accelerating batch processing throughput by 3.5x.
• Spearheaded migration from legacy monolithic architecture to Kubernetes-orchestrated services, saving $120k annually in cloud hosting costs.
• Responsible for helping junior engineers with pull request reviews and bug triage.

Software Engineer — CloudSphere Labs (2020 - 2022)
• Developed responsive frontend dashboard components using React and Tailwind CSS.
• Optimized PostgreSQL database indexing and query execution plans, cutting slow query duration from 450ms to 45ms.
• Built CI/CD pipelines using GitHub Actions, decreasing release cycle times by 60%.

TECHNICAL SKILLS
Languages: Python, TypeScript, SQL, Bash
Frameworks & Tools: FastAPI, Django, React, Next.js, Docker, Kubernetes, Redis, PostgreSQL, Git
Cloud & DevOps: AWS, Linux, CI/CD, Microservices

EDUCATION
Bachelor of Science in Computer Science — State University (2020)
"""

SAMPLE_JOB_DESCRIPTION = """
We are looking for a Senior Backend Engineer to join our growing team.
Requirements:
- 4+ years of professional backend engineering experience.
- Deep expertise in Python, FastAPI, and PostgreSQL.
- Strong hands-on knowledge of Docker, Kubernetes, and AWS cloud infrastructure.
- Familiarity with vector search, embeddings, pgvector, or Kafka is a big plus.
- Proven track record of improving latency, database query optimization, and microservice scalability.
"""

def test_ats_linter():
    lines = [l.strip() for l in SAMPLE_RESUME.splitlines() if l.strip()]
    linter = ATSLinter(raw_text=SAMPLE_RESUME, lines=lines)
    result = linter.lint()

    print("\n--- ATS LINTER TEST RESULTS ---")
    print(f"Total ATS Score: {result['ats_score']}/100")
    print(f"Verdict: {result['summary_verdict']['badge']}")
    print(f"Score Breakdown: {result['score_breakdown']}")
    print(f"Contact Info Detected: {result['contact_info']}")
    print(f"Detected Skills: {result['detected_skills']}")
    print(f"Bullet Stats: {result['bullet_analysis']}")
    
    assert result['ats_score'] >= 80, f"Expected high score for strong resume, got {result['ats_score']}"
    assert result['contact_info']['email'] == "alex.morgan.dev@gmail.com"
    assert result['contact_info']['linkedin'] is not None
    assert "experience" in result['sections']['detected']
    assert "skills" in result['sections']['detected']
    assert result['bullet_analysis']['quantified_count'] >= 4
    print("✓ ATS Linter Passed!")

def test_job_matcher():
    lines = [l.strip() for l in SAMPLE_RESUME.splitlines() if l.strip()]
    linter = ATSLinter(raw_text=SAMPLE_RESUME, lines=lines)
    resume_rep = linter.lint()

    matcher = JobMatcher(resume_text=SAMPLE_RESUME, resume_skills=resume_rep["detected_skills"])
    match_result = matcher.match_against_jd(SAMPLE_JOB_DESCRIPTION)

    print("\n--- JOB MATCHER TEST RESULTS ---")
    print(f"Match Score: {match_result['match_score']}%")
    print(f"Matched Skills: {match_result['skills_analysis']['matched_skills']}")
    print(f"Missing Skills: {match_result['skills_analysis']['missing_skills']}")
    print(f"Recommendations: {match_result['recommendations']}")

    assert match_result['match_score'] >= 60
    assert "fastapi" in match_result['skills_analysis']['matched_skills']
    assert "postgresql" in match_result['skills_analysis']['matched_skills']
    assert "docker" in match_result['skills_analysis']['matched_skills']
    print("✓ Job Matcher Passed!")

def test_rewriter():
    weak_bullet = "Responsible for helping the team build APIs."
    res = BulletRewriter.rewrite_bullet(weak_bullet)
    print("\n--- BULLET REWRITER TEST RESULTS ---")
    print(f"Original: {res['original']}")
    for s in res['suggestions']:
        print(f"Option ({s['formula']}): {s['text']}")

    outreach = BulletRewriter.generate_recruiter_pitch(
        candidate_name="Alex Morgan",
        target_role="Senior Backend Engineer",
        company_name="Acme Corp",
        top_skills=["FastAPI", "PostgreSQL", "Docker"]
    )
    print("\nRecruiter Outreach Note Preview:")
    print(outreach["linkedin_note"])
    assert len(res['suggestions']) == 3
    print("✓ Bullet Rewriter Passed!")

if __name__ == "__main__":
    test_ats_linter()
    test_job_matcher()
    test_rewriter()
    print("\nALL BACKEND ENGINE TESTS COMPLETED SUCCESSFULLY!")
