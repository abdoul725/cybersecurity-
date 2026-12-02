import React, { useState } from 'react';
import {
  FilePlus2,
  FolderKanban,
  Shield,
  BarChart3,
  LogOut,
  Menu,
  X,
  Home,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { AppRoute } from '../types';

interface AppShellProps {
  activeRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  children: React.ReactNode;
}

const ROUTE_TITLES: Record<AppRoute, string> = {
  landing: 'Overview',
  login: 'Sign In',
  report: 'Workspace / Report Incident',
  incidents: 'Workspace / Incidents',
  'incident-detail': 'Workspace / Incident Timeline',
  soc: 'SOC / Analyst & Admin Workbench',
  analytics: 'Workspace / Analytics & Trends',
};

export const AppShell: React.FC<AppShellProps> = ({ activeRoute, onNavigate, children }) => {
  const { profile, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isSoc = profile?.role === 'analyst' || profile?.role === 'admin';

  const navItems: Array<{ route: AppRoute; label: string; icon: React.ReactNode; socOnly?: boolean }> = [
    {
      route: 'incidents',
      label: isSoc ? 'All Incidents' : 'My Incidents',
      icon: <FolderKanban className="w-4 h-4 shrink-0" />,
    },
    {
      route: 'report',
      label: 'Report Incident',
      icon: <FilePlus2 className="w-4 h-4 shrink-0" />,
    },
    {
      route: 'soc',
      label: 'SOC Workbench',
      icon: <Shield className="w-4 h-4 shrink-0" />,
      socOnly: true,
    },
    {
      route: 'analytics',
      label: 'Analytics & Trends',
      icon: <BarChart3 className="w-4 h-4 shrink-0" />,
    },
  ];

  const visibleNav = navItems.filter((item) => !item.socOnly || isSoc);

  const handleSelect = (route: AppRoute) => {
    onNavigate(route);
    setMobileMenuOpen(false);
  };

  const handleSignOut = async () => {
    await logout();
    onNavigate('landing');
  };

  return (
    <div className="min-h-screen bg-[#0F172A] text-slate-100 flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-[#1E293B] border-r border-[#334155] print:hidden">
        <div className="h-16 px-6 flex items-center border-b border-[#334155]">
          <button
            type="button"
            onClick={() => handleSelect('landing')}
            className="text-lg font-bold tracking-tight text-slate-50 font-display whitespace-nowrap"
          >
            FUD-CSIRT Portal
          </button>
        </div>

        <nav className="flex-1 px-3 py-5 space-y-1">
          {visibleNav.map((item) => {
            const active =
              activeRoute === item.route ||
              (item.route === 'incidents' && activeRoute === 'incident-detail');
            return (
              <button
                key={item.route}
                type="button"
                onClick={() => handleSelect(item.route)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#38BDF8]/15 text-[#38BDF8] border border-[#38BDF8]/30'
                    : 'text-slate-300 hover:bg-[#0F172A]/60 hover:text-slate-100 border border-transparent'
                }`}
              >
                {item.icon}
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#334155] space-y-3">
          {profile && (
            <div className="px-2 space-y-0.5">
              <div className="text-sm font-semibold text-slate-100 truncate">
                {profile.fullName}
              </div>
              <div className="text-xs text-[#38BDF8] capitalize">
                {profile.role} · {profile.affiliation}
              </div>
              <div className="text-xs text-slate-400 truncate">
                {profile.departmentOrFaculty}
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => handleSelect('landing')}
              className="flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg bg-[#0F172A] border border-[#334155] text-xs font-medium text-slate-300 hover:text-slate-100 whitespace-nowrap"
            >
              <Home className="w-3.5 h-3.5" />
              <span>Home</span>
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              className="flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg bg-[#0F172A] border border-[#334155] text-xs font-medium text-slate-300 hover:text-red-300 whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 print:pl-0 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-14 sm:h-16 bg-[#0F172A]/95 backdrop-blur-md border-b border-[#334155] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 print:hidden">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              className="lg:hidden p-2 rounded-lg bg-[#1E293B] border border-[#334155] text-slate-200"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
            <span className="text-sm font-medium text-slate-300 truncate">
              {ROUTE_TITLES[activeRoute]}
            </span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => handleSelect('report')}
              className="px-3.5 py-1.5 rounded-lg bg-[#38BDF8] text-[#0F172A] text-xs font-semibold hover:bg-[#7DD3FC] transition-colors whitespace-nowrap shrink-0"
            >
              Report Incident
            </button>
          </div>
        </header>

        {mobileMenuOpen && (
          <div className="lg:hidden bg-[#1E293B] border-b border-[#334155] px-4 py-3 space-y-1 print:hidden">
            {visibleNav.map((item) => {
              const active = activeRoute === item.route;
              return (
                <button
                  key={item.route}
                  type="button"
                  onClick={() => handleSelect(item.route)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium ${
                    active ? 'bg-[#38BDF8]/15 text-[#38BDF8]' : 'text-slate-300'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              );
            })}
            <div className="pt-2 border-t border-[#334155] flex items-center justify-between">
              <button
                type="button"
                onClick={() => handleSelect('landing')}
                className="text-xs text-slate-300 py-2 px-2"
              >
                Landing Page
              </button>
              <button
                type="button"
                onClick={handleSignOut}
                className="text-xs text-red-300 py-2 px-2"
              >
                Sign Out
              </button>
            </div>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 lg:p-8 print:p-0 max-w-7xl print:max-w-none w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
};
