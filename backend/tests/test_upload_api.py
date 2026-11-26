import os
import sys

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def test_api_upload_docx():
    file_path = os.path.join("test_files", "sample_developer_resume.docx")
    assert os.path.exists(file_path), f"File {file_path} not found"

    with open(file_path, "rb") as f:
        response = client.post(
            "/api/v1/resume/upload",
            files={"file": ("sample_developer_resume.docx", f, "application/vnd.openxmlformats-officedocument.wordprocessingml.document")}
        )

    print(f"Status: {response.status_code}")
    data = response.json()
    print("Report Score:", data.get("ats_report", {}).get("ats_score"))
    print("Email detected:", data.get("ats_report", {}).get("contact_info", {}).get("email"))
    assert response.status_code == 200
    assert data["ats_report"]["ats_score"] > 70
    assert data["ats_report"]["contact_info"]["email"] == "alex.morgan.dev@gmail.com"
    print("✓ Upload API test passed!")

def test_fresh_jobs_api():
    response = client.get("/api/v1/jobs/fresh?max_hours=48")
    assert response.status_code == 200
    data = response.json()
    print(f"Fresh jobs fetched: {data['count']}")
    assert data["count"] > 0
    print("✓ Fresh jobs API test passed!")

if __name__ == "__main__":
    test_api_upload_docx()
    test_fresh_jobs_api()
