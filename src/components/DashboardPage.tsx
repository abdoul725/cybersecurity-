import React, { useState } from 'react';
import {
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  Award,
  BookOpen,
  Wrench,
  ArrowRight,
  Lock,
  CheckCircle2,
  XCircle,
  Download,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { CertificateModal } from './CertificateModal';
import type { AppRoute } from '../types';

interface DashboardPageProps {
  onNavigate: (route: AppRoute) => void;
}

const ALL_BADGES = [
  {
    name: 'Phish Spotter',
    description: 'Correctly identify 3 simulated phishing or safe messages.',
  },
  {
    name: '2FA Defender',
    description: 'Pass the Password Hygiene & 2FA learning module quiz.',
  },
  {
    name: 'BVN Guardian',
    description: 'Pass the Mobile Banking & BVN/SIM Swap Protection quiz.',
  },
  {
    name: 'Scam Proof',
    description: 'Achieve 6+ correct verdicts with at least 75% detection accuracy.',
  },
  {
    name: 'Cyber Academy Graduate',
    description: 'Complete all 4 core cybersecurity defense modules.',
  },
];

export const DashboardPage: React.FC<DashboardPageProps> = ({ onNavigate }) => {
  const { profile, stats, attempts } = useAuth();
  const [certOpen, setCertOpen] = useState(false);

  if (!profile) return null;

  const score = Math.max(0, Math.min(100, profile.cyberScore));
  const radius = 64;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (score / 100) * circumference;

  const riskLevel =
    score >= 75
      ? {
          label: 'Cyber Resilient',
          color: '#10B981',
          textClass: 'text-[#10B981]',
          borderClass: 'border-[#10B981]/40 bg-[#10B981]/10',
          icon: <ShieldCheck className="w-4 h-4 text-[#10B981] shrink-0" />,
        }
      : score >= 40
      ? {
          label: 'Moderate Risk',
          color: '#F59E0B',
          textClass: 'text-[#F59E0B]',
          borderClass: 'border-[#F59E0B]/40 bg-[#F59E0B]/10',
          icon: <AlertTriangle className="w-4 h-4 text-[#F59E0B] shrink-0" />,
        }
      : {
          label: 'High Risk',
          color: '#EF4444',
          textClass: 'text-[#EF4444]',
          borderClass: 'border-[#EF4444]/40 bg-[#EF4444]/10',
          icon: <ShieldAlert className="w-4 h-4 text-[#EF4444] shrink-0" />,
        };

  const completedModules = stats?.completedModules ?? 0;
  const totalModules = stats?.totalModules ?? 4;
  const accuracy = stats?.detectionAccuracy ?? 0;
  const totalAttempts = stats?.totalAttempts ?? 0;

  const certificateUnlocked = completedModules >= 4 && score >= 75;
  const completionDate = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
  const verificationId = `CGNG-${new Date().getFullYear()}-${profile.id
    .replace(/-/g, '')
    .slice(0, 8)
    .toUpperCase()}`;

  return (
    <div className="space-y-8">
      {/* Header Greeting */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-50 tracking-tight">
            Welcome back, {profile.fullName}
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Review your Cyber Resilience Score, earned badges, and simulation accuracy.
          </p>
        </div>

        <div className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border text-sm font-medium w-fit ${riskLevel.borderClass}`}>
          {riskLevel.icon}
          <span className="text-slate-100">Status: {riskLevel.label}</span>
        </div>
      </div>

      {/* Top Overview Grid: Gauge + Key Metrics */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Circular Cyber Resilience Gauge */}
        <div className="lg:col-span-5 rounded-xl bg-[#1E293B] border border-[#334155] p-6 flex flex-col items-center justify-center text-center">
          <div className="relative w-44 h-44 flex items-center justify-center">
            <svg className="w-44 h-44 -rotate-90" viewBox="0 0 160 160" aria-label={`Cyber Resilience Score ${score} out of 100`}>
              <circle
                cx="80"
                cy="80"
                r={radius}
                fill="none"
                stroke="#0F172A"
                strokeWidth="12"
              />
              <circle
                cx="80"
                cy="80"
                r={radius}
                fill="none"
                stroke={riskLevel.color}
                strokeWidth="12"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                className="transition-all duration-500"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-mono-code text-4xl font-bold text-slate-50 tabular-nums">
                {score}
              </span>
              <span className="text-xs text-slate-400 mt-0.5">out of 100</span>
            </div>
          </div>

          <h2 className="text-base font-semibold text-slate-100 mt-4">
            Cyber Resilience Score
          </h2>
          <p className="text-xs text-slate-400 mt-1 max-w-xs">
            +5 points per accurate phishing verdict or passed module quiz; -5 points for missed threats.
          </p>
        </div>

        {/* Metrics & Quick Actions */}
        <div className="lg:col-span-7 flex flex-col gap-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-xl bg-[#1E293B] border border-[#334155] p-5">
              <div className="text-xs text-slate-400 mb-2">Modules Completed</div>
              <div className="font-mono-code text-2xl font-bold text-slate-50 tabular-nums">
                {completedModules} / {totalModules}
              </div>
              <div className="text-xs text-slate-400 mt-1">
                Core defense training
              </div>
            </div>

            <div className="rounded-xl bg-[#1E293B] border border-[#334155] p-5">
              <div className="text-xs text-slate-400 mb-2">Detection Accuracy</div>
              <div className="font-mono-code text-2xl font-bold text-[#38BDF8] tabular-nums">
                {accuracy}%
              </div>
              <div className="text-xs text-slate-400 mt-1 tabular-nums">
                Across {totalAttempts} attempts
              </div>
            </div>

            <div className="rounded-xl bg-[#1E293B] border border-[#334155] p-5">
              <div className="text-xs text-slate-400 mb-2">Earned Badges</div>
              <div className="font-mono-code text-2xl font-bold text-[#10B981] tabular-nums">
                {profile.badges.length} / {ALL_BADGES.length}
              </div>
              <div className="text-xs text-slate-400 mt-1">
                Verified milestones
              </div>
            </div>
          </div>

          {/* Quick-Action Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 flex-1">
            <button
              type="button"
              onClick={() => onNavigate('simulator')}
              className="text-left rounded-xl bg-[#1E293B] border border-[#334155] hover:border-[#38BDF8] p-5 transition-colors flex flex-col justify-between group"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <ShieldAlert className="w-5 h-5 text-[#38BDF8]" />
                  <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-[#38BDF8] transition-colors" />
                </div>
                <h3 className="text-base font-semibold text-slate-100">
                  Start Phishing Simulator
                </h3>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  Inspect realistic GTBank, NYSC, JAMB, and WhatsApp 6-digit lures.
                </p>
              </div>
              <div className="mt-4 text-xs font-semibold text-[#38BDF8]">
                Open simulator
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('learn')}
              className="text-left rounded-xl bg-[#1E293B] border border-[#334155] hover:border-[#10B981] p-5 transition-colors flex flex-col justify-between group"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <BookOpen className="w-5 h-5 text-[#10B981]" />
                  <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-[#10B981] transition-colors" />
                </div>
                <h3 className="text-base font-semibold text-slate-100">
                  Continue Micro-Learning
                </h3>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  Complete bite-sized lessons and pass 3-question security quizzes.
                </p>
              </div>
              <div className="mt-4 text-xs font-semibold text-[#10B981]">
                View modules
              </div>
            </button>
          </div>
        </div>
      </div>

      {/* Cyber Hygiene Certificate Banner */}
      <section className="rounded-xl bg-[#1E293B] border border-[#334155] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Award className={`w-5 h-5 ${certificateUnlocked ? 'text-[#10B981]' : 'text-slate-400'}`} />
            <h2 className="text-base font-semibold text-slate-50">
              Certificate of Cyber Hygiene
            </h2>
          </div>
          {certificateUnlocked ? (
            <p className="text-sm text-slate-300">
              Congratulations! You completed all 4 modules and reached Cyber Resilient standing ({score}/100).
            </p>
          ) : (
            <p className="text-sm text-slate-400">
              Complete all 4 learning modules ({completedModules}/4 done) and achieve a Cyber Resilience Score of 75+ ({score}/75) to unlock your verifiable certificate.
            </p>
          )}
        </div>

        {certificateUnlocked ? (
          <button
            type="button"
            onClick={() => setCertOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#10B981] text-[#0F172A] text-sm font-semibold hover:bg-[#34D399] transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-4 h-4" />
            <span>Download Cyber Hygiene Certificate</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onNavigate(completedModules < 4 ? 'learn' : 'simulator')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#0F172A] border border-[#334155] text-slate-200 text-xs font-semibold hover:border-[#38BDF8] transition-colors whitespace-nowrap shrink-0"
          >
            <span>{completedModules < 4 ? 'Complete Modules' : 'Boost Resilience Score'}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        )}
      </section>

      {/* Earned Badges Shelf */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-slate-50">Earned Badges Shelf</h2>
          <button
            type="button"
            onClick={() => onNavigate('tools')}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#38BDF8] hover:underline"
          >
            <Wrench className="w-3.5 h-3.5" />
            <span>Open Password & URL Toolkit</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {ALL_BADGES.map((badge) => {
            const earned = profile.badges.includes(badge.name);
            return (
              <div
                key={badge.name}
                className={`rounded-xl p-4 border transition-colors ${
                  earned
                    ? 'bg-[#1E293B] border-[#38BDF8]/50'
                    : 'bg-[#0F172A] border-[#334155] opacity-70'
                }`}
              >
                <div className="flex items-center justify-between mb-2.5">
                  {earned ? (
                    <Award className="w-5 h-5 text-[#38BDF8]" />
                  ) : (
                    <Lock className="w-4 h-4 text-slate-500" />
                  )}
                  <span className={`text-xs font-medium ${earned ? 'text-[#10B981]' : 'text-slate-500'}`}>
                    {earned ? 'Earned' : 'Locked'}
                  </span>
                </div>
                <div className="text-sm font-semibold text-slate-100">{badge.name}</div>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">{badge.description}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Recent Simulation Attempts */}
      <section className="rounded-xl bg-[#1E293B] border border-[#334155] overflow-hidden">
        <div className="px-6 py-4 border-b border-[#334155] flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-100">Recent Simulator Decisions</h2>
          <span className="text-xs text-slate-400 tabular-nums">{attempts.length} recorded</span>
        </div>

        {attempts.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-sm text-slate-400 mb-4">
              You have not evaluated any phishing scenarios yet.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('simulator')}
              className="px-4 py-2 rounded-lg bg-[#38BDF8] text-[#0F172A] text-xs font-semibold hover:bg-[#7DD3FC]"
            >
              Try First Scenario
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#334155] text-xs text-slate-400">
                  <th className="py-3 px-6 font-medium">Your Verdict</th>
                  <th className="py-3 px-6 font-medium">Outcome</th>
                  <th className="py-3 px-6 font-medium text-right">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#334155]/60">
                {attempts.slice(0, 6).map((attempt) => (
                  <tr key={attempt.id} className="hover:bg-[#0F172A]/40">
                    <td className="py-3 px-6 text-slate-200 capitalize">
                      Marked as {attempt.userVerdict}
                    </td>
                    <td className="py-3 px-6">
                      {attempt.isCorrect ? (
                        <span className="inline-flex items-center gap-1.5 text-[#10B981] text-xs font-medium">
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Correct (+5)</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-[#EF4444] text-xs font-medium">
                          <XCircle className="w-4 h-4" />
                          <span>Missed (-5)</span>
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-6 text-right font-mono-code text-xs text-slate-400 tabular-nums">
                      {new Date(attempt.createdAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <CertificateModal
        open={certOpen}
        onClose={() => setCertOpen(false)}
        fullName={profile.fullName}
        score={score}
        completionDate={completionDate}
        verificationId={verificationId}
      />
    </div>
  );
};
