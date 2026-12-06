import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  ExternalLink,
  Inbox,
  Mail,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  createProjectInquiry,
  deleteProjectInquiry,
  fetchProjectInquiries,
  getInquiryTrackMeta,
  INQUIRY_STATUSES,
  INQUIRY_TRACKS,
  type InquiryStatus,
  type InquiryTrackId,
  type ProjectInquiryItem,
  updateProjectInquiry,
} from '../lib/inquiries';

interface AdminInquiriesViewProps {
  onSummaryChange?: (summary: { total: number; newCount: number }) => void;
}

const STATUS_STYLE_MAP: Record<InquiryStatus, string> = {
  '신규 접수': 'border-blue-200 bg-blue-50 text-[#1E40AF]',
  '검토 중': 'border-amber-200 bg-amber-50 text-amber-800',
  '상담 진행': 'border-indigo-200 bg-indigo-50 text-indigo-800',
  '계약 · 진행': 'border-emerald-200 bg-emerald-50 text-emerald-800',
  '보류 · 완료': 'border-slate-200 bg-slate-100 text-slate-600',
};

function formatDateTime(ms: number): string {
  const d = new Date(ms);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${year}.${month}.${day} ${hh}:${mm}`;
}

function escapeCsvCell(value: string): string {
  const str = String(value || '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export const AdminInquiriesView: React.FC<AdminInquiriesViewProps> = ({ onSummaryChange }) => {
  const [inquiries, setInquiries] = useState<ProjectInquiryItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [noticeMsg, setNoticeMsg] = useState<string>('');

  const [statusFilter, setStatusFilter] = useState<'전체' | InquiryStatus>('전체');
  const [trackFilter, setTrackFilter] = useState<'전체' | InquiryTrackId>('전체');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editStatus, setEditStatus] = useState<InquiryStatus>('신규 접수');
  const [editTrackId, setEditTrackId] = useState<InquiryTrackId>('plan');
  const [editScope, setEditScope] = useState<string>(INQUIRY_TRACKS[0].options[0]);
  const [editMemo, setEditMemo] = useState<string>('');
  const [saving, setSaving] = useState<boolean>(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [copiedEmail, setCopiedEmail] = useState<boolean>(false);

  // Manual inquiry drawer
  const [showManualForm, setShowManualForm] = useState<boolean>(false);
  const [manualTrackId, setManualTrackId] = useState<InquiryTrackId>('plan');
  const [manualScope, setManualScope] = useState<string>(INQUIRY_TRACKS[0].options[0]);
  const [manualName, setManualName] = useState<string>('');
  const [manualOrg, setManualOrg] = useState<string>('');
  const [manualEmail, setManualEmail] = useState<string>('');
  const [manualMessage, setManualMessage] = useState<string>('');
  const [manualStatus, setManualStatus] = useState<InquiryStatus>('상담 진행');
  const [manualMemo, setManualMemo] = useState<string>('');
  const [manualSubmitting, setManualSubmitting] = useState<boolean>(false);
  const [manualError, setManualError] = useState<string>('');

  const loadInquiries = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const rows = await fetchProjectInquiries(200);
      setInquiries(rows);
      onSummaryChange?.({
        total: rows.length,
        newCount: rows.filter((r) => r.status === '신규 접수').length,
      });
      setSelectedId((prev) => {
        if (prev && rows.some((r) => r.id === prev)) return prev;
        return rows[0]?.id || null;
      });
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : '프로젝트 의뢰 목록을 불러오는 중 오류가 발생했습니다.'
      );
    } finally {
      setLoading(false);
    }
  }, [onSummaryChange]);

  useEffect(() => {
    void loadInquiries();
  }, [loadInquiries]);

  useEffect(() => {
    if (!noticeMsg) return;
    const timer = setTimeout(() => setNoticeMsg(''), 3500);
    return () => clearTimeout(timer);
  }, [noticeMsg]);

  const selectedInquiry = useMemo(
    () => inquiries.find((item) => item.id === selectedId) || null,
    [inquiries, selectedId]
  );

  // Sync editor state when selected inquiry changes
  useEffect(() => {
    if (!selectedInquiry) return;
    setEditStatus(selectedInquiry.status);
    setEditTrackId(selectedInquiry.trackId);
    setEditScope(selectedInquiry.scope);
    setEditMemo(selectedInquiry.adminMemo);
    setConfirmDeleteId(null);
    setCopiedEmail(false);
  }, [selectedInquiry]);

  const summaryCounts = useMemo(() => {
    const newCount = inquiries.filter((i) => i.status === '신규 접수').length;
    const activeCount = inquiries.filter(
      (i) => i.status === '검토 중' || i.status === '상담 진행'
    ).length;
    const wonOrDoneCount = inquiries.filter(
      (i) => i.status === '계약 · 진행' || i.status === '보류 · 완료'
    ).length;
    return {
      total: inquiries.length,
      newCount,
      activeCount,
      wonOrDoneCount,
    };
  }, [inquiries]);

  const statusCounts = useMemo(() => {
    const map: Record<'전체' | InquiryStatus, number> = {
      전체: inquiries.length,
      '신규 접수': 0,
      '검토 중': 0,
      '상담 진행': 0,
      '계약 · 진행': 0,
      '보류 · 완료': 0,
    };
    for (const item of inquiries) {
      map[item.status] = (map[item.status] || 0) + 1;
    }
    return map;
  }, [inquiries]);

  const filteredInquiries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return inquiries.filter((item) => {
      const matchStatus = statusFilter === '전체' || item.status === statusFilter;
      const matchTrack = trackFilter === '전체' || item.trackId === trackFilter;
      if (!matchStatus || !matchTrack) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.organization.toLowerCase().includes(q) ||
        item.email.toLowerCase().includes(q) ||
        item.scope.toLowerCase().includes(q) ||
        item.message.toLowerCase().includes(q) ||
        item.adminMemo.toLowerCase().includes(q)
      );
    });
  }, [inquiries, statusFilter, trackFilter, searchQuery]);

  const editTrackMeta = useMemo(() => getInquiryTrackMeta(editTrackId), [editTrackId]);
  const manualTrackMeta = useMemo(() => getInquiryTrackMeta(manualTrackId), [manualTrackId]);

  const handleSaveChanges = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedInquiry) return;
    setSaving(true);
    setErrorMsg('');
    try {
      await updateProjectInquiry(selectedInquiry.id, {
        status: editStatus,
        adminMemo: editMemo,
        trackId: editTrackId,
        scope: editScope,
      });
      await loadInquiries();
      setNoticeMsg(`'${selectedInquiry.name}' 의뢰 상태가 저장되었습니다.`);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : '의뢰 정보 저장 중 오류가 발생했습니다.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    setErrorMsg('');
    try {
      await deleteProjectInquiry(id);
      setConfirmDeleteId(null);
      if (selectedId === id) {
        setSelectedId(null);
      }
      await loadInquiries();
      setNoticeMsg('선택한 의뢰 기록이 삭제되었습니다.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : '의뢰 삭제 중 오류가 발생했습니다.');
    }
  };

  const handleCreateManual = async (e: React.FormEvent) => {
    e.preventDefault();
    setManualError('');
    if (!manualName.trim()) {
      setManualError('담당자 성함을 입력해 주세요.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(manualEmail.trim())) {
      setManualError('올바른 이메일 주소를 입력해 주세요.');
      return;
    }
    if (manualMessage.trim().length < 10) {
      setManualError('문의 내용을 10자 이상 입력해 주세요.');
      return;
    }

    setManualSubmitting(true);
    try {
      const createdId = await createProjectInquiry(
        {
          trackId: manualTrackId,
          scope: manualScope,
          name: manualName.trim(),
          organization: manualOrg.trim(),
          email: manualEmail.trim(),
          message: manualMessage.trim(),
          status: manualStatus,
          adminMemo: manualMemo.trim(),
        },
        { asAdmin: true }
      );
      setShowManualForm(false);
      setManualName('');
      setManualOrg('');
      setManualEmail('');
      setManualMessage('');
      setManualMemo('');
      setManualStatus('상담 진행');
      await loadInquiries();
      setSelectedId(createdId);
      setNoticeMsg('수기 의뢰가 데이터베이스에 등록되었습니다.');
    } catch (err) {
      setManualError(
        err instanceof Error ? err.message : '수기 의뢰 등록 중 오류가 발생했습니다.'
      );
    } finally {
      setManualSubmitting(false);
    }
  };

  const handleExportCsv = () => {
    const header = [
      '접수일시',
      '접수번호',
      '상태',
      '상담구분',
      '세부영역',
      '담당자',
      '기관기업명',
      '이메일',
      '문의내용',
      '관리자메모',
    ];
    const lines = [
      header.join(','),
      ...filteredInquiries.map((item) =>
        [
          formatDateTime(item.createdAtMs),
          item.id,
          item.status,
          item.trackLabel,
          item.scope,
          item.name,
          item.organization,
          item.email,
          item.message,
          item.adminMemo,
        ]
          .map(escapeCsvCell)
          .join(',')
      ),
    ];
    const blob = new Blob([`\uFEFF${lines.join('\n')}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `urimdesign7-inquiries-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setNoticeMsg('의뢰 내역 CSV 파일이 다운로드되었습니다.');
  };

  const handleCopyEmail = async (emailText: string) => {
    try {
      await navigator.clipboard.writeText(emailText);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = emailText;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopiedEmail(true);
    setTimeout(() => setCopiedEmail(false), 2000);
  };

  const replyGmailHref = useMemo(() => {
    if (!selectedInquiry) return '#';
    const subject = `Re: [${selectedInquiry.trackLabel}] ${
      selectedInquiry.organization || selectedInquiry.name
    }님 상담 문의 회신`;
    const body = `${selectedInquiry.name}님 안녕하세요.\nUrimDesign7입니다.\n\n남겨주신 '${selectedInquiry.scope}' 관련 문의 확인하여 회신드립니다.\n\n`;
    return `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(
      selectedInquiry.email
    )}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  }, [selectedInquiry]);

  return (
    <div className="space-y-4">
      {/* Status / Error Feedback */}
      {noticeMsg && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-900"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" />
          <span>{noticeMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800"
        >
          {errorMsg}
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="text-xs font-medium text-slate-500">전체 접수 의뢰</div>
          <div className="font-mono-tabular mt-1.5 text-2xl font-bold text-[#0F172A]">
            {summaryCounts.total}
            <span className="ml-1 text-xs font-normal text-slate-500">건</span>
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="text-xs font-medium text-slate-500">신규 접수 (미확인)</div>
          <div className="font-mono-tabular mt-1.5 text-2xl font-bold text-[#1E40AF]">
            {summaryCounts.newCount}
            <span className="ml-1 text-xs font-normal text-slate-500">건</span>
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="text-xs font-medium text-slate-500">검토 · 상담 진행</div>
          <div className="font-mono-tabular mt-1.5 text-2xl font-bold text-amber-700">
            {summaryCounts.activeCount}
            <span className="ml-1 text-xs font-normal text-slate-500">건</span>
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="text-xs font-medium text-slate-500">계약 · 완료</div>
          <div className="font-mono-tabular mt-1.5 text-2xl font-bold text-emerald-700">
            {summaryCounts.wonOrDoneCount}
            <span className="ml-1 text-xs font-normal text-slate-500">건</span>
          </div>
        </div>
      </div>

      {/* Filter & Action Toolbar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          {/* Status Filter Tabs */}
          <div
            role="tablist"
            aria-label="의뢰 진행 상태 필터"
            className="flex flex-wrap items-center gap-1 rounded-xl bg-slate-100 p-1"
          >
            {(['전체', ...INQUIRY_STATUSES] as const).map((status) => {
              const active = statusFilter === status;
              return (
                <button
                  key={status}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setStatusFilter(status)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-[#1E40AF] text-white shadow-xs'
                      : 'text-slate-600 hover:text-[#0F172A]'
                  }`}
                >
                  <span>{status}</span>
                  <span
                    className={`font-mono-tabular text-[11px] ${
                      active ? 'text-blue-100' : 'text-slate-400'
                    }`}
                  >
                    {statusCounts[status]}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Right Controls */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowManualForm((prev) => !prev)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#1E40AF] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1D4ED8] whitespace-nowrap cursor-pointer"
            >
              {showManualForm ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
              <span>{showManualForm ? '등록 창 닫기' : '수기 의뢰 등록'}</span>
            </button>

            <button
              type="button"
              onClick={handleExportCsv}
              disabled={filteredInquiries.length === 0}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#0F172A] transition-colors hover:border-slate-500 disabled:opacity-50 whitespace-nowrap cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              <span>CSV 내보내기</span>
            </button>

            <button
              type="button"
              onClick={() => void loadInquiries()}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-slate-500 disabled:opacity-50 whitespace-nowrap cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>새로고침</span>
            </button>
          </div>
        </div>

        {/* Track + Search Row */}
        <div className="mt-3 flex flex-col gap-2.5 sm:flex-row">
          <select
            aria-label="상담 구분 필터"
            value={trackFilter}
            onChange={(e) => setTrackFilter(e.target.value as '전체' | InquiryTrackId)}
            className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs font-medium text-[#0F172A] focus:border-[#1E40AF] focus:bg-white focus:outline-none sm:w-48"
          >
            <option value="전체">전체 상담 구분</option>
            {INQUIRY_TRACKS.map((track) => (
              <option key={track.id} value={track.id}>
                {track.label}
              </option>
            ))}
          </select>

          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="담당자, 기관명, 이메일, 문의 내용 또는 메모 검색"
              className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] py-2 pl-9 pr-3 text-xs text-[#0F172A] placeholder:text-slate-400 focus:border-[#1E40AF] focus:bg-white focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Optional Manual Registration Drawer */}
      {showManualForm && (
        <form
          onSubmit={handleCreateManual}
          className="rounded-2xl border border-blue-200 bg-white p-5 space-y-4"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="font-display text-sm font-bold text-[#0F172A]">
                수기 의뢰 직접 등록 (전화 · 메신저 · 이메일 접수분)
              </h3>
              <p className="text-xs text-slate-500">
                외부 채널로 들어온 상담 의뢰도 관리자 의뢰 목록에 통합 관리할 수 있습니다.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowManualForm(false)}
              aria-label="수기 의뢰 등록 닫기"
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">상담 구분</label>
              <select
                value={manualTrackId}
                onChange={(e) => {
                  const nextId = e.target.value as InquiryTrackId;
                  setManualTrackId(nextId);
                  setManualScope(getInquiryTrackMeta(nextId).options[0]);
                }}
                className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs text-[#0F172A] focus:border-[#1E40AF] focus:bg-white focus:outline-none"
              >
                {INQUIRY_TRACKS.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">세부 영역</label>
              <select
                value={manualScope}
                onChange={(e) => setManualScope(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs text-[#0F172A] focus:border-[#1E40AF] focus:bg-white focus:outline-none"
              >
                {manualTrackMeta.options.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">초기 상태</label>
              <select
                value={manualStatus}
                onChange={(e) => setManualStatus(e.target.value as InquiryStatus)}
                className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs text-[#0F172A] focus:border-[#1E40AF] focus:bg-white focus:outline-none"
              >
                {INQUIRY_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                담당자 성함 *
              </label>
              <input
                type="text"
                maxLength={80}
                value={manualName}
                onChange={(e) => setManualName(e.target.value)}
                placeholder="홍길동"
                className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs text-[#0F172A] focus:border-[#1E40AF] focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                기관 · 기업명
              </label>
              <input
                type="text"
                maxLength={120}
                value={manualOrg}
                onChange={(e) => setManualOrg(e.target.value)}
                placeholder="예: 우림하우스"
                className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs text-[#0F172A] focus:border-[#1E40AF] focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                회신 이메일 *
              </label>
              <input
                type="email"
                maxLength={160}
                value={manualEmail}
                onChange={(e) => setManualEmail(e.target.value)}
                placeholder="client@company.com"
                className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs text-[#0F172A] focus:border-[#1E40AF] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                문의 내용 (10자 이상) *
              </label>
              <textarea
                rows={3}
                maxLength={3000}
                value={manualMessage}
                onChange={(e) => setManualMessage(e.target.value)}
                placeholder="고객이 요청한 프로젝트 내용, 예산, 희망 일정 등을 입력하세요."
                className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs text-[#0F172A] focus:border-[#1E40AF] focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                관리자 초기 메모
              </label>
              <textarea
                rows={3}
                maxLength={2000}
                value={manualMemo}
                onChange={(e) => setManualMemo(e.target.value)}
                placeholder="유선 상담 요약, 견적 발송 예정일 등 내부 참고 메모"
                className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs text-[#0F172A] focus:border-[#1E40AF] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          {manualError && (
            <p role="alert" className="text-xs font-medium text-red-700">
              {manualError}
            </p>
          )}

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowManualForm(false)}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-600 hover:border-slate-500 cursor-pointer"
            >
              취소
            </button>
            <button
              type="submit"
              disabled={manualSubmitting}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#1E40AF] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-60 cursor-pointer"
            >
              <Check className="h-3.5 w-3.5" />
              <span>{manualSubmitting ? '등록 중...' : '의뢰 등록하기'}</span>
            </button>
          </div>
        </form>
      )}

      {/* 2-Column Master-Detail Workspace */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12 xl:items-start">
        {/* Left List */}
        <section
          aria-label="프로젝트 의뢰 목록"
          className="rounded-2xl border border-slate-200 bg-white p-4 xl:col-span-5"
        >
          <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-2.5">
            <h2 className="font-display text-sm font-bold text-[#0F172A]">
              접수 의뢰 목록 ({filteredInquiries.length})
            </h2>
            <span className="text-[11px] text-slate-500">최신순 정렬</span>
          </div>

          {loading ? (
            <div className="py-12 text-center text-xs text-slate-500">
              의뢰 목록을 불러오는 중...
            </div>
          ) : filteredInquiries.length === 0 ? (
            <div className="py-12 text-center">
              <Inbox className="mx-auto mb-2.5 h-8 w-8 text-slate-300" />
              <p className="text-xs font-semibold text-slate-700">
                조건에 해당하는 의뢰가 없습니다
              </p>
              <p className="mt-1 text-[11px] text-slate-500">
                홈페이지 문의 양식으로 접수되거나 상단 &lsquo;수기 의뢰 등록&rsquo;으로 추가할 수
                있습니다.
              </p>
            </div>
          ) : (
            <div className="max-h-[640px] space-y-2 overflow-y-auto pr-1">
              {filteredInquiries.map((item) => {
                const isSelected = item.id === selectedId;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedId(item.id)}
                    className={`w-full rounded-xl border p-3.5 text-left transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-[#1E40AF] bg-[#F4F7FF]'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="mb-1.5 flex items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold ${
                          STATUS_STYLE_MAP[item.status]
                        }`}
                      >
                        {item.status}
                      </span>
                      <span className="font-mono-tabular text-[11px] text-slate-400">
                        {formatDateTime(item.createdAtMs)}
                      </span>
                    </div>

                    <div className="flex items-baseline gap-1.5 text-sm font-bold text-[#0F172A]">
                      <span className="truncate">{item.name}</span>
                      {item.organization && (
                        <span className="truncate text-xs font-medium text-slate-500">
                          · {item.organization}
                        </span>
                      )}
                    </div>

                    <div className="mt-0.5 text-[11px] font-semibold text-[#1E40AF] truncate">
                      {item.trackLabel} · {item.scope}
                    </div>

                    <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-600">
                      {item.message}
                    </p>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Right Detail & Management Panel */}
        <section
          aria-label="의뢰 상세 및 진행 관리"
          className="rounded-2xl border border-slate-200 bg-white p-5 xl:col-span-7"
        >
          {!selectedInquiry ? (
            <div className="py-16 text-center text-xs text-slate-500">
              좌측 목록에서 의뢰 항목을 선택하면 상세 내용과 진행 상태를 관리할 수 있습니다.
            </div>
          ) : (
            <div className="space-y-5">
              {/* Detail Header */}
              <div className="flex flex-col gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <div className="mb-1.5 flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold ${
                        STATUS_STYLE_MAP[selectedInquiry.status]
                      }`}
                    >
                      {selectedInquiry.status}
                    </span>
                    <span className="font-mono-tabular text-[11px] text-slate-400">
                      {selectedInquiry.id}
                    </span>
                  </div>
                  <h2 className="font-display text-lg font-bold text-[#0F172A]">
                    {selectedInquiry.name}
                    {selectedInquiry.organization && (
                      <span className="ml-2 text-sm font-medium text-slate-500">
                        ({selectedInquiry.organization})
                      </span>
                    )}
                  </h2>
                  <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" />
                      <span>접수: {formatDateTime(selectedInquiry.createdAtMs)}</span>
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono-tabular text-[#0F172A]">
                      <Mail className="h-3.5 w-3.5 text-slate-400" />
                      <span>{selectedInquiry.email}</span>
                    </span>
                  </div>
                </div>

                {/* Quick Reply & Delete */}
                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href={replyGmailHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#1E40AF] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1D4ED8] whitespace-nowrap"
                  >
                    <span>Gmail 회신</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                  <button
                    type="button"
                    onClick={() => void handleCopyEmail(selectedInquiry.email)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-slate-500 whitespace-nowrap cursor-pointer"
                  >
                    {copiedEmail ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-700" />
                        <span>이메일 복사됨</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>이메일 복사</span>
                      </>
                    )}
                  </button>

                  {confirmDeleteId === selectedInquiry.id ? (
                    <div className="flex items-center gap-1 rounded-xl border border-red-200 bg-red-50 px-2.5 py-1.5">
                      <button
                        type="button"
                        onClick={() => void handleDelete(selectedInquiry.id)}
                        className="rounded-lg bg-red-600 px-2 py-0.5 text-[11px] font-semibold text-white hover:bg-red-700 cursor-pointer"
                      >
                        삭제 확인
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-1.5 text-[11px] font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                      >
                        취소
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(selectedInquiry.id)}
                      aria-label="의뢰 삭제"
                      title="의뢰 삭제"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 text-slate-400 transition-colors hover:border-red-300 hover:bg-red-50 hover:text-red-700 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* Original Client Submission Summary */}
              <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 space-y-3">
                <div className="grid grid-cols-1 gap-2 border-b border-slate-200 pb-3 text-xs sm:grid-cols-2">
                  <div>
                    <span className="text-slate-500">접수 상담 구분: </span>
                    <strong className="font-semibold text-[#0F172A]">
                      {selectedInquiry.trackLabel}
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-500">분류 수신처: </span>
                    <span className="font-mono-tabular text-[#1E40AF]">
                      {selectedInquiry.recipient}
                    </span>
                  </div>
                  <div className="sm:col-span-2">
                    <span className="text-slate-500">선택 세부 영역: </span>
                    <strong className="font-semibold text-[#0F172A]">
                      {selectedInquiry.scope}
                    </strong>
                  </div>
                </div>
                <div>
                  <div className="mb-1.5 text-xs font-semibold text-slate-700">의뢰 원문 내용</div>
                  <p className="whitespace-pre-wrap text-sm leading-relaxed text-[#0F172A]">
                    {selectedInquiry.message}
                  </p>
                </div>
              </div>

              {/* Admin Management Editor */}
              <form onSubmit={handleSaveChanges} className="space-y-4">
                <div>
                  <label className="mb-2 block text-xs font-semibold text-slate-700">
                    진행 상태 관리
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {INQUIRY_STATUSES.map((st) => {
                      const active = editStatus === st;
                      return (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setEditStatus(st)}
                          className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                            active
                              ? 'border-[#1E40AF] bg-[#1E40AF] text-white'
                              : 'border-slate-200 bg-white text-slate-600 hover:border-slate-400 hover:text-[#0F172A]'
                          }`}
                        >
                          {st}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="edit-inquiry-track"
                      className="mb-1 block text-xs font-semibold text-slate-700"
                    >
                      상담 구분 재분류
                    </label>
                    <select
                      id="edit-inquiry-track"
                      value={editTrackId}
                      onChange={(e) => {
                        const nextId = e.target.value as InquiryTrackId;
                        setEditTrackId(nextId);
                        setEditScope(getInquiryTrackMeta(nextId).options[0]);
                      }}
                      className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs text-[#0F172A] focus:border-[#1E40AF] focus:bg-white focus:outline-none"
                    >
                      {INQUIRY_TRACKS.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="edit-inquiry-scope"
                      className="mb-1 block text-xs font-semibold text-slate-700"
                    >
                      세부 영역
                    </label>
                    <select
                      id="edit-inquiry-scope"
                      value={editScope}
                      onChange={(e) => setEditScope(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs text-[#0F172A] focus:border-[#1E40AF] focus:bg-white focus:outline-none"
                    >
                      {editTrackMeta.options.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="edit-inquiry-memo"
                    className="mb-1 block text-xs font-semibold text-slate-700"
                  >
                    관리자 대응 메모 (내부용)
                  </label>
                  <textarea
                    id="edit-inquiry-memo"
                    rows={4}
                    maxLength={2000}
                    value={editMemo}
                    onChange={(e) => setEditMemo(e.target.value)}
                    placeholder="상담 진행 경과, 제안 견적, 일정 협의 사항 등 관리자 전용 메모를 기록하세요."
                    className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#1E40AF] focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                  <span className="text-[11px] text-slate-400">
                    최근 수정: {formatDateTime(selectedInquiry.updatedAtMs)}
                  </span>
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#1E40AF] px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#1D4ED8] disabled:opacity-60 whitespace-nowrap cursor-pointer"
                  >
                    <Check className="h-3.5 w-3.5" />
                    <span>{saving ? '저장 중...' : '진행 상태 · 메모 저장'}</span>
                  </button>
                </div>
              </form>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
