import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Check, CheckCircle2, Copy, ExternalLink, Mail } from 'lucide-react';
import {
  createProjectInquiry,
  INQUIRY_TRACKS,
  type InquiryTrackId,
} from '../lib/inquiries';

export type { InquiryTrackId };

interface InquirySectionProps {
  preselectedScope?: string;
}

export const InquirySection: React.FC<InquirySectionProps> = ({ preselectedScope }) => {
  const [trackId, setTrackId] = useState<InquiryTrackId>('plan');
  const [scope, setScope] = useState<string>(INQUIRY_TRACKS[0].options[0]);
  const [name, setName] = useState('');
  const [organization, setOrganization] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [savedInquiryId, setSavedInquiryId] = useState('');
  const [copiedSummary, setCopiedSummary] = useState(false);

  const activeTrack = useMemo(
    () => INQUIRY_TRACKS.find((t) => t.id === trackId) || INQUIRY_TRACKS[0],
    [trackId]
  );

  // Sync external preselectedScope from AiServiceSection or MarketingSection
  useEffect(() => {
    if (!preselectedScope) return;
    const matchedTrack = INQUIRY_TRACKS.find((t) => t.options.includes(preselectedScope));
    if (matchedTrack) {
      setTrackId(matchedTrack.id);
      setScope(preselectedScope);
      setSubmitted(false);
      setSavedInquiryId('');
      setError('');
    }
  }, [preselectedScope]);

  const handleTrackChange = (nextId: InquiryTrackId) => {
    setTrackId(nextId);
    const nextTrack = INQUIRY_TRACKS.find((t) => t.id === nextId);
    if (nextTrack) {
      setScope(nextTrack.options[0]);
    }
    setError('');
  };

  const composedEmail = useMemo(() => {
    const orgText = organization.trim() || '개인/기관 미기재';
    const subject = `${activeTrack.subjectTag} ${orgText} - ${name.trim() || '문의'} (${scope})`;
    const body = [
      `[상담 구분] ${activeTrack.label} (${activeTrack.recipient})`,
      `[세부 영역] ${scope}`,
      `[담당자명] ${name.trim()}`,
      `[기관·기업명] ${orgText}`,
      `[회신 이메일] ${email.trim()}`,
      ...(savedInquiryId ? [`[접수 번호] ${savedInquiryId}`] : []),
      '',
      '[문의 내용]',
      message.trim(),
    ].join('\n');

    const mailtoUrl = `mailto:${activeTrack.recipient}?subject=${encodeURIComponent(
      subject
    )}&body=${encodeURIComponent(body)}`;

    const gmailUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(
      activeTrack.recipient
    )}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

    return { subject, body, mailtoUrl, gmailUrl };
  }, [activeTrack, scope, name, organization, email, message, savedInquiryId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!name.trim()) {
      setError('담당자 성함을 입력해 주세요.');
      return;
    }
    if (name.trim().length > 80) {
      setError('담당자 성함은 80자 이내로 입력해 주세요.');
      return;
    }
    if (organization.trim().length > 120) {
      setError('기관 · 기업명은 120자 이내로 입력해 주세요.');
      return;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim()) || email.trim().length > 160) {
      setError('올바른 이메일 주소를 입력해 주세요.');
      return;
    }
    if (!message.trim() || message.trim().length < 10) {
      setError('프로젝트 개요나 희망 일정을 10자 이상 작성해 주세요.');
      return;
    }
    if (message.trim().length > 3000) {
      setError('문의 내용은 3,000자 이내로 작성해 주세요.');
      return;
    }

    setSubmitting(true);
    try {
      const inquiryId = await createProjectInquiry({
        trackId: activeTrack.id,
        scope,
        name: name.trim(),
        organization: organization.trim(),
        email: email.trim(),
        message: message.trim(),
      });
      setSavedInquiryId(inquiryId);
      setSubmitted(true);
    } catch {
      setError('문의 접수 저장 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyPayload = async () => {
    const text = `수신: ${activeTrack.recipient}\n제목: ${composedEmail.subject}\n\n${composedEmail.body}`;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopiedSummary(true);
    setTimeout(() => setCopiedSummary(false), 2000);
  };

  const handleReset = () => {
    setName('');
    setOrganization('');
    setEmail('');
    setScope(activeTrack.options[0]);
    setMessage('');
    setError('');
    setSubmitted(false);
    setSavedInquiryId('');
    setCopiedSummary(false);
  };

  return (
    <section
      id="contact"
      className="border-t border-neutral-200 bg-white py-20 md:py-24 scroll-mt-16"
    >
      <div className="mx-auto max-w-5xl px-6">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-16">
          {/* Left Narrative & Separated Inbox Routing Map */}
          <div className="lg:col-span-5">
            <p className="mb-3 text-xs font-semibold tracking-wider text-[#1E40AF]">
              AI 1인 기업 · 구분별 상담 접수
            </p>
            <h2 className="font-display mb-4 text-3xl font-bold tracking-tight text-[#0A0A0A] [text-wrap:balance]">
              기획 · 구축 · 홍보 · AI 서비스 상담을 구분해 접수합니다
            </h2>
            <p className="mb-8 text-sm leading-relaxed text-neutral-600 md:text-base">
              상담 성격에 따라 전용 수신 주소와 제목 말머리가 자동 분리되어{' '}
              <span className="font-semibold text-[#0A0A0A]">urimdesign7@gmail.com</span>과
              관리자 의뢰함에 누락 없이 분류 접수됩니다.
            </p>

            {/* Routing Table */}
            <div className="space-y-3 border-t border-neutral-200 pt-6 text-xs">
              <div className="font-semibold text-neutral-500">상담 구분별 자동 분리 수신 주소</div>
              {INQUIRY_TRACKS.map((track) => {
                const isSelected = track.id === trackId;
                return (
                  <button
                    key={track.id}
                    type="button"
                    onClick={() => handleTrackChange(track.id)}
                    className={`flex w-full items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-[#0A0A0A] bg-[#FAFAFA] text-[#0A0A0A]'
                        : 'border-neutral-200 bg-white text-neutral-600 hover:border-neutral-300'
                    }`}
                  >
                    <span className="font-semibold whitespace-nowrap">{track.label}</span>
                    <span className="font-mono-tabular truncate text-[11px] text-neutral-500">
                      {track.recipient}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Form */}
          <div className="lg:col-span-7">
            <div className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-6 md:p-8">
              {submitted ? (
                <div className="py-4">
                  <div className="mb-5 text-center">
                    <CheckCircle2 className="mx-auto mb-3 h-10 w-10 text-emerald-700" />
                    <h3 className="font-display mb-1.5 text-xl font-bold text-[#0A0A0A]">
                      {activeTrack.label} 요청이 접수되었습니다
                    </h3>
                    <p className="text-xs text-neutral-500">
                      프로젝트 의뢰 내역이 안전하게 저장되었습니다. 필요 시 아래 버튼으로 메일
                      발송도 함께 진행할 수 있습니다.
                    </p>
                  </div>

                  {/* Separated Routing Preview */}
                  <div className="mb-6 space-y-2.5 rounded-xl border border-neutral-200 bg-white p-4 text-xs">
                    {savedInquiryId && (
                      <div className="flex items-center justify-between gap-2 border-b border-neutral-100 pb-2">
                        <span className="text-neutral-500">접수 번호</span>
                        <span className="font-mono-tabular font-semibold text-emerald-700">
                          {savedInquiryId}
                        </span>
                      </div>
                    )}
                    <div className="flex items-center justify-between gap-2 border-b border-neutral-100 pb-2">
                      <span className="text-neutral-500">분류 수신처</span>
                      <span className="font-mono-tabular font-semibold text-[#1E40AF]">
                        {activeTrack.recipient}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 border-b border-neutral-100 pb-2">
                      <span className="text-neutral-500">자동 제목 말머리</span>
                      <span className="font-semibold text-[#0A0A0A]">
                        {activeTrack.subjectTag}
                      </span>
                    </div>
                    <div>
                      <div className="mb-1 text-neutral-500">접수 제목</div>
                      <div className="font-medium text-neutral-900">{composedEmail.subject}</div>
                    </div>
                  </div>

                  {/* Direct Send Actions */}
                  <div className="space-y-2.5">
                    <a
                      href={composedEmail.gmailUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#1E40AF] px-5 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-[#1D4ED8] whitespace-nowrap"
                    >
                      <span>Gmail에서 바로 발송하기</span>
                      <ExternalLink className="h-4 w-4" />
                    </a>

                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      <a
                        href={composedEmail.mailtoUrl}
                        className="inline-flex items-center justify-center gap-2 rounded-xl border border-neutral-300 bg-white px-4 py-2.5 text-xs font-semibold text-[#0A0A0A] transition-colors hover:border-neutral-900 whitespace-nowrap"
                      >
                        <Mail className="h-3.5 w-3.5" />
                        <span>기본 메일 앱 열기</span>
                      </a>
                      <button
                        type="button"
                        onClick={handleCopyPayload}
                        className="inline-flex items-center justify-center gap-2 rounded-xl border border-neutral-300 bg-white px-4 py-2.5 text-xs font-semibold text-[#0A0A0A] transition-colors hover:border-neutral-900 whitespace-nowrap cursor-pointer"
                      >
                        {copiedSummary ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-emerald-700" />
                            <span>접수 내용 복사됨</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            <span>접수 내용 복사</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  <div className="mt-6 text-center">
                    <button
                      type="button"
                      onClick={handleReset}
                      className="text-xs font-medium text-neutral-500 underline underline-offset-4 hover:text-[#0A0A0A] cursor-pointer"
                    >
                      다른 구분으로 새 문의 작성하기
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} noValidate className="space-y-5">
                  {/* Track Selector Tabs (기획 / 구축 / 홍보 / AI 서비스) */}
                  <div>
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-neutral-800">
                        상담 구분 <span className="text-red-600">*</span>
                      </span>
                      <span className="font-mono-tabular text-[11px] text-[#1E40AF]">
                        수신: {activeTrack.recipient}
                      </span>
                    </div>
                    <div
                      role="tablist"
                      aria-label="상담 구분 선택"
                      className="grid grid-cols-2 gap-1.5 rounded-xl bg-neutral-200/70 p-1 sm:grid-cols-4"
                    >
                      {INQUIRY_TRACKS.map((track) => {
                        const isActive = track.id === trackId;
                        return (
                          <button
                            key={track.id}
                            type="button"
                            role="tab"
                            aria-selected={isActive}
                            onClick={() => handleTrackChange(track.id)}
                            className={`rounded-lg px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                              isActive
                                ? 'bg-[#1E40AF] text-white shadow-xs'
                                : 'text-slate-600 hover:text-[#0F172A]'
                            }`}
                          >
                            {track.label.replace(' 상담', '')}
                          </button>
                        );
                      })}
                    </div>
                    <p className="mt-1.5 text-[11px] text-neutral-500">{activeTrack.description}</p>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="inquiry-name"
                        className="mb-1.5 block text-xs font-semibold text-neutral-800"
                      >
                        담당자 성함 <span className="text-red-600">*</span>
                      </label>
                      <input
                        id="inquiry-name"
                        type="text"
                        maxLength={80}
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="홍길동"
                        className="w-full rounded-xl border border-neutral-300 bg-white px-4 py-2.5 text-sm text-[#0A0A0A] placeholder:text-neutral-400 focus:border-[#0A0A0A] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="inquiry-org"
                        className="mb-1.5 block text-xs font-semibold text-neutral-800"
                      >
                        기관 · 기업명
                      </label>
                      <input
                        id="inquiry-org"
                        type="text"
                        maxLength={120}
                        value={organization}
                        onChange={(e) => setOrganization(e.target.value)}
                        placeholder="수행처 또는 소속 기관"
                        className="w-full rounded-xl border border-neutral-300 bg-white px-4 py-2.5 text-sm text-[#0A0A0A] placeholder:text-neutral-400 focus:border-[#0A0A0A] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="inquiry-email"
                        className="mb-1.5 block text-xs font-semibold text-neutral-800"
                      >
                        회신 이메일 <span className="text-red-600">*</span>
                      </label>
                      <input
                        id="inquiry-email"
                        type="email"
                        maxLength={160}
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="name@company.com"
                        className="w-full rounded-xl border border-neutral-300 bg-white px-4 py-2.5 text-sm text-[#0A0A0A] placeholder:text-neutral-400 focus:border-[#0A0A0A] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="inquiry-scope"
                        className="mb-1.5 block text-xs font-semibold text-neutral-800"
                      >
                        세부 영역
                      </label>
                      <select
                        id="inquiry-scope"
                        value={scope}
                        onChange={(e) => setScope(e.target.value)}
                        className="w-full rounded-xl border border-neutral-300 bg-white px-4 py-2.5 text-sm text-[#0A0A0A] focus:border-[#0A0A0A] focus:outline-none"
                      >
                        {activeTrack.options.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="inquiry-message"
                      className="mb-1.5 block text-xs font-semibold text-neutral-800"
                    >
                      {activeTrack.label} 내용 <span className="text-red-600">*</span>
                    </label>
                    <textarea
                      id="inquiry-message"
                      rows={4}
                      maxLength={3000}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder={`${activeTrack.label}에 필요한 현재 사이트 URL, 희망 방향, 일정 등을 자유롭게 남겨주세요.`}
                      className="w-full rounded-xl border border-neutral-300 bg-white px-4 py-3 text-sm text-[#0A0A0A] placeholder:text-neutral-400 focus:border-[#0A0A0A] focus:outline-none"
                    />
                  </div>

                  {error && (
                    <p role="alert" className="text-xs font-medium text-red-700">
                      {error}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#1E40AF] px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-[#1D4ED8] disabled:opacity-60 whitespace-nowrap cursor-pointer"
                  >
                    <span>
                      {submitting
                        ? '의뢰 내용 접수 중...'
                        : `${activeTrack.subjectTag} ${activeTrack.label} 요청하기`}
                    </span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
