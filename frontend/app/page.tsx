"use client";

import React, { useState, useEffect } from "react";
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
  Sun,
  Moon,
  Briefcase,
  TrendingUp,
  Send,
  Star,
  BookOpen,
  Gauge,
  Target,
  Award,
  BarChart3,
  Maximize2,
  Minimize2,
  Link as LinkIcon,
  Trash2,
  CheckSquare,
  Download,
  PenTool
} from "lucide-react";

const API_BASE = "http://127.0.0.1:8001/api/v1";

const SAMPLE_RESUME = `ALEXANDER MORGAN
Email: alex.morgan.dev@gmail.com | Phone: (555) 234-5678
LinkedIn: https://linkedin.com/in/alexmorgan-dev | GitHub: https://github.com/alexmorgan-code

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
Bachelor of Science in Computer Science — State University (2020)`;

const SAMPLE_JD = `We are looking for a Senior Backend Engineer to join our core engineering team.

Key Requirements:
- 4+ years of professional backend engineering experience.
- Deep expertise in Python, FastAPI, and PostgreSQL microservices.
- Strong hands-on knowledge of Docker, Kubernetes, and AWS cloud infrastructure.
- Familiarity with vector search, embeddings, pgvector, or Kafka is a big plus.
- Proven track record of improving latency, database query optimization, and microservice scalability.
- Experience collaborating across remote teams and shipping high-reliability code.`;

interface AppliedJob {
  id: string;
  title: string;
  company_name: string;
  match_score: number;
  url: string;
  status: "Saved" | "Applied" | "Interview" | "Offer";
  date: string;
}

