"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, X } from "lucide-react";
import HeaderNav, { WorkspaceTab } from "@/components/HeaderNav";
import JobSearchWorkspace from "@/components/JobSearchWorkspace";
import ResumeTailorStudio from "@/components/ResumeTailorStudio";
import ApplicationKitWorkspace from "@/components/ApplicationKitWorkspace";
import PipelineTracker from "@/components/PipelineTracker";
import SettingsModal from "@/components/SettingsModal";
import {
  API_BASE,
  DEFAULT_CANDIDATE_PROFILE,
  EMPTY_STRUCTURED_RESUME,
  HEALTH_URL,
  SAMPLE_RESUME,
} from "@/lib/api";
import {
  AppliedJob,
  CandidateProfile,
  JobPosting,
  StructuredResume,
  TailorSuggestionPlan,
} from "@/types/matchstack";

export default function MatchStackApp() {
  const [theme, setTheme] = useState<"dark" | "light">("light");
  const [activeTab, setActiveTab] = useState<WorkspaceTab>("jobs");
  const [backendStatus, setBackendStatus] = useState<"checking" | "online" | "offline">("checking");
  const [settingsOpen, setSettingsOpen] = useState(false);

  // Resume, Scorer & Tailor State
  const [resumeText, setResumeText] = useState<string>("");
  const [structuredResume, setStructuredResume] = useState<StructuredResume>(EMPTY_STRUCTURED_RESUME);
  const [parseDetails, setParseDetails] = useState<any>(null);
  const [atsReport, setAtsReport] = useState<any>(null);
  const [jdText, setJdText] = useState<string>("");
  const [targetRole, setTargetRole] = useState<string>("");
  const [targetCompany, setTargetCompany] = useState<string>("");
  const [targetUrl, setTargetUrl] = useState<string>("");
  const [suggestionPlan, setSuggestionPlan] = useState<TailorSuggestionPlan | null>(null);
  const [studioStep, setStudioStep] = useState<0 | 1 | 2 | 3>(1);

  // Tracker & Redirect Confirmation Toast
  const [candidateProfile, setCandidateProfile] = useState<CandidateProfile>(DEFAULT_CANDIDATE_PROFILE);
  const [appliedJobs, setAppliedJobs] = useState<AppliedJob[]>([]);
  const [applyToast, setApplyToast] = useState<AppliedJob | null>(null);

  const isDark = theme === "dark";

  const checkHealth = async () => {
    try {
      const r = await fetch(HEALTH_URL);
      if (r.ok) {
        setBackendStatus("online");
        return;
      }
    } catch {}
    setBackendStatus("offline");
  };

  useEffect(() => {
    checkHealth();
    const timer = setInterval(checkHealth, 4000);
    try {
      const savedJobs = localStorage.getItem("matchstack_applied_jobs");
      if (savedJobs) setAppliedJobs(JSON.parse(savedJobs));
      const savedResume = localStorage.getItem("matchstack_resume_text");
      if (savedResume) setResumeText(savedResume);
      const savedStruct = localStorage.getItem("matchstack_structured_resume");
      if (savedStruct) setStructuredResume(JSON.parse(savedStruct));
      const savedProf = localStorage.getItem("matchstack_candidate_profile");
      if (savedProf) setCandidateProfile(JSON.parse(savedProf));
    } catch {}
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    localStorage.setItem("matchstack_applied_jobs", JSON.stringify(appliedJobs));
  }, [appliedJobs]);

  useEffect(() => {
    if (resumeText.trim()) {
      localStorage.setItem("matchstack_resume_text", resumeText);
    } else {
      localStorage.removeItem("matchstack_resume_text");
    }
  }, [resumeText]);

  useEffect(() => {
    if (
      structuredResume.header.full_name ||
      structuredResume.experience.length > 0 ||
      structuredResume.projects.length > 0
    ) {
      localStorage.setItem("matchstack_structured_resume", JSON.stringify(structuredResume));
    } else {
      localStorage.removeItem("matchstack_structured_resume");
    }
  }, [structuredResume]);

  useEffect(() => {
    const hasProfileData = Object.values(candidateProfile).some((v) =>
      Array.isArray(v) ? v.length > 0 : Boolean(String(v || "").trim())
    );
    if (hasProfileData) {
      localStorage.setItem("matchstack_candidate_profile", JSON.stringify(candidateProfile));
    } else {
      localStorage.removeItem("matchstack_candidate_profile");
    }
  }, [candidateProfile]);

  const handleClearResumeAll = () => {
    setResumeText("");
    setStructuredResume(EMPTY_STRUCTURED_RESUME);
    setAtsReport(null);
    setParseDetails(null);
    setSuggestionPlan(null);
    localStorage.removeItem("matchstack_resume_text");
    localStorage.removeItem("matchstack_structured_resume");
  };

  const handleUploadResumeForSearch = async (file: File) => {
    const formData = new FormData();
    formData.append("file", file);
    const res = await fetch(`${API_BASE}/resume/upload-structured`, {
      method: "POST",
      body: formData,
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || "Upload failed");
    }
    const d = await res.json();
    const extracted = d.parse_details?.raw_text || "";
    setParseDetails(d.parse_details || null);
    setAtsReport(d.ats_report || null);
    setResumeText(extracted);
    if (d.structured_resume) setStructuredResume(d.structured_resume);
    return {
      resumeText: extracted,
      detectedSkills: d.ats_report?.detected_skills || {},
      name: d.structured_resume?.header?.full_name || "",
    };
  };

  const handleSaveResumeTextForSearch = async (txt: string) => {
    if (!txt.trim()) {
      handleClearResumeAll();
      return { resumeText: "", detectedSkills: {}, name: "" };
    }
    setResumeText(txt);
    let nextSkills: Record<string, string[]> = {};
    let nextName = "";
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
      const rep = await lintRes.json();
      setAtsReport(rep);
      nextSkills = rep.detected_skills || {};
    }
    if (structRes.ok) {
      const sd = await structRes.json();
      if (sd.structured_resume) {
        setStructuredResume(sd.structured_resume);
        nextName = sd.structured_resume.header?.full_name || "";
      }
    }
    return { resumeText: txt, detectedSkills: nextSkills, name: nextName };
  };

  const handleTailorFromJob = (job: JobPosting) => {
    setTargetRole(job.title);
    setTargetCompany(job.company_name);
    setTargetUrl(job.url || "");
    setJdText(`${job.title} at ${job.company_name}\nLocation: ${job.location}\n\n${job.description}`);
    if (!resumeText.trim()) setResumeText(SAMPLE_RESUME);
    setStudioStep(1);
    setActiveTab("tailor");
  };

  const handleOpenKitFromJob = (job: JobPosting) => {
    setTargetRole(job.title);
    setTargetCompany(job.company_name);
    setTargetUrl(job.url || "");
    setJdText(`${job.title} at ${job.company_name}\n\n${job.description}`);
    setActiveTab("kit");
  };

  const handleApplyAndTrack = (job: JobPosting) => {
    const openUrl =
      job.url && job.url !== "#"
        ? job.url
        : `https://www.google.com/search?q=${encodeURIComponent(`${job.company_name} ${job.title} careers apply`)}`;
    const entry: AppliedJob = {
      id: `job-${Date.now()}`,
      title: job.title,
      company_name: job.company_name,
      match_score: job.match_score || 80,
      url: openUrl,
      status: "Applied",
      date: new Date().toLocaleDateString(),
      experience: job.experience_level || "2-5 Yrs (Mid-Level)",
      notes: `Redirected to ${job.publisher || job.source}`,
    };
    setAppliedJobs((prev) => {
      const k = jobIdentityKey(job.title, job.company_name);
      const prevMatch = prev.find((j) => jobIdentityKey(j.title, j.company_name) === k);
      const nextEntry = prevMatch?.bookmarked ? { ...entry, bookmarked: true } : entry;
      return [nextEntry, ...prev.filter((j) => jobIdentityKey(j.title, j.company_name) !== k)];
    });
    setApplyToast(entry);
    window.open(openUrl, "_blank");
  };

  const jobIdentityKey = (title: string, company: string) =>
    `${(company || "").trim().toLowerCase()}::${(title || "").trim().toLowerCase()}`;

  const handleSaveJob = (job: JobPosting) => {
    const key = jobIdentityKey(job.title, job.company_name);
    setAppliedJobs((prev) => {
      const idx = prev.findIndex((j) => jobIdentityKey(j.title, j.company_name) === key);
      if (idx >= 0) {
        const existing = prev[idx];
        // Clicking Bookmark on an already Saved role removes it cleanly (toggle off)
        if (existing.status === "Saved") {
          return prev.filter((_, i) => i !== idx);
        }
        // If already Applied/Interview/etc., toggle bookmark flag without overwriting status
        const updated = [...prev];
        updated[idx] = { ...existing, bookmarked: !existing.bookmarked };
        return updated;
      }
      return [
        {
          id: `saved-${Date.now()}`,
          title: job.title,
          company_name: job.company_name,
          match_score: job.match_score || 80,
          url: job.url || "#",
          status: "Saved",
          bookmarked: true,
          date: new Date().toLocaleDateString(),
          experience: job.experience_level || "2-5 Yrs (Mid-Level)",
          notes: `Bookmarked from ${job.publisher}`,
        },
        ...prev,
      ];
    });
  };

  const savedKeys = new Set(
    appliedJobs
      .filter((j) => j.status === "Saved" || j.bookmarked)
      .map((j) => jobIdentityKey(j.title, j.company_name))
  );

  const appliedKeys = new Set(
    appliedJobs
      .filter((j) => j.status !== "Saved")
      .map((j) => jobIdentityKey(j.title, j.company_name))
  );

  const themeClass = isDark
    ? "bg-[#090D16] text-slate-100 selection:bg-blue-600 selection:text-white"
    : "bg-[#F6F8FC] text-[#0F172A] selection:bg-blue-600 selection:text-white";

  // Viewport-lock desktop height on Find Jobs so there is ZERO outer page scroll
  const isNoScrollTab = activeTab === "jobs";

  return (
    <div
      className={`font-sans transition-colors duration-200 ${
        isNoScrollTab ? "lg:h-screen lg:flex lg:flex-col lg:overflow-hidden min-h-screen" : "min-h-screen"
      } ${isDark ? "dark" : ""} ${themeClass}`}
    >
      <HeaderNav
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        isDark={isDark}
        toggleTheme={() => setTheme(isDark ? "light" : "dark")}
        backendStatus={backendStatus}
        hasResume={Boolean(resumeText.trim() || structuredResume.header.full_name)}
        appliedCount={appliedJobs.length}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      <main
        className={`max-w-[1720px] w-full mx-auto px-4 sm:px-6 xl:px-8 ${
          isNoScrollTab ? "flex-1 min-h-0 py-3.5 flex flex-col overflow-hidden" : "py-5"
        }`}
      >
        {activeTab === "jobs" && (
          <JobSearchWorkspace
            isDark={isDark}
            resumeText={resumeText}
            detectedSkills={atsReport?.detected_skills || {}}
            resumeName={structuredResume?.header?.full_name || ""}
            onUploadResume={handleUploadResumeForSearch}
            onSaveResumeText={handleSaveResumeTextForSearch}
            onClearResume={handleClearResumeAll}
            onLoadSampleResume={() => handleSaveResumeTextForSearch(SAMPLE_RESUME)}
            onTailorJob={handleTailorFromJob}
            onOpenKit={handleOpenKitFromJob}
            onApplyAndTrack={handleApplyAndTrack}
            onSaveJob={handleSaveJob}
            savedKeys={savedKeys}
            appliedKeys={appliedKeys}
          />
        )}

        {activeTab === "tailor" && (
          <ResumeTailorStudio
            isDark={isDark}
            resumeText={resumeText}
            setResumeText={setResumeText}
            structuredResume={structuredResume}
            setStructuredResume={setStructuredResume}
            jdText={jdText}
            setJdText={setJdText}
            targetRole={targetRole}
            setTargetRole={setTargetRole}
            targetCompany={targetCompany}
            setTargetCompany={setTargetCompany}
            atsReport={atsReport}
            setAtsReport={setAtsReport}
            parseDetails={parseDetails}
            setParseDetails={setParseDetails}
            suggestionPlan={suggestionPlan}
            setSuggestionPlan={setSuggestionPlan}
            studioStep={studioStep}
            setStudioStep={setStudioStep}
            onSyncKit={() => setActiveTab("kit")}
          />
        )}

        {activeTab === "kit" && (
          <ApplicationKitWorkspace
            isDark={isDark}
            profile={candidateProfile}
            resumeText={resumeText || SAMPLE_RESUME}
            jdText={jdText}
            targetRole={targetRole}
            setTargetRole={setTargetRole}
            targetCompany={targetCompany}
            setTargetCompany={setTargetCompany}
            jobUrl={targetUrl}
            setJobUrl={setTargetUrl}
            onLaunchAndTrack={() =>
              handleApplyAndTrack({
                id: `kit-${Date.now()}`,
                title: targetRole || "Software Engineer",
                company_name: targetCompany || "Target Company",
                location: candidateProfile.location,
                city: "",
                country: "India",
                remote: false,
                is_india: true,
                is_hybrid: false,
                workplace_mode: "Remote",
                workplace_type: "Remote",
                employment_type: "Full-time",
                experience_level: "2-5 Yrs (Mid-Level)",
                experience_category: "mid",
                experience_years: "2-5 yrs",
                posted_hours_ago: 1,
                posted_at_label: "Today",
                freshness_badge: "Past 24h",
                is_early_apply_window: true,
                url: targetUrl || "#",
                is_direct_ats: false,
                publisher: "Application Kit",
                source: "Application Kit",
                description: jdText,
                description_snippet: jdText.slice(0, 120),
                tags: [],
                match_score: 90,
                matched_skills: [],
                missing_skills: [],
              })
            }
          />
        )}

        {activeTab === "tracker" && (
          <PipelineTracker
            isDark={isDark}
            appliedJobs={appliedJobs}
            onAddManual={(j) =>
              setAppliedJobs((prev) => [
                { ...j, id: `manual-${Date.now()}`, date: new Date().toLocaleDateString() },
                ...prev,
              ])
            }
            onUpdateStatus={(id, st) =>
              setAppliedJobs((prev) => prev.map((x) => (x.id === id ? { ...x, status: st } : x)))
            }
            onDelete={(id) => setAppliedJobs((prev) => prev.filter((x) => x.id !== id))}
          />
        )}
      </main>

      {/* Non-blocking Portal Redirect & Tracking Confirmation Toast */}
      {applyToast && (
        <div
          className={`fixed bottom-5 right-5 z-50 max-w-sm rounded-2xl border p-4 shadow-2xl space-y-2.5 ${
            isDark ? "bg-[#111827] border-slate-700 text-slate-100" : "bg-white border-slate-200 text-slate-900"
          }`}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center space-x-2 text-emerald-500 font-bold text-xs">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>Redirected & Logged to Tracker</span>
            </div>
            <button onClick={() => setApplyToast(null)} className="text-slate-400 hover:text-slate-200">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <p className="text-xs leading-snug">
            Opened <strong>{applyToast.title}</strong> at <strong>{applyToast.company_name}</strong> ({applyToast.notes}).
          </p>
          <div className="flex items-center gap-2 text-[11px] font-bold">
            <button
              onClick={() => {
                setAppliedJobs((prev) =>
                  prev.map((j) => (j.id === applyToast.id ? { ...j, status: "Saved", bookmarked: true } : j))
                );
                setApplyToast(null);
              }}
              className="px-2.5 py-1 rounded-lg border border-slate-500/30 hover:bg-slate-500/10"
            >
              Change to &quot;Saved&quot; Instead
            </button>
            <button
              onClick={() => {
                setActiveTab("tracker");
                setApplyToast(null);
              }}
              className="px-2.5 py-1 rounded-lg bg-blue-600 text-white"
            >
              View Tracker →
            </button>
          </div>
        </div>
      )}

      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        isDark={isDark}
        profile={candidateProfile}
        setProfile={setCandidateProfile}
      />
    </div>
  );
}
