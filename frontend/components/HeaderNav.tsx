"use client";

import React from "react";
import {
  Search,
  Sparkles,
  Zap,
  CheckSquare,
  Sun,
  Moon,
  Sliders,
  CheckCircle2,
} from "lucide-react";

export type WorkspaceTab = "jobs" | "tailor" | "kit" | "tracker";

interface HeaderNavProps {
  activeTab: WorkspaceTab;
  setActiveTab: (tab: WorkspaceTab) => void;
  isDark: boolean;
  toggleTheme: () => void;
  backendStatus: "checking" | "online" | "offline";
  hasResume: boolean;
  appliedCount: number;
  onOpenSettings: () => void;
}

export default function HeaderNav({
  activeTab,
  setActiveTab,
  isDark,
  toggleTheme,
  backendStatus,
  hasResume,
  appliedCount,
  onOpenSettings,
}: HeaderNavProps) {
  const headingClass = isDark ? "text-white font-bold" : "text-[#0F172A] font-bold";

  const tabs: Array<{ id: WorkspaceTab; icon: any; label: string; badge?: string | number }> = [
    { id: "jobs", icon: Search, label: "Find Jobs" },
    { id: "tailor", icon: Sparkles, label: "Resume Tailor & ATS", badge: hasResume ? "Ready" : undefined },
    { id: "kit", icon: Zap, label: "Application Kit" },
    { id: "tracker", icon: CheckSquare, label: "Tracker", badge: appliedCount > 0 ? appliedCount : undefined },
  ];

  return (
    <header
      className={`sticky top-0 z-50 border-b shrink-0 ${
        isDark
          ? "border-slate-800 bg-[#0B1120]/95 backdrop-blur-xl"
          : "border-slate-200 bg-white/95 backdrop-blur-xl shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
      }`}
    >
      <div className="max-w-[1720px] w-full mx-auto px-4 sm:px-6 xl:px-8 py-2.5 flex flex-wrap items-center justify-between gap-3">
        {/* Clean Logo Only (Clickable Home -> Find Jobs) */}
        <button
          type="button"
          onClick={() => setActiveTab("jobs")}
          title="Back to Home (Find Jobs)"
          className="flex items-center space-x-2.5 cursor-pointer hover:opacity-85 transition text-left focus:outline-none"
        >
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-[#1E3A8A] via-[#2563EB] to-[#0D9488] flex items-center justify-center shadow-md shadow-blue-600/20">
            <Zap className="w-4.5 h-4.5 text-white" strokeWidth={2.5} />
          </div>
          <span className={`font-black text-xl tracking-tight ${headingClass}`}>MatchStack</span>
        </button>

        {/* Navigation Tabs */}
        <nav
          className={`flex items-center p-1 rounded-xl border overflow-x-auto ${
            isDark ? "bg-[#111827] border-slate-800" : "bg-slate-100 border-slate-200"
          }`}
        >
          {tabs.map(({ id, icon: Icon, label, badge }) => (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              className={`flex items-center space-x-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
                activeTab === id
                  ? "bg-gradient-to-r from-[#1D4ED8] to-[#0F766E] text-white shadow-sm"
                  : isDark
                  ? "text-slate-400 hover:text-white hover:bg-slate-800/70"
                  : "text-slate-600 hover:text-slate-900 hover:bg-white/70"
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{label}</span>
              {badge !== undefined && (
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                    activeTab === id
                      ? "bg-white/20 text-white"
                      : "bg-emerald-500/15 text-emerald-500"
                  }`}
                >
                  {badge}
                </span>
              )}
            </button>
          ))}
        </nav>

        {/* Right Controls: APIs/Profile, Theme, Health */}
        <div className="flex items-center space-x-2">
          <button
            onClick={onOpenSettings}
            className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold transition ${
              isDark
                ? "border-slate-800 bg-[#111827] text-slate-300 hover:border-blue-500 hover:text-white"
                : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-white hover:border-blue-500"
            }`}
            title="Configure API Keys & Candidate Profile"
          >
            <Sliders className="w-3.5 h-3.5 text-blue-500" />
            <span className="hidden md:inline">APIs & Profile</span>
          </button>

          <button
            onClick={toggleTheme}
            className={`w-8 h-8 rounded-xl flex items-center justify-center border transition ${
              isDark
                ? "border-slate-800 bg-[#111827] text-amber-300 hover:bg-slate-800"
                : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-white"
            }`}
            title="Toggle Dark/Light Mode"
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <div
            className={`flex items-center space-x-1.5 px-2.5 py-1.5 rounded-xl border text-[11px] font-mono font-semibold ${
              backendStatus === "online"
                ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/30"
                : backendStatus === "checking"
                ? "bg-amber-500/10 text-amber-500 border-amber-500/30"
                : "bg-rose-500/10 text-rose-500 border-rose-500/30"
            }`}
          >
            {backendStatus === "online" ? (
              <CheckCircle2 className="w-3.5 h-3.5" />
            ) : (
              <span className="w-2 h-2 rounded-full bg-current animate-pulse" />
            )}
            <span>{backendStatus === "online" ? "API Online" : backendStatus === "checking" ? "Checking..." : "Offline"}</span>
          </div>
        </div>
      </div>
    </header>
  );
}
