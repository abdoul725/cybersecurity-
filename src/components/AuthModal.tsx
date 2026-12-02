import React, { useState } from 'react';
import { ShieldCheck, ShieldAlert, X, Lock, Mail, User, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface AuthModalProps {
  onSuccessNavigate: (role: string) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({ onSuccessNavigate }) => {
  const {
    authModalOpen,
    closeAuthModal,
    authModalTab,
    setAuthModalTab,
    loginWithEmail,
    registerWithEmail,
    loginWithGoogle,
    loginDemo,
  } = useAuth();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!authModalOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (authModalTab === 'login') {
        await loginWithEmail(email, password);
        onSuccessNavigate('user');
      } else {
        await registerWithEmail(fullName, email, password);
        onSuccessNavigate('user');
      }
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
      onSuccessNavigate('user');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Google sign-in was cancelled or failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemo = async (role: 'user' | 'admin') => {
    setError(null);
    setSubmitting(true);
    try {
      await loginDemo(role);
      onSuccessNavigate(role);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Demo sign-in failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="w-full max-w-md rounded-xl bg-[#1E293B] border border-[#334155] p-6 sm:p-8 shadow-2xl">
        <div className="flex items-start justify-between gap-4 mb-6">
          <div>
            <h2 id="auth-modal-title" className="text-xl font-bold text-slate-50 tracking-tight">
              {authModalTab === 'login' ? 'Sign in to CyberGuard NG' : 'Create your CyberGuard account'}
            </h2>
            <p className="text-sm text-slate-400 mt-1">
              Track your Cyber Resilience Score, badges, and phishing defense progress.
            </p>
          </div>
          <button
            type="button"
            onClick={closeAuthModal}
            aria-label="Close sign-in dialog"
            className="p-2 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors focus-visible:outline-2 focus-visible:outline-[#38BDF8]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Segmented Tab Switch */}
        <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[#0F172A] border border-[#334155] mb-6">
          <button
            type="button"
            onClick={() => {
              setAuthModalTab('login');
              setError(null);
            }}
            className={`py-2 px-3 rounded-md text-sm font-medium transition-colors whitespace-nowrap ${
              authModalTab === 'login'
                ? 'bg-[#1E293B] text-[#38BDF8] border border-[#334155]'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setAuthModalTab('register');
              setError(null);
            }}
            className={`py-2 px-3 rounded-md text-sm font-medium transition-colors whitespace-nowrap ${
              authModalTab === 'register'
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
          {authModalTab === 'register' && (
            <div>
              <label htmlFor="auth-fullname" className="block text-xs font-medium text-slate-300 mb-1.5">
                Full Name
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="auth-fullname"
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
            <label htmlFor="auth-email" className="block text-xs font-medium text-slate-300 mb-1.5">
              Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                id="auth-email"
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
            <label htmlFor="auth-password" className="block text-xs font-medium text-slate-300 mb-1.5">
              Password {authModalTab === 'register' && <span className="text-slate-500">(min 8 chars)</span>}
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                id="auth-password"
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
            <span>{submitting ? 'Please wait...' : authModalTab === 'login' ? 'Sign In' : 'Create Account'}</span>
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

        {/* Project Defense Demo Access */}
        <div className="mt-6 pt-5 border-t border-[#334155]">
          <p className="text-xs text-slate-400 mb-3">
            Quick Demo Access (for evaluation & project defense)
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={submitting}
              onClick={() => handleDemo('user')}
              className="py-2 px-3 rounded-lg bg-[#0F172A] border border-[#334155] hover:border-[#38BDF8] text-xs font-medium text-slate-200 transition-colors whitespace-nowrap"
            >
              Login as Demo Student
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => handleDemo('admin')}
              className="py-2 px-3 rounded-lg bg-[#0F172A] border border-[#334155] hover:border-[#F59E0B] text-xs font-medium text-amber-300 transition-colors whitespace-nowrap"
            >
              Login as Demo Admin
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
