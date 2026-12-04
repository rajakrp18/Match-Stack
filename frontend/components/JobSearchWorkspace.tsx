"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Search,
  MapPin,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
  X,
  Bookmark,
  ExternalLink,
  Sparkles,
  Zap,
  Clock,
  Briefcase,
  Check,
  RefreshCw,
  ThumbsDown,
  AlertCircle,
  DollarSign,
  Globe,
  Compass,
  Upload,
  FileText,
  Trash2,
} from "lucide-react";
import { API_BASE, LOCATION_SUGGESTIONS } from "@/lib/api";
import { JobPosting, SearchFacets } from "@/types/matchstack";

interface JobSearchWorkspaceProps {
  isDark: boolean;
  resumeText: string;
  detectedSkills: Record<string, string[]>;
  resumeName?: string;
  onUploadResume: (file: File) => Promise<{ resumeText: string; detectedSkills: Record<string, string[]>; name: string }>;
  onSaveResumeText: (text: string) => Promise<{ resumeText: string; detectedSkills: Record<string, string[]>; name: string }>;
  onClearResume: () => void;
  onLoadSampleResume: () => Promise<{ resumeText: string; detectedSkills: Record<string, string[]>; name: string }>;
  onTailorJob: (job: JobPosting) => void;
  onOpenKit: (job: JobPosting) => void;
  onApplyAndTrack: (job: JobPosting) => void;
  onSaveJob: (job: JobPosting) => void;
  savedKeys: Set<string>;
  appliedKeys: Set<string>;
}

const SALARY_OPTIONS = [
  { id: "any", label: "Any Salary", hasSalary: false, minUsd: 0 },
  { id: "disclosed", label: "Disclosed Salary Only", hasSalary: true, minUsd: 0 },
  { id: "8lpa", label: "Min ₹8+ LPA (~$9.5k+ / yr)", hasSalary: true, minUsd: 9500 },
  { id: "15lpa", label: "Min ₹15+ LPA (~$18k+ / yr)", hasSalary: true, minUsd: 18000 },
  { id: "25lpa", label: "Min ₹25+ LPA (~$30k+ / yr)", hasSalary: true, minUsd: 30000 },
  { id: "50k_usd", label: "Min $50k+ / yr (~₹42+ LPA)", hasSalary: true, minUsd: 50000 },
  { id: "80k_usd", label: "Min $80k+ / yr (~₹67+ LPA)", hasSalary: true, minUsd: 80000 },
  { id: "120k_usd", label: "Min $120k+ / yr (~₹1.0+ Cr)", hasSalary: true, minUsd: 120000 },
];

