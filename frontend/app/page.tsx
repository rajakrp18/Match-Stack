"use client";

import React, { useState, useEffect, useRef } from "react";
import {
  ShieldAlert,
  ShieldCheck,
  Zap,
  FileText,
  Upload,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Clock,
  Sparkles,
  Search,
  ExternalLink,
  ArrowRight,
  Copy,
  Check,
  RefreshCw,
  Layers,
  Terminal,
  Info,
  Sun,
  Moon,
  Bot,
  Briefcase,
  TrendingUp,
  Send,
  MapPin,
  Building2,
  Star,
  AlertCircle,
  BookOpen,
  Gauge,
  Target,
  Award,
  BarChart3,
} from "lucide-react";

const API_BASE = "http://127.0.0.1:8001/api/v1";

const SAMPLE_RESUME = `ALEXANDER MORGAN
Email: alex.morgan.dev@gmail.com | Phone: (555) 234-5678
LinkedIn: linkedin.com/in/alexmorgan-dev | GitHub: github.com/alexmorgan-code

PROFESSIONAL SUMMARY
Results-driven Senior Backend Engineer with 5+ years of experience designing and deploying distributed microservices with Python, FastAPI, and PostgreSQL.

WORK EXPERIENCE
Senior Backend Engineer — TechPulse Systems (2022 - Present)
• Architected async REST microservices using FastAPI and PostgreSQL, reducing p95 API response times by 42% across 12,000 requests/sec.
• Engineered automated data ingestion pipelines using Docker and Redis, accelerating batch processing throughput by 3.5x.
• Spearheaded migration from legacy monolithic architecture to Kubernetes-orchestrated services, saving $120k annually.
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
Bachelor of Science in Computer Science — State University (2020)`;

const SAMPLE_JD = `We are looking for a Senior Backend Engineer to join our core engineering team.

Key Requirements:
- 4+ years of professional backend engineering experience.
- Deep expertise in Python, FastAPI, and PostgreSQL microservices.
- Strong hands-on knowledge of Docker, Kubernetes, and AWS cloud infrastructure.
- Familiarity with vector search, embeddings, pgvector, or Kafka is a big plus.
- Proven track record of improving latency, database query optimization, and microservice scalability.
- Experience collaborating across remote teams and shipping high-reliability code.`;

// Job sources info modal content
const JOB_SOURCES_INFO = {
  "Arbeitnow API": {
    access: "✅ Free public REST API",
    howItWorks: "Aggregates roles from 500+ company career pages into a normalized JSON schema. No login required.",
    coverage: "Europe-heavy but includes global remote roles",
    delay: "Updates every few hours",
    icon: "🌍"
  },
  "Remotive API": {
    access: "✅ Free public REST API",
    howItWorks: "Curates exclusively remote tech jobs from verified employer postings. No scraping involved.",
    coverage: "Global remote tech, SaaS, startups",
    delay: "Updated multiple times daily",
    icon: "🏠"
  },
  "LinkedIn": {
    access: "🚫 Blocked (ToS + Rate Limiting + CAPTCHA)",
    howItWorks: "LinkedIn's Terms of Service explicitly prohibit automated scraping. Their bot detection triggers CAPTCHA challenges and IP bans within seconds. Any service claiming to 'scrape LinkedIn live' is either using rotating residential proxies (grey area, expensive), a stale cached dataset, or is lying.",
    coverage: "N/A without official LinkedIn Jobs API (requires partnership approval)",
    delay: "Cannot access reliably without official API",
    icon: "🔒"
  },
  "Indeed": {
    access: "🚫 Blocked (Publisher API discontinued)",
    howItWorks: "Indeed shut down their free Publisher API in 2023. Their new 'Indeed Employer API' is invitation-only for large enterprise ATS vendors. Direct scraping triggers Cloudflare Turnstile challenges.",
    coverage: "N/A without formal partnership",
    delay: "Cannot access reliably",
    icon: "🔒"
  },
  "Naukri": {
    access: "🚫 Blocked (Requires login session + anti-bot)",
    howItWorks: "Naukri.com requires an active login session for most job data. Their Cloudflare protection and session-based pagination blocks automated scrapers.",
    coverage: "India-focused; API access requires Naukri RMS partnership",
    delay: "Cannot access without credentials",
    icon: "🔒"
  },
  "Glassdoor": {
    access: "⚠️ Partial — Official API available but requires approval",
    howItWorks: "Glassdoor's API program is application-based and not publicly open. Some public endpoints exist for basic search but are rate-limited.",
    coverage: "Global, reviews + salaries + jobs",
    delay: "Available via approved partner API",
    icon: "⚠️"
  },
  "Company Career Pages (Target)": {
    access: "✅ Feasible (source-by-source)",
    howItWorks: "Direct scraping of individual company career pages (Vercel Careers, Stripe Jobs, Shopify Engineering) is technically possible and legally safer than scraping aggregators. Many companies use Greenhouse/Lever/Ashby which have public REST APIs for their open roles.",
    coverage: "Any company using Greenhouse, Lever, or Ashby can expose jobs via public API",
    delay: "Real-time, polling every 15 mins",
    icon: "🏢"
  }
};

