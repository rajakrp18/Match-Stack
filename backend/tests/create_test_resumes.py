import docx
import os

def create_sample_docx():
    os.makedirs("test_files", exist_ok=True)
    doc = docx.Document()
    
    # Title & Contact
    doc.add_heading("ALEXANDER MORGAN", level=0)
    p_contact = doc.add_paragraph()
    p_contact.add_run("alex.morgan.dev@gmail.com | (555) 234-5678 | ")
    p_contact.add_run("https://linkedin.com/in/alexmorgan-dev | https://github.com/alexmorgan-code")
    
    # Summary
    doc.add_heading("PROFESSIONAL SUMMARY", level=1)
    doc.add_paragraph(
        "Experienced Backend Engineer specializing in Python, FastAPI, and PostgreSQL microservice architectures."
    )
    
    # Experience
    doc.add_heading("WORK EXPERIENCE", level=1)
    p1 = doc.add_paragraph()
    p1.add_run("Senior Backend Engineer — TechPulse Systems (2022 - Present)").bold = True
    doc.add_paragraph("Architected async REST APIs using FastAPI and PostgreSQL, reducing p95 latency by 42% across 12,000 rps.", style='List Bullet')
    doc.add_paragraph("Engineered automated data ingestion pipelines using Docker and Redis, accelerating throughput by 3.5x.", style='List Bullet')
    doc.add_paragraph("Spearheaded migration from monolithic codebase to Kubernetes services, saving $120k annually.", style='List Bullet')
    doc.add_paragraph("Responsible for helping junior engineers with pull request reviews and bug triage.", style='List Bullet')
    
    p2 = doc.add_paragraph()
    p2.add_run("Software Engineer — CloudSphere Labs (2020 - 2022)").bold = True
    doc.add_paragraph("Optimized PostgreSQL database queries, reducing average query latency from 450ms to 45ms.", style='List Bullet')
    doc.add_paragraph("Built automated CI/CD pipelines with GitHub Actions, cutting release cycle time by 60%.", style='List Bullet')
    
    # Skills
    doc.add_heading("TECHNICAL SKILLS", level=1)
    doc.add_paragraph("Languages & Frameworks: Python, FastAPI, Django, TypeScript, React, Next.js")
    doc.add_paragraph("Databases & Cloud: PostgreSQL, Redis, Docker, Kubernetes, AWS, CI/CD, Git")
    
    # Education
    doc.add_heading("EDUCATION", level=1)
    doc.add_paragraph("B.S. in Computer Science — State University (2020)")
    
    out_path = os.path.join("test_files", "sample_developer_resume.docx")
    doc.save(out_path)
    print(f"Sample DOCX created at {out_path}")

if __name__ == "__main__":
    create_sample_docx()
