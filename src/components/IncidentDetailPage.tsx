import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ShieldAlert,
  AlertTriangle,
  ShieldCheck,
  Clock,
  Lock,
  Send,
  CheckCircle2,
  Printer,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { Incident, IncidentStatus, IncidentUpdate } from '../types';

interface IncidentDetailPageProps {
  incidentId: string;
  onBack: () => void;
}

const STATUS_PIPELINE: IncidentStatus[] = [
  'Submitted',
  'Triaged',
  'Investigating',
  'Contained',
  'Resolved',
  'Closed',
];

export const IncidentDetailPage: React.FC<IncidentDetailPageProps> = ({
  incidentId,
  onBack,
}) => {
  const { apiFetch, profile } = useAuth();
  const [incident, setIncident] = useState<Incident | null>(null);
  const [updates, setUpdates] = useState<IncidentUpdate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [message, setMessage] = useState('');
  const [updateType, setUpdateType] = useState<
    'Investigation Note' | 'Containment Action' | 'Status Change' | 'Resolution'
  >('Investigation Note');
  const [isInternalOnly, setIsInternalOnly] = useState(false);
  const [posting, setPosting] = useState(false);

  const isSoc = profile?.role === 'analyst' || profile?.role === 'admin';

  const loadDetail = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch(`/api/incidents/${incidentId}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load incident.');
      setIncident(data.incident);
      setUpdates(data.updates ?? []);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to load incident.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDetail();
  }, [incidentId]);

  const handlePostUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim() || posting) return;
    setPosting(true);
    setError(null);
    try {
      const res = await apiFetch(`/api/incidents/${incidentId}/updates`, {
        method: 'POST',
        body: JSON.stringify({
          message,
          updateType: isSoc ? updateType : 'Investigation Note',
          isInternalOnly: isSoc ? isInternalOnly : false,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to post update.');
      setUpdates((prev) => [...prev, data.update]);
      setMessage('');
      setIsInternalOnly(false);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to post update.');
    } finally {
      setPosting(false);
    }
  };

  if (loading) {
    return (
      <div className="rounded-xl bg-[#1E293B] border border-[#334155] p-8 text-sm text-slate-400">
        Loading incident dossier...
      </div>
    );
  }

  if (error && !incident) {
    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm text-slate-300 hover:text-[#38BDF8]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to incidents</span>
        </button>
        <div className="rounded-xl bg-[#EF4444]/10 border border-[#EF4444]/40 p-6 text-sm text-red-200">
          {error}
        </div>
      </div>
    );
  }

  if (!incident) return null;

  const activeStageIndex = STATUS_PIPELINE.indexOf(incident.status);

  const handlePrintCaseSummary = () => {
    window.print();
  };

  return (
    <>
      <div className="space-y-6 max-w-5xl print:hidden">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 text-sm font-medium text-slate-300 hover:text-[#38BDF8]"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to incidents</span>
          </button>

          <button
            type="button"
            onClick={handlePrintCaseSummary}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#1E293B] border border-[#334155] hover:border-[#38BDF8] text-xs font-semibold text-slate-100 hover:text-[#38BDF8] transition-colors whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print Case Summary</span>
          </button>
        </div>

      {/* Main Incident Summary Card */}
      <section className="rounded-xl bg-[#1E293B] border border-[#334155] p-6 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#334155] pb-5">
          <div className="space-y-1.5">
            <div className="font-mono-code text-sm font-bold text-[#38BDF8]">
              {incident.trackingCode}
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-50 tracking-tight">
              {incident.title}
            </h1>
            <div className="text-xs text-slate-400">
              {incident.category} · {incident.affectedSystem} · {incident.campusLocation}
            </div>
          </div>

          <div className="flex items-center gap-4">
            {incident.severity === 'Critical' || incident.severity === 'High' ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#EF4444]">
                <ShieldAlert className="w-4 h-4" />
                <span>{incident.severity} Severity</span>
              </span>
            ) : incident.severity === 'Medium' ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F59E0B]">
                <AlertTriangle className="w-4 h-4" />
                <span>{incident.severity} Severity</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#10B981]">
                <ShieldCheck className="w-4 h-4" />
                <span>{incident.severity} Severity</span>
              </span>
            )}
          </div>
        </div>

        {/* Status Pipeline Stepper */}
        <div>
          <div className="text-xs font-medium text-slate-400 mb-2.5">
            Response Lifecycle Stage
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-6 gap-2">
            {STATUS_PIPELINE.map((stage, idx) => {
              const reached = idx <= activeStageIndex;
              const current = stage === incident.status;
              return (
                <div
                  key={stage}
                  className={`rounded-lg px-3 py-2 border text-xs font-medium text-center ${
                    current
                      ? 'bg-[#38BDF8]/20 border-[#38BDF8] text-[#38BDF8] font-semibold'
                      : reached
                      ? 'bg-[#10B981]/10 border-[#10B981]/40 text-emerald-300'
                      : 'bg-[#0F172A] border-[#334155] text-slate-500'
                  }`}
                >
                  {stage}
                </div>
              );
            })}
          </div>
        </div>

        {/* Metadata + Description */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="rounded-lg bg-[#0F172A] border border-[#334155] p-3.5">
            <div className="text-slate-400">Reported By</div>
            <div className="text-slate-100 font-semibold mt-1">
              {incident.reporter?.fullName ?? 'FUD User'}
            </div>
            <div className="text-slate-400 mt-0.5">
              {incident.reporter?.affiliation} · {incident.reporter?.departmentOrFaculty}
            </div>
          </div>

          <div className="rounded-lg bg-[#0F172A] border border-[#334155] p-3.5">
            <div className="text-slate-400">Assigned SOC Analyst</div>
            <div className="text-slate-100 font-semibold mt-1">
              {incident.assignedAnalyst?.fullName ?? 'Pending Assignment'}
            </div>
            <div className="text-slate-400 mt-0.5">
              {incident.assignedAnalyst?.departmentOrFaculty ?? 'ICT Directorate Triage Queue'}
            </div>
          </div>

          <div className="rounded-lg bg-[#0F172A] border border-[#334155] p-3.5">
            <div className="text-slate-400">Submitted / Last Updated</div>
            <div className="font-mono-code text-slate-100 mt-1 tabular-nums">
              {new Date(incident.createdAt).toLocaleString()}
            </div>
            <div className="font-mono-code text-slate-400 mt-0.5 tabular-nums">
              Updated {new Date(incident.updatedAt).toLocaleString()}
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <h2 className="text-sm font-semibold text-slate-100">Incident Description</h2>
          <p className="text-sm text-slate-300 leading-relaxed whitespace-pre-line">
            {incident.description}
          </p>
        </div>

        {incident.iocNotes && (
          <div className="rounded-lg bg-[#0F172A] border border-[#334155] p-4 space-y-1.5">
            <div className="text-xs font-semibold text-amber-300">
              Indicators of Compromise (IOCs)
            </div>
            <div className="font-mono-code text-xs text-slate-200 whitespace-pre-line break-all">
              {incident.iocNotes}
            </div>
          </div>
        )}

        {incident.resolutionSummary && (
          <div className="rounded-lg bg-[#10B981]/10 border border-[#10B981]/40 p-4 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#10B981]">
              <CheckCircle2 className="w-4 h-4" />
              <span>Resolution Summary</span>
            </div>
            <p className="text-sm text-slate-200 leading-relaxed">
              {incident.resolutionSummary}
            </p>
          </div>
        )}
      </section>

      {/* Incident Timeline & Follow-Up Form */}
      <section className="rounded-xl bg-[#1E293B] border border-[#334155] p-6 space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-50">Incident Activity Timeline</h2>
          <span className="text-xs text-slate-400 tabular-nums">{updates.length} entries</span>
        </div>

        <div className="space-y-3">
          {updates.map((u) => (
            <div
              key={u.id}
              className={`rounded-xl p-4 border ${
                u.isInternalOnly
                  ? 'bg-amber-950/20 border-[#F59E0B]/40'
                  : 'bg-[#0F172A] border-[#334155]'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                <div className="flex items-center gap-2.5 text-xs">
                  <span className="font-semibold text-[#38BDF8]">{u.updateType}</span>
                  <span className="text-slate-400">·</span>
                  <span className="text-slate-200 font-medium">
                    {u.actor?.fullName ?? 'FUD User'}
                  </span>
                  {u.isInternalOnly && (
                    <span className="inline-flex items-center gap-1 text-[#F59E0B] font-semibold">
                      <Lock className="w-3 h-3" />
                      <span>Internal Only</span>
                    </span>
                  )}
                </div>
                <span className="inline-flex items-center gap-1 font-mono-code text-xs text-slate-500 tabular-nums">
                  <Clock className="w-3 h-3" />
                  {new Date(u.createdAt).toLocaleString()}
                </span>
              </div>
              <p className="text-sm text-slate-200 leading-relaxed">{u.message}</p>
            </div>
          ))}
        </div>

        {error && (
          <div className="rounded-lg bg-[#EF4444]/10 border border-[#EF4444]/40 px-4 py-3 text-sm text-red-200">
            {error}
          </div>
        )}

        <form onSubmit={handlePostUpdate} className="pt-4 border-t border-[#334155] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label htmlFor="follow-up-msg" className="text-sm font-semibold text-slate-100">
              {isSoc ? 'Post Analyst / Containment Update' : 'Add Follow-Up Context'}
            </label>

            {isSoc && (
              <div className="flex flex-wrap items-center gap-3">
                <select
                  value={updateType}
                  onChange={(e) => setUpdateType(e.target.value as typeof updateType)}
                  className="rounded-lg bg-[#0F172A] border border-[#334155] px-3 py-1.5 text-xs text-slate-100"
                >
                  <option value="Investigation Note">Investigation Note</option>
                  <option value="Containment Action">Containment Action</option>
                  <option value="Status Change">Status Change</option>
                  <option value="Resolution">Resolution</option>
                </select>

                <label className="inline-flex items-center gap-2 text-xs text-amber-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isInternalOnly}
                    onChange={(e) => setIsInternalOnly(e.target.checked)}
                    className="accent-[#F59E0B]"
                  />
                  <span>Internal Only (hide from reporter)</span>
                </label>
              </div>
            )}
          </div>

          <textarea
            id="follow-up-msg"
            rows={3}
            required
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder={
              isSoc
                ? 'Document triage findings, containment actions, or internal analyst notes...'
                : 'Add additional details, screenshots description, or new suspicious activity...'
            }
            className="w-full rounded-lg bg-[#0F172A] border border-[#334155] px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-[#38BDF8]"
          />

          <button
            type="submit"
            disabled={posting}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#38BDF8] text-[#0F172A] text-xs font-semibold hover:bg-[#7DD3FC] disabled:opacity-60"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{posting ? 'Posting...' : 'Post Update'}</span>
          </button>
        </form>
      </section>
      </div>

      {/* Institutional Printable / PDF Case Summary Sheet */}
      <article
        id="incident-case-sheet"
        className="hidden print:block bg-white text-slate-900 space-y-5 text-sm leading-relaxed"
      >
        <header className="border-b-2 border-slate-900 pb-4 flex items-start justify-between gap-6">
          <div>
            <div className="text-xs font-bold tracking-wider uppercase text-slate-600">
              Federal University Dutse · ICT Directorate
            </div>
            <h1 className="text-xl font-bold text-slate-950 mt-0.5">
              FUD-CSIRT Incident Case Summary
            </h1>
            <div className="text-xs text-slate-600 mt-1">
              Computer Security Incident Response & Management Record
            </div>
          </div>
          <div className="text-right shrink-0">
            <div className="text-xs uppercase tracking-wide text-slate-500">Tracking Code</div>
            <div className="font-mono-code text-base font-bold text-slate-950">
              {incident.trackingCode}
            </div>
            <div className="text-xs text-slate-500 mt-0.5 tabular-nums">
              Generated {new Date().toLocaleString()}
            </div>
          </div>
        </header>

        <section className="grid grid-cols-2 gap-3 text-xs">
          <div className="border border-slate-300 rounded p-3">
            <div className="text-slate-500 uppercase tracking-wide font-semibold">Category</div>
            <div className="text-slate-950 font-semibold mt-1">{incident.category}</div>
          </div>

          <div className="border border-slate-300 rounded p-3">
            <div className="text-slate-500 uppercase tracking-wide font-semibold">
              Severity & Current Status
            </div>
            <div className="text-slate-950 font-semibold mt-1">
              {incident.severity} Severity · {incident.status}
            </div>
          </div>

          <div className="border border-slate-300 rounded p-3">
            <div className="text-slate-500 uppercase tracking-wide font-semibold">
              FUD Affiliation & Department
            </div>
            <div className="text-slate-950 font-semibold mt-1">
              {incident.reporter?.fullName ?? 'FUD User'}
              {incident.reporter?.staffOrRegNo ? ` (${incident.reporter.staffOrRegNo})` : ''}
            </div>
            <div className="text-slate-700 mt-0.5">
              {incident.reporter?.affiliation ?? 'University Member'} ·{' '}
              {incident.reporter?.departmentOrFaculty ?? 'Federal University Dutse'}
            </div>
          </div>

          <div className="border border-slate-300 rounded p-3">
            <div className="text-slate-500 uppercase tracking-wide font-semibold">
              Affected System & Campus Location
            </div>
            <div className="text-slate-950 font-semibold mt-1">{incident.affectedSystem}</div>
            <div className="text-slate-700 mt-0.5">{incident.campusLocation}</div>
          </div>

          <div className="border border-slate-300 rounded p-3">
            <div className="text-slate-500 uppercase tracking-wide font-semibold">
              Assigned CSIRT Analyst
            </div>
            <div className="text-slate-950 font-semibold mt-1">
              {incident.assignedAnalyst?.fullName ?? 'Pending Assignment'}
            </div>
            <div className="text-slate-700 mt-0.5">
              {incident.assignedAnalyst?.departmentOrFaculty ?? 'ICT Directorate Triage Queue'}
            </div>
          </div>

          <div className="border border-slate-300 rounded p-3">
            <div className="text-slate-500 uppercase tracking-wide font-semibold">
              Incident Timestamps
            </div>
            <div className="font-mono-code text-slate-900 mt-1 tabular-nums">
              Submitted: {new Date(incident.createdAt).toLocaleString()}
            </div>
            <div className="font-mono-code text-slate-700 mt-0.5 tabular-nums">
              Updated: {new Date(incident.updatedAt).toLocaleString()}
            </div>
          </div>
        </section>

        <section className="border border-slate-300 rounded p-4 space-y-2">
          <div className="text-xs font-bold uppercase tracking-wide text-slate-600">
            Incident Subject & Narrative
          </div>
          <h2 className="text-base font-bold text-slate-950">{incident.title}</h2>
          <p className="text-xs text-slate-800 whitespace-pre-line">{incident.description}</p>
          {incident.iocNotes && (
            <div className="pt-2 mt-2 border-t border-slate-200">
              <div className="text-xs font-semibold text-slate-700">
                Indicators of Compromise (IOCs)
              </div>
              <div className="font-mono-code text-xs text-slate-900 mt-1 whitespace-pre-line break-all">
                {incident.iocNotes}
              </div>
            </div>
          )}
        </section>

        <section className="space-y-2">
          <div className="flex items-center justify-between border-b border-slate-300 pb-1">
            <h2 className="text-xs font-bold uppercase tracking-wide text-slate-700">
              Timeline of Actions
            </h2>
            <span className="text-xs text-slate-600 tabular-nums">{updates.length} recorded actions</span>
          </div>
          <div className="divide-y divide-slate-200 border border-slate-300 rounded">
            {updates.map((u) => (
              <div key={u.id} className="p-3 space-y-1 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <div className="font-semibold text-slate-900">
                    {u.updateType} · {u.actor?.fullName ?? 'FUD User'}
                    {u.isInternalOnly ? ' [INTERNAL SOC NOTE]' : ''}
                  </div>
                  <div className="font-mono-code text-slate-600 tabular-nums">
                    {new Date(u.createdAt).toLocaleString()}
                  </div>
                </div>
                <p className="text-slate-800">{u.message}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="border border-slate-300 rounded p-4 space-y-1">
          <div className="text-xs font-bold uppercase tracking-wide text-slate-700">
            Resolution Notes
          </div>
          <p className="text-xs text-slate-900">
            {incident.resolutionSummary
              ? incident.resolutionSummary
              : 'Pending final resolution — investigation or containment actions remain in progress.'}
          </p>
        </section>

        <footer className="border-t border-slate-300 pt-3 flex items-center justify-between text-[11px] text-slate-600">
          <span>FUD-CSIRT Portal · Federal University Dutse</span>
          <span>Case Reference: {incident.trackingCode}</span>
        </footer>
      </article>
    </>
  );
};