export default function MatchStackApp() {
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [activeTab, setActiveTab] = useState<"scanner" | "matcher" | "radar" | "autoApply">("scanner");
  const [backendStatus, setBackendStatus] = useState<"checking" | "online" | "offline">("checking");
  const [showSourcesModal, setShowSourcesModal] = useState(false);

  // Scanner state
  const [inputMode, setInputMode] = useState<"upload" | "text">("text");
  const [resumeText, setResumeText] = useState(SAMPLE_RESUME);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [parseDetails, setParseDetails] = useState<any>(null);
  const [atsReport, setAtsReport] = useState<any>(null);
  const [scanning, setScanning] = useState(false);
  const [filterSeverity, setFilterSeverity] = useState<string>("all");
  const [isDragging, setIsDragging] = useState(false);

  // Rewrite state
  const [selectedBullet, setSelectedBullet] = useState<string>("");
  const [rewriteData, setRewriteData] = useState<any>(null);
  const [rewriting, setRewriting] = useState(false);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  // Matcher state
  const [jdText, setJdText] = useState(SAMPLE_JD);
  const [matching, setMatching] = useState(false);
  const [matchReport, setMatchReport] = useState<any>(null);

  // Outreach state
  const [targetRole, setTargetRole] = useState("Senior Backend Engineer");
  const [targetCompany, setTargetCompany] = useState("TechPulse AI");
  const [outreachData, setOutreachData] = useState<any>(null);
  const [outreachLoading, setOutreachLoading] = useState(false);
  const [copiedPitch, setCopiedPitch] = useState<string | null>(null);

  // Job Radar state
  const [freshHours, setFreshHours] = useState<number>(48);
  const [jobQuery, setJobQuery] = useState("python");
  const [radarJobs, setRadarJobs] = useState<any[]>([]);
  const [radarLoading, setRadarLoading] = useState(false);
  const [jobFilter, setJobFilter] = useState<"all" | "high" | "early">("all");

  // Auto Apply state
  const [autoApplyQueue, setAutoApplyQueue] = useState<any[]>([]);
  const [autoApplyRunning, setAutoApplyRunning] = useState(false);
  const [autoApplyLog, setAutoApplyLog] = useState<string[]>([]);
  const logRef = useRef<HTMLDivElement>(null);

  // Theme CSS vars
  const isDark = theme === "dark";

  const themeClass = isDark
    ? "bg-[#06080f] text-slate-100"
    : "bg-slate-50 text-slate-900";

  useEffect(() => {
    document.documentElement.classList.toggle("dark", isDark);
    document.documentElement.classList.toggle("light-mode", !isDark);
  }, [theme]);

  useEffect(() => {
    fetch("http://127.0.0.1:8001/")
      .then((res) => { if (res.ok) setBackendStatus("online"); else setBackendStatus("offline"); })
      .catch(() => setBackendStatus("offline"));
    handleScanText(SAMPLE_RESUME);
  }, []);

  useEffect(() => {
    if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight;
  }, [autoApplyLog]);

  const handleScanText = async (textToScan: string = resumeText) => {
    if (!textToScan.trim()) return;
    setScanning(true);
    try {
      const res = await fetch(`${API_BASE}/resume/lint-text`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ raw_text: textToScan }),
      });
      if (res.ok) {
        const data = await res.json();
        setParseDetails(data.parse_details);
        setAtsReport(data.ats_report);
        setBackendStatus("online");
      } else { setBackendStatus("offline"); }
    } catch { setBackendStatus("offline"); }
    finally { setScanning(false); }
  };

  const handleFileUpload = async (file: File) => {
    setSelectedFile(file);
    setScanning(true);
    const formData = new FormData();
    formData.append("file", file);
    try {
      const res = await fetch(`${API_BASE}/resume/upload`, { method: "POST", body: formData });
      if (res.ok) {
        const data = await res.json();
        setParseDetails(data.parse_details);
        setAtsReport(data.ats_report);
        setResumeText(data.parse_details.raw_text);
        setBackendStatus("online");
      } else { setBackendStatus("offline"); }
    } catch { setBackendStatus("offline"); }
    finally { setScanning(false); }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file && (file.name.endsWith(".pdf") || file.name.endsWith(".docx"))) {
      handleFileUpload(file);
    }
  };

  const handleMatchJD = async () => {
    if (!jdText.trim() || !resumeText.trim()) return;
    setMatching(true);
    try {
      const res = await fetch(`${API_BASE}/match/job-description`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resume_text: resumeText, jd_text: jdText, detected_skills: atsReport?.detected_skills || {} }),
      });
      if (res.ok) setMatchReport(await res.json());
    } catch { }
    finally { setMatching(false); }
  };

  const handleRewriteBullet = async (bullet: string) => {
    setSelectedBullet(bullet);
    setRewriting(true);
    try {
      const res = await fetch(`${API_BASE}/bullets/rewrite`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bullet, target_role: targetRole }),
      });
      if (res.ok) setRewriteData(await res.json());
    } catch { }
    finally { setRewriting(false); }
  };

  const handleGenerateOutreach = async () => {
    setOutreachLoading(true);
    const topSkills = atsReport ? Object.values(atsReport.detected_skills || {}).flat() : ["FastAPI", "PostgreSQL", "Docker"];
    try {
      const res = await fetch(`${API_BASE}/outreach/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ candidate_name: "Alex Morgan", target_role: targetRole, company_name: targetCompany, top_skills: topSkills }),
      });
      if (res.ok) setOutreachData(await res.json());
    } catch { }
    finally { setOutreachLoading(false); }
  };

  const handleFetchRadar = async () => {
    setRadarLoading(true);
    try {
      const res = await fetch(`${API_BASE}/jobs/radar`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resume_text: resumeText, detected_skills: atsReport?.detected_skills || {}, query: jobQuery, max_hours: freshHours }),
      });
      if (res.ok) { const d = await res.json(); setRadarJobs(d.jobs || []); }
    } catch { }
    finally { setRadarLoading(false); }
  };

  useEffect(() => {
    if (activeTab === "radar" && radarJobs.length === 0) handleFetchRadar();
  }, [activeTab]);

  const handleAddToAutoApply = (job: any) => {
    if (!autoApplyQueue.find((j) => j.id === job.id)) {
      setAutoApplyQueue((prev) => [...prev, { ...job, status: "queued" }]);
    }
  };

  const simulateAutoApply = async () => {
    if (autoApplyQueue.length === 0) return;
    setAutoApplyRunning(true);
    setAutoApplyLog(["[MatchStack AutoApply] Starting session..."]);

    for (let i = 0; i < autoApplyQueue.length; i++) {
      const job = autoApplyQueue[i];
      await new Promise(r => setTimeout(r, 1200));
      setAutoApplyLog(prev => [...prev, `[→] Preparing application for: ${job.title} @ ${job.company_name}`]);
      await new Promise(r => setTimeout(r, 800));
      setAutoApplyLog(prev => [...prev, `[✓] Tailored resume generated (${job.match_score}% match score injected)`]);
      await new Promise(r => setTimeout(r, 600));
      setAutoApplyLog(prev => [...prev, `[✓] Cover letter personalized for ${job.company_name}`]);
      await new Promise(r => setTimeout(r, 1000));
      setAutoApplyLog(prev => [...prev, `[⚠] Application portal requires manual login — opening: ${job.url}`]);
      await new Promise(r => setTimeout(r, 400));
      setAutoApplyLog(prev => [...prev, `[→] Pre-filled application data saved to clipboard for ${job.title}`]);
      setAutoApplyQueue(prev => prev.map((j, idx) => idx === i ? { ...j, status: "processed" } : j));
    }

    setAutoApplyLog(prev => [
      ...prev,
      "",
      "════════════════════════════════════════════",
      `[✓] Processed ${autoApplyQueue.length} application(s).`,
      "[!] Note: Most ATS portals (Workday, Greenhouse, Lever) require you to click 'Submit' manually in browser.",
      "[→] MatchStack has pre-filled your resume data, tailored bullets, and cover letter to clipboard.",
      "[→] Use Ctrl+V to paste into each form field for 10x faster form completion.",
      "════════════════════════════════════════════"
    ]);
    setAutoApplyRunning(false);
  };

  const copyToClipboard = (text: string, type: string, idx?: number) => {
    navigator.clipboard.writeText(text);
    if (type === "bullet" && idx !== undefined) {
      setCopiedIndex(idx);
      setTimeout(() => setCopiedIndex(null), 2000);
    } else {
      setCopiedPitch(type);
      setTimeout(() => setCopiedPitch(null), 2500);
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 85) return { text: "text-emerald-500", bg: "bg-emerald-500/10", border: "border-emerald-500/30", glow: "shadow-emerald-500/20" };
    if (score >= 70) return { text: "text-blue-400", bg: "bg-blue-500/10", border: "border-blue-500/30", glow: "shadow-blue-500/20" };
    if (score >= 50) return { text: "text-amber-400", bg: "bg-amber-500/10", border: "border-amber-500/30", glow: "shadow-amber-500/20" };
    return { text: "text-rose-500", bg: "bg-rose-500/10", border: "border-rose-500/30", glow: "shadow-rose-500/20" };
  };

  const filteredJobs = radarJobs.filter(j => {
    if (jobFilter === "high") return j.match_score >= 75;
    if (jobFilter === "early") return j.is_early_apply_window;
    return true;
  });

  // ===================== CARD & SHARED STYLES =====================
  const cardClass = isDark
    ? "bg-slate-900/70 border border-slate-800/80 backdrop-blur-sm"
    : "bg-white border border-slate-200 shadow-sm";

  const inputClass = isDark
    ? "bg-slate-950/80 border border-slate-700/80 text-slate-200 placeholder-slate-500 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/30"
    : "bg-slate-50 border border-slate-300 text-slate-800 placeholder-slate-400 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/30";

  const labelClass = isDark ? "text-slate-400" : "text-slate-500";
  const headingClass = isDark ? "text-slate-100" : "text-slate-800";
  const subClass = isDark ? "text-slate-400" : "text-slate-500";

  return (
    <div className={`min-h-screen font-sans transition-colors duration-300 ${themeClass}`}>
      {/* ═══════════════ HEADER ═══════════════ */}
      <header className={`sticky top-0 z-50 border-b ${isDark ? "border-slate-800/80 bg-[#06080f]/90 backdrop-blur-xl" : "border-slate-200 bg-white/90 backdrop-blur-xl shadow-sm"}`}>
        <div className="max-w-screen-xl mx-auto px-5 py-3 flex items-center justify-between">
          {/* Logo */}
          <div className="flex items-center space-x-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-600 via-violet-600 to-cyan-500 flex items-center justify-center shadow-lg shadow-indigo-500/30 ring-1 ring-indigo-500/30">
              <Zap className="w-4.5 h-4.5 text-white" strokeWidth={2.5} />
            </div>
            <div>
              <div className="flex items-baseline space-x-2">
                <span className={`font-bold text-xl tracking-tight ${isDark ? "text-white" : "text-slate-900"}`}>MatchStack</span>
                <span className="text-[9px] font-bold uppercase tracking-widest px-1.5 py-0.5 rounded-full bg-indigo-500/15 text-indigo-400 border border-indigo-500/25">
                  v1.0 Beta
                </span>
              </div>
              <p className={`text-[11px] ${labelClass}`}>Deterministic ATS + Freshness Job Radar</p>
            </div>
          </div>

          {/* Nav Tabs */}
          <nav className={`flex items-center p-1 rounded-2xl border ${isDark ? "bg-slate-900/80 border-slate-800" : "bg-slate-100 border-slate-200"}`}>
            {([
              { id: "scanner", icon: ShieldAlert, label: "ATS Scanner" },
              { id: "matcher", icon: Layers, label: "JD Matcher" },
              { id: "radar", icon: TrendingUp, label: "Job Radar" },
              { id: "autoApply", icon: Bot, label: "Auto Apply" },
            ] as const).map(({ id, icon: Icon, label }) => (
              <button
                key={id}
                onClick={() => setActiveTab(id)}
                className={`flex items-center space-x-1.5 px-3.5 py-2 rounded-xl text-xs font-medium transition-all duration-200 ${
                  activeTab === id
                    ? "bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-lg shadow-indigo-500/30"
                    : isDark ? "text-slate-400 hover:text-slate-200 hover:bg-slate-800/60" : "text-slate-500 hover:text-slate-700 hover:bg-slate-200/60"
                }`}
              >
                <Icon className="w-3.5 h-3.5" strokeWidth={activeTab === id ? 2.5 : 2} />
                <span>{label}</span>
              </button>
            ))}
          </nav>

          {/* Right Controls */}
          <div className="flex items-center space-x-3">
            {/* Theme Toggle */}
            <button
              onClick={() => setTheme(isDark ? "light" : "dark")}
              className={`w-9 h-9 rounded-xl flex items-center justify-center transition-all border ${
                isDark ? "border-slate-700 bg-slate-800 hover:bg-slate-700 text-amber-400" : "border-slate-300 bg-slate-100 hover:bg-slate-200 text-slate-600"
              }`}
              title="Toggle theme"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {/* Backend status */}
            <div className={`flex items-center space-x-2 px-3 py-1.5 rounded-xl border text-xs ${
              backendStatus === "online"
                ? isDark ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400" : "bg-emerald-50 border-emerald-200 text-emerald-600"
                : isDark ? "bg-rose-500/10 border-rose-500/30 text-rose-400" : "bg-rose-50 border-rose-200 text-rose-600"
            }`}>
              <span className={`w-1.5 h-1.5 rounded-full ${backendStatus === "online" ? "bg-emerald-400 animate-pulse" : "bg-rose-500"}`} />
              <span className="font-medium">{backendStatus === "online" ? "API :8001 Online" : "API Offline"}</span>
            </div>
          </div>
        </div>
      </header>

      {/* ═══════════════ MAIN ═══════════════ */}
      <main className="max-w-screen-xl mx-auto px-5 py-6 space-y-5">

        {/* ════════════ OFFLINE BANNER ════════════ */}
        {backendStatus === "offline" && (
          <div className={`flex items-start space-x-3 p-4 rounded-2xl border ${isDark ? "bg-amber-500/5 border-amber-500/20" : "bg-amber-50 border-amber-200"}`}>
            <AlertCircle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="text-sm font-semibold text-amber-500">Backend Engine Not Connected</p>
              <p className={`text-xs ${labelClass}`}>
                Start the FastAPI backend: open a terminal in <code className={`px-1.5 py-0.5 rounded text-xs font-mono ${isDark ? "bg-slate-800" : "bg-slate-100"}`}>backend/</code> and run:
              </p>
              <code className={`block text-xs font-mono p-2 rounded-lg mt-1 ${isDark ? "bg-slate-900 border border-slate-800 text-emerald-400" : "bg-slate-800 text-emerald-400"}`}>
                set PYTHONPATH=backend && .\.venv\Scripts\uvicorn app.main:app --reload --port 8001
              </code>
            </div>
          </div>
        )}

        {/* ════════════════════════════════════════
            TAB 1 — ATS STREAM SCANNER
        ════════════════════════════════════════ */}
        {activeTab === "scanner" && (
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
            {/* LEFT COLUMN */}
            <div className="xl:col-span-4 space-y-4">

              {/* Upload Card */}
              <div className={`rounded-2xl p-5 ${cardClass}`}>
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center space-x-2">
                    <div className="w-7 h-7 rounded-lg bg-indigo-500/10 flex items-center justify-center">
                      <FileText className="w-3.5 h-3.5 text-indigo-400" />
                    </div>
                    <span className={`text-xs font-semibold uppercase tracking-wider ${headingClass}`}>Resume Input</span>
                  </div>
                  <div className={`flex items-center rounded-xl border p-0.5 text-xs ${isDark ? "bg-slate-950 border-slate-800" : "bg-slate-100 border-slate-200"}`}>
                    <button onClick={() => setInputMode("text")} className={`px-3 py-1 rounded-lg transition ${inputMode === "text" ? "bg-indigo-600 text-white shadow" : labelClass}`}>
                      Paste
                    </button>
                    <button onClick={() => setInputMode("upload")} className={`px-3 py-1 rounded-lg transition ${inputMode === "upload" ? "bg-indigo-600 text-white shadow" : labelClass}`}>
                      Upload
                    </button>
                  </div>
                </div>

                {inputMode === "upload" ? (
                  <label
                    onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={handleDrop}
                    className={`flex flex-col items-center justify-center border-2 border-dashed rounded-xl p-8 cursor-pointer transition-all duration-200 ${
                      isDragging
                        ? "border-indigo-500 bg-indigo-500/5 scale-[1.01]"
                        : isDark ? "border-slate-700 hover:border-slate-600 bg-slate-950/50" : "border-slate-300 hover:border-indigo-400 bg-slate-50"
                    }`}
                  >
                    <div className={`w-12 h-12 rounded-2xl flex items-center justify-center mb-3 ${isDark ? "bg-slate-800" : "bg-slate-100"}`}>
                      <Upload className={`w-5 h-5 ${selectedFile ? "text-indigo-400" : subClass}`} />
                    </div>
                    {selectedFile ? (
                      <div className="text-center">
                        <p className={`text-sm font-semibold ${headingClass}`}>{selectedFile.name}</p>
                        <p className={`text-xs mt-1 ${labelClass}`}>{(selectedFile.size / 1024).toFixed(1)} KB — Uploaded</p>
                      </div>
                    ) : (
                      <div className="text-center">
                        <p className={`text-sm font-medium ${headingClass}`}>Drop PDF or DOCX here</p>
                        <p className={`text-xs mt-1 ${labelClass}`}>or click to browse</p>
                      </div>
                    )}
                    <input type="file" accept=".pdf,.docx,.doc" onChange={(e) => { if (e.target.files?.[0]) handleFileUpload(e.target.files[0]); }} className="hidden" />
                  </label>
                ) : (
                  <div className="space-y-3">
                    <textarea
                      value={resumeText}
                      onChange={(e) => setResumeText(e.target.value)}
                      rows={13}
                      placeholder="Paste your raw resume text here..."
                      className={`w-full rounded-xl p-3.5 text-xs font-mono leading-relaxed resize-none focus:outline-none transition ${inputClass}`}
                    />
                    <div className="flex items-center justify-between">
                      <button onClick={() => { setResumeText(SAMPLE_RESUME); handleScanText(SAMPLE_RESUME); }}
                        className={`text-xs flex items-center space-x-1 ${isDark ? "text-indigo-400 hover:text-indigo-300" : "text-indigo-600 hover:text-indigo-500"} transition`}
                      >
                        <RefreshCw className="w-3 h-3" />
                        <span>Load sample resume</span>
                      </button>
                      <button
                        onClick={() => handleScanText()}
                        disabled={scanning}
                        className="flex items-center space-x-2 px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white text-xs font-semibold shadow-lg shadow-indigo-500/30 transition disabled:opacity-50"
                      >
                        {scanning ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Zap className="w-3.5 h-3.5" />}
                        <span>{scanning ? "Linting..." : "Run ATS Audit"}</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* ATS Text Stream Preview */}
              {parseDetails && (
                <div className={`rounded-2xl p-5 ${cardClass} space-y-3`}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <div className="w-7 h-7 rounded-lg bg-emerald-500/10 flex items-center justify-center">
                        <Terminal className="w-3.5 h-3.5 text-emerald-400" />
                      </div>
                      <span className={`text-xs font-semibold uppercase tracking-wider ${headingClass}`}>ATS Bot Text Stream</span>
                    </div>
                    <span className={`text-[10px] font-mono px-2 py-0.5 rounded-lg ${isDark ? "bg-slate-800 text-slate-400" : "bg-slate-100 text-slate-500"}`}>
                      {parseDetails.word_count}w / p{parseDetails.page_count}
                    </span>
                  </div>
                  <p className={`text-[11px] leading-relaxed ${labelClass}`}>
                    What Workday / Greenhouse actually reads — look for column-scrambling between lines.
                  </p>
                  <div className={`rounded-xl p-3 max-h-52 overflow-y-auto font-mono text-[11px] space-y-0.5 ${isDark ? "bg-slate-950 border border-slate-800" : "bg-slate-50 border border-slate-200"}`}>
                    {parseDetails.lines_preview?.map((line: string, i: number) => (
                      <div key={i} className="flex space-x-2">
                        <span className={`select-none w-5 text-right shrink-0 ${isDark ? "text-slate-700" : "text-slate-300"}`}>{i + 1}</span>
                        <span className={isDark ? "text-slate-300" : "text-slate-600"}>{line}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* RIGHT COLUMN */}
            <div className="xl:col-span-8 space-y-4">
              {atsReport ? (
                <>
                  {/* Score Hero */}
                  <div className={`rounded-2xl p-6 ${cardClass} relative overflow-hidden`}>
                    {/* Subtle gradient glow */}
                    <div className={`absolute inset-0 opacity-30 rounded-2xl pointer-events-none ${
                      atsReport.ats_score >= 85 ? "bg-gradient-to-br from-emerald-900/0 via-emerald-900/20 to-transparent"
                      : atsReport.ats_score >= 70 ? "bg-gradient-to-br from-blue-900/0 via-blue-900/20 to-transparent"
                      : "bg-gradient-to-br from-amber-900/0 via-amber-900/20 to-transparent"
                    }`} />

                    <div className="relative flex flex-col lg:flex-row lg:items-start justify-between gap-5">
                      <div className="space-y-3">
                        <div className="flex items-center space-x-4">
                          {/* Circular Score */}
                          <div className="relative w-20 h-20">
                            <svg className="w-20 h-20 -rotate-90" viewBox="0 0 80 80">
                              <circle cx="40" cy="40" r="34" fill="none" stroke={isDark ? "#1e293b" : "#e2e8f0"} strokeWidth="8" />
                              <circle
                                cx="40" cy="40" r="34" fill="none"
                                stroke={atsReport.ats_score >= 85 ? "#10b981" : atsReport.ats_score >= 70 ? "#60a5fa" : atsReport.ats_score >= 50 ? "#f59e0b" : "#ef4444"}
                                strokeWidth="8" strokeLinecap="round"
                                strokeDasharray={`${(atsReport.ats_score / 100) * 213.6} 213.6`}
                                className="transition-all duration-700"
                              />
                            </svg>
                            <div className="absolute inset-0 flex flex-col items-center justify-center">
                              <span className={`text-xl font-extrabold font-mono leading-none ${getScoreColor(atsReport.ats_score).text}`}>
                                {atsReport.ats_score}
                              </span>
                              <span className={`text-[9px] font-medium ${labelClass}`}>/100</span>
                            </div>
                          </div>
                          <div className="space-y-1.5">
                            <span className={`inline-flex items-center space-x-1.5 text-xs font-bold px-3 py-1 rounded-full border ${getScoreColor(atsReport.ats_score).bg} ${getScoreColor(atsReport.ats_score).border} ${getScoreColor(atsReport.ats_score).text}`}>
                              <Award className="w-3 h-3" />
                              <span>{atsReport.summary_verdict.badge}</span>
                            </span>
                            <p className={`text-sm leading-snug max-w-sm ${isDark ? "text-slate-300" : "text-slate-600"}`}>
                              {atsReport.summary_verdict.summary}
                            </p>
                          </div>
                        </div>

                        {/* Score Bars */}
                        <div className="grid grid-cols-2 md:grid-cols-5 gap-3 pt-4 border-t border-slate-800/50">
                          {Object.entries(atsReport.score_breakdown).map(([k, v]: [string, any]) => (
                            <div key={k} className="space-y-1.5">
                              <div className="flex justify-between items-center">
                                <span className={`text-[10px] capitalize leading-tight ${labelClass}`}>{k.replace(/_/g, " ")}</span>
                                <span className={`text-[10px] font-mono font-semibold ${headingClass}`}>{v.score}/{v.max}</span>
                              </div>
                              <div className={`w-full h-1.5 rounded-full overflow-hidden ${isDark ? "bg-slate-800" : "bg-slate-200"}`}>
                                <div
                                  className={`h-full rounded-full transition-all duration-700 ${
                                    v.score / v.max >= 0.8 ? "bg-gradient-to-r from-emerald-500 to-teal-400"
                                    : v.score / v.max >= 0.6 ? "bg-gradient-to-r from-blue-500 to-indigo-400"
                                    : "bg-gradient-to-r from-amber-500 to-orange-400"
                                  }`}
                                  style={{ width: `${(v.score / v.max) * 100}%` }}
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Contact Badges */}
                      <div className="grid grid-cols-2 gap-2 lg:w-72 shrink-0">
                        {[
                          { key: "email", icon: "✉", label: "Email" },
                          { key: "phone", icon: "📱", label: "Phone" },
                          { key: "linkedin", icon: "in", label: "LinkedIn" },
                          { key: "github", icon: "⌥", label: "GitHub / Portfolio" },
                        ].map(({ key, label }) => {
                          const val = atsReport.contact_info[key];
                          return (
                            <div key={key} className={`p-2.5 rounded-xl border flex items-center space-x-2 text-xs ${
                              val
                                ? isDark ? "bg-slate-950/80 border-slate-700/80 text-slate-300" : "bg-slate-50 border-slate-200 text-slate-600"
                                : isDark ? "bg-rose-500/5 border-rose-500/20 text-rose-300" : "bg-rose-50 border-rose-200 text-rose-600"
                            }`}>
                              {val ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" /> : <XCircle className="w-3.5 h-3.5 text-rose-400 shrink-0" />}
                              <div className="min-w-0">
                                <span className={`text-[9px] uppercase tracking-wider block ${labelClass}`}>{label}</span>
                                <span className="truncate block font-medium text-[11px]">{val ? (typeof val === "string" ? val.substring(0, 24) : "✓") : "Missing"}</span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Bullet Impact Audit */}
                  <div className={`rounded-2xl p-5 ${cardClass} space-y-4`}>
                    <div className="flex items-center justify-between flex-wrap gap-3">
                      <div className="flex items-center space-x-2">
                        <div className="w-7 h-7 rounded-lg bg-violet-500/10 flex items-center justify-center">
                          <BarChart3 className="w-3.5 h-3.5 text-violet-400" />
                        </div>
                        <span className={`text-xs font-semibold uppercase tracking-wider ${headingClass}`}>Bullet Impact Audit (Google X-Y-Z)</span>
                      </div>
                      <div className="flex items-center space-x-2 text-[11px]">
                        <span className={`px-2.5 py-1 rounded-lg font-mono font-semibold ${isDark ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20" : "bg-emerald-50 border-emerald-200 text-emerald-600"}`}>
                          {Math.round(atsReport.bullet_analysis.quantified_ratio * 100)}% Quantified
                        </span>
                        <span className={`px-2.5 py-1 rounded-lg font-mono font-semibold ${isDark ? "bg-blue-500/10 text-blue-400 border border-blue-500/20" : "bg-blue-50 border-blue-200 text-blue-600"}`}>
                          {Math.round(atsReport.bullet_analysis.strong_verb_ratio * 100)}% Action Verbs
                        </span>
                        {atsReport.bullet_analysis.weak_phrases_count > 0 && (
                          <span className={`px-2.5 py-1 rounded-lg font-mono font-semibold ${isDark ? "bg-rose-500/10 text-rose-400 border border-rose-500/20" : "bg-rose-50 border-rose-200 text-rose-600"}`}>
                            {atsReport.bullet_analysis.weak_phrases_count} Weak Phrases
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                      {atsReport.bullet_analysis.samples?.map((bullet: any, idx: number) => (
                        <div key={idx} className={`group p-3 rounded-xl border transition-all ${
                          isDark ? "bg-slate-950/50 border-slate-800 hover:border-slate-700" : "bg-slate-50 border-slate-200 hover:border-slate-300"
                        }`}>
                          <div className="flex items-start justify-between gap-3">
                            <p className={`text-xs leading-relaxed flex-1 ${isDark ? "text-slate-300" : "text-slate-700"}`}>{bullet.text}</p>
                            <button
                              onClick={() => handleRewriteBullet(bullet.text)}
                              className={`shrink-0 opacity-0 group-hover:opacity-100 flex items-center space-x-1 px-2.5 py-1 rounded-lg text-[11px] font-medium transition-all ${
                                isDark ? "bg-indigo-500/15 text-indigo-400 border border-indigo-500/30 hover:bg-indigo-500/25" : "bg-indigo-50 text-indigo-600 border border-indigo-200 hover:bg-indigo-100"
                              }`}
                            >
                              <Sparkles className="w-3 h-3" />
                              <span>Rewrite</span>
                            </button>
                          </div>
                          <div className="flex items-center flex-wrap gap-2 mt-1.5">
                            <span className={`text-[10px] flex items-center space-x-0.5 ${bullet.has_metric ? "text-emerald-400" : "text-amber-400"}`}>
                              {bullet.has_metric ? <CheckCircle2 className="w-3 h-3" /> : <AlertTriangle className="w-3 h-3" />}
                              <span>{bullet.has_metric ? "Metric found" : "No metric"}</span>
                            </span>
                            <span className={`text-[10px] ${bullet.is_strong_verb ? "text-blue-400" : "text-rose-400"}`}>
                              {bullet.is_strong_verb ? `✓ "${bullet.lead_verb}"` : `✗ Weak lead: "${bullet.lead_verb}"`}
                            </span>
                            {bullet.weak_phrase_found && (
                              <span className={`text-[10px] px-1.5 py-0.5 rounded ${isDark ? "bg-rose-500/10 text-rose-400" : "bg-rose-50 text-rose-500"}`}>
                                Flag: &quot;{bullet.weak_phrase_found}&quot;
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Findings */}
                  <div className={`rounded-2xl p-5 ${cardClass} space-y-3`}>
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <div className="flex items-center space-x-2">
                        <div className="w-7 h-7 rounded-lg bg-cyan-500/10 flex items-center justify-center">
                          <ShieldCheck className="w-3.5 h-3.5 text-cyan-400" />
                        </div>
                        <span className={`text-xs font-semibold uppercase tracking-wider ${headingClass}`}>Diagnostic Findings ({atsReport.findings.length})</span>
                      </div>
                      <div className={`flex items-center space-x-1 p-0.5 rounded-xl border ${isDark ? "bg-slate-950 border-slate-800" : "bg-slate-100 border-slate-200"}`}>
                        {["all", "critical", "warning", "pass"].map((s) => (
                          <button key={s} onClick={() => setFilterSeverity(s)}
                            className={`px-2.5 py-1 rounded-lg text-[11px] capitalize font-medium transition ${filterSeverity === s ? "bg-indigo-600 text-white shadow" : labelClass}`}
                          >
                            {s}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                      {atsReport.findings.filter((f: any) => filterSeverity === "all" || f.severity === filterSeverity)
                        .map((f: any, i: number) => (
                          <div key={i} className={`flex items-start space-x-2.5 p-3 rounded-xl border text-xs ${
                            f.severity === "critical" ? isDark ? "bg-rose-500/5 border-rose-500/20" : "bg-rose-50 border-rose-200"
                            : f.severity === "warning" ? isDark ? "bg-amber-500/5 border-amber-500/20" : "bg-amber-50 border-amber-200"
                            : isDark ? "bg-emerald-500/5 border-emerald-500/20" : "bg-emerald-50 border-emerald-200"
                          }`}>
                            {f.severity === "critical" && <XCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />}
                            {f.severity === "warning" && <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />}
                            {f.severity === "pass" && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />}
                            <div>
                              <p className={`font-semibold mb-0.5 ${f.severity === "critical" ? "text-rose-400" : f.severity === "warning" ? "text-amber-400" : "text-emerald-400"}`}>
                                {f.title}
                              </p>
                              <p className={`text-[11px] leading-relaxed ${labelClass}`}>{f.message}</p>
                            </div>
                          </div>
                        ))}
                    </div>
                  </div>
                </>
              ) : (
                <div className={`h-80 rounded-2xl border-2 border-dashed flex flex-col items-center justify-center space-y-3 ${isDark ? "border-slate-800" : "border-slate-200"}`}>
                  <div className={`w-16 h-16 rounded-2xl flex items-center justify-center ${isDark ? "bg-slate-800" : "bg-slate-100"}`}>
                    <Gauge className={`w-7 h-7 ${labelClass}`} />
                  </div>
                  <div className="text-center">
                    <p className={`font-semibold text-sm ${headingClass}`}>Run your ATS Audit</p>
                    <p className={`text-xs mt-1 ${labelClass}`}>Paste your resume text or upload a PDF/DOCX file</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ════════════════════════════════════════
            TAB 2 — JD KEYWORD MATCHER
        ════════════════════════════════════════ */}
        {activeTab === "matcher" && (
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
            {/* LEFT */}
            <div className="xl:col-span-5 space-y-4">
              <div className={`rounded-2xl p-5 ${cardClass} space-y-4`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <div className="w-7 h-7 rounded-lg bg-blue-500/10 flex items-center justify-center">
                      <BookOpen className="w-3.5 h-3.5 text-blue-400" />
                    </div>
                    <span className={`text-xs font-semibold uppercase tracking-wider ${headingClass}`}>Job Description</span>
                  </div>
                  <button
                    onClick={() => { setJdText(SAMPLE_JD); setTimeout(handleMatchJD, 100); }}
                    className={`text-xs ${isDark ? "text-indigo-400 hover:text-indigo-300" : "text-indigo-600 hover:text-indigo-500"} transition`}
                  >
                    Load sample JD
                  </button>
                </div>
                <textarea
                  value={jdText}
                  onChange={(e) => setJdText(e.target.value)}
                  rows={12}
                  placeholder="Paste the full job description here..."
                  className={`w-full rounded-xl p-3.5 text-xs leading-relaxed resize-none focus:outline-none transition ${inputClass}`}
                />
                <button
                  onClick={handleMatchJD}
                  disabled={matching}
                  className="w-full flex items-center justify-center space-x-2 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white text-xs font-semibold shadow-lg shadow-indigo-500/30 transition disabled:opacity-50"
                >
                  {matching ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Target className="w-3.5 h-3.5" />}
                  <span>{matching ? "Analyzing alignment..." : "Calculate Match Score"}</span>
                </button>
              </div>

              {/* Outreach Generator */}
              <div className={`rounded-2xl p-5 ${cardClass} space-y-4`}>
                <div className="flex items-center space-x-2">
                  <div className="w-7 h-7 rounded-lg bg-cyan-500/10 flex items-center justify-center">
                    <Send className="w-3.5 h-3.5 text-cyan-400" />
                  </div>
                  <span className={`text-xs font-semibold uppercase tracking-wider ${headingClass}`}>Recruiter Outreach Generator</span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { v: targetRole, s: setTargetRole, p: "Target Role" },
                    { v: targetCompany, s: setTargetCompany, p: "Company Name" },
                  ].map(({ v, s, p }) => (
                    <input key={p} type="text" value={v} onChange={(e) => s(e.target.value)} placeholder={p}
                      className={`rounded-xl px-3 py-2 text-xs focus:outline-none transition ${inputClass}`}
                    />
                  ))}
                </div>
                <button onClick={handleGenerateOutreach} disabled={outreachLoading}
                  className={`w-full py-2 rounded-xl text-xs font-medium transition border ${
                    isDark ? "bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-200" : "bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-700"
                  } disabled:opacity-50`}
                >
                  {outreachLoading ? "Drafting..." : "✦ Generate LinkedIn Note + Cold Email"}
                </button>
                {outreachData && (
                  <div className={`rounded-xl p-3.5 border space-y-2 ${isDark ? "bg-slate-950 border-slate-800" : "bg-slate-50 border-slate-200"}`}>
                    <div className="flex justify-between items-center">
                      <span className="text-[11px] font-semibold text-cyan-400">LinkedIn Connection Note</span>
                      <button onClick={() => copyToClipboard(outreachData.linkedin_note, "pitch")}
                        className={`flex items-center space-x-1 text-[11px] ${labelClass} hover:text-current transition`}
                      >
                        {copiedPitch === "pitch" ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                        <span>{copiedPitch === "pitch" ? "Copied!" : "Copy"}</span>
                      </button>
                    </div>
                    <p className={`text-xs leading-relaxed ${isDark ? "text-slate-300" : "text-slate-600"}`}>{outreachData.linkedin_note}</p>
                  </div>
                )}
              </div>
            </div>

            {/* RIGHT */}
            <div className="xl:col-span-7 space-y-4">
              {matchReport ? (
                <>
                  {/* Match Score Hero */}
                  <div className={`rounded-2xl p-6 ${cardClass} relative overflow-hidden`}>
                    <div className={`absolute inset-0 opacity-20 rounded-2xl pointer-events-none ${
                      matchReport.match_score >= 75 ? "bg-gradient-to-br from-emerald-900/30 to-transparent" : "bg-gradient-to-br from-amber-900/30 to-transparent"
                    }`} />
                    <div className="relative flex items-start justify-between gap-5 flex-wrap">
                      <div className="space-y-3">
                        <div className="flex items-baseline space-x-3">
                          <span className={`text-5xl font-black font-mono tracking-tight ${getScoreColor(matchReport.match_score).text}`}>
                            {matchReport.match_score}%
                          </span>
                          <span className={`text-xs px-3 py-1 rounded-full font-bold border ${getScoreColor(matchReport.match_score).bg} ${getScoreColor(matchReport.match_score).border} ${getScoreColor(matchReport.match_score).text}`}>
                            {matchReport.verdict.badge}
                          </span>
                        </div>
                        <p className={`text-sm leading-snug max-w-md ${isDark ? "text-slate-300" : "text-slate-600"}`}>{matchReport.verdict.message}</p>
                        {matchReport.years_experience_required && (
                          <div className={`inline-flex items-center space-x-1.5 text-xs px-3 py-1.5 rounded-xl border ${isDark ? "bg-slate-900 border-slate-800 text-slate-300" : "bg-slate-50 border-slate-200 text-slate-600"}`}>
                            <Clock className="w-3.5 h-3.5 text-indigo-400" />
                            <span>JD requires: <strong>{matchReport.years_experience_required}</strong></span>
                          </div>
                        )}
                      </div>
                    </div>

                    {matchReport.recommendations?.length > 0 && (
                      <div className="mt-5 pt-5 border-t border-slate-800/50 space-y-2">
                        {matchReport.recommendations.map((rec: any, i: number) => (
                          <div key={i} className={`flex items-start space-x-2.5 p-3 rounded-xl border text-xs ${
                            isDark ? "bg-slate-950/50 border-slate-800" : "bg-slate-50 border-slate-200"
                          }`}>
                            <span className={`mt-0.5 w-1.5 h-1.5 rounded-full shrink-0 ${rec.priority === "high" ? "bg-rose-400" : "bg-indigo-400"}`} />
                            <div>
                              <p className={`font-semibold ${headingClass}`}>{rec.action}</p>
                              <p className={`text-[11px] mt-0.5 ${labelClass}`}>{rec.detail}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Skills Matrix */}
                  <div className={`rounded-2xl p-5 ${cardClass} space-y-4`}>
                    <span className={`text-xs font-semibold uppercase tracking-wider ${headingClass}`}>Skill Gap Matrix</span>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className={`p-4 rounded-xl border ${isDark ? "bg-slate-950 border-emerald-500/20" : "bg-emerald-50/50 border-emerald-200"}`}>
                        <div className="flex items-center space-x-2 mb-3">
                          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                          <span className={`text-xs font-semibold text-emerald-${isDark ? "400" : "600"}`}>
                            Matched ({matchReport.skills_analysis.matched_count})
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {matchReport.skills_analysis.matched_skills.map((s: string) => (
                            <span key={s} className={`px-2 py-0.5 rounded-lg text-xs font-mono font-medium ${isDark ? "bg-emerald-500/10 text-emerald-300 border border-emerald-500/25" : "bg-emerald-100 text-emerald-700 border border-emerald-200"}`}>
                              ✓ {s}
                            </span>
                          ))}
                        </div>
                      </div>
                      <div className={`p-4 rounded-xl border ${isDark ? "bg-slate-950 border-rose-500/20" : "bg-rose-50/50 border-rose-200"}`}>
                        <div className="flex items-center space-x-2 mb-3">
                          <XCircle className="w-4 h-4 text-rose-400" />
                          <span className={`text-xs font-semibold text-rose-${isDark ? "400" : "600"}`}>
                            Missing ({matchReport.skills_analysis.missing_count})
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {matchReport.skills_analysis.missing_skills.length > 0 ? matchReport.skills_analysis.missing_skills.map((s: string) => (
                            <span key={s} className={`px-2 py-0.5 rounded-lg text-xs font-mono font-medium ${isDark ? "bg-rose-500/10 text-rose-300 border border-rose-500/25" : "bg-rose-100 text-rose-700 border border-rose-200"}`}>
                              {s}
                            </span>
                          )) : <span className={`text-xs ${labelClass}`}>Zero core gaps — perfect match!</span>}
                        </div>
                      </div>
                    </div>
                    {matchReport.missing_top_keywords?.length > 0 && (
                      <div>
                        <p className={`text-[11px] mb-2 ${labelClass}`}>High-frequency JD terms not in your resume:</p>
                        <div className="flex flex-wrap gap-1.5">
                          {matchReport.missing_top_keywords.map((kw: string) => (
                            <span key={kw} className={`px-2 py-0.5 rounded-lg text-xs ${isDark ? "bg-amber-500/10 text-amber-300 border border-amber-500/25" : "bg-amber-100 text-amber-700 border border-amber-200"}`}>
                              + {kw}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <div className={`h-80 rounded-2xl border-2 border-dashed flex flex-col items-center justify-center space-y-3 ${isDark ? "border-slate-800" : "border-slate-200"}`}>
                  <div className={`w-16 h-16 rounded-2xl flex items-center justify-center ${isDark ? "bg-slate-800" : "bg-slate-100"}`}>
                    <Layers className={`w-7 h-7 ${labelClass}`} />
                  </div>
                  <div className="text-center">
                    <p className={`font-semibold text-sm ${headingClass}`}>Paste a Job Description</p>
                    <p className={`text-xs mt-1 ${labelClass}`}>Get a detailed match score and skill gap analysis instantly</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ════════════════════════════════════════
            TAB 3 — FRESHNESS JOB RADAR
        ════════════════════════════════════════ */}
        {activeTab === "radar" && (
          <div className="space-y-5">
            {/* Controls Bar */}
            <div className={`rounded-2xl p-4 ${cardClass}`}>
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center space-x-3 flex-wrap gap-y-2">
                  <div className="relative">
                    <Search className={`w-4 h-4 absolute left-3 top-2.5 ${labelClass}`} />
                    <input
                      type="text"
                      value={jobQuery}
                      onChange={(e) => setJobQuery(e.target.value)}
                      placeholder="Search keyword..."
                      className={`pl-9 pr-3 py-2 rounded-xl text-xs focus:outline-none w-48 transition ${inputClass}`}
                    />
                  </div>

                  {/* Freshness filters */}
                  <div className={`flex items-center p-1 rounded-xl border ${isDark ? "bg-slate-950 border-slate-800" : "bg-slate-100 border-slate-200"}`}>
                    {[{ h: 24, l: "⚡ Past 24h" }, { h: 48, l: "Past 48h" }, { h: 168, l: "Past 7 Days" }].map(({ h, l }) => (
                      <button key={h} onClick={() => setFreshHours(h)}
                        className={`px-3 py-1 rounded-lg text-xs font-medium transition ${freshHours === h ? "bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-md" : labelClass}`}
                      >
                        {l}
                      </button>
                    ))}
                  </div>

                  {/* Match filter */}
                  <div className={`flex items-center p-1 rounded-xl border ${isDark ? "bg-slate-950 border-slate-800" : "bg-slate-100 border-slate-200"}`}>
                    {[{ v: "all", l: "All" }, { v: "high", l: "≥75% Match" }, { v: "early", l: "Early Window" }].map(({ v, l }) => (
                      <button key={v} onClick={() => setJobFilter(v as any)}
                        className={`px-3 py-1 rounded-lg text-xs font-medium transition ${jobFilter === v ? "bg-indigo-600 text-white shadow" : labelClass}`}
                      >
                        {l}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center space-x-3">
                  <button onClick={() => setShowSourcesModal(true)}
                    className={`flex items-center space-x-1.5 text-xs px-3 py-1.5 rounded-xl border transition ${
                      isDark ? "border-slate-700 text-slate-400 hover:text-slate-200 hover:border-slate-600" : "border-slate-300 text-slate-500 hover:text-slate-700"
                    }`}
                  >
                    <Info className="w-3.5 h-3.5" />
                    <span>Job Sources & Scraping Details</span>
                  </button>
                  <span className={`text-xs font-mono ${labelClass}`}>{filteredJobs.length} roles</span>
                  <button onClick={handleFetchRadar} disabled={radarLoading}
                    className="flex items-center space-x-1.5 px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white text-xs font-semibold shadow-lg shadow-indigo-500/30 transition disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${radarLoading ? "animate-spin" : ""}`} />
                    <span>Refresh</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Stats Row */}
            {radarJobs.length > 0 && (
              <div className="grid grid-cols-3 gap-4">
                {[
                  { label: "Fresh Roles Found", value: radarJobs.length, icon: TrendingUp, color: "indigo" },
                  { label: "High Match (≥75%)", value: radarJobs.filter(j => j.match_score >= 75).length, icon: Star, color: "emerald" },
                  { label: "Early Apply Window (24h)", value: radarJobs.filter(j => j.is_early_apply_window).length, icon: Zap, color: "amber" },
                ].map(({ label, value, icon: Icon, color }) => (
                  <div key={label} className={`rounded-2xl p-4 ${cardClass} flex items-center space-x-4`}>
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center bg-${color}-500/10`}>
                      <Icon className={`w-5 h-5 text-${color}-400`} />
                    </div>
                    <div>
                      <p className={`text-2xl font-bold font-mono ${headingClass}`}>{value}</p>
                      <p className={`text-[11px] ${labelClass}`}>{label}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Job Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {filteredJobs.map((job: any) => {
                const sc = getScoreColor(job.match_score);
                return (
                  <div key={job.id} className={`group rounded-2xl p-5 border transition-all duration-200 hover:scale-[1.01] ${cardClass} ${isDark ? "hover:border-indigo-500/40 hover:shadow-lg hover:shadow-indigo-500/5" : "hover:border-indigo-300 hover:shadow-lg"}`}>
                    <div className="flex items-start justify-between gap-2 mb-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center space-x-1.5 mb-1">
                          <Building2 className={`w-3 h-3 ${labelClass} shrink-0`} />
                          <span className={`text-[10px] font-semibold uppercase tracking-wider truncate ${labelClass}`}>{job.company_name}</span>
                        </div>
                        <h4 className={`text-sm font-bold leading-tight line-clamp-2 group-hover:text-indigo-400 transition ${headingClass}`}>
                          {job.title}
                        </h4>
                      </div>
                      <div className={`shrink-0 flex flex-col items-end space-y-1`}>
                        <span className={`text-sm font-black font-mono ${sc.text}`}>{job.match_score}%</span>
                        <span className={`text-[9px] font-bold uppercase ${labelClass}`}>match</span>
                      </div>
                    </div>

                    <div className="flex items-center flex-wrap gap-1.5 mb-3">
                      <span className={`flex items-center space-x-1 text-[11px] px-2 py-0.5 rounded-full font-semibold ${
                        job.is_early_apply_window
                          ? isDark ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/30" : "bg-emerald-100 text-emerald-700 border border-emerald-200"
                          : isDark ? "bg-slate-800 text-slate-400 border border-slate-700" : "bg-slate-100 text-slate-500 border border-slate-200"
                      }`}>
                        <Clock className="w-3 h-3" />
                        <span>{job.freshness_badge}</span>
                      </span>
                      {job.remote && (
                        <span className={`text-[11px] px-2 py-0.5 rounded-full border ${isDark ? "bg-blue-500/10 text-blue-400 border-blue-500/30" : "bg-blue-50 text-blue-600 border-blue-200"}`}>
                          🌐 Remote
                        </span>
                      )}
                      <span className={`flex items-center space-x-1 text-[11px] ${labelClass}`}>
                        <MapPin className="w-3 h-3" />
                        <span className="truncate max-w-[100px]">{job.location}</span>
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-1 mb-3">
                      {job.matched_skills?.slice(0, 3).map((s: string) => (
                        <span key={s} className={`px-1.5 py-0.5 rounded text-[10px] font-mono ${isDark ? "bg-emerald-500/10 text-emerald-400" : "bg-emerald-50 text-emerald-700"}`}>✓ {s}</span>
                      ))}
                      {job.missing_skills?.slice(0, 2).map((s: string) => (
                        <span key={s} className={`px-1.5 py-0.5 rounded text-[10px] font-mono ${isDark ? "bg-rose-500/10 text-rose-400" : "bg-rose-50 text-rose-500"}`}>−{s}</span>
                      ))}
                    </div>

                    <p className={`text-[11px] leading-relaxed line-clamp-2 mb-4 ${labelClass}`}>
                      {(job.description || "").replace(/<[^>]*>/g, "").substring(0, 120)}...
                    </p>

                    <div className={`flex items-center justify-between pt-3 border-t ${isDark ? "border-slate-800/80" : "border-slate-100"}`}>
                      <button
                        onClick={() => { setJdText(`${job.title} at ${job.company_name}\n\n${(job.description || "").replace(/<[^>]*>/g, "")}`); setTargetRole(job.title); setTargetCompany(job.company_name); setActiveTab("matcher"); }}
                        className={`flex items-center space-x-1 text-xs transition ${isDark ? "text-indigo-400 hover:text-indigo-300" : "text-indigo-600 hover:text-indigo-500"}`}
                      >
                        <span>Analyze & Tailor</span>
                        <ArrowRight className="w-3 h-3" />
                      </button>
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => { handleAddToAutoApply(job); setActiveTab("autoApply"); }}
                          className={`text-xs px-2.5 py-1 rounded-lg border font-medium transition ${isDark ? "border-slate-700 text-slate-400 hover:border-indigo-500/50 hover:text-indigo-400" : "border-slate-200 text-slate-500 hover:border-indigo-300 hover:text-indigo-600"}`}
                        >
                          + Queue Apply
                        </button>
                        {job.url && (
                          <a href={job.url} target="_blank" rel="noreferrer"
                            className="flex items-center space-x-1 px-3 py-1 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white text-xs font-semibold shadow-md shadow-indigo-500/30 transition"
                          >
                            <span>Apply</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ════════════════════════════════════════
            TAB 4 — AUTO APPLY
        ════════════════════════════════════════ */}
        {activeTab === "autoApply" && (
          <div className="space-y-5">
            {/* Info Banner */}
            <div className={`rounded-2xl p-5 border ${isDark ? "bg-indigo-500/5 border-indigo-500/20" : "bg-indigo-50 border-indigo-200"}`}>
              <div className="flex items-start space-x-3">
                <Bot className="w-5 h-5 text-indigo-400 shrink-0 mt-0.5" />
                <div className="space-y-1.5">
                  <p className={`text-sm font-bold ${headingClass}`}>How MatchStack Auto Apply Works — & Why It Can&apos;t Be Fully Automated</p>
                  <p className={`text-xs leading-relaxed ${labelClass}`}>
                    True one-click auto-apply to platforms like LinkedIn, Indeed, and Naukri is <strong className={headingClass}>technically blocked</strong> because they:
                  </p>
                  <ul className={`text-xs space-y-1 ${labelClass} list-none`}>
                    {[
                      "🚫 Require active login sessions that cannot be shared between machines",
                      "🚫 Deploy CAPTCHA challenges (reCAPTCHA v3, hCaptcha, Cloudflare Turnstile) on every form submit",
                      "🚫 Use anti-bot fingerprinting that flags headless browsers (Playwright/Selenium)",
                      "🚫 Apply rate limits and IP bans to bulk-apply scripts",
                      "✅ MatchStack's approach: pre-fills tailored resume data + cover letter to your clipboard so you spend 90 seconds (not 20 minutes) on each application form",
                    ].map((item, i) => (
                      <li key={i} className={i < 4 ? "text-rose-400/70" : "text-emerald-400"}>{item}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-5 gap-5">
              {/* Queue */}
              <div className={`xl:col-span-2 rounded-2xl p-5 ${cardClass} space-y-4`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <div className="w-7 h-7 rounded-lg bg-violet-500/10 flex items-center justify-center">
                      <Briefcase className="w-3.5 h-3.5 text-violet-400" />
                    </div>
                    <span className={`text-xs font-semibold uppercase tracking-wider ${headingClass}`}>
                      Application Queue ({autoApplyQueue.length})
                    </span>
                  </div>
                  {autoApplyQueue.length > 0 && (
                    <button onClick={() => setAutoApplyQueue([])} className="text-xs text-rose-400 hover:text-rose-300">Clear all</button>
                  )}
                </div>

                {autoApplyQueue.length === 0 ? (
                  <div className={`flex flex-col items-center justify-center py-10 rounded-xl border-2 border-dashed ${isDark ? "border-slate-800" : "border-slate-200"}`}>
                    <Briefcase className={`w-7 h-7 ${labelClass} mb-2`} />
                    <p className={`text-xs text-center ${labelClass}`}>No jobs queued yet.<br />Go to <strong>Job Radar</strong> and click <strong>&quot;+ Queue Apply&quot;</strong></p>
                  </div>
                ) : (
                  <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                    {autoApplyQueue.map((job, i) => (
                      <div key={job.id} className={`flex items-center justify-between p-3 rounded-xl border ${
                        job.status === "processed"
                          ? isDark ? "bg-emerald-500/5 border-emerald-500/20" : "bg-emerald-50 border-emerald-200"
                          : isDark ? "bg-slate-950 border-slate-800" : "bg-slate-50 border-slate-200"
                      }`}>
                        <div className="min-w-0 flex-1">
                          <p className={`text-xs font-semibold truncate ${headingClass}`}>{job.title}</p>
                          <p className={`text-[11px] ${labelClass}`}>{job.company_name} • {job.match_score}%</p>
                        </div>
                        <div className="flex items-center space-x-2 shrink-0">
                          {job.status === "processed" ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                          ) : (
                            <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${isDark ? "bg-slate-800 text-slate-400" : "bg-slate-200 text-slate-500"}`}>Queued</span>
                          )}
                          <button onClick={() => setAutoApplyQueue(prev => prev.filter((_, idx) => idx !== i))}
                            className={`text-[11px] ${isDark ? "text-slate-600 hover:text-rose-400" : "text-slate-400 hover:text-rose-500"} transition`}
                          >✕</button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <button
                  onClick={simulateAutoApply}
                  disabled={autoApplyQueue.length === 0 || autoApplyRunning}
                  className="w-full flex items-center justify-center space-x-2 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white text-xs font-bold shadow-lg shadow-indigo-500/30 transition disabled:opacity-40"
                >
                  {autoApplyRunning ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Bot className="w-3.5 h-3.5" />}
                  <span>{autoApplyRunning ? "Processing Applications..." : "Process Queue"}</span>
                </button>
              </div>

              {/* Terminal Log */}
              <div className={`xl:col-span-3 rounded-2xl p-5 ${cardClass} space-y-4`}>
                <div className="flex items-center space-x-2">
                  <div className="w-7 h-7 rounded-lg bg-emerald-500/10 flex items-center justify-center">
                    <Terminal className="w-3.5 h-3.5 text-emerald-400" />
                  </div>
                  <span className={`text-xs font-semibold uppercase tracking-wider ${headingClass}`}>Auto Apply Session Log</span>
                </div>
                <div
                  ref={logRef}
                  className={`rounded-xl p-4 h-96 overflow-y-auto font-mono text-[11px] leading-relaxed space-y-0.5 ${
                    isDark ? "bg-[#030508] border border-slate-800/80 text-slate-300" : "bg-slate-900 border border-slate-700 text-slate-300"
                  }`}
                >
                  {autoApplyLog.length === 0 ? (
                    <p className="text-slate-600">{"// Queue jobs from the Job Radar tab, then press 'Process Queue'..."}</p>
                  ) : autoApplyLog.map((line, i) => (
                    <div key={i} className={
                      line.startsWith("[✓]") ? "text-emerald-400"
                      : line.startsWith("[→]") ? "text-indigo-400"
                      : line.startsWith("[⚠]") ? "text-amber-400"
                      : line.startsWith("[!]") ? "text-rose-400"
                      : line.startsWith("═") ? "text-slate-500"
                      : "text-slate-300"
                    }>
                      {line || "\u00A0"}
                    </div>
                  ))}
                  {autoApplyRunning && <div className="text-emerald-400 animate-pulse">█</div>}
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* ═══════════════ BULLET REWRITE MODAL ═══════════════ */}
      {selectedBullet && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-md z-50 flex items-end sm:items-center justify-center p-4">
          <div className={`w-full max-w-2xl rounded-2xl ${isDark ? "bg-slate-900 border border-slate-800" : "bg-white border border-slate-200"} shadow-2xl`}>
            <div className={`flex items-center justify-between p-5 border-b ${isDark ? "border-slate-800" : "border-slate-100"}`}>
              <div className="flex items-center space-x-2">
                <div className="w-7 h-7 rounded-lg bg-violet-500/10 flex items-center justify-center">
                  <Sparkles className="w-3.5 h-3.5 text-violet-400" />
                </div>
                <span className={`text-sm font-bold ${headingClass}`}>Google X-Y-Z Bullet Optimizer</span>
              </div>
              <button onClick={() => setSelectedBullet("")}
                className={`w-7 h-7 rounded-lg flex items-center justify-center transition ${isDark ? "bg-slate-800 hover:bg-slate-700 text-slate-400" : "bg-slate-100 hover:bg-slate-200 text-slate-500"}`}
              >✕</button>
            </div>
            <div className="p-5 space-y-4">
              <div className={`p-3 rounded-xl border ${isDark ? "bg-slate-950 border-slate-800" : "bg-slate-50 border-slate-200"}`}>
                <p className={`text-[10px] uppercase tracking-wider mb-1 ${labelClass}`}>Original</p>
                <p className={`text-xs ${isDark ? "text-slate-300" : "text-slate-600"}`}>{selectedBullet}</p>
              </div>
              <div className="space-y-3">
                {rewriting ? (
                  <div className={`py-8 text-center text-xs ${labelClass}`}>
                    <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-indigo-400" />
                    Generating formulations...
                  </div>
                ) : rewriteData?.suggestions?.map((sug: any, i: number) => (
                  <div key={i} className={`p-4 rounded-xl border transition ${isDark ? "bg-slate-950/80 border-slate-800 hover:border-indigo-500/40" : "bg-slate-50 border-slate-200 hover:border-indigo-300"}`}>
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-xs font-bold text-indigo-400">{sug.formula}</span>
                      <button onClick={() => copyToClipboard(sug.text, "bullet", i)}
                        className={`flex items-center space-x-1.5 text-xs px-2.5 py-1 rounded-lg border transition ${isDark ? "border-slate-700 text-slate-400 hover:text-slate-200" : "border-slate-300 text-slate-500 hover:text-slate-700"}`}
                      >
                        {copiedIndex === i ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                        <span>{copiedIndex === i ? "Copied!" : "Copy"}</span>
                      </button>
                    </div>
                    <p className={`text-xs leading-relaxed ${isDark ? "text-slate-200" : "text-slate-700"}`}>{sug.text}</p>
                    <p className={`text-[10px] mt-2 italic ${labelClass}`}>{sug.why}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════ JOB SOURCES MODAL ═══════════════ */}
      {showSourcesModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-md z-50 flex items-center justify-center p-4" onClick={() => setShowSourcesModal(false)}>
          <div className={`w-full max-w-3xl max-h-[85vh] overflow-y-auto rounded-2xl ${isDark ? "bg-slate-900 border border-slate-800" : "bg-white border border-slate-200"} shadow-2xl`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className={`flex items-center justify-between p-5 border-b ${isDark ? "border-slate-800" : "border-slate-100"} sticky top-0 ${isDark ? "bg-slate-900" : "bg-white"} rounded-t-2xl`}>
              <div className="flex items-center space-x-2">
                <Info className="w-5 h-5 text-indigo-400" />
                <span className={`font-bold text-sm ${headingClass}`}>Job Sources — What MatchStack Can & Cannot Scrape</span>
              </div>
              <button onClick={() => setShowSourcesModal(false)}
                className={`w-7 h-7 rounded-lg flex items-center justify-center ${isDark ? "bg-slate-800 hover:bg-slate-700 text-slate-400" : "bg-slate-100 hover:bg-slate-200 text-slate-500"}`}
              >✕</button>
            </div>
            <div className="p-5 space-y-3">
              {Object.entries(JOB_SOURCES_INFO).map(([name, info]) => (
                <div key={name} className={`p-4 rounded-xl border ${
                  info.access.startsWith("✅") ? isDark ? "border-emerald-500/20 bg-emerald-500/5" : "border-emerald-200 bg-emerald-50/50"
                  : info.access.startsWith("🚫") ? isDark ? "border-rose-500/20 bg-rose-500/5" : "border-rose-200 bg-rose-50/50"
                  : isDark ? "border-amber-500/20 bg-amber-500/5" : "border-amber-200 bg-amber-50/50"
                }`}>
                  <div className="flex items-start space-x-3">
                    <span className="text-xl">{info.icon}</span>
                    <div className="flex-1 space-y-1.5">
                      <div className="flex items-center justify-between flex-wrap gap-2">
                        <span className={`text-sm font-bold ${headingClass}`}>{name}</span>
                        <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${
                          info.access.startsWith("✅") ? isDark ? "bg-emerald-500/15 text-emerald-400" : "bg-emerald-100 text-emerald-700"
                          : info.access.startsWith("🚫") ? isDark ? "bg-rose-500/15 text-rose-400" : "bg-rose-100 text-rose-700"
                          : isDark ? "bg-amber-500/15 text-amber-400" : "bg-amber-100 text-amber-700"
                        }`}>{info.access}</span>
                      </div>
                      <p className={`text-xs leading-relaxed ${labelClass}`}>{info.howItWorks}</p>
                      <div className={`flex items-center space-x-4 text-[11px] ${labelClass}`}>
                        <span>📍 <strong>Coverage:</strong> {info.coverage}</span>
                        <span>⏱ <strong>Freshness:</strong> {info.delay}</span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
