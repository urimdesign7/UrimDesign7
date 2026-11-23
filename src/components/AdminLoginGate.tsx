import React, { useState } from 'react';
import { ArrowLeft, Lock, LogOut, ShieldAlert } from 'lucide-react';
import type { User } from 'firebase/auth';
import { ADMIN_EMAIL } from '../lib/firebase';

interface AdminLoginGateProps {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onBackToShowcase: () => void;
}

export const AdminLoginGate: React.FC<AdminLoginGateProps> = ({
  user,
  authReady,
  isAdmin,
  onSignIn,
  onSignOut,
  onBackToShowcase,
}) => {
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleLogin = async () => {
    setErrorMsg('');
    setSubmitting(true);
    try {
      await onSignIn();
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/popup-closed-by-user') {
        setErrorMsg('로그인 창이 닫혔습니다. 다시 시도해 주세요.');
      } else if (code === 'auth/popup-blocked') {
        setErrorMsg('브라우저에서 팝업이 차단되었습니다. 팝업 허용 후 다시 시도해 주세요.');
      } else {
        setErrorMsg('Google 로그인 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (!authReady) {
    return (
      <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center bg-[#F8FAFC] px-6 py-16">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center">
          <p className="text-sm font-medium text-slate-600">인증 상태를 확인하고 있습니다...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center bg-[#F8FAFC] px-6 py-16">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-xs">
        <button
          type="button"
          onClick={onBackToShowcase}
          className="mb-6 inline-flex items-center gap-1.5 text-xs font-semibold text-[#1E40AF] hover:underline underline-offset-4 cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>쇼케이스로 돌아가기</span>
        </button>

        {user && !isAdmin ? (
          <div>
            <div className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-red-50 text-red-700">
              <ShieldAlert className="h-5 w-5" />
            </div>
            <p className="mb-1 text-xs font-semibold tracking-wider text-red-700">
              접근 권한 없음
            </p>
            <h1 className="font-display mb-2 text-2xl font-bold tracking-tight text-[#0F172A]">
              관리자 전용 페이지입니다
            </h1>
            <p className="mb-5 text-sm leading-relaxed text-slate-600">
              현재 로그인된 계정(
              <strong className="font-semibold text-[#0F172A]">{user.email}</strong>)에는 관리
              권한이 없습니다. 관리자 계정(
              <span className="font-mono-tabular text-xs font-semibold text-[#1E40AF]">
                {ADMIN_EMAIL}
              </span>
              )으로 로그인해 주세요.
            </p>

            {errorMsg && (
              <p role="alert" className="mb-4 text-xs font-medium text-red-700">
                {errorMsg}
              </p>
            )}

            <div className="space-y-2.5">
              <button
                type="button"
                disabled={submitting}
                onClick={handleLogin}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#1E40AF] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#1D4ED8] disabled:opacity-60 cursor-pointer"
              >
                <span>{submitting ? '로그인 진행 중...' : '다른 Google 계정으로 로그인'}</span>
              </button>
              <button
                type="button"
                onClick={() => void onSignOut()}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-xs font-semibold text-slate-700 transition-colors hover:border-slate-500 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>로그아웃</span>
              </button>
            </div>
          </div>
        ) : (
          <div>
            <div className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#EEF4FF] text-[#1E40AF]">
              <Lock className="h-5 w-5" />
            </div>
            <p className="mb-1 text-xs font-semibold tracking-wider text-[#1E40AF]">
              UrimDesign7 · 관리자 인증
            </p>
            <h1 className="font-display mb-2 text-2xl font-bold tracking-tight text-[#0F172A]">
              관리자 페이지 로그인
            </h1>
            <p className="mb-6 text-sm leading-relaxed text-slate-600">
              구축 사례의 추가·수정·삭제는 인증된 관리자 Google 계정으로 로그인한 뒤 이용할 수
              있습니다.
            </p>

            {errorMsg && (
              <p role="alert" className="mb-4 text-xs font-medium text-red-700">
                {errorMsg}
              </p>
            )}

            <button
              type="button"
              disabled={submitting}
              onClick={handleLogin}
              className="inline-flex w-full items-center justify-center gap-2.5 rounded-xl bg-[#1E40AF] px-5 py-3.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#1D4ED8] disabled:opacity-60 cursor-pointer"
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4">
                <path
                  fill="#FFFFFF"
                  d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81Z"
                />
              </svg>
              <span>{submitting ? '로그인 진행 중...' : 'Google 계정으로 로그인'}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
