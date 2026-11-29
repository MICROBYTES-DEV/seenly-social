import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { supabase } from '../supabase';
import {
  FileText, Eye, Download, Share2, Search, Users, Globe,
  RefreshCw, TrendingUp, BarChart3, Clock, FileSpreadsheet
} from 'lucide-react';

const TIME_WINDOWS = [
  { id: 'all', label: 'All Time' },
  { id: '24h', label: 'Last 24h' },
  { id: '7d', label: 'Last 7 Days' },
  { id: '30d', label: 'Last 30 Days' }
];

function getCutoffMs(windowId) {
  const now = Date.now();
  if (windowId === '24h') return now - 24 * 60 * 60 * 1000;
  if (windowId === '7d') return now - 7 * 24 * 60 * 60 * 1000;
  if (windowId === '30d') return now - 30 * 24 * 60 * 60 * 1000;
  return 0;
}

async function fetchAllRows(table, selectCols, buildQuery) {
  const pageSize = 1000;
  const rows = [];
  let from = 0;

  while (true) {
    let query = supabase.from(table).select(selectCols);
    if (buildQuery) query = buildQuery(query);
    const { data, error } = await query.range(from, from + pageSize - 1);
    if (error) throw error;
    if (!Array.isArray(data) || data.length === 0) break;
    rows.push(...data);
    if (data.length < pageSize) break;
    from += pageSize;
  }

  return rows;
}

