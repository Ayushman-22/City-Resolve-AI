import { useEffect, useMemo, useState } from 'react';
import { Navigate } from 'react-router-dom';
import {
  Activity, AlertCircle, BarChart3, CheckCircle2, Clock3,
  FileText, RefreshCw, TrendingUp, XCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getIssues } from '../lib/api';
import { Issue } from '../lib/types';

const STATUS_META = [
  { key: 'open', label: 'Unsolved / Open', color: '#f59e0b' },
  { key: 'in_progress', label: 'In progress', color: '#3b82f6' },
  { key: 'resolved', label: 'Solved', color: '#10b981' },
  { key: 'rejected', label: 'Rejected', color: '#ef4444' },
] as const;

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function MetricCard({ title, value, note, icon: Icon, tone }: {
  title: string; value: string | number; note: string;
  icon: typeof FileText; tone: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <p className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900">{value}</p>
        </div>
        <span className={`rounded-xl p-3 ${tone}`}><Icon size={21} /></span>
      </div>
      <p className="mt-3 text-xs text-slate-500">{note}</p>
    </div>
  );
}

export default function DepartmentAnalytics() {
  const { role, department, roleLoading } = useAuth();
  const [issues, setIssues] = useState<Issue[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    getIssues()
      .then((data) => { if (active) setIssues(data); })
      .catch((err) => {
        console.error('Analytics issues load failed:', err);
        if (active) setError('Could not load complaint analytics. Please refresh and try again.');
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const departmentIssues = useMemo(() => {
    if (role !== 'department' || !department) return [];
    return issues.filter((issue) =>
      issue.department?.trim().toLowerCase() === department.trim().toLowerCase()
    );
  }, [issues, role, department]);

  const counts = useMemo(() => ({
    total: departmentIssues.length,
    open: departmentIssues.filter((i) => i.status === 'open').length,
    inProgress: departmentIssues.filter((i) => i.status === 'in_progress').length,
    resolved: departmentIssues.filter((i) => i.status === 'resolved').length,
    rejected: departmentIssues.filter((i) => i.status === 'rejected').length,
    critical: departmentIssues.filter((i) => i.priority === 'critical').length,
    high: departmentIssues.filter((i) => i.priority === 'high').length,
    votes: departmentIssues.reduce((sum, i) => sum + (Number(i.votes) || 0), 0),
  }), [departmentIssues]);

  const resolutionRate = counts.total
    ? Math.round((counts.resolved / counts.total) * 100)
    : 0;
  const unresolved = counts.open + counts.inProgress;

  const categoryData = useMemo(() => {
    const values = new Map<string, number>();
    departmentIssues.forEach((issue) => {
      const label = String(issue.category || 'other').replaceAll('_', ' ');
      values.set(label, (values.get(label) || 0) + 1);
    });
    return [...values.entries()].sort((a, b) => b[1] - a[1]).slice(0, 7);
  }, [departmentIssues]);

  const monthlyData = useMemo(() => {
    const now = new Date();
    const months = Array.from({ length: 6 }, (_, index) => {
      const date = new Date(now.getFullYear(), now.getMonth() - (5 - index), 1);
      return { key: `${date.getFullYear()}-${date.getMonth()}`, label: MONTHS[date.getMonth()], total: 0, resolved: 0 };
    });
    const lookup = new Map(months.map((m, i) => [m.key, i]));
    departmentIssues.forEach((issue) => {
      const date = new Date(issue.created_at);
      if (Number.isNaN(date.getTime())) return;
      const index = lookup.get(`${date.getFullYear()}-${date.getMonth()}`);
      if (index === undefined) return;
      months[index].total += 1;
      if (issue.status === 'resolved') months[index].resolved += 1;
    });
    return months;
  }, [departmentIssues]);

  const maxMonthly = Math.max(1, ...monthlyData.map((m) => m.total));
  const chartPoints = monthlyData.map((m, index) => {
    const x = 36 + index * 64;
    const y = 150 - (m.total / maxMonthly) * 112;
    return `${x},${y}`;
  }).join(' ');

  const statusTotal = Math.max(1, counts.total);
  const donutStops = STATUS_META.reduce<{ stops: string[]; cursor: number }>((acc, item) => {
    const value = counts[item.key === 'in_progress' ? 'inProgress' : item.key];
    const start = acc.cursor;
    acc.cursor += (value / statusTotal) * 100;
    acc.stops.push(`${item.color} ${start}% ${acc.cursor}%`);
    return acc;
  }, { stops: [], cursor: 0 }).stops.join(', ');

  if (roleLoading) {
    return <div className="flex min-h-[60vh] items-center justify-center text-slate-500">Loading officer profile…</div>;
  }
  if (role !== 'department') return <Navigate to="/dashboard" replace />;
  if (!department) {
    return <div className="mx-auto max-w-3xl px-4 py-16 text-center text-slate-600">Your account is not assigned to a department. Please contact the administrator.</div>;
  }

  return (
    <main className="min-h-screen bg-slate-50">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700">
              <Activity size={14} /> DEPARTMENT PERFORMANCE
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">{department} Analytics</h1>
            <p className="mt-2 text-sm text-slate-500">Complaint trends, resolution performance and workload overview.</p>
          </div>
          <button onClick={() => window.location.reload()} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100">
            <RefreshCw size={16} /> Refresh data
          </button>
        </div>

        {error && <div role="alert" className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>}

        {loading ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-slate-500">Loading complaint analytics…</div>
        ) : (
          <>
            <section className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <MetricCard title="Total complaints" value={counts.total} note="All complaints assigned to your department" icon={FileText} tone="bg-blue-50 text-blue-700" />
              <MetricCard title="Solved complaints" value={counts.resolved} note={`${resolutionRate}% resolution rate`} icon={CheckCircle2} tone="bg-emerald-50 text-emerald-700" />
              <MetricCard title="Unresolved complaints" value={unresolved} note={`${counts.open} open · ${counts.inProgress} in progress`} icon={AlertCircle} tone="bg-amber-50 text-amber-700" />
              <MetricCard title="Rejected complaints" value={counts.rejected} note="Marked as rejected" icon={XCircle} tone="bg-rose-50 text-rose-700" />
            </section>

            <section className="mb-6 grid gap-6 lg:grid-cols-2">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="mb-5">
                  <h2 className="text-lg font-bold text-slate-900">Complaint status breakdown</h2>
                  <p className="text-sm text-slate-500">Solved, open, in-progress and rejected</p>
                </div>
                <div className="flex flex-col items-center gap-6 sm:flex-row sm:justify-around">
                  <div className="relative h-48 w-48 shrink-0 rounded-full" style={{ background: `conic-gradient(${donutStops})` }}>
                    <div className="absolute inset-7 flex flex-col items-center justify-center rounded-full bg-white">
                      <span className="text-3xl font-extrabold text-slate-900">{counts.total}</span>
                      <span className="text-xs text-slate-500">Total</span>
                    </div>
                  </div>
                  <div className="w-full space-y-3">
                    {STATUS_META.map((item) => {
                      const value = counts[item.key === 'in_progress' ? 'inProgress' : item.key];
                      const percent = counts.total ? Math.round((value / counts.total) * 100) : 0;
                      return (
                        <div key={item.key}>
                          <div className="mb-1 flex items-center justify-between text-sm">
                            <span className="flex items-center gap-2 text-slate-600"><span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: item.color }} />{item.label}</span>
                            <strong className="text-slate-900">{value} ({percent}%)</strong>
                          </div>
                          <div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full" style={{ width: `${percent}%`, backgroundColor: item.color }} /></div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="mb-5">
                  <h2 className="text-lg font-bold text-slate-900">Monthly complaint trend</h2>
                  <p className="text-sm text-slate-500">New complaints created in the last 6 months</p>
                </div>
                <div className="w-full">
                  <svg viewBox="0 0 400 190" role="img" aria-label="Monthly complaint trend line chart" className="w-full overflow-visible">
                    {[38, 94, 150].map((y) => <line key={y} x1="30" y1={y} x2="390" y2={y} stroke="#e2e8f0" strokeDasharray="4 5" />)}
                    <polyline points={chartPoints} fill="none" stroke="#2563eb" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
                    {monthlyData.map((m, index) => {
                      const x = 36 + index * 64;
                      const y = 150 - (m.total / maxMonthly) * 112;
                      return <g key={m.key}><circle cx={x} cy={y} r="5" fill="#2563eb" stroke="white" strokeWidth="2" /><text x={x} y="176" textAnchor="middle" fontSize="10" fill="#64748b">{m.label}</text><text x={x} y={Math.max(18, y - 12)} textAnchor="middle" fontSize="10" fontWeight="700" fill="#1e293b">{m.total}</text></g>;
                    })}
                  </svg>
                </div>
                <div className="mt-2 flex items-center gap-2 text-xs text-slate-500"><span className="h-2 w-2 rounded-full bg-blue-600" /> Complaints received per month</div>
              </div>
            </section>

            <section className="mb-6 grid gap-6 lg:grid-cols-2">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="mb-5">
                  <h2 className="text-lg font-bold text-slate-900">Complaints by category</h2>
                  <p className="text-sm text-slate-500">Which issue types need the most attention</p>
                </div>
                {categoryData.length ? (
                  <div className="space-y-4">
                    {categoryData.map(([label, value]) => (
                      <div key={label}>
                        <div className="mb-1 flex justify-between text-sm"><span className="capitalize text-slate-600">{label}</span><strong className="text-slate-900">{value}</strong></div>
                        <div className="h-3 rounded-full bg-slate-100"><div className="h-3 rounded-full bg-gradient-to-r from-blue-600 to-sky-400" style={{ width: `${(value / Math.max(1, categoryData[0][1])) * 100}%` }} /></div>
                      </div>
                    ))}
                  </div>
                ) : <p className="py-10 text-center text-sm text-slate-400">No category data available yet.</p>}
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="mb-5">
                  <h2 className="text-lg font-bold text-slate-900">Priority overview</h2>
                  <p className="text-sm text-slate-500">High-priority complaints requiring attention</p>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl bg-rose-50 p-4"><p className="text-2xl font-extrabold text-rose-700">{counts.critical}</p><p className="mt-1 text-sm text-rose-800">Critical priority</p></div>
                  <div className="rounded-xl bg-orange-50 p-4"><p className="text-2xl font-extrabold text-orange-700">{counts.high}</p><p className="mt-1 text-sm text-orange-800">High priority</p></div>
                  <div className="rounded-xl bg-blue-50 p-4"><p className="text-2xl font-extrabold text-blue-700">{counts.votes}</p><p className="mt-1 text-sm text-blue-800">Total community votes</p></div>
                  <div className="rounded-xl bg-emerald-50 p-4"><p className="text-2xl font-extrabold text-emerald-700">{resolutionRate}%</p><p className="mt-1 text-sm text-emerald-800">Resolution rate</p></div>
                </div>
                <div className="mt-5 rounded-xl bg-slate-50 p-4">
                  <div className="mb-2 flex items-center justify-between text-sm"><span className="font-semibold text-slate-700">Resolution progress</span><span className="font-bold text-emerald-700">{resolutionRate}%</span></div>
                  <div className="h-3 overflow-hidden rounded-full bg-slate-200"><div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${resolutionRate}%` }} /></div>
                </div>
              </div>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="mb-4 flex items-center gap-2"><BarChart3 size={19} className="text-blue-700" /><h2 className="text-lg font-bold text-slate-900">Department summary</h2></div>
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="flex items-center gap-3"><Clock3 className="text-amber-600" /><div><p className="text-xl font-extrabold text-slate-900">{counts.open}</p><p className="text-xs text-slate-500">Awaiting action</p></div></div>
                <div className="flex items-center gap-3"><TrendingUp className="text-blue-600" /><div><p className="text-xl font-extrabold text-slate-900">{counts.inProgress}</p><p className="text-xs text-slate-500">Currently in progress</p></div></div>
                <div className="flex items-center gap-3"><CheckCircle2 className="text-emerald-600" /><div><p className="text-xl font-extrabold text-slate-900">{counts.resolved}</p><p className="text-xs text-slate-500">Successfully solved</p></div></div>
              </div>
            </section>
            <p className="mt-4 text-xs text-slate-400">Charts are calculated from the complaint records currently returned by your CityResolve account.</p>
          </>
        )}
      </div>
    </main>
  );
}
