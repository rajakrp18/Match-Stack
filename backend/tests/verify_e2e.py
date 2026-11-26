import os
import sys
import json

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def run_e2e_verification():
    print("=" * 60)
    print("MATCHSTACK END-TO-END PIPELINE VERIFICATION")
    print("=" * 60)

    # 1. Health check
    res = client.get("/")
    assert res.status_code == 200, f"Health check failed: {res.text}"
    print("[✓] 1. FastAPI Root Health Check passed:", res.json()["service"])

    # 2. Upload sample resume
    repo_root = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
    sample_file = os.path.join(repo_root, "test_files", "sample_developer_resume.docx")
    assert os.path.exists(sample_file), f"Sample DOCX resume not found at {sample_file}"
    with open(sample_file, "rb") as f:
        res = client.post(
            "/api/v1/resume/upload",
            files={"file": ("sample_developer_resume.docx", f, "application/vnd.openxmlformats-officedocument.wordprocessingml.document")}
        )
    assert res.status_code == 200, f"Upload failed: {res.text}"
    data = res.json()
    ats_score = data["ats_report"]["ats_score"]
    badge = data["ats_report"]["summary_verdict"]["badge"]
    print(f"[✓] 2. Resume Upload & Parse: Score = {ats_score}/100 ({badge})")
    print(f"       Contact Info: Email={data['ats_report']['contact_info']['email']}, Phone={data['ats_report']['contact_info']['phone']}")
    print(f"       Quantified Bullets: {data['ats_report']['bullet_analysis']['quantified_count']}/{data['ats_report']['bullet_analysis']['total_bullets']}")

    # 3. Match against Job Description
    jd_payload = {
        "resume_text": data["parse_details"]["raw_text"],
        "jd_text": "We need a Senior Backend Developer with 4+ years of Python, FastAPI, Docker, and PostgreSQL experience.",
        "detected_skills": data["ats_report"]["detected_skills"]
    }
    res = client.post("/api/v1/match/job-description", json=jd_payload)
    assert res.status_code == 200, f"JD Match failed: {res.text}"
    match_data = res.json()
    print(f"[✓] 3. JD Match Score = {match_data['match_score']}% ({match_data['verdict']['badge']})")
    print(f"       Matched Skills: {match_data['skills_analysis']['matched_skills']}")

    # 4. Bullet Rewrite
    rewrite_payload = {
        "bullet": "Responsible for helping the team maintain APIs.",
        "target_role": "Backend Engineer"
    }
    res = client.post("/api/v1/bullets/rewrite", json=rewrite_payload)
    assert res.status_code == 200, f"Bullet rewrite failed: {res.text}"
    rewrite_data = res.json()
    print(f"[✓] 4. Google X-Y-Z Bullet Rewrite generated {len(rewrite_data['suggestions'])} high-impact alternatives")

    # 5. Tailored Outreach
    outreach_payload = {
        "candidate_name": "Alex Morgan",
        "target_role": "Senior Backend Engineer",
        "company_name": "Synthetix AI",
        "top_skills": ["FastAPI", "PostgreSQL", "Docker"]
    }
    res = client.post("/api/v1/outreach/generate", json=outreach_payload)
    assert res.status_code == 200, f"Outreach generation failed: {res.text}"
    outreach_data = res.json()
    print(f"[✓] 5. Tailored Recruiter Note generated ({len(outreach_data['linkedin_note'])} chars)")

    # 6. Freshness Job Radar
    radar_payload = {
        "resume_text": data["parse_details"]["raw_text"],
        "detected_skills": data["ats_report"]["detected_skills"],
        "query": "python",
        "max_hours": 48
    }
    res = client.post("/api/v1/jobs/radar", json=radar_payload)
    assert res.status_code == 200, f"Radar failed: {res.text}"
    radar_data = res.json()
    print(f"[✓] 6. Fresh Job Radar fetched {radar_data['total_jobs']} fresh roles")
    print(f"       High Match Roles (>=75%): {radar_data['high_match_count']}")
    print(f"       Early Apply Window (<24h): {radar_data['early_apply_count']}")

    # 7. Cover Letter Generation
    cl_payload = {
        "candidate_name": "Raj Poddar",
        "target_role": "Full Stack Engineer",
        "company_name": "Acme Corp",
        "top_skills": ["FastAPI", "React", "PostgreSQL"],
        "tone": "technical"
    }
    res = client.post("/api/v1/cover-letter/generate", json=cl_payload)
    assert res.status_code == 200, f"Cover Letter failed: {res.text}"
    cl_data = res.json()
    print(f"[✓] 7. Cover Letter Generated successfully (Tone: {cl_data['tone']}, Word count: {cl_data['word_count']})")

    # 8. Test Raj's Resume specifically if present in Downloads
    raj_pdf_path = os.path.join(os.environ.get("USERPROFILE", "C:\\Users\\HP"), "Downloads", "Raj Poddar_Software Engineer.pdf")
    if os.path.exists(raj_pdf_path):
        with open(raj_pdf_path, "rb") as rf:
            res_raj = client.post(
                "/api/v1/resume/upload",
                files={"file": ("Raj Poddar_Software Engineer.pdf", rf, "application/pdf")}
            )
        assert res_raj.status_code == 200
        raj_ats = res_raj.json()["ats_report"]
        assert raj_ats["contact_info"]["linkedin"] is not None, "LinkedIn should be detected via PDF annotations"
        assert raj_ats["contact_info"]["github"] is not None, "GitHub should be detected via PDF annotations"
        layout_score = raj_ats["score_breakdown"]["layout_parseability"]["score"]
        print(f"[✓] 8. Verified Raj's Resume: Score={raj_ats['ats_score']}/100, LinkedIn={raj_ats['contact_info']['linkedin']}, GitHub={raj_ats['contact_info']['github']}, LayoutScore={layout_score}/25")

    # 9. Test Auto-Apply Screener Answers
    auto_apply_payload = {
        "candidate_name": "Raj Poddar",
        "target_role": "Software Engineer",
        "company_name": "Cloudflare",
        "top_skills": ["Python", "FastAPI", "PostgreSQL"],
        "custom_question": "How do you handle production incidents?"
    }
    res_aa = client.post("/api/v1/auto-apply/answers", json=auto_apply_payload)
    assert res_aa.status_code == 200, f"Auto-Apply answers failed: {res_aa.text}"
    aa_data = res_aa.json()
    assert "why_company" in aa_data and "technical_achievement" in aa_data
    print(f"[✓] 9. Auto-Apply Copilot Screener Answers Generated ({len(aa_data)} answers generated)")

    print("\n" + "=" * 60)
    print("ALL END-TO-END PIPELINE CHECKS PASSED PERFECTLY!")
    print("=" * 60)

if __name__ == "__main__":
    run_e2e_verification()
