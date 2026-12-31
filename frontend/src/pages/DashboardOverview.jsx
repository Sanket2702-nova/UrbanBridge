import React, { useEffect, useMemo, useState } from 'react';
import { CloudSun, Wind, AlertTriangle, Printer } from 'lucide-react';
import { getSlaInfo } from '../utils/sla';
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
  LineChart,
  Line,
  LabelList,
} from 'recharts';

const DEFAULT_COORDS = { latitude: 19.076, longitude: 72.8777, city: 'Mumbai' };

const COLORS = {
  amber: '#f59e0b',
  emerald: '#4cc38a',
  red: '#e5484d',
  neutralHigh: '#85858b',
  neutralMid: '#52525b',
  neutralLow: '#3f3f46',
  grid: 'rgba(237, 237, 237, 0.06)',
  axis: '#85858b',
};

const CHART_GRID_PROPS = { strokeDasharray: '3 3', stroke: COLORS.grid, vertical: false };
const AXIS_BASE_PROPS = { stroke: COLORS.axis, fontSize: 12, axisLine: false, tickLine: false };
const X_AXIS_PROPS = { ...AXIS_BASE_PROPS, tick: { fill: '#a1a1a6' } };
const Y_AXIS_PROPS = { ...AXIS_BASE_PROPS, allowDecimals: false, tick: { fill: '#85858b' } };

const PRIORITY_STYLES = {
  critical: { label: 'Critical', bar: 'bg-[#e5484d]', dot: 'bg-[#e5484d]' },
  high: { label: 'High', bar: 'bg-[#f59e0b]', dot: 'bg-[#f59e0b]' },
  medium: { label: 'Medium', bar: 'bg-[#a1a1a6]', dot: 'bg-[#a1a1a6]' },
  low: { label: 'Low', bar: 'bg-[#52525b]', dot: 'bg-[#52525b]' },
};

