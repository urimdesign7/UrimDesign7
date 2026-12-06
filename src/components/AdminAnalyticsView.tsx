import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  BarChart3,
  Clock,
  Download,
  Globe,
  Monitor,
  RefreshCw,
  Search,
  Smartphone,
  Tablet,
  Users,
} from 'lucide-react';
import {
  fetchVisitLogs,
  recordSiteVisit,
  TRAFFIC_SOURCES,
  type TrafficSource,
  type VisitLogItem,
} from '../lib/analytics';

type DateRangeKey = 'today' | '7d' | '30d' | 'all';

const RANGE_OPTIONS: { key: DateRangeKey; label: string }[] = [
  { key: 'today', label: '오늘' },
  { key: '7d', label: '최근 7일' },
  { key: '30d', label: '최근 30일' },
  { key: 'all', label: '전체' },
];

const SOURCE_COLOR_MAP: Record<TrafficSource, string> = {
  '구글 검색': '#1E40AF',
  '네이버 검색': '#16A34A',
  '유튜브': '#DC2626',
  '인스타그램': '#DB2777',
  GitHub: '#0F172A',
  '카카오 · 메신저': '#D97706',
  'AI Studio · 프리뷰': '#4F46E5',
  '직접 유입': '#475569',
  '기타 외부 링크': '#64748B',
};