export default function MatchStackApp() {
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [activeTab, setActiveTab] = useState<"scanner" | "matcher" | "coverLetter" | "radar" | "tracker">("scanner");
  const [backendStatus, setBackendStatus] = useState<"checking" | "online" | "offline">("checking");

  // Scanner state
  const [inputMode, setInputMode] = useState<"upload" | "text">("text");
  const [resumeText, setResumeText] = useState(SAMPLE_RESUME);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [parseDetails, setParseDetails] = useState<any>(null);
  const [atsReport, setAtsReport] = useState<any>(null);
  const [scanning, setScanning] = useState(false);
  const [filterSeverity, setFilterSeverity] = useState<string>("all");
  const [isDragging, setIsDragging] = useState(false);
  const [isStreamExpanded, setIsStreamExpanded] = useState(false);
  const [streamViewMode, setStreamViewMode] = useState<"text" | "links">("text");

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
  const [candidateName, setCandidateName] = useState("Raj Poddar");
  const [targetRole, setTargetRole] = useState("Software Engineer");
  const [targetCompany, setTargetCompany] = useState("Cloudflare");
  const [outreachData, setOutreachData] = useState<any>(null);
  const [outreachLoading, setOutreachLoading] = useState(false);
  const [copiedPitch, setCopiedPitch] = useState<string | null>(null);

  // Cover Letter state
  const [coverLetterTone, setCoverLetterTone] = useState<"technical" | "concise" | "startup">("technical");
  const [coverLetterText, setCoverLetterText] = useState<string>("");
  const [coverLetterSubject, setCoverLetterSubject] = useState<string>("");
  const [generatingLetter, setGeneratingLetter] = useState(false);
  const [copiedLetter, setCopiedLetter] = useState(false);
  const [copiedSubject, setCopiedSubject] = useState(false);

  // Job Radar state
  const [freshHours, setFreshHours] = useState<number>(48);
  const [jobQuery, setJobQuery] = useState("python");
  const [radarJobs, setRadarJobs] = useState<any[]>([]);
  const [radarLoading, setRadarLoading] = useState(false);
  const [jobFilter, setJobFilter] = useState<"all" | "high" | "early">("all");

  // Application Tracker state
  const [appliedJobs, setAppliedJobs] = useState<AppliedJob[]>([]);

  const isDark = theme === "dark";

  // Check backend health & initial scan
  useEffect(() => {
    fetch("http://127.0.0.1:8001/")
      .then((res) => {
        if (res.ok) setBackendStatus("online");
        else setBackendStatus("offline");
      })
      .catch(() => setBackendStatus("offline"));

    handleScanText(SAMPLE_RESUME);

    // Load tracker from local storage if available
    const saved = localStorage.getItem("matchstack_applied_jobs");
    if (saved) {
      try {
        setAppliedJobs(JSON.parse(saved));
      } catch (e) {}
    } else {
      setAppliedJobs([
        {
          id: "seed-1",
          title: "Backend Engineer (FastAPI & Cloud)",
          company_name: "Cloudflare",
          match_score: 92,
          url: "https://boards.greenhouse.io/cloudflare",
          status: "Applied",
          date: new Date().toLocaleDateString()
        },
        {
          id: "seed-2",
          title: "Full Stack Software Engineer",
          company_name: "Figma",
          match_score: 84,
          url: "https://boards.greenhouse.io/figma",
          status: "Interview",
          date: new Date(Date.now() - 86400000 * 2).toLocaleDateString()
        }
      ]);
    }
  }, []);

  // Save tracker changes
  useEffect(() => {
    if (appliedJobs.length > 0) {
      localStorage.setItem("matchstack_applied_jobs", JSON.stringify(appliedJobs));
    }
  }, [appliedJobs]);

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
      } else {
        setBackendStatus("offline");
      }
    } catch {
      setBackendStatus("offline");
    } finally {
      setScanning(false);
    }
  };

  const handleFileUpload = async (file: File) => {
    setSelectedFile(file);
    setScanning(true);
    const formData = new FormData();
    formData.append("file", file);
    try {
      const res = await fetch(`${API_BASE}/resume/upload`, {
        method: "POST",
        body: formData,
      });
      if (res.ok) {
        const data = await res.json();
        setParseDetails(data.parse_details);
        setAtsReport(data.ats_report);
        setResumeText(data.parse_details.raw_text);
        if (data.ats_report?.contact_info?.email) {
          const namePart = data.ats_report.contact_info.email.split("@")[0].replace(/[._0-9]/g, " ");
          if (namePart) setCandidateName(namePart.toUpperCase());
        }
        setBackendStatus("online");
      } else {
        setBackendStatus("offline");
      }
    } catch {
      setBackendStatus("offline");
    } finally {
      setScanning(false);
    }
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
        body: JSON.stringify({
          resume_text: resumeText,
          jd_text: jdText,
          detected_skills: atsReport?.detected_skills || {},
        }),
      });
      if (res.ok) setMatchReport(await res.json());
    } catch {
    } finally {
      setMatching(false);
    }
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
    } catch {
    } finally {
      setRewriting(false);
    }
  };

  const handleGenerateOutreach = async () => {
    setOutreachLoading(true);
    const topSkills = atsReport
      ? Object.values(atsReport.detected_skills || {}).flat()
      : ["FastAPI", "PostgreSQL", "Docker"];
    try {
      const res = await fetch(`${API_BASE}/outreach/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          candidate_name: candidateName,
          target_role: targetRole,
          company_name: targetCompany,
          top_skills: topSkills,
        }),
      });
      if (res.ok) setOutreachData(await res.json());
    } catch {
    } finally {
      setOutreachLoading(false);
    }
  };

  const handleGenerateCoverLetter = async (toneOverride?: string) => {
    setGeneratingLetter(true);
    const topSkills = atsReport
      ? Object.values(atsReport.detected_skills || {}).flat()
      : ["FastAPI", "PostgreSQL", "Next.js", "Docker"];
    const toneToUse = toneOverride || coverLetterTone;
    try {
      const res = await fetch(`${API_BASE}/cover-letter/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          candidate_name: candidateName || "Raj Poddar",
          target_role: targetRole || "Software Engineer",
          company_name: targetCompany || "Cloudflare",
          top_skills: topSkills,
          jd_text: jdText,
          tone: toneToUse,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setCoverLetterText(data.body);
        setCoverLetterSubject(data.subject);
      }
    } catch {
    } finally {
      setGeneratingLetter(false);
    }
  };

  const downloadCoverLetter = () => {
    const element = document.createElement("a");
    const file = new Blob([coverLetterText], { type: "text/plain" });
    element.href = URL.createObjectURL(file);
    element.download = `Cover_Letter_${candidateName.replace(/\s+/g, "_")}_${targetCompany}.txt`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  const handleFetchRadar = async () => {
    setRadarLoading(true);
    try {
      const res = await fetch(`${API_BASE}/jobs/radar`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          resume_text: resumeText,
          detected_skills: atsReport?.detected_skills || {},
          query: jobQuery,
          max_hours: freshHours,
        }),
      });
      if (res.ok) {
        const d = await res.json();
        setRadarJobs(d.jobs || []);
      }
    } catch {
    } finally {
      setRadarLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === "radar" && radarJobs.length === 0) handleFetchRadar();
    if (activeTab === "coverLetter" && !coverLetterText) handleGenerateCoverLetter();
  }, [activeTab]);

  const handleApplyAndTrack = (job: any) => {
    const newEntry: AppliedJob = {
      id: `job-${Date.now()}`,
      title: job.title,
      company_name: job.company_name,
      match_score: job.match_score || 80,
      url: job.url || "#",
      status: "Applied",
      date: new Date().toLocaleDateString()
    };
    setAppliedJobs((prev) => [newEntry, ...prev.filter((j) => j.title !== job.title)]);
    if (job.url) {
      window.open(job.url, "_blank");
    }
  };

  const updateJobStatus = (id: string, status: AppliedJob["status"]) => {
    setAppliedJobs((prev) =>
      prev.map((j) => (j.id === id ? { ...j, status } : j))
    );
  };

  const deleteJob = (id: string) => {
    setAppliedJobs((prev) => prev.filter((j) => j.id !== id));
  };

  const copyToClipboard = (text: string, type: string, idx?: number) => {
    navigator.clipboard.writeText(text);
    if (type === "bullet" && idx !== undefined) {
      setCopiedIndex(idx);
      setTimeout(() => setCopiedIndex(null), 2000);
    } else if (type === "letter") {
      setCopiedLetter(true);
      setTimeout(() => setCopiedLetter(false), 2000);
    } else if (type === "subject") {
      setCopiedSubject(true);
      setTimeout(() => setCopiedSubject(false), 2000);
    } else {
      setCopiedPitch(type);
      setTimeout(() => setCopiedPitch(null), 2500);
    }
  };

  const filteredJobs = radarJobs.filter((j) => {
    if (jobFilter === "high") return j.match_score >= 75;
    if (jobFilter === "early") return j.is_early_apply_window;
    return true;
  });

  // Dynamic Theme Colors
  const themeClass = isDark
    ? "bg-[#07090e] text-slate-100"
    : "bg-[#f8fafc] text-slate-900";

  const cardClass = isDark
    ? "bg-slate-900/70 border border-slate-800/80 backdrop-blur-md shadow-xl"
    : "bg-white border border-slate-200/90 shadow-[0_4px_20px_rgba(0,0,0,0.04)]";

  const inputClass = isDark
    ? "bg-slate-950/80 border border-slate-700/80 text-slate-200 placeholder-slate-500 focus:border-indigo-500"
    : "bg-white border border-slate-300 text-slate-800 placeholder-slate-400 focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600/30";

  const labelClass = isDark ? "text-slate-400" : "text-slate-600 font-medium";
  const headingClass = isDark ? "text-slate-100" : "text-slate-900";

  return (
    <div className={`min-h-screen font-sans transition-colors duration-200 ${themeClass}`}>
      {/* ═══════════════ HEADER ═══════════════ */}
      <header className={`sticky top-0 z-50 border-b ${
        isDark ? "border-slate-800/90 bg-[#07090e]/95 backdrop-blur-xl" : "border-slate-200 bg-white/95 backdrop-blur-xl shadow-sm"
      }`}>
        <div className="max-w-7xl mx-auto px-6 py-3.5 flex items-center justify-between">
          {/* Logo */}
          <div className="flex items-center space-x-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-cyan-400 flex items-center justify-center shadow-md shadow-indigo-500/25">
              <Zap className="w-5 h-5 text-white" strokeWidth={2.5} />
            </div>
            <div>
              <div className="flex items-baseline space-x-2">
                <span className={`font-extrabold text-xl tracking-tight ${headingClass}`}>MatchStack</span>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-500 border border-indigo-500/25">
                  ATS + Radar
                </span>
              </div>
              <p className={`text-xs ${labelClass}`}>Deterministic Parser & Freshness Job Radar</p>
            </div>
          </div>

          {/* Navigation Tabs */}
          <nav className={`flex items-center p-1 rounded-xl border ${
            isDark ? "bg-slate-950 border-slate-800" : "bg-slate-100 border-slate-200"
          }`}>
            {[
              { id: "scanner", icon: ShieldAlert, label: "ATS Scanner" },
              { id: "matcher", icon: Layers, label: "JD Matcher" },
              { id: "coverLetter", icon: PenTool, label: "Cover Letter Maker" },
              { id: "radar", icon: TrendingUp, label: "Job Radar" },
              { id: "tracker", icon: CheckSquare, label: "Tracker" },
            ].map(({ id, icon: Icon, label }) => (
              <button
                key={id}
                onClick={() => setActiveTab(id as any)}
                className={`flex items-center space-x-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all duration-150 ${
                  activeTab === id
                    ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/30"
                    : isDark
                    ? "text-slate-400 hover:text-slate-200 hover:bg-slate-900"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-200/70"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{label}</span>
              </button>
            ))}
          </nav>

          {/* Theme & Backend Status */}
          <div className="flex items-center space-x-3">
            <button
              onClick={() => setTheme(isDark ? "light" : "dark")}
              className={`w-9 h-9 rounded-xl flex items-center justify-center border transition-all ${
                isDark
                  ? "border-slate-700 bg-slate-900 hover:bg-slate-800 text-amber-400"
                  : "border-slate-300 bg-slate-100 hover:bg-slate-200 text-slate-700"
              }`}
              title="Toggle Theme"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <div className={`flex items-center space-x-2 px-3 py-1.5 rounded-xl border text-xs font-semibold ${
              backendStatus === "online"
                ? isDark
                  ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400"
                  : "bg-emerald-50 border-emerald-300 text-emerald-700"
                : isDark
                ? "bg-rose-500/10 border-rose-500/30 text-rose-400"
                : "bg-rose-50 border-rose-300 text-rose-700"
            }`}>
              <span className={`w-2 h-2 rounded-full ${backendStatus === "online" ? "bg-emerald-500 animate-pulse" : "bg-rose-500"}`} />
              <span>{backendStatus === "online" ? "API :8001 Online" : "API Offline"}</span>
            </div>
          </div>
        </div>
      </header>

      {/* ═══════════════ MAIN CONTENT ═══════════════ */}
      <main className="max-w-7xl mx-auto px-6 py-6 space-y-6">

        {/* ========================================================
            TAB 1: ATS SCANNER & EXPANDABLE STREAM INSPECTOR
        ======================================================== */}
        {activeTab === "scanner" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left 5 Cols: Input & Stream */}
            <div className="lg:col-span-5 space-y-5">
              {/* Upload Card */}
              <div className={`rounded-2xl p-5 ${cardClass}`}>
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center space-x-2">
                    <FileText className="w-4 h-4 text-indigo-500" />
                    <span className={`text-xs font-bold uppercase tracking-wider ${headingClass}`}>Resume Input</span>
                  </div>
                  <div className={`flex items-center rounded-lg border p-0.5 text-xs ${
                    isDark ? "bg-slate-950 border-slate-800" : "bg-slate-100 border-slate-200"
                  }`}>
                    <button
                      onClick={() => setInputMode("text")}
                      className={`px-3 py-1 rounded-md transition font-medium ${
                        inputMode === "text" ? "bg-indigo-600 text-white" : labelClass
                      }`}
                    >
                      Paste Text
                    </button>
                    <button
                      onClick={() => setInputMode("upload")}
                      className={`px-3 py-1 rounded-md transition font-medium ${
                        inputMode === "upload" ? "bg-indigo-600 text-white" : labelClass
                      }`}
                    >
                      Upload File
                    </button>
                  </div>
                </div>

                {inputMode === "upload" ? (
                  <label
                    onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={handleDrop}
                    className={`flex flex-col items-center justify-center border-2 border-dashed rounded-xl p-8 cursor-pointer transition-all ${
                      isDragging
                        ? "border-indigo-500 bg-indigo-500/10 scale-[1.01]"
                        : isDark
                        ? "border-slate-800 hover:border-slate-700 bg-slate-950/40"
                        : "border-slate-300 hover:border-indigo-400 bg-slate-50/70"
                    }`}
                  >
                    <Upload className="w-8 h-8 text-indigo-500 mb-2" />
                    <span className={`text-xs font-semibold ${headingClass}`}>
                      {selectedFile ? selectedFile.name : "Drop PDF or Word (.docx) file here"}
                    </span>
                    <span className={`text-[11px] mt-1 ${labelClass}`}>
                      Extracts visible text + PDF hyperlink annotations
                    </span>
                    <input
                      type="file"
                      accept=".pdf,.docx,.doc"
                      onChange={(e) => {
                        if (e.target.files?.[0]) handleFileUpload(e.target.files[0]);
                      }}
                      className="hidden"
                    />
                  </label>
                ) : (
                  <div className="space-y-3">
                    <textarea
                      value={resumeText}
                      onChange={(e) => setResumeText(e.target.value)}
                      rows={12}
                      placeholder="Paste your raw resume text here..."
                      className={`w-full rounded-xl p-3.5 text-xs font-mono leading-relaxed resize-none focus:outline-none transition ${inputClass}`}
                    />
                    <div className="flex items-center justify-between">
                      <button
                        onClick={() => { setResumeText(SAMPLE_RESUME); handleScanText(SAMPLE_RESUME); }}
                        className="text-xs text-indigo-500 hover:underline flex items-center space-x-1"
                      >
                        <RefreshCw className="w-3 h-3" />
                        <span>Load sample resume</span>
                      </button>
                      <button
                        onClick={() => handleScanText(resumeText)}
                        disabled={scanning}
                        className="flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-md shadow-indigo-600/30 transition disabled:opacity-50"
                      >
                        {scanning ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Zap className="w-3.5 h-3.5" />}
                        <span>{scanning ? "Linting..." : "Run ATS Audit"}</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* EXPANDABLE ATS STREAM INSPECTOR */}
              {parseDetails && (
                <div className={`rounded-2xl p-5 ${cardClass} space-y-3`}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <Terminal className="w-4 h-4 text-emerald-500" />
                      <span className={`text-xs font-bold uppercase tracking-wider ${headingClass}`}>
                        ATS Bot Text Stream
                      </span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <div className={`flex rounded-lg border p-0.5 text-[10px] font-semibold ${
                        isDark ? "bg-slate-950 border-slate-800" : "bg-slate-100 border-slate-200"
                      }`}>
                        <button
                          onClick={() => setStreamViewMode("text")}
                          className={`px-2 py-0.5 rounded ${streamViewMode === "text" ? "bg-indigo-600 text-white" : labelClass}`}
                        >
                          Stream
                        </button>
                        <button
                          onClick={() => setStreamViewMode("links")}
                          className={`px-2 py-0.5 rounded ${streamViewMode === "links" ? "bg-indigo-600 text-white" : labelClass}`}
                        >
                          Links ({parseDetails.hyperlinks?.length || 0})
                        </button>
                      </div>
                      <button
                        onClick={() => setIsStreamExpanded(!isStreamExpanded)}
                        className={`p-1.5 rounded-lg border transition ${
                          isDark ? "border-slate-800 hover:bg-slate-800 text-slate-300" : "border-slate-200 hover:bg-slate-100 text-slate-700"
                        }`}
                        title={isStreamExpanded ? "Collapse View" : "Expand Stream View"}
                      >
                        {isStreamExpanded ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>

                  <p className={`text-[11px] leading-relaxed ${labelClass}`}>
                    Exact plain-text reading order parsed by Workday / Greenhouse. Single-column reading order ensures no scrambled sentences.
                  </p>

                  {streamViewMode === "text" ? (
                    <div className={`rounded-xl p-3.5 font-mono text-[11px] leading-relaxed space-y-1 overflow-y-auto transition-all ${
                      isStreamExpanded ? "max-h-[500px]" : "max-h-60"
                    } ${isDark ? "bg-[#05070c] border border-slate-800 text-slate-300" : "bg-slate-900 border border-slate-800 text-slate-200"}`}>
                      {parseDetails.lines_preview?.map((line: string, i: number) => (
                        <div key={i} className="flex space-x-3 hover:bg-white/5 py-0.5 px-1 rounded">
                          <span className="text-slate-600 select-none w-6 text-right shrink-0">{i + 1}</span>
                          <span className="break-all">{line}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className={`rounded-xl p-3.5 text-xs space-y-2 overflow-y-auto max-h-60 ${
                      isDark ? "bg-slate-950 border border-slate-800" : "bg-slate-50 border-slate-200"
                    }`}>
                      <span className={`text-[11px] font-bold uppercase tracking-wider block ${headingClass}`}>
                        Extracted PDF Hyperlink Annotations:
                      </span>
                      {parseDetails.hyperlinks?.length > 0 ? (
                        parseDetails.hyperlinks.map((link: string, i: number) => (
                          <div key={i} className="flex items-center space-x-2 text-indigo-500 font-mono text-xs">
                            <LinkIcon className="w-3.5 h-3.5 shrink-0" />
                            <a href={link} target="_blank" rel="noreferrer" className="hover:underline truncate">
                              {link}
                            </a>
                          </div>
                        ))
                      ) : (
                        <p className={`text-xs ${labelClass}`}>No internal hyperlink annotations found.</p>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Right 7 Cols: Detailed Score Hero & Findings */}
            <div className="lg:col-span-7 space-y-5">
              {atsReport ? (
                <>
                  {/* HERO SCORE CARD */}
                  <div className={`rounded-2xl p-6 ${cardClass} relative overflow-hidden`}>
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                      <div className="flex items-center space-x-5">
                        <div className="relative w-24 h-24 shrink-0">
                          <svg className="w-24 h-24 -rotate-90" viewBox="0 0 80 80">
                            <circle
                              cx="40"
                              cy="40"
                              r="34"
                              fill="none"
                              stroke={isDark ? "#1e293b" : "#e2e8f0"}
                              strokeWidth="8"
                            />
                            <circle
                              cx="40"
                              cy="40"
                              r="34"
                              fill="none"
                              stroke={
                                atsReport.ats_score >= 85
                                  ? "#10b981"
                                  : atsReport.ats_score >= 70
                                  ? "#3b82f6"
                                  : atsReport.ats_score >= 50
                                  ? "#f59e0b"
                                  : "#ef4444"
                              }
                              strokeWidth="8"
                              strokeLinecap="round"
                              strokeDasharray={`${(atsReport.ats_score / 100) * 213.6} 213.6`}
                              className="transition-all duration-700"
                            />
                          </svg>
                          <div className="absolute inset-0 flex flex-col items-center justify-center">
                            <span className={`text-2xl font-black font-mono leading-none ${
                              atsReport.ats_score >= 85
                                ? "text-emerald-500"
                                : atsReport.ats_score >= 70
                                ? "text-blue-500"
                                : "text-amber-500"
                            }`}>
                              {atsReport.ats_score}
                            </span>
                            <span className={`text-[10px] font-semibold ${labelClass}`}>/ 100</span>
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <span className={`inline-flex items-center space-x-1.5 text-xs font-bold px-3 py-1 rounded-full border ${
                            atsReport.ats_score >= 85
                              ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30"
                              : "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/30"
                          }`}>
                            <Award className="w-3.5 h-3.5" />
                            <span>{atsReport.summary_verdict.badge}</span>
                          </span>
                          <p className={`text-xs leading-relaxed max-w-sm ${labelClass}`}>
                            {atsReport.summary_verdict.summary}
                          </p>
                        </div>
                      </div>

                      {/* Contact Badges Grid */}
                      <div className="grid grid-cols-2 gap-2.5 sm:w-80 shrink-0">
                        {[
                          { key: "email", label: "Email", val: atsReport.contact_info.email },
                          { key: "phone", label: "Phone", val: atsReport.contact_info.phone },
                          { key: "linkedin", label: "LinkedIn", val: atsReport.contact_info.linkedin },
                          { key: "github", label: "GitHub", val: atsReport.contact_info.github },
                        ].map(({ key, label, val }) => (
                          <div
                            key={key}
                            className={`p-2.5 rounded-xl border flex items-center space-x-2 text-xs transition ${
                              val
                                ? isDark
                                  ? "bg-slate-950/80 border-slate-800 text-slate-200"
                                  : "bg-emerald-50/80 border-emerald-200 text-emerald-800"
                                : isDark
                                ? "bg-rose-500/10 border-rose-500/30 text-rose-300"
                                : "bg-rose-50 border-rose-200 text-rose-700"
                            }`}
                          >
                            {val ? (
                              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                            ) : (
                              <XCircle className="w-4 h-4 text-rose-500 shrink-0" />
                            )}
                            <div className="min-w-0">
                              <span className={`text-[9px] uppercase tracking-wider block font-bold ${
                                val ? (isDark ? "text-slate-400" : "text-emerald-700") : "text-rose-500"
                              }`}>
                                {label}
                              </span>
                              <span className="truncate block font-semibold text-[11px]">
                                {val ? (typeof val === "string" ? val.replace("https://", "").replace("www.", "") : "✓ Found") : "Missing"}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Category Breakdown Progress Bars */}
                    <div className={`grid grid-cols-2 sm:grid-cols-5 gap-3 pt-5 mt-5 border-t ${
                      isDark ? "border-slate-800" : "border-slate-200"
                    }`}>
                      {Object.entries(atsReport.score_breakdown).map(([k, v]: [string, any]) => (
                        <div key={k} className="space-y-1.5">
                          <div className="flex justify-between text-[10px] font-semibold">
                            <span className={`capitalize ${labelClass}`}>{k.replace(/_/g, " ")}</span>
                            <span className={headingClass}>{v.score}/{v.max}</span>
                          </div>
                          <div className={`w-full h-2 rounded-full overflow-hidden ${
                            isDark ? "bg-slate-800" : "bg-slate-200"
                          }`}>
                            <div
                              className="h-full bg-gradient-to-r from-indigo-500 to-cyan-400 rounded-full transition-all duration-500"
                              style={{ width: `${(v.score / v.max) * 100}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Bullet Impact */}
                  <div className={`rounded-2xl p-5 ${cardClass} space-y-4`}>
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <div className="flex items-center space-x-2">
                        <BarChart3 className="w-4 h-4 text-violet-500" />
                        <span className={`text-xs font-bold uppercase tracking-wider ${headingClass}`}>
                          Bullet Point Impact & Google X-Y-Z
                        </span>
                      </div>
                      <div className="flex items-center space-x-2 text-xs font-bold font-mono">
                        <span className={`px-2.5 py-1 rounded-lg border ${
                          isDark ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30" : "bg-emerald-50 text-emerald-700 border-emerald-200"
                        }`}>
                          {atsReport.bullet_analysis.quantified_count}/{atsReport.bullet_analysis.total_bullets} Quantified ({Math.round(atsReport.bullet_analysis.quantified_ratio * 100)}%)
                        </span>
                        <span className={`px-2.5 py-1 rounded-lg border ${
                          isDark ? "bg-blue-500/10 text-blue-400 border-blue-500/30" : "bg-blue-50 text-blue-700 border-blue-200"
                        }`}>
                          {Math.round(atsReport.bullet_analysis.strong_verb_ratio * 100)}% Action Verbs
                        </span>
                      </div>
                    </div>

                    <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                      {atsReport.bullet_analysis.samples?.map((bullet: any, idx: number) => (
                        <div
                          key={idx}
                          className={`p-3.5 rounded-xl border transition ${
                            isDark
                              ? "bg-slate-950/70 border-slate-800 hover:border-slate-700"
                              : "bg-slate-50 border-slate-200 hover:border-slate-300"
                          }`}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <p className={`text-xs leading-relaxed font-sans ${headingClass}`}>
                              {bullet.text}
                            </p>
                            <button
                              onClick={() => handleRewriteBullet(bullet.text)}
                              className="shrink-0 px-2.5 py-1 rounded-lg bg-indigo-500/15 hover:bg-indigo-500/25 text-indigo-500 font-bold text-[11px] border border-indigo-500/30 transition flex items-center space-x-1"
                            >
                              <Sparkles className="w-3 h-3" />
                              <span>Rewrite</span>
                            </button>
                          </div>

                          <div className="flex items-center flex-wrap gap-2 mt-2 text-[10px] font-medium">
                            <span className={bullet.has_metric ? "text-emerald-500 flex items-center space-x-1" : "text-amber-500 flex items-center space-x-1"}>
                              {bullet.has_metric ? <CheckCircle2 className="w-3 h-3" /> : <AlertTriangle className="w-3 h-3" />}
                              <span>{bullet.has_metric ? "Quantified metric found" : "No metric (% / $ / numbers)"}</span>
                            </span>
                            <span className={bullet.is_strong_verb ? "text-blue-500" : "text-rose-500"}>
                              • Verb: &quot;{bullet.lead_verb}&quot; ({bullet.is_strong_verb ? "Strong Action Verb" : "Passive Lead"})
                            </span>
                            {bullet.weak_phrase_found && (
                              <span className="text-rose-500 bg-rose-500/10 px-1.5 py-0.5 rounded">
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
                        <ShieldCheck className="w-4 h-4 text-indigo-500" />
                        <span className={`text-xs font-bold uppercase tracking-wider ${headingClass}`}>
                          Diagnostic Findings ({atsReport.findings.length})
                        </span>
                      </div>
                      <div className={`flex rounded-lg border p-0.5 text-[11px] font-semibold ${
                        isDark ? "bg-slate-950 border-slate-800" : "bg-slate-100 border-slate-200"
                      }`}>
                        {["all", "critical", "warning", "pass"].map((s) => (
                          <button
                            key={s}
                            onClick={() => setFilterSeverity(s)}
                            className={`px-2.5 py-1 rounded capitalize transition ${
                              filterSeverity === s ? "bg-indigo-600 text-white" : labelClass
                            }`}
                          >
                            {s}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                      {atsReport.findings
                        .filter((f: any) => filterSeverity === "all" || f.severity === filterSeverity)
                        .map((f: any, i: number) => (
                          <div
                            key={i}
                            className={`p-3 rounded-xl border text-xs flex items-start space-x-3 ${
                              f.severity === "critical"
                                ? isDark
                                  ? "bg-rose-500/10 border-rose-500/25 text-rose-200"
                                  : "bg-rose-50 border-rose-200 text-rose-800"
                                : f.severity === "warning"
                                ? isDark
                                  ? "bg-amber-500/10 border-amber-500/25 text-amber-200"
                                  : "bg-amber-50 border-amber-200 text-amber-800"
                                : isDark
                                ? "bg-emerald-500/10 border-emerald-500/25 text-emerald-200"
                                : "bg-emerald-50 border-emerald-200 text-emerald-800"
                            }`}
                          >
                            {f.severity === "critical" && <XCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />}
                            {f.severity === "warning" && <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />}
                            {f.severity === "pass" && <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />}
                            <div className="space-y-0.5">
                              <p className="font-bold">{f.title}</p>
                              <p className="text-[11px] leading-relaxed opacity-90">{f.message}</p>
                            </div>
                          </div>
                        ))}
                    </div>
                  </div>
                </>
              ) : (
                <div className={`p-12 text-center rounded-2xl border-2 border-dashed ${
                  isDark ? "border-slate-800" : "border-slate-200"
                }`}>
                  <Gauge className={`w-8 h-8 mx-auto mb-2 ${labelClass}`} />
                  <p className={`text-sm font-semibold ${headingClass}`}>Run an audit to view full ATS score & diagnostics</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ========================================================
            TAB 2: JD KEYWORD MATCHER & OUTREACH
        ======================================================== */}
        {activeTab === "matcher" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 space-y-5">
              <div className={`rounded-2xl p-5 ${cardClass} space-y-4`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <BookOpen className="w-4 h-4 text-indigo-500" />
                    <span className={`text-xs font-bold uppercase tracking-wider ${headingClass}`}>
                      Job Description
                    </span>
                  </div>
                  <button
                    onClick={() => { setJdText(SAMPLE_JD); setTimeout(handleMatchJD, 100); }}
                    className="text-xs text-indigo-500 hover:underline font-semibold"
                  >
                    Load sample JD
                  </button>
                </div>
                <textarea
                  value={jdText}
                  onChange={(e) => setJdText(e.target.value)}
                  rows={13}
                  placeholder="Paste target job description here..."
                  className={`w-full rounded-xl p-3.5 text-xs leading-relaxed resize-none focus:outline-none transition ${inputClass}`}
                />
                <button
                  onClick={handleMatchJD}
                  disabled={matching}
                  className="w-full flex items-center justify-center space-x-2 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-md shadow-indigo-600/30 transition disabled:opacity-50"
                >
                  {matching ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Target className="w-4 h-4" />}
                  <span>{matching ? "Matching keywords..." : "Calculate Match Score"}</span>
                </button>
              </div>

              {/* Outreach generator */}
              <div className={`rounded-2xl p-5 ${cardClass} space-y-4`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <Send className="w-4 h-4 text-cyan-500" />
                    <span className={`text-xs font-bold uppercase tracking-wider ${headingClass}`}>
                      1-Click Outreach Generator
                    </span>
                  </div>
                  <button
                    onClick={() => setActiveTab("coverLetter")}
                    className="text-xs text-indigo-500 hover:underline font-bold flex items-center space-x-1"
                  >
                    <span>Write Cover Letter</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <input
                    type="text"
                    value={targetRole}
                    onChange={(e) => setTargetRole(e.target.value)}
                    placeholder="Target Role"
                    className={`rounded-lg p-2 text-xs focus:outline-none ${inputClass}`}
                  />
                  <input
                    type="text"
                    value={targetCompany}
                    onChange={(e) => setTargetCompany(e.target.value)}
                    placeholder="Company Name"
                    className={`rounded-lg p-2 text-xs focus:outline-none ${inputClass}`}
                  />
                </div>
                <button
                  onClick={handleGenerateOutreach}
                  disabled={outreachLoading}
                  className="w-full py-2 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-100 transition"
                >
                  {outreachLoading ? "Drafting..." : "Generate LinkedIn Message + Cold Email"}
                </button>
                {outreachData && (
                  <div className={`p-3 rounded-xl border space-y-2 text-xs ${
                    isDark ? "bg-slate-950 border-slate-800" : "bg-slate-50 border-slate-200"
                  }`}>
                    <div className="flex justify-between items-center">
                      <span className="font-bold text-indigo-500">LinkedIn Note (&lt;300 chars)</span>
                      <button
                        onClick={() => copyToClipboard(outreachData.linkedin_note, "pitch")}
                        className="text-xs text-indigo-500 hover:underline flex items-center space-x-1"
                      >
                        {copiedPitch === "pitch" ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                        <span>{copiedPitch === "pitch" ? "Copied!" : "Copy"}</span>
                      </button>
                    </div>
                    <p className={`text-xs leading-relaxed ${headingClass}`}>{outreachData.linkedin_note}</p>
                  </div>
                )}
              </div>
            </div>

            <div className="lg:col-span-7 space-y-5">
              {matchReport ? (
                <>
                  <div className={`rounded-2xl p-6 ${cardClass} space-y-4`}>
                    <div className="flex items-center justify-between">
                      <div className="space-y-1">
                        <div className="flex items-center space-x-3">
                          <span className="text-4xl font-black font-mono text-indigo-500">
                            {matchReport.match_score}%
                          </span>
                          <span className="text-xs px-2.5 py-1 rounded-full font-bold bg-indigo-500/10 text-indigo-500 border border-indigo-500/30">
                            {matchReport.verdict.badge}
                          </span>
                        </div>
                        <p className={`text-xs ${labelClass}`}>{matchReport.verdict.message}</p>
                      </div>
                      {matchReport.years_experience_required && (
                        <div className={`p-2.5 rounded-xl border text-right text-xs ${
                          isDark ? "bg-slate-950 border-slate-800" : "bg-slate-50 border-slate-200"
                        }`}>
                          <span className={`text-[10px] uppercase block ${labelClass}`}>Required</span>
                          <span className="font-bold text-indigo-500">{matchReport.years_experience_required}</span>
                        </div>
                      )}
                    </div>

                    {matchReport.recommendations?.length > 0 && (
                      <div className={`pt-3 border-t space-y-2 ${isDark ? "border-slate-800" : "border-slate-200"}`}>
                        {matchReport.recommendations.map((rec: any, i: number) => (
                          <div key={i} className={`p-3 rounded-xl border text-xs space-y-0.5 ${
                            isDark ? "bg-slate-950 border-slate-800" : "bg-slate-50 border-slate-200"
                          }`}>
                            <p className={`font-bold ${headingClass}`}>• {rec.action}</p>
                            <p className={`text-[11px] ${labelClass}`}>{rec.detail}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Skills Matrix */}
                  <div className={`rounded-2xl p-5 ${cardClass} space-y-4`}>
                    <span className={`text-xs font-bold uppercase tracking-wider ${headingClass}`}>
                      Technical Skill Gap Breakdown
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className={`p-4 rounded-xl border ${
                        isDark ? "bg-slate-950 border-emerald-500/20" : "bg-emerald-50/60 border-emerald-200"
                      }`}>
                        <div className="flex items-center space-x-1.5 text-xs font-bold text-emerald-600 mb-2">
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Matched Skills ({matchReport.skills_analysis.matched_count})</span>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {matchReport.skills_analysis.matched_skills.map((s: string) => (
                            <span key={s} className="px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 font-mono text-xs font-semibold">
                              ✓ {s}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className={`p-4 rounded-xl border ${
                        isDark ? "bg-slate-950 border-rose-500/20" : "bg-rose-50/60 border-rose-200"
                      }`}>
                        <div className="flex items-center space-x-1.5 text-xs font-bold text-rose-600 mb-2">
                          <XCircle className="w-4 h-4" />
                          <span>Missing Core Skills ({matchReport.skills_analysis.missing_count})</span>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {matchReport.skills_analysis.missing_skills.length > 0 ? (
                            matchReport.skills_analysis.missing_skills.map((s: string) => (
                              <span key={s} className="px-2 py-0.5 rounded-md bg-rose-500/10 text-rose-700 dark:text-rose-300 font-mono text-xs font-semibold">
                                {s}
                              </span>
                            ))
                          ) : (
                            <span className={`text-xs ${labelClass}`}>None! 100% Core Skill Match.</span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </>
              ) : (
                <div className={`p-12 text-center rounded-2xl border-2 border-dashed ${
                  isDark ? "border-slate-800" : "border-slate-200"
                }`}>
                  <Layers className={`w-8 h-8 mx-auto mb-2 ${labelClass}`} />
                  <p className={`text-sm font-semibold ${headingClass}`}>Paste a Job Description to calculate match score</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ========================================================
            TAB 3: COVER LETTER MAKER
        ======================================================== */}
        {activeTab === "coverLetter" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left Parameters (4 cols) */}
            <div className="lg:col-span-4 space-y-5">
              <div className={`rounded-2xl p-5 ${cardClass} space-y-4`}>
                <div className="flex items-center space-x-2">
                  <PenTool className="w-4 h-4 text-indigo-500" />
                  <span className={`text-xs font-bold uppercase tracking-wider ${headingClass}`}>
                    Cover Letter Settings
                  </span>
                </div>

                <div className="space-y-3 text-xs">
                  <div>
                    <label className={`block text-[11px] font-semibold mb-1 ${labelClass}`}>Your Name</label>
                    <input
                      type="text"
                      value={candidateName}
                      onChange={(e) => setCandidateName(e.target.value)}
                      placeholder="Your Full Name"
                      className={`w-full rounded-xl p-2.5 text-xs focus:outline-none ${inputClass}`}
                    />
                  </div>

                  <div>
                    <label className={`block text-[11px] font-semibold mb-1 ${labelClass}`}>Target Role</label>
                    <input
                      type="text"
                      value={targetRole}
                      onChange={(e) => setTargetRole(e.target.value)}
                      placeholder="e.g. Backend Engineer"
                      className={`w-full rounded-xl p-2.5 text-xs focus:outline-none ${inputClass}`}
                    />
                  </div>

                  <div>
                    <label className={`block text-[11px] font-semibold mb-1 ${labelClass}`}>Company Name</label>
                    <input
                      type="text"
                      value={targetCompany}
                      onChange={(e) => setTargetCompany(e.target.value)}
                      placeholder="e.g. Cloudflare"
                      className={`w-full rounded-xl p-2.5 text-xs focus:outline-none ${inputClass}`}
                    />
                  </div>

                  <div>
                    <label className={`block text-[11px] font-semibold mb-1.5 ${labelClass}`}>Letter Tone & Structure</label>
                    <div className="grid grid-cols-3 gap-1.5">
                      {[
                        { id: "technical", label: "Technical" },
                        { id: "concise", label: "Concise" },
                        { id: "startup", label: "Startup" },
                      ].map(({ id, label }) => (
                        <button
                          key={id}
                          type="button"
                          onClick={() => {
                            setCoverLetterTone(id as any);
                            handleGenerateCoverLetter(id);
                          }}
                          className={`py-1.5 rounded-lg text-xs font-bold border transition ${
                            coverLetterTone === id
                              ? "bg-indigo-600 text-white border-indigo-600 shadow"
                              : isDark
                              ? "bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200"
                              : "bg-slate-100 border-slate-200 text-slate-600 hover:text-slate-900"
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => handleGenerateCoverLetter()}
                  disabled={generatingLetter}
                  className="w-full flex items-center justify-center space-x-2 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-md shadow-indigo-600/30 transition disabled:opacity-50"
                >
                  {generatingLetter ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                  <span>{generatingLetter ? "Synthesizing Letter..." : "Generate Tailored Letter"}</span>
                </button>
              </div>

              {/* Pro-Tip Box */}
              <div className={`rounded-2xl p-4 border text-xs space-y-2 ${
                isDark ? "bg-indigo-500/5 border-indigo-500/20 text-indigo-300" : "bg-indigo-50 border-indigo-200 text-indigo-900"
              }`}>
                <span className="font-bold flex items-center space-x-1.5">
                  <Award className="w-4 h-4 text-indigo-500" />
                  <span>The Anti-Fluff Engineering Standard</span>
                </span>
                <p className="text-[11px] leading-relaxed opacity-90">
                  Engineering managers hate generic 500-word essays. This generator uses the <strong>Proof-First Formula</strong>: opening with your concrete stack ({targetRole}), citing 3 verifiable metrics from your experience, and ending with direct code links.
                </p>
              </div>
            </div>

            {/* Right: Letterhead Document Viewer (8 cols) */}
            <div className="lg:col-span-8 space-y-4">
              <div className={`rounded-2xl p-6 ${cardClass} space-y-4`}>
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center space-x-2">
                    <FileText className="w-4 h-4 text-indigo-500" />
                    <span className={`text-xs font-bold uppercase tracking-wider ${headingClass}`}>
                      Tailored Letter Document
                    </span>
                  </div>

                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => copyToClipboard(coverLetterSubject, "subject")}
                      className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition flex items-center space-x-1.5 ${
                        isDark ? "border-slate-800 hover:bg-slate-800 text-slate-300" : "border-slate-200 hover:bg-slate-100 text-slate-700"
                      }`}
                    >
                      {copiedSubject ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedSubject ? "Subject Copied!" : "Copy Subject"}</span>
                    </button>

                    <button
                      onClick={() => copyToClipboard(coverLetterText, "letter")}
                      className="px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-md shadow-indigo-600/30 transition flex items-center space-x-1.5"
                    >
                      {copiedLetter ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedLetter ? "Letter Copied!" : "Copy Letter"}</span>
                    </button>

                    <button
                      onClick={downloadCoverLetter}
                      className={`p-1.5 rounded-lg border transition ${
                        isDark ? "border-slate-800 hover:bg-slate-800 text-slate-300" : "border-slate-200 hover:bg-slate-100 text-slate-700"
                      }`}
                      title="Download as .txt"
                    >
                      <Download className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Subject Line Pill */}
                {coverLetterSubject && (
                  <div className={`p-2.5 rounded-xl border flex items-center justify-between text-xs font-mono ${
                    isDark ? "bg-slate-950 border-slate-800 text-indigo-400" : "bg-slate-50 border-slate-200 text-indigo-700 font-semibold"
                  }`}>
                    <span className="truncate">Subject: {coverLetterSubject}</span>
                    <button
                      onClick={() => copyToClipboard(coverLetterSubject, "subject")}
                      className="text-xs hover:underline ml-2 shrink-0 font-sans"
                    >
                      Copy
                    </button>
                  </div>
                )}

                {/* Letterhead Paper View */}
                <div className={`rounded-xl border p-6 font-sans text-xs leading-relaxed space-y-4 shadow-sm ${
                  isDark ? "bg-[#05070c] border-slate-800 text-slate-200" : "bg-white border-slate-200 text-slate-800"
                }`}>
                  <textarea
                    value={coverLetterText}
                    onChange={(e) => setCoverLetterText(e.target.value)}
                    rows={18}
                    className="w-full bg-transparent resize-none focus:outline-none leading-relaxed font-sans text-xs"
                    placeholder="Your generated cover letter will appear here..."
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================
            TAB 4: FRESHNESS JOB RADAR
        ======================================================== */}
        {activeTab === "radar" && (
          <div className="space-y-5">
            {/* Filter Bar */}
            <div className={`rounded-2xl p-4 ${cardClass} flex flex-wrap items-center justify-between gap-4`}>
              <div className="flex items-center space-x-3 flex-wrap gap-y-2">
                <div className="relative">
                  <Search className={`w-4 h-4 absolute left-3 top-2.5 ${labelClass}`} />
                  <input
                    type="text"
                    value={jobQuery}
                    onChange={(e) => setJobQuery(e.target.value)}
                    placeholder="Search roles (e.g. python, backend)"
                    className={`pl-9 pr-3 py-1.5 rounded-xl text-xs focus:outline-none w-56 ${inputClass}`}
                  />
                </div>

                <div className={`flex items-center p-0.5 rounded-xl border text-xs font-semibold ${
                  isDark ? "bg-slate-950 border-slate-800" : "bg-slate-100 border-slate-200"
                }`}>
                  {[
                    { h: 24, l: "⚡ Past 24h" },
                    { h: 48, l: "Past 48h" },
                    { h: 168, l: "Past 7 Days" },
                  ].map(({ h, l }) => (
                    <button
                      key={h}
                      onClick={() => setFreshHours(h)}
                      className={`px-3 py-1 rounded-lg transition ${
                        freshHours === h ? "bg-indigo-600 text-white" : labelClass
                      }`}
                    >
                      {l}
                    </button>
                  ))}
                </div>

                <div className={`flex items-center p-0.5 rounded-xl border text-xs font-semibold ${
                  isDark ? "bg-slate-950 border-slate-800" : "bg-slate-100 border-slate-200"
                }`}>
                  {[
                    { v: "all", l: "All" },
                    { v: "high", l: "≥75% Match" },
                    { v: "early", l: "Early Window" },
                  ].map(({ v, l }) => (
                    <button
                      key={v}
                      onClick={() => setJobFilter(v as any)}
                      className={`px-3 py-1 rounded-lg transition ${
                        jobFilter === v ? "bg-indigo-600 text-white" : labelClass
                      }`}
                    >
                      {l}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center space-x-3">
                <span className={`text-xs font-mono font-semibold ${labelClass}`}>
                  {filteredJobs.length} roles found
                </span>
                <button
                  onClick={handleFetchRadar}
                  disabled={radarLoading}
                  className="flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-md shadow-indigo-600/30 transition disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${radarLoading ? "animate-spin" : ""}`} />
                  <span>Refresh Radar</span>
                </button>
              </div>
            </div>

            {/* Job Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredJobs.map((job: any) => (
                <div
                  key={job.id}
                  className={`rounded-2xl p-5 border transition flex flex-col justify-between space-y-4 hover:border-indigo-500/50 ${cardClass}`}
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[10px] font-bold text-indigo-500 uppercase tracking-wider block">
                          {job.company_name}
                        </span>
                        <h4 className={`text-sm font-bold leading-tight ${headingClass}`}>
                          {job.title}
                        </h4>
                      </div>
                      <span className="text-xs font-bold font-mono px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-500 border border-indigo-500/30">
                        {job.match_score}%
                      </span>
                    </div>

                    <div className={`flex items-center space-x-2 text-[11px] ${labelClass}`}>
                      <span className={`px-2 py-0.5 rounded font-bold ${
                        job.is_early_apply_window
                          ? "bg-emerald-500/10 text-emerald-500"
                          : "bg-slate-800 text-slate-400"
                      }`}>
                        {job.freshness_badge}
                      </span>
                      <span>•</span>
                      <span>{job.location}</span>
                    </div>

                    <p className={`text-xs line-clamp-2 leading-relaxed ${labelClass}`}>
                      {job.description?.replace(/<[^>]*>?/gm, "")}
                    </p>

                    <div className="flex flex-wrap gap-1 pt-1">
                      {job.matched_skills?.slice(0, 3).map((s: string) => (
                        <span key={s} className="px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-500 text-[10px] font-mono">
                          ✓ {s}
                        </span>
                      ))}
                      {job.missing_skills?.slice(0, 2).map((s: string) => (
                        <span key={s} className="px-1.5 py-0.5 rounded bg-rose-500/10 text-rose-500 text-[10px] font-mono">
                          − {s}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className={`pt-3 border-t flex items-center justify-between ${
                    isDark ? "border-slate-800" : "border-slate-200"
                  }`}>
                    <div className="flex items-center space-x-2 text-xs">
                      <button
                        onClick={() => {
                          setJdText(`${job.title} at ${job.company_name}\n\n${job.description}`);
                          setTargetRole(job.title);
                          setTargetCompany(job.company_name);
                          setActiveTab("matcher");
                        }}
                        className="text-indigo-500 hover:underline font-semibold"
                      >
                        Tailor
                      </button>
                      <span>•</span>
                      <button
                        onClick={() => {
                          setTargetRole(job.title);
                          setTargetCompany(job.company_name);
                          setActiveTab("coverLetter");
                          handleGenerateCoverLetter();
                        }}
                        className="text-indigo-500 hover:underline font-semibold"
                      >
                        Cover Letter
                      </button>
                    </div>

                    <button
                      onClick={() => handleApplyAndTrack(job)}
                      className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-md shadow-indigo-600/30 transition flex items-center space-x-1"
                    >
                      <span>Apply & Track</span>
                      <ExternalLink className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ========================================================
            TAB 5: APPLICATIONS TRACKER
        ======================================================== */}
        {activeTab === "tracker" && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              {[
                { label: "Total Applications", val: appliedJobs.length, icon: Briefcase },
                { label: "Applied (Awaiting Response)", val: appliedJobs.filter(j => j.status === "Applied").length, icon: Clock },
                { label: "Active Interviews", val: appliedJobs.filter(j => j.status === "Interview").length, icon: Star },
                { label: "Offers Received", val: appliedJobs.filter(j => j.status === "Offer").length, icon: Award },
              ].map(({ label, val, icon: Icon }) => (
                <div key={label} className={`rounded-2xl p-4 ${cardClass} flex items-center space-x-4`}>
                  <div className="w-10 h-10 rounded-xl bg-indigo-500/10 flex items-center justify-center">
                    <Icon className="w-5 h-5 text-indigo-500" />
                  </div>
                  <div>
                    <p className={`text-2xl font-black font-mono ${headingClass}`}>{val}</p>
                    <p className={`text-[11px] ${labelClass}`}>{label}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className={`rounded-2xl p-5 ${cardClass} space-y-4`}>
              <div className="flex items-center justify-between flex-wrap gap-2">
                <span className={`text-xs font-bold uppercase tracking-wider ${headingClass}`}>
                  Active Applications Pipeline
                </span>
                <span className={`text-xs ${labelClass}`}>
                  Saved locally to your browser
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className={`border-b ${isDark ? "border-slate-800 text-slate-400" : "border-slate-200 text-slate-500"}`}>
                      <th className="pb-3 font-bold uppercase tracking-wider">Role & Company</th>
                      <th className="pb-3 font-bold uppercase tracking-wider">Match Score</th>
                      <th className="pb-3 font-bold uppercase tracking-wider">Date</th>
                      <th className="pb-3 font-bold uppercase tracking-wider">Status</th>
                      <th className="pb-3 font-bold uppercase tracking-wider text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className={`divide-y ${isDark ? "divide-slate-800" : "divide-slate-200"}`}>
                    {appliedJobs.map((job) => (
                      <tr key={job.id} className="hover:bg-indigo-500/5 transition">
                        <td className="py-3.5">
                          <p className={`font-bold ${headingClass}`}>{job.title}</p>
                          <p className={`text-[11px] ${labelClass}`}>{job.company_name}</p>
                        </td>
                        <td className="py-3.5 font-mono font-bold text-indigo-500">
                          {job.match_score}%
                        </td>
                        <td className={`py-3.5 ${labelClass}`}>
                          {job.date}
                        </td>
                        <td className="py-3.5">
                          <select
                            value={job.status}
                            onChange={(e) => updateJobStatus(job.id, e.target.value as any)}
                            className={`rounded-lg px-2.5 py-1 text-xs font-bold focus:outline-none border ${
                              job.status === "Offer"
                                ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/30"
                                : job.status === "Interview"
                                ? "bg-amber-500/10 text-amber-600 border-amber-500/30"
                                : job.status === "Applied"
                                ? "bg-blue-500/10 text-blue-600 border-blue-500/30"
                                : isDark ? "bg-slate-900 border-slate-700 text-slate-300" : "bg-slate-100 border-slate-300 text-slate-700"
                            }`}
                          >
                            <option value="Saved">Saved</option>
                            <option value="Applied">Applied</option>
                            <option value="Interview">Interview</option>
                            <option value="Offer">Offer</option>
                          </select>
                        </td>
                        <td className="py-3.5 text-right space-x-2">
                          {job.url && job.url !== "#" && (
                            <a
                              href={job.url}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-block p-1.5 rounded-lg border hover:border-indigo-500 text-indigo-500 transition"
                              title="Open Application Link"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          )}
                          <button
                            onClick={() => deleteJob(job.id)}
                            className="p-1.5 rounded-lg border hover:border-rose-500 text-rose-500 transition"
                            title="Remove"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Bullet Rewrite Modal */}
      {selectedBullet && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className={`w-full max-w-2xl rounded-2xl ${isDark ? "bg-slate-900 border border-slate-800" : "bg-white border border-slate-200"} p-6 space-y-4 shadow-2xl`}>
            <div className="flex justify-between items-center">
              <span className={`text-sm font-bold uppercase tracking-wider ${headingClass}`}>
                Google X-Y-Z Bullet Optimizer
              </span>
              <button onClick={() => setSelectedBullet("")} className={`text-lg ${labelClass}`}>✕</button>
            </div>
            <div className={`p-3 rounded-xl border text-xs ${isDark ? "bg-slate-950 border-slate-800" : "bg-slate-50 border-slate-200"}`}>
              <span className={`text-[10px] uppercase font-bold block mb-1 ${labelClass}`}>Original Bullet</span>
              <p className={headingClass}>{selectedBullet}</p>
            </div>
            <div className="space-y-3">
              {rewriting ? (
                <div className="py-8 text-center text-xs text-indigo-500 font-semibold">Generating high-impact formulations...</div>
              ) : (
                rewriteData?.suggestions?.map((sug: any, i: number) => (
                  <div key={i} className={`p-3.5 rounded-xl border space-y-1.5 ${isDark ? "bg-slate-950 border-slate-800" : "bg-slate-50 border-slate-200"}`}>
                    <div className="flex justify-between items-center text-xs">
                      <span className="font-bold text-indigo-500">{sug.formula}</span>
                      <button
                        onClick={() => copyToClipboard(sug.text, "bullet", i)}
                        className="text-xs text-indigo-500 hover:underline flex items-center space-x-1"
                      >
                        {copiedIndex === i ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                        <span>{copiedIndex === i ? "Copied" : "Copy"}</span>
                      </button>
                    </div>
                    <p className={`text-xs leading-relaxed ${headingClass}`}>{sug.text}</p>
                    <p className={`text-[10px] italic ${labelClass}`}>{sug.why}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
