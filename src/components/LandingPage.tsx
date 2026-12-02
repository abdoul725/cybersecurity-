import React, { useEffect, useState } from 'react';
import {
  ShieldCheck,
  ShieldAlert,
  Mail,
  MessageSquare,
  Smartphone,
  ArrowRight,
  Lock,
  Link2,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { AppRoute } from '../types';

interface PreviewScenario {
  id: string;
  channel: 'email' | 'sms' | 'whatsapp';
  senderName: string;
  senderAddressOrNumber: string;
  subject: string | null;
  body: string;
  suspiciousLink: string | null;
  difficulty: string;
  isPhishing: boolean;
  redFlags: string[];
}

interface PreviewModule {
  id: string;
  title: string;
  category: string;
  durationMins: number;
}

interface LandingPageProps {
  onNavigate: (route: AppRoute) => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({ onNavigate }) => {
  const { profile, openAuthModal } = useAuth();
  const [scenarios, setScenarios] = useState<PreviewScenario[]>([]);
  const [modules, setModules] = useState<PreviewModule[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [verdict, setVerdict] = useState<'phishing' | 'safe' | null>(null);
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [learnImgFailed, setLearnImgFailed] = useState(false);

  useEffect(() => {
    fetch('/api/public/preview')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data) {
          setScenarios(data.previewScenarios ?? []);
          setModules(data.modulesSummary ?? []);
        }
      })
      .catch(() => {});
  }, []);

  const currentScenario = scenarios[activeIndex];

  const handleStartAssessment = () => {
    if (profile) {
      onNavigate('simulator');
    } else {
      openAuthModal('register');
    }
  };

  return (
    <div className="min-h-screen bg-[#0F172A] text-slate-100 flex flex-col">
      {/* Strict 3-Zone Top Navigation Bar */}
      <header className="sticky top-0 z-40 bg-[#0F172A]/95 backdrop-blur-md border-b border-[#334155]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <a
            href="#top"
            className="text-lg font-bold tracking-tight text-slate-50 whitespace-nowrap shrink-0 font-display"
          >
            CyberGuard NG
          </a>

          {/* Zone 2: 4 single-line Navigation Links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-300">
            <a
              href="#preview"
              className="hover:text-[#38BDF8] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Live Preview
            </a>
            <a
              href="#curriculum"
              className="hover:text-[#38BDF8] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Learning Hub
            </a>
            <button
              type="button"
              onClick={() => (profile ? onNavigate('tools') : openAuthModal('login'))}
              className="hover:text-[#38BDF8] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Toolkit
            </button>
            <button
              type="button"
              onClick={() => onNavigate(profile ? 'dashboard' : 'login')}
              className="hover:text-[#38BDF8] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              {profile ? 'Dashboard' : 'Sign In'}
            </button>
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={handleStartAssessment}
              className="px-4 py-2 rounded-lg bg-[#38BDF8] text-[#0F172A] text-sm font-semibold hover:bg-[#7DD3FC] transition-colors whitespace-nowrap shrink-0"
            >
              {profile ? 'Open Simulator' : 'Start Free Assessment'}
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* Hero Split */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-10 lg:pt-16 lg:pb-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-sm font-medium text-[#38BDF8] mb-3">
                Human-Centric Cyber Defense for Nigeria & Africa
              </p>
              <h1
                className="font-display font-bold tracking-tight text-slate-50 leading-[1.12] mb-5 text-balance"
                style={{ fontSize: 'clamp(2.25rem, 3.8vw, 3.35rem)' }}
              >
                Spot BVN scams, fake bank alerts, and WhatsApp hijackings before you click.
              </h1>
              <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-xl mb-8">
                Practice with realistic Nigerian email, SMS, and WhatsApp threat simulations, earn your Cyber Resilience Score, and inspect suspicious links safely before sharing sensitive credentials.
              </p>

              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={handleStartAssessment}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#38BDF8] text-[#0F172A] font-semibold text-sm hover:bg-[#7DD3FC] transition-colors whitespace-nowrap shrink-0"
                >
                  <span>Start Free Assessment</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate(profile ? 'dashboard' : 'login')}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#1E293B] border border-[#334155] text-slate-100 font-medium text-sm hover:border-slate-500 transition-colors whitespace-nowrap shrink-0"
                >
                  <span>{profile ? 'Go to Dashboard' : 'Sign In / Demo Access'}</span>
                </button>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="h-full min-h-[280px] rounded-xl overflow-hidden bg-[#1E293B] border border-[#334155]">
                {!heroImgFailed ? (
                  <img
                    src="/src/assets/images/hero_cyber_shield_1796240210183.jpg"
                    alt="Digital security shield protecting smartphone and laptop devices"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full min-h-[300px] flex flex-col items-center justify-center p-8 bg-gradient-to-br from-[#0F172A] to-[#1E293B]">
                    <ShieldCheck className="w-16 h-16 text-[#38BDF8] mb-4" />
                    <p className="text-sm font-medium text-slate-300">
                      CyberGuard NG Threat Defense Workspace
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Full-width 4-Column Metrics Strip below Hero Split */}
          <div className="mt-12 grid grid-cols-2 lg:grid-cols-4 border border-[#334155] rounded-xl bg-[#1E293B] divide-y lg:divide-y-0 lg:divide-x divide-[#334155]">
            <div className="p-6">
              <div className="font-mono-code text-2xl sm:text-3xl font-semibold text-slate-50 tabular-nums">
                4 Modules
              </div>
              <p className="text-sm text-slate-400 mt-1">
                2FA, BVN/SIM swap, WhatsApp & public Wi-Fi defense
              </p>
            </div>
            <div className="p-6">
              <div className="font-mono-code text-2xl sm:text-3xl font-semibold text-[#38BDF8] tabular-nums">
                8+ Scenarios
              </div>
              <p className="text-sm text-slate-400 mt-1">
                Simulated banking, NYSC, JAMB & courier lures
              </p>
            </div>
            <div className="p-6">
              <div className="font-mono-code text-2xl sm:text-3xl font-semibold text-[#10B981] tabular-nums">
                0–100 Score
              </div>
              <p className="text-sm text-slate-400 mt-1">
                Live Cyber Resilience index & earned badges
              </p>
            </div>
            <div className="p-6">
              <div className="font-mono-code text-2xl sm:text-3xl font-semibold text-slate-50 tabular-nums">
                Zero Storage
              </div>
              <p className="text-sm text-slate-400 mt-1">
                Client-side password entropy & URL analyzer
              </p>
            </div>
          </div>
        </section>

        {/* Live Interactive Threat Preview */}
        <section id="preview" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 border-t border-[#334155]/70">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-5">
              <p className="text-xs font-medium text-[#38BDF8] mb-2">Interactive Threat Sample</p>
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-50 tracking-tight mb-4 text-balance">
                Test your instincts on a real-world Nigerian lure
              </h2>
              <p className="text-sm sm:text-base text-slate-300 leading-relaxed mb-6">
                Cyber attackers mimic GTBank compliance desks, NYSC clearance portals, and WhatsApp contacts. Inspect the sender address and link below, then choose whether the message is safe or a scam.
              </p>

              {/* Channel Switcher Tabs */}
              <div className="flex flex-wrap gap-2 mb-6">
                {scenarios.map((s, idx) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      setActiveIndex(idx);
                      setVerdict(null);
                    }}
                    className={`px-3 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                      activeIndex === idx
                        ? 'bg-[#38BDF8] text-[#0F172A] font-semibold'
                        : 'bg-[#1E293B] border border-[#334155] text-slate-300 hover:border-slate-500'
                    }`}
                  >
                    {s.channel.toUpperCase()} · {s.senderName}
                  </button>
                ))}
              </div>

              <div className="rounded-xl bg-[#1E293B] border border-[#334155] p-5">
                <h3 className="text-sm font-semibold text-slate-100 mb-2">
                  Why inspect before acting?
                </h3>
                <p className="text-sm text-slate-400 leading-relaxed">
                  Full training in the simulator tracks your accuracy across Email, SMS, and WhatsApp, updates your resilience score (+5 / -5), and awards defense badges.
                </p>
              </div>
            </div>

            <div className="lg:col-span-7">
              {currentScenario ? (
                <div className="rounded-xl bg-[#1E293B] border border-[#334155] overflow-hidden">
                  {/* Simulated Header */}
                  <div className="px-5 py-4 bg-[#0F172A]/70 border-b border-[#334155] flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3 min-w-0">
                      {currentScenario.channel === 'email' && (
                        <Mail className="w-5 h-5 text-[#38BDF8] shrink-0" />
                      )}
                      {currentScenario.channel === 'whatsapp' && (
                        <MessageSquare className="w-5 h-5 text-[#10B981] shrink-0" />
                      )}
                      {currentScenario.channel === 'sms' && (
                        <Smartphone className="w-5 h-5 text-[#F59E0B] shrink-0" />
                      )}
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-slate-100 truncate">
                          {currentScenario.senderName}
                        </div>
                        <div className="text-xs font-mono-code text-slate-400 truncate">
                          {currentScenario.senderAddressOrNumber}
                        </div>
                      </div>
                    </div>
                    <div className="text-xs text-slate-400 whitespace-nowrap">
                      {currentScenario.channel.toUpperCase()} · {currentScenario.difficulty}
                    </div>
                  </div>

                  {/* Message Content */}
                  <div className="p-6 space-y-4">
                    {currentScenario.subject && (
                      <div className="text-base font-semibold text-slate-50 border-b border-[#334155] pb-3">
                        {currentScenario.subject}
                      </div>
                    )}
                    <p className="text-sm text-slate-200 whitespace-pre-line leading-relaxed">
                      {currentScenario.body}
                    </p>

                    {currentScenario.suspiciousLink && (
                      <div className="rounded-lg bg-[#0F172A] border border-[#334155] p-3 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2 min-w-0">
                          <Link2 className="w-4 h-4 text-[#38BDF8] shrink-0" />
                          <span className="font-mono-code text-xs text-amber-300 truncate">
                            {currentScenario.suspiciousLink}
                          </span>
                        </div>
                        <span className="text-xs text-slate-400 whitespace-nowrap">
                          Preview Only
                        </span>
                      </div>
                    )}

                    {/* Action Buttons */}
                    <div className="pt-2 flex flex-wrap gap-3">
                      <button
                        type="button"
                        onClick={() => setVerdict('phishing')}
                        className="flex-1 min-w-[180px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#EF4444]/15 border border-[#EF4444]/60 text-red-300 text-sm font-semibold hover:bg-[#EF4444]/25 transition-colors whitespace-nowrap"
                      >
                        <ShieldAlert className="w-4 h-4" />
                        <span>Report as Phishing / Scam</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setVerdict('safe')}
                        className="flex-1 min-w-[160px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#10B981]/15 border border-[#10B981]/60 text-emerald-300 text-sm font-semibold hover:bg-[#10B981]/25 transition-colors whitespace-nowrap"
                      >
                        <ShieldCheck className="w-4 h-4" />
                        <span>Mark as Safe</span>
                      </button>
                    </div>

                    {/* Instant Interactive Feedback */}
                    {verdict && (
                      <div
                        className={`mt-4 rounded-xl p-4 border ${
                          (verdict === 'phishing') === currentScenario.isPhishing
                            ? 'bg-[#10B981]/10 border-[#10B981]/50'
                            : 'bg-[#EF4444]/10 border-[#EF4444]/50'
                        }`}
                      >
                        <div className="flex items-center gap-2 mb-2">
                          {(verdict === 'phishing') === currentScenario.isPhishing ? (
                            <CheckCircle2 className="w-5 h-5 text-[#10B981] shrink-0" />
                          ) : (
                            <AlertTriangle className="w-5 h-5 text-[#EF4444] shrink-0" />
                          )}
                          <span className="text-sm font-semibold text-slate-50">
                            {(verdict === 'phishing') === currentScenario.isPhishing
                              ? 'Correct Assessment'
                              : 'Missed Threat Indicator'}{' '}
                            — This message is{' '}
                            {currentScenario.isPhishing ? 'a Phishing / Scam attempt' : 'Legitimate & Safe'}
                          </span>
                        </div>
                        <ul className="space-y-1.5 text-xs sm:text-sm text-slate-300 list-disc pl-5">
                          {currentScenario.redFlags.map((flag, idx) => (
                            <li key={idx}>{flag}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="rounded-xl bg-[#1E293B] border border-[#334155] p-8 text-sm text-slate-400">
                  Loading threat preview...
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Curriculum & Toolkit Bento */}
        <section id="curriculum" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 border-t border-[#334155]/70">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs font-medium text-[#38BDF8] mb-2">Structured Micro-Learning</p>
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-50 tracking-tight text-balance">
                Four focused modules built for real daily threats
              </h2>
            </div>
            <button
              type="button"
              onClick={handleStartAssessment}
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#38BDF8] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              <span>Explore full curriculum</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {(modules.length > 0
                ? modules
                : [
                    { id: '1', title: 'Password Hygiene & 2FA', category: 'Authentication', durationMins: 6 },
                    { id: '2', title: 'Mobile Banking & BVN/SIM Swap Protection', category: 'Financial Security', durationMins: 8 },
                    { id: '3', title: 'WhatsApp & Social Engineering Defense', category: 'Messaging & Social', durationMins: 7 },
                    { id: '4', title: 'Safe Public Wi-Fi & Device Security', category: 'Device & Network', durationMins: 5 },
                  ]
              ).map((mod, idx) => (
                <div
                  key={mod.id}
                  className="rounded-xl bg-[#1E293B] border border-[#334155] p-5 flex flex-col justify-between"
                >
                  <div>
                    <div className="text-xs text-slate-400 mb-2">
                      0{idx + 1}. {mod.category} · <span className="tabular-nums">{mod.durationMins} min</span>
                    </div>
                    <h3 className="text-base font-semibold text-slate-50 leading-snug">
                      {mod.title}
                    </h3>
                  </div>
                  <div className="mt-4 pt-3 border-t border-[#334155] flex items-center justify-between text-xs text-slate-400">
                    <span>Lesson + 3-Question Quiz</span>
                    <Lock className="w-3.5 h-3.5 text-[#38BDF8]" />
                  </div>
                </div>
              ))}
            </div>

            <div className="lg:col-span-5 rounded-xl overflow-hidden bg-[#1E293B] border border-[#334155] flex flex-col">
              <div className="h-56 sm:h-64 overflow-hidden bg-[#0F172A]">
                {!learnImgFailed ? (
                  <img
                    src="/src/assets/images/learn_mobile_banking_1796240209289.jpg"
                    alt="Smartphone secured on dark slate desk"
                    referrerPolicy="no-referrer"
                    onError={() => setLearnImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <Smartphone className="w-12 h-12 text-[#38BDF8]" />
                  </div>
                )}
              </div>
              <div className="p-6 flex-1 flex flex-col justify-between">
                <div>
                  <h3 className="text-lg font-semibold text-slate-50 mb-2">
                    Built-in Password & Link Inspector Toolkit
                  </h3>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    Check password crack time client-side with zero server transmission, and dissect lookalike domains (`gtbank-bvn-verify.com`, raw IP links, and URL shorteners) before opening any link.
                  </p>
                </div>
                <div className="mt-5">
                  <button
                    type="button"
                    onClick={() => (profile ? onNavigate('tools') : openAuthModal('login'))}
                    className="inline-flex items-center gap-2 text-sm font-semibold text-[#38BDF8] hover:underline underline-offset-4"
                  >
                    <span>Open Security Toolkit</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-[#334155] bg-[#0F172A]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <div className="font-semibold text-slate-200">CyberGuard NG</div>
          <div>Tailored cybersecurity training for Nigerian & African digital banking and messaging safety.</div>
          <div>© 2026 CyberGuard NG</div>
        </div>
      </footer>
    </div>
  );
};
