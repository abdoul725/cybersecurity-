/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AuthModal } from './components/AuthModal';
import { LandingPage } from './components/LandingPage';
import { AppShell } from './components/AppShell';
import { DashboardPage } from './components/DashboardPage';
import { SimulatorPage } from './components/SimulatorPage';
import { LearnPage } from './components/LearnPage';
import { ToolkitPage } from './components/ToolkitPage';
import { AdminPage } from './components/AdminPage';
import { LoginPage } from './components/LoginPage';
import type { AppRoute } from './types';

function routeFromPath(pathname: string): AppRoute {
  const clean = pathname.replace(/\/+$/, '') || '/';
  switch (clean) {
    case '/login':
      return 'login';
    case '/dashboard':
      return 'dashboard';
    case '/simulator':
      return 'simulator';
    case '/learn':
      return 'learn';
    case '/tools':
      return 'tools';
    case '/admin':
      return 'admin';
    default:
      return 'landing';
  }
}

function pathFromRoute(route: AppRoute): string {
  return route === 'landing' ? '/' : `/${route}`;
}

const AppRouter: React.FC = () => {
  const { profile, loading, openAuthModal } = useAuth();
  const [route, setRoute] = useState<AppRoute>(() => routeFromPath(window.location.pathname));

  const navigate = useCallback((nextRoute: AppRoute) => {
    setRoute(nextRoute);
    const targetPath = pathFromRoute(nextRoute);
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setRoute(routeFromPath(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const handleProtectedNavigate = useCallback(
    (target: AppRoute) => {
      if (target !== 'landing' && target !== 'login' && !profile) {
        openAuthModal('login');
        return;
      }
      navigate(target);
    },
    [profile, navigate, openAuthModal]
  );

  const handleAuthSuccess = useCallback(
    (role: string) => {
      if (role === 'admin') {
        navigate('admin');
      } else if (route === 'landing') {
        navigate('dashboard');
      }
    },
    [navigate, route]
  );

  const renderWorkspaceContent = () => {
    if (loading) {
      return (
        <div className="rounded-xl bg-[#1E293B] border border-[#334155] p-8 text-sm text-slate-400">
          Restoring session...
        </div>
      );
    }

    if (!profile) {
      return (
        <div className="rounded-xl bg-[#1E293B] border border-[#334155] p-8 text-center space-y-4">
          <h2 className="text-xl font-bold text-slate-50">Sign in required</h2>
          <p className="text-sm text-slate-400 max-w-md mx-auto">
            Sign in with your email, Google account, or quick demo credentials to track your Cyber Resilience Score.
          </p>
          <div className="flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => openAuthModal('login')}
              className="px-4 py-2 rounded-lg bg-[#38BDF8] text-[#0F172A] text-sm font-semibold"
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => navigate('landing')}
              className="px-4 py-2 rounded-lg bg-[#0F172A] border border-[#334155] text-sm text-slate-300"
            >
              Back to Home
            </button>
          </div>
        </div>
      );
    }

    if (route === 'admin') {
      if (profile.role !== 'admin') {
        return (
          <div className="rounded-xl bg-[#1E293B] border border-[#EF4444]/40 p-8 text-center space-y-4">
            <h2 className="text-xl font-bold text-slate-50">Administrator Access Required</h2>
            <p className="text-sm text-slate-400 max-w-md mx-auto">
              This section is restricted to accounts with the admin role. Use the Demo Admin button on the sign-in dialog to explore analytics.
            </p>
            <button
              type="button"
              onClick={() => navigate('dashboard')}
              className="px-4 py-2 rounded-lg bg-[#38BDF8] text-[#0F172A] text-sm font-semibold"
            >
              Return to Dashboard
            </button>
          </div>
        );
      }
      return <AdminPage />;
    }

    switch (route) {
      case 'simulator':
        return <SimulatorPage />;
      case 'learn':
        return <LearnPage />;
      case 'tools':
        return <ToolkitPage />;
      case 'dashboard':
      default:
        return <DashboardPage onNavigate={handleProtectedNavigate} />;
    }
  };

  return (
    <>
      {route === 'landing' ? (
        <LandingPage onNavigate={handleProtectedNavigate} />
      ) : route === 'login' ? (
        <LoginPage onNavigate={navigate} />
      ) : (
        <AppShell activeRoute={route} onNavigate={handleProtectedNavigate}>
          {renderWorkspaceContent()}
        </AppShell>
      )}
      <AuthModal onSuccessNavigate={handleAuthSuccess} />
    </>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <AppRouter />
    </AuthProvider>
  );
}
