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
  PenTool,
  Plus,
  Play,
  FileSpreadsheet,
  HelpCircle,
  Sliders,
  MapPin,
  Globe,
  Building2
} from "lucide-react";

const API_BASE = "http://127.0.0.1:8001/api/v1";

const SAMPLE_RESUME = `RAJ PODDAR
Software Engineer | Full-Stack & AI | Next.js | TypeScript | Node.js | Python | FastAPI | PostgreSQL
rajpoddar8907@gmail.com | +91-9073066073 | Kolkata, India
Portfolio: https://rajakrp18.github.io/PortfolioMine | GitHub: https://github.com/rajakrp18 | LinkedIn: https://linkedin.com/in/raj-poddar-23a0841bb

PROFESSIONAL SUMMARY
Software Engineer with hands-on experience building full-stack web applications, asynchronous REST APIs, and applied AI pipelines using TypeScript, Next.js, Node.js, Python, FastAPI, and PostgreSQL. Focused on clean modular architecture, low-latency API design, and shipping scalable products.

WORK EXPERIENCE & PROJECTS
Software Engineer (Full-Stack & Applied AI) — Independent & Production Deployments (2023 - Present)
• Architected async REST microservices using FastAPI and PostgreSQL, reducing p95 API response times by 42% across high-concurrency requests.
• Engineered an automated vector-similarity matching engine using Hugging Face Sentence Transformers and PostgreSQL pgvector, cutting candidate-job retrieval latency to under 120ms.
• Containerized end-to-end full-stack environments with Docker and GitHub Actions CI/CD, eliminating environment drift and accelerating deployment cycle times by 65%.
• Developed responsive client dashboards using Next.js 14 (App Router), TypeScript, and Tailwind CSS with sub-second page transitions.

TECHNICAL SKILLS
Languages: Python, TypeScript, JavaScript, SQL, HTML5, CSS3
Frameworks & Libraries: FastAPI, Node.js, Express, Next.js, React, Tailwind CSS
Databases & Cloud: PostgreSQL, pgvector, Redis, Docker, Git, REST APIs, Linux

EDUCATION
Master of Computer Applications (MCA) — JIS College of Engineering (2024)
Bachelor of Science (B.Sc.) — Kanchrapara College (2022)`;

const SAMPLE_JD = `We are looking for a Software Engineer to join our core product engineering team.

Key Requirements:
- Hands-on experience developing web applications with Python, FastAPI, TypeScript, or Next.js.
- Solid understanding of relational database schema design and optimization using PostgreSQL.
- Experience with asynchronous REST APIs, caching with Redis, and containerization with Docker.
- Familiarity with vector search, embeddings, or applied AI pipelines is a strong plus.
- Proven track record of improving latency, query performance, and shipping reliable code.
- Strong problem-solving mindset and passion for building high-quality developer-facing software.`;

interface AppliedJob {
  id: string;
  title: string;
  company_name: string;
  match_score: number;
  url: string;
  status: "Saved" | "Applied" | "Interview" | "Offer" | "Rejected";
  date: string;
  experience?: string;
  notes?: string;
}

