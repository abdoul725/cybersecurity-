import React, { useEffect, useState } from 'react';
import {
  ShieldAlert,
  AlertTriangle,
  Clock,
  CheckCircle2,
  Plus,
  Users,
  Eye,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type {
  Incident,
  IncidentStatus,
  Profile,
  SeverityLevel,
  SocOverview,
} from '../types';

interface SocWorkbenchPageProps {
  onOpenIncident: (id: string) => void;
}

const STATUSES: IncidentStatus[] = [
  'Submitted',
  'Triaged',
  'Investigating',
  'Contained',
  'Resolved',
  'Closed',
];

const SEVERITIES: SeverityLevel[] = ['Critical', 'High', 'Medium', 'Low'];

export const SocWorkbenchPage: React.FC<SocWorkbenchPageProps> = ({ onOpenIncident }) => {
  const { apiFetch, profile } = useAuth();
  const [overview, setOverview] = useState<SocOverview | null>(null);
  const [users, setUsers] = useState<Profile[]>([]);
  const [activeTab, setActiveTab] = useState<'queue' | 'advisories' | 'roles'>('queue');
  const [selectedIncident, setSelectedIncident] = useState<Incident | null>(null);

  // Triage drawer / editor state
  const [editAnalystId, setEditAnalystId] = useState('');
  const [editSeverity, setEditSeverity] = useState<SeverityLevel>('High');
  const [editStatus, setEditStatus] = useState<IncidentStatus>('Triaged');
  const [editResolution, setEditResolution] = useState('');

  // Advisory form state
  const [advTitle, setAdvTitle] = useState('');
  const [advSeverity, setAdvSeverity] = useState<SeverityLevel>('High');
  const [advSummary, setAdvSummary] = useState('');
  const [advAction, setAdvAction] = useState('');

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const isAdmin = profile?.role === 'admin';

  const loadSocData = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch('/api/soc/overview');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load SOC workbench.');
      setOverview(data);

      if (isAdmin) {
        const uRes = await apiFetch('/api/admin/users');
        if (uRes.ok) {
          const uData = await uRes.json();
          setUsers(uData.users ?? []);
        }
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to load SOC data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSocData();
  }, []);

  const openTriageEditor = (inc: Incident) => {
    setSelectedIncident(inc);
    setEditAnalystId(inc.assignedAnalystId ?? '');
    setEditSeverity(inc.severity);
    setEditStatus(inc.status);
    setEditResolution(inc.resolutionSummary ?? '');
    setNotice(null);
    setError(null);
  };

  const handleSaveTriage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedIncident) return;
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const res = await apiFetch(`/api/soc/incidents/${selectedIncident.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          assignedAnalystId: editAnalystId || null,
          severity: editSeverity,
          status: editStatus,
          resolutionSummary: editResolution,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Update failed.');

      setNotice(`Updated ${selectedIncident.trackingCode} (${editStatus} · ${editSeverity}).`);
      setSelectedIncident(null);
      await loadSocData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Update failed.');
    } finally {
      setSaving(false);
    }
  };

  const handlePublishAdvisory = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const res = await apiFetch('/api/soc/advisories', {
        method: 'POST',
        body: JSON.stringify({
          title: advTitle,
          severity: advSeverity,
          summary: advSummary,
          recommendedAction: advAction,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to publish advisory.');

      setNotice(`Campus security advisory "${data.advisory.title}" published.`);
      setAdvTitle('');
      setAdvSummary('');
      setAdvAction('');
      await loadSocData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Advisory creation failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleRoleChange = async (userId: string, nextRole: string) => {
    setError(null);
    setNotice(null);
    try {
      const res = await apiFetch(`/api/admin/users/${userId}/role`, {
        method: 'PATCH',
        body: JSON.stringify({ role: nextRole }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Role update failed.');

      setUsers((prev) => prev.map((u) => (u.id === userId ? data.user : u)));
      setNotice(`Updated role for ${data.user.fullName} to ${data.user.role}.`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Role update failed.');
    }
  };

  if (loading && !overview) {
    return (
      <div className="rounded-xl bg-[#1E293B] border border-[#334155] p-8 text-sm text-slate-400">
        Loading FUD-CSIRT SOC workbench...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-50 tracking-tight">
            SOC / CSIRT Analyst Workbench
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Triage campus threats, assign ICT analysts, advance containment status, and publish FUD advisories.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-lg bg-[#1E293B] border border-[#334155] w-fit">
          <button
            type="button"
            onClick={() => setActiveTab('queue')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap ${
              activeTab === 'queue'
                ? 'bg-[#38BDF8] text-[#0F172A] font-semibold'
                : 'text-slate-300'
            }`}
          >
            Incident Queue
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('advisories')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap ${
              activeTab === 'advisories'
                ? 'bg-[#38BDF8] text-[#0F172A] font-semibold'
                : 'text-slate-300'
            }`}
          >
            Security Advisories
          </button>
          {isAdmin && (
            <button
              type="button"
              onClick={() => setActiveTab('roles')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap ${
                activeTab === 'roles'
                  ? 'bg-[#38BDF8] text-[#0F172A] font-semibold'
                  : 'text-slate-300'
              }`}
            >
              User Roles
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="rounded-lg bg-[#EF4444]/10 border border-[#EF4444]/40 px-4 py-3 text-sm text-red-200">
          {error}
        </div>
      )}

      {notice && (
        <div className="rounded-lg bg-[#10B981]/10 border border-[#10B981]/40 px-4 py-3 text-sm text-emerald-200 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* KPI Cards */}
      {overview && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-xl bg-[#1E293B] border border-[#334155] p-5">
            <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
              <span>Open Incidents</span>
              <AlertTriangle className="w-4 h-4 text-[#F59E0B]" />
            </div>
            <div className="font-mono-code text-3xl font-bold text-[#F59E0B] tabular-nums">
              {overview.kpis.openIncidents}
            </div>
            <div className="text-xs text-slate-400 mt-1">Awaiting resolution</div>
          </div>

          <div className="rounded-xl bg-[#1E293B] border border-[#334155] p-5">
            <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
              <span>Critical / High Active</span>
              <ShieldAlert className="w-4 h-4 text-[#EF4444]" />
            </div>
            <div className="font-mono-code text-3xl font-bold text-[#EF4444] tabular-nums">
              {overview.kpis.criticalHighActive}
            </div>
            <div className="text-xs text-slate-400 mt-1">Priority containment</div>
          </div>

          <div className="rounded-xl bg-[#1E293B] border border-[#334155] p-5">
            <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
              <span>Avg Resolution Time</span>
              <Clock className="w-4 h-4 text-[#10B981]" />
            </div>
            <div className="font-mono-code text-3xl font-bold text-[#10B981] tabular-nums">
              {overview.kpis.avgResolveHours}h
            </div>
            <div className="text-xs text-slate-400 mt-1">Mean time to resolve</div>
          </div>

          <div className="rounded-xl bg-[#1E293B] border border-[#334155] p-5">
            <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
              <span>Total Reports</span>
              <Users className="w-4 h-4 text-[#38BDF8]" />
            </div>
            <div className="font-mono-code text-3xl font-bold text-slate-50 tabular-nums">
              {overview.kpis.totalReports}
            </div>
            <div className="text-xs text-slate-400 mt-1">Campus incident log</div>
          </div>
        </div>
      )}

      {/* TAB 1: Incident Queue + Quick Triage Panel */}
      {activeTab === 'queue' && overview && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className={selectedIncident ? 'lg:col-span-8' : 'lg:col-span-12'}>
            <div className="rounded-xl bg-[#1E293B] border border-[#334155] overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-[#334155] text-xs text-slate-400">
                      <th className="py-3 px-4 font-medium">ID</th>
                      <th className="py-3 px-4 font-medium">Incident</th>
                      <th className="py-3 px-4 font-medium">Severity</th>
                      <th className="py-3 px-4 font-medium">Status</th>
                      <th className="py-3 px-4 font-medium">Analyst</th>
                      <th className="py-3 px-4 font-medium text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#334155]/70">
                    {overview.incidents.map((inc) => (
                      <tr key={inc.id} className="hover:bg-[#0F172A]/40">
                        <td className="py-3 px-4 font-mono-code text-xs text-[#38BDF8] whitespace-nowrap">
                          {inc.trackingCode}
                        </td>
                        <td className="py-3 px-4 max-w-xs">
                          <div className="font-medium text-slate-100 truncate">{inc.title}</div>
                          <div className="text-xs text-slate-400 truncate">
                            {inc.reporter?.fullName} · {inc.campusLocation}
                          </div>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap text-xs font-semibold">
                          <span
                            className={
                              inc.severity === 'Critical' || inc.severity === 'High'
                                ? 'text-[#EF4444]'
                                : inc.severity === 'Medium'
                                ? 'text-[#F59E0B]'
                                : 'text-[#10B981]'
                            }
                          >
                            {inc.severity}
                          </span>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap text-xs text-slate-200">
                          {inc.status}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap text-xs text-slate-300">
                          {inc.assignedAnalyst?.fullName ?? 'Unassigned'}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap space-x-2">
                          <button
                            type="button"
                            onClick={() => openTriageEditor(inc)}
                            className="px-2.5 py-1 rounded bg-[#0F172A] border border-[#334155] hover:border-[#38BDF8] text-xs font-medium text-slate-200"
                          >
                            Triage
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenIncident(inc.id)}
                            aria-label={`Open ${inc.trackingCode} timeline`}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#38BDF8]/15 text-[#38BDF8] text-xs font-medium hover:bg-[#38BDF8]/25"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Timeline</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {selectedIncident && (
            <form
              onSubmit={handleSaveTriage}
              className="lg:col-span-4 rounded-xl bg-[#1E293B] border border-[#38BDF8]/50 p-5 space-y-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-mono-code text-xs text-[#38BDF8]">
                    {selectedIncident.trackingCode}
                  </div>
                  <h2 className="text-base font-semibold text-slate-50 mt-0.5">
                    Quick Triage & Assignment
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedIncident(null)}
                  className="text-xs text-slate-400 hover:text-slate-200"
                >
                  Close
                </button>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Assign Analyst
                </label>
                <select
                  value={editAnalystId}
                  onChange={(e) => setEditAnalystId(e.target.value)}
                  className="w-full rounded-lg bg-[#0F172A] border border-[#334155] px-3 py-2 text-sm text-slate-100"
                >
                  <option value="">Unassigned</option>
                  {overview.analysts.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.fullName} ({a.role})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Severity
                  </label>
                  <select
                    value={editSeverity}
                    onChange={(e) => setEditSeverity(e.target.value as SeverityLevel)}
                    className="w-full rounded-lg bg-[#0F172A] border border-[#334155] px-3 py-2 text-sm text-slate-100"
                  >
                    {SEVERITIES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Status
                  </label>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value as IncidentStatus)}
                    className="w-full rounded-lg bg-[#0F172A] border border-[#334155] px-3 py-2 text-sm text-slate-100"
                  >
                    {STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Resolution Summary (required when Resolved/Closed)
                </label>
                <textarea
                  rows={3}
                  value={editResolution}
                  onChange={(e) => setEditResolution(e.target.value)}
                  placeholder="Summarize containment and remediation steps..."
                  className="w-full rounded-lg bg-[#0F172A] border border-[#334155] px-3 py-2 text-sm text-slate-100"
                />
              </div>

              <button
                type="submit"
                disabled={saving}
                className="w-full py-2.5 px-4 rounded-lg bg-[#38BDF8] text-[#0F172A] text-sm font-semibold hover:bg-[#7DD3FC] disabled:opacity-60"
              >
                {saving ? 'Saving...' : 'Save Triage Update'}
              </button>
            </form>
          )}
        </div>
      )}

      {/* TAB 2: Campus Security Advisories */}
      {activeTab === 'advisories' && overview && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handlePublishAdvisory}
            className="lg:col-span-5 rounded-xl bg-[#1E293B] border border-[#334155] p-6 space-y-4"
          >
            <h2 className="text-base font-semibold text-slate-50">
              Publish Campus Security Advisory
            </h2>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Advisory Title
              </label>
              <input
                type="text"
                required
                value={advTitle}
                onChange={(e) => setAdvTitle(e.target.value)}
                placeholder="e.g., Phishing Alert Targeting FUD Staff Payroll Accounts"
                className="w-full rounded-lg bg-[#0F172A] border border-[#334155] px-3 py-2 text-sm text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Severity</label>
              <select
                value={advSeverity}
                onChange={(e) => setAdvSeverity(e.target.value as SeverityLevel)}
                className="w-full rounded-lg bg-[#0F172A] border border-[#334155] px-3 py-2 text-sm text-slate-100"
              >
                {SEVERITIES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Summary</label>
              <textarea
                rows={3}
                required
                value={advSummary}
                onChange={(e) => setAdvSummary(e.target.value)}
                placeholder="Describe the observed threat..."
                className="w-full rounded-lg bg-[#0F172A] border border-[#334155] px-3 py-2 text-sm text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Recommended Action
              </label>
              <textarea
                rows={2}
                required
                value={advAction}
                onChange={(e) => setAdvAction(e.target.value)}
                placeholder="Steps students and staff should take immediately..."
                className="w-full rounded-lg bg-[#0F172A] border border-[#334155] px-3 py-2 text-sm text-slate-100"
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#38BDF8] text-[#0F172A] text-sm font-semibold hover:bg-[#7DD3FC] disabled:opacity-60"
            >
              <Plus className="w-4 h-4" />
              <span>{saving ? 'Publishing...' : 'Publish Advisory'}</span>
            </button>
          </form>

          <div className="lg:col-span-7 space-y-3">
            {overview.advisories.map((adv) => (
              <div
                key={adv.id}
                className="rounded-xl bg-[#1E293B] border border-[#334155] p-5 space-y-2"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span
                    className={`font-semibold ${
                      adv.severity === 'Critical' || adv.severity === 'High'
                        ? 'text-[#EF4444]'
                        : 'text-[#F59E0B]'
                    }`}
                  >
                    {adv.severity} Advisory
                  </span>
                  <span className="font-mono-code text-slate-400 tabular-nums">
                    {new Date(adv.publishedAt).toLocaleDateString()}
                  </span>
                </div>
                <h3 className="text-base font-semibold text-slate-100">{adv.title}</h3>
                <p className="text-sm text-slate-300">{adv.summary}</p>
                <p className="text-xs text-[#10B981]">Action: {adv.recommendedAction}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: User Role Management (Admin Only) */}
      {activeTab === 'roles' && isAdmin && (
        <div className="rounded-xl bg-[#1E293B] border border-[#334155] overflow-hidden">
          <div className="px-6 py-4 border-b border-[#334155]">
            <h2 className="text-base font-semibold text-slate-50">
              FUD Portal User & Role Management
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Assign Reporter, SOC Analyst, or Administrator permissions.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#334155] text-xs text-slate-400">
                  <th className="py-3 px-6 font-medium">Name & Email</th>
                  <th className="py-3 px-6 font-medium">Affiliation</th>
                  <th className="py-3 px-6 font-medium">Faculty / Unit</th>
                  <th className="py-3 px-6 font-medium text-right">Role</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#334155]/70">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-[#0F172A]/40">
                    <td className="py-3 px-6">
                      <div className="font-medium text-slate-100">{u.fullName}</div>
                      <div className="font-mono-code text-xs text-slate-400">{u.email}</div>
                    </td>
                    <td className="py-3 px-6 text-xs text-slate-300">
                      {u.affiliation}
                      {u.staffOrRegNo ? ` · ${u.staffOrRegNo}` : ''}
                    </td>
                    <td className="py-3 px-6 text-xs text-slate-400">
                      {u.departmentOrFaculty}
                    </td>
                    <td className="py-3 px-6 text-right">
                      <select
                        value={u.role}
                        disabled={u.id === profile?.id}
                        onChange={(e) => handleRoleChange(u.id, e.target.value)}
                        aria-label={`Role for ${u.fullName}`}
                        className="rounded-lg bg-[#0F172A] border border-[#334155] px-2.5 py-1.5 text-xs text-slate-100 disabled:opacity-50"
                      >
                        <option value="reporter">reporter</option>
                        <option value="analyst">analyst</option>
                        <option value="admin">admin</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
