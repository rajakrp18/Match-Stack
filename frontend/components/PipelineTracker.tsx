"use client";

import React, { useState } from "react";
import {
  Briefcase,
  Clock,
  Star,
  Award,
  Plus,
  FileSpreadsheet,
  ExternalLink,
  Trash2,
} from "lucide-react";
import { AppliedJob } from "@/types/matchstack";

interface PipelineTrackerProps {
  isDark: boolean;
  appliedJobs: AppliedJob[];
  onAddManual: (job: Omit<AppliedJob, "id" | "date">) => void;
  onUpdateStatus: (id: string, status: AppliedJob["status"]) => void;
  onDelete: (id: string) => void;
}

export default function PipelineTracker({
  isDark,
  appliedJobs,
  onAddManual,
  onUpdateStatus,
  onDelete,
}: PipelineTrackerProps) {
  const [filter, setFilter] = useState("all");
  const [showAdd, setShowAdd] = useState(false);
  const [title, setTitle] = useState("");
  const [company, setCompany] = useState("");
  const [url, setUrl] = useState("");
  const [exp, setExp] = useState("0-2 Yrs (Entry / Junior)");
  const [status, setStatus] = useState<AppliedJob["status"]>("Applied");
  const [notes, setNotes] = useState("");

  const cardClass = isDark
    ? "bg-[#111827] border border-slate-800 shadow-lg"
    : "bg-white border border-slate-200 shadow-[0_1px_3px_rgba(15,23,42,0.05)]";
  const inputClass = isDark
    ? "bg-[#090D16] border border-slate-800 text-slate-200 placeholder-slate-500"
    : "bg-slate-50 border border-slate-200 text-slate-900";
  const headingClass = isDark ? "text-white font-bold" : "text-slate-900 font-bold";
  const labelClass = isDark ? "text-slate-400" : "text-slate-600";

  const filtered = appliedJobs.filter((j) =>
    filter === "all" ? true : j.status.toLowerCase() === filter.toLowerCase()
  );

  const exportCsv = () => {
    if (appliedJobs.length === 0) return;
    const headers = ["Company", "Role", "Experience", "Status", "Match Score", "Date", "URL", "Notes"];
    const rows = appliedJobs.map((j) => [
      `"${j.company_name.replace(/"/g, '""')}"`,
      `"${j.title.replace(/"/g, '""')}"`,
      `"${j.experience || "2-5 Yrs (Mid)"}"`,
      `"${j.status}"`,
      `"${j.match_score}%"`,
      `"${j.date}"`,
      `"${j.url}"`,
      `"${(j.notes || "").replace(/"/g, '""')}"`,
    ]);
    const csv = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const link = document.createElement("a");
    link.href = encodeURI(csv);
    link.download = `MatchStack_Tracker_${new Date().toISOString().split("T")[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        {[
          { label: "Total Tracked", val: appliedJobs.length, icon: Briefcase },
          { label: "Applied", val: appliedJobs.filter((j) => j.status === "Applied").length, icon: Clock },
          { label: "Interviews", val: appliedJobs.filter((j) => j.status === "Interview").length, icon: Star },
          { label: "Offers", val: appliedJobs.filter((j) => j.status === "Offer").length, icon: Award },
        ].map(({ label, val, icon: Icon }) => (
          <div key={label} className={`rounded-2xl p-5 flex items-center space-x-4 ${cardClass}`}>
            <div className="w-11 h-11 rounded-xl bg-[#5B91A3]/15 flex items-center justify-center">
              <Icon className="w-5 h-5 text-[#5B91A3]" />
            </div>
            <div>
              <p className={`text-2xl font-black font-mono ${headingClass}`}>{val}</p>
              <p className={`text-xs ${labelClass}`}>{label}</p>
            </div>
          </div>
        ))}
      </div>

      <div className={`rounded-2xl p-6 space-y-4 ${cardClass}`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <h3 className={`text-sm uppercase tracking-wider ${headingClass}`}>
              Applications ({filtered.length})
            </h3>
            <div className={`flex rounded-lg border p-0.5 text-xs font-semibold ${isDark ? "bg-[#0F1724] border-[#2F4A63]" : "bg-slate-100 border-[#D5E2DF]"}`}>
              {["all", "applied", "interview", "offer", "rejected", "saved"].map((st) => (
                <button
                  key={st}
                  onClick={() => setFilter(st)}
                  className={`px-3 py-1 rounded capitalize ${
                    filter === st ? "bg-[#2F4A63] text-[#CFEAE0] font-bold" : labelClass
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={() => setShowAdd(true)}
              className="flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#2F4A63] to-[#5B91A3] text-white text-xs font-bold"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Log Application</span>
            </button>
            {appliedJobs.length > 0 && (
              <button
                onClick={exportCsv}
                className={`flex items-center space-x-1.5 px-4 py-2 rounded-xl border text-xs font-bold ${
                  isDark ? "border-[#2F4A63] text-slate-300" : "border-[#CBDCD7] text-[#131B2B]"
                }`}
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-500" />
                <span>Export CSV</span>
              </button>
            )}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="p-12 text-center border-2 border-dashed border-slate-500/20 rounded-xl space-y-2">
            <Briefcase className={`w-7 h-7 mx-auto ${labelClass}`} />
            <p className={`text-sm font-bold ${headingClass}`}>No Applications in This Filter Yet</p>
            <p className={`text-xs ${labelClass}`}>
              Apply or Save roles from Find Jobs, or log applications manually above.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className={`border-b border-slate-500/20 ${labelClass}`}>
                  <th className="pb-3 font-bold uppercase">Role & Company</th>
                  <th className="pb-3 font-bold uppercase">Experience</th>
                  <th className="pb-3 font-bold uppercase">Match</th>
                  <th className="pb-3 font-bold uppercase">Date</th>
                  <th className="pb-3 font-bold uppercase">Status</th>
                  <th className="pb-3 font-bold uppercase">Notes</th>
                  <th className="pb-3 font-bold uppercase text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-500/15">
                {filtered.map((job) => (
                  <tr key={job.id}>
                    <td className="py-3.5">
                      <p className={`font-bold text-sm ${headingClass}`}>{job.title}</p>
                      <p className={labelClass}>{job.company_name}</p>
                    </td>
                    <td className="py-3.5">
                      <span className="px-2 py-0.5 rounded bg-blue-500/10 text-blue-400 border border-blue-500/20 text-[11px]">
                        {job.experience || "2-5 Yrs (Mid)"}
                      </span>
                    </td>
                    <td className="py-3.5 font-mono font-bold text-[#5B91A3]">{job.match_score}%</td>
                    <td className={`py-3.5 ${labelClass}`}>{job.date}</td>
                    <td className="py-3.5">
                      <select
                        value={job.status}
                        onChange={(e) => onUpdateStatus(job.id, e.target.value as any)}
                        className={`rounded-lg px-2.5 py-1 text-xs font-bold border focus:outline-none ${inputClass}`}
                      >
                        {["Saved", "Applied", "Interview", "Offer", "Rejected"].map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className={`py-3.5 max-w-xs truncate ${labelClass}`}>{job.notes || "—"}</td>
                    <td className="py-3.5 text-right space-x-2">
                      <a
                        href={
                          job.url && job.url !== "#"
                            ? job.url
                            : `https://www.google.com/search?q=${encodeURIComponent(job.company_name + " " + job.title + " careers")}`
                        }
                        target="_blank"
                        rel="noreferrer"
                        className="inline-block p-1.5 rounded-lg border border-slate-500/30 text-[#5B91A3]"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                      <button
                        onClick={() => onDelete(job.id)}
                        className="p-1.5 rounded-lg border border-rose-500/30 text-rose-400"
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

      {showAdd && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!title.trim() || !company.trim()) return;
              onAddManual({
                title: title.trim(),
                company_name: company.trim(),
                match_score: 90,
                url: url.trim() || "#",
                status,
                experience: exp,
                notes: notes.trim(),
              });
              setTitle("");
              setCompany("");
              setUrl("");
              setNotes("");
              setShowAdd(false);
            }}
            className={`w-full max-w-md rounded-2xl p-6 space-y-3 border ${cardClass}`}
          >
            <h3 className={`text-sm uppercase font-bold ${headingClass}`}>Log Job Application</h3>
            <input
              required
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              placeholder="Company Name"
              className={`w-full rounded-xl px-3 py-2 text-xs ${inputClass}`}
            />
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Job Title"
              className={`w-full rounded-xl px-3 py-2 text-xs ${inputClass}`}
            />
            <input
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="Application URL (optional)"
              className={`w-full rounded-xl px-3 py-2 text-xs ${inputClass}`}
            />
            <div className="grid grid-cols-2 gap-2">
              <select value={exp} onChange={(e) => setExp(e.target.value)} className={`rounded-xl px-3 py-2 text-xs ${inputClass}`}>
                <option value="0-2 Yrs (Entry / Junior)">0-2 Yrs (Entry)</option>
                <option value="2-5 Yrs (Mid-Level)">2-5 Yrs (Mid)</option>
                <option value="5+ Yrs (Senior)">5+ Yrs (Senior)</option>
              </select>
              <select value={status} onChange={(e) => setStatus(e.target.value as any)} className={`rounded-xl px-3 py-2 text-xs ${inputClass}`}>
                <option value="Saved">Saved</option>
                <option value="Applied">Applied</option>
                <option value="Interview">Interview</option>
                <option value="Offer">Offer</option>
              </select>
            </div>
            <input
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Notes (optional)"
              className={`w-full rounded-xl px-3 py-2 text-xs ${inputClass}`}
            />
            <div className="flex justify-end space-x-2 pt-2">
              <button type="button" onClick={() => setShowAdd(false)} className={`px-4 py-2 text-xs font-bold ${labelClass}`}>
                Cancel
              </button>
              <button type="submit" className="px-5 py-2 rounded-xl bg-[#2F4A63] text-[#CFEAE0] text-xs font-bold">
                Save Entry
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
