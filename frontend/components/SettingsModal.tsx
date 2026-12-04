"use client";

import React, { useEffect, useState } from "react";
import { X, Key, CheckCircle2, User, Save, RefreshCw, Trash2 } from "lucide-react";
import { API_BASE, DEFAULT_CANDIDATE_PROFILE } from "@/lib/api";
import { CandidateProfile } from "@/types/matchstack";

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  isDark: boolean;
  profile: CandidateProfile;
  setProfile: (p: CandidateProfile) => void;
}

export default function SettingsModal({ open, onClose, isDark, profile, setProfile }: SettingsModalProps) {
  const [statusData, setStatusData] = useState<any>(null);
  const [keys, setKeys] = useState({
    GEMINI_API_KEY: "",
    GROQ_API_KEY: "",
    JSEARCH_RAPIDAPI_KEY: "",
    SERPER_API_KEY: "",
    SEARCHAPI_API_KEY: "",
    ADZUNA_APP_ID: "",
    ADZUNA_APP_KEY: "",
  });
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState("");

  useEffect(() => {
    if (!open) return;
    fetch(`${API_BASE}/settings/status`)
      .then((r) => r.json())
      .then((d) => setStatusData(d))
      .catch(() => {});
  }, [open]);

  if (!open) return null;

  const cardBg = isDark ? "bg-[#111827] border-slate-800 text-slate-100" : "bg-white border-slate-200 text-slate-900";
  const inputClass = isDark
    ? "bg-[#090D16] border border-slate-800 text-slate-200 placeholder-slate-500 focus:border-blue-500"
    : "bg-slate-50 border border-slate-200 text-slate-900 placeholder-slate-400 focus:border-blue-600";
  const labelClass = isDark ? "text-slate-400" : "text-slate-600";

  const handleSaveKeys = async () => {
    setSaving(true);
    setSavedMsg("");
    try {
      const payload: Record<string, string> = {};
      Object.entries(keys).forEach(([k, v]) => {
        if (v.trim()) payload[k] = v.trim();
      });
      const res = await fetch(`${API_BASE}/settings/keys`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const d = await res.json();
        setStatusData(d.status);
        setKeys({
          GEMINI_API_KEY: "",
          GROQ_API_KEY: "",
          JSEARCH_RAPIDAPI_KEY: "",
          SERPER_API_KEY: "",
          SEARCHAPI_API_KEY: "",
          ADZUNA_APP_ID: "",
          ADZUNA_APP_KEY: "",
        });
        setSavedMsg("API keys saved cleanly to backend/.env");
      }
    } catch {
      setSavedMsg("Failed to reach backend to update keys.");
    } finally {
      setSaving(false);
    }
  };

  const handleClearCache = async () => {
    await fetch(`${API_BASE}/jobs/cache/clear`, { method: "POST" }).catch(() => {});
    setSavedMsg("Job search SQLite cache cleared!");
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className={`w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl border p-6 space-y-6 shadow-2xl ${cardBg}`}>
        <div className="flex items-center justify-between border-b pb-4 border-[#2F4A63]/40">
          <div className="flex items-center space-x-2.5">
            <Key className="w-5 h-5 text-[#5B91A3]" />
            <h2 className="text-base font-bold">API Integrations & Candidate Master Profile</h2>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-500/20">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Connected API Status */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#5B91A3]">
              Active AI & Job Search APIs
            </h3>
            <button
              onClick={handleClearCache}
              className="text-xs flex items-center space-x-1 text-[#5B91A3] hover:underline font-semibold"
            >
              <RefreshCw className="w-3 h-3" />
              <span>Clear Job Cache</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5 text-xs">
            {[
              { key: "GROQ_API_KEY", label: "Groq AI (Tailor)", group: "ai_providers" },
              { key: "GEMINI_API_KEY", label: "Gemini AI (Failover)", group: "ai_providers" },
              { key: "JSEARCH_RAPIDAPI_KEY", label: "JSearch (LinkedIn/Indeed)", group: "job_providers" },
              { key: "SERPER_API_KEY", label: "Serper.dev (Direct ATS)", group: "job_providers" },
              { key: "SEARCHAPI_API_KEY", label: "SearchApi (Deep Web)", group: "job_providers" },
              { key: "ADZUNA_APP_ID", label: "Adzuna (Optional)", group: "job_providers" },
            ].map((item) => {
              const info = statusData?.[item.group]?.[item.key];
              const ok = info?.configured;
              return (
                <div
                  key={item.key}
                  className={`p-3 rounded-xl border flex items-center justify-between ${
                    ok
                      ? "bg-emerald-500/10 border-emerald-500/30"
                      : isDark
                      ? "bg-[#0F1724] border-[#2F4A63]/50"
                      : "bg-slate-50 border-slate-200"
                  }`}
                >
                  <div>
                    <div className="font-bold text-[11px]">{item.label}</div>
                    <div className={`text-[10px] font-mono ${labelClass}`}>
                      {ok ? `Connected (${info.preview})` : "Not configured"}
                    </div>
                  </div>
                  {ok && <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />}
                </div>
              );
            })}
          </div>

          {/* Optional Key Rotation Inputs */}
          <details className="pt-2">
            <summary className="text-xs font-semibold text-[#5B91A3] cursor-pointer hover:underline">
              Rotate or add API keys (stored safely in backend/.env)
            </summary>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3">
              {Object.keys(keys).map((k) => (
                <div key={k}>
                  <label className={`text-[10px] font-mono block mb-1 ${labelClass}`}>{k}</label>
                  <input
                    type="password"
                    value={(keys as any)[k]}
                    onChange={(e) => setKeys({ ...keys, [k]: e.target.value })}
                    placeholder="Paste new key to update..."
                    className={`w-full rounded-xl px-3 py-2 text-xs focus:outline-none ${inputClass}`}
                  />
                </div>
              ))}
            </div>
            <div className="flex items-center justify-between mt-3">
              <span className="text-xs text-emerald-500 font-semibold">{savedMsg}</span>
              <button
                onClick={handleSaveKeys}
                disabled={saving}
                className="flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-[#2F4A63] hover:bg-[#5B91A3] text-white text-xs font-bold transition"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{saving ? "Saving..." : "Save API Keys"}</span>
              </button>
            </div>
          </details>
        </div>

        {/* Master Candidate Profile */}
        <div className="space-y-3 pt-4 border-t border-[#2F4A63]/40">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center space-x-2">
              <User className="w-4 h-4 text-[#5B91A3]" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#5B91A3]">
                Autofill & Application Kit Master Profile
              </h3>
            </div>
            <button
              onClick={() => {
                setProfile(DEFAULT_CANDIDATE_PROFILE);
                localStorage.removeItem("matchstack_candidate_profile");
                setSavedMsg("Cleared candidate profile defaults.");
              }}
              className="flex items-center space-x-1 text-[11px] font-bold text-rose-500 hover:underline"
            >
              <Trash2 className="w-3 h-3" />
              <span>Clear Profile Defaults</span>
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            {[
              { k: "fullName", l: "Full Name" },
              { k: "role", l: "Default Role Title" },
              { k: "email", l: "Email Address" },
              { k: "phone", l: "Phone Number" },
              { k: "linkedin", l: "LinkedIn URL" },
              { k: "github", l: "GitHub URL" },
              { k: "portfolio", l: "Portfolio URL" },
              { k: "noticePeriod", l: "Notice Period" },
            ].map((f) => (
              <div key={f.k}>
                <label className={`text-[10px] font-semibold block mb-1 ${labelClass}`}>{f.l}</label>
                <input
                  type="text"
                  value={(profile as any)[f.k] || ""}
                  onChange={(e) => setProfile({ ...profile, [f.k]: e.target.value })}
                  className={`w-full rounded-xl px-3 py-2 text-xs focus:outline-none ${inputClass}`}
                />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
