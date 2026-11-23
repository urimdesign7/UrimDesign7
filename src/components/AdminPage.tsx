import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Download,
  ImagePlus,
  Layers,
  LogOut,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Star,
  Trash2,
  Upload,
} from 'lucide-react';
import { CATEGORIES, type ProjectCategory, type ProjectItem } from '../data/projects';
import { resolveAssetUrl } from '../lib/assetUrl';

const EDITABLE_CATEGORIES: Exclude<ProjectCategory, '전체'>[] = CATEGORIES.filter(
  (c): c is Exclude<ProjectCategory, '전체'> => c !== '전체'
);

interface AdminPageProps {
  projects: ProjectItem[];
  adminEmail: string;
  onSaveProject: (
    project: ProjectItem,
    isNew: boolean
  ) => Promise<{ ok: boolean; error?: string }>;
  onDeleteProject: (id: string) => Promise<void>;
  onSetFeatured: (id: string) => Promise<void>;
  onResetDefaults: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onBackToShowcase: (openProjectId?: string) => void;
}

interface FormState {
  id: string;
  title: string;
  client: string;
  tool: string;
  scope: string;
  category: Exclude<ProjectCategory, '전체'>;
  summary: string;
  liveUrl: string;
  modulesText: string;
  images: string[];
  featured: boolean;
}

function createEmptyForm(): FormState {
  return {
    id: `proj-${Date.now()}`,
    title: '',
    client: '',
    tool: '',
    scope: '기획, 설계, 디자인, 개발',
    category: '기업 · 커머스',
    summary: '',
    liveUrl: '',
    modulesText: '',
    images: [],
    featured: false,
  };
}

function projectToForm(project: ProjectItem): FormState {
  return {
    id: project.id,
    title: project.title,
    client: project.client,
    tool: project.tool,
    scope: project.scope,
    category: project.category,
    summary: project.summary,
    liveUrl: project.liveUrl || '',
    modulesText: (project.modules || []).join(', '),
    images: [...project.images],
    featured: Boolean(project.featured),
  };
}

async function compressImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('파일을 읽을 수 없습니다.'));
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const img = new Image();
      img.onerror = () => resolve(dataUrl);
      img.onload = () => {
        const maxW = 960;
        const scale = img.width > maxW ? maxW / img.width : 1;
        const width = Math.round(img.width * scale);
        const height = Math.round(img.height * scale);
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(dataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.72));
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

