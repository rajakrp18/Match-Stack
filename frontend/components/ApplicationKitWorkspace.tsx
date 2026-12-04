"use client";

import React, { useState } from "react";
import {
  PenTool,
  Sparkles,
  Copy,
  Check,
  Download,
  Zap,
  Play,
  HelpCircle,
  Send,
  RefreshCw,
} from "lucide-react";
import { API_BASE } from "@/lib/api";
import { CandidateProfile } from "@/types/matchstack";

interface ApplicationKitWorkspaceProps {
  isDark: boolean;
  profile: CandidateProfile;
  resumeText: string;
  jdText: string;
  targetRole: string;
  setTargetRole: (v: string) => void;
  targetCompany: string;
  setTargetCompany: (v: string) => void;
  jobUrl: string;
  setJobUrl: (v: string) => void;
  onLaunchAndTrack: () => void;
}

export default function ApplicationKitWorkspace({
  isDark,
  profile,
  resumeText,
  jdText,
  targetRole,
  setTargetRole,
  targetCompany,
  setTargetCompany,
  jobUrl,
  setJobUrl,
  onLaunchAndTrack,
}: ApplicationKitWorkspaceProps) {
  const [tone, setTone] = useState<"technical" | "concise" | "startup">("technical");
  const [coverSubject, setCoverSubject] = useState("");
  const [coverBody, setCoverBody] = useState("");
  const [genLetter, setGenLetter] = useState(false);

  const [screenerType, setScreenerType] = useState<"why_company" | "technical_achievement" | "compensation_and_notice" | "custom">("why_company");
  const [customQ, setCustomQ] = useState("");
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [genAnswers, setGenAnswers] = useState(false);

  const [outreach, setOutreach] = useState<any>(null);
  const [genOutreach, setGenOutreach] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const cardClass = isDark
    ? "bg-[#111827] border border-slate-800 shadow-lg"
    : "bg-white border border-slate-200 shadow-[0_1px_3px_rgba(15,23,42,0.05)]";
  const inputClass = isDark
    ? "bg-[#090D16] border border-slate-800 text-slate-200 placeholder-slate-500 focus:border-blue-500"
    : "bg-slate-50 border border-slate-200 text-slate-900 placeholder-slate-400 focus:border-blue-600";
  const headingClass = isDark ? "text-white font-bold" : "text-slate-900 font-bold";
  const labelClass = isDark ? "text-slate-400" : "text-slate-600";

  const copyText = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  const handleGenerateLetter = async () => {
    setGenLetter(true);
    try {
      const res = await fetch(`${API_BASE}/cover-letter/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          candidate_name: profile.fullName || "Candidate",
          target_role: targetRole || profile.role || "Software Engineer",
          company_name: targetCompany || "Target Company",
          top_skills: profile.primarySkills?.length ? profile.primarySkills : ["Python", "TypeScript", "SQL"],
          jd_text: jdText,
          resume_text: resumeText,
          tone,
        }),
      });
      if (res.ok) {
        const d = await res.json();
        setCoverSubject(d.subject || "");
        setCoverBody(d.body || "");
      }
    } finally {
      setGenLetter(false);
    }
  };

  const handleGenerateAnswers = async () => {
    setGenAnswers(true);
    try {
      const res = await fetch(`${API_BASE}/auto-apply/answers`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          candidate_name: profile.fullName || "Candidate",
          target_role: targetRole || profile.role || "Software Engineer",
          company_name: targetCompany || "Target Company",
          top_skills: profile.primarySkills?.length ? profile.primarySkills : ["Python", "TypeScript", "SQL"],
          custom_question: customQ || undefined,
          jd_text: jdText,
          resume_text: resumeText,
        }),
      });
      if (res.ok) setAnswers(await res.json());
    } finally {
      setGenAnswers(false);
    }
  };

  const handleGenerateOutreach = async () => {
    setGenOutreach(true);
    try {
      const res = await fetch(`${API_BASE}/outreach/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          candidate_name: profile.fullName || "Candidate",
          target_role: targetRole || profile.role || "Software Engineer",
          company_name: targetCompany || "Target Company",
          top_skills: profile.primarySkills?.length ? profile.primarySkills : ["Python", "TypeScript", "SQL"],
        }),
      });
      if (res.ok) setOutreach(await res.json());
    } finally {
      setGenOutreach(false);
    }
  };

  const downloadCoverTxt = () => {
    const file = new Blob([coverBody], { type: "text/plain" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(file);
    a.download = `Cover_Letter_${(profile.fullName || "Candidate").replace(/\s+/g, "_")}_${(targetCompany || "Role").replace(/\s+/g, "_")}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const bookmarkletCode = `javascript:(function(){const d={"name":"${profile.fullName}","first_name":"${profile.fullName.split(" ")[0]}","last_name":"${profile.fullName.split(" ").slice(1).join(" ")}","email":"${profile.email}","phone":"${profile.phone}","linkedin":"${profile.linkedin}","github":"${profile.github}","website":"${profile.portfolio}","portfolio":"${profile.portfolio}"};for(const[k,v] of Object.entries(d)){document.querySelectorAll('input,textarea').forEach(el=>{const id=(el.id||'').toLowerCase();const n=(el.name||'').toLowerCase();const p=(el.placeholder||'').toLowerCase();if(id.includes(k)||n.includes(k)||p.includes(k)){el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));}});}alert('MatchStack: Autofilled candidate fields!');})();`;

  return (
    <div className="space-y-6">
      {/* Shared Target Job Context Bar */}
      <div className={`rounded-2xl p-5 flex flex-col lg:flex-row lg:items-end justify-between gap-4 ${cardClass}`}>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 flex-1">
          <div>
            <label className={`text-[11px] font-semibold block mb-1 ${labelClass}`}>Target Company</label>
            <input
              type="text"
              value={targetCompany}
              onChange={(e) => setTargetCompany(e.target.value)}
              placeholder="e.g. Cloudflare"
              className={`w-full rounded-xl px-3.5 py-2 text-xs focus:outline-none ${inputClass}`}
            />
          </div>
          <div>
            <label className={`text-[11px] font-semibold block mb-1 ${labelClass}`}>Role Title</label>
            <input
              type="text"
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              placeholder="e.g. Software Engineer"
              className={`w-full rounded-xl px-3.5 py-2 text-xs focus:outline-none ${inputClass}`}
            />
          </div>
          <div>
            <label className={`text-[11px] font-semibold block mb-1 ${labelClass}`}>Application Portal URL</label>
            <input
              type="text"
              value={jobUrl}
              onChange={(e) => setJobUrl(e.target.value)}
              placeholder="https://boards.greenhouse.io/..."
              className={`w-full rounded-xl px-3.5 py-2 text-xs focus:outline-none ${inputClass}`}
            />
          </div>
        </div>

        <button
          onClick={onLaunchAndTrack}
          className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-bold flex items-center space-x-2 shadow-md shrink-0"
        >
          <Play className="w-3.5 h-3.5 fill-white" />
          <span>Launch Portal & Log Application</span>
        </button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Left 5 Cols: Candidate Autofill Pack + Bookmarklet + Outreach */}
        <div className="xl:col-span-5 space-y-6">
          <div className={`rounded-2xl p-5 space-y-3 ${cardClass}`}>
            <div className="flex items-center justify-between">
              <span className={`text-xs font-bold uppercase tracking-wider flex items-center space-x-2 ${headingClass}`}>
                <Zap className="w-4 h-4 text-[#5B91A3]" />
                <span>1-Click Autofill Pack</span>
              </span>
              <button
                onClick={() => copyText(bookmarkletCode, "bm")}
                className="text-xs font-bold text-[#5B91A3] hover:underline"
              >
                {copiedKey === "bm" ? "Copied Bookmarklet!" : "Copy Autofill Bookmarklet JS"}
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              {[
                { label: "Full Name", val: profile.fullName, k: "name" },
                { label: "Email", val: profile.email, k: "email" },
                { label: "Phone", val: profile.phone, k: "phone" },
                { label: "Notice", val: profile.noticePeriod, k: "notice" },
                { label: "LinkedIn", val: profile.linkedin, k: "li" },
                { label: "GitHub", val: profile.github, k: "gh" },
              ].map((f) => (
                <button
                  key={f.k}
                  onClick={() => copyText(f.val, f.k)}
                  className={`p-2.5 rounded-xl border text-left flex items-center justify-between transition ${
                    copiedKey === f.k
                      ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-500"
                      : isDark
                      ? "bg-[#0F1724] border-[#2F4A63]/60 hover:border-[#5B91A3]"
                      : "bg-[#F8FBFA] border-[#CBDCD7] hover:border-[#2F4A63]"
                  }`}
                >
                  <div className="truncate pr-2">
                    <span className="text-[10px] uppercase font-bold opacity-60 block">{f.label}</span>
                    <span className="font-mono text-[11px] truncate block">{f.val}</span>
                  </div>
                  {copiedKey === f.k ? <Check className="w-3.5 h-3.5 shrink-0" /> : <Copy className="w-3.5 h-3.5 opacity-50 shrink-0" />}
                </button>
              ))}
            </div>
          </div>

          {/* Recruiter Direct Outreach */}
          <div className={`rounded-2xl p-5 space-y-3 ${cardClass}`}>
            <div className="flex items-center justify-between">
              <span className={`text-xs font-bold uppercase tracking-wider flex items-center space-x-2 ${headingClass}`}>
                <Send className="w-4 h-4 text-[#5B91A3]" />
                <span>Recruiter Pitch</span>
              </span>
              <button
                onClick={handleGenerateOutreach}
                disabled={genOutreach}
                className="px-3 py-1.5 rounded-lg bg-[#2F4A63] text-[#CFEAE0] text-xs font-bold flex items-center space-x-1"
              >
                <Sparkles className="w-3 h-3" />
                <span>{genOutreach ? "..." : "Generate Pitch"}</span>
              </button>
            </div>
            {outreach ? (
              <div className="space-y-2 text-xs">
                <div className={`p-3 rounded-xl border font-mono whitespace-pre-wrap ${inputClass}`}>
                  {outreach.linkedin_note}
                </div>
                <button
                  onClick={() => copyText(outreach.cold_email, "cold_email")}
                  className="text-xs font-bold text-[#5B91A3] hover:underline"
                >
                  {copiedKey === "cold_email" ? "Copied Cold Email!" : "Copy Full Cold Email Template"}
                </button>
              </div>
            ) : (
              <p className={`text-xs ${labelClass}`}>
                Click Generate Pitch to create a tailored LinkedIn connection note and cold email for {targetCompany || "your target company"}.
              </p>
            )}
          </div>

          {/* Screener Q&A Solver */}
          <div className={`rounded-2xl p-5 space-y-3 ${cardClass}`}>
            <div className="flex items-center justify-between">
              <span className={`text-xs font-bold uppercase tracking-wider flex items-center space-x-2 ${headingClass}`}>
                <HelpCircle className="w-4 h-4 text-[#5B91A3]" />
                <span>ATS Screener Q&A</span>
              </span>
              <button
                onClick={handleGenerateAnswers}
                disabled={genAnswers}
                className="px-3 py-1.5 rounded-lg bg-[#2F4A63] text-[#CFEAE0] text-xs font-bold flex items-center space-x-1"
              >
                {genAnswers ? <RefreshCw className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
                <span>{genAnswers ? "Generating..." : "Solve Questions"}</span>
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5 text-[11px]">
              {[
                { key: "why_company", l: "Why Us?" },
                { key: "technical_achievement", l: "Tech Challenge" },
                { key: "compensation_and_notice", l: "Notice" },
                { key: "custom", l: "Custom Q" },
              ].map((tab) => (
                <button
                  key={tab.key}
                  onClick={() => setScreenerType(tab.key as any)}
                  className={`px-2.5 py-1 rounded-lg font-semibold ${
                    screenerType === tab.key ? "bg-[#2F4A63] text-[#CFEAE0]" : `${labelClass} hover:bg-slate-500/10`
                  }`}
                >
                  {tab.l}
                </button>
              ))}
            </div>

            {screenerType === "custom" && (
              <input
                type="text"
                value={customQ}
                onChange={(e) => setCustomQ(e.target.value)}
                placeholder="Paste specific screener question..."
                className={`w-full rounded-xl px-3 py-2 text-xs ${inputClass}`}
              />
            )}

            <div className={`p-3 rounded-xl border text-xs font-mono whitespace-pre-wrap min-h-[100px] ${inputClass}`}>
              {(screenerType === "custom" ? answers.custom_answer : answers[screenerType]) ||
                "Click 'Solve Questions' to generate answers grounded in your active resume and target JD."}
            </div>
          </div>
        </div>

        {/* Right 7 Cols: AI Cover Letter Canvas */}
        <div className={`xl:col-span-7 rounded-2xl p-6 space-y-4 ${cardClass}`}>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-3 border-slate-500/20">
            <div>
              <h3 className={`text-sm uppercase tracking-wider flex items-center space-x-2 ${headingClass}`}>
                <PenTool className="w-4 h-4 text-[#5B91A3]" />
                <span>Tailored Cover Letter Maker</span>
              </h3>
              <p className={`text-xs ${labelClass}`}>
                {coverSubject || `Grounded in your resume & ${targetCompany || "target"} JD`}
              </p>
            </div>

            <div className="flex items-center space-x-2">
              {(["technical", "concise", "startup"] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setTone(t)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold capitalize border ${
                    tone === t ? "bg-[#2F4A63] text-[#CFEAE0] border-[#5B91A3]" : "border-slate-500/30 text-slate-400"
                  }`}
                >
                  {t}
                </button>
              ))}
              <button
                onClick={handleGenerateLetter}
                disabled={genLetter}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#2F4A63] to-[#5B91A3] text-white text-xs font-bold flex items-center space-x-1.5"
              >
                {genLetter ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                <span>{genLetter ? "Writing..." : "Compose Letter"}</span>
              </button>
            </div>
          </div>

          <textarea
            value={coverBody}
            onChange={(e) => setCoverBody(e.target.value)}
            rows={18}
            placeholder="Click 'Compose Letter' to draft a concise, zero-fluff engineering cover letter using your tailored resume and JD..."
            className={`w-full rounded-xl p-4 text-xs font-mono leading-relaxed focus:outline-none ${inputClass}`}
          />

          <div className="flex items-center justify-end space-x-2">
            <button
              onClick={() => copyText(coverBody, "cover")}
              disabled={!coverBody}
              className="px-4 py-2 rounded-xl border border-[#5B91A3]/40 text-[#5B91A3] text-xs font-bold flex items-center space-x-1.5 disabled:opacity-40"
            >
              {copiedKey === "cover" ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedKey === "cover" ? "Copied!" : "Copy Text"}</span>
            </button>
            <button
              onClick={downloadCoverTxt}
              disabled={!coverBody}
              className="px-4 py-2 rounded-xl bg-[#2F4A63] text-[#CFEAE0] text-xs font-bold flex items-center space-x-1.5 disabled:opacity-40"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export .txt</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
