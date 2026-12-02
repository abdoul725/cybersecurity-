import React, { useEffect, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import { Plus, CheckCircle2, AlertTriangle, Users, TrendingUp, ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { AdminAnalytics } from '../types';

export const AdminPage: React.FC = () => {
  const { apiFetch } = useAuth();
  const [analytics, setAnalytics] = useState<AdminAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeForm, setActiveForm] = useState<'scenario' | 'module'>('scenario');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  // Scenario form state
  const [channel, setChannel] = useState<'email' | 'sms' | 'whatsapp'>('whatsapp');
  const [senderName, setSenderName] = useState('');
  const [senderAddress, setSenderAddress] = useState('');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [suspiciousLink, setSuspiciousLink] = useState('');
  const [isPhishing, setIsPhishing] = useState(true);
  const [difficulty, setDifficulty] = useState<'Beginner' | 'Intermediate' | 'Advanced'>('Intermediate');
  const [redFlagsText, setRedFlagsText] = useState('');

  // Module form state
  const [modTitle, setModTitle] = useState('');
  const [modCategory, setModCategory] = useState('Financial Security');
  const [modSummary, setModSummary] = useState('');
  const [modDuration, setModDuration] = useState('6');
  const [modMarkdown, setModMarkdown] = useState('');
  const [qText, setQText] = useState('');
  const [qOpt0, setQOpt0] = useState('');
  const [qOpt1, setQOpt1] = useState('');
  const [qOpt2, setQOpt2] = useState('');
  const [qCorrect, setQCorrect] = useState('0');
  const [qExplanation, setQExplanation] = useState('');

  const [submitting, setSubmitting] = useState(false);

  const loadAnalytics = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch('/api/admin/analytics');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load admin analytics.');
      setAnalytics(data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to load analytics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAnalytics();
  }, []);

  const handleAddScenario = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setStatusMessage(null);
    setError(null);

    const redFlags = redFlagsText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    try {
      const res = await apiFetch('/api/admin/scenarios', {
        method: 'POST',
        body: JSON.stringify({
          channel,
          senderName,
          senderAddressOrNumber: senderAddress,
          subject: channel === 'email' ? subject : null,
          body,
          suspiciousLink: suspiciousLink || null,
          isPhishing,
          difficulty,
          redFlags,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not create scenario.');

      setStatusMessage(`Scenario "${data.scenario.senderName}" added to simulator.`);
      setSenderName('');
      setSenderAddress('');
      setSubject('');
      setBody('');
      setSuspiciousLink('');
      setRedFlagsText('');
      await loadAnalytics();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to save scenario.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddModule = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setStatusMessage(null);
    setError(null);

    try {
      const res = await apiFetch('/api/admin/modules', {
        method: 'POST',
        body: JSON.stringify({
          title: modTitle,
          category: modCategory,
          summary: modSummary,
          durationMins: Number(modDuration),
          contentMarkdown: modMarkdown,
          quizQuestions: [
            {
              question: qText,
              options: [qOpt0, qOpt1, qOpt2],
              correct_index: Number(qCorrect),
              explanation: qExplanation,
            },
          ],
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not create module.');

      setStatusMessage(`Module "${data.module.title}" published to Learning Hub.`);
      setModTitle('');
      setModSummary('');
      setModMarkdown('');
      setQText('');
      setQOpt0('');
      setQOpt1('');
      setQOpt2('');
      setQExplanation('');
      await loadAnalytics();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to save module.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading && !analytics) {
    return (
      <div className="rounded-xl bg-[#1E293B] border border-[#334155] p-8 text-sm text-slate-400">
        Loading admin analytics...
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-50 tracking-tight">
          Admin Analytics & Threat Authoring
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Monitor organization-wide cyber resilience, inspect most-failed lures, and publish new scenarios or modules.
        </p>
      </div>

      {error && (
        <div className="rounded-lg bg-[#EF4444]/10 border border-[#EF4444]/40 px-4 py-3 text-sm text-red-200 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-[#EF4444] shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {statusMessage && (
        <div className="rounded-lg bg-[#10B981]/10 border border-[#10B981]/40 px-4 py-3 text-sm text-emerald-200 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}

      {/* Aggregate KPI Cards */}
      {analytics && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-xl bg-[#1E293B] border border-[#334155] p-5">
              <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
                <span>Total Users</span>
                <Users className="w-4 h-4 text-[#38BDF8]" />
              </div>
              <div className="font-mono-code text-3xl font-bold text-slate-50 tabular-nums">
                {analytics.metrics.totalUsers}
              </div>
              <div className="text-xs text-slate-400 mt-1">Registered learners & admins</div>
            </div>

            <div className="rounded-xl bg-[#1E293B] border border-[#334155] p-5">
              <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
                <span>Average Cyber Score</span>
                <TrendingUp className="w-4 h-4 text-[#10B981]" />
              </div>
              <div className="font-mono-code text-3xl font-bold text-[#10B981] tabular-nums">
                {analytics.metrics.avgCyberScore}/100
              </div>
              <div className="text-xs text-slate-400 mt-1">Across all active profiles</div>
            </div>

            <div className="rounded-xl bg-[#1E293B] border border-[#334155] p-5">
              <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
                <span>Phishing Fail Rate</span>
                <ShieldAlert className="w-4 h-4 text-[#EF4444]" />
              </div>
              <div className="font-mono-code text-3xl font-bold text-[#EF4444] tabular-nums">
                {analytics.metrics.overallFailRate}%
              </div>
              <div className="text-xs text-slate-400 mt-1 tabular-nums">
                {analytics.metrics.totalAttempts} total decisions
              </div>
            </div>

            <div className="rounded-xl bg-[#1E293B] border border-[#334155] p-5">
              <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
                <span>Active Content</span>
                <Plus className="w-4 h-4 text-[#38BDF8]" />
              </div>
              <div className="font-mono-code text-3xl font-bold text-slate-50 tabular-nums">
                {analytics.metrics.totalScenarios} / {analytics.metrics.totalModules}
              </div>
              <div className="text-xs text-slate-400 mt-1">Scenarios / Modules</div>
            </div>
          </div>

          {/* Most-Failed Scenarios Bar Chart */}
          <section className="rounded-xl bg-[#1E293B] border border-[#334155] p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6">
              <div>
                <h2 className="text-lg font-semibold text-slate-50">
                  Most-Failed Phishing Scenarios
                </h2>
                <p className="text-xs text-slate-400">
                  Number of missed assessments and fail rate percentage by simulated sender.
                </p>
              </div>
            </div>

            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={analytics.mostFailedScenarios}
                  margin={{ top: 10, right: 16, left: 0, bottom: 20 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fill: '#94A3B8', fontSize: 12 }}
                    axisLine={{ stroke: '#334155' }}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: '#94A3B8', fontSize: 12 }}
                    axisLine={{ stroke: '#334155' }}
                    tickLine={false}
                    allowDecimals={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0F172A',
                      borderColor: '#334155',
                      borderRadius: '8px',
                      color: '#F8FAFC',
                      fontSize: '12px',
                    }}
                  />
                  <Bar
                    dataKey="failedAttempts"
                    name="Failed Attempts"
                    fill="#EF4444"
                    radius={[6, 6, 0, 0]}
                  />
                  <Bar
                    dataKey="failRate"
                    name="Fail Rate (%)"
                    fill="#38BDF8"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>
        </>
      )}

      {/* Content Creation Forms */}
      <section className="rounded-xl bg-[#1E293B] border border-[#334155] p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#334155] mb-6">
          <div>
            <h2 className="text-lg font-semibold text-slate-50">Publish Training Content</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Changes save directly to PostgreSQL and appear immediately for learners.
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 rounded-lg bg-[#0F172A] border border-[#334155]">
            <button
              type="button"
              onClick={() => setActiveForm('scenario')}
              className={`px-3.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap ${
                activeForm === 'scenario'
                  ? 'bg-[#38BDF8] text-[#0F172A] font-semibold'
                  : 'text-slate-300'
              }`}
            >
              Add Phishing Scenario
            </button>
            <button
              type="button"
              onClick={() => setActiveForm('module')}
              className={`px-3.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap ${
                activeForm === 'module'
                  ? 'bg-[#38BDF8] text-[#0F172A] font-semibold'
                  : 'text-slate-300'
              }`}
            >
              Add Learning Module
            </button>
          </div>
        </div>

        {activeForm === 'scenario' ? (
          <form onSubmit={handleAddScenario} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Channel</label>
              <select
                value={channel}
                onChange={(e) => setChannel(e.target.value as 'email' | 'sms' | 'whatsapp')}
                className="w-full rounded-lg bg-[#0F172A] border border-[#334155] px-3 py-2 text-sm text-slate-100"
              >
                <option value="whatsapp">WhatsApp</option>
                <option value="sms">SMS</option>
                <option value="email">Email</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Difficulty</label>
              <select
                value={difficulty}
                onChange={(e) =>
                  setDifficulty(e.target.value as 'Beginner' | 'Intermediate' | 'Advanced')
                }
                className="w-full rounded-lg bg-[#0F172A] border border-[#334155] px-3 py-2 text-sm text-slate-100"
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Sender Display Name
              </label>
              <input
                type="text"
                required
                value={senderName}
                onChange={(e) => setSenderName(e.target.value)}
                placeholder="OPay Compliance Desk"
                className="w-full rounded-lg bg-[#0F172A] border border-[#334155] px-3 py-2 text-sm text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Sender Address or Phone Number
              </label>
              <input
                type="text"
                required
                value={senderAddress}
                onChange={(e) => setSenderAddress(e.target.value)}
                placeholder="+234 809 000 1234 or alerts@opay-verify.xyz"
                className="w-full rounded-lg bg-[#0F172A] border border-[#334155] px-3 py-2 text-sm font-mono-code text-slate-100"
              />
            </div>

            {channel === 'email' && (
              <div className="md:col-span-2">
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Email Subject Line
                </label>
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Immediate KYC Revalidation Required"
                  className="w-full rounded-lg bg-[#0F172A] border border-[#334155] px-3 py-2 text-sm text-slate-100"
                />
              </div>
            )}

            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Message Body
              </label>
              <textarea
                rows={3}
                required
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Write the simulated message content..."
                className="w-full rounded-lg bg-[#0F172A] border border-[#334155] px-3 py-2 text-sm text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Embedded Link (optional)
              </label>
              <input
                type="text"
                value={suspiciousLink}
                onChange={(e) => setSuspiciousLink(e.target.value)}
                placeholder="http://opay-kyc-update.xyz/verify"
                className="w-full rounded-lg bg-[#0F172A] border border-[#334155] px-3 py-2 text-sm font-mono-code text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Classification
              </label>
              <select
                value={isPhishing ? 'phishing' : 'safe'}
                onChange={(e) => setIsPhishing(e.target.value === 'phishing')}
                className="w-full rounded-lg bg-[#0F172A] border border-[#334155] px-3 py-2 text-sm text-slate-100"
              >
                <option value="phishing">Phishing / Scam</option>
                <option value="safe">Safe / Legitimate</option>
              </select>
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Red Flags / Safety Explanations (one per line)
              </label>
              <textarea
                rows={3}
                required
                value={redFlagsText}
                onChange={(e) => setRedFlagsText(e.target.value)}
                placeholder="Uses unofficial .xyz domain instead of opayweb.com&#10;Pressures user with account freeze threat"
                className="w-full rounded-lg bg-[#0F172A] border border-[#334155] px-3 py-2 text-sm text-slate-100"
              />
            </div>

            <div className="md:col-span-2">
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#38BDF8] text-[#0F172A] text-sm font-semibold hover:bg-[#7DD3FC] disabled:opacity-60"
              >
                <Plus className="w-4 h-4" />
                <span>{submitting ? 'Saving...' : 'Publish Scenario'}</span>
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleAddModule} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Module Title
              </label>
              <input
                type="text"
                required
                value={modTitle}
                onChange={(e) => setModTitle(e.target.value)}
                placeholder="POS Terminal & Merchant Fraud Defense"
                className="w-full rounded-lg bg-[#0F172A] border border-[#334155] px-3 py-2 text-sm text-slate-100"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">Category</label>
                <input
                  type="text"
                  required
                  value={modCategory}
                  onChange={(e) => setModCategory(e.target.value)}
                  className="w-full rounded-lg bg-[#0F172A] border border-[#334155] px-3 py-2 text-sm text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Duration (mins)
                </label>
                <input
                  type="number"
                  min={1}
                  max={60}
                  required
                  value={modDuration}
                  onChange={(e) => setModDuration(e.target.value)}
                  className="w-full rounded-lg bg-[#0F172A] border border-[#334155] px-3 py-2 text-sm text-slate-100"
                />
              </div>
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Summary</label>
              <input
                type="text"
                required
                value={modSummary}
                onChange={(e) => setModSummary(e.target.value)}
                placeholder="Short one-sentence description of what learners master."
                className="w-full rounded-lg bg-[#0F172A] border border-[#334155] px-3 py-2 text-sm text-slate-100"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Lesson Content (Markdown headings & bullets)
              </label>
              <textarea
                rows={4}
                required
                value={modMarkdown}
                onChange={(e) => setModMarkdown(e.target.value)}
                placeholder="### Key Protections&#10;- Never let a vendor swipe your card out of sight."
                className="w-full rounded-lg bg-[#0F172A] border border-[#334155] px-3 py-2 text-sm text-slate-100"
              />
            </div>

            <div className="md:col-span-2 pt-2 border-t border-[#334155]">
              <h3 className="text-xs font-semibold text-slate-200 mb-3">Quiz Question</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  value={qText}
                  onChange={(e) => setQText(e.target.value)}
                  placeholder="Question prompt"
                  className="md:col-span-2 rounded-lg bg-[#0F172A] border border-[#334155] px-3 py-2 text-sm text-slate-100"
                />
                <input
                  type="text"
                  required
                  value={qOpt0}
                  onChange={(e) => setQOpt0(e.target.value)}
                  placeholder="Option A"
                  className="rounded-lg bg-[#0F172A] border border-[#334155] px-3 py-2 text-sm text-slate-100"
                />
                <input
                  type="text"
                  required
                  value={qOpt1}
                  onChange={(e) => setQOpt1(e.target.value)}
                  placeholder="Option B"
                  className="rounded-lg bg-[#0F172A] border border-[#334155] px-3 py-2 text-sm text-slate-100"
                />
                <input
                  type="text"
                  required
                  value={qOpt2}
                  onChange={(e) => setQOpt2(e.target.value)}
                  placeholder="Option C"
                  className="rounded-lg bg-[#0F172A] border border-[#334155] px-3 py-2 text-sm text-slate-100"
                />
                <select
                  value={qCorrect}
                  onChange={(e) => setQCorrect(e.target.value)}
                  className="rounded-lg bg-[#0F172A] border border-[#334155] px-3 py-2 text-sm text-slate-100"
                >
                  <option value="0">Correct Answer: Option A</option>
                  <option value="1">Correct Answer: Option B</option>
                  <option value="2">Correct Answer: Option C</option>
                </select>
                <input
                  type="text"
                  required
                  value={qExplanation}
                  onChange={(e) => setQExplanation(e.target.value)}
                  placeholder="Explanation shown after answering"
                  className="md:col-span-2 rounded-lg bg-[#0F172A] border border-[#334155] px-3 py-2 text-sm text-slate-100"
                />
              </div>
            </div>

            <div className="md:col-span-2">
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#38BDF8] text-[#0F172A] text-sm font-semibold hover:bg-[#7DD3FC] disabled:opacity-60"
              >
                <Plus className="w-4 h-4" />
                <span>{submitting ? 'Publishing...' : 'Publish Module'}</span>
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
};
