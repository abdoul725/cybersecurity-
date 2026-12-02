import React, { useMemo, useState } from 'react';
import {
  KeyRound,
  Eye,
  EyeOff,
  Link2,
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  Lock,
} from 'lucide-react';

const COMMON_WEAK_TOKENS = [
  'password',
  '123456',
  'qwerty',
  'nigeria',
  'lagos',
  'abuja',
  'admin',
  'welcome',
  'football',
  'chelsea',
  'arsenal',
  'jesus',
  'allah',
];

function analyzePassword(pwd: string) {
  if (!pwd) {
    return {
      score: 0,
      label: 'Enter a password to inspect',
      color: '#334155',
      crackTime: '—',
      entropyBits: 0,
      tips: ['Use at least 12 characters combining 4 unrelated words, numbers, and symbols.'],
    };
  }

  let charsetSize = 0;
  if (/[a-z]/.test(pwd)) charsetSize += 26;
  if (/[A-Z]/.test(pwd)) charsetSize += 26;
  if (/[0-9]/.test(pwd)) charsetSize += 10;
  if (/[^a-zA-Z0-9]/.test(pwd)) charsetSize += 32;

  let entropy = pwd.length * Math.log2(Math.max(1, charsetSize));

  const lower = pwd.toLowerCase();
  const hasNigerianOrCommonWord = COMMON_WEAK_TOKENS.some((t) => lower.includes(t));
  const looksLikePhone = /^(070|080|081|090|091|\+?234)\d{7,}$/.test(pwd.replace(/\s+/g, ''));
  const hasRepeats = /(.)\1\1/.test(pwd);

  if (hasNigerianOrCommonWord) entropy = Math.max(8, entropy - 24);
  if (looksLikePhone) entropy = Math.min(entropy, 22);
  if (hasRepeats) entropy = Math.max(6, entropy - 12);

  const entropyBits = Math.round(entropy);
  const guesses = Math.pow(2, Math.min(entropy, 90));
  const guessesPerSecond = 1e10; // Modern GPU cracking rig
  const seconds = guesses / guessesPerSecond;

  const formatDuration = (sec: number) => {
    if (sec < 1) return 'Instantly';
    if (sec < 60) return `${Math.round(sec)} seconds`;
    if (sec < 3600) return `${Math.round(sec / 60)} minutes`;
    if (sec < 86400) return `${Math.round(sec / 3600)} hours`;
    if (sec < 31536000) return `${Math.round(sec / 86400)} days`;
    const years = sec / 31536000;
    if (years < 1000) return `${Math.round(years)} years`;
    return 'Centuries+';
  };

  const tips: string[] = [];
  if (pwd.length < 12) tips.push('Increase length to at least 12–16 characters.');
  if (!/[A-Z]/.test(pwd) || !/[a-z]/.test(pwd)) tips.push('Mix uppercase and lowercase letters.');
  if (!/[0-9]/.test(pwd)) tips.push('Add unpredictable numbers (not birth years).');
  if (!/[^a-zA-Z0-9]/.test(pwd)) tips.push('Include symbols such as !, -, @, or #.');
  if (hasNigerianOrCommonWord) tips.push('Remove predictable dictionary words or city names.');
  if (looksLikePhone) tips.push('Never use your phone number as a password or PIN.');
  if (tips.length === 0) tips.push('Strong passphrase structure. Never reuse it across multiple accounts.');

  let score = 20;
  let label = 'Very Weak';
  let color = '#EF4444';

  if (entropyBits >= 75 && pwd.length >= 12) {
    score = 100;
    label = 'Very Strong';
    color = '#10B981';
  } else if (entropyBits >= 56) {
    score = 78;
    label = 'Strong';
    color = '#10B981';
  } else if (entropyBits >= 40) {
    score = 55;
    label = 'Moderate';
    color = '#F59E0B';
  } else if (entropyBits >= 26) {
    score = 32;
    label = 'Weak';
    color = '#EF4444';
  }

  return {
    score,
    label,
    color,
    crackTime: formatDuration(seconds),
    entropyBits,
    tips,
  };
}

const URL_SHORTENERS = new Set([
  'bit.ly',
  'tinyurl.com',
  't.co',
  'cutt.ly',
  'rb.gy',
  'is.gd',
  'ow.ly',
  'shorturl.at',
]);

const BRAND_LOOKALIKE_KEYWORDS = [
  'gtbank',
  'gtb',
  'accessbank',
  'zenith',
  'firstbank',
  'uba',
  'opay',
  'palmpay',
  'kuda',
  'moniepoint',
  'bvn',
  'nin',
  'nysc',
  'jamb',
  'cbn',
  'efcc',
  'whatsapp',
  'paystack',
  'dhl',
];

const OFFICIAL_HOSTS = new Set([
  'gtbank.com',
  'www.gtbank.com',
  'accessbankplc.com',
  'www.accessbankplc.com',
  'zenithbank.com',
  'www.zenithbank.com',
  'paystack.com',
  'www.paystack.com',
  'portal.nysc.org.ng',
  'efacility.jamb.gov.ng',
  'cbn.gov.ng',
  'www.cbn.gov.ng',
]);

