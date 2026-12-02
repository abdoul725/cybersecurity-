import React, { useEffect, useState } from 'react';
import {
  Search,
  ShieldAlert,
  AlertTriangle,
  ShieldCheck,
  ArrowRight,
  Plus,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { Incident, IncidentStatus, SeverityLevel } from '../types';

interface IncidentsListPageProps {
  onSelectIncident: (id: string) => void;
  onReportNew: () => void;
}

const CATEGORIES = [
  'All Categories',
  'Phishing & Credential Theft',
  'Account Compromise (Portal/Email/LMS)',
  'Malware / Ransomware',
  'Campus Network & Wi-Fi Anomaly',
  'Unauthorized Access / Data Exposure',
  'Website Defacement / Service Disruption',
];

const STATUS_OPTIONS: Array<'All' | IncidentStatus> = [
  'All',
  'Submitted',
  'Triaged',
  'Investigating',
  'Contained',
  'Resolved',
  'Closed',
];

function SeverityIndicator({ severity }: { severity: SeverityLevel }) {
  if (severity === 'Critical' || severity === 'High') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#EF4444]">
        <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
        <span>{severity}</span>
      </span>
    );
  }
  if (severity === 'Medium') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F59E0B]">
        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
        <span>{severity}</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#10B981]">
      <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
      <span>{severity}</span>
    </span>
  );
}

export const IncidentsListPage: React.FC<IncidentsListPageProps> = ({
  onSelectIncident,
  onReportNew,
}) => {
  const { apiFetch, profile } = useAuth();
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All Categories');
  const [statusFilter, setStatusFilter] = useState<'All' | IncidentStatus>('All');

  useEffect(() => {
    setLoading(true);
    apiFetch('/api/incidents')
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to load incidents.');
        setIncidents(data.incidents ?? []);
      })
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : 'Unable to load incidents.');
      })
      .finally(() => setLoading(false));
  }, [apiFetch]);

  const filtered = incidents.filter((inc) => {
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      inc.trackingCode.toLowerCase().includes(q) ||
      inc.title.toLowerCase().includes(q) ||
      inc.affectedSystem.toLowerCase().includes(q) ||
      inc.campusLocation.toLowerCase().includes(q);
    const matchesCategory =
      categoryFilter === 'All Categories' || inc.category === categoryFilter;
    const matchesStatus = statusFilter === 'All' || inc.status === statusFilter;
    return matchesSearch && matchesCategory && matchesStatus;
  });

  const isSoc = profile?.role === 'analyst' || profile?.role === 'admin';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-50 tracking-tight">
            {isSoc ? 'Campus Incident Registry' : 'My Submitted Incidents'}
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            {isSoc
              ? 'All incident reports submitted across Federal University Dutse.'
              : 'Track status progression, analyst updates, and follow-up details on your reports.'}
          </p>
        </div>

        <button
          type="button"
          onClick={onReportNew}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#38BDF8] text-[#0F172A] text-sm font-semibold hover:bg-[#7DD3FC] whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>New Incident Report</span>
        </button>
      </div>

      {/* Filters Toolbar */}
      <div className="rounded-xl bg-[#1E293B] border border-[#334155] p-4 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-7 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by tracking code (FUD-INC-...), title, or system..."
              className="w-full rounded-lg bg-[#0F172A] border border-[#334155] pl-9 pr-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-[#38BDF8]"
            />
          </div>

          <div className="md:col-span-5">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              aria-label="Filter by category"
              className="w-full rounded-lg bg-[#0F172A] border border-[#334155] px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-[#38BDF8]"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {STATUS_OPTIONS.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                statusFilter === st
                  ? 'bg-[#38BDF8] text-[#0F172A] font-semibold'
                  : 'bg-[#0F172A] border border-[#334155] text-slate-300 hover:border-slate-500'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="rounded-lg bg-[#EF4444]/10 border border-[#EF4444]/40 px-4 py-3 text-sm text-red-200">
          {error}
        </div>
      )}

      {/* Incidents Table */}
      <div className="rounded-xl bg-[#1E293B] border border-[#334155] overflow-hidden">
        {loading ? (
          <div className="p-8 text-sm text-slate-400">Loading incidents...</div>
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <p className="text-sm text-slate-400">
              No incidents match your current search or filter criteria.
            </p>
            <button
              type="button"
              onClick={onReportNew}
              className="px-4 py-2 rounded-lg bg-[#38BDF8] text-[#0F172A] text-xs font-semibold"
            >
              Submit an Incident
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#334155] text-xs text-slate-400">
                  <th className="py-3 px-5 font-medium">Tracking ID</th>
                  <th className="py-3 px-5 font-medium">Title & System</th>
                  <th className="py-3 px-5 font-medium">Severity</th>
                  <th className="py-3 px-5 font-medium">Status</th>
                  <th className="py-3 px-5 font-medium">Updated</th>
                  <th className="py-3 px-5 font-medium text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#334155]/70">
                {filtered.map((inc) => (
                  <tr
                    key={inc.id}
                    onClick={() => onSelectIncident(inc.id)}
                    className="hover:bg-[#0F172A]/50 cursor-pointer transition-colors"
                  >
                    <td className="py-3.5 px-5 font-mono-code text-xs font-semibold text-[#38BDF8] whitespace-nowrap">
                      {inc.trackingCode}
                    </td>
                    <td className="py-3.5 px-5 max-w-md">
                      <div className="font-medium text-slate-100 truncate">{inc.title}</div>
                      <div className="text-xs text-slate-400 truncate mt-0.5">
                        {inc.category} · {inc.affectedSystem} · {inc.campusLocation}
                      </div>
                    </td>
                    <td className="py-3.5 px-5 whitespace-nowrap">
                      <SeverityIndicator severity={inc.severity} />
                    </td>
                    <td className="py-3.5 px-5 whitespace-nowrap text-xs font-medium text-slate-200">
                      {inc.status}
                    </td>
                    <td className="py-3.5 px-5 whitespace-nowrap font-mono-code text-xs text-slate-400 tabular-nums">
                      {new Date(inc.updatedAt).toLocaleDateString()}
                    </td>
                    <td className="py-3.5 px-5 text-right whitespace-nowrap">
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-[#38BDF8]">
                        <span>Open</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
