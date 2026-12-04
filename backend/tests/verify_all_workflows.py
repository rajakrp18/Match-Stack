import urllib.request
import json
import sys

def run_tests():
    print("=== 1. Checking Backend Health ===")
    req = urllib.request.urlopen("http://127.0.0.1:8001/")
    assert req.status == 200
    res = json.loads(req.read().decode())
    print("Backend OK:", res)

    print("\n=== 2. Checking Frontend Health ===")
    req2 = urllib.request.urlopen("http://localhost:3000/")
    assert req2.status == 200
    print("Frontend OK: 200 OK")

    print("\n=== 3. Testing Radar India / Bengaluru / Backend ===")
    data = json.dumps({
        "resume_text": "Software Engineer Python FastAPI PostgreSQL Docker Next.js",
        "detected_skills": {"frameworks": ["FastAPI", "Next.js"], "languages": ["Python"]},
        "query": "python",
        "country": "india",
        "city": "bengaluru",
        "role": "backend",
        "experience": "mid",
        "max_hours": 48
    }).encode("utf-8")
    req3 = urllib.request.Request("http://127.0.0.1:8001/api/v1/jobs/radar", data=data, headers={"Content-Type": "application/json"})
    res3 = json.loads(urllib.request.urlopen(req3).read().decode())
    print(f"Total jobs returned: {res3['total_jobs']}, High match: {res3['high_match_count']}")
    assert res3['total_jobs'] > 0
    for j in res3['jobs'][:3]:
        print(f"  - {j['title']} at {j['company_name']} | Match: {j['match_score']}% | Loc: {j['location']} | URL: {j['url']}")
        assert j['url'] and j['url'].startswith("http")

    print("\n=== 4. Testing Radar Custom Date Range ===")
    data_custom = json.dumps({
        "resume_text": "Software Engineer Python",
        "detected_skills": {},
        "query": "developer",
        "custom_date_from": "2026-11-01T00:00:00",
        "custom_date_to": "2026-11-27T00:00:00",
        "country": "all"
    }).encode("utf-8")
    req4 = urllib.request.Request("http://127.0.0.1:8001/api/v1/jobs/radar", data=data_custom, headers={"Content-Type": "application/json"})
    res4 = json.loads(urllib.request.urlopen(req4).read().decode())
    print(f"Custom date jobs returned: {res4['total_jobs']}")
    assert res4['total_jobs'] > 0

    print("\n=== 5. Testing Screener Answers Generation ===")
    data_scr = json.dumps({
        "candidate_name": "Alex Morgan",
        "target_role": "Software Engineer",
        "company_name": "Cloudflare",
        "top_skills": ["Python", "FastAPI", "Docker"]
    }).encode("utf-8")
    req5 = urllib.request.Request("http://127.0.0.1:8001/api/v1/auto-apply/answers", data=data_scr, headers={"Content-Type": "application/json"})
    res5 = json.loads(urllib.request.urlopen(req5).read().decode())
    print("Screener answers generated:", list(res5.keys()))
    assert "why_company" in res5

    print("\n=== 6. Testing Cover Letter Generation ===")
    data_cl = json.dumps({
        "candidate_name": "Alex Morgan",
        "target_role": "Software Engineer",
        "company_name": "Cloudflare",
        "top_skills": ["Python", "FastAPI", "Docker"],
        "tone": "technical"
    }).encode("utf-8")
    req6 = urllib.request.Request("http://127.0.0.1:8001/api/v1/cover-letter/generate", data=data_cl, headers={"Content-Type": "application/json"})
    res6 = json.loads(urllib.request.urlopen(req6).read().decode())
    print("Cover letter subject:", res6.get("subject"))
    assert res6.get("subject") and res6.get("body")

    print("\n=== 7. Testing JD Matcher ===")
    data_match = json.dumps({
        "resume_text": "Software Engineer with Python, FastAPI, PostgreSQL, Docker, and Next.js.",
        "jd_text": "Looking for Software Engineer with Python, FastAPI, PostgreSQL, Redis.",
        "detected_skills": {"languages": ["Python"], "frameworks": ["FastAPI"], "databases": ["PostgreSQL"]}
    }).encode("utf-8")
    req7 = urllib.request.Request("http://127.0.0.1:8001/api/v1/match/job-description", data=data_match, headers={"Content-Type": "application/json"})
    res7 = json.loads(urllib.request.urlopen(req7).read().decode())
    print(f"JD Match Score: {res7['match_score']}%, Matched Skills: {res7['skills_analysis']['matched_skills']}")
    assert res7["match_score"] > 60

    print("\n>>> ALL 7 WORKFLOW CHECKS PASSED WITH 100% SUCCESS! <<<")

if __name__ == "__main__":
    try:
        run_tests()
    except Exception as e:
        print("Test failed:", e)
        sys.exit(1)