function inspectUrl(rawInput: string) {
  const trimmed = rawInput.trim();
  if (!trimmed) return null;

  const normalized = /^https?:\/\//i.test(trimmed) ? trimmed : `http://${trimmed}`;

  let parsed: URL;
  try {
    parsed = new URL(normalized);
  } catch {
    return {
      verdict: 'Invalid URL',
      severity: 'warning' as const,
      host: trimmed,
      protocol: 'unknown',
      findings: ['Could not parse as a valid web address.'],
    };
  }

  const host = parsed.hostname.toLowerCase();
  const findings: string[] = [];
  let riskScore = 0;

  if (parsed.protocol === 'http:') {
    riskScore += 2;
    findings.push('Uses unencrypted HTTP instead of HTTPS.');
  } else {
    findings.push('Uses HTTPS transport encryption (note: scammers can also enable HTTPS).');
  }

  if (/^(\d{1,3}\.){3}\d{1,3}$/.test(host) || host.includes(':')) {
    riskScore += 4;
    findings.push(`Raw IP address host (${host}) — legitimate banks and agencies use registered domains.`);
  }

  if (URL_SHORTENERS.has(host)) {
    riskScore += 3;
    findings.push(`URL shortener (${host}) hides the real destination website.`);
  }

  if (parsed.username || parsed.password || trimmed.includes('@')) {
    riskScore += 3;
    findings.push('Contains "@" credential-trap syntax used to disguise the true host.');
  }

  const isKnownOfficial = OFFICIAL_HOSTS.has(host);
  const matchedKeywords = BRAND_LOOKALIKE_KEYWORDS.filter((kw) => host.includes(kw));

  if (!isKnownOfficial && matchedKeywords.length > 0) {
    riskScore += 4;
    findings.push(
      `Contains trusted Nigerian/brand keywords (${matchedKeywords.join(', ')}) on an unverified domain (${host}).`
    );
  }

  const labels = host.split('.');
  if (labels.length >= 4 && !isKnownOfficial) {
    riskScore += 2;
    findings.push(`Deep subdomain nesting (${labels.length} segments) often indicates subdomain spoofing.`);
  }

  if (/\.(xyz|top|click|info|tk|buzz)$/i.test(host)) {
    riskScore += 2;
    findings.push('Uses a high-abuse top-level domain (.xyz / .info / .top) common in phishing campaigns.');
  }

  if (isKnownOfficial && parsed.protocol === 'https:') {
    return {
      verdict: 'Verified Official Domain',
      severity: 'safe' as const,
      host,
      protocol: parsed.protocol,
      findings: [
        `Matches known official domain (${host}) over HTTPS.`,
        'Always verify the path and never share your PIN or OTP externally.',
      ],
    };
  }

  if (riskScore >= 4) {
    return {
      verdict: 'High Risk / Likely Phishing',
      severity: 'danger' as const,
      host,
      protocol: parsed.protocol,
      findings,
    };
  }

  if (riskScore >= 2) {
    return {
      verdict: 'Suspicious — Proceed With Caution',
      severity: 'warning' as const,
      host,
      protocol: parsed.protocol,
      findings,
    };
  }

  return {
    verdict: 'No Obvious Phishing Patterns Detected',
    severity: 'safe' as const,
    host,
    protocol: parsed.protocol,
    findings: [
      ...findings,
      'Still confirm the exact spelling of the brand domain before entering credentials.',
    ],
  };
}

const SAMPLE_URLS = [
  'http://gtbank-bvn-verify.com/portal/login',
  'https://bit.ly/nysc-clearance-ng',
  'http://197.210.84.12/dhl-ng-customs/pay',
  'https://jamb-efacility.org.ng.verify-portal.info/login',
  'https://paystack.com/receipts',
];

