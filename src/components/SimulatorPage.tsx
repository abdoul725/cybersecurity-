import React, { useEffect, useState } from 'react';
import {
  Mail,
  MessageSquare,
  Smartphone,
  ShieldAlert,
  ShieldCheck,
  Link2,
  Eye,
  CheckCircle2,
  XCircle,
  ArrowRight,
  Award,
  RotateCcw,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { PhishingScenario } from '../types';

interface FeedbackState {
  isCorrect: boolean;
  scoreDelta: number;
  isPhishing: boolean;
  redFlags: string[];
  newBadges: string[];
}

export const SimulatorPage: React.FC = () => {
  const { apiFetch, updateProfileLocally, refreshMe } = useAuth();
  const [scenarios, setScenarios] = useState<PhishingScenario[]>([]);
  const [channelFilter, setChannelFilter] = useState<'all' | 'email' | 'sms' | 'whatsapp'>('all');
  const [currentIdx, setCurrentIdx] = useState(0);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [inspectLinkOpen, setInspectLinkOpen] = useState(false);
  const [inspectHeaderOpen, setInspectHeaderOpen] = useState(false);
  const [feedback, setFeedback] = useState<FeedbackState | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadScenarios = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch('/api/scenarios');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to load scenarios.');
      setScenarios(data.scenarios ?? []);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to load scenarios.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadScenarios();
  }, []);

  const filtered = scenarios.filter((s) =>
    channelFilter === 'all' ? true : s.channel === channelFilter
  );

  const safeIdx = currentIdx >= filtered.length ? 0 : currentIdx;
  const current = filtered[safeIdx];

  const handleFilterChange = (next: 'all' | 'email' | 'sms' | 'whatsapp') => {
    setChannelFilter(next);
    setCurrentIdx(0);
    setFeedback(null);
    setInspectLinkOpen(false);
    setInspectHeaderOpen(false);
  };

  const handleVerdict = async (verdict: 'phishing' | 'safe') => {
    if (!current || submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await apiFetch(`/api/scenarios/${current.id}/attempt`, {
        method: 'POST',
        body: JSON.stringify({ verdict }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not record decision.');

      setFeedback({
        isCorrect: data.isCorrect,
        scoreDelta: data.scoreDelta,
        isPhishing: data.isPhishing,
        redFlags: data.redFlags ?? [],
        newBadges: data.newBadges ?? [],
      });

      if (data.profile) {
        updateProfileLocally(data.profile);
      }
      await refreshMe();

      setScenarios((prev) =>
        prev.map((item) =>
          item.id === current.id
            ? {
                ...item,
                attempted: true,
                isPhishing: data.isPhishing,
                redFlags: data.redFlags,
                lastAttempt: {
                  userVerdict: verdict,
                  isCorrect: data.isCorrect,
                  createdAt: new Date().toISOString(),
                },
              }
            : item
        )
      );
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Submission failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleNext = () => {
    setFeedback(null);
    setInspectLinkOpen(false);
    setInspectHeaderOpen(false);
    setCurrentIdx((prev) => (prev + 1 < filtered.length ? prev + 1 : 0));
  };

  const parseUrlParts = (rawUrl: string) => {
    try {
      const u = new URL(rawUrl);
      return {
        protocol: u.protocol,
        host: u.hostname,
        path: u.pathname + u.search,
      };
    } catch {
      return { protocol: 'unknown', host: rawUrl, path: '' };
    }
  };

  if (loading) {
    return (
      <div className="rounded-xl bg-[#1E293B] border border-[#334155] p-8 text-sm text-slate-400">
        Loading threat scenarios...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-50 tracking-tight">
            Interactive Phishing & Scam Simulator
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Inspect sender headers and preview links safely before choosing whether each message is legitimate or a scam.
          </p>
        </div>

        {/* Channel Filter Tabs */}
        <div className="flex items-center gap-1 p-1 rounded-lg bg-[#1E293B] border border-[#334155] w-fit">
          {(['all', 'email', 'whatsapp', 'sms'] as const).map((ch) => (
            <button
              key={ch}
              type="button"
              onClick={() => handleFilterChange(ch)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                channelFilter === ch
                  ? 'bg-[#38BDF8] text-[#0F172A] font-semibold'
                  : 'text-slate-300 hover:text-slate-100'
              }`}
            >
              {ch === 'all' ? 'All Channels' : ch.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="rounded-lg bg-[#EF4444]/10 border border-[#EF4444]/40 px-4 py-3 text-sm text-red-200">
          {error}
        </div>
      )}

      {!current ? (
        <div className="rounded-xl bg-[#1E293B] border border-[#334155] p-8 text-center">
          <p className="text-sm text-slate-400">No scenarios found for this channel.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Scenario Stage */}
          <div className="lg:col-span-8 space-y-4">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span className="tabular-nums">
                Scenario {safeIdx + 1} of {filtered.length} · {current.channel.toUpperCase()} · {current.difficulty}
              </span>
              {current.attempted && (
                <span className="text-[#10B981] font-medium">
                  Previously evaluated
                </span>
              )}
            </div>

            {/* Channel-Specific Realistic UI Frame */}
            {current.channel === 'email' ? (
              /* Email Inbox Frame */
              <div className="rounded-xl bg-[#1E293B] border border-[#334155] overflow-hidden">
                <div className="px-5 py-3 bg-[#0F172A] border-b border-[#334155] flex items-center justify-between gap-4">
                  <div className="flex items-center gap-2 text-xs text-slate-400">
                    <Mail className="w-4 h-4 text-[#38BDF8]" />
                    <span>Inbox Preview</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setInspectHeaderOpen((v) => !v)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#38BDF8] hover:underline whitespace-nowrap"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>{inspectHeaderOpen ? 'Hide Sender Header' : 'Inspect Sender Header'}</span>
                  </button>
                </div>

                <div className="p-6 space-y-5">
                  <div>
                    <h2 className="text-lg font-semibold text-slate-50 mb-3">
                      {current.subject || '(No Subject)'}
                    </h2>
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#334155]">
                      <div>
                        <span className="text-sm font-semibold text-slate-100">
                          {current.senderName}
                        </span>{' '}
                        <span className="font-mono-code text-xs text-slate-400">
                          &lt;{current.senderAddressOrNumber}&gt;
                        </span>
                      </div>
                      <span className="text-xs text-slate-500">To: you@mailbox.ng</span>
                    </div>

                    {inspectHeaderOpen && (
                      <div className="mt-3 rounded-lg bg-[#0F172A] border border-[#334155] p-3.5 font-mono-code text-xs space-y-1 text-slate-300">
                        <div>From: {current.senderName} &lt;{current.senderAddressOrNumber}&gt;</div>
                        <div>
                          Domain:{' '}
                          <span className="text-[#38BDF8]">
                            {current.senderAddressOrNumber.split('@')[1] || current.senderAddressOrNumber}
                          </span>
                        </div>
                        <div>Reply-To: {current.senderAddressOrNumber}</div>
                      </div>
                    )}
                  </div>

                  <div className="text-sm text-slate-200 whitespace-pre-line leading-relaxed">
                    {current.body}
                  </div>

                  {current.suspiciousLink && (
                    <div className="rounded-lg bg-[#0F172A] border border-[#334155] p-4 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <Link2 className="w-4 h-4 text-[#38BDF8] shrink-0" />
                          <span className="font-mono-code text-xs text-amber-300 break-all">
                            {current.suspiciousLink}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setInspectLinkOpen((v) => !v)}
                          className="text-xs font-medium text-[#38BDF8] hover:underline whitespace-nowrap"
                        >
                          {inspectLinkOpen ? 'Close URL Inspector' : 'Safe URL Preview'}
                        </button>
                      </div>

                      {inspectLinkOpen && (() => {
                        const parts = parseUrlParts(current.suspiciousLink);
                        return (
                          <div className="pt-2 border-t border-[#334155] font-mono-code text-xs text-slate-300 grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <div>
                              Protocol:{' '}
                              <span className={parts.protocol === 'http:' ? 'text-[#EF4444]' : 'text-[#10B981]'}>
                                {parts.protocol}
                              </span>
                            </div>
                            <div>
                              Destination Host: <span className="text-amber-300">{parts.host}</span>
                            </div>
                          </div>
                        );
                      })()}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              /* Mobile SMS / WhatsApp Chat Frame */
              <div className="rounded-2xl bg-[#0F172A] border border-[#334155] max-w-xl mx-auto overflow-hidden">
                <div className="px-5 py-3.5 bg-[#1E293B] border-b border-[#334155] flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    {current.channel === 'whatsapp' ? (
                      <MessageSquare className="w-5 h-5 text-[#10B981] shrink-0" />
                    ) : (
                      <Smartphone className="w-5 h-5 text-[#F59E0B] shrink-0" />
                    )}
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-100 truncate">
                        {current.senderName}
                      </div>
                      <div className="font-mono-code text-xs text-slate-400 truncate">
                        {current.senderAddressOrNumber}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setInspectHeaderOpen((v) => !v)}
                    className="text-xs font-medium text-[#38BDF8] hover:underline whitespace-nowrap"
                  >
                    {inspectHeaderOpen ? 'Hide Info' : 'Sender Info'}
                  </button>
                </div>

                {inspectHeaderOpen && (
                  <div className="px-5 py-3 bg-[#1E293B]/60 border-b border-[#334155] font-mono-code text-xs text-slate-300 space-y-1">
                    <div>Channel: {current.channel.toUpperCase()}</div>
                    <div>Origin ID / Number: {current.senderAddressOrNumber}</div>
                  </div>
                )}

                <div className="p-6 space-y-4">
                  <div className="rounded-xl rounded-tl-sm bg-[#1E293B] border border-[#334155] p-4 space-y-3">
                    <p className="text-sm text-slate-100 whitespace-pre-line leading-relaxed">
                      {current.body}
                    </p>

                    {current.suspiciousLink && (
                      <div className="rounded-lg bg-[#0F172A] border border-[#334155] p-3 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono-code text-xs text-[#38BDF8] break-all">
                            {current.suspiciousLink}
                          </span>
                          <button
                            type="button"
                            onClick={() => setInspectLinkOpen((v) => !v)}
                            className="text-xs text-slate-300 underline whitespace-nowrap"
                          >
                            {inspectLinkOpen ? 'Hide' : 'Preview'}
                          </button>
                        </div>
                        {inspectLinkOpen && (() => {
                          const parts = parseUrlParts(current.suspiciousLink);
                          return (
                            <div className="pt-2 border-t border-[#334155] font-mono-code text-xs text-slate-400">
                              Protocol: <span className="text-slate-200">{parts.protocol}</span> · Host:{' '}
                              <span className="text-amber-300">{parts.host}</span>
                            </div>
                          );
                        })()}
                      </div>
                    )}

                    <div className="text-right text-xs text-slate-500">10:14 AM</div>
                  </div>
                </div>
              </div>
            )}

            {/* Primary Decision Buttons */}
            {!feedback && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleVerdict('phishing')}
                  className="flex items-center justify-center gap-2 py-3 px-5 rounded-xl bg-[#EF4444]/15 border border-[#EF4444]/60 text-red-200 font-semibold text-sm hover:bg-[#EF4444]/25 transition-colors disabled:opacity-60 whitespace-nowrap"
                >
                  <ShieldAlert className="w-4 h-4 text-[#EF4444]" />
                  <span>Report as Phishing / Scam</span>
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleVerdict('safe')}
                  className="flex items-center justify-center gap-2 py-3 px-5 rounded-xl bg-[#10B981]/15 border border-[#10B981]/60 text-emerald-200 font-semibold text-sm hover:bg-[#10B981]/25 transition-colors disabled:opacity-60 whitespace-nowrap"
                >
                  <ShieldCheck className="w-4 h-4 text-[#10B981]" />
                  <span>Mark as Safe</span>
                </button>
              </div>
            )}

            {/* Interactive Feedback Card */}
            {feedback && (
              <div
                className={`rounded-xl p-6 border ${
                  feedback.isCorrect
                    ? 'bg-[#10B981]/10 border-[#10B981]/50'
                    : 'bg-[#EF4444]/10 border-[#EF4444]/50'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                  <div className="flex items-center gap-2.5">
                    {feedback.isCorrect ? (
                      <CheckCircle2 className="w-6 h-6 text-[#10B981] shrink-0" />
                    ) : (
                      <XCircle className="w-6 h-6 text-[#EF4444] shrink-0" />
                    )}
                    <div>
                      <h3 className="text-base font-bold text-slate-50">
                        {feedback.isCorrect ? 'Correct Verdict!' : 'Missed Assessment'}
                      </h3>
                      <p className="text-xs text-slate-300">
                        This message is{' '}
                        <strong>
                          {feedback.isPhishing ? 'a Phishing / Scam lure' : 'Safe & Legitimate'}
                        </strong>
                        .
                      </p>
                    </div>
                  </div>

                  <span
                    className={`font-mono-code text-sm font-bold tabular-nums ${
                      feedback.scoreDelta > 0 ? 'text-[#10B981]' : 'text-[#EF4444]'
                    }`}
                  >
                    {feedback.scoreDelta > 0 ? `+${feedback.scoreDelta}` : feedback.scoreDelta} Cyber Score
                  </span>
                </div>

                {feedback.newBadges.length > 0 && (
                  <div className="mb-4 rounded-lg bg-[#38BDF8]/15 border border-[#38BDF8]/40 px-4 py-2.5 flex items-center gap-2 text-xs font-semibold text-[#38BDF8]">
                    <Award className="w-4 h-4 shrink-0" />
                    <span>Badge Unlocked: {feedback.newBadges.join(', ')}</span>
                  </div>
                )}

                <div className="mb-5">
                  <h4 className="text-xs font-semibold text-slate-200 mb-2">
                    {feedback.isPhishing ? 'Key Red Flags Detected:' : 'Verification Signals:'}
                  </h4>
                  <ul className="space-y-1.5 text-sm text-slate-200 list-disc pl-5">
                    {feedback.redFlags.map((flag, idx) => (
                      <li key={idx}>{flag}</li>
                    ))}
                  </ul>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={handleNext}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#38BDF8] text-[#0F172A] text-sm font-semibold hover:bg-[#7DD3FC] transition-colors whitespace-nowrap"
                  >
                    <span>Next Scenario</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setFeedback(null)}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#1E293B] border border-[#334155] text-slate-200 text-xs font-medium hover:border-slate-500 whitespace-nowrap"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Re-evaluate</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Scenario Queue Sidebar */}
          <div className="lg:col-span-4 rounded-xl bg-[#1E293B] border border-[#334155] p-4">
            <h2 className="text-sm font-semibold text-slate-100 mb-3 px-1">
              Scenario Queue
            </h2>
            <div className="space-y-1.5">
              {filtered.map((item, idx) => {
                const isActive = idx === safeIdx;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setCurrentIdx(idx);
                      setFeedback(null);
                      setInspectLinkOpen(false);
                      setInspectHeaderOpen(false);
                    }}
                    className={`w-full text-left px-3 py-2.5 rounded-lg border transition-colors flex items-center justify-between gap-2 ${
                      isActive
                        ? 'bg-[#38BDF8]/15 border-[#38BDF8]/50 text-slate-50'
                        : 'bg-[#0F172A]/50 border-transparent hover:border-[#334155] text-slate-300'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold truncate">{item.senderName}</div>
                      <div className="text-xs text-slate-400">
                        {item.channel.toUpperCase()} · {item.difficulty}
                      </div>
                    </div>
                    {item.attempted && (
                      item.lastAttempt?.isCorrect ? (
                        <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0" />
                      ) : (
                        <XCircle className="w-4 h-4 text-[#EF4444] shrink-0" />
                      )
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