export default function JobSearchWorkspace({
  isDark,
  resumeText,
  detectedSkills,
  resumeName,
  onUploadResume,
  onSaveResumeText,
  onClearResume,
  onLoadSampleResume,
  onTailorJob,
  onOpenKit,
  onApplyAndTrack,
  onSaveJob,
  savedKeys,
  appliedKeys,
}: JobSearchWorkspaceProps) {
  // Primary search inputs — starts WITHOUT auto-running any search
  const [hasSearched, setHasSearched] = useState(false);
  const [query, setQuery] = useState("");
  const [locationInput, setLocationInput] = useState("India");
  const [country, setCountry] = useState("in");
  const [showLocDropdown, setShowLocDropdown] = useState(false);
  const [locSuggestions, setLocSuggestions] = useState(LOCATION_SUGGESTIONS);
  const [locLoading, setLocLoading] = useState(false);

  // Dynamic facets & multi-select filters
  const [datePosted, setDatePosted] = useState("week");
  const [customDateFrom, setCustomDateFrom] = useState("");
  const [selectedWorkplace, setSelectedWorkplace] = useState<string[]>([]);
  const [selectedExperience, setSelectedExperience] = useState<string[]>([]);
  const [selectedExpPresets, setSelectedExpPresets] = useState<string[]>([]);
  const [minExpYears, setMinExpYears] = useState<string>("");
  const [maxExpYears, setMaxExpYears] = useState<string>("");
  const [selectedEmployment, setSelectedEmployment] = useState<string[]>([]);
  const [selectedCompanies, setSelectedCompanies] = useState<string[]>([]);
  const [selectedSkills, setSelectedSkills] = useState<string[]>([]);
  const [salaryTier, setSalaryTier] = useState<string>("any");
  const [directAtsOnly, setDirectAtsOnly] = useState(false);
  const [includeDeepWeb, setIncludeDeepWeb] = useState(false);
  const [sortBy, setSortBy] = useState<"relevance" | "date" | "salary">("relevance");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(12);

  // Popover & Drawer
  const [openPopover, setOpenPopover] = useState<string | null>(null);
  const [showAllFilters, setShowAllFilters] = useState(false);
  const [showResumeModal, setShowResumeModal] = useState(false);
  const [useResumeBoost, setUseResumeBoost] = useState(true);
  const [resumeDraft, setResumeDraft] = useState("");
  const [resumeBusy, setResumeBusy] = useState(false);
  const [resumeErr, setResumeErr] = useState<string | null>(null);
  const [companySearch, setCompanySearch] = useState("");
  const [hiddenIds, setHiddenIds] = useState<string[]>([]);
  const hiddenIdsRef = useRef<string[]>([]);
  const [lastHidden, setLastHidden] = useState<{ job: JobPosting; id: string; sig: string } | null>(null);

  // Results state
  const [loading, setLoading] = useState(false);
  const [jobs, setJobs] = useState<JobPosting[]>([]);
  const [selectedJob, setSelectedJob] = useState<JobPosting | null>(null);
  const [facets, setFacets] = useState<SearchFacets | null>(null);
  const [totalPool, setTotalPool] = useState(0);
  const [filteredCount, setFilteredCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [providersUsed, setProvidersUsed] = useState<string[]>([]);
  const [isCached, setIsCached] = useState(false);

  const filterBarRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      const storedHidden = localStorage.getItem("matchstack_hidden_jobs");
      if (storedHidden) {
        const parsed = JSON.parse(storedHidden);
        if (Array.isArray(parsed)) {
          setHiddenIds(parsed);
          hiddenIdsRef.current = parsed;
        }
      }
    } catch {}
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (filterBarRef.current && !filterBarRef.current.contains(e.target as Node)) {
        setOpenPopover(null);
        setShowLocDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Debounced Dynamic Global City Autocomplete (Backend Open-Meteo + direct browser fallback)
  useEffect(() => {
    if (!showLocDropdown) return;
    const qTrim = locationInput.trim();
    if (qTrim.length < 2) {
      setLocSuggestions(LOCATION_SUGGESTIONS);
      setLocLoading(false);
      return;
    }

    const qLow = qTrim.toLowerCase();
    const localMatches = LOCATION_SUGGESTIONS.filter(
      (s) => s.label.toLowerCase().includes(qLow) || s.sub.toLowerCase().includes(qLow)
    );
    setLocSuggestions(localMatches);
    setLocLoading(true);

    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        let fetched: Array<{ label: string; country: string; sub: string }> = [];
        try {
          const res = await fetch(`${API_BASE}/locations/suggest?q=${encodeURIComponent(qTrim)}`);
          if (res.ok) {
            const d = await res.json();
            if (Array.isArray(d.suggestions) && d.suggestions.length > 0) {
              fetched = d.suggestions;
            }
          }
        } catch {}

        // Direct Open-Meteo Geocoding fallback if backend route returned empty or unreachable
        if (fetched.length === 0) {
          try {
            const om = await fetch(
              `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(qTrim)}&count=7&language=en&format=json`
            );
            if (om.ok) {
              const omData = await om.json();
              fetched = (omData.results || []).map((item: any) => {
                const parts = [
                  item.name || "",
                  item.admin1 && item.admin1 !== item.name ? item.admin1 : "",
                  item.country || "",
                ].filter(Boolean);
                let cc = (item.country_code || "in").toLowerCase();
                if (cc === "gb") cc = "uk";
                return {
                  label: parts.join(", "),
                  country: cc,
                  sub: cc === "in" ? "India" : item.country || "Global",
                };
              });
            }
          } catch {}
        }

        if (!cancelled) {
          const combined = [...localMatches];
          fetched.forEach((f) => {
            if (f.label && !combined.some((x) => x.label.toLowerCase() === f.label.toLowerCase())) {
              combined.push(f);
            }
          });
          setLocSuggestions(combined.slice(0, 8));
        }
      } finally {
        if (!cancelled) setLocLoading(false);
      }
    }, 220);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [locationInput, showLocDropdown]);

  const flatResumeSkills = Object.values(detectedSkills || {})
    .flat()
    .filter((v, idx, arr) => v && arr.indexOf(v) === idx);

  const jobSig = (j: { title?: string; company_name?: string }) =>
    `${(j.company_name || "").trim().toLowerCase()}::${(j.title || "").trim().toLowerCase()}`;

  const EXP_PRESETS: Array<{ id: string; label: string; min: number; max?: number }> = [
    { id: "0_1", label: "0–1 Yr", min: 0, max: 1 },
    { id: "1_2", label: "1–2 Yrs", min: 1, max: 2 },
    { id: "2_4", label: "2–4 Yrs", min: 2, max: 4 },
    { id: "3_5", label: "3–5 Yrs", min: 3, max: 5 },
    { id: "5_plus", label: "5+ Yrs", min: 5 },
  ];

  const toggleExpPreset = (presetId: string) => {
    const next = selectedExpPresets.includes(presetId)
      ? selectedExpPresets.filter((x) => x !== presetId)
      : [...selectedExpPresets, presetId];
    setSelectedExpPresets(next);
    if (next.length === 0) {
      setMinExpYears("");
      setMaxExpYears("");
      setPage(1);
      if (hasSearched) executeSearch({ minExpYears: "", maxExpYears: "", page: 1 });
      return;
    }
    const chosen = EXP_PRESETS.filter((p) => next.includes(p.id));
    const minVal = Math.min(...chosen.map((p) => p.min));
    const hasOpenMax = chosen.some((p) => p.max === undefined);
    const maxVal = hasOpenMax ? "" : String(Math.max(...chosen.map((p) => p.max ?? 0)));
    setMinExpYears(String(minVal));
    setMaxExpYears(maxVal);
    setPage(1);
    if (hasSearched) executeSearch({ minExpYears: String(minVal), maxExpYears: maxVal, page: 1 });
  };

  const executeSearch = async (overrides: Record<string, any> = {}) => {
    const isSilent = Boolean(overrides.silent);
    setHasSearched(true);
    if (!isSilent) setLoading(true);
    const activeSalId = overrides.salaryTier ?? salaryTier;
    const salSpec = SALARY_OPTIONS.find((s) => s.id === activeSalId) || SALARY_OPTIONS[0];
    const activeResumeText = overrides.resumeText ?? resumeText;
    const activeDetectedSkills = overrides.detectedSkills ?? detectedSkills;
    const activeBoost = overrides.useResumeBoost ?? useResumeBoost;
    const activeHidden: string[] = overrides.hiddenIds ?? hiddenIdsRef.current;
    const effectiveQuery =
      (overrides.query ?? query).trim() || (activeResumeText.trim() && activeBoost ? "" : "software developer");

    const payload = {
      query: effectiveQuery,
      location: overrides.location ?? locationInput,
      country: overrides.country ?? country,
      date_posted: overrides.datePosted ?? datePosted,
      custom_date_from: (overrides.customDateFrom ?? customDateFrom) || undefined,
      workplace_types: overrides.workplace_types ?? selectedWorkplace,
      experience_levels: overrides.experience_levels ?? selectedExperience,
      min_exp_years:
        (overrides.minExpYears ?? minExpYears) !== "" ? Number(overrides.minExpYears ?? minExpYears) : undefined,
      max_exp_years:
        (overrides.maxExpYears ?? maxExpYears) !== "" ? Number(overrides.maxExpYears ?? maxExpYears) : undefined,
      employment_types: overrides.employment_types ?? selectedEmployment,
      companies: overrides.companies ?? selectedCompanies,
      skills: overrides.skills ?? selectedSkills,
      min_salary: salSpec.minUsd > 0 ? salSpec.minUsd : undefined,
      has_salary_only: salSpec.hasSalary,
      direct_ats_only: overrides.directAtsOnly ?? directAtsOnly,
      include_deep_web: overrides.includeDeepWeb ?? includeDeepWeb,
      hidden_ids: activeHidden,
      sort_by: overrides.sortBy ?? sortBy,
      page: overrides.page ?? page,
      page_size: overrides.pageSize ?? pageSize,
      force_refresh: overrides.forceRefresh ?? false,
      resume_text: activeResumeText,
      detected_skills: activeDetectedSkills,
      use_resume_boost: activeBoost,
    };

    try {
      const res = await fetch(`${API_BASE}/jobs/search`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const d = await res.json();
        const latestHidden = new Set(hiddenIdsRef.current.map((h) => h.toLowerCase()));
        const cleanJobs = (d.jobs || []).filter(
          (j: JobPosting) => !latestHidden.has(j.id.toLowerCase()) && !latestHidden.has(`sig::${jobSig(j)}`)
        );
        setJobs(cleanJobs);
        setFacets(d.facets || null);
        setTotalPool(d.total_pool || 0);
        setFilteredCount(typeof d.filtered_count === "number" ? d.filtered_count : cleanJobs.length);
        setTotalPages(d.total_pages || 1);
        setProvidersUsed(d.providers_used || []);
        setIsCached(Boolean(d.cached));
        if (cleanJobs.length > 0) {
          setSelectedJob((prev) => {
            if (prev && cleanJobs.some((x: JobPosting) => x.id === prev.id)) {
              return cleanJobs.find((x: JobPosting) => x.id === prev.id);
            }
            return cleanJobs[0];
          });
        } else {
          setSelectedJob(null);
        }
      }
    } catch {
    } finally {
      if (!isSilent) setLoading(false);
    }
  };

  // Only auto-requery if user has already started a search! Before first search, allow configuring filters freely.
  const toggleMulti = (
    current: string[],
    setter: (val: string[]) => void,
    item: string,
    fieldKey: string
  ) => {
    const next = current.includes(item) ? current.filter((x) => x !== item) : [...current, item];
    setter(next);
    setPage(1);
    if (hasSearched) {
      executeSearch({ [fieldKey]: next, page: 1 });
    }
  };

  const handleSelectLocation = (locLabel: string, inferredCountry?: string) => {
    setLocationInput(locLabel);
    setShowLocDropdown(false);
    const low = locLabel.toLowerCase();
    const c =
      inferredCountry ||
      (low.includes("usa") || low.includes("united states")
        ? "us"
        : low.includes("uk") || low.includes("united kingdom")
        ? "uk"
        : low.includes("germany") || low.includes("berlin")
        ? "de"
        : low.includes("canada") || low.includes("toronto")
        ? "ca"
        : low.includes("remote")
        ? "all"
        : "in");
    setCountry(c);
    setPage(1);
    if (hasSearched) {
      executeSearch({ location: locLabel, country: c, page: 1 });
    }
  };

  const handleHideJob = (job: JobPosting, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const sig = `sig::${jobSig(job)}`;
    const next = Array.from(new Set([...hiddenIdsRef.current, job.id, sig]));
    hiddenIdsRef.current = next;
    setHiddenIds(next);
    localStorage.setItem("matchstack_hidden_jobs", JSON.stringify(next));
    setLastHidden({ job, id: job.id, sig });

    // Instant optimistic removal from visible list + advance selection cleanly
    setJobs((prevJobs) => {
      const idx = prevJobs.findIndex((j) => j.id === job.id || jobSig(j) === jobSig(job));
      const remaining = prevJobs.filter((j) => j.id !== job.id && jobSig(j) !== jobSig(job));
      setSelectedJob((prevSel) => {
        if (!prevSel || (prevSel.id !== job.id && jobSig(prevSel) !== jobSig(job))) return prevSel;
        return remaining[Math.min(Math.max(0, idx), remaining.length - 1)] || null;
      });
      return remaining;
    });
    setFilteredCount((c) => Math.max(0, c - 1));

    // Refill cleanly in background if more results exist on later pages
    if (hasSearched && totalPages > 1) {
      executeSearch({ hiddenIds: next, silent: true });
    }
  };

  const handleUndoHide = () => {
    if (!lastHidden) return;
    const removeSet = new Set([lastHidden.id, lastHidden.sig]);
    const next = hiddenIdsRef.current.filter((h) => !removeSet.has(h));
    hiddenIdsRef.current = next;
    setHiddenIds(next);
    localStorage.setItem("matchstack_hidden_jobs", JSON.stringify(next));
    const restored = lastHidden.job;
    setLastHidden(null);
    setJobs((prev) => [restored, ...prev.filter((j) => j.id !== restored.id)]);
    setFilteredCount((c) => c + 1);
    setSelectedJob(restored);
  };

  const handleResetHidden = () => {
    hiddenIdsRef.current = [];
    setHiddenIds([]);
    setLastHidden(null);
    localStorage.removeItem("matchstack_hidden_jobs");
    if (hasSearched) executeSearch({ hiddenIds: [], page: 1 });
  };

  const handleClearAllFilters = () => {
    setDatePosted("week");
    setCustomDateFrom("");
    setSelectedWorkplace([]);
    setSelectedExperience([]);
    setSelectedExpPresets([]);
    setMinExpYears("");
    setMaxExpYears("");
    setSelectedEmployment([]);
    setSelectedCompanies([]);
    setSelectedSkills([]);
    setSalaryTier("any");
    setDirectAtsOnly(false);
    setPage(1);
    if (hasSearched) {
      executeSearch({
        datePosted: "week",
        customDateFrom: "",
        workplace_types: [],
        experience_levels: [],
        minExpYears: "",
        maxExpYears: "",
        employment_types: [],
        companies: [],
        skills: [],
        salaryTier: "any",
        directAtsOnly: false,
        page: 1,
      });
    }
  };

  const activeFilterCount =
    selectedWorkplace.length +
    selectedExperience.length +
    (minExpYears !== "" || maxExpYears !== "" ? 1 : 0) +
    selectedEmployment.length +
    selectedCompanies.length +
    selectedSkills.length +
    (salaryTier !== "any" ? 1 : 0) +
    (directAtsOnly ? 1 : 0) +
    (datePosted !== "week" ? 1 : 0);

  const cardClass = isDark
    ? "bg-[#111827] border border-slate-800 shadow-lg"
    : "bg-white border border-slate-200 shadow-[0_1px_3px_rgba(15,23,42,0.05)]";
  const inputClass = isDark
    ? "bg-[#090D16] border border-slate-800 text-slate-200 placeholder-slate-500 focus:border-blue-500"
    : "bg-slate-50 border border-slate-200 text-slate-900 placeholder-slate-400 focus:border-blue-600";
  const headingClass = isDark ? "text-white font-bold" : "text-slate-900 font-bold";
  const labelClass = isDark ? "text-slate-400" : "text-slate-600";

  const pillBtn = (active: boolean) =>
    `flex items-center space-x-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition whitespace-nowrap ${
      active
        ? "bg-[#1D4ED8] text-white border-blue-600 shadow-sm"
        : isDark
        ? "bg-[#0B1120] border-slate-800 text-slate-300 hover:border-blue-500"
        : "bg-white border-slate-200 text-slate-700 hover:border-blue-500"
    }`;

  const popoverBg = isDark
    ? "bg-[#111827] border-slate-700 text-slate-100 shadow-2xl"
    : "bg-white border-slate-200 text-slate-900 shadow-2xl";

  const selectedSalaryLabel = SALARY_OPTIONS.find((s) => s.id === salaryTier)?.label || "Pay";

  return (
    <div className="flex flex-col h-full gap-3 overflow-hidden">
      {/* ═══════════════════════════════════════════════════════
          UNIFIED DUAL SEARCH BAR + DYNAMIC FACETS (NO PAGE SCROLL)
      ════════════════════════════════════════════════════════ */}
      <div className={`rounded-2xl p-3.5 sm:p-4 space-y-2.5 shrink-0 ${cardClass}`} ref={filterBarRef}>
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-2">
          <div
            className={`flex-1 flex flex-col sm:flex-row items-stretch sm:items-center rounded-xl border p-0.5 ${
              isDark ? "bg-[#090D16] border-slate-800" : "bg-slate-50 border-slate-200"
            }`}
          >
            {/* Keywords */}
            <div className="relative flex-1 flex items-center">
              <Search className={`w-4 h-4 absolute left-3 ${labelClass}`} />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    setPage(1);
                    executeSearch({ page: 1 });
                  }
                }}
                placeholder="Role, skills, or company (e.g. Software Developer, Python, Next.js)..."
                className="w-full bg-transparent pl-9 pr-8 py-2 text-xs focus:outline-none"
              />
              {query && (
                <button onClick={() => setQuery("")} className="absolute right-2.5 text-slate-400 hover:text-slate-200">
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className={`hidden sm:block w-px h-6 mx-1 ${isDark ? "bg-slate-800" : "bg-slate-200"}`} />

            {/* Live Global City / Location Autocomplete */}
            <div className="relative sm:w-80 flex items-center">
              <MapPin className="w-4 h-4 absolute left-3 text-blue-500" />
              <input
                type="text"
                value={locationInput}
                onFocus={() => setShowLocDropdown(true)}
                onChange={(e) => {
                  setLocationInput(e.target.value);
                  setShowLocDropdown(true);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    setShowLocDropdown(false);
                    setPage(1);
                    executeSearch({ page: 1 });
                  }
                }}
                placeholder="Type any city (e.g. Bengaluru, London, San Francisco, Remote)..."
                className="w-full bg-transparent pl-9 pr-8 py-2 text-xs focus:outline-none"
              />
              {locationInput && (
                <button
                  onClick={() => {
                    setLocationInput("");
                    setCountry("all");
                    setLocSuggestions(LOCATION_SUGGESTIONS);
                    setShowLocDropdown(true);
                  }}
                  className="absolute right-2.5 text-slate-400 hover:text-slate-200"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}

              {showLocDropdown && (
                <div className={`absolute left-0 top-10 w-full z-50 rounded-xl border p-2 space-y-1 max-h-72 overflow-y-auto ${popoverBg}`}>
                  <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-blue-500 flex items-center justify-between">
                    <span>Global & Indian Cities</span>
                    {locLoading && <RefreshCw className="w-3 h-3 animate-spin" />}
                  </div>
                  {locSuggestions.map((loc) => (
                    <button
                      key={loc.label}
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        handleSelectLocation(loc.label, loc.country);
                      }}
                      className={`w-full text-left px-2.5 py-2 rounded-lg text-xs flex items-center justify-between transition ${
                        isDark ? "hover:bg-slate-800" : "hover:bg-slate-100"
                      }`}
                    >
                      <span className="flex items-center space-x-2">
                        <MapPin className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                        <span className="font-medium">{loc.label}</span>
                      </span>
                      <span className={`text-[10px] ${labelClass}`}>{loc.sub}</span>
                    </button>
                  ))}
                  {locationInput.trim() && (
                    <button
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        handleSelectLocation(locationInput.trim());
                      }}
                      className="w-full text-left px-2.5 py-2 rounded-lg text-xs font-bold text-blue-500 hover:bg-blue-500/10"
                    >
                      Use custom location &quot;{locationInput.trim()}&quot;
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center space-x-2 shrink-0">
            <button
              onClick={() => {
                setShowLocDropdown(false);
                setPage(1);
                executeSearch({ page: 1 });
              }}
              disabled={loading}
              className="flex items-center justify-center space-x-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#1D4ED8] to-[#0F766E] hover:from-[#1E40AF] hover:to-[#0D9488] text-white text-xs font-bold shadow-md transition disabled:opacity-50"
            >
              {loading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
              <span>Find Jobs</span>
            </button>

            <button
              onClick={() => {
                setResumeDraft(resumeText);
                setResumeErr(null);
                setShowResumeModal(true);
              }}
              className={`px-3 py-2.5 rounded-xl border text-xs font-semibold transition flex items-center space-x-1.5 ${
                resumeText.trim()
                  ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/35 hover:bg-emerald-500/20"
                  : isDark
                  ? "bg-[#090D16] border-slate-800 text-blue-400 hover:border-blue-500"
                  : "bg-blue-50/70 border-blue-200 text-blue-700 hover:bg-blue-50"
              }`}
              title="Add or manage resume to boost job search & match scores"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>
                {resumeText.trim()
                  ? `Resume Boost${flatResumeSkills.length ? ` (${flatResumeSkills.length})` : ""}`
                  : "+ Add Resume"}
              </span>
            </button>

            <button
              onClick={() => {
                const next = !includeDeepWeb;
                setIncludeDeepWeb(next);
                setPage(1);
                if (hasSearched) executeSearch({ includeDeepWeb: next, page: 1 });
              }}
              className={`px-3 py-2.5 rounded-xl border text-xs font-semibold transition flex items-center space-x-1.5 ${
                includeDeepWeb
                  ? "bg-amber-500/15 text-amber-500 border-amber-500/40"
                  : isDark
                  ? "bg-[#090D16] border-slate-800 text-slate-300 hover:border-blue-500"
                  : "bg-white border-slate-200 text-slate-700"
              }`}
              title="Enable SearchApi Google Jobs boost"
            >
              <Globe className="w-3.5 h-3.5" />
              <span className="hidden xl:inline">Deep Search</span>
            </button>

            {hasSearched && (
              <button
                onClick={() => executeSearch({ forceRefresh: true, page: 1 })}
                disabled={loading}
                className={`p-2.5 rounded-xl border text-xs font-semibold transition ${
                  isDark
                    ? "bg-[#090D16] border-slate-800 text-slate-300 hover:text-white"
                    : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                }`}
                title="Force Fresh Live Fetch (Bypass Cache)"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
              </button>
            )}
          </div>
        </div>

        {/* Dynamic Filter Pills Row */}
        <div className="flex flex-wrap items-center gap-1.5 relative">
          {/* Date Posted */}
          <div className="relative">
            <button
              onClick={() => setOpenPopover(openPopover === "date" ? null : "date")}
              className={pillBtn(datePosted !== "all")}
            >
              <span>
                Date:{" "}
                {datePosted === "24h"
                  ? "24h"
                  : datePosted === "3d"
                  ? "3d"
                  : datePosted === "week"
                  ? "7 days"
                  : datePosted === "14d"
                  ? "14 days"
                  : datePosted === "month"
                  ? "30 days"
                  : "Any"}
              </span>
              <ChevronDown className="w-3.5 h-3.5" />
            </button>
            {openPopover === "date" && (
              <div className={`absolute left-0 top-9 w-56 z-40 rounded-xl border p-2.5 space-y-1 ${popoverBg}`}>
                {[
                  { id: "24h", label: "Past 24 hours" },
                  { id: "3d", label: "Past 3 days" },
                  { id: "week", label: "Past 7 days" },
                  { id: "14d", label: "Past 14 days" },
                  { id: "month", label: "Past 30 days" },
                  { id: "all", label: "Any time" },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    onClick={() => {
                      setDatePosted(opt.id);
                      setCustomDateFrom("");
                      setOpenPopover(null);
                      setPage(1);
                      if (hasSearched) executeSearch({ datePosted: opt.id, customDateFrom: "", page: 1 });
                    }}
                    className={`w-full text-left px-3 py-1.5 rounded-lg text-xs flex items-center justify-between ${
                      datePosted === opt.id ? "bg-[#1D4ED8] text-white font-bold" : "hover:bg-slate-500/10"
                    }`}
                  >
                    <span>{opt.label}</span>
                    {datePosted === opt.id && <Check className="w-3.5 h-3.5" />}
                  </button>
                ))}
                <div className="pt-2 border-t border-slate-500/20 space-y-1">
                  <span className={`text-[10px] font-bold block ${labelClass}`}>Custom Since Date:</span>
                  <input
                    type="date"
                    value={customDateFrom}
                    onChange={(e) => {
                      setCustomDateFrom(e.target.value);
                      setDatePosted("custom");
                      setPage(1);
                      if (hasSearched) executeSearch({ customDateFrom: e.target.value, datePosted: "all", page: 1 });
                    }}
                    className={`w-full rounded-lg px-2 py-1 text-xs ${inputClass}`}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Workplace */}
          <div className="relative">
            <button
              onClick={() => setOpenPopover(openPopover === "workplace" ? null : "workplace")}
              className={pillBtn(selectedWorkplace.length > 0)}
            >
              <span>Workplace {selectedWorkplace.length > 0 ? `(${selectedWorkplace.length})` : ""}</span>
              <ChevronDown className="w-3.5 h-3.5" />
            </button>
            {openPopover === "workplace" && (
              <div className={`absolute left-0 top-9 w-52 z-40 rounded-xl border p-2.5 space-y-1 ${popoverBg}`}>
                {(facets?.workplace_types?.length
                  ? facets.workplace_types
                  : [
                      { id: "Remote", label: "Remote", count: 0 },
                      { id: "Hybrid", label: "Hybrid", count: 0 },
                      { id: "On-site", label: "On-site", count: 0 },
                    ]
                ).map((w) => {
                  const checked = selectedWorkplace.includes(w.id);
                  return (
                    <button
                      key={w.id}
                      onClick={() => toggleMulti(selectedWorkplace, setSelectedWorkplace, w.id, "workplace_types")}
                      className="w-full text-left px-2.5 py-1.5 rounded-lg text-xs flex items-center justify-between hover:bg-slate-500/10"
                    >
                      <span className="flex items-center space-x-2">
                        <span className={`w-4 h-4 rounded border flex items-center justify-center ${checked ? "bg-blue-600 border-blue-600 text-white" : "border-slate-400"}`}>
                          {checked && <Check className="w-3 h-3" />}
                        </span>
                        <span>{w.label}</span>
                      </span>
                      {facets && <span className={`text-[10px] font-mono ${labelClass}`}>{w.count}</span>}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Experience */}
          <div className="relative">
            <button
              onClick={() => setOpenPopover(openPopover === "exp" ? null : "exp")}
              className={pillBtn(selectedExperience.length > 0 || minExpYears !== "" || maxExpYears !== "")}
            >
              <span>
                {minExpYears !== "" || maxExpYears !== ""
                  ? `Exp: ${minExpYears || "0"}–${maxExpYears || "+"} Yrs`
                  : `Experience${selectedExperience.length > 0 ? ` (${selectedExperience.length})` : ""}`}
              </span>
              <ChevronDown className="w-3.5 h-3.5" />
            </button>
            {openPopover === "exp" && (
              <div className={`absolute left-0 top-9 w-72 z-40 rounded-xl border p-3 space-y-2.5 ${popoverBg}`}>
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-blue-500">
                      Exact Years Range
                    </span>
                    {(minExpYears !== "" || maxExpYears !== "") && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedExpPresets([]);
                          setMinExpYears("");
                          setMaxExpYears("");
                          setPage(1);
                          if (hasSearched) executeSearch({ minExpYears: "", maxExpYears: "", page: 1 });
                        }}
                        className="text-[10px] font-bold text-rose-500 hover:underline"
                      >
                        Clear Years
                      </button>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-1 mb-2">
                    {EXP_PRESETS.map((p) => {
                      const active = selectedExpPresets.includes(p.id);
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => toggleExpPreset(p.id)}
                          className={`px-2 py-1 rounded-md text-[11px] font-bold border transition ${
                            active
                              ? "bg-[#1D4ED8] text-white border-blue-600"
                              : isDark
                              ? "bg-[#090D16] border-slate-800 text-slate-300 hover:border-blue-500"
                              : "bg-slate-50 border-slate-200 text-slate-700 hover:border-blue-500"
                          }`}
                        >
                          {p.label}
                        </button>
                      );
                    })}
                  </div>
                  <div className="flex items-center gap-1.5 text-xs">
                    <input
                      type="number"
                      min={0}
                      max={20}
                      value={minExpYears}
                      onChange={(e) => {
                        setSelectedExpPresets([]);
                        setMinExpYears(e.target.value);
                      }}
                      placeholder="Min Yrs"
                      className={`w-20 rounded-lg px-2 py-1 text-xs focus:outline-none ${inputClass}`}
                    />
                    <span className={labelClass}>to</span>
                    <input
                      type="number"
                      min={0}
                      max={25}
                      value={maxExpYears}
                      onChange={(e) => {
                        setSelectedExpPresets([]);
                        setMaxExpYears(e.target.value);
                      }}
                      placeholder="Max Yrs"
                      className={`w-20 rounded-lg px-2 py-1 text-xs focus:outline-none ${inputClass}`}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setOpenPopover(null);
                        setPage(1);
                        if (hasSearched) executeSearch({ page: 1 });
                      }}
                      className="px-2.5 py-1 rounded-lg bg-[#1D4ED8] text-white text-[11px] font-bold"
                    >
                      Go
                    </button>
                  </div>
                </div>

                <div className="border-t border-slate-500/20 pt-2 space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                    Or Seniority Tiers
                  </span>
                  {(facets?.experience_levels?.length
                    ? facets.experience_levels
                    : [
                        { id: "internship", label: "Internship", count: 0 },
                        { id: "entry", label: "Entry Level (0-2 yrs)", count: 0 },
                        { id: "mid", label: "Mid-Level (2-5 yrs)", count: 0 },
                        { id: "senior", label: "Senior (5+ yrs)", count: 0 },
                        { id: "lead", label: "Lead / Staff (7+ yrs)", count: 0 },
                        { id: "unspecified", label: "Exp. Not Stated", count: 0 },
                      ]
                  ).map((e) => {
                    const checked = selectedExperience.includes(e.id);
                    return (
                      <button
                        key={e.id}
                        onClick={() => toggleMulti(selectedExperience, setSelectedExperience, e.id, "experience_levels")}
                        className="w-full text-left px-2.5 py-1.5 rounded-lg text-xs flex items-center justify-between hover:bg-slate-500/10"
                      >
                        <span className="flex items-center space-x-2">
                          <span className={`w-4 h-4 rounded border flex items-center justify-center ${checked ? "bg-blue-600 border-blue-600 text-white" : "border-slate-400"}`}>
                            {checked && <Check className="w-3 h-3" />}
                          </span>
                          <span>{e.label}</span>
                        </span>
                        {facets && <span className={`text-[10px] font-mono ${labelClass}`}>{e.count}</span>}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Company */}
          <div className="relative">
            <button
              onClick={() => setOpenPopover(openPopover === "company" ? null : "company")}
              className={pillBtn(selectedCompanies.length > 0)}
            >
              <span>Company {selectedCompanies.length > 0 ? `(${selectedCompanies.length})` : ""}</span>
              <ChevronDown className="w-3.5 h-3.5" />
            </button>
            {openPopover === "company" && (
              <div className={`absolute left-0 top-9 w-72 z-40 rounded-xl border p-3 space-y-2 ${popoverBg}`}>
                <input
                  type="text"
                  value={companySearch}
                  onChange={(e) => setCompanySearch(e.target.value)}
                  placeholder="Filter companies in results..."
                  className={`w-full rounded-lg px-2.5 py-1.5 text-xs focus:outline-none ${inputClass}`}
                />
                <div className="max-h-52 overflow-y-auto space-y-1">
                  {(facets?.companies || []).length === 0 ? (
                    <p className={`text-xs p-2 ${labelClass}`}>Run a search first to filter by live companies.</p>
                  ) : (
                    (facets?.companies || [])
                      .filter((c) => c.label.toLowerCase().includes(companySearch.toLowerCase()))
                      .map((c) => {
                        const checked = selectedCompanies.includes(c.id);
                        return (
                          <button
                            key={c.id}
                            onClick={() => toggleMulti(selectedCompanies, setSelectedCompanies, c.id, "companies")}
                            className="w-full text-left px-2 py-1.5 rounded-lg text-xs flex items-center justify-between hover:bg-slate-500/10"
                          >
                            <span className="flex items-center space-x-2 truncate pr-2">
                              <span className={`w-4 h-4 rounded border shrink-0 flex items-center justify-center ${checked ? "bg-blue-600 border-blue-600 text-white" : "border-slate-400"}`}>
                                {checked && <Check className="w-3 h-3" />}
                              </span>
                              <span className="truncate">{c.label}</span>
                            </span>
                            <span className={`text-[10px] font-mono shrink-0 ${labelClass}`}>{c.count}</span>
                          </button>
                        );
                      })
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Job Type */}
          <div className="relative">
            <button
              onClick={() => setOpenPopover(openPopover === "emp" ? null : "emp")}
              className={pillBtn(selectedEmployment.length > 0)}
            >
              <span>Job Type {selectedEmployment.length > 0 ? `(${selectedEmployment.length})` : ""}</span>
              <ChevronDown className="w-3.5 h-3.5" />
            </button>
            {openPopover === "emp" && (
              <div className={`absolute left-0 top-9 w-52 z-40 rounded-xl border p-2.5 space-y-1 ${popoverBg}`}>
                {(facets?.employment_types?.length
                  ? facets.employment_types
                  : [
                      { id: "Full-time", label: "Full-time", count: 0 },
                      { id: "Contract", label: "Contract", count: 0 },
                      { id: "Internship", label: "Internship", count: 0 },
                    ]
                ).map((em) => {
                  const checked = selectedEmployment.includes(em.id);
                  return (
                    <button
                      key={em.id}
                      onClick={() => toggleMulti(selectedEmployment, setSelectedEmployment, em.id, "employment_types")}
                      className="w-full text-left px-2.5 py-1.5 rounded-lg text-xs flex items-center justify-between hover:bg-slate-500/10"
                    >
                      <span className="flex items-center space-x-2">
                        <span className={`w-4 h-4 rounded border flex items-center justify-center ${checked ? "bg-blue-600 border-blue-600 text-white" : "border-slate-400"}`}>
                          {checked && <Check className="w-3 h-3" />}
                        </span>
                        <span>{em.label}</span>
                      </span>
                      {facets && <span className={`text-[10px] font-mono ${labelClass}`}>{em.count}</span>}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Fixed Pay / Salary Popover */}
          <div className="relative">
            <button
              onClick={() => setOpenPopover(openPopover === "pay" ? null : "pay")}
              className={pillBtn(salaryTier !== "any")}
            >
              <DollarSign className="w-3 h-3" />
              <span>
                {salaryTier === "any"
                  ? `Pay / Salary${facets ? ` (${facets.salary_disclosed_count})` : ""}`
                  : selectedSalaryLabel}
              </span>
              <ChevronDown className="w-3.5 h-3.5" />
            </button>
            {openPopover === "pay" && (
              <div className={`absolute left-0 top-9 w-64 z-40 rounded-xl border p-2 space-y-1 ${popoverBg}`}>
                {SALARY_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    onClick={() => {
                      setSalaryTier(opt.id);
                      setOpenPopover(null);
                      setPage(1);
                      if (hasSearched) executeSearch({ salaryTier: opt.id, page: 1 });
                    }}
                    className={`w-full text-left px-3 py-1.5 rounded-lg text-xs flex items-center justify-between ${
                      salaryTier === opt.id ? "bg-[#1D4ED8] text-white font-bold" : "hover:bg-slate-500/10"
                    }`}
                  >
                    <span>{opt.label}</span>
                    {salaryTier === opt.id && <Check className="w-3.5 h-3.5" />}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Direct ATS Toggle */}
          <button
            onClick={() => {
              const next = !directAtsOnly;
              setDirectAtsOnly(next);
              setPage(1);
              if (hasSearched) executeSearch({ directAtsOnly: next, page: 1 });
            }}
            className={pillBtn(directAtsOnly)}
          >
            <Zap className="w-3 h-3" />
            <span>Direct ATS {facets ? `(${facets.direct_ats_count})` : ""}</span>
          </button>

          {/* Dynamic Skill Chips */}
          {(facets?.skills || []).slice(0, 4).map((sk) => {
            const active = selectedSkills.includes(sk.id);
            return (
              <button
                key={sk.id}
                onClick={() => toggleMulti(selectedSkills, setSelectedSkills, sk.id, "skills")}
                className={pillBtn(active)}
              >
                <span className="uppercase">{sk.label}</span>
                <span className="opacity-70 text-[10px] font-mono">({sk.count})</span>
              </button>
            );
          })}

          {activeFilterCount > 0 && (
            <button onClick={handleClearAllFilters} className="text-xs font-bold text-rose-500 hover:underline px-2">
              Reset ({activeFilterCount})
            </button>
          )}

          <button
            onClick={() => setShowAllFilters(true)}
            className={`ml-auto flex items-center space-x-1.5 px-3 py-1.5 rounded-full text-xs font-bold border transition ${
              isDark
                ? "border-slate-700 text-blue-400 hover:bg-slate-800"
                : "border-slate-300 text-blue-700 hover:bg-slate-50"
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>All Filters</span>
          </button>
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════
          INITIAL EMPTY / READY STATE (ZERO API CALLS UNTIL CLICK)
      ════════════════════════════════════════════════════════ */}
      {!hasSearched ? (
        <div className={`flex-1 rounded-2xl p-8 flex flex-col items-center justify-center text-center space-y-5 ${cardClass}`}>
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-[#1D4ED8] to-[#0F766E] flex items-center justify-center shadow-lg shadow-blue-600/20">
            <Compass className="w-8 h-8 text-white" />
          </div>
          <div className="space-y-1.5 max-w-lg">
            <h2 className={`text-xl ${headingClass}`}>Configure Your Search & Filters Before Launching</h2>
            <p className={`text-xs leading-relaxed ${labelClass}`}>
              Enter any role title, type any city worldwide (like Bengaluru, San Francisco, London, or Remote), optionally attach your resume for stack-boosted results, and click <strong>Find Jobs</strong>.
            </p>
            <div className="pt-2 flex flex-wrap items-center justify-center gap-2">
              <button
                onClick={() => {
                  setResumeDraft(resumeText);
                  setResumeErr(null);
                  setShowResumeModal(true);
                }}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition flex items-center space-x-1.5 ${
                  resumeText.trim()
                    ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-600"
                    : "bg-blue-500/10 border-blue-500/30 text-blue-600 hover:bg-blue-500/20"
                }`}
              >
                <Upload className="w-3.5 h-3.5" />
                <span>
                  {resumeText.trim()
                    ? `✓ Resume Loaded${resumeName ? `: ${resumeName}` : ""} — Change / Configure Boost`
                    : "Attach Resume (PDF/DOCX or Text) to Enhance Search"}
                </span>
              </button>
              {resumeText.trim() && (
                <button
                  onClick={() => {
                    onClearResume();
                    setResumeDraft("");
                  }}
                  className="text-xs font-bold text-rose-500 hover:underline px-2"
                >
                  Clear Resume
                </button>
              )}
            </div>
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            {[
              { q: "Software Developer", loc: "India", c: "in" },
              { q: "Python FastAPI Developer", loc: "Bengaluru, Karnataka, India", c: "in" },
              { q: "Full Stack Engineer Next.js", loc: "Remote", c: "all" },
              { q: "AI / ML Engineer", loc: "San Francisco, CA, USA", c: "us" },
            ].map((chip) => (
              <button
                key={chip.q}
                onClick={() => {
                  setQuery(chip.q);
                  setLocationInput(chip.loc);
                  setCountry(chip.c);
                  executeSearch({ query: chip.q, location: chip.loc, country: chip.c, page: 1 });
                }}
                className={`px-3.5 py-2 rounded-xl border text-xs font-semibold transition ${
                  isDark
                    ? "bg-[#090D16] border-slate-800 text-slate-300 hover:border-blue-500 hover:text-white"
                    : "bg-slate-50 border-slate-200 text-slate-700 hover:border-blue-600 hover:bg-white"
                }`}
              >
                🔍 {chip.q} • {chip.loc.split(",")[0]}
              </button>
            ))}
          </div>
        </div>
      ) : (
        /* ═══════════════════════════════════════════════════════
           VIEWPORT-LOCKED NO-SCROLL SPLIT-PANE BROWSER
        ════════════════════════════════════════════════════════ */
        <div className="flex-1 min-h-0 flex flex-col gap-2.5 overflow-hidden">
          {/* Compact Results Meta & Sort Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs shrink-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className={`font-bold ${headingClass}`}>{filteredCount} matching roles</span>
              <span className={labelClass}>• Pool: {totalPool} live jobs</span>
              {providersUsed.length > 0 && (
                <span className={`text-[11px] px-2.5 py-0.5 rounded-full border ${isDark ? "bg-[#111827] border-slate-800 text-slate-300" : "bg-white border-slate-200 text-slate-700"}`}>
                  {providersUsed.join(" + ")} {isCached ? "• Cached" : "• Live"}
                </span>
              )}
              {lastHidden && (
                <span className="inline-flex items-center space-x-2 px-2.5 py-0.5 rounded-full bg-rose-500/10 border border-rose-500/30 text-rose-500 text-[11px] font-semibold">
                  <span>Hidden: {lastHidden.job.title.slice(0, 26)}{lastHidden.job.title.length > 26 ? "..." : ""}</span>
                  <button type="button" onClick={handleUndoHide} className="underline font-bold hover:text-rose-400">
                    Undo
                  </button>
                </span>
              )}
              {hiddenIds.length > 0 && !lastHidden && (
                <button
                  type="button"
                  onClick={handleResetHidden}
                  className="text-[11px] text-slate-500 hover:text-blue-500 underline"
                >
                  Restore Hidden ({Math.max(1, Math.floor(hiddenIds.length / 2))})
                </button>
              )}
            </div>

            <div className="flex items-center space-x-1.5">
              <span className={labelClass}>Sort:</span>
              {[
                { id: "relevance", l: "Match %" },
                { id: "date", l: "Newest" },
                { id: "salary", l: "Salary" },
              ].map((s) => (
                <button
                  key={s.id}
                  onClick={() => {
                    setSortBy(s.id as any);
                    executeSearch({ sortBy: s.id, page: 1 });
                  }}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition ${
                    sortBy === s.id ? "bg-[#1D4ED8] text-white" : `${labelClass} hover:underline`
                  }`}
                >
                  {s.l}
                </button>
              ))}
            </div>
          </div>

          {/* Fixed-Height Split Panes */}
          <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-4 overflow-hidden">
            {/* LEFT PANE: Internal Scroll + Pinned Bottom Pagination */}
            <div className="lg:col-span-5 h-full min-h-0 flex flex-col gap-2.5 overflow-hidden">
              <div className="flex-1 overflow-y-auto pr-1 space-y-2.5">
                {loading && jobs.length === 0 ? (
                  <div className={`p-10 rounded-2xl text-center space-y-3 ${cardClass}`}>
                    <RefreshCw className="w-7 h-7 animate-spin mx-auto text-blue-500" />
                    <p className={`text-xs font-bold ${headingClass}`}>Searching LinkedIn, Indeed, Google Jobs & Direct ATS...</p>
                  </div>
                ) : jobs.length === 0 ? (
                  <div className={`p-10 rounded-2xl text-center space-y-3 ${cardClass}`}>
                    <AlertCircle className={`w-7 h-7 mx-auto ${labelClass}`} />
                    <p className={`text-sm font-bold ${headingClass}`}>No roles matched all active filters</p>
                    <button
                      onClick={handleClearAllFilters}
                      className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold"
                    >
                      Reset Filters
                    </button>
                  </div>
                ) : (
                  jobs.map((job) => {
                    const isSelected = selectedJob?.id === job.id;
                    const jKey = jobSig(job);
                    const isSaved = savedKeys.has(jKey);
                    const isApplied = appliedKeys.has(jKey);
                    return (
                      <div
                        key={job.id}
                        onClick={() => setSelectedJob(job)}
                        className={`rounded-xl p-3.5 cursor-pointer transition-all relative ${
                          isSelected
                            ? isDark
                              ? "bg-[#172554]/50 border-2 border-blue-500 shadow-md"
                              : "bg-blue-50/70 border-2 border-blue-600 shadow-sm"
                            : `${cardClass} hover:border-blue-500/60`
                        }`}
                      >
                        <div className="pr-20">
                          <h4 className={`text-sm font-bold leading-snug ${headingClass}`}>{job.title}</h4>
                          <p className="text-xs font-semibold text-blue-500 mt-0.5">{job.company_name}</p>
                        </div>

                        <div className="absolute top-3 right-3 flex items-center space-x-1">
                          <span
                            className={`text-[11px] font-black font-mono px-2 py-0.5 rounded-full border ${
                              job.match_score >= 75
                                ? "bg-emerald-500/15 text-emerald-500 border-emerald-500/30"
                                : job.match_score >= 55
                                ? "bg-blue-500/15 text-blue-400 border-blue-500/30"
                                : "bg-amber-500/15 text-amber-400 border-amber-500/30"
                            }`}
                          >
                            {job.match_score}%
                          </span>
                          <button
                            type="button"
                            onClick={(e) => handleHideJob(job, e)}
                            className="p-1.5 rounded-md text-slate-400 hover:text-rose-500 hover:bg-rose-500/15 transition"
                            title="Dislike / Hide Role"
                            aria-label="Dislike and hide role"
                          >
                            <ThumbsDown className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className={`flex flex-wrap items-center gap-1.5 mt-2 text-[11px] ${labelClass}`}>
                          <span className="flex items-center space-x-1">
                            <MapPin className="w-3 h-3" />
                            <span className="truncate max-w-[150px]">{job.location}</span>
                          </span>
                          <span>•</span>
                          <span className="px-1.5 py-0.5 rounded bg-slate-500/10 font-medium">{job.workplace_mode}</span>
                          <span className="px-1.5 py-0.5 rounded bg-blue-500/10 text-blue-500 font-medium">{job.experience_level}</span>
                          {job.salary_display && (
                            <span className="px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-500 font-semibold">
                              {job.salary_display}
                              {job.salary_equivalent ? ` (${job.salary_equivalent})` : ""}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center justify-between mt-2.5 pt-2 border-t border-slate-500/15 text-[11px]">
                          <div className="flex items-center space-x-2">
                            <span className="text-emerald-500 font-semibold flex items-center space-x-1">
                              <Clock className="w-3 h-3" />
                              <span>{job.posted_at_label}</span>
                            </span>
                            <span className={labelClass}>via {job.publisher}</span>
                            {isApplied && (
                              <span className="px-1.5 py-0.5 rounded bg-blue-500/15 text-blue-500 font-bold text-[10px]">
                                ✓ Applied
                              </span>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onSaveJob(job);
                            }}
                            className={`p-1.5 rounded-md transition ${
                              isSaved
                                ? "text-emerald-500 bg-emerald-500/10 hover:bg-emerald-500/20"
                                : "text-slate-400 hover:text-blue-500 hover:bg-blue-500/10"
                            }`}
                            title={isSaved ? "Saved — Click to Unsave" : "Save / Bookmark Job"}
                            aria-label={isSaved ? "Remove from Saved" : "Save job"}
                          >
                            <Bookmark className={`w-3.5 h-3.5 ${isSaved ? "fill-current" : ""}`} />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Pinned Bottom Pagination */}
              {filteredCount > 0 && (
                <div className={`p-2.5 rounded-xl flex items-center justify-between gap-2 text-xs shrink-0 ${cardClass}`}>
                  <button
                    onClick={() => {
                      const p = Math.max(1, page - 1);
                      setPage(p);
                      executeSearch({ page: p });
                    }}
                    disabled={page === 1}
                    className="px-2.5 py-1 rounded-lg border border-slate-500/30 flex items-center space-x-1 disabled:opacity-40"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    <span>Prev</span>
                  </button>
                  <div className="flex items-center space-x-2">
                    <span className={labelClass}>
                      Pg <strong className={headingClass}>{page}</strong>/{totalPages}
                    </span>
                    <select
                      value={pageSize}
                      onChange={(e) => {
                        const sz = Number(e.target.value);
                        setPageSize(sz);
                        setPage(1);
                        executeSearch({ pageSize: sz, page: 1 });
                      }}
                      className={`rounded-md px-1.5 py-0.5 text-[11px] border focus:outline-none ${inputClass}`}
                    >
                      <option value={12}>12 / pg</option>
                      <option value={24}>24 / pg</option>
                      <option value={36}>36 / pg</option>
                    </select>
                  </div>
                  <button
                    onClick={() => {
                      const p = Math.min(totalPages, page + 1);
                      setPage(p);
                      executeSearch({ page: p });
                    }}
                    disabled={page >= totalPages}
                    className="px-2.5 py-1 rounded-lg border border-slate-500/30 flex items-center space-x-1 disabled:opacity-40"
                  >
                    <span>Next</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>

            {/* RIGHT PANE: Full-Height Independent Scroll */}
            <div className="lg:col-span-7 h-full min-h-0 overflow-hidden">
              {selectedJob ? (
                <div className={`rounded-2xl p-5 h-full overflow-y-auto space-y-4 ${cardClass}`}>
                  <div className="space-y-2.5 pb-3.5 border-b border-slate-500/20">
                    <div className="flex items-center space-x-2">
                      <span className="text-xs font-black uppercase tracking-wider text-blue-500">
                        {selectedJob.company_name}
                      </span>
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-full border font-semibold ${
                          selectedJob.is_direct_ats
                            ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/30"
                            : "bg-slate-500/10 text-slate-400 border-slate-500/20"
                        }`}
                      >
                        {selectedJob.is_direct_ats ? "Direct Company ATS" : selectedJob.publisher}
                      </span>
                    </div>
                    <h2 className={`text-lg font-black ${headingClass}`}>{selectedJob.title}</h2>
                    <div className={`flex flex-wrap items-center gap-2 text-xs ${labelClass}`}>
                      <span>{selectedJob.location}</span>
                      <span>•</span>
                      <span>{selectedJob.posted_at_label}</span>
                      <span>•</span>
                      <span>{selectedJob.employment_type}</span>
                      <span>•</span>
                      <span>{selectedJob.experience_level}</span>
                      {selectedJob.salary_display && (
                        <>
                          <span>•</span>
                          <span className="font-bold text-emerald-500">
                            {selectedJob.salary_display}
                            {selectedJob.salary_equivalent ? ` (${selectedJob.salary_equivalent})` : ""}
                          </span>
                        </>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => onApplyAndTrack(selectedJob)}
                        className="flex items-center space-x-1.5 px-5 py-2 rounded-xl bg-gradient-to-r from-[#1D4ED8] to-[#0F766E] text-white text-xs font-bold shadow-md transition"
                      >
                        <span>
                          {appliedKeys.has(jobSig(selectedJob))
                            ? `✓ Applied (${selectedJob.publisher})`
                            : `Apply & Track on ${selectedJob.publisher}`}
                        </span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onSaveJob(selectedJob)}
                        className={`flex items-center space-x-1.5 px-4 py-2 rounded-xl border text-xs font-bold transition ${
                          savedKeys.has(jobSig(selectedJob))
                            ? "bg-emerald-500/10 border-emerald-500/40 text-emerald-500 hover:bg-emerald-500/20"
                            : isDark
                            ? "border-slate-700 text-slate-200 hover:bg-slate-800"
                            : "border-slate-300 text-slate-800 hover:bg-slate-50"
                        }`}
                        title={savedKeys.has(jobSig(selectedJob)) ? "Click to Unsave" : "Save / Bookmark Role"}
                      >
                        <Bookmark className={`w-3.5 h-3.5 ${savedKeys.has(jobSig(selectedJob)) ? "fill-current" : ""}`} />
                        <span>{savedKeys.has(jobSig(selectedJob)) ? "Saved ✓" : "Save"}</span>
                      </button>
                      <button
                        type="button"
                        onClick={(e) => handleHideJob(selectedJob, e)}
                        className={`flex items-center space-x-1.5 px-3 py-2 rounded-xl border text-xs font-bold transition ${
                          isDark
                            ? "border-slate-700 text-slate-400 hover:text-rose-400 hover:border-rose-500/40 hover:bg-rose-500/10"
                            : "border-slate-300 text-slate-600 hover:text-rose-600 hover:border-rose-300 hover:bg-rose-50"
                        }`}
                        title="Dislike & Hide Role"
                      >
                        <ThumbsDown className="w-3.5 h-3.5" />
                        <span>Dislike</span>
                      </button>

                      {selectedJob.apply_options && selectedJob.apply_options.length > 1 && (
                        <div className="flex flex-wrap items-center gap-1.5 ml-auto">
                          {selectedJob.apply_options.slice(1, 3).map((opt, idx) => (
                            <a
                              key={idx}
                              href={opt.apply_link}
                              target="_blank"
                              rel="noreferrer"
                              className={`text-[11px] px-2.5 py-1 rounded-lg border hover:border-blue-500 transition ${labelClass}`}
                            >
                              Also on {opt.publisher} ↗
                            </a>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Inline Match Breakdown Box */}
                  <div
                    className={`rounded-xl p-4 border space-y-2.5 ${
                      isDark ? "bg-[#090D16] border-slate-800" : "bg-slate-50 border-slate-200"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center space-x-2">
                        <span className="text-lg font-black font-mono text-emerald-500">
                          {selectedJob.match_score}% Match
                        </span>
                        <span className={`text-xs ${labelClass}`}>
                          {(selectedJob.match_reasons || [])[0] || "Calculated against your resume"}
                        </span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => onTailorJob(selectedJob)}
                          className="flex items-center space-x-1.5 px-3.5 py-1.5 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-bold"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>Tailor Resume to This JD</span>
                        </button>
                        <button
                          onClick={() => onOpenKit(selectedJob)}
                          className={`px-3 py-1.5 rounded-lg border text-xs font-bold ${
                            isDark ? "border-slate-700 text-slate-300" : "border-slate-300 text-slate-800"
                          }`}
                        >
                          Cover Letter & Kit
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {selectedJob.matched_skills?.map((s) => (
                        <span
                          key={s}
                          className="px-2 py-0.5 rounded text-[11px] font-mono font-semibold bg-emerald-500/15 text-emerald-500 border border-emerald-500/30"
                        >
                          ✓ {s}
                        </span>
                      ))}
                      {selectedJob.missing_skills?.map((s) => (
                        <span
                          key={s}
                          className="px-2 py-0.5 rounded text-[11px] font-mono font-semibold bg-rose-500/10 text-rose-400 border border-rose-500/20"
                        >
                          + Missing: {s}
                        </span>
                      ))}
                    </div>
                  </div>

                  {selectedJob.highlights &&
                    (selectedJob.highlights.Qualifications?.length || selectedJob.highlights.Responsibilities?.length) && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {selectedJob.highlights.Qualifications && selectedJob.highlights.Qualifications.length > 0 && (
                          <div className="space-y-1.5">
                            <h4 className={`text-xs font-bold uppercase ${headingClass}`}>Key Qualifications</h4>
                            <ul className={`text-xs space-y-1 list-disc pl-4 ${labelClass}`}>
                              {selectedJob.highlights.Qualifications.slice(0, 6).map((q, idx) => (
                                <li key={idx}>{q}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                        {selectedJob.highlights.Responsibilities && selectedJob.highlights.Responsibilities.length > 0 && (
                          <div className="space-y-1.5">
                            <h4 className={`text-xs font-bold uppercase ${headingClass}`}>Responsibilities</h4>
                            <ul className={`text-xs space-y-1 list-disc pl-4 ${labelClass}`}>
                              {selectedJob.highlights.Responsibilities.slice(0, 6).map((r, idx) => (
                                <li key={idx}>{r}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    )}

                  <div className="space-y-1.5">
                    <h4 className={`text-xs font-bold uppercase ${headingClass}`}>Full Job Description</h4>
                    <div className={`text-xs leading-relaxed whitespace-pre-line ${labelClass}`}>
                      {selectedJob.description || selectedJob.description_snippet}
                    </div>
                  </div>
                </div>
              ) : (
                <div className={`p-14 rounded-2xl h-full flex flex-col items-center justify-center text-center space-y-2 ${cardClass}`}>
                  <Briefcase className={`w-8 h-8 ${labelClass}`} />
                  <p className={`text-sm font-bold ${headingClass}`}>Select a job card on the left</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ALL FILTERS DRAWER */}
      {showAllFilters && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex justify-end">
          <div className={`w-full max-w-md h-full overflow-y-auto p-6 space-y-5 shadow-2xl ${isDark ? "bg-[#0B1120] text-slate-100 border-l border-slate-800" : "bg-white text-slate-900"}`}>
            <div className="flex items-center justify-between border-b pb-3 border-slate-500/20">
              <h3 className="text-base font-bold">All Dynamic Filters</h3>
              <button onClick={() => setShowAllFilters(false)} className="p-1.5 rounded-lg hover:bg-slate-500/20">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-4 text-xs">
              <div>
                <h4 className="font-bold mb-2 text-blue-500 uppercase">Pay / Salary Filter</h4>
                <div className="flex flex-wrap gap-1.5">
                  {SALARY_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      onClick={() => {
                        setSalaryTier(opt.id);
                        setPage(1);
                        if (hasSearched) executeSearch({ salaryTier: opt.id, page: 1 });
                      }}
                      className={pillBtn(salaryTier === opt.id)}
                    >
                      <span>{opt.label}</span>
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <h4 className="font-bold mb-2 text-blue-500 uppercase">Workplace Mode</h4>
                <div className="flex flex-wrap gap-1.5">
                  {(facets?.workplace_types || []).map((w) => (
                    <button key={w.id} onClick={() => toggleMulti(selectedWorkplace, setSelectedWorkplace, w.id, "workplace_types")} className={pillBtn(selectedWorkplace.includes(w.id))}>
                      <span>{w.label} ({w.count})</span>
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <h4 className="font-bold mb-2 text-blue-500 uppercase">Exact Years Range</h4>
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {EXP_PRESETS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => toggleExpPreset(p.id)}
                      className={pillBtn(selectedExpPresets.includes(p.id))}
                    >
                      <span>{p.label}</span>
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={0}
                    max={20}
                    value={minExpYears}
                    onChange={(e) => {
                      setSelectedExpPresets([]);
                      setMinExpYears(e.target.value);
                    }}
                    placeholder="Min Yrs"
                    className={`w-24 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none ${inputClass}`}
                  />
                  <span className={labelClass}>to</span>
                  <input
                    type="number"
                    min={0}
                    max={25}
                    value={maxExpYears}
                    onChange={(e) => {
                      setSelectedExpPresets([]);
                      setMaxExpYears(e.target.value);
                    }}
                    placeholder="Max Yrs"
                    className={`w-24 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none ${inputClass}`}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setPage(1);
                      if (hasSearched) executeSearch({ page: 1 });
                    }}
                    className="px-3 py-1.5 rounded-lg bg-[#1D4ED8] text-white text-xs font-bold"
                  >
                    Apply
                  </button>
                </div>
              </div>
              <div>
                <h4 className="font-bold mb-2 text-blue-500 uppercase">Experience Level</h4>
                <div className="flex flex-wrap gap-1.5">
                  {(facets?.experience_levels || []).map((e) => (
                    <button key={e.id} onClick={() => toggleMulti(selectedExperience, setSelectedExperience, e.id, "experience_levels")} className={pillBtn(selectedExperience.includes(e.id))}>
                      <span>{e.label} ({e.count})</span>
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <h4 className="font-bold mb-2 text-blue-500 uppercase">Detected Skills</h4>
                <div className="flex flex-wrap gap-1.5">
                  {(facets?.skills || []).map((s) => (
                    <button key={s.id} onClick={() => toggleMulti(selectedSkills, setSelectedSkills, s.id, "skills")} className={pillBtn(selectedSkills.includes(s.id))}>
                      <span className="uppercase">{s.label} ({s.count})</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div className="pt-4 border-t border-slate-500/20 flex items-center justify-between">
              <button onClick={handleClearAllFilters} className="text-xs font-bold text-rose-500 hover:underline">Reset All</button>
              <button
                onClick={() => {
                  setShowAllFilters(false);
                  if (!hasSearched) executeSearch({ page: 1 });
                }}
                className="px-5 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold"
              >
                {hasSearched ? `Show ${filteredCount} Jobs` : "Find Jobs Now"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* RESUME SEARCH ENHANCER MODAL */}
      {showResumeModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className={`w-full max-w-xl rounded-2xl border p-6 space-y-4 shadow-2xl ${cardClass}`}>
            <div className="flex items-center justify-between border-b border-slate-500/20 pb-3">
              <div className="flex items-center space-x-2">
                <Sparkles className="w-4 h-4 text-blue-500" />
                <h3 className={`text-base ${headingClass}`}>Enhance Search With Your Resume</h3>
              </div>
              <button onClick={() => setShowResumeModal(false)} className="p-1 rounded-lg hover:bg-slate-500/15">
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className={`text-xs leading-relaxed ${labelClass}`}>
              Upload or paste your resume here to boost Direct ATS queries with your core tech stack, calculate real Match % scores on every card, and auto-fill target role keywords.
            </p>

            {/* Upload PDF / DOCX */}
            <label className={`block border-2 border-dashed rounded-xl p-4 text-center cursor-pointer transition ${isDark ? "border-slate-800 hover:border-blue-500 bg-[#090D16]" : "border-slate-200 hover:border-blue-600 bg-slate-50"}`}>
              <Upload className="w-5 h-5 mx-auto text-blue-500 mb-1" />
              <p className={`text-xs font-bold ${headingClass}`}>
                {resumeBusy ? "Parsing Resume & Updating Search..." : "Drop PDF or DOCX Resume here, or click to browse"}
              </p>
              <input
                type="file"
                accept=".pdf,.docx,.doc"
                className="hidden"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  setResumeBusy(true);
                  setResumeErr(null);
                  try {
                    const out = await onUploadResume(file);
                    setResumeDraft(out.resumeText);
                    setShowResumeModal(false);
                    if (hasSearched) {
                      executeSearch({ resumeText: out.resumeText, detectedSkills: out.detectedSkills, page: 1 });
                    }
                  } catch (err: any) {
                    setResumeErr(err?.message || "Could not parse resume");
                  } finally {
                    setResumeBusy(false);
                  }
                }}
              />
            </label>

            {resumeErr && (
              <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs">{resumeErr}</div>
            )}

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className={`font-semibold ${labelClass}`}>Or Paste Resume Text</span>
                <div className="flex items-center space-x-3">
                  {(resumeDraft.trim() || resumeText.trim()) && (
                    <button
                      onClick={() => {
                        onClearResume();
                        setResumeDraft("");
                        if (hasSearched) {
                          executeSearch({ resumeText: "", detectedSkills: {}, useResumeBoost: false, page: 1 });
                        }
                      }}
                      className="font-bold text-rose-500 hover:underline flex items-center space-x-1"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>Clear Defaults</span>
                    </button>
                  )}
                  <button
                    onClick={async () => {
                      setResumeBusy(true);
                      try {
                        const out = await onLoadSampleResume();
                        setResumeDraft(out.resumeText);
                      } finally {
                        setResumeBusy(false);
                      }
                    }}
                    className="font-bold text-blue-500 hover:underline"
                  >
                    Load Sample Resume
                  </button>
                </div>
              </div>
              <textarea
                value={resumeDraft}
                onChange={(e) => setResumeDraft(e.target.value)}
                rows={6}
                placeholder="Paste your skills, projects, and experience..."
                className={`w-full rounded-xl p-3 text-xs font-mono focus:outline-none ${inputClass}`}
              />
            </div>

            {flatResumeSkills.length > 0 && (
              <div className="space-y-1.5">
                <span className={`text-[11px] font-bold uppercase ${labelClass}`}>Detected Stack Used to Boost Search</span>
                <div className="flex flex-wrap gap-1.5">
                  {flatResumeSkills.slice(0, 10).map((s) => (
                    <span key={s} className="px-2 py-0.5 rounded-md text-[10px] font-mono bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="flex items-center justify-between pt-2 border-t border-slate-500/20 text-xs">
              <label className="flex items-center space-x-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={useResumeBoost}
                  onChange={(e) => setUseResumeBoost(e.target.checked)}
                  className="rounded border-slate-400 text-blue-600 focus:ring-blue-500"
                />
                <span className="font-semibold">Boost Direct ATS Queries with Top Skills</span>
              </label>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
              {flatResumeSkills.length > 0 && (
                <button
                  onClick={() => {
                    const top3 = flatResumeSkills.slice(0, 2).join(" ");
                    const qNext = top3 ? `Software Engineer ${top3}` : "Software Engineer";
                    setQuery(qNext);
                    setShowResumeModal(false);
                    setPage(1);
                    executeSearch({ query: qNext, page: 1 });
                  }}
                  className={`px-3.5 py-2 rounded-xl border text-xs font-bold transition ${
                    isDark ? "border-slate-700 text-blue-400 hover:bg-slate-800" : "border-blue-200 text-blue-700 bg-blue-50"
                  }`}
                >
                  Auto-Fill Role & Search
                </button>
              )}
              <button
                disabled={resumeBusy}
                onClick={async () => {
                  setResumeBusy(true);
                  setResumeErr(null);
                  try {
                    const out = await onSaveResumeText(resumeDraft);
                    setShowResumeModal(false);
                    executeSearch({
                      resumeText: out.resumeText,
                      detectedSkills: out.detectedSkills,
                      useResumeBoost,
                      page: 1,
                    });
                  } catch {
                    setResumeErr("Failed to analyze resume text.");
                  } finally {
                    setResumeBusy(false);
                  }
                }}
                className="px-5 py-2 rounded-xl bg-gradient-to-r from-[#1D4ED8] to-[#0F766E] text-white text-xs font-bold shadow-md disabled:opacity-50"
              >
                {resumeBusy ? "Applying..." : "Save & Find Matching Jobs"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
