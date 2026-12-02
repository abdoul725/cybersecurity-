import React, { useState } from 'react';
import {
  ShieldCheck,
  ShieldAlert,
  Lock,
  Mail,
  User,
  ArrowRight,
  ArrowLeft,
  Building2,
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
  const [affiliation, setAffiliation] = useState('Student');
  const [departmentOrFaculty, setDepartmentOrFaculty] = useState(
    'Faculty of Computing and Information Technology'
  );
  const [staffOrRegNo, setStaffOrRegNo] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const routeForRole = (role: string): AppRoute =>
    role === 'analyst' || role === 'admin' ? 'soc' : 'incidents';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const user =
        mode === 'login'
          ? await loginWithEmail(email, password)
          : await registerWithEmail({
              fullName,
              email,
              password,
              affiliation,
              departmentOrFaculty,
              staffOrRegNo,
            });
      onNavigate(routeForRole(user.role));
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
      const user = await loginWithGoogle();
      onNavigate(routeForRole(user.role));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Google sign-in was cancelled or failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoLogin = async (role: 'reporter' | 'analyst' | 'admin') => {
    setError(null);
    setMode('login');
    setEmail(
      role === 'admin'
        ? 'ibrahim.kazaure@fud.edu.ng'
        : role === 'analyst'
        ? 'aisha.sani@fud.edu.ng'
        : 'musa.garba@fud.edu.ng'
    );
    setPassword('••••••••••••');
    setSubmitting(true);
    try {
      const user = await loginDemo(role);
      onNavigate(routeForRole(user.role));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Demo login failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0F172A] text-slate-100 flex flex-col">
      <header className="border-b border-[#334155] bg-[#0F172A]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => onNavigate('landing')}
            className="text-lg font-bold tracking-tight text-slate-50 font-display whitespace-nowrap"
          >
            FUD-CSIRT Portal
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
        <div className="w-full max-w-lg rounded-xl bg-[#1E293B] border border-[#334155] p-6 sm:p-8">
          <div className="mb-6">
            <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#38BDF8] mb-2">
              <Building2 className="w-3.5 h-3.5" />
              <span>Federal University Dutse</span>
            </div>
            <h1 className="text-2xl font-bold text-slate-50 tracking-tight">
              {mode === 'login' ? 'Sign in to FUD-CSIRT Portal' : 'Register FUD Reporter Account'}
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Submit campus cybersecurity incidents, track updates, or access the ICT SOC workbench.
            </p>
          </div>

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
            <div className="mb-4 flex items-start gap-2.5 rounded-lg bg-[#EF4444]/10 border border-[#EF4444]/40 px-3.5 py-2.5 text-sm text-red-200">
              <ShieldAlert className="w-4 h-4 text-[#EF4444] shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <>
                <div>
                  <label htmlFor="reg-name" className="block text-xs font-medium text-slate-300 mb-1.5">
                    Full Name
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      id="reg-name"
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Sadiq Abubakar"
                      className="w-full rounded-lg bg-[#0F172A] border border-[#334155] pl-9 pr-3 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-[#38BDF8]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="reg-affiliation" className="block text-xs font-medium text-slate-300 mb-1.5">
                      Affiliation
                    </label>
                    <select
                      id="reg-affiliation"
                      value={affiliation}
                      onChange={(e) => setAffiliation(e.target.value)}
                      className="w-full rounded-lg bg-[#0F172A] border border-[#334155] px-3 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-[#38BDF8]"
                    >
                      <option value="Student">Student</option>
                      <option value="Academic Staff">Academic Staff</option>
                      <option value="Non-Teaching Staff">Non-Teaching Staff</option>
                      <option value="ICT / CSIRT">ICT / CSIRT</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="reg-id" className="block text-xs font-medium text-slate-300 mb-1.5">
                      Matric / Staff No. (optional)
                    </label>
                    <input
                      id="reg-id"
                      type="text"
                      value={staffOrRegNo}
                      onChange={(e) => setStaffOrRegNo(e.target.value)}
                      placeholder="FUD/CSC/22/1045"
                      className="w-full rounded-lg bg-[#0F172A] border border-[#334155] px-3 py-2.5 text-sm font-mono-code text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-[#38BDF8]"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="reg-dept" className="block text-xs font-medium text-slate-300 mb-1.5">
                    Department or Faculty
                  </label>
                  <select
                    id="reg-dept"
                    value={departmentOrFaculty}
                    onChange={(e) => setDepartmentOrFaculty(e.target.value)}
                    className="w-full rounded-lg bg-[#0F172A] border border-[#334155] px-3 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-[#38BDF8]"
                  >
                    <option value="Faculty of Computing and Information Technology">
                      Faculty of Computing and Information Technology
                    </option>
                    <option value="Faculty of Science">Faculty of Science</option>
                    <option value="Faculty of Arts and Social Sciences">
                      Faculty of Arts and Social Sciences
                    </option>
                    <option value="Faculty of Agriculture">Faculty of Agriculture</option>
                    <option value="College of Medicine and Allied Medical Sciences">
                      College of Medicine and Allied Medical Sciences
                    </option>
                    <option value="ICT Directorate">ICT Directorate</option>
                    <option value="Registry">Registry</option>
                    <option value="University Library">University Library</option>
                  </select>
                </div>
              </>
            )}

            <div>
              <label htmlFor="login-email" className="block text-xs font-medium text-slate-300 mb-1.5">
                University / Personal Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="login-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@fud.edu.ng"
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
              <span>{submitting ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Account'}</span>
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

          {/* One-Click Demo Role Switcher for Presentation */}
          <div className="mt-6 pt-5 border-t border-[#334155]">
            <p className="text-xs text-slate-400 mb-3">
              One-Click Demo Role Switcher (Presentation Mode)
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleDemoLogin('reporter')}
                className="flex-1 min-w-[140px] py-2.5 px-3 rounded-lg bg-[#0F172A]/80 border border-[#334155] hover:border-[#38BDF8] text-xs font-medium text-slate-200 transition-colors whitespace-nowrap"
              >
                Demo Student Reporter
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleDemoLogin('analyst')}
                className="flex-1 min-w-[140px] py-2.5 px-3 rounded-lg bg-[#0F172A]/80 border border-[#334155] hover:border-[#10B981] text-xs font-medium text-emerald-300 transition-colors whitespace-nowrap"
              >
                Demo CSIRT Analyst
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleDemoLogin('admin')}
                className="flex-1 min-w-[140px] py-2.5 px-3 rounded-lg bg-[#0F172A]/80 border border-[#334155] hover:border-[#F59E0B] text-xs font-medium text-amber-300 transition-colors whitespace-nowrap"
              >
                Demo ICT Admin
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