const formatLabel = (str) => {
  if (!str) return 'Other';
  const clean = String(str).replace(/[_-]+/g, ' ').trim();
  return clean.charAt(0).toUpperCase() + clean.slice(1).toLowerCase();
};

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload || !payload.length) return null;
  const title = label || payload[0].name;
  return (
    <div className="px-3 py-2.5 rounded-lg bg-[#19191b] border border-white/[0.12] min-w-[148px] text-xs space-y-1.5 shadow-xl">
      <p className="font-medium text-[#ededed] border-b border-white/[0.08] pb-1.5">{title}</p>
      <div className="space-y-1">
        {payload.map((entry, idx) => (
          <div key={idx} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-2 text-[#a1a1a6]">
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: entry.color || entry.payload?.swatch || COLORS.amber }}
              />
              {entry.name}
            </span>
            <span className="font-mono font-medium text-[#ededed] tabular-nums">{entry.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default function DashboardOverview({ complaints }) {
  const [barView, setBarView] = useState('stacked');
  const [activePieIndex, setActivePieIndex] = useState(null);

  const total = complaints.length;
  const pending = complaints.filter((c) => c.status === 'pending').length;
  const assigned = complaints.filter((c) => c.status === 'assigned').length;
  const resolved = complaints.filter((c) => c.status === 'resolved').length;
  const resolutionRate = total > 0 ? Math.round((resolved / total) * 100) : 0;
  const share = (count) => (total > 0 ? `${Math.round((count / total) * 100)}% of total` : 'No tickets yet');

  const barData = useMemo(() => {
    const grouped = complaints.reduce((acc, c) => {
      const key = formatLabel(c.category || 'other');
      if (!acc[key]) {
        acc[key] = { category: key, Count: 0, Pending: 0, Assigned: 0, Resolved: 0 };
      }
      acc[key].Count += 1;
      if (c.status === 'resolved') acc[key].Resolved += 1;
      else if (c.status === 'assigned') acc[key].Assigned += 1;
      else acc[key].Pending += 1;
      return acc;
    }, {});
    return Object.values(grouped).sort((a, b) => b.Count - a.Count);
  }, [complaints]);

  const pieData = useMemo(
    () => [
      { name: 'Resolved', value: resolved, swatch: COLORS.emerald, dot: 'bg-[#4cc38a]' },
      { name: 'Assigned', value: assigned, swatch: COLORS.amber, dot: 'bg-[#f59e0b]' },
      { name: 'Pending', value: pending, swatch: COLORS.neutralMid, dot: 'bg-[#52525b]' },
    ],
    [pending, assigned, resolved]
  );

  const activePieSlices = pieData.filter((i) => i.value > 0);
  const focusedSlice = activePieIndex !== null ? activePieSlices[activePieIndex] : null;

  const trendData = useMemo(() => {
    const byDay = {};
    complaints.forEach((c) => {
      if (!c.createdAt) return;
      const d = new Date(c.createdAt);
      if (Number.isNaN(d.getTime())) return;
      const iso = d.toISOString().slice(0, 10);
      if (!byDay[iso]) {
        byDay[iso] = {
          iso,
          date: d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
          Reported: 0,
          Resolved: 0,
        };
      }
      byDay[iso].Reported += 1;
      if (c.status === 'resolved') byDay[iso].Resolved += 1;
    });
    const sorted = Object.values(byDay).sort((a, b) => a.iso.localeCompare(b.iso));
    if (sorted.length === 1) {
      return [{ date: 'Prev', Reported: 0, Resolved: 0 }, sorted[0]];
    }
    return sorted;
  }, [complaints]);

  const priorityData = useMemo(() => {
    const counts = { critical: 0, high: 0, medium: 0, low: 0 };
    complaints.forEach((c) => {
      const p = (c.priority || 'low').toLowerCase();
      if (counts[p] !== undefined) counts[p] += 1;
    });
    return Object.entries(counts).map(([key, count]) => ({
      key,
      ...PRIORITY_STYLES[key],
      count,
      pct: total > 0 ? Math.round((count / total) * 100) : 0,
    }));
  }, [complaints, total]);

  const [weatherFeed, setWeatherFeed] = useState({
    city: DEFAULT_COORDS.city,
    temp: '--°C',
    condition: 'Loading',
    aqi: null,
    aqiText: 'Loading',
  });

  useEffect(() => {
    let cancelled = false;

    const fetchEnvironmentData = async (latitude, longitude, fallbackCity) => {
      try {
        const res = await fetch(`/api/environment?lat=${latitude}&lng=${longitude}`);
        const data = await res.json();
        if (cancelled || !res.ok) return;

        setWeatherFeed({
          city: data.city || fallbackCity || 'Local',
          temp: data.temp ?? 'N/A',
          condition: data.condition ?? 'Unavailable',
          aqi: data.aqi ?? null,
          aqiText: data.aqiText ?? 'Unavailable',
        });
      } catch {
        if (!cancelled) {
          setWeatherFeed({
            city: fallbackCity || 'Local',
            temp: 'N/A',
            condition: 'Offline',
            aqi: null,
            aqiText: 'Unavailable',
          });
        }
      }
    };

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => fetchEnvironmentData(pos.coords.latitude, pos.coords.longitude, 'Local'),
        () => fetchEnvironmentData(DEFAULT_COORDS.latitude, DEFAULT_COORDS.longitude, DEFAULT_COORDS.city),
        { timeout: 6000 }
      );
    } else {
      fetchEnvironmentData(DEFAULT_COORDS.latitude, DEFAULT_COORDS.longitude, DEFAULT_COORDS.city);
    }

    return () => {
      cancelled = true;
    };
  }, []);

  const overdueComplaints = useMemo(
    () =>
      complaints.filter((c) => {
        const sla = getSlaInfo(c);
        return !sla.isResolved && sla.isOverdue;
      }),
    [complaints]
  );

  const departmentScoreboard = useMemo(() => {
    const stats = new Map();
    complaints.forEach((c) => {
      const key = c.departmentName || c.category || 'others';
      const entry = stats.get(key) || {
        department: key,
        total: 0,
        resolved: 0,
        overdue: 0,
        slaMet: 0,
        ratingSum: 0,
        ratingCount: 0,
      };
      const sla = getSlaInfo(c);
      entry.total += 1;
      if (c.status === 'resolved') {
        entry.resolved += 1;
        if (!sla.isOverdue) entry.slaMet += 1;
      } else if (sla.isOverdue) {
        entry.overdue += 1;
      }
      if (c.rating >= 1 && c.rating <= 5) {
        entry.ratingSum += c.rating;
        entry.ratingCount += 1;
      }
      stats.set(key, entry);
    });
    return Array.from(stats.values())
      .map((row) => ({
        ...row,
        resolutionRate: row.total ? Math.round((row.resolved / row.total) * 100) : 0,
        slaRate: row.resolved ? Math.round((row.slaMet / row.resolved) * 100) : 0,
        avgRating: row.ratingCount ? (row.ratingSum / row.ratingCount).toFixed(1) : null,
      }))
      .sort((a, b) => b.total - a.total);
  }, [complaints]);

  return (
    <div className="space-y-6">
      {/* Page heading & environment context */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h3 className="text-[28px] font-medium tracking-[-0.02em] text-[#ededed] leading-tight">
            Operations overview
          </h3>
          <p className="text-sm text-[#a1a1a6] mt-1">
            Active city grievances, resolution rates, and department SLA status
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="h-9 px-3 rounded-lg bg-[#19191b] border border-white/[0.08] flex items-center gap-2 text-xs text-[#a1a1a6]">
            <CloudSun className="w-4 h-4 text-[#85858b] shrink-0" strokeWidth={1.5} />
            <span>{weatherFeed.city}</span>
            <span className="font-mono text-[#ededed] tabular-nums">{weatherFeed.temp}</span>
          </div>
          <div className="h-9 px-3 rounded-lg bg-[#19191b] border border-white/[0.08] flex items-center gap-2 text-xs text-[#a1a1a6]">
            <Wind className="w-4 h-4 text-[#85858b] shrink-0" strokeWidth={1.5} />
            <span>AQI</span>
            <span className="font-mono text-[#ededed] tabular-nums">
              {weatherFeed.aqi !== null ? `${weatherFeed.aqi} · ${weatherFeed.aqiText}` : weatherFeed.aqiText}
            </span>
          </div>
          <button
            type="button"
            onClick={() => window.print()}
            className="no-print h-9 px-3 rounded-lg bg-[#232325] hover:bg-[#2a2a2e] border border-white/[0.1] text-[#ededed] text-xs font-medium flex items-center gap-2 transition-colors duration-150 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
          >
            <Printer className="w-4 h-4 text-[#a1a1a6]" strokeWidth={1.5} />
            Export PDF
          </button>
        </div>
      </div>

      {/* KPI row — numbers only */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard
          label="Total complaints"
          value={total}
          meta={total > 0 ? `${resolutionRate}% resolved overall` : 'No tickets yet'}
        />
        <KPICard label="Pending" value={pending} meta={share(pending)} />
        <KPICard label="Assigned" value={assigned} meta={share(assigned)} />
        <KPICard label="Resolved" value={resolved} meta={share(resolved)} accent />
      </div>

      {/* Overdue SLA notice */}
      {overdueComplaints.length > 0 && (
        <div className="px-4 py-3 rounded-xl bg-[#e5484d]/[0.08] border border-[#e5484d]/25 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-sm text-[#ededed]">
            <AlertTriangle className="w-4 h-4 text-[#e5484d] shrink-0" strokeWidth={1.5} />
            <span>
              <span className="font-mono font-medium tabular-nums">{overdueComplaints.length}</span>{' '}
              unresolved {overdueComplaints.length === 1 ? 'complaint is' : 'complaints are'} past the SLA deadline
            </span>
          </div>
          <span className="text-xs font-mono text-[#e5484d]">SLA alert</span>
        </div>
      )}

      {/* Primary chart + narrow breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <section className="p-6 rounded-xl bg-[#19191b] border border-white/[0.08] lg:col-span-2 flex flex-col gap-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h4 className="text-base font-medium text-[#ededed]">Grievances by category</h4>
              <p className="text-xs text-[#85858b] mt-0.5">
                {barView === 'stacked' ? 'Status distribution per department' : 'Total ticket volume per category'}
              </p>
            </div>

            <div className="inline-flex p-0.5 rounded-lg bg-[#141415] border border-white/[0.08] text-xs">
              <button
                type="button"
                onClick={() => setBarView('stacked')}
                className={`px-3 py-1 rounded-md transition-colors duration-150 ${
                  barView === 'stacked'
                    ? 'bg-[#232325] text-[#ededed] font-medium'
                    : 'text-[#85858b] hover:text-[#ededed]'
                }`}
              >
                Stacked
              </button>
              <button
                type="button"
                onClick={() => setBarView('volume')}
                className={`px-3 py-1 rounded-md transition-colors duration-150 ${
                  barView === 'volume'
                    ? 'bg-[#232325] text-[#ededed] font-medium'
                    : 'text-[#85858b] hover:text-[#ededed]'
                }`}
              >
                Volume
              </button>
            </div>
          </div>

          <div className="h-80 w-full">
            {barData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={barData} margin={{ top: 16, right: 8, left: -16, bottom: 0 }} barCategoryGap="28%">
                  <CartesianGrid {...CHART_GRID_PROPS} />
                  <XAxis {...X_AXIS_PROPS} dataKey="category" />
                  <YAxis {...Y_AXIS_PROPS} />
                  <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(237, 237, 237, 0.04)' }} />

                  {barView === 'stacked' ? (
                    <>
                      <Bar dataKey="Pending" stackId="a" fill={COLORS.neutralMid} maxBarSize={36} />
                      <Bar dataKey="Assigned" stackId="a" fill={COLORS.amber} maxBarSize={36} />
                      <Bar dataKey="Resolved" stackId="a" fill={COLORS.emerald} maxBarSize={36} radius={[4, 4, 0, 0]} />
                    </>
                  ) : (
                    <Bar dataKey="Count" fill={COLORS.amber} maxBarSize={40} radius={[4, 4, 0, 0]}>
                      <LabelList dataKey="Count" position="top" fill="#a1a1a6" fontSize={11} />
                    </Bar>
                  )}
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-[#85858b] text-sm">
                No issues registered for charting
              </div>
            )}
          </div>

          {barView === 'stacked' && barData.length > 0 && (
            <div className="flex flex-wrap items-center gap-5 pt-3 text-xs text-[#a1a1a6] border-t border-white/[0.06]">
              <span className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#4cc38a]" />
                Resolved
              </span>
              <span className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#f59e0b]" />
                Assigned
              </span>
              <span className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#52525b]" />
                Pending
              </span>
            </div>
          )}
        </section>

        <section className="p-6 rounded-xl bg-[#19191b] border border-white/[0.08] flex flex-col gap-5">
          <div>
            <h4 className="text-base font-medium text-[#ededed]">Resolution status</h4>
            <p className="text-xs text-[#85858b] mt-0.5">Current split across all tickets</p>
          </div>

          <div className="flex items-center justify-center flex-1">
            {activePieSlices.length > 0 ? (
              <div className="relative h-48 w-48 mx-auto shrink-0">
                <PieChart width={192} height={192}>
                  <Pie
                    data={activePieSlices}
                    cx="50%"
                    cy="50%"
                    innerRadius={62}
                    outerRadius={82}
                    paddingAngle={2}
                    stroke="#19191b"
                    strokeWidth={2}
                    dataKey="value"
                    onMouseEnter={(_, idx) => setActivePieIndex(idx)}
                    onMouseLeave={() => setActivePieIndex(null)}
                  >
                    {activePieSlices.map((entry, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={entry.swatch}
                        opacity={activePieIndex === null || activePieIndex === index ? 1 : 0.35}
                      />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomTooltip />} />
                </PieChart>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-2xl font-medium font-mono text-[#ededed] leading-none tabular-nums">
                    {focusedSlice
                      ? `${total > 0 ? Math.round((focusedSlice.value / total) * 100) : 0}%`
                      : `${resolutionRate}%`}
                  </span>
                  <span className="text-xs text-[#85858b] mt-1.5">
                    {focusedSlice ? focusedSlice.name : 'Resolved'}
                  </span>
                </div>
              </div>
            ) : (
              <div className="h-48 flex items-center justify-center text-[#85858b] text-sm">
                No active statuses
              </div>
            )}
          </div>

          <div className="divide-y divide-white/[0.06] border-t border-white/[0.06]">
            {pieData.map((item) => {
              const pct = total > 0 ? Math.round((item.value / total) * 100) : 0;
              return (
                <div key={item.name} className="flex items-center justify-between py-2.5 text-xs">
                  <span className="flex items-center gap-2 text-[#a1a1a6]">
                    <span className={`w-2 h-2 rounded-full ${item.dot}`} />
                    {item.name}
                  </span>
                  <span className="font-mono tabular-nums text-[#ededed]">
                    {item.value} <span className="text-[#85858b]">({pct}%)</span>
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Trend + priority list */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <section className="p-6 rounded-xl bg-[#19191b] border border-white/[0.08] lg:col-span-2 flex flex-col gap-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h4 className="text-base font-medium text-[#ededed]">Intake vs. resolution</h4>
              <p className="text-xs text-[#85858b] mt-0.5">Daily reported tickets compared with resolved</p>
            </div>
            <div className="hidden sm:flex items-center gap-4 text-xs text-[#a1a1a6]">
              <span className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#f59e0b]" />
                Reported
              </span>
              <span className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#4cc38a]" />
                Resolved
              </span>
            </div>
          </div>

          <div className="h-56 w-full">
            {trendData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trendData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                  <CartesianGrid {...CHART_GRID_PROPS} />
                  <XAxis {...X_AXIS_PROPS} dataKey="date" />
                  <YAxis {...Y_AXIS_PROPS} />
                  <Tooltip content={<CustomTooltip />} />
                  <Line
                    type="monotone"
                    dataKey="Reported"
                    stroke={COLORS.amber}
                    strokeWidth={2}
                    dot={false}
                    activeDot={{ r: 4, fill: COLORS.amber, stroke: '#19191b', strokeWidth: 2 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="Resolved"
                    stroke={COLORS.emerald}
                    strokeWidth={2}
                    dot={false}
                    activeDot={{ r: 4, fill: COLORS.emerald, stroke: '#19191b', strokeWidth: 2 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-[#85858b] text-sm">
                Not enough trend data yet
              </div>
            )}
          </div>
        </section>

        <section className="p-6 rounded-xl bg-[#19191b] border border-white/[0.08] flex flex-col gap-5">
          <div>
            <h4 className="text-base font-medium text-[#ededed]">Priority mix</h4>
            <p className="text-xs text-[#85858b] mt-0.5">Urgency across all tickets</p>
          </div>

          <div className="flex-1 flex flex-col justify-center gap-4">
            {priorityData.map((p) => (
              <div key={p.key} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-2 text-[#a1a1a6]">
                    <span className={`w-2 h-2 rounded-full ${p.dot}`} />
                    {p.label}
                  </span>
                  <span className="font-mono tabular-nums text-[#ededed]">
                    {p.count} <span className="text-[#85858b]">({p.pct}%)</span>
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-white/[0.06] overflow-hidden">
                  <div
                    className={`h-full rounded-full ${p.bar}`}
                    style={{ width: `${p.count > 0 ? Math.max(p.pct, 4) : 0}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Department SLA scoreboard */}
      <section className="p-6 rounded-xl bg-[#19191b] border border-white/[0.08]">
        <div className="flex items-center justify-between mb-4">
          <h4 className="text-base font-medium text-[#ededed]">Department SLA scoreboard</h4>
          <span className="text-xs font-mono text-[#85858b] tabular-nums">
            {departmentScoreboard.length} active
          </span>
        </div>
        {departmentScoreboard.length === 0 ? (
          <p className="text-sm text-[#85858b]">No complaints recorded yet</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="border-b border-white/[0.08] text-[#85858b] text-xs font-normal">
                  <th className="pb-3 font-normal">Department</th>
                  <th className="pb-3 font-normal text-right">Total</th>
                  <th className="pb-3 font-normal text-right">Resolved</th>
                  <th className="pb-3 font-normal text-right">Overdue</th>
                  <th className="pb-3 font-normal text-right">Resolution</th>
                  <th className="pb-3 font-normal text-right">Rating</th>
                  <th className="pb-3 font-normal text-right">SLA met</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {departmentScoreboard.map((row) => (
                  <tr key={row.department} className="text-[#a1a1a6] hover:bg-white/[0.02] transition-colors">
                    <td className="py-3 pr-4 font-medium text-[#ededed] capitalize">{row.department}</td>
                    <td className="py-3 text-right font-mono tabular-nums">{row.total}</td>
                    <td className="py-3 text-right font-mono tabular-nums text-[#4cc38a]">{row.resolved}</td>
                    <td className="py-3 text-right font-mono tabular-nums">
                      <span className={row.overdue > 0 ? 'text-[#e5484d]' : 'text-[#85858b]'}>
                        {row.overdue}
                      </span>
                    </td>
                    <td className="py-3 text-right font-mono tabular-nums">{row.resolutionRate}%</td>
                    <td className="py-3 text-right font-mono tabular-nums text-[#ededed]">
                      {row.avgRating ? `${row.avgRating}/5` : '—'}
                    </td>
                    <td className="py-3 text-right font-mono tabular-nums">
                      <span
                        className={
                          row.resolved === 0
                            ? 'text-[#85858b]'
                            : row.slaRate >= 80
                            ? 'text-[#4cc38a]'
                            : 'text-[#f59e0b]'
                        }
                      >
                        {row.resolved === 0 ? 'N/A' : `${row.slaRate}%`}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Recent grievances */}
      <section className="p-6 rounded-xl bg-[#19191b] border border-white/[0.08]">
        <div className="flex items-center justify-between mb-4">
          <h4 className="text-base font-medium text-[#ededed]">Recent grievances</h4>
          <span className="text-xs font-mono text-[#85858b] tabular-nums">
            Showing {Math.min(complaints.length, 5)} of {complaints.length}
          </span>
        </div>
        {complaints.length === 0 ? (
          <p className="text-sm text-[#85858b]">No recent complaints</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="border-b border-white/[0.08] text-[#85858b] text-xs">
                  <th className="pb-3 font-normal">Title</th>
                  <th className="pb-3 font-normal">Category</th>
                  <th className="pb-3 font-normal">Priority</th>
                  <th className="pb-3 font-normal">Status</th>
                  <th className="pb-3 font-normal text-right">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {complaints.slice(0, 5).map((c) => (
                  <tr key={c.id} className="text-[#a1a1a6] hover:bg-white/[0.02] transition-colors">
                    <td className="py-3 pr-4 text-[#ededed] truncate max-w-xs">{c.title}</td>
                    <td className="py-3 text-xs">{formatLabel(c.category)}</td>
                    <td className="py-3 text-xs">
                      <span
                        className={
                          c.priority === 'critical'
                            ? 'text-[#e5484d]'
                            : c.priority === 'high'
                            ? 'text-[#f59e0b]'
                            : 'text-[#a1a1a6]'
                        }
                      >
                        {formatLabel(c.priority)}
                      </span>
                    </td>
                    <td className="py-3 text-xs">
                      <span className="inline-flex items-center gap-2 text-[#ededed]">
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            c.status === 'resolved'
                              ? 'bg-[#4cc38a]'
                              : c.status === 'assigned'
                              ? 'bg-[#f59e0b]'
                              : 'bg-[#52525b]'
                          }`}
                        />
                        {formatLabel(c.status)}
                      </span>
                    </td>
                    <td className="py-3 text-right font-mono text-xs text-[#85858b] tabular-nums">
                      {new Date(c.createdAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

function KPICard({ label, value, meta, accent = false }) {
  return (
    <div className="p-5 rounded-xl bg-[#19191b] border border-white/[0.08] flex flex-col justify-between gap-3">
      <span className="text-xs text-[#a1a1a6]">{label}</span>
      <div>
        <strong
          className={`text-[30px] font-medium font-mono leading-none tabular-nums block ${
            accent ? 'text-[#4cc38a]' : 'text-[#ededed]'
          }`}
        >
          {value}
        </strong>
        <span className="text-xs text-[#85858b] mt-2 block font-mono tabular-nums">{meta}</span>
      </div>
    </div>
  );
}
