import React, { useEffect, useState } from 'react';
import {
  ShieldAlert,
  ShieldCheck,
  AlertTriangle,
  Search,
  ArrowRight,
  Clock,
  CheckCircle2,
  Building2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { AppRoute, IncidentStatus, SecurityAdvisory, SeverityLevel } from '../types';

interface LandingPageProps {
  onNavigate: (route: AppRoute) => void;
}

interface LookupResult {
  incident: {
    trackingCode: string;
    category: string;
    severity: SeverityLevel;
    status: IncidentStatus;
    affectedSystem: string;
    campusLocation: string;
    createdAt: string;
    updatedAt: string;
  };
  milestones: Array<{
    id: string;
    updateType: string;
    message: string;
    createdAt: string;
  }>;
}

const STATUS_STEPS: IncidentStatus[] = [
  'Submitted',
  'Triaged',
  'Investigating',
  'Contained',
  'Resolved',
  'Closed',
];

function SeverityLabel({ severity }: { severity: SeverityLevel }) {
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

export const LandingPage: React.FC<LandingPageProps> = ({ onNavigate }) => {
  const { profile } = useAuth();
  const [advisories, setAdvisories] = useState<SecurityAdvisory[]>([]);
  const [summary, setSummary] = useState({
    totalIncidents: 6,
    openCount: 5,
    resolvedCount: 1,
    advisoryCount: 3,
  });
  const [trackingInput, setTrackingInput] = useState('FUD-INC-2026-001');
  const [lookupResult, setLookupResult] = useState<LookupResult | null>(null);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [lookupLoading, setLookupLoading] = useState(false);
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  useEffect(() => {
    fetch('/api/public/landing')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data) {
          setAdvisories(data.advisories ?? []);
          if (data.summary) setSummary(data.summary);
        }
      })
      .catch(() => {});
  }, []);

  const runTrackingLookup = async (codeToLookup: string) => {
    const clean = codeToLookup.trim().toUpperCase();
    if (!clean) return;
    setLookupLoading(true);
    setLookupError(null);
    setLookupResult(null);
    try {
      const res = await fetch(`/api/public/track/${encodeURIComponent(clean)}`);
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Unable to find tracking code.');
      }
      setLookupResult(data);
    } catch (err: unknown) {
      setLookupError(err instanceof Error ? err.message : 'Lookup failed.');
    } finally {
      setLookupLoading(false);
    }
  };

  const handleLookupSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runTrackingLookup(trackingInput);
  };

  const handleReportCta = () => {
    if (profile) {
      onNavigate('report');
    } else {
      onNavigate('login');
    }
  };

  const workspaceHomeRoute: AppRoute =
    profile?.role === 'analyst' || profile?.role === 'admin' ? 'soc' : 'incidents';

  return (
    <div className="min-h-screen bg-[#0F172A] text-slate-100 flex flex-col">
      {/* Strict 3-Zone Top Bar */}
      <header className="sticky top-0 z-40 bg-[#0F172A]/95 backdrop-blur-md border-b border-[#334155]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="text-lg font-bold tracking-tight text-slate-50 font-display whitespace-nowrap shrink-0"
          >
            FUD-CSIRT Portal
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-300">
            <a
              href="#advisories"
              className="hover:text-[#38BDF8] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Advisories
            </a>
            <a
              href="#track"
              className="hover:text-[#38BDF8] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Track Status
            </a>
            <button
              type="button"
              onClick={() => onNavigate(profile ? 'analytics' : 'login')}
              className="hover:text-[#38BDF8] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Analytics
            </button>
            <button
              type="button"
              onClick={() => onNavigate(profile ? workspaceHomeRoute : 'login')}
              className="hover:text-[#38BDF8] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              {profile ? 'Workspace' : 'Sign In'}
            </button>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={handleReportCta}
              className="px-4 py-2 rounded-lg bg-[#38BDF8] text-[#0F172A] text-sm font-semibold hover:bg-[#7DD3FC] transition-colors whitespace-nowrap shrink-0"
            >
              Report an Incident
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* Institutional Hero Split */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-10 lg:pt-16 lg:pb-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-[#38BDF8] mb-3">
                <Building2 className="w-4 h-4 shrink-0" />
                <span>Federal University Dutse · ICT Directorate</span>
              </div>
              <h1
                className="font-display font-bold tracking-tight text-slate-50 leading-[1.12] mb-5 text-balance"
                style={{ fontSize: 'clamp(2.15rem, 3.6vw, 3.2rem)' }}
              >
                Federal University Dutse Cybersecurity Incident Response & Management System
              </h1>
              <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-xl mb-8">
                A unified campus portal for FUD students, academic staff, and ICT security analysts to report phishing, compromised portal accounts, campus Wi-Fi anomalies, and malware—and coordinate rapid containment.
              </p>

              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={handleReportCta}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#38BDF8] text-[#0F172A] font-semibold text-sm hover:bg-[#7DD3FC] transition-colors whitespace-nowrap shrink-0"
                >
                  <span>Report an Incident</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate(profile ? workspaceHomeRoute : 'login')}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#1E293B] border border-[#334155] text-slate-100 font-medium text-sm hover:border-slate-500 transition-colors whitespace-nowrap shrink-0"
                >
                  <span>{profile ? 'Open Dashboard' : 'Sign In / Demo Access'}</span>
                </button>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="h-full min-h-[280px] rounded-xl overflow-hidden bg-[#1E293B] border border-[#334155]">
                {!heroImgFailed ? (
                  <img
                    src="/src/assets/images/hero_fud_csirt_1796244963858.jpg"
                    alt="Federal University Dutse Security Operations Desk"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full min-h-[300px] flex flex-col items-center justify-center p-8 bg-gradient-to-br from-[#0F172A] to-[#1E293B]">
                    <ShieldCheck className="w-16 h-16 text-[#38BDF8] mb-4" />
                    <p className="text-sm font-medium text-slate-300">
                      FUD-CSIRT Security Operations Center
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* 4-Column Institutional Metrics Strip */}
          <div className="mt-12 grid grid-cols-2 lg:grid-cols-4 border border-[#334155] rounded-xl bg-[#1E293B] divide-y lg:divide-y-0 lg:divide-x divide-[#334155]">
            <div className="p-6">
              <div className="font-mono-code text-2xl sm:text-3xl font-semibold text-slate-50 tabular-nums">
                {summary.totalIncidents} Cases
              </div>
              <p className="text-sm text-slate-400 mt-1">
                Tracked across Dutse campus & remote portals
              </p>
            </div>
            <div className="p-6">
              <div className="font-mono-code text-2xl sm:text-3xl font-semibold text-[#F59E0B] tabular-nums">
                {summary.openCount} Active
              </div>
              <p className="text-sm text-slate-400 mt-1">
                Under triage, investigation, or containment
              </p>
            </div>
            <div className="p-6">
              <div className="font-mono-code text-2xl sm:text-3xl font-semibold text-[#10B981] tabular-nums">
                {summary.resolvedCount} Resolved
              </div>
              <p className="text-sm text-slate-400 mt-1">
                Verified & closed by FUD ICT Directorate
              </p>
            </div>
            <div className="p-6">
              <div className="font-mono-code text-2xl sm:text-3xl font-semibold text-[#38BDF8] tabular-nums">
                {summary.advisoryCount} Advisories
              </div>
              <p className="text-sm text-slate-400 mt-1">
                Active campus threat warnings published
              </p>
            </div>
          </div>
        </section>

        {/* Public Incident Status Lookup Widget */}
        <section
          id="track"
          className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 border-t border-[#334155]/70"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-5 space-y-4">
              <p className="text-xs font-medium text-[#38BDF8]">Public Incident Status Lookup</p>
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-50 tracking-tight text-balance">
                Track a reported incident by tracking code
              </h2>
              <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                Enter any FUD tracking ID (for example <span className="font-mono-code text-[#38BDF8]">FUD-INC-2026-001</span>) to view non-sensitive response progress without exposing reporter details or internal analyst notes.
              </p>

              <div className="space-y-2">
                <div className="text-xs text-slate-400">Sample Campus Tracking Codes:</div>
                <div className="flex flex-wrap gap-2">
                  {['FUD-INC-2026-001', 'FUD-INC-2026-002', 'FUD-INC-2026-005'].map((code) => (
                    <button
                      key={code}
                      type="button"
                      onClick={() => {
                        setTrackingInput(code);
                        runTrackingLookup(code);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-[#1E293B] border border-[#334155] hover:border-[#38BDF8] font-mono-code text-xs text-slate-200 transition-colors whitespace-nowrap"
                    >
                      {code}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 rounded-xl bg-[#1E293B] border border-[#334155] p-6 space-y-5">
              <form onSubmit={handleLookupSubmit} className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={trackingInput}
                    onChange={(e) => setTrackingInput(e.target.value)}
                    placeholder="FUD-INC-2026-001"
                    aria-label="Incident tracking code"
                    className="w-full rounded-lg bg-[#0F172A] border border-[#334155] pl-10 pr-4 py-2.5 text-sm font-mono-code text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-[#38BDF8]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={lookupLoading}
                  className="px-5 py-2.5 rounded-lg bg-[#38BDF8] text-[#0F172A] text-sm font-semibold hover:bg-[#7DD3FC] transition-colors disabled:opacity-60 whitespace-nowrap"
                >
                  {lookupLoading ? 'Checking...' : 'Check Status'}
                </button>
              </form>

              {lookupError && (
                <div className="rounded-lg bg-[#EF4444]/10 border border-[#EF4444]/40 px-4 py-3 text-sm text-red-200">
                  {lookupError}
                </div>
              )}

              {lookupResult && (
                <div className="space-y-5 pt-2 border-t border-[#334155]">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="font-mono-code text-base font-bold text-[#38BDF8]">
                        {lookupResult.incident.trackingCode}
                      </div>
                      <div className="text-xs text-slate-400 mt-0.5">
                        {lookupResult.incident.category} · {lookupResult.incident.affectedSystem}
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <SeverityLabel severity={lookupResult.incident.severity} />
                      <span className="text-xs font-semibold text-slate-100">
                        Status: {lookupResult.incident.status}
                      </span>
                    </div>
                  </div>

                  {/* Visual Stage Progression */}
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                    {STATUS_STEPS.map((step, idx) => {
                      const currentIdx = STATUS_STEPS.indexOf(lookupResult.incident.status);
                      const reached = idx <= currentIdx;
                      return (
                        <div
                          key={step}
                          className={`rounded-lg px-2 py-2 text-center border text-xs font-medium ${
                            reached
                              ? 'bg-[#38BDF8]/15 border-[#38BDF8]/50 text-slate-100'
                              : 'bg-[#0F172A] border-[#334155] text-slate-500'
                          }`}
                        >
                          {step}
                        </div>
                      );
                    })}
                  </div>

                  {/* Public Milestones */}
                  <div className="space-y-2.5">
                    <div className="text-xs font-semibold text-slate-300">
                      Public Response Log
                    </div>
                    {lookupResult.milestones.map((m) => (
                      <div
                        key={m.id}
                        className="rounded-lg bg-[#0F172A] border border-[#334155] px-4 py-3 flex items-start justify-between gap-4"
                      >
                        <div className="space-y-0.5">
                          <div className="text-xs font-semibold text-[#38BDF8]">
                            {m.updateType}
                          </div>
                          <p className="text-xs sm:text-sm text-slate-200">{m.message}</p>
                        </div>
                        <span className="font-mono-code text-xs text-slate-500 whitespace-nowrap shrink-0 tabular-nums">
                          {new Date(m.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Campus Security Advisories */}
        <section
          id="advisories"
          className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 border-t border-[#334155]/70"
        >
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-xs font-medium text-[#38BDF8] mb-2">
                Active Campus Security Advisories
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-50 tracking-tight">
                Current threat alerts from FUD ICT Directorate
              </h2>
            </div>
            <button
              type="button"
              onClick={handleReportCta}
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#38BDF8] hover:underline whitespace-nowrap shrink-0"
            >
              <span>Report related sighting</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {advisories.map((adv) => (
              <article
                key={adv.id}
                className="rounded-xl bg-[#1E293B] border border-[#334155] p-6 flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <SeverityLabel severity={adv.severity} />
                    <span className="inline-flex items-center gap-1 text-xs text-slate-400 font-mono-code tabular-nums">
                      <Clock className="w-3.5 h-3.5" />
                      {new Date(adv.publishedAt).toLocaleDateString()}
                    </span>
                  </div>
                  <h3 className="text-base font-semibold text-slate-50 leading-snug">
                    {adv.title}
                  </h3>
                  <p className="text-sm text-slate-300 leading-relaxed">{adv.summary}</p>
                </div>

                <div className="pt-4 border-t border-[#334155]">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#10B981] mb-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Recommended Action</span>
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    {adv.recommendedAction}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-[#334155] bg-[#0F172A]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <div className="font-semibold text-slate-200">FUD-CSIRT Portal</div>
          <div>
            Federal University Dutse Computer Security Incident Response & Management System
          </div>
          <div>© 2026 FUD ICT Directorate</div>
        </div>
      </footer>
    </div>
  );
};
