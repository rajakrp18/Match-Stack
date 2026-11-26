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
  Info
} from "lucide-react";

const API_BASE = "http://127.0.0.1:8000/api/v1";

const SAMPLE_RESUME = `ALEXANDER MORGAN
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
Bachelor of Science in Computer Science — State University (2020)`;

const SAMPLE_JD = `We are looking for a Senior Backend Engineer to join our core engineering team.

Key Requirements:
- 4+ years of professional backend engineering experience.
- Deep expertise in Python, FastAPI, and PostgreSQL microservices.
- Strong hands-on knowledge of Docker, Kubernetes, and AWS cloud infrastructure.
- Familiarity with vector search, embeddings, pgvector, or Kafka is a big plus.
- Proven track record of improving latency, database query optimization, and microservice scalability.
- Experience collaborating across remote teams and shipping high-reliability code.`;

export default function MatchStackApp() {
  const [activeTab, setActiveTab] = useState<"scanner" | "matcher" | "radar">("scanner");
  const [backendStatus, setBackendStatus] = useState<"checking" | "online" | "offline">("checking");

  // Scanner state
  const [inputMode, setInputMode] = useState<"upload" | "text">("text");
  const [resumeText, setResumeText] = useState(SAMPLE_RESUME);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [parseDetails, setParseDetails] = useState<any>(null);
  const [atsReport, setAtsReport] = useState<any>(null);
  const [scanning, setScanning] = useState(false);
  const [filterSeverity, setFilterSeverity] = useState<string>("all");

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
  const [candidateName, setCandidateName] = useState("Alex Morgan");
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

  // Check backend health on mount
  useEffect(() => {
    fetch("http://127.0.0.1:8000/")
      .then((res) => {
        if (res.ok) setBackendStatus("online");
        else setBackendStatus("offline");
      })
      .catch(() => setBackendStatus("offline"));

    // Automatically run initial scan with sample resume
    handleScanText(SAMPLE_RESUME);
  }, []);

  // Scan raw text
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
      }
    } catch (err) {
      console.error(err);
      setBackendStatus("offline");
    } finally {
      setScanning(false);
    }
  };

  // Upload file
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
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
        setBackendStatus("online");
      }
    } catch (err) {
      console.error(err);
      setBackendStatus("offline");
    } finally {
      setScanning(false);
    }
  };

  // Match against JD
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
      if (res.ok) {
        const data = await res.json();
        setMatchReport(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setMatching(false);
    }
  };

  // Rewrite bullet
  const handleRewriteBullet = async (bullet: string) => {
    setSelectedBullet(bullet);
    setRewriting(true);
    try {
      const res = await fetch(`${API_BASE}/bullets/rewrite`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bullet, target_role: targetRole }),
      });
      if (res.ok) {
        const data = await res.json();
        setRewriteData(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setRewriting(false);
    }
  };

  // Generate outreach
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
      if (res.ok) {
        const data = await res.json();
        setOutreachData(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setOutreachLoading(false);
    }
  };

  // Load Job Radar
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
        const data = await res.json();
        setRadarJobs(data.jobs || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setRadarLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === "radar" && radarJobs.length === 0) {
      handleFetchRadar();
    }
  }, [activeTab]);

  const copyToClipboard = (text: string, type: "bullet" | "pitch", idx?: number) => {
    navigator.clipboard.writeText(text);
    if (type === "bullet" && idx !== undefined) {
      setCopiedIndex(idx);
      setTimeout(() => setCopiedIndex(null), 2000);
    } else {
      setCopiedPitch(type);
      setTimeout(() => setCopiedPitch(null), 2000);
    }
  };

  // Score color helper
  const getScoreColor = (score: number) => {
    if (score >= 85) return "text-emerald-400 border-emerald-500/30 bg-emerald-500/10";
    if (score >= 70) return "text-blue-400 border-blue-500/30 bg-blue-500/10";
    if (score >= 50) return "text-amber-400 border-amber-500/30 bg-amber-500/10";
    return "text-rose-400 border-rose-500/30 bg-rose-500/10";
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* Top Header */}
      <header className="border-b border-slate-800/80 bg-slate-900/60 backdrop-blur-md sticky top-0 z-50 px-6 py-3.5 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="w-9 h-9 rounded-lg bg-gradient-to-tr from-indigo-600 to-cyan-500 flex items-center justify-center shadow-lg shadow-indigo-500/20">
            <Zap className="w-5 h-5 text-white" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <span className="font-bold text-lg tracking-tight bg-gradient-to-r from-white via-slate-200 to-slate-400 bg-clip-text text-transparent">
                MatchStack
              </span>
              <span className="text-[10px] uppercase font-semibold tracking-wider px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                Deterministic ATS + Radar
              </span>
            </div>
            <p className="text-xs text-slate-400">Industry-Standard Stream Linter & 48h Fresh Job Matcher</p>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center bg-slate-900/90 p-1 rounded-xl border border-slate-800">
          <button
            onClick={() => setActiveTab("scanner")}
            className={`px-4 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center space-x-1.5 ${
              activeTab === "scanner"
                ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/30"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>ATS Stream Linter</span>
          </button>
          <button
            onClick={() => setActiveTab("matcher")}
            className={`px-4 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center space-x-1.5 ${
              activeTab === "matcher"
                ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/30"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>JD Keyword Matcher</span>
          </button>
          <button
            onClick={() => setActiveTab("radar")}
            className={`px-4 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center space-x-1.5 ${
              activeTab === "radar"
                ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/30"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Freshness Radar (24–48h)</span>
          </button>
        </div>

        {/* Backend Status indicator */}
        <div className="flex items-center space-x-2">
          <span
            className={`w-2 h-2 rounded-full ${
              backendStatus === "online" ? "bg-emerald-400 animate-pulse" : "bg-rose-500"
            }`}
          />
          <span className="text-xs text-slate-400">
            {backendStatus === "online" ? "FastAPI Live :8000" : "Engine Disconnected"}
          </span>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-6 space-y-6">
        {/* ======================= TAB 1: ATS SCANNER ======================= */}
        {activeTab === "scanner" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left Column: Upload & Input (5 cols) */}
            <div className="lg:col-span-5 space-y-5">
              <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-5 shadow-xl">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center space-x-2">
                    <FileText className="w-4 h-4 text-indigo-400" />
                    <h2 className="text-sm font-semibold text-slate-200 uppercase tracking-wider">
                      Resume Input
                    </h2>
                  </div>
                  <div className="flex items-center bg-slate-950 p-0.5 rounded-lg border border-slate-800 text-xs">
                    <button
                      onClick={() => setInputMode("text")}
                      className={`px-2.5 py-1 rounded-md transition ${
                        inputMode === "text" ? "bg-indigo-600 text-white" : "text-slate-400"
                      }`}
                    >
                      Paste Text
                    </button>
                    <button
                      onClick={() => setInputMode("upload")}
                      className={`px-2.5 py-1 rounded-md transition ${
                        inputMode === "upload" ? "bg-indigo-600 text-white" : "text-slate-400"
                      }`}
                    >
                      Upload File
                    </button>
                  </div>
                </div>

                {inputMode === "upload" ? (
                  <div className="space-y-3">
                    <label className="border-2 border-dashed border-slate-800 hover:border-indigo-500/50 rounded-xl p-8 flex flex-col items-center justify-center cursor-pointer transition bg-slate-950/40">
                      <Upload className="w-8 h-8 text-indigo-400 mb-2" />
                      <span className="text-xs font-medium text-slate-300">
                        {selectedFile ? selectedFile.name : "Drop PDF or DOCX file here"}
                      </span>
                      <span className="text-[11px] text-slate-500 mt-1">
                        Tests PDF column scrambling & table traps
                      </span>
                      <input
                        type="file"
                        accept=".pdf,.docx,.doc"
                        onChange={handleFileUpload}
                        className="hidden"
                      />
                    </label>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <textarea
                      value={resumeText}
                      onChange={(e) => setResumeText(e.target.value)}
                      placeholder="Paste your raw resume text here..."
                      rows={14}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3.5 text-xs font-mono text-slate-300 focus:outline-none focus:border-indigo-500 transition resize-none leading-relaxed"
                    />
                    <div className="flex items-center justify-between pt-1">
                      <button
                        onClick={() => {
                          setResumeText(SAMPLE_RESUME);
                          handleScanText(SAMPLE_RESUME);
                        }}
                        className="text-xs text-indigo-400 hover:text-indigo-300 transition flex items-center space-x-1"
                      >
                        <RefreshCw className="w-3 h-3" />
                        <span>Reset to Sample Resume</span>
                      </button>
                      <button
                        onClick={() => handleScanText(resumeText)}
                        disabled={scanning}
                        className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white rounded-lg text-xs font-semibold transition flex items-center space-x-1.5 shadow-lg shadow-indigo-600/30"
                      >
                        <Zap className="w-3.5 h-3.5" />
                        <span>{scanning ? "Linting..." : "Run Strict ATS Audit"}</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* What The Bot Sees: Raw Sequential Text Stream Inspector */}
              {parseDetails && (
                <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <Terminal className="w-4 h-4 text-emerald-400" />
                      <h3 className="text-xs font-semibold text-slate-200 uppercase tracking-wider">
                        ATS Bot Text Stream
                      </h3>
                    </div>
                    <span className="text-[11px] text-slate-400 font-mono">
                      {parseDetails.word_count} words | {parseDetails.page_count} page(s)
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-normal">
                    This is the sequential text stream read by Workday / Greenhouse. If you have a 2-column layout, look closely to see if text jumps horizontally across sections.
                  </p>
                  <div className="bg-slate-950 border border-slate-800/80 rounded-xl p-3 max-h-56 overflow-y-auto font-mono text-[11px] text-slate-300 space-y-1">
                    {parseDetails.lines_preview?.map((line: string, i: number) => (
                      <div key={i} className="flex space-x-2 text-slate-400">
                        <span className="text-slate-600 select-none w-6 text-right">{i + 1}</span>
                        <span className="text-slate-300">{line}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Right Column: Score & Diagnostic Report (7 cols) */}
            <div className="lg:col-span-7 space-y-5">
              {atsReport ? (
                <>
                  {/* Hero Score Card */}
                  <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 shadow-xl relative overflow-hidden">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                      <div className="space-y-2">
                        <div className="flex items-center space-x-3">
                          <span
                            className={`text-4xl font-extrabold tracking-tight font-mono ${getScoreColor(
                              atsReport.ats_score
                            ).split(" ")[0]}`}
                          >
                            {atsReport.ats_score}
                            <span className="text-lg text-slate-500 font-normal">/100</span>
                          </span>
                          <span
                            className={`text-xs px-2.5 py-1 rounded-full font-semibold border ${getScoreColor(
                              atsReport.ats_score
                            )}`}
                          >
                            {atsReport.summary_verdict.badge}
                          </span>
                        </div>
                        <p className="text-xs text-slate-300 leading-relaxed max-w-md">
                          {atsReport.summary_verdict.summary}
                        </p>
                      </div>

                      {/* Contact Badges */}
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <div
                          className={`p-2 rounded-lg border flex items-center space-x-2 ${
                            atsReport.contact_info.email
                              ? "bg-slate-950/80 border-slate-800 text-slate-300"
                              : "bg-rose-500/10 border-rose-500/30 text-rose-300"
                          }`}
                        >
                          {atsReport.contact_info.email ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                          ) : (
                            <XCircle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                          )}
                          <span className="truncate">{atsReport.contact_info.email || "Missing Email"}</span>
                        </div>
                        <div
                          className={`p-2 rounded-lg border flex items-center space-x-2 ${
                            atsReport.contact_info.phone
                              ? "bg-slate-950/80 border-slate-800 text-slate-300"
                              : "bg-amber-500/10 border-amber-500/30 text-amber-300"
                          }`}
                        >
                          {atsReport.contact_info.phone ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                          ) : (
                            <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                          )}
                          <span className="truncate">{atsReport.contact_info.phone || "Missing Phone"}</span>
                        </div>
                        <div
                          className={`p-2 rounded-lg border flex items-center space-x-2 ${
                            atsReport.contact_info.linkedin
                              ? "bg-slate-950/80 border-slate-800 text-slate-300"
                              : "bg-amber-500/10 border-amber-500/30 text-amber-300"
                          }`}
                        >
                          {atsReport.contact_info.linkedin ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                          ) : (
                            <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                          )}
                          <span className="truncate">LinkedIn Linked</span>
                        </div>
                        <div
                          className={`p-2 rounded-lg border flex items-center space-x-2 ${
                            atsReport.contact_info.github
                              ? "bg-slate-950/80 border-slate-800 text-slate-300"
                              : "bg-slate-950/80 border-slate-800 text-slate-400"
                          }`}
                        >
                          {atsReport.contact_info.github ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                          ) : (
                            <Info className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                          )}
                          <span className="truncate">GitHub / Portfolio</span>
                        </div>
                      </div>
                    </div>

                    {/* Breakdown Bars */}
                    <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mt-6 pt-5 border-t border-slate-800/80">
                      {Object.entries(atsReport.score_breakdown).map(([k, v]: [string, any]) => (
                        <div key={k} className="space-y-1">
                          <div className="flex justify-between text-[11px]">
                            <span className="capitalize text-slate-400">{k.replace(/_/g, " ")}</span>
                            <span className="font-mono text-slate-300">
                              {v.score}/{v.max}
                            </span>
                          </div>
                          <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
                            <div
                              className="bg-indigo-500 h-full rounded-full transition-all duration-500"
                              style={{ width: `${(v.score / v.max) * 100}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Bullet Points & Impact Ratio Section */}
                  <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <Sparkles className="w-4 h-4 text-indigo-400" />
                        <h3 className="text-xs font-semibold text-slate-200 uppercase tracking-wider">
                          Google X-Y-Z Impact & Metric Audit
                        </h3>
                      </div>
                      <div className="flex items-center space-x-2 text-xs">
                        <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-mono">
                          {atsReport.bullet_analysis.quantified_count}/
                          {atsReport.bullet_analysis.total_bullets} Quantified ({Math.round(atsReport.bullet_analysis.quantified_ratio * 100)}%)
                        </span>
                        <span className="px-2 py-0.5 rounded bg-blue-500/10 text-blue-400 border border-blue-500/20 font-mono">
                          {Math.round(atsReport.bullet_analysis.strong_verb_ratio * 100)}% Action Verbs
                        </span>
                      </div>
                    </div>

                    <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                      {atsReport.bullet_analysis.samples?.map((bullet: any, idx: number) => (
                        <div
                          key={idx}
                          className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 hover:border-slate-700 transition space-y-2"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <p className="text-xs text-slate-300 leading-relaxed font-sans">
                              {bullet.text}
                            </p>
                            <button
                              onClick={() => handleRewriteBullet(bullet.text)}
                              className="shrink-0 px-2.5 py-1 rounded bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-400 border border-indigo-500/30 text-[11px] font-medium transition flex items-center space-x-1"
                            >
                              <Sparkles className="w-3 h-3" />
                              <span>Rewrite</span>
                            </button>
                          </div>
                          <div className="flex items-center space-x-2 text-[10px]">
                            {bullet.has_metric ? (
                              <span className="text-emerald-400 flex items-center space-x-1">
                                <CheckCircle2 className="w-3 h-3" />
                                <span>Quantified Metric</span>
                              </span>
                            ) : (
                              <span className="text-amber-400 flex items-center space-x-1">
                                <AlertTriangle className="w-3 h-3" />
                                <span>No Measurable Metric</span>
                              </span>
                            )}
                            <span className="text-slate-600">•</span>
                            {bullet.is_strong_verb ? (
                              <span className="text-indigo-400">Verb: &quot;{bullet.lead_verb}&quot; (Strong)</span>
                            ) : (
                              <span className="text-rose-400">Passive / Weak Lead</span>
                            )}
                            {bullet.weak_phrase_found && (
                              <>
                                <span className="text-slate-600">•</span>
                                <span className="text-rose-400 bg-rose-500/10 px-1.5 py-0.5 rounded">
                                  Flagged: &quot;{bullet.weak_phrase_found}&quot;
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Filterable Detailed Findings */}
                  <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <ShieldCheck className="w-4 h-4 text-indigo-400" />
                        <h3 className="text-xs font-semibold text-slate-200 uppercase tracking-wider">
                          ATS Diagnostic Findings ({atsReport.findings.length})
                        </h3>
                      </div>
                      <div className="flex items-center space-x-1 text-xs">
                        {["all", "critical", "warning", "pass"].map((sev) => (
                          <button
                            key={sev}
                            onClick={() => setFilterSeverity(sev)}
                            className={`px-2 py-0.5 rounded text-[11px] capitalize transition ${
                              filterSeverity === sev
                                ? "bg-indigo-600 text-white"
                                : "text-slate-400 hover:text-slate-200"
                            }`}
                          >
                            {sev}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                      {atsReport.findings
                        .filter((f: any) => filterSeverity === "all" || f.severity === filterSeverity)
                        .map((finding: any, i: number) => (
                          <div
                            key={i}
                            className={`p-3 rounded-xl border text-xs flex items-start space-x-3 ${
                              finding.severity === "critical"
                                ? "bg-rose-500/5 border-rose-500/20 text-rose-200"
                                : finding.severity === "warning"
                                ? "bg-amber-500/5 border-amber-500/20 text-amber-200"
                                : "bg-emerald-500/5 border-emerald-500/20 text-emerald-200"
                            }`}
                          >
                            {finding.severity === "critical" && (
                              <XCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                            )}
                            {finding.severity === "warning" && (
                              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                            )}
                            {finding.severity === "pass" && (
                              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                            )}
                            <div className="space-y-0.5">
                              <p className="font-semibold text-slate-100">{finding.title}</p>
                              <p className="text-slate-400 text-[11px] leading-relaxed">{finding.message}</p>
                            </div>
                          </div>
                        ))}
                    </div>
                  </div>
                </>
              ) : (
                <div className="h-full flex items-center justify-center p-12 text-center border-2 border-dashed border-slate-800 rounded-2xl">
                  <div className="space-y-2">
                    <ShieldAlert className="w-8 h-8 text-slate-600 mx-auto" />
                    <p className="text-sm text-slate-400">Run an audit to view full ATS score & diagnostics</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ======================= TAB 2: JD KEYWORD MATCHER ======================= */}
        {activeTab === "matcher" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left: Job Description Input (5 cols) */}
            <div className="lg:col-span-5 space-y-5">
              <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <Search className="w-4 h-4 text-indigo-400" />
                    <h2 className="text-sm font-semibold text-slate-200 uppercase tracking-wider">
                      Target Job Description
                    </h2>
                  </div>
                  <button
                    onClick={() => {
                      setJdText(SAMPLE_JD);
                      handleMatchJD();
                    }}
                    className="text-xs text-indigo-400 hover:text-indigo-300 transition"
                  >
                    Load Sample Senior JD
                  </button>
                </div>
                <textarea
                  value={jdText}
                  onChange={(e) => setJdText(e.target.value)}
                  placeholder="Paste the target Job Description (JD) text here..."
                  rows={14}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3.5 text-xs text-slate-300 focus:outline-none focus:border-indigo-500 transition resize-none leading-relaxed"
                />
                <button
                  onClick={handleMatchJD}
                  disabled={matching}
                  className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white rounded-lg text-xs font-semibold transition flex items-center justify-center space-x-1.5 shadow-lg shadow-indigo-600/30"
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>{matching ? "Analyzing Skill Alignment..." : "Calculate JD Match Score"}</span>
                </button>
              </div>

              {/* Outreach Pitch Generator Card */}
              <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-3">
                <div className="flex items-center space-x-2">
                  <Sparkles className="w-4 h-4 text-cyan-400" />
                  <h3 className="text-xs font-semibold text-slate-200 uppercase tracking-wider">
                    1-Click Outreach Pitch Generator
                  </h3>
                </div>
                <p className="text-[11px] text-slate-400">
                  Generate tailored LinkedIn connection notes and cold emails grounded in your matching tech stack.
                </p>
                <div className="grid grid-cols-3 gap-2 text-xs">
                  <input
                    type="text"
                    value={candidateName}
                    onChange={(e) => setCandidateName(e.target.value)}
                    placeholder="Your Name"
                    className="bg-slate-950 border border-slate-800 rounded-lg p-2 text-slate-200 text-xs focus:outline-none"
                  />
                  <input
                    type="text"
                    value={targetRole}
                    onChange={(e) => setTargetRole(e.target.value)}
                    placeholder="Target Role"
                    className="bg-slate-950 border border-slate-800 rounded-lg p-2 text-slate-200 text-xs focus:outline-none"
                  />
                  <input
                    type="text"
                    value={targetCompany}
                    onChange={(e) => setTargetCompany(e.target.value)}
                    placeholder="Target Company"
                    className="bg-slate-950 border border-slate-800 rounded-lg p-2 text-slate-200 text-xs focus:outline-none"
                  />
                </div>
                <button
                  onClick={handleGenerateOutreach}
                  disabled={outreachLoading}
                  className="w-full py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-medium transition"
                >
                  {outreachLoading ? "Drafting..." : "Generate Recruiter Outreach Notes"}
                </button>

                {outreachData && (
                  <div className="space-y-3 pt-2">
                    <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 space-y-1.5">
                      <div className="flex justify-between items-center text-[11px]">
                        <span className="font-semibold text-indigo-400">LinkedIn Note (&lt;300 chars)</span>
                        <button
                          onClick={() => copyToClipboard(outreachData.linkedin_note, "pitch")}
                          className="text-slate-400 hover:text-slate-200 flex items-center space-x-1"
                        >
                          {copiedPitch === "pitch" ? (
                            <Check className="w-3 h-3 text-emerald-400" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                          <span>Copy</span>
                        </button>
                      </div>
                      <p className="text-xs text-slate-300 leading-normal font-sans">
                        {outreachData.linkedin_note}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Right: Match Score & Skill Matrix (7 cols) */}
            <div className="lg:col-span-7 space-y-5">
              {matchReport ? (
                <>
                  {/* Match Score Card */}
                  <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="space-y-1">
                        <div className="flex items-center space-x-3">
                          <span
                            className={`text-4xl font-extrabold font-mono ${getScoreColor(
                              matchReport.match_score
                            ).split(" ")[0]}`}
                          >
                            {matchReport.match_score}%
                          </span>
                          <span
                            className={`text-xs px-2.5 py-1 rounded-full font-semibold border ${getScoreColor(
                              matchReport.match_score
                            )}`}
                          >
                            {matchReport.verdict.badge}
                          </span>
                        </div>
                        <p className="text-xs text-slate-300">{matchReport.verdict.message}</p>
                      </div>
                      {matchReport.years_experience_required && (
                        <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-right">
                          <span className="text-[10px] text-slate-500 uppercase tracking-wider block">
                            Experience Required
                          </span>
                          <span className="text-xs font-semibold text-indigo-400">
                            {matchReport.years_experience_required}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Recommendations */}
                    <div className="space-y-2 pt-2 border-t border-slate-800/80">
                      {matchReport.recommendations?.map((rec: any, idx: number) => (
                        <div
                          key={idx}
                          className="p-3 bg-slate-950/70 rounded-xl border border-slate-800/80 text-xs space-y-1"
                        >
                          <div className="flex items-center space-x-2">
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                rec.priority === "high" ? "bg-rose-400" : "bg-indigo-400"
                              }`}
                            />
                            <p className="font-semibold text-slate-200">{rec.action}</p>
                          </div>
                          <p className="text-[11px] text-slate-400 leading-normal pl-3.5">{rec.detail}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Side-by-Side Skills Matrix */}
                  <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
                    <h3 className="text-xs font-semibold text-slate-200 uppercase tracking-wider">
                      Technical Skills Breakdown
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {/* Matched Skills */}
                      <div className="p-4 bg-slate-950 rounded-xl border border-emerald-500/20 space-y-2">
                        <div className="flex items-center space-x-2 text-emerald-400 text-xs font-semibold">
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Matched Skills ({matchReport.skills_analysis.matched_count})</span>
                        </div>
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {matchReport.skills_analysis.matched_skills.map((s: string) => (
                            <span
                              key={s}
                              className="px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-300 border border-emerald-500/30 text-xs uppercase font-mono"
                            >
                              {s}
                            </span>
                          ))}
                        </div>
                      </div>

                      {/* Missing Skills */}
                      <div className="p-4 bg-slate-950 rounded-xl border border-rose-500/20 space-y-2">
                        <div className="flex items-center space-x-2 text-rose-400 text-xs font-semibold">
                          <XCircle className="w-4 h-4" />
                          <span>Missing Core Requirements ({matchReport.skills_analysis.missing_count})</span>
                        </div>
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {matchReport.skills_analysis.missing_skills.length > 0 ? (
                            matchReport.skills_analysis.missing_skills.map((s: string) => (
                              <span
                                key={s}
                                className="px-2 py-0.5 rounded-md bg-rose-500/10 text-rose-300 border border-rose-500/30 text-xs uppercase font-mono"
                              >
                                {s}
                              </span>
                            ))
                          ) : (
                            <span className="text-xs text-slate-500">None! 100% Core Skill Match.</span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* High-frequency missing keywords */}
                    {matchReport.missing_top_keywords?.length > 0 && (
                      <div className="pt-2">
                        <span className="text-[11px] text-slate-400 block mb-1.5">
                          High-Frequency JD Terms Missing from Your Resume:
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {matchReport.missing_top_keywords.map((kw: string) => (
                            <span
                              key={kw}
                              className="px-2 py-0.5 rounded bg-amber-500/10 text-amber-300 border border-amber-500/20 text-xs"
                            >
                              +{kw}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <div className="h-full flex items-center justify-center p-12 text-center border-2 border-dashed border-slate-800 rounded-2xl">
                  <div className="space-y-2">
                    <Layers className="w-8 h-8 text-slate-600 mx-auto" />
                    <p className="text-sm text-slate-400">
                      Paste a Job Description and click &quot;Calculate JD Match Score&quot;
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ======================= TAB 3: FRESHNESS RADAR ======================= */}
        {activeTab === "radar" && (
          <div className="space-y-5">
            {/* Filter Bar */}
            <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-4 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-center space-x-3">
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={jobQuery}
                    onChange={(e) => setJobQuery(e.target.value)}
                    placeholder="Filter by keyword (e.g. python, fastapi)"
                    className="bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-indigo-500 w-64"
                  />
                </div>
                <div className="flex items-center bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs">
                  {[
                    { label: "Past 24h (Early Window)", hours: 24 },
                    { label: "Past 48h", hours: 48 },
                    { label: "Past 7 Days", hours: 168 },
                  ].map((f) => (
                    <button
                      key={f.hours}
                      onClick={() => {
                        setFreshHours(f.hours);
                        handleFetchRadar();
                      }}
                      className={`px-3 py-1 rounded-lg transition ${
                        freshHours === f.hours ? "bg-indigo-600 text-white font-medium" : "text-slate-400"
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center space-x-3">
                <span className="text-xs text-slate-400 font-mono">
                  {radarJobs.length} active roles ranked by resume match
                </span>
                <button
                  onClick={handleFetchRadar}
                  disabled={radarLoading}
                  className="px-3.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-medium transition flex items-center space-x-1"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${radarLoading ? "animate-spin" : ""}`} />
                  <span>Refresh Radar</span>
                </button>
              </div>
            </div>

            {/* Job Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {radarJobs.map((job: any) => (
                <div
                  key={job.id}
                  className="bg-slate-900/60 border border-slate-800 hover:border-indigo-500/40 rounded-2xl p-5 shadow-xl transition flex flex-col justify-between space-y-4 group"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[10px] text-slate-500 font-mono uppercase tracking-wider block">
                          {job.company_name}
                        </span>
                        <h4 className="text-sm font-semibold text-slate-100 group-hover:text-indigo-400 transition line-clamp-1">
                          {job.title}
                        </h4>
                      </div>
                      <span
                        className={`text-xs px-2 py-0.5 rounded-full font-mono font-bold border shrink-0 ${getScoreColor(
                          job.match_score
                        )}`}
                      >
                        {job.match_score}% Match
                      </span>
                    </div>

                    <div className="flex items-center space-x-2 text-[11px] text-slate-400">
                      <span
                        className={`px-2 py-0.5 rounded font-medium flex items-center space-x-1 ${
                          job.is_early_apply_window
                            ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/30"
                            : "bg-slate-800 text-slate-400"
                        }`}
                      >
                        <Clock className="w-3 h-3" />
                        <span>{job.freshness_badge}</span>
                      </span>
                      <span>•</span>
                      <span>{job.location}</span>
                    </div>

                    <p className="text-xs text-slate-400 line-clamp-3 leading-relaxed">
                      {job.description?.replace(/<[^>]*>?/gm, "") || "No description provided."}
                    </p>

                    {/* Matched tags */}
                    <div className="flex flex-wrap gap-1">
                      {job.matched_skills?.slice(0, 4).map((s: string) => (
                        <span
                          key={s}
                          className="px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-300 text-[10px] font-mono"
                        >
                          ✓ {s}
                        </span>
                      ))}
                      {job.missing_skills?.slice(0, 2).map((s: string) => (
                        <span
                          key={s}
                          className="px-1.5 py-0.5 rounded bg-rose-500/10 text-rose-300 text-[10px] font-mono"
                        >
                          missing: {s}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between">
                    <button
                      onClick={() => {
                        setJdText(
                          `${job.title} at ${job.company_name}\n\n${job.description?.replace(
                            /<[^>]*>?/gm,
                            ""
                          )}`
                        );
                        setTargetRole(job.title);
                        setTargetCompany(job.company_name);
                        setActiveTab("matcher");
                      }}
                      className="text-xs text-indigo-400 hover:text-indigo-300 transition flex items-center space-x-1"
                    >
                      <span>Match & Tailor</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                    {job.url && (
                      <a
                        href={job.url}
                        target="_blank"
                        rel="noreferrer"
                        className="px-3 py-1 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-medium transition flex items-center space-x-1"
                      >
                        <span>Apply Early</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      {/* Bullet Rewrite Modal / Overlay */}
      {selectedBullet && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-2xl w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Sparkles className="w-5 h-5 text-indigo-400" />
                <h3 className="text-sm font-semibold text-slate-100 uppercase tracking-wider">
                  Google X-Y-Z Bullet Optimizer
                </h3>
              </div>
              <button
                onClick={() => setSelectedBullet("")}
                className="text-slate-400 hover:text-slate-200 text-lg leading-none"
              >
                ×
              </button>
            </div>

            <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 space-y-1">
              <span className="text-[10px] text-slate-500 uppercase tracking-wider block">
                Current Original Bullet
              </span>
              <p className="text-xs text-slate-300">{selectedBullet}</p>
            </div>

            <div className="space-y-3">
              <span className="text-xs font-semibold text-slate-200 block">
                High-Impact Engineering Formulations:
              </span>
              {rewriting ? (
                <div className="p-6 text-center text-xs text-slate-400">Synthesizing formulations...</div>
              ) : (
                rewriteData?.suggestions?.map((sug: any, i: number) => (
                  <div
                    key={i}
                    className="p-3.5 bg-slate-950/80 rounded-xl border border-slate-800 hover:border-indigo-500/40 transition space-y-2"
                  >
                    <div className="flex justify-between items-center">
                      <span className="text-[11px] font-semibold text-indigo-400">{sug.formula}</span>
                      <button
                        onClick={() => copyToClipboard(sug.text, "bullet", i)}
                        className="text-xs text-slate-400 hover:text-slate-200 flex items-center space-x-1"
                      >
                        {copiedIndex === i ? (
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        <span>{copiedIndex === i ? "Copied" : "Copy"}</span>
                      </button>
                    </div>
                    <p className="text-xs text-slate-200 leading-relaxed font-sans">{sug.text}</p>
                    <p className="text-[10px] text-slate-400 italic">Why: {sug.why}</p>
                  </div>
                ))
              )}
            </div>

            <div className="pt-2 flex justify-end">
              <button
                onClick={() => setSelectedBullet("")}
                className="px-4 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-medium"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
