import React, { useState } from 'react';
import {
  ShieldAlert,
  AlertTriangle,
  CheckCircle2,
  Copy,
  Check,
  ArrowRight,
  Info,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { Incident, SeverityLevel } from '../types';

interface ReportIncidentPageProps {
  onViewIncident: (incidentId: string) => void;
}

const CATEGORIES = [
  'Phishing & Credential Theft',
  'Account Compromise (Portal/Email/LMS)',
  'Malware / Ransomware',
  'Campus Network & Wi-Fi Anomaly',
  'Unauthorized Access / Data Exposure',
  'Website Defacement / Service Disruption',
];

const AFFECTED_SYSTEMS = [
  'FUD Student/Staff Portal',
  'Campus Wi-Fi',
  'Departmental PC / Lab',
  'Official Email',
  'LMS / E-Learning Platform',
  'University Website / Microsite',
];

const CAMPUS_LOCATIONS = [
  'Main Campus - Dutse',
  'Computer Lab / ICT Centre',
  'University Library',
  'Faculty / Departmental Office',
  'Student Hostel',
  'Off-Campus / Remote',
];

const SEVERITY_GUIDANCE: Record<SeverityLevel, string> = {
  Critical:
    'Active ransomware, compromised admin credentials, live portal outage/defacement, or widespread credential harvesting.',
  High:
    'Malware infection on a lab/staff workstation, rogue campus Wi-Fi hotspot, or confirmed account compromise.',
  Medium:
    'Targeted phishing email received, suspicious account login notice, or localized misconfiguration.',
  Low:
    'Blocked spam/phishing attempt, minor policy question, or non-urgent workstation anomaly.',
};

export const ReportIncidentPage: React.FC<ReportIncidentPageProps> = ({ onViewIncident }) => {
  const { apiFetch, refreshMe } = useAuth();

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [severity, setSeverity] = useState<SeverityLevel>('High');
  const [affectedSystem, setAffectedSystem] = useState(AFFECTED_SYSTEMS[0]);
  const [campusLocation, setCampusLocation] = useState(CAMPUS_LOCATIONS[0]);
  const [description, setDescription] = useState('');
  const [iocNotes, setIocNotes] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdIncident, setCreatedIncident] = useState<Incident | null>(null);
  const [copied, setCopied] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await apiFetch('/api/incidents', {
        method: 'POST',
        body: JSON.stringify({
          title,
          category,
          severity,
          affectedSystem,
          campusLocation,
          description,
          iocNotes,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to submit incident.');
      setCreatedIncident(data.incident);
      await refreshMe();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Submission failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyCode = async () => {
    if (!createdIncident) return;
    try {
      await navigator.clipboard.writeText(createdIncident.trackingCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failure in restricted context
    }
  };

  const handleReset = () => {
    setCreatedIncident(null);
    setTitle('');
    setDescription('');
    setIocNotes('');
    setError(null);
  };

  if (createdIncident) {
    return (
      <div className="max-w-2xl mx-auto rounded-xl bg-[#1E293B] border border-[#10B981]/50 p-6 sm:p-8 space-y-6">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="w-7 h-7 text-[#10B981] shrink-0 mt-0.5" />
          <div>
            <h1 className="text-2xl font-bold text-slate-50 tracking-tight">
              Incident Report Submitted
            </h1>
            <p className="text-sm text-slate-300 mt-1">
              Your report has been logged with the Federal University Dutse CSIRT team and queued for triage.
            </p>
          </div>
        </div>

        <div className="rounded-xl bg-[#0F172A] border border-[#334155] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="text-xs text-slate-400">Official Tracking ID</div>
            <div className="font-mono-code text-2xl font-bold text-[#38BDF8] mt-1 tabular-nums">
              {createdIncident.trackingCode}
            </div>
          </div>
          <button
            type="button"
            onClick={handleCopyCode}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#1E293B] border border-[#334155] hover:border-[#38BDF8] text-xs font-medium text-slate-200 whitespace-nowrap"
          >
            {copied ? <Check className="w-4 h-4 text-[#10B981]" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? 'Copied' : 'Copy Tracking ID'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="rounded-lg bg-[#0F172A] border border-[#334155] p-3.5">
            <div className="text-slate-400">Status</div>
            <div className="font-semibold text-slate-100 mt-1">{createdIncident.status}</div>
          </div>
          <div className="rounded-lg bg-[#0F172A] border border-[#334155] p-3.5">
            <div className="text-slate-400">Severity</div>
            <div className="font-semibold text-slate-100 mt-1">{createdIncident.severity}</div>
          </div>
          <div className="rounded-lg bg-[#0F172A] border border-[#334155] p-3.5">
            <div className="text-slate-400">System</div>
            <div className="font-semibold text-slate-100 mt-1 truncate">
              {createdIncident.affectedSystem}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => onViewIncident(createdIncident.id)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#38BDF8] text-[#0F172A] text-sm font-semibold hover:bg-[#7DD3FC]"
          >
            <span>Open Incident Timeline</span>
            <ArrowRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="px-4 py-2.5 rounded-lg bg-[#0F172A] border border-[#334155] text-sm font-medium text-slate-200 hover:border-slate-500"
          >
            Report Another Incident
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-50 tracking-tight">
          Report a Cybersecurity Incident
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Provide clear details so the FUD ICT Directorate CSIRT team can triage and contain the threat promptly.
        </p>
      </div>

      {error && (
        <div className="rounded-lg bg-[#EF4444]/10 border border-[#EF4444]/40 px-4 py-3 text-sm text-red-200 flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 text-[#EF4444] shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-8 rounded-xl bg-[#1E293B] border border-[#334155] p-6 space-y-5"
        >
          <div>
            <label htmlFor="inc-title" className="block text-xs font-medium text-slate-300 mb-1.5">
              Incident Title
            </label>
            <input
              id="inc-title"
              type="text"
              required
              minLength={5}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Fake FUD portal link harvesting matric logins in WhatsApp group"
              className="w-full rounded-lg bg-[#0F172A] border border-[#334155] px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-[#38BDF8]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="inc-category" className="block text-xs font-medium text-slate-300 mb-1.5">
                Incident Category
              </label>
              <select
                id="inc-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-lg bg-[#0F172A] border border-[#334155] px-3 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-[#38BDF8]"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="inc-severity" className="block text-xs font-medium text-slate-300 mb-1.5">
                Estimated Severity
              </label>
              <select
                id="inc-severity"
                value={severity}
                onChange={(e) => setSeverity(e.target.value as SeverityLevel)}
                className="w-full rounded-lg bg-[#0F172A] border border-[#334155] px-3 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-[#38BDF8]"
              >
                <option value="Critical">Critical</option>
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </div>

            <div>
              <label htmlFor="inc-system" className="block text-xs font-medium text-slate-300 mb-1.5">
                Affected System
              </label>
              <select
                id="inc-system"
                value={affectedSystem}
                onChange={(e) => setAffectedSystem(e.target.value)}
                className="w-full rounded-lg bg-[#0F172A] border border-[#334155] px-3 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-[#38BDF8]"
              >
                {AFFECTED_SYSTEMS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="inc-location" className="block text-xs font-medium text-slate-300 mb-1.5">
                Campus Location
              </label>
              <select
                id="inc-location"
                value={campusLocation}
                onChange={(e) => setCampusLocation(e.target.value)}
                className="w-full rounded-lg bg-[#0F172A] border border-[#334155] px-3 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-[#38BDF8]"
              >
                {CAMPUS_LOCATIONS.map((loc) => (
                  <option key={loc} value={loc}>
                    {loc}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="inc-desc" className="block text-xs font-medium text-slate-300 mb-1.5">
              Detailed Description (What happened, when, and who/what is affected?)
            </label>
            <textarea
              id="inc-desc"
              rows={4}
              required
              minLength={10}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe what you observed, timestamps, and any accounts or machines impacted..."
              className="w-full rounded-lg bg-[#0F172A] border border-[#334155] px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-[#38BDF8]"
            />
          </div>

          <div>
            <label htmlFor="inc-ioc" className="block text-xs font-medium text-slate-300 mb-1.5">
              Indicators of Compromise — Optional (suspicious URLs, sender email, IP, device tag, or hash)
            </label>
            <textarea
              id="inc-ioc"
              rows={2}
              value={iocNotes}
              onChange={(e) => setIocNotes(e.target.value)}
              placeholder="e.g., http://fud-portal-verify.xyz | sender: alerts@fud-verify.com | Workstation #LAB-04"
              className="w-full rounded-lg bg-[#0F172A] border border-[#334155] px-3.5 py-2.5 text-sm font-mono-code text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-[#38BDF8]"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#38BDF8] text-[#0F172A] text-sm font-semibold hover:bg-[#7DD3FC] transition-colors disabled:opacity-60"
          >
            <span>{submitting ? 'Submitting Report...' : 'Submit Incident Report'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        {/* Severity Guidance Helper Sidebar */}
        <aside className="lg:col-span-4 rounded-xl bg-[#1E293B] border border-[#334155] p-6 space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
            <Info className="w-4 h-4 text-[#38BDF8] shrink-0" />
            <span>Severity Classification Guide</span>
          </div>

          <div className="space-y-3 text-xs">
            {(['Critical', 'High', 'Medium', 'Low'] as const).map((lvl) => {
              const active = severity === lvl;
              return (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setSeverity(lvl)}
                  className={`w-full text-left rounded-lg p-3.5 border transition-colors ${
                    active
                      ? 'bg-[#0F172A] border-[#38BDF8]'
                      : 'bg-[#0F172A]/60 border-[#334155] hover:border-slate-500'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span
                      className={`font-semibold ${
                        lvl === 'Critical' || lvl === 'High'
                          ? 'text-[#EF4444]'
                          : lvl === 'Medium'
                          ? 'text-[#F59E0B]'
                          : 'text-[#10B981]'
                      }`}
                    >
                      {lvl}
                    </span>
                    {active && <span className="text-[#38BDF8] font-medium">Selected</span>}
                  </div>
                  <p className="text-slate-400 leading-relaxed">{SEVERITY_GUIDANCE[lvl]}</p>
                </button>
              );
            })}
          </div>

          <div className="pt-3 border-t border-[#334155] flex items-start gap-2 text-xs text-slate-400">
            <AlertTriangle className="w-4 h-4 text-[#F59E0B] shrink-0 mt-0.5" />
            <span>
              Do not forward active malware files directly; paste hashes, URLs, or hostnames in the IOC field instead.
            </span>
          </div>
        </aside>
      </div>
    </div>
  );
};
