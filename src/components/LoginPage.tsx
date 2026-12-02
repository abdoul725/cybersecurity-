import React, { useState } from 'react';
import {
  ShieldCheck,
  ShieldAlert,
  Lock,
  Mail,
  User,
  ArrowRight,
  ArrowLeft,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { AppRoute } from '../types';

interface LoginPageProps {
  onNavigate: (route: AppRoute) => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ onNavigate }) => {
  const { loginWithEmail, registerWithEmail, loginWithGoogle, loginDemo } = useAuth();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await loginWithEmail(email, password);
      } else {
        await registerWithEmail(fullName, email, password);
      }
      onNavigate('dashboard');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogle = async () => {
    setError(null);
    setSubmitting(true);
    try {
      await loginWithGoogle();
      onNavigate('dashboard');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Google sign-in was cancelled or failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoLogin = async (role: 'user' | 'admin') => {
    setError(null);
    setMode('login');
    setEmail(
      role === 'admin'
        ? 'admin.defense@demo.cyberguard.ng'
        : 'tunde.adebayo@demo.cyberguard.ng'
    );
    setPassword('••••••••••••');
    setSubmitting(true);
    try {
      await loginDemo(role);
      onNavigate(role === 'admin' ? 'admin' : 'dashboard');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Demo login failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0F172A] text-slate-100 flex flex-col">
      {/* Top Bar */}
      <header className="border-b border-[#334155] bg-[#0F172A]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => onNavigate('landing')}
            className="text-lg font-bold tracking-tight text-slate-50 font-display whitespace-nowrap"
          >
            CyberGuard NG
          </button>

          <button
            type="button"
            onClick={() => onNavigate('landing')}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-300 hover:text-[#38BDF8] whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Home</span>
          </button>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-md rounded-xl bg-[#1E293B] border border-[#334155] p-6 sm:p-8">
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-slate-50 tracking-tight">
              {mode === 'login' ? 'Sign in to CyberGuard NG' : 'Create your CyberGuard account'}
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Access your phishing simulator, defense modules, and Cyber Resilience Score.
            </p>
          </div>

          {/* Segmented Switch */}
          <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[#0F172A] border border-[#334155] mb-6">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`py-2 px-3 rounded-md text-sm font-medium transition-colors whitespace-nowrap ${
                mode === 'login'
                  ? 'bg-[#1E293B] text-[#38BDF8] border border-[#334155]'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
              }}
              className={`py-2 px-3 rounded-md text-sm font-medium transition-colors whitespace-nowrap ${
                mode === 'register'
                  ? 'bg-[#1E293B] text-[#38BDF8] border border-[#334155]'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Create Account
            </button>
          </div>

          {error && (
            <div className="mb-4 flex items-start gap-2.5 rounded-lg bg-[#EF4444]/10 border border-[#EF4444]/40 px-3.5 py-2.5 text-sm text-[#FCA5A5]">
              <ShieldAlert className="w-4 h-4 text-[#EF4444] shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label htmlFor="login-fullname" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Full Name
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="login-fullname"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Adaobi Nwosu"
                    className="w-full rounded-lg bg-[#0F172A] border border-[#334155] pl-9 pr-3 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-[#38BDF8]"
                  />
                </div>
              </div>
            )}

            <div>
              <label htmlFor="login-email" className="block text-xs font-medium text-slate-300 mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="login-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@organization.ng"
                  className="w-full rounded-lg bg-[#0F172A] border border-[#334155] pl-9 pr-3 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-[#38BDF8]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="login-password" className="block text-xs font-medium text-slate-300 mb-1.5">
                Password {mode === 'register' && <span className="text-slate-500">(min 8 chars)</span>}
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="login-password"
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full rounded-lg bg-[#0F172A] border border-[#334155] pl-9 pr-3 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-[#38BDF8]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full flex items-center justify-center gap-2 rounded-lg bg-[#38BDF8] text-[#0F172A] font-semibold text-sm py-2.5 px-4 hover:bg-[#7DD3FC] transition-colors disabled:opacity-60 whitespace-nowrap"
            >
              <span>{submitting ? 'Signing in...' : mode === 'login' ? 'Sign In' : 'Create Account'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="my-5 flex items-center gap-3">
            <div className="h-px flex-1 bg-[#334155]" />
            <span className="text-xs text-slate-400">or continue with</span>
            <div className="h-px flex-1 bg-[#334155]" />
          </div>

          <button
            type="button"
            onClick={handleGoogle}
            disabled={submitting}
            className="w-full flex items-center justify-center gap-2.5 rounded-lg bg-[#0F172A] border border-[#334155] text-slate-100 text-sm font-medium py-2.5 px-4 hover:border-slate-500 transition-colors disabled:opacity-60 whitespace-nowrap"
          >
            <ShieldCheck className="w-4 h-4 text-[#38BDF8]" />
            <span>Sign in with Google</span>
          </button>

          {/* Subtle One-Click Demo Quick-Fill Login Buttons */}
          <div className="mt-6 pt-5 border-t border-[#334155]">
            <p className="text-xs text-slate-400 mb-3">
              Demo Presentation Access
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleDemoLogin('user')}
                className="py-2 px-3 rounded-lg bg-[#0F172A]/70 border border-[#334155] hover:border-[#38BDF8] text-xs font-medium text-slate-300 hover:text-slate-100 transition-colors whitespace-nowrap"
              >
                Login as Demo Student
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleDemoLogin('admin')}
                className="py-2 px-3 rounded-lg bg-[#0F172A]/70 border border-[#334155] hover:border-[#F59E0B]/70 text-xs font-medium text-slate-300 hover:text-amber-300 transition-colors whitespace-nowrap"
              >
                Login as Demo Admin
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