export const ToolkitPage: React.FC = () => {
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [urlInput, setUrlInput] = useState('http://gtbank-bvn-verify.com/portal/login');

  const pwdAnalysis = useMemo(() => analyzePassword(password), [password]);
  const urlAnalysis = useMemo(() => inspectUrl(urlInput), [urlInput]);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-50 tracking-tight">Security Toolkit</h1>
        <p className="text-sm text-slate-400 mt-1">
          Test password resilience locally in your browser and inspect suspicious links safely before clicking.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Tool 1: Password Strength & Crack-Time Analyzer */}
        <section className="rounded-xl bg-[#1E293B] border border-[#334155] p-6 space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <KeyRound className="w-5 h-5 text-[#38BDF8] shrink-0" />
              <div>
                <h2 className="text-lg font-semibold text-slate-50">
                  Password Strength & Crack-Time Analyzer
                </h2>
                <p className="text-xs text-slate-400">
                  Evaluated 100% locally in memory — never transmitted or stored.
                </p>
              </div>
            </div>
            <Lock className="w-4 h-4 text-[#10B981] shrink-0" />
          </div>

          <div>
            <label htmlFor="pwd-input" className="block text-xs font-medium text-slate-300 mb-1.5">
              Test a Password or Passphrase
            </label>
            <div className="relative">
              <input
                id="pwd-input"
                type={showPwd ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Try Lagos2026! vs Mango-Lagos-Bridge-84!"
                className="w-full rounded-lg bg-[#0F172A] border border-[#334155] pl-3.5 pr-10 py-2.5 text-sm font-mono-code text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-[#38BDF8]"
              />
              <button
                type="button"
                onClick={() => setShowPwd((v) => !v)}
                aria-label={showPwd ? 'Hide password' : 'Show password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-200"
              >
                {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Strength Bar */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-200">{pwdAnalysis.label}</span>
              <span className="font-mono-code text-slate-400 tabular-nums">
                {pwdAnalysis.entropyBits} bits entropy
              </span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-[#0F172A] overflow-hidden border border-[#334155]">
              <div
                className="h-full transition-all duration-300"
                style={{
                  width: `${pwdAnalysis.score}%`,
                  backgroundColor: pwdAnalysis.color,
                }}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-lg bg-[#0F172A] border border-[#334155] p-3.5">
              <div className="text-xs text-slate-400">Est. Brute-Force Time</div>
              <div className="font-mono-code text-base font-semibold text-slate-100 mt-1 tabular-nums">
                {pwdAnalysis.crackTime}
              </div>
            </div>
            <div className="rounded-lg bg-[#0F172A] border border-[#334155] p-3.5">
              <div className="text-xs text-slate-400">Character Length</div>
              <div className="font-mono-code text-base font-semibold text-slate-100 mt-1 tabular-nums">
                {password.length} chars
              </div>
            </div>
          </div>

          <div className="pt-2 border-t border-[#334155]">
            <h3 className="text-xs font-semibold text-slate-300 mb-2">Recommendations</h3>
            <ul className="space-y-1.5 text-xs text-slate-400 list-disc pl-4">
              {pwdAnalysis.tips.map((tip, i) => (
                <li key={i}>{tip}</li>
              ))}
            </ul>
          </div>
        </section>

        {/* Tool 2: Suspicious Link / URL Inspector */}
        <section className="rounded-xl bg-[#1E293B] border border-[#334155] p-6 space-y-5">
          <div className="flex items-center gap-2.5">
            <Link2 className="w-5 h-5 text-[#38BDF8] shrink-0" />
            <div>
              <h2 className="text-lg font-semibold text-slate-50">
                Suspicious Link / URL Inspector
              </h2>
              <p className="text-xs text-slate-400">
                Detects HTTP, raw IPs, URL shorteners, and Nigerian brand lookalikes without opening the link.
              </p>
            </div>
          </div>

          <div>
            <label htmlFor="url-input" className="block text-xs font-medium text-slate-300 mb-1.5">
              Paste URL to Inspect
            </label>
            <input
              id="url-input"
              type="text"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="https://example.com/login"
              className="w-full rounded-lg bg-[#0F172A] border border-[#334155] px-3.5 py-2.5 text-sm font-mono-code text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-[#38BDF8]"
            />
          </div>

          {/* Preset Test Samples */}
          <div>
            <div className="text-xs text-slate-400 mb-2">Sample Threat Links to Test:</div>
            <div className="flex flex-wrap gap-1.5">
              {SAMPLE_URLS.map((sample) => (
                <button
                  key={sample}
                  type="button"
                  onClick={() => setUrlInput(sample)}
                  className="px-2.5 py-1 rounded-md bg-[#0F172A] border border-[#334155] hover:border-[#38BDF8] text-xs font-mono-code text-slate-300 truncate max-w-[230px]"
                >
                  {sample.replace(/^https?:\/\//, '')}
                </button>
              ))}
            </div>
          </div>

          {urlAnalysis && (
            <div
              className={`rounded-xl p-4 border space-y-3 ${
                urlAnalysis.severity === 'danger'
                  ? 'bg-[#EF4444]/10 border-[#EF4444]/50'
                  : urlAnalysis.severity === 'warning'
                  ? 'bg-[#F59E0B]/10 border-[#F59E0B]/50'
                  : 'bg-[#10B981]/10 border-[#10B981]/50'
              }`}
            >
              <div className="flex items-center gap-2">
                {urlAnalysis.severity === 'danger' && (
                  <ShieldAlert className="w-5 h-5 text-[#EF4444] shrink-0" />
                )}
                {urlAnalysis.severity === 'warning' && (
                  <AlertTriangle className="w-5 h-5 text-[#F59E0B] shrink-0" />
                )}
                {urlAnalysis.severity === 'safe' && (
                  <ShieldCheck className="w-5 h-5 text-[#10B981] shrink-0" />
                )}
                <span className="text-sm font-bold text-slate-50">{urlAnalysis.verdict}</span>
              </div>

              <div className="rounded-lg bg-[#0F172A]/80 border border-[#334155] p-3 font-mono-code text-xs text-slate-300 space-y-1">
                <div>Protocol: {urlAnalysis.protocol}</div>
                <div className="break-all">Resolved Host: {urlAnalysis.host}</div>
              </div>

              <ul className="space-y-1.5 text-xs text-slate-200 list-disc pl-4">
                {urlAnalysis.findings.map((f, idx) => (
                  <li key={idx}>{f}</li>
                ))}
              </ul>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