function getLocalDateKey(daysAgo = 0): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatDateTimeLabel(ms: number): string {
  const d = new Date(ms);
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${month}.${day} ${hh}:${mm}`;
}

export const AdminAnalyticsView: React.FC = () => {
  const [logs, setLogs] = useState<VisitLogItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [recordingTest, setRecordingTest] = useState<boolean>(false);
  const [range, setRange] = useState<DateRangeKey>('7d');
  const [sourceFilter, setSourceFilter] = useState<string>('전체');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [statusNotice, setStatusNotice] = useState<string>('');

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const rows = await fetchVisitLogs(500);
      setLogs(rows);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? '접속 통계를 불러오지 못했습니다. 권한 및 네트워크를 확인해 주세요.'
          : '접속 통계를 불러오는 중 오류가 발생했습니다.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAnalytics();
  }, [loadAnalytics]);

  const handleRecordSampleVisit = async () => {
    setRecordingTest(true);
    setStatusNotice('');
    try {
      await recordSiteVisit({ force: true });
      await loadAnalytics();
      setStatusNotice('현재 브라우저의 접속 로그 1건이 Firestore에 실시간 기록되었습니다.');
    } catch {
      setErrorMsg('테스트 접속 기록 저장에 실패했습니다.');
    } finally {
      setRecordingTest(false);
    }
  };

  const rangeFilteredLogs = useMemo(() => {
    if (range === 'all') return logs;
    const minKey =
      range === 'today'
        ? getLocalDateKey(0)
        : range === '7d'
        ? getLocalDateKey(6)
        : getLocalDateKey(29);
    return logs.filter((item) => item.dateKey >= minKey);
  }, [logs, range]);

  const tableFilteredLogs = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return rangeFilteredLogs.filter((item) => {
      const matchesSource = sourceFilter === '전체' || item.source === sourceFilter;
      if (!matchesSource) return false;
      if (!q) return true;
      return (
        item.source.toLowerCase().includes(q) ||
        item.referrerHost.toLowerCase().includes(q) ||
        item.landingPath.toLowerCase().includes(q) ||
        item.utmSource.toLowerCase().includes(q) ||
        item.utmCampaign.toLowerCase().includes(q) ||
        item.browser.toLowerCase().includes(q)
      );
    });
  }, [rangeFilteredLogs, sourceFilter, searchTerm]);

  const summary = useMemo(() => {
    const totalVisits = rangeFilteredLogs.length;
    const uniqueVisitors = new Set(rangeFilteredLogs.map((l) => l.visitorHash)).size;

    const sourceCounts = new Map<TrafficSource, number>();
    const hostCounts = new Map<string, number>();
    const browserCounts = new Map<string, number>();
    const landingCounts = new Map<string, number>();
    const deviceCounts = { desktop: 0, mobile: 0, tablet: 0 };

    for (const item of rangeFilteredLogs) {
      sourceCounts.set(item.source, (sourceCounts.get(item.source) || 0) + 1);
      hostCounts.set(item.referrerHost, (hostCounts.get(item.referrerHost) || 0) + 1);
      browserCounts.set(item.browser, (browserCounts.get(item.browser) || 0) + 1);
      landingCounts.set(item.landingPath, (landingCounts.get(item.landingPath) || 0) + 1);
      deviceCounts[item.deviceType] += 1;
    }

    const sourceBreakdown = Array.from(sourceCounts.entries())
      .map(([source, count]) => ({
        source,
        count,
        percent: totalVisits > 0 ? Math.round((count / totalVisits) * 100) : 0,
      }))
      .sort((a, b) => b.count - a.count);

    const topHosts = Array.from(hostCounts.entries())
      .map(([host, count]) => ({ host, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);

    const topBrowsers = Array.from(browserCounts.entries())
      .map(([browser, count]) => ({
        browser,
        count,
        percent: totalVisits > 0 ? Math.round((count / totalVisits) * 100) : 0,
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    const topLandings = Array.from(landingCounts.entries())
      .map(([path, count]) => ({ path, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    const desktopPct =
      totalVisits > 0 ? Math.round((deviceCounts.desktop / totalVisits) * 100) : 0;
    const mobilePct =
      totalVisits > 0
        ? Math.round(((deviceCounts.mobile + deviceCounts.tablet) / totalVisits) * 100)
        : 0;

    return {
      totalVisits,
      uniqueVisitors,
      topSource: sourceBreakdown[0] || null,
      sourceBreakdown,
      topHosts,
      topBrowsers,
      topLandings,
      deviceCounts,
      desktopPct,
      mobilePct,
    };
  }, [rangeFilteredLogs]);

  const dailySeries = useMemo(() => {
    const daysToShow = range === 'today' ? 1 : range === '30d' ? 14 : 7;
    const buckets = new Map<string, { visits: number; visitors: Set<string> }>();
    for (let i = daysToShow - 1; i >= 0; i -= 1) {
      const key = getLocalDateKey(i);
      buckets.set(key, { visits: 0, visitors: new Set() });
    }
    for (const item of rangeFilteredLogs) {
      const bucket = buckets.get(item.dateKey);
      if (bucket) {
        bucket.visits += 1;
        bucket.visitors.add(item.visitorHash);
      }
    }
    return Array.from(buckets.entries()).map(([dateKey, val]) => ({
      dateKey,
      shortLabel: dateKey.slice(5).replace('-', '.'),
      visits: val.visits,
      unique: val.visitors.size,
    }));
  }, [rangeFilteredLogs, range]);

  const maxDailyVisits = useMemo(
    () => Math.max(1, ...dailySeries.map((d) => d.visits)),
    [dailySeries]
  );

  const handleExportCsv = () => {
    const headers = [
      '날짜',
      '시간',
      '유입경로',
      '유입도메인',
      '방문경로',
      'UTM_Source',
      'UTM_Medium',
      'UTM_Campaign',
      '디바이스',
      '브라우저',
    ];
    const rows = tableFilteredLogs.map((l) => [
      l.dateKey,
      formatDateTimeLabel(l.createdAtMs),
      l.source,
      l.referrerHost,
      l.landingPath,
      l.utmSource,
      l.utmMedium,
      l.utmCampaign,
      l.deviceType,
      l.browser,
    ]);
    const csv = [headers, ...rows]
      .map((cols) => cols.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `urimdesign7-traffic-${getLocalDateKey(0)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setStatusNotice('접속 통계 CSV 파일이 다운로드되었습니다.');
  };

  return (
    <div className="w-full">
      {/* Analytics Toolbar */}
      <div className="mb-6 flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1.5 rounded-xl bg-slate-100 p-1">
          {RANGE_OPTIONS.map((opt) => {
            const active = range === opt.key;
            return (
              <button
                key={opt.key}
                type="button"
                onClick={() => setRange(opt.key)}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#1E40AF] text-white shadow-xs'
                    : 'text-slate-600 hover:text-[#0F172A]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={recordingTest}
            onClick={() => void handleRecordSampleVisit()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#0F172A] transition-colors hover:border-slate-500 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Activity className="h-3.5 w-3.5 text-[#1E40AF]" />
            <span>{recordingTest ? '기록 중...' : '현재 접속 기록 테스트'}</span>
          </button>

          <button
            type="button"
            disabled={loading}
            onClick={() => void loadAnalytics()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#0F172A] transition-colors hover:border-slate-500 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>새로고침</span>
          </button>

          <button
            type="button"
            disabled={tableFilteredLogs.length === 0}
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F172A] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800 disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            <span>CSV 내보내기</span>
          </button>
        </div>
      </div>

      {statusNotice && (
        <div
          role="status"
          className="mb-6 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-900"
        >
          {statusNotice}
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700"
        >
          {errorMsg}
        </div>
      )}

      {/* Loading Skeleton */}
      {loading ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[0, 1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="h-28 animate-pulse rounded-2xl border border-slate-200 bg-white p-5"
              />
            ))}
          </div>
          <div className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white p-6" />
        </div>
      ) : (
        <>
          {/* 4-Column KPI Summary Strip */}
          <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="mb-3 flex items-center justify-between text-xs font-semibold text-slate-500">
                <span>총 접속 세션</span>
                <BarChart3 className="h-4 w-4 text-[#1E40AF]" />
              </div>
              <div className="font-mono-tabular text-3xl font-bold tracking-tight text-[#0F172A]">
                {summary.totalVisits.toLocaleString()}
              </div>
              <p className="mt-1.5 text-xs text-slate-500">
                선택 기간 누적 방문 세션 수
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="mb-3 flex items-center justify-between text-xs font-semibold text-slate-500">
                <span>순 방문자 수</span>
                <Users className="h-4 w-4 text-[#1E40AF]" />
              </div>
              <div className="font-mono-tabular text-3xl font-bold tracking-tight text-[#0F172A]">
                {summary.uniqueVisitors.toLocaleString()}
              </div>
              <p className="mt-1.5 text-xs text-slate-500">
                브라우저 식별자 기준 고유 방문자
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="mb-3 flex items-center justify-between text-xs font-semibold text-slate-500">
                <span>최다 유입 경로</span>
                <Globe className="h-4 w-4 text-[#1E40AF]" />
              </div>
              <div className="truncate font-display text-2xl font-bold tracking-tight text-[#0F172A]">
                {summary.topSource ? summary.topSource.source : '집계 대기'}
              </div>
              <p className="font-mono-tabular mt-2 text-xs text-slate-500">
                {summary.topSource
                  ? `${summary.topSource.count}건 · 전체의 ${summary.topSource.percent}%`
                  : '아직 수집된 유입 기록이 없습니다'}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="mb-3 flex items-center justify-between text-xs font-semibold text-slate-500">
                <span>접속 환경 비중</span>
                <Monitor className="h-4 w-4 text-[#1E40AF]" />
              </div>
              <div className="font-mono-tabular flex items-baseline gap-2 text-2xl font-bold text-[#0F172A]">
                <span>PC {summary.desktopPct}%</span>
                <span className="text-sm font-medium text-slate-400">/</span>
                <span className="text-xl text-[#1E40AF]">모바일 {summary.mobilePct}%</span>
              </div>
              <p className="font-mono-tabular mt-2 text-xs text-slate-500">
                데스크톱 {summary.deviceCounts.desktop} · 모바일/태블릿{' '}
                {summary.deviceCounts.mobile + summary.deviceCounts.tablet}
              </p>
            </div>
          </div>

          {/* Empty State if zero logs yet */}
          {summary.totalVisits === 0 ? (
            <div className="mb-6 rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
              <BarChart3 className="mx-auto mb-3 h-8 w-8 text-slate-400" />
              <h2 className="font-display mb-2 text-lg font-bold text-[#0F172A]">
                선택한 기간에 수집된 접속 통계가 없습니다
              </h2>
              <p className="mx-auto mb-6 max-w-md text-xs leading-relaxed text-slate-500">
                일반 방문자가 포트폴리오에 접속하면 검색엔진(Google · 네이버), 유튜브, SNS, 직접 유입 등 유입 경로와 접속 환경이 자동으로 안전하게 기록됩니다.
              </p>
              <button
                type="button"
                disabled={recordingTest}
                onClick={() => void handleRecordSampleVisit()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#1E40AF] px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#1D4ED8] cursor-pointer"
              >
                <Activity className="h-3.5 w-3.5" />
                <span>현재 접속 기록 테스트 생성하기</span>
              </button>
            </div>
          ) : (
            <>
              {/* Daily Traffic Bar Chart */}
              <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-6">
                <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-base font-bold text-[#0F172A]">
                      일자별 접속 추이
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-500">
                      최근 {dailySeries.length}일 기준 접속 세션 및 순 방문자 변화
                    </p>
                  </div>
                  <div className="flex items-center gap-4 text-xs text-slate-600">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-xs bg-[#1E40AF]" />
                      총 접속
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-xs bg-slate-300" />
                      순 방문자
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-7 gap-2 sm:gap-3" style={{ gridTemplateColumns: `repeat(${dailySeries.length}, minmax(0, 1fr))` }}>
                  {dailySeries.map((day) => {
                    const visitHeight = Math.max(
                      day.visits > 0 ? 10 : 2,
                      Math.round((day.visits / maxDailyVisits) * 140)
                    );
                    const uniqueHeight = Math.max(
                      day.unique > 0 ? 8 : 2,
                      Math.round((day.unique / maxDailyVisits) * 140)
                    );
                    return (
                      <div key={day.dateKey} className="flex flex-col items-center">
                        <div className="font-mono-tabular mb-1.5 text-[11px] font-semibold text-[#0F172A]">
                          {day.visits}
                        </div>
                        <div className="flex h-36 w-full items-end justify-center gap-1 border-b border-slate-200 pb-1">
                          <div
                            title={`${day.dateKey} 총 접속 ${day.visits}건`}
                            style={{ height: `${visitHeight}px` }}
                            className="w-2.5 rounded-t bg-[#1E40AF] transition-all sm:w-4"
                          />
                          <div
                            title={`${day.dateKey} 순 방문자 ${day.unique}명`}
                            style={{ height: `${uniqueHeight}px` }}
                            className="w-2 rounded-t bg-slate-300 transition-all sm:w-3"
                          />
                        </div>
                        <div className="font-mono-tabular mt-2 text-[11px] text-slate-500">
                          {day.shortLabel}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* 2-Column Referral & Device Breakdown */}
              <div className="mb-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
                {/* Left: Referral Channels */}
                <section className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-7">
                  <div className="mb-4 flex items-center justify-between">
                    <h2 className="font-display text-base font-bold text-[#0F172A]">
                      유입 경로별 접속 분포
                    </h2>
                    <span className="font-mono-tabular text-xs text-slate-500">
                      총 {summary.totalVisits}건
                    </span>
                  </div>

                  <div className="space-y-3.5">
                    {summary.sourceBreakdown.map((row) => (
                      <div key={row.source}>
                        <div className="mb-1 flex items-center justify-between text-xs">
                          <span className="font-semibold text-[#0F172A]">{row.source}</span>
                          <span className="font-mono-tabular text-slate-600">
                            {row.count}건 ({row.percent}%)
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            style={{
                              width: `${Math.max(row.percent, 3)}%`,
                              backgroundColor: SOURCE_COLOR_MAP[row.source] || '#1E40AF',
                            }}
                            className="h-full rounded-full transition-all"
                          />
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Top Referring Domains */}
                  <div className="mt-6 border-t border-slate-100 pt-5">
                    <h3 className="mb-3 text-xs font-semibold text-slate-500">
                      상위 유입 도메인 (Referrer Host)
                    </h3>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {summary.topHosts.map((h) => (
                        <div
                          key={h.host}
                          className="flex items-center justify-between rounded-lg border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs"
                        >
                          <span className="truncate font-medium text-[#0F172A]">
                            {h.host === 'direct' ? '직접 주소 입력 / 북마크' : h.host}
                          </span>
                          <span className="font-mono-tabular ml-2 font-semibold text-[#1E40AF]">
                            {h.count}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </section>

                {/* Right: Device, Browser & Landing Sections */}
                <section className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-5">
                  <h2 className="font-display mb-4 text-base font-bold text-[#0F172A]">
                    접속 환경 및 랜딩 페이지
                  </h2>

                  <div className="mb-5 grid grid-cols-3 gap-2.5">
                    <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3 text-center">
                      <Monitor className="mx-auto mb-1 h-4 w-4 text-slate-600" />
                      <div className="text-[11px] text-slate-500">데스크톱</div>
                      <div className="font-mono-tabular mt-0.5 text-sm font-bold text-[#0F172A]">
                        {summary.deviceCounts.desktop}
                      </div>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3 text-center">
                      <Smartphone className="mx-auto mb-1 h-4 w-4 text-[#1E40AF]" />
                      <div className="text-[11px] text-slate-500">모바일</div>
                      <div className="font-mono-tabular mt-0.5 text-sm font-bold text-[#0F172A]">
                        {summary.deviceCounts.mobile}
                      </div>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3 text-center">
                      <Tablet className="mx-auto mb-1 h-4 w-4 text-slate-600" />
                      <div className="text-[11px] text-slate-500">태블릿</div>
                      <div className="font-mono-tabular mt-0.5 text-sm font-bold text-[#0F172A]">
                        {summary.deviceCounts.tablet}
                      </div>
                    </div>
                  </div>

                  <div className="mb-5 border-t border-slate-100 pt-4">
                    <h3 className="mb-2.5 text-xs font-semibold text-slate-500">브라우저 분포</h3>
                    <div className="space-y-2">
                      {summary.topBrowsers.map((b) => (
                        <div
                          key={b.browser}
                          className="flex items-center justify-between text-xs"
                        >
                          <span className="font-medium text-[#0F172A]">{b.browser}</span>
                          <span className="font-mono-tabular text-slate-600">
                            {b.count}건 ({b.percent}%)
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="border-t border-slate-100 pt-4">
                    <h3 className="mb-2.5 text-xs font-semibold text-slate-500">주요 첫 진입 경로</h3>
                    <div className="space-y-2">
                      {summary.topLandings.map((l) => (
                        <div
                          key={l.path}
                          className="flex items-center justify-between text-xs"
                        >
                          <span className="truncate font-mono-tabular text-slate-700">
                            {l.path}
                          </span>
                          <span className="font-mono-tabular ml-2 font-semibold text-[#0F172A]">
                            {l.count}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </section>
              </div>
            </>
          )}

          {/* Recent Visit Logs Table */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6">
            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-slate-500" />
                <h2 className="font-display text-base font-bold text-[#0F172A]">
                  최근 접속 로그 ({tableFilteredLogs.length})
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={sourceFilter}
                  onChange={(e) => setSourceFilter(e.target.value)}
                  aria-label="유입 경로 필터"
                  className="rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-1.5 text-xs font-medium text-[#0F172A] focus:border-[#1E40AF] focus:bg-white focus:outline-none"
                >
                  <option value="전체">전체 유입 경로</option>
                  {TRAFFIC_SOURCES.map((src) => (
                    <option key={src} value={src}>
                      {src}
                    </option>
                  ))}
                </select>

                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="search"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="도메인, UTM, 경로 검색"
                    className="rounded-xl border border-slate-200 bg-[#F8FAFC] py-1.5 pl-8 pr-3 text-xs text-[#0F172A] placeholder:text-slate-400 focus:border-[#1E40AF] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {tableFilteredLogs.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-500">
                표시할 접속 로그가 없습니다.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2.5 pr-4 font-semibold">접속 시각</th>
                      <th className="py-2.5 pr-4 font-semibold">유입 채널</th>
                      <th className="py-2.5 pr-4 font-semibold">유입 도메인 · UTM</th>
                      <th className="py-2.5 pr-4 font-semibold">진입 경로</th>
                      <th className="py-2.5 font-semibold text-right">환경</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {tableFilteredLogs.slice(0, 60).map((item) => (
                      <tr key={item.id} className="hover:bg-[#F8FAFC] transition-colors">
                        <td className="font-mono-tabular py-2.5 pr-4 whitespace-nowrap text-slate-600">
                          {formatDateTimeLabel(item.createdAtMs)}
                        </td>
                        <td className="py-2.5 pr-4 whitespace-nowrap font-semibold text-[#0F172A]">
                          {item.source}
                        </td>
                        <td className="py-2.5 pr-4 text-slate-600">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span>
                              {item.referrerHost === 'direct' ? '직접 입력' : item.referrerHost}
                            </span>
                            {item.utmSource !== 'none' && (
                              <span className="font-mono-tabular text-[11px] text-[#1E40AF]">
                                · utm:{item.utmSource}
                                {item.utmCampaign !== 'none' ? `/${item.utmCampaign}` : ''}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="font-mono-tabular py-2.5 pr-4 max-w-[200px] truncate text-slate-600">
                          {item.landingPath}
                        </td>
                        <td className="py-2.5 text-right whitespace-nowrap text-slate-600">
                          {item.deviceType === 'mobile'
                            ? '모바일'
                            : item.deviceType === 'tablet'
                            ? '태블릿'
                            : 'PC'}{' '}
                          · {item.browser}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
};