export default function PyqTrafficPanel() {
  const [papers, setPapers] = useState([]);
  const [activityLogs, setActivityLogs] = useState([]);
  const [pageLoads, setPageLoads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [timeWindow, setTimeWindow] = useState('all');

  const loadPyqAnalytics = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [allPapers, pyqLogs, analyticsEvents] = await Promise.all([
        fetchAllRows(
          'pyq_documents',
          'id, dept, course, subject, downloads_count, shares_count, created_at',
          (q) => q.order('created_at', { ascending: false })
        ),
        fetchAllRows(
          'feature_activity_logs',
          'id, user_id, username, action, details, created_at',
          (q) => q.eq('feature_name', 'pyq').order('created_at', { ascending: false })
        ),
        fetchAllRows(
          'collections',
          'id, document, created_at',
          (q) => q.eq('collection_name', 'analytics_events').order('created_at', { ascending: false })
        )
      ]);

      setPapers(allPapers);
      setActivityLogs(pyqLogs);
      setPageLoads(
        analyticsEvents.filter((row) => {
          const target = String(row?.document?.target || '').toLowerCase();
          return target.startsWith('/pyq');
        })
      );
    } catch (err) {
      setError(err?.message || 'Failed to load PYQ traffic metrics');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPyqAnalytics();
  }, [loadPyqAnalytics]);

  const cutoffMs = useMemo(() => getCutoffMs(timeWindow), [timeWindow]);

  const filteredLogs = useMemo(() => {
    if (!cutoffMs) return activityLogs;
    return activityLogs.filter((row) => new Date(row.created_at).getTime() >= cutoffMs);
  }, [activityLogs, cutoffMs]);

  const filteredPageLoads = useMemo(() => {
    if (!cutoffMs) return pageLoads;
    return pageLoads.filter((row) => new Date(row.created_at).getTime() >= cutoffMs);
  }, [pageLoads, cutoffMs]);

  const summary = useMemo(() => {
    const viewLogs = filteredLogs.filter((l) => l.action === 'view_pyq_document');
    const downloadLogs = filteredLogs.filter((l) => l.action === 'download_pyq_document');
    const shareLogs = filteredLogs.filter((l) => l.action === 'share_pyq_link');
    const searchLogs = filteredLogs.filter((l) => l.action === 'search_pyq_documents');
    const visitLogs = filteredLogs.filter((l) => l.action === 'visit_pyq_page');

    const guestViews = viewLogs.filter((l) => l.user_id === 'guest').length;
    const loggedInViews = viewLogs.length - guestViews;

    const totalDbDownloads = papers.reduce((acc, p) => acc + (Number(p.downloads_count) || 0), 0);
    const totalDbShares = papers.reduce((acc, p) => acc + (Number(p.shares_count) || 0), 0);

    const uniquePageSessions = new Set(
      filteredPageLoads.map((e) => e?.document?.session_id).filter(Boolean)
    ).size;

    const uniqueLoggedActors = new Set(
      filteredLogs
        .filter((l) => l.action !== 'upload_pyq_document' && l.user_id && l.user_id !== 'guest')
        .map((l) => l.user_id)
    ).size;

    return {
      totalPapers: papers.length,
      totalDbDownloads,
      totalDbShares,
      pageLoadCount: filteredPageLoads.length,
      uniquePageSessions,
      visitEvents: visitLogs.length,
      viewCount: viewLogs.length,
      guestViews,
      loggedInViews,
      downloadEventCount: downloadLogs.length,
      shareEventCount: shareLogs.length,
      searchCount: searchLogs.length,
      uniqueLoggedActors
    };
  }, [papers, filteredLogs, filteredPageLoads]);

  const topDownloaded = useMemo(() => {
    return [...papers]
      .filter((p) => (Number(p.downloads_count) || 0) > 0 || (Number(p.shares_count) || 0) > 0)
      .sort((a, b) => {
        const dlDiff = (Number(b.downloads_count) || 0) - (Number(a.downloads_count) || 0);
        if (dlDiff !== 0) return dlDiff;
        return (Number(b.shares_count) || 0) - (Number(a.shares_count) || 0);
      })
      .slice(0, 15);
  }, [papers]);

  const topViewed = useMemo(() => {
    const map = new Map();
    filteredLogs.forEach((log) => {
      if (log.action !== 'view_pyq_document') return;
      const details = log.details || {};
      const key = String(details.paper_id || details.subject || log.id);
      const existing = map.get(key) || {
        paper_id: details.paper_id || '',
        subject: details.subject || 'Untitled Paper',
        views: 0,
        users: new Set()
      };
      existing.views += 1;
      existing.users.add(log.user_id || 'guest');
      map.set(key, existing);
    });
    return Array.from(map.values())
      .map((item) => ({ ...item, uniqueUsers: item.users.size }))
      .sort((a, b) => b.views - a.views)
      .slice(0, 15);
  }, [filteredLogs]);

  const topSearches = useMemo(() => {
    const map = new Map();
    filteredLogs.forEach((log) => {
      if (log.action !== 'search_pyq_documents') return;
      const rawQuery = String(log.details?.query || '').trim().toLowerCase();
      if (!rawQuery) return;
      const existing = map.get(rawQuery) || {
        query: rawQuery,
        count: 0,
        totalResults: 0,
        lastAt: log.created_at
      };
      existing.count += 1;
      existing.totalResults += Number(log.details?.results_count) || 0;
      if (new Date(log.created_at) > new Date(existing.lastAt)) {
        existing.lastAt = log.created_at;
      }
      map.set(rawQuery, existing);
    });
    return Array.from(map.values())
      .map((s) => ({
        ...s,
        avgResults: Math.round(s.totalResults / Math.max(s.count, 1))
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 15);
  }, [filteredLogs]);

  const deptBreakdown = useMemo(() => {
    const map = new Map();
    papers.forEach((p) => {
      const dept = p.dept || 'OTHER';
      const cur = map.get(dept) || { dept, papers: 0, downloads: 0, shares: 0 };
      cur.papers += 1;
      cur.downloads += Number(p.downloads_count) || 0;
      cur.shares += Number(p.shares_count) || 0;
      map.set(dept, cur);
    });
    return Array.from(map.values()).sort((a, b) => b.papers - a.papers);
  }, [papers]);

  const recentTraffic = useMemo(() => {
    const activityItems = filteredLogs
      .filter((l) => l.action !== 'upload_pyq_document')
      .map((l) => ({
        id: `act-${l.id}`,
        time: l.created_at,
        type: l.action,
        actor: l.user_id === 'guest' ? 'Guest' : (l.username || l.user_id || 'User'),
        label:
          l.action === 'search_pyq_documents'
            ? `Search: "${l.details?.query || ''}" (${l.details?.results_count ?? 0} results)`
            : l.action === 'visit_pyq_page'
              ? `Visited ${l.details?.path || '/pyq'}`
              : (l.details?.subject || l.details?.paper_id || l.action)
      }));

    const pageItems = filteredPageLoads.map((e) => ({
      id: `page-${e.id}`,
      time: e.created_at,
      type: 'page_load',
      actor: e.document?.session_id ? `Session ${String(e.document.session_id).slice(-6)}` : 'Visitor',
      label: `Page Load: ${e.document?.target || '/pyq'}`
    }));

    return [...activityItems, ...pageItems]
      .sort((a, b) => new Date(b.time) - new Date(a.time))
      .slice(0, 25);
  }, [filteredLogs, filteredPageLoads]);

  const exportCsv = () => {
    const rows = [
      ['Metric', 'Value'],
      ['Total PYQ Papers', summary.totalPapers],
      ['Page Loads (/pyq)', summary.pageLoadCount],
      ['Unique Page Sessions', summary.uniquePageSessions],
      ['In-App PYQ Visits', summary.visitEvents],
      ['Total PYQ Views', summary.viewCount],
      ['Guest Views', summary.guestViews],
      ['Logged-in Views', summary.loggedInViews],
      ['Total DB Downloads', summary.totalDbDownloads],
      ['Download Events Logged', summary.downloadEventCount],
      ['Total DB Shares', summary.totalDbShares],
      ['Share Events Logged', summary.shareEventCount],
      ['Search Queries Logged', summary.searchCount],
      [],
      ['Top Downloaded Papers', 'Department', 'Course', 'Downloads', 'Shares'],
      ...topDownloaded.map((p) => [
        `"${String(p.subject || '').replace(/"/g, '""')}"`,
        p.dept || '',
        p.course || '',
        Number(p.downloads_count) || 0,
        Number(p.shares_count) || 0
      ])
    ];
    const csv = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `seenly-pyq-traffic-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 border border-slate-200 rounded-xl p-3.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {TIME_WINDOWS.map((w) => (
            <button
              key={w.id}
              type="button"
              onClick={() => setTimeWindow(w.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                timeWindow === w.id
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'bg-white text-slate-700 border border-slate-300 hover:bg-slate-100'
              }`}
            >
              {w.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={exportCsv}
            className="px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-slate-700 hover:bg-slate-100 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <FileSpreadsheet size={14} className="text-emerald-600" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={loadPyqAnalytics}
            disabled={loading}
            className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold">
          {error}
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <MetricCard
          icon={<FileText size={16} className="text-emerald-600" />}
          label="Total Papers"
          value={summary.totalPapers}
          sub={`${deptBreakdown.length} depts`}
        />
        <MetricCard
          icon={<Globe size={16} className="text-sky-600" />}
          label="/pyq Page Visits"
          value={summary.pageLoadCount + summary.visitEvents}
          sub={`${summary.uniquePageSessions} web sessions`}
        />
        <MetricCard
          icon={<Eye size={16} className="text-indigo-600" />}
          label="Paper Views"
          value={summary.viewCount}
          sub={`${summary.guestViews} guest • ${summary.loggedInViews} user`}
        />
        <MetricCard
          icon={<Download size={16} className="text-amber-600" />}
          label="Downloads"
          value={summary.totalDbDownloads}
          sub={`${summary.downloadEventCount} logged events`}
        />
        <MetricCard
          icon={<Share2 size={16} className="text-purple-600" />}
          label="Shares"
          value={summary.totalDbShares}
          sub={`${summary.shareEventCount} share logs`}
        />
        <MetricCard
          icon={<Search size={16} className="text-rose-600" />}
          label="Searches"
          value={summary.searchCount}
          sub={`${summary.uniqueLoggedActors} active users`}
        />
      </div>

      {/* Top Downloaded & Top Viewed */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="border border-slate-200 rounded-xl overflow-hidden bg-white">
          <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
            <h4 className="text-xs font-black uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
              <TrendingUp size={14} className="text-amber-600" />
              Top Downloaded PYQs (All-Time DB)
            </h4>
            <span className="text-[11px] font-bold text-slate-500">{topDownloaded.length} shown</span>
          </div>
          <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
            {topDownloaded.length === 0 ? (
              <p className="p-4 text-xs text-slate-500">No downloads recorded yet.</p>
            ) : (
              topDownloaded.map((paper, idx) => (
                <div key={paper.id} className="px-4 py-2.5 flex items-center justify-between gap-2 text-xs hover:bg-slate-50">
                  <div className="min-w-0">
                    <p className="font-bold text-slate-900 truncate">
                      {idx + 1}. {paper.subject || 'Untitled Paper'}
                    </p>
                    <p className="text-[11px] text-slate-500 truncate">
                      {paper.dept} • {paper.course}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-bold">
                      {paper.downloads_count || 0} dl
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-purple-100 text-purple-800 font-bold">
                      {paper.shares_count || 0} sh
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="border border-slate-200 rounded-xl overflow-hidden bg-white">
          <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
            <h4 className="text-xs font-black uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
              <Eye size={14} className="text-indigo-600" />
              Top Viewed PYQs ({TIME_WINDOWS.find((w) => w.id === timeWindow)?.label})
            </h4>
            <span className="text-[11px] font-bold text-slate-500">{topViewed.length} shown</span>
          </div>
          <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
            {topViewed.length === 0 ? (
              <p className="p-4 text-xs text-slate-500">No views recorded in this window.</p>
            ) : (
              topViewed.map((item, idx) => (
                <div key={`${item.paper_id}-${idx}`} className="px-4 py-2.5 flex items-center justify-between gap-2 text-xs hover:bg-slate-50">
                  <div className="min-w-0">
                    <p className="font-bold text-slate-900 truncate">
                      {idx + 1}. {item.subject}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {item.uniqueUsers} unique {item.uniqueUsers === 1 ? 'user/guest' : 'users/guests'}
                    </p>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800 font-bold shrink-0">
                    {item.views} views
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Top Searches & Department Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="border border-slate-200 rounded-xl overflow-hidden bg-white">
          <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
            <h4 className="text-xs font-black uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
              <Search size={14} className="text-rose-600" />
              Top Searched Queries
            </h4>
            <span className="text-[11px] font-bold text-slate-500">{topSearches.length} queries</span>
          </div>
          <div className="max-h-64 overflow-y-auto divide-y divide-slate-100">
            {topSearches.length === 0 ? (
              <p className="p-4 text-xs text-slate-500">
                Search tracking ab active ho gaya hai — naye student searches yahan live dikhenge.
              </p>
            ) : (
              topSearches.map((s, idx) => (
                <div key={s.query} className="px-4 py-2.5 flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <p className="font-bold text-slate-900 truncate">
                      {idx + 1}. &ldquo;{s.query}&rdquo;
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Avg {s.avgResults} results • Last {new Date(s.lastAt).toLocaleString()}
                    </p>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 font-bold shrink-0">
                    {s.count}x
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="border border-slate-200 rounded-xl overflow-hidden bg-white">
          <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
            <h4 className="text-xs font-black uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
              <BarChart3 size={14} className="text-emerald-600" />
              Department Breakdown
            </h4>
            <span className="text-[11px] font-bold text-slate-500">{deptBreakdown.length} depts</span>
          </div>
          <div className="max-h-64 overflow-y-auto divide-y divide-slate-100">
            {deptBreakdown.map((d) => (
              <div key={d.dept} className="px-4 py-2 flex items-center justify-between gap-2 text-xs">
                <span className="font-bold text-slate-800 truncate">{d.dept}</span>
                <div className="flex items-center gap-2 shrink-0 text-[11px] font-bold">
                  <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700">{d.papers} papers</span>
                  <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800">{d.downloads} dl</span>
                  <span className="px-2 py-0.5 rounded bg-purple-100 text-purple-800">{d.shares} sh</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Live Traffic Feed */}
      <div className="border border-slate-200 rounded-xl overflow-hidden bg-white">
        <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <h4 className="text-xs font-black uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
            <Clock size={14} className="text-slate-600" />
            Recent PYQ Activity Feed
          </h4>
          <span className="text-[11px] font-bold text-slate-500">Latest {recentTraffic.length} events</span>
        </div>
        <div className="max-h-64 overflow-y-auto divide-y divide-slate-100">
          {recentTraffic.length === 0 ? (
            <p className="p-4 text-xs text-slate-500">No recent PYQ activity in this window.</p>
          ) : (
            recentTraffic.map((ev) => (
              <div key={ev.id} className="px-4 py-2 flex items-center justify-between gap-3 text-xs">
                <div className="min-w-0 flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-mono text-[10px] font-bold shrink-0">
                    {ev.type}
                  </span>
                  <span className="font-semibold text-slate-800 truncate">{ev.label}</span>
                </div>
                <div className="text-[11px] text-slate-500 shrink-0 text-right">
                  <span className="font-bold text-slate-700">{ev.actor}</span> • {new Date(ev.time).toLocaleString()}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

function MetricCard({ icon, label, value, sub }) {
  return (
    <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
      <div className="flex items-center justify-between mb-1">
        <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">{label}</span>
        {icon}
      </div>
      <div className="text-xl font-black text-slate-900">{value}</div>
      {sub && <div className="text-[11px] font-medium text-slate-500 mt-0.5 truncate">{sub}</div>}
    </div>
  );
}
