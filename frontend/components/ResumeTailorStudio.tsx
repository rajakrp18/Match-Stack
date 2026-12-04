"use client";

import React, { useState } from "react";
import {
  Upload,
  FileText,
  Sparkles,
  CheckCircle2,
  XCircle,
  ArrowRight,
  Download,
  ShieldCheck,
  Edit3,
  Plus,
  Trash2,
  RefreshCw,
  BookOpen,
  Gauge,
  Terminal,
  Link as LinkIcon,
  Wand2,
} from "lucide-react";
import { API_BASE, EMPTY_STRUCTURED_RESUME, SAMPLE_JD, SAMPLE_RESUME } from "@/lib/api";
import {
  ExportAuditResult,
  PointerEdit,
  StructuredResume,
  TailorSuggestionPlan,
} from "@/types/matchstack";

interface ResumeTailorStudioProps {
  isDark: boolean;
  resumeText: string;
  setResumeText: (val: string) => void;
  structuredResume: StructuredResume;
  setStructuredResume: (val: StructuredResume) => void;
  jdText: string;
  setJdText: (val: string) => void;
  targetRole: string;
  setTargetRole: (val: string) => void;
  targetCompany: string;
  setTargetCompany: (val: string) => void;
  atsReport: any;
  setAtsReport: (val: any) => void;
  parseDetails: any;
  setParseDetails: (val: any) => void;
  suggestionPlan: TailorSuggestionPlan | null;
  setSuggestionPlan: (val: TailorSuggestionPlan | null) => void;
  studioStep: 0 | 1 | 2 | 3;
  setStudioStep: (step: 0 | 1 | 2 | 3) => void;
  onSyncKit: () => void;
}

