"""
Strict ATS constants, dictionaries, and regex patterns based on enterprise
ATS parsers (Workday, Greenhouse, Lever, Taleo, iCIMS).
"""

# Standard ATS Section Titles and their accepted aliases
STANDARD_SECTIONS = {
    "contact": ["contact", "contact information", "personal details", "personal info"],
    "summary": ["summary", "professional summary", "executive summary", "profile", "about me", "overview"],
    "experience": [
        "experience", "work experience", "professional experience", 
        "employment history", "work history", "career history"
    ],
    "education": ["education", "academic background", "qualifications", "academic history"],
    "skills": ["skills", "technical skills", "core competencies", "technologies", "tech stack", "tools & technologies"],
    "projects": ["projects", "personal projects", "selected projects", "technical projects", "open source"],
    "certifications": ["certifications", "licenses & certifications", "certificates", "credentials"]
}

# Non-standard / dangerous headers that often get scrambled or discarded by ATS
UNRECOMMENDED_HEADERS = [
    "who i am", "my journey", "what i do", "passions", "hobbies", 
    "affiliations", "strengths", "superpowers", "trivia", "accolades", "milestones"
]

# Action verbs grouped by category (Engineering, Leadership, Optimization, Delivery)
STRONG_ACTION_VERBS = {
    "architected", "engineered", "developed", "designed", "implemented", "deployed",
    "scaled", "optimized", "refactored", "automated", "built", "spearheaded",
    "reduced", "increased", "accelerated", "eliminated", "delivered", "orchestrated",
    "migrated", "configured", "integrated", "benchmarked", "profiled", "centralized",
    "streamlined", "standardized", "championed", "mentored", "directed", "authored",
    "formulated", "debugged", "resolved", "consolidated", "containerized", "provisioned"
}

# Weak, passive or generic phrases that degrade resume impact
WEAK_PHRASES = [
    "responsible for", "helped with", "assisted with", "assisted in", "worked on",
    "participated in", "handled", "involved in", "duties included", "tasked with",
    "familiar with", "exposure to", "knowledge of", "attempted to", "tried to",
    "supported team with", "dealt with"
]

# Common tech skills dictionary for normalization and extraction
TECH_SKILLS_DICTIONARY = {
    # Backend & Languages
    "python": ["python", "python3"],
    "fastapi": ["fastapi"],
    "django": ["django", "django rest framework", "drf"],
    "flask": ["flask"],
    "golang": ["go", "golang"],
    "rust": ["rust"],
    "java": ["java", "spring", "spring boot"],
    "c++": ["c++", "cpp"],
    "c#": ["c#", "csharp", ".net", "dotnet"],
    "node.js": ["node.js", "nodejs", "node"],
    "typescript": ["typescript", "ts"],
    "javascript": ["javascript", "js", "es6"],
    
    # Frontend
    "react": ["react", "react.js", "reactjs"],
    "next.js": ["next.js", "nextjs", "next"],
    "vue": ["vue", "vue.js", "vuejs"],
    "angular": ["angular"],
    "tailwind css": ["tailwind", "tailwindcss", "tailwind css"],
    "html5": ["html", "html5"],
    "css3": ["css", "css3"],
    
    # Databases & Caching
    "postgresql": ["postgresql", "postgres", "psql"],
    "mysql": ["mysql"],
    "mongodb": ["mongodb", "mongo"],
    "redis": ["redis"],
    "sqlite": ["sqlite"],
    "elasticsearch": ["elasticsearch", "elastic search"],
    "pgvector": ["pgvector"],
    
    # Cloud, DevOps & Infrastructure
    "docker": ["docker", "dockerfile", "docker-compose"],
    "kubernetes": ["kubernetes", "k8s"],
    "aws": ["aws", "amazon web services", "ec2", "s3", "lambda", "ecs"],
    "gcp": ["gcp", "google cloud", "google cloud platform"],
    "azure": ["azure", "microsoft azure"],
    "terraform": ["terraform"],
    "ci/cd": ["ci/cd", "github actions", "gitlab ci", "jenkins"],
    "linux": ["linux", "ubuntu", "bash", "shell scripting"],
    "git": ["git", "github", "gitlab"],
    
    # Architecture & Concepts
    "microservices": ["microservices", "microservice architecture"],
    "rest api": ["rest", "restful", "rest api", "rest apis"],
    "graphql": ["graphql"],
    "grpc": ["grpc"],
    "message queues": ["kafka", "rabbitmq", "celery", "sqs"],
    "system design": ["system design", "distributed systems", "high availability"],
    
    # AI & Data
    "llm": ["llm", "llms", "large language models", "rag", "langchain", "llamaindex"],
    "embeddings": ["embeddings", "vector search", "vector database", "chromadb", "pinecone", "qdrant"],
    "machine learning": ["machine learning", "ml", "deep learning", "pytorch", "tensorflow", "scikit-learn"]
}

# Regex for Quantifiable Metrics (percentages, numbers, dollars, latency, scales)
METRIC_PATTERNS = [
    r"\b\d+([.,]\d+)?\s*%",                                       # 45%, 3.5%, 100%
    r"\$\s*\d+([.,]\d+)?\s*(k|m|b|million|billion|thousand)?\b",  # $150k, $2.5M
    r"\b\d+\+?\s*(x|times)\b",                                     # 10x, 3 times
    r"\b\d+([.,]\d+)?\s*(ms|s|sec|seconds|minutes|hours)\b",      # 150ms, 2s
    r"\b\d{1,3}(,\d{3})+\+?\b",                                    # 10,000+, 1,000,000
    r"\b\d+\+?\s*(users|requests|rps|tps|queries|customers|qps|subjects|endpoints|apis|services|sources|tenants|modules|domains|runs)\b", # 5000 users, 20+ subjects, 18 modular APIs
    r"\b(reduced|increased|accelerated|improved|boosted|cut|saving|saved)\s+(by\s+)?\d+([.,]\d+)?\b",
    r"\b\d+\+\b",                                                  # 20+, 100+, 50+
    r"\bp[0-2]\b",                                                 # P0, P1, P2 priority
    r"\b(0[–-]100%|99\.9%|100%)\b"                                 # uptime and scoring ranges
]

# Contact Info Regex
EMAIL_REGEX = r"[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+"
PHONE_REGEX = r"(\+?\d{1,3}[-.\s]?)?(\(?\d{3}\)?[-.\s]?)?\d{3}[-.\s]?\d{4}"
LINKEDIN_REGEX = r"(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/([a-zA-Z0-9_-]+)"
GITHUB_REGEX = r"(?:https?:\/\/)?(?:www\.)?github\.com\/([a-zA-Z0-9_-]+)"
PORTFOLIO_REGEX = r"https?:\/\/(?:www\.)?([a-zA-Z0-9.-]+\.[a-zA-Z]{2,})(\/[^\s]*)?"