export default function MatchStackApp() {
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [activeTab, setActiveTab] = useState<"scanner" | "matcher" | "autoApply" | "coverLetter" | "radar" | "tracker">("scanner");
  const [backendStatus, setBackendStatus] = useState<"checking" | "online" | "offline">("checking");

  // Scanner state (no dummy values auto-loaded)
  const [inputMode, setInputMode] = useState<"upload" | "text">("upload");
  const [resumeText, setResumeText] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [parseDetails, setParseDetails] = useState<any>(null);
  const [atsReport, setAtsReport] = useState<any>(null);
  const [scanning, setScanning] = useState(false);
  const [filterSeverity, setFilterSeverity] = useState<string>("all");
  const [isDragging, setIsDragging] = useState(false);
  const [isStreamExpanded, setIsStreamExpanded] = useState(false);
  const [streamViewMode, setStreamViewMode] = useState<"text" | "links">("text");

  // Bullet Rewrite state
  const [selectedBullet, setSelectedBullet] = useState<string>("");
  const [rewriteData, setRewriteData] = useState<any>(null);
  const [rewriting, setRewriting] = useState(false);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  // Matcher state (empty by default)
  const [jdText, setJdText] = useState("");
  const [matching, setMatching] = useState(false);
  const [matchReport, setMatchReport] = useState<any>(null);

  // Candidate Profile (Preloaded with user real details)
  const [candidateProfile, setCandidateProfile] = useState({
    fullName: "Raj Poddar",
    role: "Software Engineer",
    email: "rajpoddar8907@gmail.com",
    phone: "+91-9073066073",
    linkedin: "https://linkedin.com/in/raj-poddar-23a0841bb",
    github: "https://github.com/rajakrp18",
    portfolio: "https://rajakrp18.github.io/PortfolioMine",
    location: "Kolkata, India (Open to Remote & Relocation)",
    noticePeriod: "Immediate / 15 Days",
    workAuth: "Authorized for Software Engineering roles",
    primarySkills: ["Python", "FastAPI", "TypeScript", "Next.js", "PostgreSQL", "Docker"]
  });

  // Auto-Apply Copilot state
  const [autoApplyTargetCompany, setAutoApplyTargetCompany] = useState("Cloudflare");
  const [autoApplyTargetRole, setAutoApplyTargetRole] = useState("Software Engineer");
  const [autoApplyJobUrl, setAutoApplyJobUrl] = useState("https://boards.greenhouse.io/cloudflare");
  const [screenerQuestionType, setScreenerQuestionType] = useState<"why_company" | "technical_achievement" | "compensation_and_notice" | "custom">("why_company");
  const [customScreenerQuestion, setCustomScreenerQuestion] = useState("");
  const [screenerAnswers, setScreenerAnswers] = useState<Record<string, string>>({});
  const [generatingAnswers, setGeneratingAnswers] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  // Outreach & Cover Letter state
  const [targetCompany, setTargetCompany] = useState("Cloudflare");
  const [targetRole, setTargetRole] = useState("Software Engineer");
  const [coverLetterTone, setCoverLetterTone] = useState<"technical" | "concise" | "startup">("technical");
  const [coverLetterText, setCoverLetterText] = useState<string>("");
  const [coverLetterSubject, setCoverLetterSubject] = useState<string>("");
  const [generatingLetter, setGeneratingLetter] = useState(false);
  const [copiedLetter, setCopiedLetter] = useState(false);
  const [copiedSubject, setCopiedSubject] = useState(false);

  // Recruiter Pitch state
  const [outreachData, setOutreachData] = useState<any>(null);
  const [outreachLoading, setOutreachLoading] = useState(false);
  const [copiedPitch, setCopiedPitch] = useState<string | null>(null);

  // Job Radar state
  const [freshHours, setFreshHours] = useState<number>(48);
  const [jobQuery, setJobQuery] = useState("python");
  const [radarJobs, setRadarJobs] = useState<any[]>([]);
  const [radarLoading, setRadarLoading] = useState(false);
  const [jobFilter, setJobFilter] = useState<"all" | "high" | "early">("all");
  const [jobLocation, setJobLocation] = useState<"all" | "india" | "remote" | "hybrid">("all");
  const [jobRoleFilter, setJobRoleFilter] = useState<"all" | "backend" | "fullstack" | "ai" | "devops">("all");
  const [jobExpFilter, setJobExpFilter] = useState<"all" | "entry" | "mid" | "senior" | "lead">("all");

  // Application Tracker state (empty initial, persistent localStorage)
  const [appliedJobs, setAppliedJobs] = useState<AppliedJob[]>([]);
  const [trackerFilter, setTrackerFilter] = useState<string>("all");
  const [showAddModal, setShowAddModal] = useState(false);
  const [newJobTitle, setNewJobTitle] = useState("");
  const [newJobCompany, setNewJobCompany] = useState("");
  const [newJobUrl, setNewJobUrl] = useState("");
  const [newJobExperience, setNewJobExperience] = useState("2-5 Yrs (Mid-Level)");
  const [newJobStatus, setNewJobStatus] = useState<AppliedJob["status"]>("Applied");
  const [newJobNotes, setNewJobNotes] = useState("");

  const isDark = theme === "dark";

  const checkBackendHealth = async () => {
    try {
      const res = await fetch("http://127.0.0.1:8001/", { method: "GET" });
      if (res.ok) {
        setBackendStatus("online");
        return;
      }
    } catch {}
    try {
      const res2 = await fetch("http://localhost:8001/", { method: "GET" });
      if (res2.ok) {
        setBackendStatus("online");
        return;
      }
    } catch {}
    setBackendStatus("offline");
  };

  // Check backend health with periodic retry & load saved tracker data
  useEffect(() => {
    checkBackendHealth();
    const interval = setInterval(checkBackendHealth, 3000);

    const saved = localStorage.getItem("matchstack_applied_jobs");
    if (saved) {
      try {
        setAppliedJobs(JSON.parse(saved));
      } catch {
        setAppliedJobs([]);
      }
    }
    return () => clearInterval(interval);
  }, []);

  // Save tracker changes to localStorage
  useEffect(() => {
    localStorage.setItem("matchstack_applied_jobs", JSON.stringify(appliedJobs));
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

  const handleFileUpload = async (fileToUpload?: File) => {
    const file = fileToUpload || selectedFile;
    if (!file) return;
    setSelectedFile(file);
    setUploadError(null);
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
        setResumeText(data.parse_details.raw_text || "");
        setBackendStatus("online");
        setUploadError(null);
      } else {
        const errJson = await res.json().catch(() => ({}));
        setUploadError(errJson.detail || `Upload failed with status code ${res.status}`);
        setBackendStatus("offline");
      }
    } catch {
      setUploadError("Could not reach backend at http://127.0.0.1:8001. Please make sure uvicorn is running.");
      setBackendStatus("offline");
    } finally {
      setScanning(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileUpload(e.dataTransfer.files[0]);
    }
  };

  const handleRewriteBullet = async (bullet: string) => {
    setSelectedBullet(bullet);
    setRewriting(true);
    setRewriteData(null);
    try {
      const res = await fetch(`${API_BASE}/bullets/rewrite`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bullet, target_role: candidateProfile.role }),
      });
      if (res.ok) {
        const data = await res.json();
        setRewriteData(data);
      }
    } catch {
    } finally {
      setRewriting(false);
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
      if (res.ok) {
        const data = await res.json();
        setMatchReport(data);
      }
    } catch {
    } finally {
      setMatching(false);
    }
  };

  const handleGenerateOutreach = async () => {
    setOutreachLoading(true);
    try {
      const res = await fetch(`${API_BASE}/outreach/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          candidate_name: candidateProfile.fullName,
          target_role: targetRole,
          company_name: targetCompany,
          top_skills: candidateProfile.primarySkills,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setOutreachData(data);
      }
    } catch {
    } finally {
      setOutreachLoading(false);
    }
  };

  const handleGenerateCoverLetter = async () => {
    setGeneratingLetter(true);
    try {
      const res = await fetch(`${API_BASE}/cover-letter/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          candidate_name: candidateProfile.fullName,
          target_role: targetRole,
          company_name: targetCompany,
          top_skills: candidateProfile.primarySkills,
          jd_text: jdText,
          tone: coverLetterTone
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setCoverLetterSubject(data.subject);
        setCoverLetterText(data.body);
      }
    } catch {
    } finally {
      setGeneratingLetter(false);
    }
  };

  const handleGenerateScreenerAnswers = async () => {
    setGeneratingAnswers(true);
    try {
      const res = await fetch(`${API_BASE}/auto-apply/answers`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          candidate_name: candidateProfile.fullName,
          target_role: autoApplyTargetRole,
          company_name: autoApplyTargetCompany,
          top_skills: candidateProfile.primarySkills,
          custom_question: customScreenerQuestion || undefined
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setScreenerAnswers(data);
      }
    } catch {
    } finally {
      setGeneratingAnswers(false);
    }
  };

  const handleFetchRadar = async (
    loc: string = jobLocation,
    role: string = jobRoleFilter,
    exp: string = jobExpFilter,
    hours: number = freshHours,
    query: string = jobQuery
  ) => {
    setRadarLoading(true);
    try {
      const res = await fetch(`${API_BASE}/jobs/radar`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          resume_text: resumeText || SAMPLE_RESUME,
          detected_skills: atsReport?.detected_skills || {},
          query: query,
          max_hours: hours,
          location: loc,
          role: role,
          experience: exp,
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
    if (activeTab === "autoApply" && Object.keys(screenerAnswers).length === 0) handleGenerateScreenerAnswers();
  }, [activeTab]);

  const handleApplyAndTrack = (job: any) => {
    const newEntry: AppliedJob = {
      id: `job-${Date.now()}`,
      title: job.title,
      company_name: job.company_name,
      match_score: job.match_score || 85,
      url: job.url || "#",
      status: "Applied",
      date: new Date().toLocaleDateString(),
      experience: job.experience_level || "2-5 Yrs (Mid)",
      notes: `Applied via ${job.source || "Direct ATS"}`
    };
    setAppliedJobs((prev) => [newEntry, ...prev.filter((j) => j.title !== job.title || j.company_name !== job.company_name)]);
    if (job.url && job.url !== "#") {
      window.open(job.url, "_blank");
    }
  };

  const handleAddManualJob = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newJobTitle.trim() || !newJobCompany.trim()) return;
    const newEntry: AppliedJob = {
      id: `manual-${Date.now()}`,
      title: newJobTitle.trim(),
      company_name: newJobCompany.trim(),
      match_score: 90,
      url: newJobUrl.trim() || "#",
      status: newJobStatus,
      date: new Date().toLocaleDateString(),
      experience: newJobExperience,
      notes: newJobNotes.trim()
    };
    setAppliedJobs((prev) => [newEntry, ...prev]);
    setNewJobTitle("");
    setNewJobCompany("");
    setNewJobUrl("");
    setNewJobNotes("");
    setShowAddModal(false);
  };

  const updateJobStatus = (id: string, status: AppliedJob["status"]) => {
    setAppliedJobs((prev) =>
      prev.map((j) => (j.id === id ? { ...j, status } : j))
    );
  };

  const deleteJob = (id: string) => {
    setAppliedJobs((prev) => prev.filter((j) => j.id !== id));
  };

  const exportTrackerCSV = () => {
    if (appliedJobs.length === 0) return;
    const headers = ["Company", "Role", "Experience", "Status", "Match Score", "Date Applied", "URL", "Notes"];
    const rows = appliedJobs.map((j) => [
      `"${j.company_name.replace(/"/g, '""')}"`,
      `"${j.title.replace(/"/g, '""')}"`,
      `"${j.experience || "2-5 Yrs (Mid)"}"`,
      `"${j.status}"`,
      `"${j.match_score}%"`,
      `"${j.date}"`,
      `"${j.url}"`,
      `"${(j.notes || "").replace(/"/g, '""')}"`
    ]);
    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `MatchStack_Job_Tracker_${new Date().toISOString().split("T")[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const copyToClipboard = (text: string, fieldKey: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(fieldKey);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const downloadCoverLetterTxt = () => {
    const element = document.createElement("a");
    const file = new Blob([coverLetterText], { type: "text/plain" });
    element.href = URL.createObjectURL(file);
    element.download = `Cover_Letter_${candidateProfile.fullName.replace(/\s+/g, "_")}_${targetCompany}.txt`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  const filteredJobs = radarJobs.filter((j) => {
    if (jobFilter === "high" && j.match_score < 75) return false;
    if (jobFilter === "early" && !j.is_early_apply_window) return false;
    if (jobLocation === "india" && !j.is_india && !j.location?.toLowerCase().includes("india")) return false;
    if (jobLocation === "remote" && !j.remote && !j.location?.toLowerCase().includes("remote") && !j.location?.toLowerCase().includes("worldwide")) return false;
    if (jobLocation === "hybrid" && !j.is_hybrid && !j.location?.toLowerCase().includes("hybrid")) return false;
    if (jobRoleFilter === "backend" && !["backend", "python", "fastapi", "api", "systems", "database"].some((k) => j.title.toLowerCase().includes(k))) return false;
    if (jobRoleFilter === "fullstack" && !["full stack", "fullstack", "web", "next", "react", "typescript"].some((k) => j.title.toLowerCase().includes(k))) return false;
    if (jobRoleFilter === "ai" && !["ai", "machine learning", "ml", "nlp", "data"].some((k) => j.title.toLowerCase().includes(k))) return false;
    if (jobRoleFilter === "devops" && !["devops", "cloud", "platform", "sre", "kubernetes"].some((k) => j.title.toLowerCase().includes(k))) return false;
    if (jobExpFilter === "entry" && j.experience_category !== "entry" && !j.experience_level?.includes("0-2") && !j.title.toLowerCase().includes("junior") && !j.title.toLowerCase().includes("entry")) return false;
    if (jobExpFilter === "mid" && j.experience_category !== "mid" && !j.experience_level?.includes("2-5")) return false;
    if (jobExpFilter === "senior" && j.experience_category !== "senior" && !j.experience_level?.includes("5+") && !j.title.toLowerCase().includes("senior")) return false;
    if (jobExpFilter === "lead" && j.experience_category !== "lead" && !["lead", "staff", "principal"].some((k) => j.title.toLowerCase().includes(k))) return false;
    return true;
  });

  const filteredTrackerJobs = appliedJobs.filter((j) => {
    if (trackerFilter === "all") return true;
    return j.status.toLowerCase() === trackerFilter.toLowerCase();
  });

  // Bookmarklet script string
  const bookmarkletCode = `javascript:(function(){const d={"name":"${candidateProfile.fullName}","first_name":"${candidateProfile.fullName.split(" ")[0]}","last_name":"${candidateProfile.fullName.split(" ").slice(1).join(" ")}","email":"${candidateProfile.email}","phone":"${candidateProfile.phone}","linkedin":"${candidateProfile.linkedin}","github":"${candidateProfile.github}","website":"${candidateProfile.portfolio}","portfolio":"${candidateProfile.portfolio}"};for(const[k,v] of Object.entries(d)){document.querySelectorAll('input,textarea').forEach(el=>{const id=(el.id||'').toLowerCase();const n=(el.name||'').toLowerCase();const p=(el.placeholder||'').toLowerCase();if(id.includes(k)||n.includes(k)||p.includes(k)){el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));}});}alert('MatchStack: Candidate details autofilled!');})();`;

  // Dynamic Theme Styling based on requested Color Hunt Nordic Slate & Mint Palette
  // Colors: #131B2B (Deep Navy), #2F4A63 (Steel Blue), #5B91A3 (Aegean Teal), #CFEAE0 (Soft Mint)
  const themeClass = isDark
    ? "bg-[#131B2B] text-slate-100 selection:bg-[#5B91A3] selection:text-white"
    : "bg-[#F2F6F5] text-[#131B2B] selection:bg-[#2F4A63] selection:text-[#CFEAE0]";

  const cardClass = isDark
    ? "bg-[#1A2538]/95 border border-[#2F4A63] shadow-xl backdrop-blur-md hover:border-[#5B91A3]/60 transition-all duration-200"
    : "bg-white border border-[#D5E2DF] shadow-[0_3px_15px_rgba(19,27,43,0.05)] hover:shadow-[0_8px_25px_rgba(19,27,43,0.08)] hover:border-[#B7CCC7] transition-all duration-200";

  const inputClass = isDark
    ? "bg-[#0F1724] border border-[#2F4A63] text-slate-200 placeholder-slate-500 focus:border-[#5B91A3] focus:ring-1 focus:ring-[#5B91A3]/30"
    : "bg-[#F8FBFA] border border-[#CBDCD7] text-[#131B2B] placeholder-slate-400 focus:bg-white focus:border-[#2F4A63] focus:ring-2 focus:ring-[#CFEAE0]";

  const labelClass = isDark ? "text-[#94A3B8]" : "text-[#486581] font-medium";
  const headingClass = isDark ? "text-white font-bold" : "text-[#131B2B] font-bold";

  return (
    <div className={`min-h-screen font-sans transition-colors duration-200 ${isDark ? "dark" : ""} ${themeClass}`}>
      {/* ═══════════════ EXPANDED HEADER ═══════════════ */}
      <header className={`sticky top-0 z-50 border-b ${
        isDark ? "border-[#2F4A63]/80 bg-[#131B2B]/95 backdrop-blur-xl" : "border-[#D5E2DF] bg-white/95 backdrop-blur-xl shadow-sm"
      }`}>
        <div className="max-w-[1720px] w-full mx-auto px-4 sm:px-6 xl:px-10 py-3.5 flex items-center justify-between">
          {/* Logo */}
          <div className="flex items-center space-x-3.5">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-[#131B2B] via-[#2F4A63] to-[#5B91A3] border border-[#5B91A3]/40 flex items-center justify-center shadow-lg shadow-[#2F4A63]/30">
              <Zap className="w-5 h-5 text-[#CFEAE0]" strokeWidth={2.5} />
            </div>
            <div>
              <div className="flex items-baseline space-x-2">
                <span className={`font-black text-xl tracking-tight ${headingClass}`}>MatchStack</span>
                <span className={`text-[10px] uppercase tracking-wider px-2.5 py-0.5 rounded-full border shadow-sm ${
                  isDark
                    ? "bg-[#2F4A63]/80 text-[#CFEAE0] border-[#5B91A3]/60 font-bold"
                    : "bg-[#CFEAE0] text-[#131B2B] border-[#5B91A3]/60 font-black"
                }`}>
                  ATS & Copilot
                </span>
              </div>
              <p className={`text-xs ${labelClass}`}>Deterministic Parser, Fresh Radar & 1-Click Auto-Apply</p>
            </div>
          </div>

          {/* Navigation Tabs (6 TABS) */}
          <nav className={`flex items-center p-1 rounded-xl border ${
            isDark ? "bg-[#0F1724] border-[#2F4A63]" : "bg-[#E5EFEB] border-[#D5E2DF]"
          }`}>
            {[
              { id: "scanner", icon: ShieldAlert, label: "ATS Scanner" },
              { id: "matcher", icon: Layers, label: "JD Matcher" },
              { id: "autoApply", icon: Zap, label: "Auto-Apply Copilot" },
              { id: "coverLetter", icon: PenTool, label: "Cover Letter Maker" },
              { id: "radar", icon: TrendingUp, label: "Job Radar" },
              { id: "tracker", icon: CheckSquare, label: "Tracker" },
            ].map(({ id, icon: Icon, label }) => (
              <button
                key={id}
                onClick={() => setActiveTab(id as any)}
                className={`flex items-center space-x-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all duration-150 ${
                  activeTab === id
                    ? "bg-[#2F4A63] text-[#CFEAE0] shadow-md border border-[#5B91A3]/40"
                    : isDark
                    ? "text-slate-400 hover:text-white hover:bg-[#1A2538]"
                    : "text-[#486581] hover:text-[#131B2B] hover:bg-[#D5E4E0]"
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
                  ? "border-[#2F4A63] bg-[#0F1724] hover:bg-[#1A2538] text-amber-400"
                  : "border-[#D5E2DF] bg-white hover:bg-[#E5EFEB] text-[#131B2B]"
              }`}
              title="Toggle Theme"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <div
              onClick={checkBackendHealth}
              className={`flex items-center space-x-2 px-3 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer hover:opacity-90 transition ${
                backendStatus === "online"
                  ? isDark
                    ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400"
                    : "bg-emerald-50 border-emerald-300 text-emerald-700"
                  : isDark
                  ? "bg-rose-500/10 border-rose-500/30 text-rose-400"
                  : "bg-rose-50 border-rose-300 text-rose-700"
              }`}
              title="Click to re-check API connection"
            >
              <span className={`w-2 h-2 rounded-full ${backendStatus === "online" ? "bg-emerald-500 animate-pulse" : "bg-rose-500"}`} />
              <span>{backendStatus === "online" ? "API :8001 Online" : "API Offline (Click to retry)"}</span>
            </div>
          </div>
        </div>
      </header>

      {/* ═══════════════ EXPANDED MAIN CANVAS (FULL WIDTH UTILIZED) ═══════════════ */}
      <main className="max-w-[1720px] w-full mx-auto px-4 sm:px-6 xl:px-10 py-7 space-y-7">

        {/* ========================================================
            TAB 1: ATS SCANNER & EXPANDABLE STREAM INSPECTOR
        ======================================================== */}
        {activeTab === "scanner" && (
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-7">
            {/* Left 5 Cols: Input & Stream */}
            <div className="xl:col-span-5 space-y-6">
              {/* Upload Card */}
              <div className={`rounded-2xl p-6 lg:p-7 ${cardClass}`}>
                <div className="flex items-center justify-between mb-5">
                  <div className="flex items-center space-x-2.5">
                    <FileText className="w-5 h-5 text-indigo-500" />
                    <span className={`text-sm font-bold uppercase tracking-wider ${headingClass}`}>Resume Input</span>
                  </div>
                  <div className={`flex items-center rounded-lg border p-0.5 text-xs ${
                    isDark ? "bg-slate-950 border-slate-800" : "bg-slate-100 border-slate-200"
                  }`}>
                    <button
                      onClick={() => setInputMode("upload")}
                      className={`px-3 py-1 rounded-md transition font-medium ${
                        inputMode === "upload" ? "bg-[#2F4A63] text-[#CFEAE0] font-bold shadow-sm" : labelClass
                      }`}
                    >
                      Upload File
                    </button>
                    <button
                      onClick={() => setInputMode("text")}
                      className={`px-3 py-1 rounded-md transition font-medium ${
                        inputMode === "text" ? "bg-[#2F4A63] text-[#CFEAE0] font-bold shadow-sm" : labelClass
                      }`}
                    >
                      Paste Text
                    </button>
                  </div>
                </div>

                {inputMode === "upload" ? (
                  <div className="space-y-4">
                    {!selectedFile ? (
                      <label
                        onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                        onDragLeave={() => setIsDragging(false)}
                        onDrop={handleDrop}
                        className={`flex flex-col items-center justify-center border-2 border-dashed rounded-2xl p-10 cursor-pointer transition-all ${
                          isDragging
                            ? "border-[#5B91A3] bg-[#5B91A3]/10 scale-[1.01]"
                            : isDark
                            ? "border-[#2F4A63] hover:border-[#5B91A3] bg-[#0F1724]/60"
                            : "border-[#CBDCD7] hover:border-[#5B91A3] bg-[#F8FBFA]"
                        }`}
                      >
                        <div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-3 border ${
                          isDark
                            ? "bg-[#2F4A63]/50 text-[#CFEAE0] border-[#5B91A3]/40"
                            : "bg-[#CFEAE0] text-[#131B2B] border-[#5B91A3]/50"
                        }`}>
                          <Upload className="w-6 h-6" />
                        </div>
                        <span className={`text-sm font-bold ${headingClass}`}>
                          Drop your resume (PDF or DOCX) here
                        </span>
                        <span className={`text-xs mt-1.5 ${labelClass}`}>
                          Or click to browse from your computer
                        </span>
                        <span className={`text-[11px] font-mono mt-3 px-3.5 py-1 rounded-full border shadow-sm ${
                          isDark
                            ? "bg-[#2F4A63]/70 text-[#CFEAE0] border-[#5B91A3]/50 font-semibold"
                            : "bg-[#CFEAE0] text-[#131B2B] border-[#5B91A3]/60 font-bold"
                        }`}>
                          Extracts plain text + PDF annotation links
                        </span>
                        <input
                          type="file"
                          accept=".pdf,.docx,.doc"
                          onChange={(e) => {
                            if (e.target.files?.[0]) {
                              const f = e.target.files[0];
                              setSelectedFile(f);
                              handleFileUpload(f);
                            }
                          }}
                          className="hidden"
                        />
                      </label>
                    ) : (
                      /* FILE SELECTED PANEL WITH PROMINENT "OK / RUN AUDIT" BUTTON */
                      <div className="space-y-3.5">
                        <div className={`p-4 rounded-xl border flex items-center justify-between ${
                          isDark ? "bg-[#0F1724] border-[#2F4A63]" : "bg-[#F8FBFA] border-[#CBDCD7]"
                        }`}>
                          <div className="flex items-center space-x-3.5 truncate pr-2">
                            <div className={`w-11 h-11 rounded-xl flex items-center justify-center font-bold text-xs shrink-0 border ${
                              isDark
                                ? "bg-[#2F4A63] text-[#CFEAE0] border-[#5B91A3]/40"
                                : "bg-[#CFEAE0] text-[#131B2B] border-[#5B91A3]/50 font-black"
                            }`}>
                              {selectedFile.name.endsWith(".pdf") ? "PDF" : "DOCX"}
                            </div>
                            <div className="truncate">
                              <p className={`text-sm font-bold truncate ${headingClass}`}>{selectedFile.name}</p>
                              <p className={`text-xs ${labelClass}`}>
                                {(selectedFile.size / 1024).toFixed(1)} KB • {selectedFile.type || "Document"}
                              </p>
                            </div>
                          </div>

                          <label className={`shrink-0 cursor-pointer text-xs font-bold px-3 py-1.5 rounded-lg border transition ${
                            isDark
                              ? "text-[#CFEAE0] border-[#5B91A3]/40 hover:bg-[#5B91A3]/20"
                              : "text-[#131B2B] border-[#5B91A3]/50 bg-[#CFEAE0]/40 hover:bg-[#CFEAE0]/80 font-bold"
                          }`}>
                            <span>Change File</span>
                            <input
                              type="file"
                              accept=".pdf,.docx,.doc"
                              onChange={(e) => {
                                if (e.target.files?.[0]) {
                                  const f = e.target.files[0];
                                  setSelectedFile(f);
                                  handleFileUpload(f);
                                }
                              }}
                              className="hidden"
                            />
                          </label>
                        </div>

                        {uploadError && (
                          <div className="p-4 rounded-xl border border-rose-500/30 bg-rose-500/10 text-rose-300 text-xs flex items-start space-x-2.5">
                            <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                            <div className="space-y-1">
                              <p className="font-bold">Backend Connection Error</p>
                              <p className="text-[11px] leading-relaxed">{uploadError}</p>
                            </div>
                          </div>
                        )}

                        {/* PROMINENT OK / RUN AUDIT ACTION BUTTON */}
                        <div className="pt-1 flex items-center gap-3">
                          <button
                            onClick={() => handleFileUpload(selectedFile)}
                            disabled={scanning}
                            className="w-full flex items-center justify-center space-x-2 py-3.5 rounded-xl bg-gradient-to-r from-[#2F4A63] to-[#5B91A3] hover:from-[#253B50] hover:to-[#4D7E8F] text-white text-xs font-bold shadow-md shadow-[#2F4A63]/30 transition disabled:opacity-50"
                          >
                            {scanning ? (
                              <>
                                <RefreshCw className="w-4 h-4 animate-spin text-[#CFEAE0]" />
                                <span>Auditing ATS Text Stream & Rules...</span>
                              </>
                            ) : (
                              <>
                                <Check className="w-4 h-4 text-[#CFEAE0]" />
                                <span>{atsReport ? "✓ Re-Run ATS Audit (OK)" : "Run ATS Audit (OK)"}</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-4">
                    <textarea
                      value={resumeText}
                      onChange={(e) => setResumeText(e.target.value)}
                      rows={12}
                      placeholder="Paste your raw resume text here..."
                      className={`w-full rounded-xl p-4 text-xs font-mono leading-relaxed resize-none focus:outline-none transition ${inputClass}`}
                    />
                    <div className="flex items-center justify-end">
                      <button
                        onClick={() => handleScanText(resumeText)}
                        disabled={scanning || !resumeText.trim()}
                        className="flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#2F4A63] to-[#5B91A3] hover:from-[#253B50] hover:to-[#4D7E8F] text-white text-xs font-bold shadow-md shadow-indigo-600/30 transition disabled:opacity-50"
                      >
                        {scanning ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Zap className="w-4 h-4" />}
                        <span>{scanning ? "Linting..." : "Run ATS Audit"}</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* EXPANDABLE ATS STREAM INSPECTOR */}
              {parseDetails && (
                <div className={`rounded-2xl p-6 lg:p-7 ${cardClass} space-y-4`}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2.5">
                      <Terminal className="w-4 h-4 text-emerald-500" />
                      <span className={`text-sm font-bold uppercase tracking-wider ${headingClass}`}>
                        ATS Bot Text Stream
                      </span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <div className={`flex rounded-lg border p-0.5 text-xs font-semibold ${
                        isDark ? "bg-slate-950 border-slate-800" : "bg-slate-100 border-slate-200"
                      }`}>
                        <button
                          onClick={() => setStreamViewMode("text")}
                          className={`px-2.5 py-1 rounded ${streamViewMode === "text" ? "bg-[#2F4A63] text-[#CFEAE0] font-bold shadow-sm" : labelClass}`}
                        >
                          Stream
                        </button>
                        <button
                          onClick={() => setStreamViewMode("links")}
                          className={`px-2.5 py-1 rounded ${streamViewMode === "links" ? "bg-[#2F4A63] text-[#CFEAE0] font-bold shadow-sm" : labelClass}`}
                        >
                          Links ({parseDetails.hyperlinks?.length || 0})
                        </button>
                      </div>
                      <button
                        onClick={() => setIsStreamExpanded(true)}
                        className={`p-1.5 rounded-lg border transition ${
                          isDark ? "border-slate-800 hover:bg-slate-800 text-slate-400" : "border-slate-200 hover:bg-slate-100 text-slate-600"
                        }`}
                        title="Expand Stream Fullscreen"
                      >
                        <Maximize2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <p className={`text-xs ${labelClass}`}>
                    What Workday & Greenhouse actually read. Single-column reading order ensures 0 scrambled sentences.
                  </p>

                  {streamViewMode === "text" ? (
                    <div className="max-h-64 overflow-y-auto rounded-xl bg-slate-950 p-4 font-mono text-xs text-emerald-400/90 leading-relaxed border border-slate-800">
                      {parseDetails.lines?.map((line: string, i: number) => (
                        <div key={i} className="flex hover:bg-slate-900/60 py-0.5">
                          <span className="w-8 select-none text-slate-600 text-right pr-3 shrink-0">{i + 1}</span>
                          <span className="whitespace-pre-wrap">{line}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="max-h-64 overflow-y-auto rounded-xl p-4 bg-slate-950 border border-slate-800 space-y-2">
                      <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                        PDF Annotation Links Extracted:
                      </span>
                      {parseDetails.hyperlinks?.length > 0 ? (
                        parseDetails.hyperlinks.map((link: string, i: number) => (
                          <div key={i} className="flex items-center space-x-2 text-indigo-400 font-mono text-xs">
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
            <div className="xl:col-span-7 space-y-6">
              {atsReport ? (
                <>
                  {/* HERO SCORE CARD */}
                  <div className={`rounded-2xl p-7 ${cardClass} relative overflow-hidden`}>
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                      <div className="flex items-center space-x-6">
                        <div className="relative w-28 h-28 shrink-0">
                          <svg className="w-28 h-28 -rotate-90" viewBox="0 0 80 80">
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
                            <span className={`text-3xl font-black font-mono leading-none ${
                              atsReport.ats_score >= 85
                                ? "text-emerald-500"
                                : atsReport.ats_score >= 70
                                ? "text-blue-500"
                                : "text-amber-500"
                            }`}>
                              {atsReport.ats_score}
                            </span>
                            <span className={`text-[11px] font-semibold ${labelClass}`}>/ 100</span>
                          </div>
                        </div>

                        <div className="space-y-2">
                          <span className={`inline-flex items-center space-x-1.5 text-xs font-bold px-3.5 py-1 rounded-full border ${
                            atsReport.ats_score >= 85
                              ? isDark
                                ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
                                : "bg-emerald-100 text-emerald-950 border-emerald-400 font-black"
                              : isDark
                              ? "bg-sky-500/15 text-sky-300 border-sky-500/30"
                              : "bg-sky-100 text-sky-950 border-sky-400 font-black"
                          }`}>
                            <Award className="w-3.5 h-3.5" />
                            <span>{atsReport.summary_verdict.badge}</span>
                          </span>
                          <p className={`text-xs leading-relaxed max-w-md ${labelClass}`}>
                            {atsReport.summary_verdict.summary}
                          </p>
                        </div>
                      </div>

                      {/* Contact Badges Grid */}
                      <div className="grid grid-cols-2 gap-3 sm:w-96 shrink-0">
                        {[
                          { key: "email", label: "Email", val: atsReport.contact_info.email },
                          { key: "phone", label: "Phone", val: atsReport.contact_info.phone },
                          { key: "linkedin", label: "LinkedIn", val: atsReport.contact_info.linkedin },
                          { key: "github", label: "GitHub", val: atsReport.contact_info.github },
                        ].map(({ key, label, val }) => (
                          <div
                            key={key}
                            className={`p-3 rounded-xl border flex items-center space-x-2.5 text-xs transition ${
                              val
                                ? isDark
                                  ? "bg-slate-950/80 border-slate-800 text-slate-200"
                                  : "bg-emerald-50/80 border-emerald-200 text-emerald-800"
                                : isDark
                                ? "bg-rose-500/10 border-rose-500/25 text-rose-300"
                                : "bg-rose-50 border-rose-200 text-rose-700"
                            }`}
                          >
                            {val ? (
                              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                            ) : (
                              <XCircle className="w-4 h-4 text-rose-500 shrink-0" />
                            )}
                            <div className="truncate">
                              <p className="text-[10px] font-bold uppercase tracking-wider opacity-60">{label}</p>
                              <p className="font-mono truncate">{val || "Missing"}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Progress Breakdown */}
                    <div className={`mt-6 pt-5 border-t grid grid-cols-2 sm:grid-cols-5 gap-4 ${
                      isDark ? "border-[#2F4A63]/60" : "border-[#D5E2DF]"
                    }`}>
                      {[
                        { label: "Contact Info", cur: atsReport.score_breakdown.contact_info.score, max: 20 },
                        { label: "Section Hierarchy", cur: atsReport.score_breakdown.section_hierarchy.score, max: 20 },
                        { label: "Layout Parseability", cur: atsReport.score_breakdown.layout_parseability.score, max: 25 },
                        { label: "Bullet Impact Metrics", cur: atsReport.score_breakdown.bullet_impact_metrics.score, max: 20 },
                        { label: "Content Depth", cur: atsReport.score_breakdown.content_depth_length.score, max: 15 },
                      ].map(({ label, cur, max }) => (
                        <div key={label} className="space-y-1">
                          <div className="flex justify-between text-[11px] font-mono">
                            <span className={labelClass}>{label}</span>
                            <span className={`font-bold ${headingClass}`}>{cur}/{max}</span>
                          </div>
                          <div className={`h-1.5 w-full rounded-full ${isDark ? "bg-slate-800" : "bg-slate-200"}`}>
                            <div
                              className="h-full rounded-full bg-indigo-500 transition-all duration-500"
                              style={{ width: `${(cur / max) * 100}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* BULLET POINT IMPACT AUDIT (GOOGLE X-Y-Z) */}
                  <div className={`rounded-2xl p-6 lg:p-7 ${cardClass} space-y-4`}>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2.5">
                        <BarChart3 className="w-4 h-4 text-indigo-500" />
                        <span className={`text-sm font-bold uppercase tracking-wider ${headingClass}`}>
                          Bullet Point Impact & Google X-Y-Z
                        </span>
                      </div>
                      <div className="flex items-center space-x-2 text-xs font-mono font-semibold">
                        <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-500 border border-emerald-500/30">
                          {atsReport.bullet_analysis?.quantified_count || 0}/{atsReport.bullet_analysis?.total_bullets || 0} Quantified ({roundPct(atsReport.bullet_analysis?.quantified_ratio)}%)
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full bg-blue-500/10 text-blue-500 border border-blue-500/30">
                          {roundPct(atsReport.bullet_analysis?.strong_verb_ratio)}% Action Verbs
                        </span>
                      </div>
                    </div>

                    <div className="space-y-3">
                      {atsReport.bullet_analysis?.samples?.slice(0, 4).map((b: any, i: number) => (
                        <div
                          key={i}
                          className={`p-4 rounded-xl border flex items-start justify-between gap-4 ${
                            isDark ? "bg-slate-950/60 border-slate-800" : "bg-slate-50/70 border-slate-200"
                          }`}
                        >
                          <div className="space-y-1.5">
                            <p className={`text-xs leading-relaxed font-sans ${headingClass}`}>
                              {b.original_text}
                            </p>
                            <div className="flex items-center space-x-3 text-[11px] font-mono">
                              {b.has_metric ? (
                                <span className="text-emerald-500 flex items-center space-x-1">
                                  <Check className="w-3 h-3" />
                                  <span>Quantified metric found</span>
                                </span>
                              ) : (
                                <span className="text-amber-500 flex items-center space-x-1">
                                  <AlertTriangle className="w-3 h-3" />
                                  <span>No metric</span>
                                </span>
                              )}
                              <span className={labelClass}>•</span>
                              <span className="text-indigo-400">
                                Verb: &quot;{b.lead_verb}&quot; {b.is_strong_verb ? "(Strong Action Verb)" : "(Passive/Weak)"}
                              </span>
                            </div>
                          </div>
                          <button
                            onClick={() => handleRewriteBullet(b.original_text)}
                            className="shrink-0 flex items-center space-x-1 px-3 py-1.5 rounded-lg bg-indigo-600/10 hover:bg-indigo-600/20 text-indigo-500 text-xs font-bold transition border border-indigo-500/20"
                          >
                            <Sparkles className="w-3 h-3" />
                            <span>Rewrite</span>
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* DIAGNOSTIC FINDINGS LIST */}
                  <div className={`rounded-2xl p-6 lg:p-7 ${cardClass} space-y-4`}>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2.5">
                        <Gauge className="w-4 h-4 text-indigo-500" />
                        <span className={`text-sm font-bold uppercase tracking-wider ${headingClass}`}>
                          Diagnostic Findings ({atsReport.findings?.length || 0})
                        </span>
                      </div>
                      <div className={`flex rounded-lg border p-0.5 text-xs font-semibold ${
                        isDark ? "bg-slate-950 border-slate-800" : "bg-slate-100 border-slate-200"
                      }`}>
                        {["all", "critical", "warning", "pass"].map((sev) => (
                          <button
                            key={sev}
                            onClick={() => setFilterSeverity(sev)}
                            className={`px-3 py-1 rounded capitalize ${
                              filterSeverity === sev ? "bg-[#2F4A63] text-[#CFEAE0] font-bold shadow-sm" : labelClass
                            }`}
                          >
                            {sev}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-3">
                      {atsReport.findings
                        ?.filter((f: any) => filterSeverity === "all" || f.severity === filterSeverity)
                        .map((f: any, i: number) => (
                          <div
                            key={i}
                            className={`p-4 rounded-xl border flex items-start space-x-3 text-xs ${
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
                /* CLEAN HERO STATE WHEN NO AUDIT IS ACTIVE */
                <div className={`p-14 text-center rounded-2xl border-2 border-dashed ${
                  isDark ? "border-slate-800 bg-slate-900/30" : "border-slate-300 bg-white"
                } space-y-4`}>
                  <div className="w-14 h-14 rounded-2xl bg-indigo-500/10 flex items-center justify-center mx-auto text-indigo-500">
                    <ShieldCheck className="w-7 h-7" />
                  </div>
                  <div>
                    <h3 className={`text-base font-bold ${headingClass}`}>Ready for Deterministic ATS Verification</h3>
                    <p className={`text-xs max-w-md mx-auto mt-1 ${labelClass}`}>
                      Upload your PDF/DOCX resume or paste text to audit formatting traps, hyperlink annotations, action verbs, and Google X-Y-Z metrics.
                    </p>
                  </div>
                  <div className="pt-2 flex items-center justify-center">
                    <button
                      onClick={() => setInputMode("upload")}
                      className="px-6 py-3 rounded-xl bg-gradient-to-r from-[#2F4A63] to-[#5B91A3] hover:from-[#253B50] hover:to-[#4D7E8F] text-white text-xs font-bold shadow-md shadow-indigo-600/30 transition flex items-center space-x-2"
                    >
                      <Upload className="w-4 h-4" />
                      <span>Upload Your Resume</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ========================================================
            TAB 2: JD KEYWORD MATCHER & RECRUITER OUTREACH
        ======================================================== */}
        {activeTab === "matcher" && (
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-7">
            <div className="xl:col-span-5 space-y-6">
              <div className={`rounded-2xl p-6 lg:p-7 ${cardClass} space-y-4`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2.5">
                    <BookOpen className="w-4 h-4 text-indigo-500" />
                    <span className={`text-sm font-bold uppercase tracking-wider ${headingClass}`}>
                      Target Job Description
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
                  placeholder="Paste target job description from LinkedIn, Greenhouse, or Lever here..."
                  className={`w-full rounded-xl p-4 text-xs leading-relaxed resize-none focus:outline-none transition ${inputClass}`}
                />
                <button
                  onClick={handleMatchJD}
                  disabled={matching || !jdText.trim()}
                  className="w-full flex items-center justify-center space-x-2 py-3 rounded-xl bg-gradient-to-r from-[#2F4A63] to-[#5B91A3] hover:from-[#253B50] hover:to-[#4D7E8F] text-white text-xs font-bold shadow-md shadow-indigo-600/30 transition disabled:opacity-50"
                >
                  {matching ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Target className="w-4 h-4" />}
                  <span>{matching ? "Matching keywords..." : "Calculate Keyword Match Score"}</span>
                </button>
              </div>

              {/* Outreach Pitch Generator Card */}
              <div className={`rounded-2xl p-6 lg:p-7 ${cardClass} space-y-4`}>
                <div className="flex items-center space-x-2.5">
                  <Send className="w-4 h-4 text-indigo-500" />
                  <span className={`text-sm font-bold uppercase tracking-wider ${headingClass}`}>
                    Recruiter Direct Outreach Pitch
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className={`text-[11px] font-semibold block mb-1 ${labelClass}`}>Candidate Name</label>
                    <input
                      type="text"
                      value={candidateProfile.fullName}
                      onChange={(e) => setCandidateProfile({ ...candidateProfile, fullName: e.target.value })}
                      className={`w-full rounded-xl px-3 py-2 text-xs focus:outline-none ${inputClass}`}
                    />
                  </div>
                  <div>
                    <label className={`text-[11px] font-semibold block mb-1 ${labelClass}`}>Target Company</label>
                    <input
                      type="text"
                      value={targetCompany}
                      onChange={(e) => setTargetCompany(e.target.value)}
                      className={`w-full rounded-xl px-3 py-2 text-xs focus:outline-none ${inputClass}`}
                    />
                  </div>
                </div>
                <button
                  onClick={handleGenerateOutreach}
                  disabled={outreachLoading}
                  className="w-full flex items-center justify-center space-x-2 py-2.5 rounded-xl border border-indigo-500/30 text-indigo-500 hover:bg-indigo-500/10 text-xs font-bold transition"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Generate Tailored Recruiter Pitch</span>
                </button>
              </div>
            </div>

            {/* Right 7 Cols: Match Score & Gap Breakdown */}
            <div className="xl:col-span-7 space-y-6">
              {matchReport ? (
                <>
                  {/* MATCH SCORE HERO */}
                  <div className={`rounded-2xl p-7 ${cardClass} flex flex-col md:flex-row md:items-center justify-between gap-6`}>
                    <div className="flex items-center space-x-6">
                      <div className="relative w-28 h-28 shrink-0">
                        <svg className="w-28 h-28 -rotate-90" viewBox="0 0 80 80">
                          <circle cx="40" cy="40" r="34" fill="none" stroke={isDark ? "#1e293b" : "#e2e8f0"} strokeWidth="8" />
                          <circle
                            cx="40"
                            cy="40"
                            r="34"
                            fill="none"
                            stroke={matchReport.match_score >= 75 ? "#10b981" : "#f59e0b"}
                            strokeWidth="8"
                            strokeLinecap="round"
                            strokeDasharray={`${(matchReport.match_score / 100) * 213.6} 213.6`}
                          />
                        </svg>
                        <div className="absolute inset-0 flex flex-col items-center justify-center">
                          <span className="text-3xl font-black font-mono leading-none text-indigo-500">
                            {matchReport.match_score}%
                          </span>
                          <span className={`text-[11px] font-semibold ${labelClass}`}>Match</span>
                        </div>
                      </div>
                      <div className="space-y-2">
                        <span className="inline-flex items-center space-x-1.5 text-xs font-bold px-3.5 py-1 rounded-full bg-indigo-500/10 text-indigo-500 border border-indigo-500/30">
                          <Target className="w-3.5 h-3.5" />
                          <span>{matchReport.verdict?.badge}</span>
                        </span>
                        <p className={`text-xs leading-relaxed max-w-md ${labelClass}`}>
                          {matchReport.verdict?.advice}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* SKILLS OVERLAP & MISSING KEYWORDS */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div className={`rounded-2xl p-6 ${cardClass} space-y-3`}>
                      <span className="text-xs font-bold uppercase tracking-wider text-emerald-500 block">
                        Matching Skills ({matchReport.skills_analysis?.matched_skills?.length || 0})
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {matchReport.skills_analysis?.matched_skills?.map((s: string) => (
                          <span key={s} className="px-3 py-1 rounded-lg text-xs font-mono font-semibold bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                            {s}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className={`rounded-2xl p-6 ${cardClass} space-y-3`}>
                      <span className="text-xs font-bold uppercase tracking-wider text-rose-500 block">
                        Missing Critical Keywords ({matchReport.skills_analysis?.missing_skills?.length || 0})
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {matchReport.skills_analysis?.missing_skills?.map((s: string) => (
                          <span key={s} className="px-3 py-1 rounded-lg text-xs font-mono font-semibold bg-rose-500/10 text-rose-500 border border-rose-500/20">
                            {s}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </>
              ) : (
                <div className={`p-14 text-center rounded-2xl border-2 border-dashed ${
                  isDark ? "border-slate-800 bg-slate-900/30" : "border-slate-300 bg-white"
                } space-y-3`}>
                  <Target className={`w-8 h-8 mx-auto ${labelClass}`} />
                  <p className={`text-sm font-bold ${headingClass}`}>Paste a Job Description to calculate deterministic skill overlap</p>
                  <p className={`text-xs max-w-sm mx-auto ${labelClass}`}>Identifies exact missing keywords required to beat ATS candidate ranking algorithms.</p>
                </div>
              )}

              {/* Outreach Note Display */}
              {outreachData && (
                <div className={`rounded-2xl p-6 lg:p-7 ${cardClass} space-y-4`}>
                  <div className="flex items-center justify-between">
                    <span className={`text-sm font-bold uppercase tracking-wider ${headingClass}`}>
                      Tailored Recruiter Outreach Pitch
                    </span>
                    <button
                      onClick={() => copyToClipboard(outreachData.linkedin_note, "outreach")}
                      className="text-xs text-indigo-500 hover:underline flex items-center space-x-1 font-bold"
                    >
                      {copiedField === "outreach" ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedField === "outreach" ? "Copied!" : "Copy Note"}</span>
                    </button>
                  </div>
                  <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 font-mono text-xs text-slate-200 whitespace-pre-wrap leading-relaxed">
                    {outreachData.linkedin_note}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ========================================================
            TAB 3: AUTO-APPLY COPILOT (1-CLICK ASSISTANT)
        ======================================================== */}
        {activeTab === "autoApply" && (
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-7">
            {/* Left 5 Cols: Candidate Master Profile & Bookmarklet */}
            <div className="xl:col-span-5 space-y-6">
              {/* Master Profile Card */}
              <div className={`rounded-2xl p-6 lg:p-7 ${cardClass} space-y-5`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2.5">
                    <Zap className="w-5 h-5 text-indigo-500" />
                    <span className={`text-sm font-bold uppercase tracking-wider ${headingClass}`}>
                      Candidate Autofill Pack
                    </span>
                  </div>
                  <button
                    onClick={() => copyToClipboard(JSON.stringify(candidateProfile, null, 2), "all_profile")}
                    className="text-xs text-indigo-500 hover:underline font-bold flex items-center space-x-1"
                  >
                    {copiedField === "all_profile" ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedField === "all_profile" ? "Copied All JSON!" : "Copy All Fields"}</span>
                  </button>
                </div>

                <p className={`text-xs ${labelClass}`}>
                  Click any field to copy instantly into Workday, Greenhouse, or Lever application inputs.
                </p>

                <div className="space-y-3">
                  {[
                    { label: "Full Name", val: candidateProfile.fullName, key: "name" },
                    { label: "Email Address", val: candidateProfile.email, key: "email" },
                    { label: "Phone Number", val: candidateProfile.phone, key: "phone" },
                    { label: "LinkedIn URL", val: candidateProfile.linkedin, key: "linkedin" },
                    { label: "GitHub Profile", val: candidateProfile.github, key: "github" },
                    { label: "Portfolio URL", val: candidateProfile.portfolio, key: "portfolio" },
                    { label: "Location", val: candidateProfile.location, key: "loc" },
                    { label: "Notice Period", val: candidateProfile.noticePeriod, key: "notice" },
                  ].map(({ label, val, key }) => (
                    <div
                      key={key}
                      onClick={() => copyToClipboard(val, key)}
                      className={`p-3 rounded-xl border flex items-center justify-between cursor-pointer transition ${
                        copiedField === key
                          ? "bg-emerald-500/10 border-emerald-500/40 text-emerald-500"
                          : isDark
                          ? "bg-slate-950/70 border-slate-800 hover:border-indigo-500/40 text-slate-200"
                          : "bg-slate-50 border-slate-200 hover:border-indigo-400 text-slate-800"
                      }`}
                      title="Click to copy"
                    >
                      <div className="truncate pr-3">
                        <span className="text-[10px] font-bold uppercase tracking-wider block opacity-60">{label}</span>
                        <span className="text-xs font-mono truncate block">{val}</span>
                      </div>
                      <span className="text-xs shrink-0 text-indigo-500 font-semibold flex items-center space-x-1">
                        {copiedField === key ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copiedField === key ? "Copied" : "Copy"}</span>
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* 1-CLICK BROWSER BOOKMARKLET */}
              <div className={`rounded-2xl p-6 lg:p-7 ${cardClass} space-y-4`}>
                <div className="flex items-center space-x-2.5">
                  <Sliders className="w-4 h-4 text-emerald-500" />
                  <span className={`text-sm font-bold uppercase tracking-wider ${headingClass}`}>
                    1-Click Autofill Bookmarklet
                  </span>
                </div>
                <p className={`text-xs leading-relaxed ${labelClass}`}>
                  Drag this button to your browser bookmarks bar. When on <strong>Greenhouse</strong> or <strong>Lever</strong>, click it once to populate your name, email, phone, and links in 0.5 seconds!
                </p>
                <div className="flex flex-col sm:flex-row gap-3">
                  <a
                    href={bookmarkletCode}
                    onClick={(e) => { e.preventDefault(); copyToClipboard(bookmarkletCode, "bmarklet"); }}
                    className="inline-flex items-center justify-center space-x-2 px-5 py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white text-xs font-bold shadow-lg shadow-indigo-600/30 transition cursor-grab active:cursor-grabbing"
                    title="Drag to bookmarks bar or click to copy code"
                  >
                    <Zap className="w-4 h-4" />
                    <span>⚡ MatchStack Autofill (Drag Me)</span>
                  </a>
                  <button
                    onClick={() => copyToClipboard(bookmarkletCode, "bmarklet_code")}
                    className={`px-4 py-3 rounded-xl border text-xs font-bold transition flex items-center justify-center space-x-1.5 ${
                      isDark ? "border-slate-800 hover:bg-slate-800 text-slate-300" : "border-slate-300 hover:bg-slate-100 text-slate-700"
                    }`}
                  >
                    {copiedField === "bmarklet_code" ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedField === "bmarklet_code" ? "Copied Code!" : "Copy JS Code"}</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Right 7 Cols: Screener Question Answerer & Launch Flow */}
            <div className="xl:col-span-7 space-y-6">
              {/* Target Job Quick Config */}
              <div className={`rounded-2xl p-6 lg:p-7 ${cardClass} space-y-4`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2.5">
                    <Target className="w-4 h-4 text-indigo-500" />
                    <span className={`text-sm font-bold uppercase tracking-wider ${headingClass}`}>
                      Target Role Application Quick Fill
                    </span>
                  </div>
                  <span className="text-[11px] font-mono text-emerald-500 bg-emerald-500/10 px-2.5 py-0.5 rounded-full border border-emerald-500/30">
                    Live Portal Assistant
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div>
                    <label className={`text-[11px] font-semibold block mb-1 ${labelClass}`}>Company</label>
                    <input
                      type="text"
                      value={autoApplyTargetCompany}
                      onChange={(e) => setAutoApplyTargetCompany(e.target.value)}
                      className={`w-full rounded-xl px-3.5 py-2.5 text-xs focus:outline-none ${inputClass}`}
                      placeholder="e.g. Cloudflare"
                    />
                  </div>
                  <div>
                    <label className={`text-[11px] font-semibold block mb-1 ${labelClass}`}>Role Title</label>
                    <input
                      type="text"
                      value={autoApplyTargetRole}
                      onChange={(e) => setAutoApplyTargetRole(e.target.value)}
                      className={`w-full rounded-xl px-3.5 py-2.5 text-xs focus:outline-none ${inputClass}`}
                      placeholder="e.g. Software Engineer"
                    />
                  </div>
                  <div>
                    <label className={`text-[11px] font-semibold block mb-1 ${labelClass}`}>Application URL</label>
                    <input
                      type="text"
                      value={autoApplyJobUrl}
                      onChange={(e) => setAutoApplyJobUrl(e.target.value)}
                      className={`w-full rounded-xl px-3.5 py-2.5 text-xs focus:outline-none ${inputClass}`}
                      placeholder="https://boards.greenhouse.io/..."
                    />
                  </div>
                </div>

                <div className="pt-2 flex items-center justify-between flex-wrap gap-3">
                  <button
                    onClick={() => {
                      handleApplyAndTrack({
                        title: autoApplyTargetRole,
                        company_name: autoApplyTargetCompany,
                        url: autoApplyJobUrl,
                        match_score: 92,
                        source: "Auto-Apply Copilot"
                      });
                    }}
                    className="flex items-center space-x-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-bold shadow-md shadow-emerald-600/30 transition"
                  >
                    <Play className="w-3.5 h-3.5 fill-white" />
                    <span>Launch Portal & Auto-Track Application</span>
                  </button>
                  <button
                    onClick={handleGenerateScreenerAnswers}
                    disabled={generatingAnswers}
                    className="flex items-center space-x-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#2F4A63] to-[#5B91A3] hover:from-[#253B50] hover:to-[#4D7E8F] text-white text-xs font-bold shadow-md shadow-indigo-600/30 transition disabled:opacity-50"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{generatingAnswers ? "Generating..." : "Generate Screener Answers"}</span>
                  </button>
                </div>
              </div>

              {/* AI Screener Questions Solver */}
              <div className={`rounded-2xl p-6 lg:p-7 ${cardClass} space-y-5`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2.5">
                    <HelpCircle className="w-4 h-4 text-indigo-500" />
                    <span className={`text-sm font-bold uppercase tracking-wider ${headingClass}`}>
                      ATS Application Screener Questions
                    </span>
                  </div>
                  <div className={`flex rounded-lg border p-0.5 text-xs font-semibold ${
                    isDark ? "bg-slate-950 border-slate-800" : "bg-slate-100 border-slate-200"
                  }`}>
                    {[
                      { key: "why_company", label: "Why Us?" },
                      { key: "technical_achievement", label: "Tech Challenge" },
                      { key: "compensation_and_notice", label: "Notice & Comp" },
                      { key: "custom", label: "Custom" }
                    ].map(({ key, label }) => (
                      <button
                        key={key}
                        onClick={() => setScreenerQuestionType(key as any)}
                        className={`px-3 py-1 rounded transition ${
                          screenerQuestionType === key ? "bg-[#2F4A63] text-[#CFEAE0] font-bold shadow-sm" : labelClass
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                {screenerQuestionType === "custom" && (
                  <div className="space-y-2">
                    <label className={`text-[11px] font-semibold block ${labelClass}`}>
                      Type or paste the specific question from the job application:
                    </label>
                    <input
                      type="text"
                      value={customScreenerQuestion}
                      onChange={(e) => setCustomScreenerQuestion(e.target.value)}
                      placeholder="e.g. Describe a time you resolved a major production bug..."
                      className={`w-full rounded-xl px-4 py-2.5 text-xs focus:outline-none ${inputClass}`}
                    />
                  </div>
                )}

                {/* Display Current Answer */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className={`text-xs font-bold uppercase tracking-wider ${headingClass}`}>
                      {screenerQuestionType === "why_company" && `Why ${autoApplyTargetCompany}?`}
                      {screenerQuestionType === "technical_achievement" && "Technical Architecture & Challenge"}
                      {screenerQuestionType === "compensation_and_notice" && "Notice Period & Availability"}
                      {screenerQuestionType === "custom" && "Custom Application Answer"}
                    </span>
                    <button
                      onClick={() => {
                        const ans = screenerQuestionType === "custom"
                          ? screenerAnswers.custom_answer
                          : screenerAnswers[screenerQuestionType];
                        if (ans) copyToClipboard(ans, "screener_current");
                      }}
                      className="text-xs text-indigo-500 hover:underline flex items-center space-x-1 font-bold"
                    >
                      {copiedField === "screener_current" ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedField === "screener_current" ? "Copied!" : "Copy Answer"}</span>
                    </button>
                  </div>

                  <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 font-mono text-xs text-slate-200 whitespace-pre-wrap leading-relaxed min-h-[140px] flex items-center">
                    {screenerAnswers[screenerQuestionType] || screenerAnswers.custom_answer || (
                      <span className="text-slate-500 font-sans italic">
                        Click &quot;Generate Screener Answers&quot; above to produce high-impact, metric-grounded responses tailored for {autoApplyTargetCompany}.
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================
            TAB 4: TAILORED COVER LETTER MAKER
        ======================================================== */}
        {activeTab === "coverLetter" && (
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-7">
            {/* Left 4 Cols: Configuration */}
            <div className="xl:col-span-4 space-y-6">
              <div className={`rounded-2xl p-6 lg:p-7 ${cardClass} space-y-5`}>
                <div className="flex items-center space-x-2.5">
                  <PenTool className="w-5 h-5 text-indigo-500" />
                  <span className={`text-sm font-bold uppercase tracking-wider ${headingClass}`}>
                    Letterhead Parameters
                  </span>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className={`text-[11px] font-semibold block mb-1.5 ${labelClass}`}>Candidate Full Name</label>
                    <input
                      type="text"
                      value={candidateProfile.fullName}
                      onChange={(e) => setCandidateProfile({ ...candidateProfile, fullName: e.target.value })}
                      className={`w-full rounded-xl px-3.5 py-2.5 text-xs focus:outline-none ${inputClass}`}
                    />
                  </div>

                  <div>
                    <label className={`text-[11px] font-semibold block mb-1.5 ${labelClass}`}>Target Role</label>
                    <input
                      type="text"
                      value={targetRole}
                      onChange={(e) => setTargetRole(e.target.value)}
                      className={`w-full rounded-xl px-3.5 py-2.5 text-xs focus:outline-none ${inputClass}`}
                      placeholder="e.g. Software Engineer"
                    />
                  </div>

                  <div>
                    <label className={`text-[11px] font-semibold block mb-1.5 ${labelClass}`}>Target Company</label>
                    <input
                      type="text"
                      value={targetCompany}
                      onChange={(e) => setTargetCompany(e.target.value)}
                      className={`w-full rounded-xl px-3.5 py-2.5 text-xs focus:outline-none ${inputClass}`}
                      placeholder="e.g. Cloudflare"
                    />
                  </div>

                  <div>
                    <label className={`text-[11px] font-semibold block mb-1.5 ${labelClass}`}>Tone & Structure</label>
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { id: "technical", label: "Systems" },
                        { id: "concise", label: "Concise" },
                        { id: "startup", label: "Startup" }
                      ].map(({ id, label }) => (
                        <button
                          key={id}
                          onClick={() => setCoverLetterTone(id as any)}
                          className={`py-2 rounded-xl text-xs font-semibold border transition ${
                            coverLetterTone === id
                              ? "bg-indigo-600 text-white border-indigo-600 shadow-md shadow-indigo-600/30"
                              : isDark
                              ? "border-slate-800 text-slate-400 hover:bg-slate-800"
                              : "border-slate-200 text-slate-700 hover:bg-slate-100"
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <button
                    onClick={handleGenerateCoverLetter}
                    disabled={generatingLetter}
                    className="w-full flex items-center justify-center space-x-2 py-3 rounded-xl bg-gradient-to-r from-[#2F4A63] to-[#5B91A3] hover:from-[#253B50] hover:to-[#4D7E8F] text-white text-xs font-bold shadow-md shadow-indigo-600/30 transition disabled:opacity-50 mt-2"
                  >
                    {generatingLetter ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                    <span>{generatingLetter ? "Composing..." : "Generate Cover Letter"}</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Right 8 Cols: Editable Letter Canvas */}
            <div className="xl:col-span-8 space-y-6">
              <div className={`rounded-2xl p-7 lg:p-8 ${cardClass} space-y-5`}>
                <div className={`flex items-center justify-between border-b pb-4 flex-wrap gap-3 ${
                  isDark ? "border-[#2F4A63]/60" : "border-[#D5E2DF]"
                }`}>
                  <div>
                    <span className="text-[10px] font-bold text-indigo-500 uppercase tracking-wider block">
                      Live Editable Document
                    </span>
                    <h3 className={`text-base font-bold ${headingClass}`}>
                      {coverLetterSubject || `Application for ${targetRole} - ${candidateProfile.fullName}`}
                    </h3>
                  </div>

                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => {
                        copyToClipboard(coverLetterText, "letter");
                        setCopiedLetter(true);
                        setTimeout(() => setCopiedLetter(false), 2000);
                      }}
                      className="flex items-center space-x-1.5 px-4 py-2 rounded-xl border border-indigo-500/30 text-indigo-500 hover:bg-indigo-500/10 text-xs font-bold transition"
                    >
                      {copiedLetter ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedLetter ? "Copied!" : "Copy Letter"}</span>
                    </button>
                    <button
                      onClick={downloadCoverLetterTxt}
                      className="flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#2F4A63] to-[#5B91A3] hover:from-[#253B50] hover:to-[#4D7E8F] text-white text-xs font-bold shadow-md shadow-indigo-600/30 transition"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Export .txt</span>
                    </button>
                  </div>
                </div>

                <textarea
                  value={coverLetterText}
                  onChange={(e) => setCoverLetterText(e.target.value)}
                  rows={20}
                  className={`w-full rounded-xl p-5 text-xs font-mono leading-relaxed resize-none focus:outline-none transition ${inputClass}`}
                  placeholder="Click 'Generate Cover Letter' on the left to produce a zero-fluff engineering letter..."
                />
              </div>
            </div>
          </div>
        )}

        {/* ========================================================
            TAB 5: FRESHNESS JOB RADAR (24-48h WINDOW)
        ======================================================== */}
        {activeTab === "radar" && (
          <div className="space-y-6">
            {/* Control Bar */}
            <div className={`rounded-2xl p-5 lg:p-6 ${cardClass} space-y-4`}>
              {/* Primary Search Bar + Time Horizon + Refresh */}
              <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
                <div className="flex flex-col sm:flex-row sm:items-center space-y-3 sm:space-y-0 sm:space-x-3 flex-1">
                  <div className="relative flex-1">
                    <Search className={`w-4 h-4 absolute left-3.5 top-3 ${labelClass}`} />
                    <input
                      type="text"
                      value={jobQuery}
                      onChange={(e) => setJobQuery(e.target.value)}
                      onKeyDown={(e) => { if (e.key === "Enter") handleFetchRadar(); }}
                      placeholder="Search tech stack, roles, companies (e.g. python, fastapi, cloudflare, sde)..."
                      className={`w-full rounded-xl pl-10 pr-4 py-2.5 text-xs focus:outline-none ${inputClass}`}
                    />
                  </div>

                  {/* Time Horizon Pills */}
                  <div className={`flex items-center p-0.5 rounded-xl border text-xs font-semibold shrink-0 ${
                    isDark ? "bg-slate-950 border-slate-800" : "bg-slate-100 border-slate-200"
                  }`}>
                    {[
                      { h: 24, l: "Past 24h" },
                      { h: 48, l: "Past 48h" },
                      { h: 168, l: "Past 7 Days" },
                    ].map(({ h, l }) => (
                      <button
                        key={h}
                        onClick={() => {
                          setFreshHours(h);
                          handleFetchRadar(jobLocation, jobRoleFilter, jobExpFilter, h, jobQuery);
                        }}
                        className={`px-3 py-1.5 rounded-lg transition ${
                          freshHours === h ? "bg-[#2F4A63] text-[#CFEAE0] font-bold shadow-sm" : labelClass
                        }`}
                      >
                        {l}
                      </button>
                    ))}
                  </div>

                  {/* Match Score Filter */}
                  <div className={`flex items-center p-0.5 rounded-xl border text-xs font-semibold shrink-0 ${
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
                        className={`px-3 py-1.5 rounded-lg transition ${
                          jobFilter === v ? "bg-[#2F4A63] text-[#CFEAE0] font-bold shadow-sm" : labelClass
                        }`}
                      >
                        {l}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center space-x-3 shrink-0 justify-end">
                  <span className={`text-xs font-mono font-bold ${headingClass}`}>
                    {filteredJobs.length} roles found
                  </span>
                  <button
                    onClick={() => handleFetchRadar()}
                    disabled={radarLoading}
                    className="flex items-center space-x-1.5 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#2F4A63] to-[#5B91A3] hover:from-[#253B50] hover:to-[#4D7E8F] text-white text-xs font-bold shadow-md shadow-[#2F4A63]/30 transition disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${radarLoading ? "animate-spin" : ""}`} />
                    <span>Refresh Radar</span>
                  </button>
                </div>
              </div>

              {/* Secondary Filters: Location, Job Role & Experience */}
              <div className={`pt-3.5 border-t flex flex-col space-y-3 text-xs ${
                isDark ? "border-[#2F4A63]/60" : "border-[#D5E2DF]"
              }`}>
                {/* Row A: Location & Role */}
                <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
                  {/* Location Filter */}
                  <div className="flex items-center space-x-2 flex-wrap gap-y-2">
                    <span className={`font-bold flex items-center space-x-1 ${labelClass}`}>
                      <MapPin className="w-3.5 h-3.5 text-indigo-500" />
                      <span>Location:</span>
                    </span>
                    {[
                      { id: "all", label: "All Locations" },
                      { id: "india", label: "🇮🇳 India (Bengaluru / NCR)" },
                      { id: "remote", label: "🌐 100% Remote" },
                      { id: "hybrid", label: "🏢 Hybrid" },
                    ].map((loc) => (
                      <button
                        key={loc.id}
                        onClick={() => {
                          setJobLocation(loc.id as any);
                          handleFetchRadar(loc.id, jobRoleFilter, jobExpFilter, freshHours, jobQuery);
                        }}
                        className={`px-3 py-1 rounded-lg border text-xs font-semibold transition ${
                          jobLocation === loc.id
                            ? "bg-[#2F4A63] text-[#CFEAE0] border-[#5B91A3]/60 shadow-sm"
                            : isDark
                            ? "border-[#2F4A63]/50 hover:border-[#5B91A3]/60 bg-[#0F1724] text-slate-300"
                            : "border-[#D5E2DF] hover:border-[#5B91A3]/60 bg-white text-slate-700"
                        }`}
                      >
                        {loc.label}
                      </button>
                    ))}
                  </div>

                  {/* Role Filter */}
                  <div className="flex items-center space-x-2 flex-wrap gap-y-2">
                    <span className={`font-bold flex items-center space-x-1 ${labelClass}`}>
                      <Briefcase className="w-3.5 h-3.5 text-indigo-500" />
                      <span>Role:</span>
                    </span>
                    {[
                      { id: "all", label: "All Engineering" },
                      { id: "backend", label: "💻 Backend (Python)" },
                      { id: "fullstack", label: "🌐 Full Stack (TS)" },
                      { id: "ai", label: "🤖 AI / ML" },
                      { id: "devops", label: "⚙️ DevOps" },
                    ].map((r) => (
                      <button
                        key={r.id}
                        onClick={() => {
                          setJobRoleFilter(r.id as any);
                          handleFetchRadar(jobLocation, r.id, jobExpFilter, freshHours, jobQuery);
                        }}
                        className={`px-3 py-1 rounded-lg border text-xs font-semibold transition ${
                          jobRoleFilter === r.id
                            ? "bg-[#2F4A63] text-[#CFEAE0] border-[#5B91A3]/60 shadow-sm"
                            : isDark
                            ? "border-[#2F4A63]/50 hover:border-[#5B91A3]/60 bg-[#0F1724] text-slate-300"
                            : "border-[#D5E2DF] hover:border-[#5B91A3]/60 bg-white text-slate-700"
                        }`}
                      >
                        {r.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Row B: Experience Level Filter */}
                <div className="flex items-center space-x-2 flex-wrap gap-y-2 pt-1 border-t border-dashed border-slate-200 dark:border-slate-800/60">
                  <span className={`font-bold flex items-center space-x-1 ${labelClass}`}>
                    <Award className="w-3.5 h-3.5 text-indigo-500" />
                    <span>Experience:</span>
                  </span>
                  {[
                    { id: "all", label: "All Experience Levels" },
                    { id: "entry", label: "🐣 Entry / Junior (0-2 Yrs)" },
                    { id: "mid", label: "💼 Mid-Level (2-5 Yrs)" },
                    { id: "senior", label: "🎖️ Senior (5+ Yrs)" },
                    { id: "lead", label: "👑 Lead / Staff (7+ Yrs)" },
                  ].map((exp) => (
                    <button
                      key={exp.id}
                      onClick={() => {
                        setJobExpFilter(exp.id as any);
                        handleFetchRadar(jobLocation, jobRoleFilter, exp.id, freshHours, jobQuery);
                      }}
                      className={`px-3 py-1 rounded-lg border text-xs font-semibold transition ${
                        jobExpFilter === exp.id
                          ? "bg-[#2F4A63] text-[#CFEAE0] border-[#5B91A3]/60 shadow-sm"
                          : isDark
                          ? "border-[#2F4A63]/50 hover:border-[#5B91A3]/60 bg-[#0F1724] text-slate-300"
                          : "border-[#D5E2DF] hover:border-[#5B91A3]/60 bg-white text-slate-700"
                      }`}
                    >
                      {exp.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Loading state skeleton */}
            {radarLoading && (
              <div className="p-12 text-center rounded-2xl border border-dashed border-indigo-500/30 space-y-3">
                <RefreshCw className="w-8 h-8 animate-spin mx-auto text-indigo-500" />
                <p className={`text-xs font-bold ${headingClass}`}>Scanning Live Greenhouse & ATS Public Endpoints...</p>
              </div>
            )}

            {/* Job Grid (Expanded 3-col on 2xl) */}
            <div className="grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-3 gap-5">
              {filteredJobs.map((job: any) => (
                <div
                  key={job.id}
                  className={`rounded-2xl p-6 border transition flex flex-col justify-between space-y-4 hover:border-indigo-500/50 ${cardClass}`}
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center space-x-2">
                          <span className="text-[11px] font-black text-indigo-500 uppercase tracking-wider block">
                            {job.company_name}
                          </span>
                          {job.source && (
                            <span className={`text-[9px] font-mono px-1.5 py-0.5 rounded border ${
                              job.source.includes("Direct ATS")
                                ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/30 font-bold"
                                : "bg-slate-500/10 text-slate-500 border-slate-500/20"
                            }`}>
                              {job.source.includes("Direct ATS") ? "Direct ATS" : "Live Feed"}
                            </span>
                          )}
                        </div>
                        <h4 className={`text-sm font-bold leading-tight mt-1 ${headingClass}`}>
                          {job.title}
                        </h4>
                      </div>
                      <span className={`text-xs font-black font-mono px-2.5 py-1 rounded-full border shadow-sm ${
                        job.match_score >= 85
                          ? "bg-emerald-500/15 text-emerald-600 border-emerald-500/30"
                          : job.match_score >= 70
                          ? "bg-sky-500/15 text-sky-600 border-sky-500/30"
                          : "bg-amber-500/15 text-amber-600 border-amber-500/30"
                      }`}>
                        {job.match_score}% Match
                      </span>
                    </div>

                    <div className="flex items-center flex-wrap gap-2 text-xs">
                      <span className="flex items-center space-x-1 text-emerald-600 font-bold">
                        <Clock className="w-3.5 h-3.5" />
                        <span>{job.freshness_badge}</span>
                      </span>
                      <span className={labelClass}>•</span>
                      <span className={`flex items-center space-x-1 font-medium ${labelClass}`}>
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="truncate">{job.location || "Remote"}</span>
                      </span>
                      {job.workplace_type && (
                        <span className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${
                          job.workplace_type.includes("Remote")
                            ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/25"
                            : job.workplace_type.includes("Hybrid")
                            ? "bg-sky-500/10 text-sky-600 border-sky-500/25"
                            : "bg-slate-500/10 text-slate-600 border-slate-500/20"
                        }`}>
                          {job.workplace_type}
                        </span>
                      )}
                      <span className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${
                        (job.experience_level || "").includes("Entry")
                          ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/25 font-bold"
                          : (job.experience_level || "").includes("Senior")
                          ? "bg-purple-500/10 text-purple-600 border-purple-500/25 font-bold"
                          : (job.experience_level || "").includes("Lead")
                          ? "bg-amber-500/10 text-amber-600 border-amber-500/25 font-bold"
                          : "bg-blue-500/10 text-blue-600 border-blue-500/25 font-bold"
                      }`}>
                        🎓 {job.experience_level || "2-5 Yrs (Mid)"}
                      </span>
                    </div>

                    <p className={`text-xs line-clamp-3 leading-relaxed ${labelClass}`}>
                      {job.description}
                    </p>

                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {job.matched_skills?.slice(0, 4).map((s: string) => (
                        <span key={s} className={`px-2 py-0.5 rounded text-[10px] font-mono font-semibold border ${
                          isDark
                            ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
                            : "bg-emerald-50 text-emerald-900 border-emerald-300 font-bold"
                        }`}>
                          ✓ {s}
                        </span>
                      ))}
                      {job.missing_skills?.slice(0, 2).map((s: string) => (
                        <span key={s} className="px-2 py-0.5 rounded text-[10px] font-mono font-semibold bg-rose-500/10 text-rose-500 border border-rose-500/20">
                          + {s}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className={`pt-3.5 border-t flex items-center justify-between ${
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
                          setAutoApplyTargetRole(job.title);
                          setAutoApplyTargetCompany(job.company_name);
                          setAutoApplyJobUrl(job.url || "");
                          setActiveTab("autoApply");
                        }}
                        className="text-indigo-500 hover:underline font-semibold"
                      >
                        Auto-Apply
                      </button>
                    </div>

                    <button
                      onClick={() => handleApplyAndTrack(job)}
                      className="px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-[#2F4A63] to-[#5B91A3] hover:from-[#253B50] hover:to-[#4D7E8F] text-white text-xs font-bold shadow-md shadow-indigo-600/30 transition flex items-center space-x-1"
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
            TAB 6: APPLICATIONS TRACKER (PIPELINE & KANBAN)
        ======================================================== */}
        {activeTab === "tracker" && (
          <div className="space-y-6">
            {/* Header Metrics */}
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              {[
                { label: "Total Applications", val: appliedJobs.length, icon: Briefcase },
                { label: "Applied (Awaiting Response)", val: appliedJobs.filter(j => j.status === "Applied").length, icon: Clock },
                { label: "Active Interviews", val: appliedJobs.filter(j => j.status === "Interview").length, icon: Star },
                { label: "Offers Received", val: appliedJobs.filter(j => j.status === "Offer").length, icon: Award },
              ].map(({ label, val, icon: Icon }) => (
                <div key={label} className={`rounded-2xl p-5 ${cardClass} flex items-center space-x-4`}>
                  <div className="w-12 h-12 rounded-xl bg-indigo-500/10 flex items-center justify-center">
                    <Icon className="w-6 h-6 text-indigo-500" />
                  </div>
                  <div>
                    <p className={`text-2xl font-black font-mono ${headingClass}`}>{val}</p>
                    <p className={`text-xs ${labelClass}`}>{label}</p>
                  </div>
                </div>
              ))}
            </div>

            {/* Quick Actions & Filters Bar */}
            <div className={`rounded-2xl p-6 lg:p-7 ${cardClass} space-y-4`}>
              <div className="flex items-center justify-between flex-wrap gap-3">
                <div className="flex items-center space-x-3">
                  <span className={`text-sm font-bold uppercase tracking-wider ${headingClass}`}>
                    Active Pipeline ({filteredTrackerJobs.length})
                  </span>
                  <div className={`flex rounded-lg border p-0.5 text-xs font-semibold ${
                    isDark ? "bg-slate-950 border-slate-800" : "bg-slate-100 border-slate-200"
                  }`}>
                    {["all", "applied", "interview", "offer", "rejected", "saved"].map((st) => (
                      <button
                        key={st}
                        onClick={() => setTrackerFilter(st)}
                        className={`px-3 py-1 rounded capitalize ${
                          trackerFilter === st ? "bg-[#2F4A63] text-[#CFEAE0] font-bold shadow-sm" : labelClass
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => setShowAddModal(true)}
                    className="flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#2F4A63] to-[#5B91A3] hover:from-[#253B50] hover:to-[#4D7E8F] text-white text-xs font-bold shadow-md shadow-indigo-600/30 transition"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Log Application</span>
                  </button>
                  {appliedJobs.length > 0 && (
                    <button
                      onClick={exportTrackerCSV}
                      className={`flex items-center space-x-1.5 px-4 py-2 rounded-xl border text-xs font-bold transition ${
                        isDark ? "border-slate-800 hover:bg-slate-800 text-slate-300" : "border-slate-300 hover:bg-slate-100 text-slate-700"
                      }`}
                      title="Export to CSV"
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-500" />
                      <span>Export CSV</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Table */}
              {appliedJobs.length === 0 ? (
                <div className={`p-14 text-center rounded-2xl border-2 border-dashed ${
                  isDark ? "border-slate-800" : "border-slate-200"
                } space-y-3`}>
                  <Briefcase className={`w-8 h-8 mx-auto ${labelClass}`} />
                  <p className={`text-sm font-bold ${headingClass}`}>No Applications Logged Yet</p>
                  <p className={`text-xs max-w-sm mx-auto ${labelClass}`}>
                    Click &quot;Apply & Track&quot; on any role in the Job Radar or click &quot;Log Application&quot; above to manage your pipeline.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className={`border-b ${isDark ? "border-slate-800 text-slate-400" : "border-slate-200 text-slate-500"}`}>
                        <th className="pb-3.5 font-bold uppercase tracking-wider">Role & Company</th>
                        <th className="pb-3.5 font-bold uppercase tracking-wider">Experience</th>
                        <th className="pb-3.5 font-bold uppercase tracking-wider">Match</th>
                        <th className="pb-3.5 font-bold uppercase tracking-wider">Date</th>
                        <th className="pb-3.5 font-bold uppercase tracking-wider">Status</th>
                        <th className="pb-3.5 font-bold uppercase tracking-wider">Notes</th>
                        <th className="pb-3.5 font-bold uppercase tracking-wider text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className={`divide-y ${isDark ? "divide-slate-800" : "divide-slate-200"}`}>
                      {filteredTrackerJobs.map((job) => (
                        <tr key={job.id} className="hover:bg-indigo-500/5 transition">
                          <td className="py-4">
                            <p className={`font-bold text-sm ${headingClass}`}>{job.title}</p>
                            <p className={`text-xs ${labelClass}`}>{job.company_name}</p>
                          </td>
                          <td className="py-4">
                            <span className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border inline-block ${
                              (job.experience || "").includes("Entry")
                                ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/25"
                                : (job.experience || "").includes("Senior")
                                ? "bg-purple-500/10 text-purple-600 border-purple-500/25"
                                : (job.experience || "").includes("Lead")
                                ? "bg-amber-500/10 text-amber-600 border-amber-500/25"
                                : "bg-blue-500/10 text-blue-600 border-blue-500/25"
                            }`}>
                              {job.experience || "2-5 Yrs (Mid)"}
                            </span>
                          </td>
                          <td className="py-4 font-mono font-bold text-indigo-500">
                            {job.match_score}%
                          </td>
                          <td className={`py-4 ${labelClass}`}>
                            {job.date}
                          </td>
                          <td className="py-4">
                            <select
                              value={job.status}
                              onChange={(e) => updateJobStatus(job.id, e.target.value as any)}
                              className={`rounded-lg px-3 py-1.5 text-xs font-bold focus:outline-none border ${
                                job.status === "Offer"
                                  ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/30"
                                  : job.status === "Interview"
                                  ? "bg-amber-500/10 text-amber-600 border-amber-500/30"
                                  : job.status === "Applied"
                                  ? "bg-blue-500/10 text-blue-600 border-blue-500/30"
                                  : job.status === "Rejected"
                                  ? "bg-rose-500/10 text-rose-600 border-rose-500/30"
                                  : isDark ? "bg-slate-900 border-slate-700 text-slate-300" : "bg-slate-100 border-slate-300 text-slate-700"
                              }`}
                            >
                              <option value="Saved">Saved</option>
                              <option value="Applied">Applied</option>
                              <option value="Interview">Interview</option>
                              <option value="Offer">Offer</option>
                              <option value="Rejected">Rejected</option>
                            </select>
                          </td>
                          <td className={`py-4 max-w-xs truncate ${labelClass}`}>
                            {job.notes || "—"}
                          </td>
                          <td className="py-4 text-right space-x-2">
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
                              title="Delete Entry"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

      </main>

      {/* ═══════════════ MODAL: MANUAL ADD APPLICATION ═══════════════ */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className={`w-full max-w-lg rounded-2xl ${isDark ? "bg-slate-900 border border-slate-800" : "bg-white border border-slate-200"} p-6 space-y-4 shadow-2xl`}>
            <div className="flex justify-between items-center">
              <span className={`text-sm font-bold uppercase tracking-wider ${headingClass}`}>
                Log Job Application
              </span>
              <button onClick={() => setShowAddModal(false)} className={`text-xs ${labelClass} hover:text-white`}>
                ✕ Close
              </button>
            </div>

            <form onSubmit={handleAddManualJob} className="space-y-3.5">
              <div>
                <label className={`text-[11px] font-semibold block mb-1 ${labelClass}`}>Role Title *</label>
                <input
                  type="text"
                  required
                  value={newJobTitle}
                  onChange={(e) => setNewJobTitle(e.target.value)}
                  placeholder="e.g. Backend Software Engineer"
                  className={`w-full rounded-xl px-3.5 py-2 text-xs focus:outline-none ${inputClass}`}
                />
              </div>

              <div>
                <label className={`text-[11px] font-semibold block mb-1 ${labelClass}`}>Company Name *</label>
                <input
                  type="text"
                  required
                  value={newJobCompany}
                  onChange={(e) => setNewJobCompany(e.target.value)}
                  placeholder="e.g. Stripe"
                  className={`w-full rounded-xl px-3.5 py-2 text-xs focus:outline-none ${inputClass}`}
                />
              </div>

              <div>
                <label className={`text-[11px] font-semibold block mb-1 ${labelClass}`}>Application URL</label>
                <input
                  type="url"
                  value={newJobUrl}
                  onChange={(e) => setNewJobUrl(e.target.value)}
                  placeholder="https://..."
                  className={`w-full rounded-xl px-3.5 py-2 text-xs focus:outline-none ${inputClass}`}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={`text-[11px] font-semibold block mb-1 ${labelClass}`}>Experience Level</label>
                  <select
                    value={newJobExperience}
                    onChange={(e) => setNewJobExperience(e.target.value)}
                    className={`w-full rounded-xl px-3 py-2 text-xs focus:outline-none ${inputClass}`}
                  >
                    <option value="0-2 Yrs (Entry / Junior)">0-2 Yrs (Entry / Junior)</option>
                    <option value="2-5 Yrs (Mid-Level)">2-5 Yrs (Mid-Level)</option>
                    <option value="5+ Yrs (Senior)">5+ Yrs (Senior)</option>
                    <option value="7+ Yrs (Lead / Staff)">7+ Yrs (Lead / Staff)</option>
                  </select>
                </div>
                <div>
                  <label className={`text-[11px] font-semibold block mb-1 ${labelClass}`}>Status</label>
                  <select
                    value={newJobStatus}
                    onChange={(e) => setNewJobStatus(e.target.value as any)}
                    className={`w-full rounded-xl px-3 py-2 text-xs focus:outline-none ${inputClass}`}
                  >
                    <option value="Applied">Applied</option>
                    <option value="Interview">Interview</option>
                    <option value="Offer">Offer</option>
                    <option value="Saved">Saved</option>
                    <option value="Rejected">Rejected</option>
                  </select>
                </div>
              </div>

              <div>
                <label className={`text-[11px] font-semibold block mb-1 ${labelClass}`}>Notes</label>
                <input
                  type="text"
                  value={newJobNotes}
                  onChange={(e) => setNewJobNotes(e.target.value)}
                  placeholder="e.g. Referral via John on LinkedIn"
                  className={`w-full rounded-xl px-3.5 py-2 text-xs focus:outline-none ${inputClass}`}
                />
              </div>

              <div className="pt-2 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className={`px-4 py-2 rounded-xl border text-xs font-bold ${
                    isDark ? "border-slate-800 text-slate-400" : "border-slate-200 text-slate-600"
                  }`}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-gradient-to-r from-[#2F4A63] to-[#5B91A3] hover:from-[#253B50] hover:to-[#4D7E8F] text-white text-xs font-bold shadow-md shadow-indigo-600/30 transition"
                >
                  Save Application
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ═══════════════ MODAL: BULLET REWRITER (GOOGLE X-Y-Z) ═══════════════ */}
      {selectedBullet && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className={`w-full max-w-2xl rounded-2xl ${isDark ? "bg-slate-900 border border-slate-800" : "bg-white border border-slate-200"} p-6 space-y-4 shadow-2xl`}>
            <div className="flex justify-between items-center">
              <span className={`text-sm font-bold uppercase tracking-wider ${headingClass}`}>
                Google X-Y-Z Bullet Optimizer
              </span>
              <button onClick={() => setSelectedBullet("")} className={`text-xs ${labelClass} hover:text-white`}>
                ✕ Close
              </button>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono text-slate-300">
              <span className="text-slate-500 block text-[10px] uppercase font-bold mb-1">Original Bullet:</span>
              &quot;{selectedBullet}&quot;
            </div>

            {rewriting ? (
              <div className="py-8 text-center space-y-2">
                <RefreshCw className="w-6 h-6 animate-spin mx-auto text-indigo-500" />
                <p className={`text-xs ${labelClass}`}>Applying metric formulas & action verbs...</p>
              </div>
            ) : rewriteData ? (
              <div className="space-y-3">
                <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-400 block">
                  High-Impact Rewrites:
                </span>
                {rewriteData.suggestions?.map((s: any, idx: number) => (
                  <div
                    key={idx}
                    className={`p-3.5 rounded-xl border flex items-start justify-between gap-3 ${
                      isDark ? "bg-slate-950/80 border-slate-800" : "bg-slate-50 border-slate-200"
                    }`}
                  >
                    <div className="space-y-1">
                      <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-wider block">
                        {s.formula}
                      </span>
                      <p className={`text-xs leading-relaxed font-sans ${headingClass}`}>{s.improved}</p>
                    </div>
                    <button
                      onClick={() => {
                        copyToClipboard(s.improved, `rewrite_${idx}`);
                        setCopiedIndex(idx);
                        setTimeout(() => setCopiedIndex(null), 1500);
                      }}
                      className="shrink-0 p-2 rounded-lg bg-indigo-600/10 hover:bg-indigo-600/20 text-indigo-500 transition border border-indigo-500/20"
                      title="Copy rewrite"
                    >
                      {copiedIndex === idx ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                ))}
              </div>
            ) : null}
          </div>
        </div>
      )}

      {/* ═══════════════ MODAL: FULLSCREEN ATS STREAM ═══════════════ */}
      {isStreamExpanded && parseDetails && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-md z-50 flex items-center justify-center p-6">
          <div className={`w-full max-w-5xl h-[85vh] rounded-3xl ${isDark ? "bg-slate-900 border border-slate-800" : "bg-white border border-slate-200"} p-6 flex flex-col space-y-4 shadow-2xl`}>
            <div className="flex justify-between items-center border-b border-slate-800/80 pb-3">
              <div className="flex items-center space-x-3">
                <Terminal className="w-5 h-5 text-emerald-500" />
                <div>
                  <h3 className={`text-sm font-bold uppercase tracking-wider ${headingClass}`}>
                    ATS Document Text Stream (Full Reading Order)
                  </h3>
                  <p className={`text-xs ${labelClass}`}>
                    Lines as sequentially parsed by enterprise ATS extractors (Greenhouse, Workday, Lever)
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsStreamExpanded(false)}
                className={`p-2 rounded-xl border transition ${
                  isDark ? "border-slate-800 hover:bg-slate-800 text-slate-400" : "border-slate-200 hover:bg-slate-100 text-slate-600"
                }`}
              >
                <Minimize2 className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto rounded-2xl bg-slate-950 p-6 font-mono text-xs text-emerald-400/90 leading-relaxed border border-slate-800">
              {parseDetails.lines?.map((line: string, i: number) => (
                <div key={i} className="flex hover:bg-slate-900/60 py-1">
                  <span className="w-12 select-none text-slate-600 text-right pr-4 shrink-0 font-semibold">{i + 1}</span>
                  <span className="whitespace-pre-wrap">{line}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function roundPct(val: any): number {
  if (!val) return 0;
  return Math.round(Number(val) * 100);
}