export default function ResumeTailorStudio({
  isDark,
  resumeText,
  setResumeText,
  structuredResume,
  setStructuredResume,
  jdText,
  setJdText,
  targetRole,
  setTargetRole,
  targetCompany,
  setTargetCompany,
  atsReport,
  setAtsReport,
  parseDetails,
  setParseDetails,
  suggestionPlan,
  setSuggestionPlan,
  studioStep,
  setStudioStep,
  onSyncKit,
}: ResumeTailorStudioProps) {
  const [parsing, setParsing] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [exporting, setExporting] = useState<"pdf" | "docx" | "audit" | null>(null);
  const [template, setTemplate] = useState<"classic" | "modern" | "compact">("modern");
  const [compact1Page, setCompact1Page] = useState(false);
  const [auditResult, setAuditResult] = useState<ExportAuditResult | null>(null);
  const [liveJdScore, setLiveJdScore] = useState<number | null>(null);
  const [uploadErr, setUploadErr] = useState<string | null>(null);

  // Full ATS Scorer & AI Review states
  const [aiReview, setAiReview] = useState<any>(null);
  const [aiReviewLoading, setAiReviewLoading] = useState(false);
  const [findingFilter, setFindingFilter] = useState<"all" | "critical" | "warning" | "pass">("all");
  const [streamTab, setStreamTab] = useState<"stream" | "links">("stream");
  const [bulletRewrites, setBulletRewrites] = useState<Record<number, any>>({});
  const [rewritingIdx, setRewritingIdx] = useState<number | null>(null);

  // Interactive JD Suggestion Acceptance State
  const [acceptHeadline, setAcceptHeadline] = useState(true);
  const [headlineDraft, setHeadlineDraft] = useState("");
  const [acceptSummary, setAcceptSummary] = useState(true);
  const [summaryDraft, setSummaryDraft] = useState("");
  const [pointerEdits, setPointerEdits] = useState<PointerEdit[]>([]);
  const [checkedNewSkills, setCheckedNewSkills] = useState<string[]>([]);
  const [applySkillsReorder, setApplySkillsReorder] = useState(true);

  const clearResumeAll = () => {
    setResumeText("");
    setStructuredResume(EMPTY_STRUCTURED_RESUME);
    setAtsReport(null);
    setParseDetails(null);
    setAiReview(null);
    setAuditResult(null);
    setSuggestionPlan(null);
    setLiveJdScore(null);
    setUploadErr(null);
    try {
      localStorage.removeItem("matchstack_resume_text");
      localStorage.removeItem("matchstack_structured_resume");
    } catch {}
  };

  const clearJdAll = () => {
    setJdText("");
    setTargetRole("");
    setTargetCompany("");
    setSuggestionPlan(null);
    setLiveJdScore(null);
  };

  const cardClass = isDark
    ? "bg-[#111827] border border-slate-800 shadow-lg"
    : "bg-white border border-slate-200 shadow-[0_1px_3px_rgba(15,23,42,0.05)]";
  const inputClass = isDark
    ? "bg-[#090D16] border border-slate-800 text-slate-200 placeholder-slate-500 focus:border-blue-500"
    : "bg-slate-50 border border-slate-200 text-slate-900 placeholder-slate-400 focus:border-blue-600";
  const headingClass = isDark ? "text-white font-bold" : "text-slate-900 font-bold";
  const labelClass = isDark ? "text-slate-400" : "text-slate-600";

  const runAiReview = async (textToReview: string) => {
    if (!textToReview.trim()) return;
    setAiReviewLoading(true);
    try {
      const res = await fetch(`${API_BASE}/resume/ai-review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ raw_text: textToReview }),
      });
      if (res.ok) setAiReview(await res.json());
    } catch {
    } finally {
      setAiReviewLoading(false);
    }
  };

  const handleUploadFile = async (file: File) => {
    setParsing(true);
    setUploadErr(null);
    const formData = new FormData();
    formData.append("file", file);
    try {
      const res = await fetch(`${API_BASE}/resume/upload-structured`, {
        method: "POST",
        body: formData,
      });
      if (res.ok) {
        const d = await res.json();
        setParseDetails(d.parse_details);
        setAtsReport(d.ats_report);
        const extractedText = d.parse_details?.raw_text || "";
        setResumeText(extractedText);
        if (d.structured_resume) {
          setStructuredResume(d.structured_resume);
        }
        runAiReview(extractedText);
      } else {
        const err = await res.json().catch(() => ({}));
        setUploadErr(err.detail || "Upload failed");
      }
    } catch {
      setUploadErr("Could not reach backend API.");
    } finally {
      setParsing(false);
    }
  };

  const handleParseTextAndAudit = async (textOverride?: string) => {
    const txt = textOverride ?? resumeText;
    if (!txt.trim()) return null;
    setParsing(true);
    try {
      const [lintRes, structRes] = await Promise.all([
        fetch(`${API_BASE}/resume/lint-text`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ raw_text: txt }),
        }),
        fetch(`${API_BASE}/resume/structure`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ raw_text: txt, hyperlinks: parseDetails?.hyperlinks || [] }),
        }),
      ]);
      if (lintRes.ok) {
        const ld = await lintRes.json();
        setParseDetails(ld.parse_details);
        setAtsReport(ld.ats_report);
      }
      runAiReview(txt);
      if (structRes.ok) {
        const sd = await structRes.json();
        setStructuredResume(sd.structured_resume);
        return sd.structured_resume as StructuredResume;
      }
    } catch {
    } finally {
      setParsing(false);
    }
    return null;
  };

  const handleQuickBulletRewrite = async (bulletText: string, idx: number) => {
    setRewritingIdx(idx);
    try {
      const res = await fetch(`${API_BASE}/bullets/rewrite`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bullet: bulletText, target_role: targetRole || "Software Engineer" }),
      });
      if (res.ok) {
        const d = await res.json();
        setBulletRewrites((prev) => ({ ...prev, [idx]: d.suggestions || [] }));
      }
    } finally {
      setRewritingIdx(null);
    }
  };

  const handleAnalyzeAndSuggest = async () => {
    if (!jdText.trim()) return;
    setAnalyzing(true);
    try {
      let activeStruct = structuredResume;
      if (!activeStruct.header.full_name && resumeText.trim()) {
        const parsed = await handleParseTextAndAudit(resumeText);
        if (parsed) activeStruct = parsed;
      }

      const res = await fetch(`${API_BASE}/resume/tailor-suggest`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          structured_resume: activeStruct,
          jd_text: jdText,
          job_title: targetRole,
          company_name: targetCompany,
        }),
      });
      if (res.ok) {
        const plan: TailorSuggestionPlan = await res.json();
        setSuggestionPlan(plan);
        setHeadlineDraft(plan.headline_edit?.suggested || activeStruct.header.headline || "");
        setSummaryDraft(plan.summary_edit?.suggested || activeStruct.summary || "");
        setAcceptHeadline(Boolean(plan.headline_edit?.suggested));
        setAcceptSummary(Boolean(plan.summary_edit?.suggested));
        setPointerEdits((plan.pointer_edits || []).map((e) => ({ ...e, status: "accepted" })));
        setCheckedNewSkills([]);
        setApplySkillsReorder(Boolean(plan.skills_suggestions?.suggested_skills_blocks?.length));
        setLiveJdScore(plan.before_score);
        setStudioStep(2);
      }
    } catch {
    } finally {
      setAnalyzing(false);
    }
  };

  const handleApplyEditsToBuilder = async () => {
    const clone: StructuredResume = JSON.parse(JSON.stringify(structuredResume));

    if (acceptHeadline && headlineDraft.trim()) {
      clone.header.headline = headlineDraft.trim();
    }
    if (acceptSummary && summaryDraft.trim()) {
      clone.summary = summaryDraft.trim();
    }

    const acceptedPointers = pointerEdits.filter((e) => e.status === "accepted");
    acceptedPointers
      .filter((e) => e.action === "rewrite" && e.bullet_index >= 0)
      .forEach((e) => {
        const list = e.section === "experience" ? clone.experience : clone.projects;
        if (list[e.item_index] && list[e.item_index].bullets[e.bullet_index] !== undefined) {
          list[e.item_index].bullets[e.bullet_index] = e.suggested;
        }
      });
    acceptedPointers
      .filter((e) => e.action === "add_pointer")
      .forEach((e) => {
        const list = e.section === "experience" ? clone.experience : clone.projects;
        const targetIdx = list[e.item_index] ? e.item_index : 0;
        if (list[targetIdx] && !list[targetIdx].bullets.includes(e.suggested)) {
          list[targetIdx].bullets.push(e.suggested);
        }
      });

    if (applySkillsReorder && suggestionPlan?.skills_suggestions?.suggested_skills_blocks?.length) {
      clone.skills = suggestionPlan.skills_suggestions.suggested_skills_blocks.map((s) => ({ ...s }));
    }
    if (checkedNewSkills.length > 0) {
      if (clone.skills.length > 0) {
        const existingLower = clone.skills.map((s) => s.items.toLowerCase()).join(" ");
        const toAdd = checkedNewSkills.filter((sk) => !existingLower.includes(sk.toLowerCase()));
        if (toAdd.length > 0) clone.skills[0].items = `${clone.skills[0].items}, ${toAdd.join(", ")}`;
      } else {
        clone.skills.push({ category: "Technical Skills", items: checkedNewSkills.join(", ") });
      }
    }

    setStructuredResume(clone);

    try {
      const [rescoreRes, auditRes] = await Promise.all([
        fetch(`${API_BASE}/resume/rescore`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ structured_resume: clone, jd_text: jdText }),
        }),
        fetch(`${API_BASE}/resume/export/audit`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            structured_resume: clone,
            template,
            compact_1page: compact1Page,
          }),
        }),
      ]);
      if (rescoreRes.ok) {
        const rd = await rescoreRes.json();
        setAtsReport(rd.ats_report);
        if (rd.flattened_text) setResumeText(rd.flattened_text);
        if (rd.jd_report?.match_score) setLiveJdScore(rd.jd_report.match_score);
      }
      if (auditRes.ok) setAuditResult(await auditRes.json());
    } catch {}

    setStudioStep(3);
  };

  const runSelfAudit = async () => {
    setExporting("audit");
    try {
      const res = await fetch(`${API_BASE}/resume/export/audit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          structured_resume: structuredResume,
          template,
          compact_1page: compact1Page,
        }),
      });
      if (res.ok) setAuditResult(await res.json());
    } finally {
      setExporting(null);
    }
  };

  const handleDownload = async (format: "pdf" | "docx") => {
    setExporting(format);
    const cleanName = `${(structuredResume.header.full_name || "Resume").replace(/\s+/g, "_")}_${(
      targetCompany || targetRole || "Tailored"
    ).replace(/\s+/g, "_")}`;
    try {
      const res = await fetch(`${API_BASE}/resume/export/${format}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          structured_resume: structuredResume,
          template,
          compact_1page: compact1Page,
          filename: cleanName,
        }),
      });
      if (res.ok) {
        const blob = await res.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `${cleanName}.${format}`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
      }
    } finally {
      setExporting(null);
    }
  };

  const atsScoreVal = atsReport?.ats_score ?? atsReport?.overall_score ?? null;
  const breakdown = atsReport?.score_breakdown || {};
  const filteredFindings = (atsReport?.findings || []).filter((f: any) =>
    findingFilter === "all" ? true : f.severity === findingFilter
  );

  return (
    <div className="space-y-5">
      {/* STEPPER BAR (Including Restored ATS Scorer View!) */}
      <div className={`rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-3 ${cardClass}`}>
        <div className="flex flex-wrap items-center gap-2">
          {[
            { num: 0, title: "ATS Resume & AI Scorer", icon: Gauge },
            { num: 1, title: "1. Input Resume & JD", icon: BookOpen },
            { num: 2, title: "2. Review Suggested Edits", icon: Sparkles },
            { num: 3, title: "3. Builder & PDF/DOCX Export", icon: Download },
          ].map(({ num, title, icon: Icon }) => (
            <button
              key={num}
              onClick={() => setStudioStep(num as 0 | 1 | 2 | 3)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center space-x-1.5 ${
                studioStep === num
                  ? "bg-gradient-to-r from-[#1D4ED8] to-[#0F766E] text-white shadow-sm"
                  : isDark
                  ? "bg-[#090D16] text-slate-400 hover:text-white border border-slate-800"
                  : "bg-slate-50 text-slate-600 hover:text-slate-900 border border-slate-200"
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{title}</span>
            </button>
          ))}
        </div>

        <div className="flex items-center space-x-2 text-xs">
          {atsScoreVal !== null && (
            <button
              onClick={() => setStudioStep(0)}
              className="px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-500 border border-emerald-500/30 font-mono font-bold hover:bg-emerald-500/25 transition"
            >
              ATS Score: {atsScoreVal}/100
            </button>
          )}
          {aiReview?.ai_score && (
            <button
              onClick={() => setStudioStep(0)}
              className="px-3 py-1 rounded-full bg-blue-500/15 text-blue-400 border border-blue-500/30 font-mono font-bold"
            >
              AI Score: {aiReview.ai_score}/100
            </button>
          )}
          {liveJdScore !== null && (
            <span className="px-3 py-1 rounded-full bg-purple-500/15 text-purple-400 border border-purple-500/30 font-mono font-bold">
              JD Match: {liveJdScore}%
            </span>
          )}
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════
          STEP 0: FULL VISUAL ATS SCORER + AI CRITIQUE + BOT STREAM
      ════════════════════════════════════════════════════════ */}
      {studioStep === 0 && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          {/* Left 4 Cols: Quick Upload/Paste & Bot Stream */}
          <div className="xl:col-span-4 space-y-5">
            <div className={`rounded-2xl p-5 space-y-4 ${cardClass}`}>
              <div className="flex items-center justify-between">
                <h3 className={`text-sm uppercase tracking-wider ${headingClass}`}>Resume Scanner</h3>
                <div className="flex items-center space-x-3">
                  {resumeText.trim() && (
                    <button
                      onClick={clearResumeAll}
                      className="text-xs font-bold text-rose-500 hover:underline flex items-center space-x-1"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>Clear</span>
                    </button>
                  )}
                  <button
                    onClick={() => {
                      setResumeText(SAMPLE_RESUME);
                      handleParseTextAndAudit(SAMPLE_RESUME);
                    }}
                    className="text-xs font-bold text-blue-500 hover:underline"
                  >
                    Load Sample
                  </button>
                </div>
              </div>
              <label className={`block border-2 border-dashed rounded-xl p-4 text-center cursor-pointer transition ${isDark ? "border-slate-800 hover:border-blue-500 bg-[#090D16]" : "border-slate-200 hover:border-blue-600 bg-slate-50"}`}>
                <Upload className="w-5 h-5 mx-auto text-blue-500 mb-1" />
                <p className={`text-xs font-bold ${headingClass}`}>
                  {parsing ? "Scanning..." : "Upload PDF or DOCX Resume"}
                </p>
                <input
                  type="file"
                  accept=".pdf,.docx,.doc"
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files?.[0]) handleUploadFile(e.target.files[0]);
                  }}
                />
              </label>

              <textarea
                value={resumeText}
                onChange={(e) => setResumeText(e.target.value)}
                rows={7}
                placeholder="Or paste raw resume text..."
                className={`w-full rounded-xl p-3 text-xs font-mono focus:outline-none ${inputClass}`}
              />
              <button
                onClick={() => handleParseTextAndAudit()}
                disabled={parsing || !resumeText.trim()}
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#1D4ED8] to-[#0F766E] text-white text-xs font-bold disabled:opacity-40"
              >
                {parsing ? "Running ATS + AI Audit..." : "Run Deterministic ATS + AI Scorer"}
              </button>
            </div>

            {/* ATS Bot Text Stream & Links */}
            {parseDetails && (
              <div className={`rounded-2xl p-5 space-y-3 ${cardClass}`}>
                <div className="flex items-center justify-between">
                  <span className={`text-xs font-bold uppercase flex items-center space-x-1.5 ${headingClass}`}>
                    <Terminal className="w-4 h-4 text-blue-500" />
                    <span>ATS Bot Text Stream</span>
                  </span>
                  <div className="flex space-x-1 text-[11px]">
                    <button
                      onClick={() => setStreamTab("stream")}
                      className={`px-2 py-0.5 rounded font-semibold ${streamTab === "stream" ? "bg-blue-600 text-white" : labelClass}`}
                    >
                      Stream
                    </button>
                    <button
                      onClick={() => setStreamTab("links")}
                      className={`px-2 py-0.5 rounded font-semibold ${streamTab === "links" ? "bg-blue-600 text-white" : labelClass}`}
                    >
                      Links ({parseDetails.hyperlinks?.length || 0})
                    </button>
                  </div>
                </div>
                {streamTab === "stream" ? (
                  <pre className={`p-3 rounded-xl border text-[11px] font-mono max-h-60 overflow-y-auto whitespace-pre-wrap ${inputClass}`}>
                    {parseDetails.raw_text}
                  </pre>
                ) : (
                  <div className="space-y-1.5 max-h-60 overflow-y-auto text-xs">
                    {(parseDetails.hyperlinks || []).length === 0 ? (
                      <p className={labelClass}>No clickable PDF URL annotations detected.</p>
                    ) : (
                      parseDetails.hyperlinks.map((lnk: string, i: number) => (
                        <a
                          key={i}
                          href={lnk}
                          target="_blank"
                          rel="noreferrer"
                          className="flex items-center space-x-1.5 text-blue-500 hover:underline truncate"
                        >
                          <LinkIcon className="w-3 h-3 shrink-0" />
                          <span className="truncate">{lnk}</span>
                        </a>
                      ))
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right 8 Cols: Hero Score Ring, AI Review, Bullets & Findings */}
          <div className="xl:col-span-8 space-y-5">
            {atsReport ? (
              <>
                {/* Score Ring + 5 Sub-Score Bars */}
                <div className={`rounded-2xl p-6 flex flex-col md:flex-row items-center gap-6 ${cardClass}`}>
                  <div className="relative w-28 h-28 shrink-0">
                    <svg className="w-28 h-28 -rotate-90" viewBox="0 0 80 80">
                      <circle cx="40" cy="40" r="34" fill="none" stroke={isDark ? "#1f2937" : "#e2e8f0"} strokeWidth="8" />
                      <circle
                        cx="40"
                        cy="40"
                        r="34"
                        fill="none"
                        stroke={atsScoreVal >= 80 ? "#10b981" : atsScoreVal >= 60 ? "#3b82f6" : "#f59e0b"}
                        strokeWidth="8"
                        strokeLinecap="round"
                        strokeDasharray={`${((atsScoreVal || 0) / 100) * 213.6} 213.6`}
                      />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <span className="text-3xl font-black font-mono text-blue-500">{atsScoreVal}</span>
                      <span className={`text-[10px] font-bold ${labelClass}`}>ATS / 100</span>
                    </div>
                  </div>

                  <div className="flex-1 space-y-3 w-full">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/15 text-emerald-500 border border-emerald-500/30">
                        {atsReport.summary_verdict?.badge}
                      </span>
                      <button
                        onClick={() => setStudioStep(1)}
                        className="px-3.5 py-1.5 rounded-xl bg-blue-600 text-white text-xs font-bold"
                      >
                        Tailor Against a Job Description →
                      </button>
                    </div>
                    <p className={`text-xs ${labelClass}`}>{atsReport.summary_verdict?.summary}</p>
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 pt-1">
                      {[
                        { k: "contact_info", l: "Contact" },
                        { k: "section_hierarchy", l: "Sections" },
                        { k: "layout_parseability", l: "Layout" },
                        { k: "bullet_impact_metrics", l: "Metrics" },
                        { k: "content_depth_length", l: "Depth" },
                      ].map((m) => {
                        const item = breakdown[m.k] || { score: 0, max: 20 };
                        const pct = Math.min(100, Math.round((item.score / (item.max || 20)) * 100));
                        return (
                          <div key={m.k} className="space-y-1">
                            <div className="flex justify-between text-[10px] font-bold">
                              <span className={labelClass}>{m.l}</span>
                              <span className={headingClass}>
                                {item.score}/{item.max}
                              </span>
                            </div>
                            <div className="h-1.5 rounded-full bg-slate-500/20 overflow-hidden">
                              <div className="h-full rounded-full bg-blue-500" style={{ width: `${pct}%` }} />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* AI Resume Critique Card */}
                <div className={`rounded-2xl p-5 space-y-3 ${cardClass}`}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <Sparkles className="w-4 h-4 text-blue-500" />
                      <h4 className={`text-xs font-bold uppercase ${headingClass}`}>
                        AI Technical Recruiter Review {aiReview?.provider ? `(${aiReview.provider})` : ""}
                      </h4>
                    </div>
                    {aiReviewLoading ? (
                      <RefreshCw className="w-4 h-4 animate-spin text-blue-500" />
                    ) : (
                      <button onClick={() => runAiReview(resumeText)} className="text-xs font-bold text-blue-500 hover:underline">
                        Re-run AI Review
                      </button>
                    )}
                  </div>
                  {aiReview && (
                    <div className="space-y-3 text-xs">
                      <div className="flex items-center space-x-3">
                        <span className="px-2.5 py-1 rounded-lg bg-blue-500/15 text-blue-400 font-mono font-black">
                          AI Score: {aiReview.ai_score}/100
                        </span>
                        <span className={labelClass}>{aiReview.headline_verdict}</span>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div className="p-3 rounded-xl bg-emerald-500/5 border border-emerald-500/20 space-y-1">
                          <span className="font-bold text-emerald-500 uppercase text-[10px]">Strengths</span>
                          <ul className={`list-disc pl-4 space-y-1 ${labelClass}`}>
                            {(aiReview.top_strengths || []).map((s: string, i: number) => (
                              <li key={i}>{s}</li>
                            ))}
                          </ul>
                        </div>
                        <div className="p-3 rounded-xl bg-amber-500/5 border border-amber-500/20 space-y-1">
                          <span className="font-bold text-amber-500 uppercase text-[10px]">AI Suggested Fixes</span>
                          <ul className={`list-disc pl-4 space-y-1 ${labelClass}`}>
                            {(aiReview.critical_improvements || []).map((s: string, i: number) => (
                              <li key={i}>{s}</li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Bullet X-Y-Z Linter */}
                {atsReport.bullet_analysis?.samples?.length > 0 && (
                  <div className={`rounded-2xl p-5 space-y-3 ${cardClass}`}>
                    <div className="flex items-center justify-between">
                      <h4 className={`text-xs font-bold uppercase ${headingClass}`}>
                        Bullet Point X-Y-Z Audit ({atsReport.bullet_analysis.quantified_count}/{atsReport.bullet_analysis.total_bullets} Quantified)
                      </h4>
                    </div>
                    <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                      {atsReport.bullet_analysis.samples.map((b: any, i: number) => (
                        <div key={i} className={`p-3 rounded-xl border space-y-2 text-xs ${isDark ? "bg-[#090D16] border-slate-800" : "bg-slate-50 border-slate-200"}`}>
                          <div className="flex items-start justify-between gap-2">
                            <p className={headingClass}>{b.text || b.original_text}</p>
                            <button
                              onClick={() => handleQuickBulletRewrite(b.text || b.original_text, i)}
                              disabled={rewritingIdx === i}
                              className="px-2.5 py-1 rounded-lg bg-blue-600/15 text-blue-400 border border-blue-500/30 font-bold shrink-0 flex items-center space-x-1"
                            >
                              <Wand2 className="w-3 h-3" />
                              <span>{rewritingIdx === i ? "..." : "X-Y-Z Rewrite"}</span>
                            </button>
                          </div>
                          <div className="flex items-center space-x-2 text-[10px]">
                            <span className={b.has_metric ? "text-emerald-500 font-bold" : "text-amber-500 font-bold"}>
                              {b.has_metric ? "✓ Has Metric" : "⚠ Missing Metric"}
                            </span>
                            <span>•</span>
                            <span className={b.is_strong_verb ? "text-emerald-500" : "text-amber-500"}>
                              Verb: &quot;{b.lead_verb}&quot; {b.is_strong_verb ? "(Strong)" : "(Weak/Passive)"}
                            </span>
                          </div>
                          {bulletRewrites[i] && (
                            <div className="pt-2 border-t border-slate-500/20 space-y-1.5">
                              {bulletRewrites[i].slice(0, 2).map((s: any, si: number) => (
                                <div key={si} className="p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-[11px]">
                                  <strong className="text-emerald-500">{s.formula}:</strong> {s.improved}
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Diagnostic Findings */}
                <div className={`rounded-2xl p-5 space-y-3 ${cardClass}`}>
                  <div className="flex items-center justify-between">
                    <h4 className={`text-xs font-bold uppercase ${headingClass}`}>
                      Diagnostic Findings ({atsReport.findings?.length || 0})
                    </h4>
                    <div className="flex space-x-1 text-[11px]">
                      {(["all", "critical", "warning", "pass"] as const).map((sev) => (
                        <button
                          key={sev}
                          onClick={() => setFindingFilter(sev)}
                          className={`px-2.5 py-0.5 rounded capitalize font-semibold ${
                            findingFilter === sev ? "bg-blue-600 text-white" : labelClass
                          }`}
                        >
                          {sev}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-2 max-h-60 overflow-y-auto">
                    {filteredFindings.map((f: any, idx: number) => (
                      <div
                        key={idx}
                        className={`p-2.5 rounded-xl border text-xs ${
                          f.severity === "critical"
                            ? "bg-rose-500/10 border-rose-500/30 text-rose-400"
                            : f.severity === "warning"
                            ? "bg-amber-500/10 border-amber-500/30 text-amber-400"
                            : "bg-emerald-500/10 border-emerald-500/30 text-emerald-500"
                        }`}
                      >
                        <strong>{f.title}:</strong> {f.message}
                      </div>
                    ))}
                  </div>
                </div>
              </>
            ) : (
              <div className={`p-14 rounded-2xl text-center space-y-3 ${cardClass}`}>
                <Gauge className="w-10 h-10 mx-auto text-blue-500" />
                <p className={`text-sm font-bold ${headingClass}`}>Upload or Paste Your Resume to Score & Inspect</p>
                <p className={`text-xs max-w-md mx-auto ${labelClass}`}>
                  See your deterministic ATS score (0–100), AI technical recruiter critique, multi-column layout safety, extracted links, and X-Y-Z bullet audits.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════
          STEP 1: PASTE/UPLOAD RESUME + PASTE TARGET JD
      ════════════════════════════════════════════════════════ */}
      {studioStep === 1 && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          <div className={`xl:col-span-6 rounded-2xl p-5 space-y-3.5 ${cardClass}`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <FileText className="w-4 h-4 text-blue-500" />
                <h3 className={`text-sm uppercase tracking-wider ${headingClass}`}>
                  Your Current Resume (PDF, DOCX, or Text)
                </h3>
              </div>
              <div className="flex items-center space-x-3">
                {(resumeText.trim() || atsReport || structuredResume.header.full_name) && (
                  <button
                    onClick={clearResumeAll}
                    className="text-xs font-bold text-rose-500 hover:underline flex items-center space-x-1"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>Clear Resume</span>
                  </button>
                )}
                <button
                  onClick={() => {
                    setResumeText(SAMPLE_RESUME);
                    handleParseTextAndAudit(SAMPLE_RESUME);
                  }}
                  className="text-xs font-bold text-blue-500 hover:underline"
                >
                  Load Sample Resume
                </button>
              </div>
            </div>

            <label className={`block border-2 border-dashed rounded-xl p-4 text-center cursor-pointer transition ${isDark ? "border-slate-800 hover:border-blue-500 bg-[#090D16]" : "border-slate-200 hover:border-blue-600 bg-slate-50"}`}>
              <Upload className="w-5 h-5 mx-auto text-blue-500 mb-1" />
              <p className={`text-xs font-bold ${headingClass}`}>
                {parsing ? "Extracting & Structuring Resume..." : "Drop PDF or DOCX here, or click to browse"}
              </p>
              <input
                type="file"
                accept=".pdf,.docx,.doc"
                className="hidden"
                onChange={(e) => {
                  if (e.target.files?.[0]) handleUploadFile(e.target.files[0]);
                }}
              />
            </label>

            {uploadErr && (
              <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs">{uploadErr}</div>
            )}

            <textarea
              value={resumeText}
              onChange={(e) => setResumeText(e.target.value)}
              rows={11}
              placeholder="Or paste your resume text directly here..."
              className={`w-full rounded-xl p-3.5 text-xs font-mono leading-relaxed focus:outline-none ${inputClass}`}
            />

            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                onClick={() => handleParseTextAndAudit()}
                disabled={parsing || !resumeText.trim()}
                className={`px-4 py-2 rounded-xl border text-xs font-bold transition disabled:opacity-40 ${
                  isDark ? "border-slate-700 text-blue-400 hover:bg-slate-800" : "border-slate-300 text-blue-700"
                }`}
              >
                {parsing ? "Scoring & Parsing..." : "Parse & Compute ATS Score"}
              </button>

              {atsReport && (
                <button
                  onClick={() => setStudioStep(0)}
                  className="text-xs font-bold text-emerald-500 hover:underline flex items-center space-x-1"
                >
                  <Gauge className="w-3.5 h-3.5" />
                  <span>ATS Score {atsScoreVal}/100 — Open Full Scorer →</span>
                </button>
              )}
            </div>
          </div>

          <div className={`xl:col-span-6 rounded-2xl p-5 space-y-3.5 ${cardClass}`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <BookOpen className="w-4 h-4 text-blue-500" />
                <h3 className={`text-sm uppercase tracking-wider ${headingClass}`}>
                  Target Job Description (From Any Platform)
                </h3>
              </div>
              <div className="flex items-center space-x-3">
                {(jdText.trim() || targetRole.trim() || targetCompany.trim()) && (
                  <button
                    onClick={clearJdAll}
                    className="text-xs font-bold text-rose-500 hover:underline flex items-center space-x-1"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>Clear JD</span>
                  </button>
                )}
                <button
                  onClick={() => {
                    setJdText(SAMPLE_JD);
                    if (!targetRole) setTargetRole("Software Engineer");
                    if (!targetCompany) setTargetCompany("Target Tech Company");
                  }}
                  className="text-xs font-bold text-blue-500 hover:underline"
                >
                  Load Sample JD
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={`text-[11px] font-semibold block mb-1 ${labelClass}`}>Target Role Title</label>
                <input
                  type="text"
                  value={targetRole}
                  onChange={(e) => setTargetRole(e.target.value)}
                  placeholder="e.g. Backend Software Engineer"
                  className={`w-full rounded-xl px-3.5 py-2 text-xs focus:outline-none ${inputClass}`}
                />
              </div>
              <div>
                <label className={`text-[11px] font-semibold block mb-1 ${labelClass}`}>Company Name</label>
                <input
                  type="text"
                  value={targetCompany}
                  onChange={(e) => setTargetCompany(e.target.value)}
                  placeholder="e.g. Razorpay, Stripe, Google"
                  className={`w-full rounded-xl px-3.5 py-2 text-xs focus:outline-none ${inputClass}`}
                />
              </div>
            </div>

            <textarea
              value={jdText}
              onChange={(e) => setJdText(e.target.value)}
              rows={13}
              placeholder="Paste the full job description from LinkedIn, Indeed, Naukri, Greenhouse, or Lever..."
              className={`w-full rounded-xl p-3.5 text-xs leading-relaxed focus:outline-none ${inputClass}`}
            />

            <button
              onClick={handleAnalyzeAndSuggest}
              disabled={analyzing || !jdText.trim() || !resumeText.trim()}
              className="w-full flex items-center justify-center space-x-2 py-3 rounded-xl bg-gradient-to-r from-[#1D4ED8] to-[#0F766E] hover:from-[#1E40AF] hover:to-[#0D9488] text-white text-xs font-bold shadow-lg transition disabled:opacity-50"
            >
              {analyzing ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              <span>
                {analyzing ? "Analyzing JD vs Your Projects & Suggesting Edits..." : "Suggest Tailored Project & Resume Edits First ✨"}
              </span>
            </button>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════
          STEP 2: JD-DRIVEN EDIT SUGGESTIONS QUEUE
      ════════════════════════════════════════════════════════ */}
      {studioStep === 2 && suggestionPlan && (
        <div className="space-y-5">
          <div className={`rounded-2xl p-6 space-y-4 ${cardClass}`}>
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center space-x-2">
                  <span className="text-[11px] font-mono px-2.5 py-0.5 rounded-full bg-blue-500/15 text-blue-400 border border-blue-500/30">
                    Engine: {suggestionPlan.provider}
                  </span>
                  <span className={`text-xs font-bold ${headingClass}`}>
                    {targetRole || "Target Role"} {targetCompany ? `@ ${targetCompany}` : ""}
                  </span>
                </div>
                <p className={`text-xs leading-relaxed ${labelClass}`}>{suggestionPlan.summary_analysis}</p>
              </div>
              <div className="flex items-center space-x-4 shrink-0">
                <div className="text-center">
                  <div className={`text-[10px] uppercase font-bold ${labelClass}`}>Before</div>
                  <div className="text-2xl font-black font-mono text-amber-400">{suggestionPlan.before_score}%</div>
                </div>
                <ArrowRight className="w-5 h-5 text-blue-500" />
                <div className="text-center">
                  <div className={`text-[10px] uppercase font-bold ${labelClass}`}>Projected</div>
                  <div className="text-2xl font-black font-mono text-emerald-500">{suggestionPlan.projected_after_score}%</div>
                </div>
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-500/20">
              {suggestionPlan.matched_skills.map((s) => (
                <span key={s} className="px-2 py-0.5 rounded text-[11px] font-mono bg-emerald-500/15 text-emerald-500 border border-emerald-500/30">
                  ✓ {s}
                </span>
              ))}
              {suggestionPlan.missing_skills.map((s) => (
                <span key={s} className="px-2 py-0.5 rounded text-[11px] font-mono bg-rose-500/10 text-rose-400 border border-rose-500/20">
                  Missing Skill: {s}
                </span>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {suggestionPlan.headline_edit && (
              <div className={`rounded-2xl p-5 space-y-3 ${cardClass}`}>
                <div className="flex items-center justify-between">
                  <h4 className={`text-xs uppercase font-bold ${headingClass}`}>Suggested Headline</h4>
                  <button
                    onClick={() => setAcceptHeadline(!acceptHeadline)}
                    className={`px-3 py-1 rounded-lg text-xs font-bold ${acceptHeadline ? "bg-emerald-500/20 text-emerald-500" : "bg-slate-500/20 text-slate-400"}`}
                  >
                    {acceptHeadline ? "✓ Accepted" : "Skipped"}
                  </button>
                </div>
                <p className={`text-[11px] ${labelClass}`}>{suggestionPlan.headline_edit.reason}</p>
                <input
                  type="text"
                  value={headlineDraft}
                  onChange={(e) => setHeadlineDraft(e.target.value)}
                  className={`w-full rounded-xl px-3 py-2 text-xs focus:outline-none ${inputClass}`}
                />
              </div>
            )}
            {suggestionPlan.summary_edit && (
              <div className={`rounded-2xl p-5 space-y-3 ${cardClass}`}>
                <div className="flex items-center justify-between">
                  <h4 className={`text-xs uppercase font-bold ${headingClass}`}>Suggested Summary</h4>
                  <button
                    onClick={() => setAcceptSummary(!acceptSummary)}
                    className={`px-3 py-1 rounded-lg text-xs font-bold ${acceptSummary ? "bg-emerald-500/20 text-emerald-500" : "bg-slate-500/20 text-slate-400"}`}
                  >
                    {acceptSummary ? "✓ Accepted" : "Skipped"}
                  </button>
                </div>
                <p className={`text-[11px] ${labelClass}`}>{suggestionPlan.summary_edit.reason}</p>
                <textarea
                  value={summaryDraft}
                  onChange={(e) => setSummaryDraft(e.target.value)}
                  rows={3}
                  className={`w-full rounded-xl p-3 text-xs focus:outline-none ${inputClass}`}
                />
              </div>
            )}
          </div>

          <div className={`rounded-2xl p-6 space-y-4 ${cardClass}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className={`text-sm uppercase tracking-wider ${headingClass}`}>
                Project & Experience Pointer Suggestions ({pointerEdits.length})
              </h3>
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => setPointerEdits(pointerEdits.map((e) => ({ ...e, status: "accepted" })))}
                  className="px-3 py-1.5 rounded-lg bg-emerald-500/15 text-emerald-500 text-xs font-bold border border-emerald-500/30"
                >
                  Accept All
                </button>
                <button
                  onClick={() => setPointerEdits(pointerEdits.map((e) => ({ ...e, status: "rejected" })))}
                  className="px-3 py-1.5 rounded-lg bg-rose-500/10 text-rose-400 text-xs font-bold border border-rose-500/20"
                >
                  Reject All
                </button>
              </div>
            </div>

            <div className="space-y-3.5">
              {pointerEdits.map((edit, idx) => {
                const accepted = edit.status === "accepted";
                return (
                  <div
                    key={edit.id}
                    className={`p-4 rounded-xl border space-y-2 transition ${
                      accepted ? "border-emerald-500/40 bg-emerald-500/5" : "border-slate-500/20 opacity-75"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded bg-blue-600 text-white">
                          {edit.section}: {edit.item_title}
                        </span>
                        <span
                          className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded border ${
                            edit.action === "add_pointer"
                              ? "bg-amber-500/15 text-amber-500 border-amber-500/30"
                              : "bg-sky-500/15 text-sky-400 border-sky-500/30"
                          }`}
                        >
                          {edit.action === "add_pointer" ? "New Project Pointer" : "Rewrite Bullet"}
                        </span>
                        {edit.keywords_added?.map((kw) => (
                          <span key={kw} className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-500">
                            +{kw}
                          </span>
                        ))}
                      </div>
                      <button
                        onClick={() => {
                          const copy = [...pointerEdits];
                          copy[idx] = { ...copy[idx], status: accepted ? "rejected" : "accepted" };
                          setPointerEdits(copy);
                        }}
                        className={`flex items-center space-x-1 px-3 py-1 rounded-lg text-xs font-bold ${
                          accepted ? "bg-emerald-600 text-white" : "bg-slate-600 text-white"
                        }`}
                      >
                        {accepted ? <CheckCircle2 className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
                        <span>{accepted ? "Accepted" : "Rejected"}</span>
                      </button>
                    </div>
                    <p className={`text-[11px] italic ${labelClass}`}>Why: {edit.reason}</p>
                    {edit.before && (
                      <div className="p-2 rounded-lg bg-rose-500/5 border border-rose-500/20 text-xs text-rose-400 line-through">
                        Before: {edit.before}
                      </div>
                    )}
                    <textarea
                      value={edit.suggested}
                      onChange={(e) => {
                        const copy = [...pointerEdits];
                        copy[idx] = { ...copy[idx], suggested: e.target.value };
                        setPointerEdits(copy);
                      }}
                      rows={2}
                      className={`w-full rounded-xl p-2.5 text-xs focus:outline-none ${inputClass}`}
                    />
                  </div>
                );
              })}
            </div>
          </div>

          {suggestionPlan.skills_suggestions && (
            <div className={`rounded-2xl p-5 space-y-3 ${cardClass}`}>
              <h4 className={`text-xs uppercase font-bold ${headingClass}`}>
                Skills Alignment — Check Tools You Actually Know
              </h4>
              <p className={`text-xs ${labelClass}`}>{suggestionPlan.skills_suggestions.reason}</p>
              {suggestionPlan.skills_suggestions.skills_to_add_if_known?.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {suggestionPlan.skills_suggestions.skills_to_add_if_known.map((sk) => {
                    const checked = checkedNewSkills.includes(sk);
                    return (
                      <button
                        key={sk}
                        onClick={() =>
                          setCheckedNewSkills(checked ? checkedNewSkills.filter((x) => x !== sk) : [...checkedNewSkills, sk])
                        }
                        className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold border transition ${
                          checked
                            ? "bg-emerald-500/20 border-emerald-500 text-emerald-500"
                            : isDark
                            ? "bg-[#090D16] border-slate-800 text-slate-300"
                            : "bg-slate-50 border-slate-300 text-slate-700"
                        }`}
                      >
                        {checked ? "☑" : "☐"} Add {sk}
                      </button>
                    );
                  })}
                </div>
              )}
              <label className="flex items-center space-x-2 text-xs cursor-pointer pt-1">
                <input type="checkbox" checked={applySkillsReorder} onChange={(e) => setApplySkillsReorder(e.target.checked)} />
                <span className={labelClass}>Prioritize JD-relevant skill categories first</span>
              </label>
            </div>
          )}

          <div className="flex items-center justify-between">
            <button onClick={() => setStudioStep(1)} className="px-4 py-2 rounded-xl border border-slate-500/30 text-xs font-bold">
              ← Back to Inputs
            </button>
            <button
              onClick={handleApplyEditsToBuilder}
              className="flex items-center space-x-2 px-6 py-3 rounded-xl bg-gradient-to-r from-[#1D4ED8] to-[#0F766E] text-white text-xs font-bold shadow-lg"
            >
              <span>Apply Accepted Edits & Build ATS Resume</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════
          STEP 3: STRUCTURED EDITOR + LIVE PREVIEW + PDF/DOCX EXPORT
      ════════════════════════════════════════════════════════ */}
      {studioStep === 3 && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          <div className={`xl:col-span-5 rounded-2xl p-5 space-y-4 max-h-[82vh] overflow-y-auto ${cardClass}`}>
            <div className="flex items-center justify-between border-b pb-3 border-slate-500/20">
              <div className="flex items-center space-x-2">
                <Edit3 className="w-4 h-4 text-blue-500" />
                <h3 className={`text-sm uppercase ${headingClass}`}>Structured Resume Editor</h3>
              </div>
              <button onClick={onSyncKit} className="text-xs font-bold text-blue-500 hover:underline">
                Send to Application Kit →
              </button>
            </div>

            <div className="space-y-2">
              <h4 className="text-xs font-bold uppercase text-blue-500">Contact Header</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                {[
                  { k: "full_name", p: "Full Name" },
                  { k: "headline", p: "Role Headline" },
                  { k: "email", p: "Email" },
                  { k: "phone", p: "Phone" },
                  { k: "location", p: "City, Country" },
                  { k: "linkedin", p: "LinkedIn URL" },
                  { k: "github", p: "GitHub URL" },
                  { k: "portfolio", p: "Portfolio URL" },
                ].map((f) => (
                  <input
                    key={f.k}
                    type="text"
                    value={(structuredResume.header as any)[f.k] || ""}
                    onChange={(e) =>
                      setStructuredResume({
                        ...structuredResume,
                        header: { ...structuredResume.header, [f.k]: e.target.value },
                      })
                    }
                    placeholder={f.p}
                    className={`rounded-lg px-2.5 py-1.5 text-xs focus:outline-none ${inputClass}`}
                  />
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <h4 className="text-xs font-bold uppercase text-blue-500">Professional Summary</h4>
              <textarea
                value={structuredResume.summary}
                onChange={(e) => setStructuredResume({ ...structuredResume, summary: e.target.value })}
                rows={3}
                className={`w-full rounded-lg p-2.5 text-xs focus:outline-none ${inputClass}`}
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold uppercase text-blue-500">Technical Skills</h4>
                <button
                  onClick={() =>
                    setStructuredResume({
                      ...structuredResume,
                      skills: [...structuredResume.skills, { category: "Category", items: "" }],
                    })
                  }
                  className="text-xs text-blue-500 font-bold flex items-center space-x-1"
                >
                  <Plus className="w-3 h-3" /> <span>Add</span>
                </button>
              </div>
              {structuredResume.skills.map((sk, i) => (
                <div key={i} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={sk.category}
                    onChange={(e) => {
                      const next = [...structuredResume.skills];
                      next[i] = { ...next[i], category: e.target.value };
                      setStructuredResume({ ...structuredResume, skills: next });
                    }}
                    className={`w-1/3 rounded-lg px-2 py-1 text-xs ${inputClass}`}
                  />
                  <input
                    type="text"
                    value={sk.items}
                    onChange={(e) => {
                      const next = [...structuredResume.skills];
                      next[i] = { ...next[i], items: e.target.value };
                      setStructuredResume({ ...structuredResume, skills: next });
                    }}
                    className={`flex-1 rounded-lg px-2 py-1 text-xs ${inputClass}`}
                  />
                  <button
                    onClick={() =>
                      setStructuredResume({
                        ...structuredResume,
                        skills: structuredResume.skills.filter((_, idx) => idx !== i),
                      })
                    }
                    className="text-rose-400 p-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>

            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold uppercase text-blue-500">Work Experience</h4>
                <button
                  onClick={() =>
                    setStructuredResume({
                      ...structuredResume,
                      experience: [...structuredResume.experience, { title: "Role", company: "Company", location: "", dates: "", bullets: [""] }],
                    })
                  }
                  className="text-xs text-blue-500 font-bold flex items-center space-x-1"
                >
                  <Plus className="w-3 h-3" /> <span>Add Role</span>
                </button>
              </div>
              {structuredResume.experience.map((exp, idx) => (
                <div key={idx} className="p-3 rounded-xl border border-slate-500/20 space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      value={exp.title}
                      onChange={(e) => {
                        const next = [...structuredResume.experience];
                        next[idx] = { ...next[idx], title: e.target.value };
                        setStructuredResume({ ...structuredResume, experience: next });
                      }}
                      placeholder="Role"
                      className={`rounded-lg px-2 py-1 text-xs ${inputClass}`}
                    />
                    <input
                      value={exp.company}
                      onChange={(e) => {
                        const next = [...structuredResume.experience];
                        next[idx] = { ...next[idx], company: e.target.value };
                        setStructuredResume({ ...structuredResume, experience: next });
                      }}
                      placeholder="Company"
                      className={`rounded-lg px-2 py-1 text-xs ${inputClass}`}
                    />
                  </div>
                  <input
                    value={exp.dates}
                    onChange={(e) => {
                      const next = [...structuredResume.experience];
                      next[idx] = { ...next[idx], dates: e.target.value };
                      setStructuredResume({ ...structuredResume, experience: next });
                    }}
                    placeholder="Dates"
                    className={`w-full rounded-lg px-2 py-1 text-xs ${inputClass}`}
                  />
                  {exp.bullets.map((b, bIdx) => (
                    <div key={bIdx} className="flex items-start gap-1.5">
                      <textarea
                        value={b}
                        rows={2}
                        onChange={(e) => {
                          const next = [...structuredResume.experience];
                          next[idx].bullets[bIdx] = e.target.value;
                          setStructuredResume({ ...structuredResume, experience: next });
                        }}
                        className={`flex-1 rounded-lg p-1.5 text-xs ${inputClass}`}
                      />
                      <button
                        onClick={() => {
                          const next = [...structuredResume.experience];
                          next[idx].bullets = next[idx].bullets.filter((_, bi) => bi !== bIdx);
                          setStructuredResume({ ...structuredResume, experience: next });
                        }}
                        className="text-rose-400 p-1"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                  <button
                    onClick={() => {
                      const next = [...structuredResume.experience];
                      next[idx].bullets.push("");
                      setStructuredResume({ ...structuredResume, experience: next });
                    }}
                    className="text-[11px] font-bold text-blue-500"
                  >
                    + Add Bullet
                  </button>
                </div>
              ))}
            </div>

            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold uppercase text-blue-500">Projects</h4>
                <button
                  onClick={() =>
                    setStructuredResume({
                      ...structuredResume,
                      projects: [...structuredResume.projects, { name: "New Project", tech_stack: "", link: "", dates: "", bullets: [""] }],
                    })
                  }
                  className="text-xs text-blue-500 font-bold flex items-center space-x-1"
                >
                  <Plus className="w-3 h-3" /> <span>Add Project</span>
                </button>
              </div>
              {structuredResume.projects.map((proj, idx) => (
                <div key={idx} className="p-3 rounded-xl border border-slate-500/20 space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      value={proj.name}
                      onChange={(e) => {
                        const next = [...structuredResume.projects];
                        next[idx] = { ...next[idx], name: e.target.value };
                        setStructuredResume({ ...structuredResume, projects: next });
                      }}
                      placeholder="Project Name"
                      className={`rounded-lg px-2 py-1 text-xs ${inputClass}`}
                    />
                    <input
                      value={proj.tech_stack}
                      onChange={(e) => {
                        const next = [...structuredResume.projects];
                        next[idx] = { ...next[idx], tech_stack: e.target.value };
                        setStructuredResume({ ...structuredResume, projects: next });
                      }}
                      placeholder="Tech Stack"
                      className={`rounded-lg px-2 py-1 text-xs ${inputClass}`}
                    />
                  </div>
                  {proj.bullets.map((b, bIdx) => (
                    <div key={bIdx} className="flex items-start gap-1.5">
                      <textarea
                        value={b}
                        rows={2}
                        onChange={(e) => {
                          const next = [...structuredResume.projects];
                          next[idx].bullets[bIdx] = e.target.value;
                          setStructuredResume({ ...structuredResume, projects: next });
                        }}
                        className={`flex-1 rounded-lg p-1.5 text-xs ${inputClass}`}
                      />
                      <button
                        onClick={() => {
                          const next = [...structuredResume.projects];
                          next[idx].bullets = next[idx].bullets.filter((_, bi) => bi !== bIdx);
                          setStructuredResume({ ...structuredResume, projects: next });
                        }}
                        className="text-rose-400 p-1"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                  <button
                    onClick={() => {
                      const next = [...structuredResume.projects];
                      next[idx].bullets.push("");
                      setStructuredResume({ ...structuredResume, projects: next });
                    }}
                    className="text-[11px] font-bold text-blue-500"
                  >
                    + Add Project Pointer
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Right 7 Cols: Export Bar + Self Audit + Live Paper */}
          <div className="xl:col-span-7 space-y-4">
            <div className={`rounded-2xl p-4 space-y-3 ${cardClass}`}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center space-x-2">
                  {[
                    { id: "modern", l: "Modern Slate" },
                    { id: "classic", l: "Classic ATS" },
                    { id: "compact", l: "Compact 1-Page" },
                  ].map((t) => (
                    <button
                      key={t.id}
                      onClick={() => setTemplate(t.id as any)}
                      className={`px-3 py-1 rounded-lg text-xs font-bold border ${
                        template === t.id ? "bg-[#1D4ED8] text-white border-blue-600" : isDark ? "border-slate-700 text-slate-400" : "border-slate-200 text-slate-600"
                      }`}
                    >
                      {t.l}
                    </button>
                  ))}
                  <label className="flex items-center space-x-1.5 text-xs ml-2 cursor-pointer">
                    <input type="checkbox" checked={compact1Page} onChange={(e) => setCompact1Page(e.target.checked)} />
                    <span className={labelClass}>Tight 1-Page Fit</span>
                  </label>
                </div>

                <div className="flex items-center space-x-2">
                  <button onClick={runSelfAudit} disabled={exporting !== null} className="px-3 py-2 rounded-xl border border-blue-500/40 text-blue-500 text-xs font-bold flex items-center space-x-1">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>{exporting === "audit" ? "Auditing..." : "Verify ATS"}</span>
                  </button>
                  <button onClick={() => handleDownload("docx")} disabled={exporting !== null} className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold flex items-center space-x-1.5">
                    <Download className="w-3.5 h-3.5" />
                    <span>Word (.docx)</span>
                  </button>
                  <button onClick={() => handleDownload("pdf")} disabled={exporting !== null} className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#1D4ED8] to-[#0F766E] text-white text-xs font-bold flex items-center space-x-1.5 shadow-md">
                    <Download className="w-3.5 h-3.5" />
                    <span>ATS PDF</span>
                  </button>
                </div>
              </div>

              {auditResult && (
                <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs flex flex-wrap items-center justify-between text-emerald-500 font-semibold">
                  <span>
                    Self-Audit Passed — PDF Score: {auditResult.pdf_audit.ats_score}/100 • {auditResult.pdf_audit.page_count} Page • {auditResult.pdf_audit.detected_columns} Col • 0 Tables • {auditResult.pdf_audit.hyperlinks_count} Links
                  </span>
                  <span className="font-mono text-[11px]">DOCX: {auditResult.docx_audit.ats_score}/100</span>
                </div>
              )}
            </div>

            <div className="bg-white text-slate-900 rounded-xl shadow-xl border border-slate-300 p-8 sm:p-10 font-sans space-y-4">
              <div className="text-center space-y-1 border-b pb-3 border-slate-200">
                <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                  {structuredResume.header.full_name || "CANDIDATE NAME"}
                </h1>
                {structuredResume.header.headline && (
                  <p className={`text-xs font-bold ${template === "modern" ? "text-[#0F766E]" : "text-blue-700"}`}>
                    {structuredResume.header.headline}
                  </p>
                )}
                <p className="text-[11px] text-slate-600">
                  {[
                    structuredResume.header.location,
                    structuredResume.header.phone,
                    structuredResume.header.email,
                    structuredResume.header.linkedin ? "LinkedIn" : "",
                    structuredResume.header.github ? "GitHub" : "",
                    structuredResume.header.portfolio ? "Portfolio" : "",
                  ]
                    .filter(Boolean)
                    .join("  |  ")}
                </p>
              </div>
              {structuredResume.summary && (
                <div className="space-y-1">
                  <h2 className="text-xs font-bold uppercase tracking-wider border-b border-slate-700 pb-0.5">Professional Summary</h2>
                  <p className="text-xs leading-relaxed text-slate-800">{structuredResume.summary}</p>
                </div>
              )}
              {structuredResume.skills.length > 0 && (
                <div className="space-y-1">
                  <h2 className="text-xs font-bold uppercase tracking-wider border-b border-slate-700 pb-0.5">Technical Skills</h2>
                  {structuredResume.skills.map((sk, idx) => (
                    <p key={idx} className="text-xs text-slate-800">
                      <strong>{sk.category}:</strong> {sk.items}
                    </p>
                  ))}
                </div>
              )}
              {structuredResume.experience.length > 0 && (
                <div className="space-y-2">
                  <h2 className="text-xs font-bold uppercase tracking-wider border-b border-slate-700 pb-0.5">Work Experience</h2>
                  {structuredResume.experience.map((exp, idx) => (
                    <div key={idx} className="space-y-0.5">
                      <div className="flex justify-between text-xs font-bold">
                        <span>
                          {exp.title} {exp.company ? `— ${exp.company}` : ""}
                        </span>
                        <span className="font-normal text-slate-600">{exp.dates}</span>
                      </div>
                      <ul className="list-disc pl-5 text-xs text-slate-800 space-y-0.5">
                        {exp.bullets.filter(Boolean).map((b, bi) => (
                          <li key={bi}>{b}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              )}
              {structuredResume.projects.length > 0 && (
                <div className="space-y-2">
                  <h2 className="text-xs font-bold uppercase tracking-wider border-b border-slate-700 pb-0.5">Projects</h2>
                  {structuredResume.projects.map((proj, idx) => (
                    <div key={idx} className="space-y-0.5">
                      <div className="text-xs font-bold">
                        {proj.name} {proj.tech_stack && <span className="font-normal text-slate-600">({proj.tech_stack})</span>}
                      </div>
                      <ul className="list-disc pl-5 text-xs text-slate-800 space-y-0.5">
                        {proj.bullets.filter(Boolean).map((b, bi) => (
                          <li key={bi}>{b}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              )}
              {structuredResume.education.length > 0 && (
                <div className="space-y-1">
                  <h2 className="text-xs font-bold uppercase tracking-wider border-b border-slate-700 pb-0.5">Education</h2>
                  {structuredResume.education.map((ed, idx) => (
                    <p key={idx} className="text-xs text-slate-800">
                      <strong>{ed.degree}</strong> — {ed.institution} {ed.year ? `(${ed.year})` : ""}
                    </p>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