export const AdminPage: React.FC<AdminPageProps> = ({
  projects,
  adminEmail,
  onSaveProject,
  onDeleteProject,
  onSetFeatured,
  onResetDefaults,
  onSignOut,
  onBackToShowcase,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(() => createEmptyForm());
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [listSearch, setListSearch] = useState('');
  const [listCategory, setListCategory] = useState<ProjectCategory>('전체');
  const [formError, setFormError] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const isNewMode = editingId === null;

  useEffect(() => {
    if (!statusMessage) return;
    const timer = setTimeout(() => setStatusMessage(''), 3500);
    return () => clearTimeout(timer);
  }, [statusMessage]);

  const filteredList = useMemo(() => {
    const q = listSearch.trim().toLowerCase();
    return projects.filter((p) => {
      const matchesCat = listCategory === '전체' || p.category === listCategory;
      if (!matchesCat) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.client.toLowerCase().includes(q) ||
        p.tool.toLowerCase().includes(q)
      );
    });
  }, [projects, listSearch, listCategory]);

  const startNewProject = () => {
    setEditingId(null);
    setForm(createEmptyForm());
    setImageUrlInput('');
    setFormError('');
    setConfirmDeleteId(null);
  };

  const startEditProject = (project: ProjectItem) => {
    setEditingId(project.id);
    setForm(projectToForm(project));
    setImageUrlInput('');
    setFormError('');
    setConfirmDeleteId(null);
  };

  const handleAddImageUrl = () => {
    const trimmed = imageUrlInput.trim();
    if (!trimmed) return;
    if (form.images.length >= 8) {
      setFormError('이미지는 최대 8장까지 등록할 수 있습니다.');
      return;
    }
    setForm((prev) => ({
      ...prev,
      images: [...prev.images, trimmed.slice(0, 400000)],
    }));
    setImageUrlInput('');
  };

  const handleUploadImages = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setFormError('');
    const remainingSlots = Math.max(0, 8 - form.images.length);
    if (remainingSlots === 0) {
      setFormError('이미지는 최대 8장까지 등록할 수 있습니다.');
      e.target.value = '';
      return;
    }
    try {
      const compressed = await Promise.all(
        files.slice(0, remainingSlots).map((f) => compressImageFile(f))
      );
      setForm((prev) => ({
        ...prev,
        images: [...prev.images, ...compressed].slice(0, 8),
      }));
    } catch {
      setFormError('이미지를 불러오는 중 오류가 발생했습니다.');
    }
    e.target.value = '';
  };

  const handleRemoveImage = (index: number) => {
    setForm((prev) => ({
      ...prev,
      images: prev.images.filter((_, i) => i !== index),
    }));
  };

  const handleMoveImage = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= form.images.length) return;
    setForm((prev) => {
      const next = [...prev.images];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return { ...prev, images: next };
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!form.title.trim()) {
      setFormError('프로젝트명을 입력해 주세요.');
      return;
    }
    if (!form.client.trim()) {
      setFormError('수행처(클라이언트)를 입력해 주세요.');
      return;
    }
    if (!form.tool.trim()) {
      setFormError('개발 Tool 및 기술 스택을 입력해 주세요.');
      return;
    }
    if (!form.summary.trim()) {
      setFormError('프로젝트 요약 설명을 입력해 주세요.');
      return;
    }

    const parsedModules = form.modulesText
      .split(',')
      .map((m) => m.trim().slice(0, 120))
      .filter(Boolean)
      .slice(0, 12);

    const payload: ProjectItem = {
      id: (editingId || form.id).replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 128),
      title: form.title.trim().slice(0, 140),
      client: form.client.trim().slice(0, 120),
      tool: form.tool.trim().slice(0, 180),
      scope: (form.scope.trim() || '기획, 설계, 개발').slice(0, 160),
      category: form.category,
      summary: form.summary.trim().slice(0, 1000),
      ...(form.liveUrl.trim() ? { liveUrl: form.liveUrl.trim().slice(0, 500) } : {}),
      ...(parsedModules.length > 0 ? { modules: parsedModules } : {}),
      images: form.images.slice(0, 8),
      featured: form.featured,
    };

    const approxSize = JSON.stringify(payload).length;
    if (approxSize > 780000) {
      setFormError('첨부 이미지 용량이 너무 큽니다. 이미지 수를 줄이거나 URL 경로를 사용해 주세요.');
      return;
    }

    setSaving(true);
    try {
      const result = await onSaveProject(payload, isNewMode);
      if (!result.ok) {
        setFormError(result.error || '저장 중 오류가 발생했습니다.');
        return;
      }

      setEditingId(payload.id);
      setForm(projectToForm(payload));
      setStatusMessage(
        isNewMode
          ? `'${payload.title}' 프로젝트가 Cloud DB에 추가되었습니다.`
          : `'${payload.title}' 수정 내용이 Cloud DB에 저장되었습니다.`
      );
    } finally {
      setSaving(false);
    }
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(projects, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `urimdesign7-projects-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setStatusMessage('프로젝트 JSON 백업 파일이 다운로드되었습니다.');
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      {/* Admin Subheader */}
      <div className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-6 py-6 md:flex-row md:items-center md:justify-between">
          <div>
            <button
              type="button"
              onClick={() => onBackToShowcase()}
              className="mb-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[#1E40AF] hover:underline underline-offset-4 cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>쇼케이스로 돌아가기</span>
            </button>
            <h1 className="font-display text-2xl font-bold tracking-tight text-[#0F172A] md:text-3xl">
              구축 사례 관리
            </h1>
            <p className="mt-1 text-xs text-slate-500 md:text-sm">
              등록된 프로젝트 총{' '}
              <strong className="font-mono-tabular text-[#0F172A]">{projects.length}</strong>건
              <span aria-hidden="true" className="mx-2 text-slate-300">
                ·
              </span>
              관리자 <strong className="font-semibold text-[#0F172A]">{adminEmail}</strong> 로그인됨
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={startNewProject}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#1E40AF] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#1D4ED8] whitespace-nowrap cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>새 프로젝트 추가</span>
            </button>

            <button
              type="button"
              onClick={handleExportJson}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-[#0F172A] transition-colors hover:border-slate-500 whitespace-nowrap cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              <span>JSON 내보내기</span>
            </button>

            {confirmReset ? (
              <div className="flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3 py-1.5">
                <span className="text-xs font-medium text-red-700">초기 데이터로 복원할까요?</span>
                <button
                  type="button"
                  onClick={async () => {
                    await onResetDefaults();
                    startNewProject();
                    setConfirmReset(false);
                    setStatusMessage('기본 프로젝트 목록으로 복원되었습니다.');
                  }}
                  className="rounded-lg bg-red-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-red-700 cursor-pointer"
                >
                  확인
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="rounded-lg px-2 py-1 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  취소
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-600 transition-colors hover:border-slate-500 hover:text-[#0F172A] whitespace-nowrap cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>기본값 복원</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => void onSignOut()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition-colors hover:border-slate-500 hover:text-[#0F172A] whitespace-nowrap cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>로그아웃</span>
            </button>
          </div>
        </div>
      </div>

      {/* Status Toast Banner */}
      {statusMessage && (
        <div className="mx-auto mt-5 max-w-6xl px-6">
          <div
            role="status"
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-900"
          >
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0" />
              <span>{statusMessage}</span>
            </div>
            <button
              type="button"
              onClick={() => onBackToShowcase(editingId || undefined)}
              className="inline-flex items-center gap-1 font-semibold text-emerald-800 underline underline-offset-4 hover:text-emerald-950 cursor-pointer"
            >
              <span>쇼케이스에서 확인</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Main 2-Column Management Workspace */}
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-8 px-6 py-8 lg:grid-cols-12 lg:items-start">
        {/* Left Column: Existing Projects Directory */}
        <section
          aria-label="등록된 프로젝트 목록"
          className="rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-5"
        >
          <div className="mb-4 flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-bold text-[#0F172A]">
              프로젝트 목록 ({filteredList.length})
            </h2>
            <span className="text-xs text-slate-500">항목을 선택해 수정</span>
          </div>

          {/* Search & Category Filter */}
          <div className="mb-4 space-y-2.5">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={listSearch}
                onChange={(e) => setListSearch(e.target.value)}
                placeholder="프로젝트명, 수행처, Tool 검색"
                className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] py-2 pl-9 pr-3 text-xs text-[#0F172A] placeholder:text-slate-400 focus:border-[#1E40AF] focus:bg-white focus:outline-none"
              />
            </div>

            <select
              aria-label="목록 카테고리 필터"
              value={listCategory}
              onChange={(e) => setListCategory(e.target.value as ProjectCategory)}
              className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs font-medium text-[#0F172A] focus:border-[#1E40AF] focus:bg-white focus:outline-none"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          {/* Project Rows */}
          <div className="max-h-[680px] space-y-2.5 overflow-y-auto pr-1">
            {filteredList.map((item) => {
              const isSelected = editingId === item.id;
              return (
                <div
                  key={item.id}
                  className={`rounded-xl border p-3.5 transition-colors ${
                    isSelected
                      ? 'border-[#1E40AF] bg-[#F4F7FF]'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className="h-12 w-20 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
                      {item.images[0] ? (
                        <img
                          src={resolveAssetUrl(item.images[0])}
                          alt={item.title}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover object-top"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-slate-400">
                          <Layers className="h-4 w-4" />
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="mb-1 flex items-center gap-1.5 text-[11px] text-slate-500">
                        <span className="font-semibold text-[#1E40AF] truncate">
                          {item.category}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="truncate">{item.client}</span>
                      </div>
                      <div className="truncate text-sm font-bold text-[#0F172A]">{item.title}</div>
                      <div className="mt-0.5 truncate text-[11px] text-slate-500">{item.tool}</div>
                    </div>
                  </div>

                  {/* Row Actions */}
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
                    <button
                      type="button"
                      onClick={async () => {
                        await onSetFeatured(item.id);
                        setStatusMessage(`'${item.title}'을(를) 대표 사례로 지정했습니다.`);
                      }}
                      className={`inline-flex items-center gap-1 text-[11px] font-semibold cursor-pointer ${
                        item.featured
                          ? 'text-amber-700'
                          : 'text-slate-400 hover:text-slate-700'
                      }`}
                    >
                      <Star
                        className={`h-3.5 w-3.5 ${
                          item.featured ? 'fill-amber-500 text-amber-500' : ''
                        }`}
                      />
                      <span>{item.featured ? '대표 사례' : '대표 지정'}</span>
                    </button>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => startEditProject(item)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#0F172A] hover:border-[#1E40AF] hover:text-[#1E40AF] cursor-pointer"
                      >
                        <Pencil className="h-3 w-3" />
                        <span>수정</span>
                      </button>

                      {confirmDeleteId === item.id ? (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={async () => {
                              await onDeleteProject(item.id);
                              if (editingId === item.id) startNewProject();
                              setConfirmDeleteId(null);
                              setStatusMessage(`'${item.title}' 프로젝트가 삭제되었습니다.`);
                            }}
                            className="rounded-lg bg-red-600 px-2 py-1 text-[11px] font-semibold text-white hover:bg-red-700 cursor-pointer"
                          >
                            삭제 확인
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="rounded-lg px-2 py-1 text-[11px] font-medium text-slate-500 hover:text-slate-800 cursor-pointer"
                          >
                            취소
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(item.id)}
                          aria-label={`${item.title} 삭제`}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-500 hover:border-red-300 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="h-3 w-3" />
                          <span>삭제</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}

            {filteredList.length === 0 && (
              <p className="py-10 text-center text-xs text-slate-500">
                조건에 일치하는 프로젝트가 없습니다.
              </p>
            )}
          </div>
        </section>

        {/* Right Column: Add / Edit Form */}
        <section
          aria-label={isNewMode ? '새 프로젝트 추가 폼' : '프로젝트 수정 폼'}
          className="rounded-2xl border border-slate-200 bg-white p-6 md:p-8 lg:col-span-7"
        >
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
            <div>
              <p className="text-xs font-semibold text-[#1E40AF]">
                {isNewMode ? '신규 등록' : '기존 프로젝트 수정'}
              </p>
              <h2 className="font-display mt-0.5 text-xl font-bold text-[#0F172A]">
                {isNewMode ? '새 프로젝트 추가' : form.title || '프로젝트 수정'}
              </h2>
            </div>

            {!isNewMode && (
              <button
                type="button"
                onClick={startNewProject}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-[#F8FAFC] px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-slate-400 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>신규 작성을 위해 비우기</span>
              </button>
            )}
          </div>

          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="admin-title"
                  className="mb-1.5 block text-xs font-semibold text-slate-800"
                >
                  프로젝트명 <span className="text-red-600">*</span>
                </label>
                <input
                  id="admin-title"
                  type="text"
                  value={form.title}
                  onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                  placeholder="예: OO기업 통합 웹사이트 구축"
                  className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#1E40AF] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="admin-client"
                  className="mb-1.5 block text-xs font-semibold text-slate-800"
                >
                  수행처 / 클라이언트 <span className="text-red-600">*</span>
                </label>
                <input
                  id="admin-client"
                  type="text"
                  value={form.client}
                  onChange={(e) => setForm((p) => ({ ...p, client: e.target.value }))}
                  placeholder="예: (주)유림디자인"
                  className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#1E40AF] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="admin-category"
                  className="mb-1.5 block text-xs font-semibold text-slate-800"
                >
                  카테고리 <span className="text-red-600">*</span>
                </label>
                <select
                  id="admin-category"
                  value={form.category}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      category: e.target.value as Exclude<ProjectCategory, '전체'>,
                    }))
                  }
                  className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-[#0F172A] focus:border-[#1E40AF] focus:outline-none"
                >
                  {EDITABLE_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="admin-tool"
                  className="mb-1.5 block text-xs font-semibold text-slate-800"
                >
                  개발 Tool · 기술 스택 <span className="text-red-600">*</span>
                </label>
                <input
                  id="admin-tool"
                  type="text"
                  value={form.tool}
                  onChange={(e) => setForm((p) => ({ ...p, tool: e.target.value }))}
                  placeholder="예: React · Next.js · TypeScript"
                  className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#1E40AF] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="admin-scope"
                  className="mb-1.5 block text-xs font-semibold text-slate-800"
                >
                  참여 범위
                </label>
                <input
                  id="admin-scope"
                  type="text"
                  value={form.scope}
                  onChange={(e) => setForm((p) => ({ ...p, scope: e.target.value }))}
                  placeholder="예: 기획, 설계, 개발, 베타-테스트"
                  className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#1E40AF] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="admin-url"
                  className="mb-1.5 block text-xs font-semibold text-slate-800"
                >
                  실제 사이트 URL
                </label>
                <input
                  id="admin-url"
                  type="url"
                  value={form.liveUrl}
                  onChange={(e) => setForm((p) => ({ ...p, liveUrl: e.target.value }))}
                  placeholder="https://example.com"
                  className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#1E40AF] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="admin-summary"
                className="mb-1.5 block text-xs font-semibold text-slate-800"
              >
                프로젝트 요약 설명 <span className="text-red-600">*</span>
              </label>
              <textarea
                id="admin-summary"
                rows={3}
                value={form.summary}
                onChange={(e) => setForm((p) => ({ ...p, summary: e.target.value }))}
                placeholder="구축 목적, 핵심 설계 방향 및 주요 성과를 작성해 주세요."
                className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#1E40AF] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="admin-modules"
                className="mb-1.5 block text-xs font-semibold text-slate-800"
              >
                주요 설계 모듈 (쉼표로 구분)
              </label>
              <input
                id="admin-modules"
                type="text"
                value={form.modulesText}
                onChange={(e) => setForm((p) => ({ ...p, modulesText: e.target.value }))}
                placeholder="예: 비전 · 선언문, 5대 핵심 사역, 유튜브 스트리밍 연동"
                className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#1E40AF] focus:outline-none"
              />
            </div>

            {/* Images Manager */}
            <div className="border-t border-slate-200 pt-5">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-800">
                  프로젝트 화면 이미지 ({form.images.length}장)
                </span>
                <label className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-[#F8FAFC] px-3 py-1.5 text-xs font-semibold text-[#0F172A] transition-colors hover:border-[#1E40AF] hover:text-[#1E40AF] cursor-pointer">
                  <Upload className="h-3.5 w-3.5" />
                  <span>PC에서 이미지 업로드</span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleUploadImages}
                    className="sr-only"
                  />
                </label>
              </div>

              <div className="mb-3 flex gap-2">
                <input
                  type="text"
                  value={imageUrlInput}
                  onChange={(e) => setImageUrlInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddImageUrl();
                    }
                  }}
                  placeholder="이미지 URL 또는 경로 입력 (예: /projects/proj_16_pgi_1.jpg)"
                  className="flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs text-[#0F172A] placeholder:text-slate-400 focus:border-[#1E40AF] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleAddImageUrl}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#0F172A] hover:border-slate-500 whitespace-nowrap cursor-pointer"
                >
                  <ImagePlus className="h-3.5 w-3.5" />
                  <span>경로 추가</span>
                </button>
              </div>

              {form.images.length > 0 ? (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {form.images.map((src, idx) => (
                    <div
                      key={`${src.slice(0, 32)}-${idx}`}
                      className="overflow-hidden rounded-xl border border-slate-200 bg-[#F8FAFC]"
                    >
                      <div className="relative aspect-video bg-slate-100">
                        <img
                          src={resolveAssetUrl(src)}
                          alt={`첨부 화면 ${idx + 1}`}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover object-top"
                        />
                        {idx === 0 && (
                          <span className="absolute left-2 top-2 rounded bg-[#1E40AF] px-1.5 py-0.5 text-[10px] font-semibold text-white">
                            대표
                          </span>
                        )}
                      </div>
                      <div className="flex items-center justify-between px-2 py-1.5 text-[11px]">
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => handleMoveImage(idx, -1)}
                            className="rounded px-1.5 py-0.5 text-slate-600 hover:bg-slate-200 disabled:opacity-30 cursor-pointer"
                          >
                            ←
                          </button>
                          <button
                            type="button"
                            disabled={idx === form.images.length - 1}
                            onClick={() => handleMoveImage(idx, 1)}
                            className="rounded px-1.5 py-0.5 text-slate-600 hover:bg-slate-200 disabled:opacity-30 cursor-pointer"
                          >
                            →
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveImage(idx)}
                          className="font-semibold text-red-600 hover:underline cursor-pointer"
                        >
                          삭제
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-slate-300 bg-[#F8FAFC] py-6 text-center text-xs text-slate-500">
                  등록된 이미지가 없으면 기본 타이포그래피 카드가 표시됩니다.
                </div>
              )}
            </div>

            {/* Featured Toggle */}
            <label className="flex items-center gap-2.5 text-xs font-semibold text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={form.featured}
                onChange={(e) => setForm((p) => ({ ...p, featured: e.target.checked }))}
                className="h-4 w-4 rounded border-slate-300 text-[#1E40AF] focus:ring-[#1E40AF]"
              />
              <span>상단 &lsquo;Web Site 기획 및 설계 사례&rsquo; 스포트라이트로 노출</span>
            </label>

            {formError && (
              <p role="alert" className="text-xs font-medium text-red-700">
                {formError}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-3 border-t border-slate-200 pt-5">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-xl bg-[#1E40AF] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#1D4ED8] disabled:opacity-60 whitespace-nowrap cursor-pointer"
              >
                <Check className="h-4 w-4" />
                <span>
                  {saving
                    ? '저장 중...'
                    : isNewMode
                      ? '프로젝트 추가하기'
                      : '수정 내용 저장하기'}
                </span>
              </button>

              <button
                type="button"
                onClick={startNewProject}
                className="rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition-colors hover:border-slate-500 whitespace-nowrap cursor-pointer"
              >
                초기화
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
};
