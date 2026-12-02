import React, { useEffect, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import {
  ShieldAlert,
  Clock,
  CheckCircle2,
  BarChart3,
  AlertTriangle,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { AnalyticsData } from '../types';

const SEVERITY_COLORS: Record<string, string> = {
  Critical: '#EF4444',
  High: '#F97316',
  Medium: '#F59E0B',
  Low: '#10B981',
};

const STATUS_COLORS: Record<string, string> = {
  Submitted: '#94A3B8',
  Triaged: '#38BDF8',
  Investigating: '#F59E0B',
  Contained: '#A78BFA',
  Resolved: '#10B981',
  Closed: '#475569',
};

function shortCategoryLabel(name: string): string {
  if (name.includes('Phishing')) return 'Phishing';
  if (name.includes('Account')) return 'Account Compromise';
  if (name.includes('Malware')) return 'Malware';
  if (name.includes('Network')) return 'Network & Wi-Fi';
  if (name.includes('Unauthorized')) return 'Data Exposure';
  if (name.includes('Defacement')) return 'Service Disruption';
  return name;
}

function shortLocationLabel(name: string): string {
  if (name.includes('Main Campus')) return 'Main Campus';
  if (name.includes('ICT')) return 'ICT Centre / Lab';
  if (name.includes('Library')) return 'Library';
  if (name.includes('Departmental')) return 'Faculty / Dept';
  if (name.includes('Hostel')) return 'Hostels';
  if (name.includes('Off-Campus')) return 'Off-Campus';
  return name;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ value: number; name?: string }>;
  label?: string;
}

const DarkChartTooltip: React.FC<CustomTooltipProps> = ({ active, payload, label }) => {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0];
  return (
    <div className="rounded-lg bg-[#0F172A] border border-[#334155] px-3 py-2 text-xs shadow-lg">
      <div className="font-semibold text-slate-100 mb-0.5">{label ?? item.name}</div>
      <div className="text-[#38BDF8] tabular-nums font-mono-code">
        {item.value} {item.value === 1 ? 'incident' : 'incidents'}
      </div>
    </div>
  );
};

