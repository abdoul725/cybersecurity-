/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LandingPage } from './components/LandingPage';
import { LoginPage } from './components/LoginPage';
import { AppShell } from './components/AppShell';
import { ReportIncidentPage } from './components/ReportIncidentPage';
import { IncidentsListPage } from './components/IncidentsListPage';
import { IncidentDetailPage } from './components/IncidentDetailPage';
import { SocWorkbenchPage } from './components/SocWorkbenchPage';
import { AnalyticsPage } from './components/AnalyticsPage';
import type { AppRoute } from './types';

function parseLocation(pathname: string): { route: AppRoute; incidentId: string | null } {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/login') return { route: 'login', incidentId: null };
  if (clean === '/report') return { route: 'report', incidentId: null };
  if (clean === '/incidents') return { route: 'incidents', incidentId: null };
  if (clean.startsWith('/incidents/')) {
    const id = decodeURIComponent(clean.slice('/incidents/'.length)).trim();
    if (id) return { route: 'incident-detail', incidentId: id };
    return { route: 'incidents', incidentId: null };
  }
  if (clean === '/soc') return { route: 'soc', incidentId: null };
  if (clean === '/analytics') return { route: 'analytics', incidentId: null };
  return { route: 'landing', incidentId: null };
}

function buildPath(route: AppRoute, incidentId: string | null): string {
  if (route === 'landing') return '/';
  if (route === 'incident-detail' && incidentId) {
    return `/incidents/${encodeURIComponent(incidentId)}`;
  }
  if (route === 'incident-detail') return '/incidents';
  return `/${route}`;
}

const AppRouter: React.FC = () => {
  const { profile, loading } = useAuth();
  const initial = parseLocation(window.location.pathname);
  const [route, setRoute] = useState<AppRoute>(initial.route);
  const [selectedIncidentId, setSelectedIncidentId] = useState<string | null>(initial.incidentId);

  const navigate = useCallback((nextRoute: AppRoute, incidentId: string | null = null) => {
    setRoute(nextRoute);
    setSelectedIncidentId(incidentId);
    const targetPath = buildPath(nextRoute, incidentId);
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  useEffect(() => {
    const onPopState = () => {
      const parsed = parseLocation(window.location.pathname);
      setRoute(parsed.route);
      setSelectedIncidentId(parsed.incidentId);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const handleProtectedNavigate = useCallback(
    (target: AppRoute, incidentId: string | null = null) => {
      if (target !== 'landing' && target !== 'login' && !profile && !loading) {
        navigate('login');
        return;
      }
      navigate(target, incidentId);
    },
    [profile, loading, navigate]
  );

  const openIncident = useCallback(
    (id: string) => {
      handleProtectedNavigate('incident-detail', id);
    },
    [handleProtectedNavigate]
  );

  const renderWorkspaceContent = () => {
    if (loading) {
      return (
        <div className="rounded-xl bg-[#1E293B] border border-[#334155] p-8 text-sm text-slate-400">
          Restoring FUD-CSIRT session...
        </div>
      );
    }

    if (!profile) {
      return (
        <div className="rounded-xl bg-[#1E293B] border border-[#334155] p-8 text-center space-y-4">
          <h2 className="text-xl font-bold text-slate-50">Authentication Required</h2>
          <p className="text-sm text-slate-400 max-w-md mx-auto">
            Sign in with your Federal University Dutse account or one of the demo accounts to report and track security incidents.
          </p>
          <div className="flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => navigate('login')}
              className="px-4 py-2 rounded-lg bg-[#38BDF8] text-[#0F172A] text-sm font-semibold hover:bg-[#7DD3FC]"
            >
              Go to Sign In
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

    if (route === 'soc') {
      if (profile.role !== 'analyst' && profile.role !== 'admin') {
        return (
          <div className="rounded-xl bg-[#1E293B] border border-[#EF4444]/40 p-8 text-center space-y-4">
            <h2 className="text-xl font-bold text-slate-50">SOC / CSIRT Clearance Required</h2>
            <p className="text-sm text-slate-400 max-w-md mx-auto">
              This workbench is restricted to FUD ICT / CSIRT Analysts and Administrators. Use a Demo Analyst or Demo Admin login to inspect triage tools.
            </p>
            <button
              type="button"
              onClick={() => navigate('incidents')}
              className="px-4 py-2 rounded-lg bg-[#38BDF8] text-[#0F172A] text-sm font-semibold"
            >
              Return to My Incidents
            </button>
          </div>
        );
      }
      return <SocWorkbenchPage onOpenIncident={openIncident} />;
    }

    if (route === 'incident-detail' && selectedIncidentId) {
      return (
        <IncidentDetailPage
          incidentId={selectedIncidentId}
          onBack={() =>
            navigate(
              profile.role === 'analyst' || profile.role === 'admin' ? 'soc' : 'incidents'
            )
          }
        />
      );
    }

    switch (route) {
      case 'report':
        return <ReportIncidentPage onViewIncident={openIncident} />;
      case 'analytics':
        return <AnalyticsPage />;
      case 'incidents':
      default:
        return (
          <IncidentsListPage
            onSelectIncident={openIncident}
            onReportNew={() => handleProtectedNavigate('report')}
          />
        );
    }
  };

  if (route === 'landing') {
    return <LandingPage onNavigate={(target) => handleProtectedNavigate(target)} />;
  }

  if (route === 'login') {
    return <LoginPage onNavigate={(target) => navigate(target)} />;
  }

  return (
    <AppShell activeRoute={route} onNavigate={(target) => handleProtectedNavigate(target)}>
      {renderWorkspaceContent()}
    </AppShell>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <AppRouter />
    </AuthProvider>
  );
}