export const AnalyticsPage: React.FC = () => {
  const { apiFetch } = useAuth();
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const loadAnalytics = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await apiFetch('/api/analytics');
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || 'Failed to load analytics.');
        if (active) setData(json);
      } catch (err: unknown) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load analytics data.');
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    loadAnalytics();
    return () => {
      active = false;
    };
  }, [apiFetch]);

  if (loading) {
    return (
      <div className="rounded-xl bg-[#1E293B] border border-[#334155] p-8 text-sm text-slate-400">
        Loading FUD-CSIRT threat metrics and trends...
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-xl bg-[#1E293B] border border-[#EF4444]/40 p-6 text-sm text-red-200">
        {error || 'Analytics data unavailable.'}
      </div>
    );
  }

  const categoryData = data.byCategory.map((item) => ({
    ...item,
    shortName: shortCategoryLabel(item.name),
  }));

  const locationData = data.byLocation.map((item) => ({
    ...item,
    shortName: shortLocationLabel(item.name),
  }));

  const severityTotal = data.bySeverity.reduce((sum, item) => sum + item.count, 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-50">Campus Incident Analytics & Trends</h1>
        <p className="text-sm text-slate-400 mt-1">
          Aggregated incident distribution across Federal University Dutse systems, severities, and campus zones.
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl bg-[#1E293B] border border-[#334155] p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-400">
            <span>Total Incidents</span>
            <BarChart3 className="w-4 h-4 text-[#38BDF8]" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-50 tabular-nums">
            {data.totals.totalIncidents}
          </div>
          <div className="mt-1 text-xs text-slate-400">Logged across FUD systems</div>
        </div>

        <div className="rounded-xl bg-[#1E293B] border border-[#334155] p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-400">
            <span>Open / Active Cases</span>
            <Clock className="w-4 h-4 text-[#F59E0B]" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-50 tabular-nums">
            {data.totals.openIncidents}
          </div>
          <div className="mt-1 text-xs text-slate-400">Submitted through Contained</div>
        </div>

        <div className="rounded-xl bg-[#1E293B] border border-[#334155] p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-400">
            <span>Resolved / Closed</span>
            <CheckCircle2 className="w-4 h-4 text-[#10B981]" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-50 tabular-nums">
            {data.totals.resolvedCount}
          </div>
          <div className="mt-1 text-xs text-slate-400">Completed remediation</div>
        </div>

        <div className="rounded-xl bg-[#1E293B] border border-[#334155] p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-400">
            <span>Resolution Rate</span>
            <ShieldCheck className="w-4 h-4 text-[#10B981]" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-50 tabular-nums">
            {data.totals.resolutionRate}%
          </div>
          <div className="mt-1 text-xs text-slate-400">Closed vs total reported</div>
        </div>
      </div>

      {/* Primary Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Incidents by Category */}
        <section className="rounded-xl bg-[#1E293B] border border-[#334155] p-5 sm:p-6">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-slate-100">Incidents by Threat Category</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Distribution of reported vectors targeting campus infrastructure and accounts.
            </p>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={categoryData}
                layout="vertical"
                margin={{ top: 4, right: 20, left: 10, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" horizontal={false} />
                <XAxis
                  type="number"
                  allowDecimals={false}
                  stroke="#94A3B8"
                  tick={{ fill: '#94A3B8', fontSize: 12 }}
                />
                <YAxis
                  type="category"
                  dataKey="shortName"
                  width={130}
                  stroke="#94A3B8"
                  tick={{ fill: '#CBD5E1', fontSize: 12 }}
                />
                <Tooltip
                  cursor={{ fill: '#0F172A', opacity: 0.45 }}
                  content={<DarkChartTooltip />}
                />
                <Bar dataKey="count" fill="#38BDF8" radius={[0, 4, 4, 0]} barSize={22} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Incidents by Severity */}
        <section className="rounded-xl bg-[#1E293B] border border-[#334155] p-5 sm:p-6">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-slate-100">Severity Breakdown</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Proportion of Critical, High, Medium, and Low severity reports.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-5 gap-4 items-center">
            <div className="sm:col-span-3 h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data.bySeverity}
                    dataKey="count"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={56}
                    outerRadius={86}
                    paddingAngle={3}
                  >
                    {data.bySeverity.map((entry) => (
                      <Cell
                        key={entry.name}
                        fill={SEVERITY_COLORS[entry.name] || '#38BDF8'}
                        stroke="#0F172A"
                        strokeWidth={2}
                      />
                    ))}
                  </Pie>
                  <Tooltip content={<DarkChartTooltip />} />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="sm:col-span-2 space-y-3">
              {data.bySeverity.map((item) => {
                const pct =
                  severityTotal > 0 ? Math.round((item.count / severityTotal) * 100) : 0;
                const Icon =
                  item.name === 'Critical' || item.name === 'High'
                    ? ShieldAlert
                    : item.name === 'Medium'
                    ? AlertTriangle
                    : ShieldCheck;
                return (
                  <div
                    key={item.name}
                    className="flex items-center justify-between text-xs border-b border-[#334155]/60 pb-2 last:border-b-0 last:pb-0"
                  >
                    <span className="inline-flex items-center gap-2 font-medium text-slate-200">
                      <Icon
                        className="w-3.5 h-3.5 shrink-0"
                        style={{ color: SEVERITY_COLORS[item.name] || '#38BDF8' }}
                      />
                      <span>{item.name}</span>
                    </span>
                    <span className="font-mono-code tabular-nums text-slate-300">
                      {item.count} ({pct}%)
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </div>

      {/* Secondary Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Incidents by Status */}
        <section className="rounded-xl bg-[#1E293B] border border-[#334155] p-5 sm:p-6">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-slate-100">Response Lifecycle Stage</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Current incident volume across each CSIRT triage and containment stage.
            </p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.byStatus} margin={{ top: 8, right: 16, left: -12, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
                <XAxis
                  dataKey="name"
                  stroke="#94A3B8"
                  tick={{ fill: '#CBD5E1', fontSize: 11 }}
                />
                <YAxis
                  allowDecimals={false}
                  stroke="#94A3B8"
                  tick={{ fill: '#94A3B8', fontSize: 12 }}
                />
                <Tooltip
                  cursor={{ fill: '#0F172A', opacity: 0.45 }}
                  content={<DarkChartTooltip />}
                />
                <Bar dataKey="count" radius={[4, 4, 0, 0]} barSize={32}>
                  {data.byStatus.map((entry) => (
                    <Cell
                      key={entry.name}
                      fill={STATUS_COLORS[entry.name] || '#38BDF8'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Incidents by Campus Location */}
        <section className="rounded-xl bg-[#1E293B] border border-[#334155] p-5 sm:p-6">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-slate-100">Campus Zone Distribution</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Reported locations across Dutse main campus, labs, hostels, and remote users.
            </p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={locationData} margin={{ top: 8, right: 16, left: -12, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
                <XAxis
                  dataKey="shortName"
                  stroke="#94A3B8"
                  tick={{ fill: '#CBD5E1', fontSize: 11 }}
                />
                <YAxis
                  allowDecimals={false}
                  stroke="#94A3B8"
                  tick={{ fill: '#94A3B8', fontSize: 12 }}
                />
                <Tooltip
                  cursor={{ fill: '#0F172A', opacity: 0.45 }}
                  content={<DarkChartTooltip />}
                />
                <Bar dataKey="count" fill="#10B981" radius={[4, 4, 0, 0]} barSize={32} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>
    </div>
  );
};
