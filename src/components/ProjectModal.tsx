import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  ExternalLink,
  Check,
  Share2,
  ChevronLeft,
  ChevronRight,
  Layers,
} from 'lucide-react';
import type { ProjectItem } from '../data/projects';
import { resolveAssetUrl } from '../lib/assetUrl';

interface ProjectModalProps {
  project: ProjectItem | null;
  onClose: () => void;
}

export const ProjectModal: React.FC<ProjectModalProps> = ({ project, onClose }) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [copied, setCopied] = useState(false);
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setActiveIndex(0);
    setCopied(false);
    setImgError(false);
  }, [project?.id]);

  useEffect(() => {
    if (!project) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight' && project.images.length > 1) {
        setActiveIndex((prev) => (prev + 1) % project.images.length);
      }
      if (e.key === 'ArrowLeft' && project.images.length > 1) {
        setActiveIndex((prev) => (prev - 1 + project.images.length) % project.images.length);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [project, onClose]);

  const handleCopyShareLink = async () => {
    if (!project) return;
    const shareUrl = `${window.location.origin}${window.location.pathname}?project=${encodeURIComponent(project.id)}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = shareUrl;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <AnimatePresence>
      {project && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-xs md:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-project-title"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="relative flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white text-[#0F172A] shadow-2xl"
          >
            {/* Close Button */}
            <button
              type="button"
              onClick={onClose}
              aria-label="상세 창 닫기"
              className="absolute right-4 top-4 z-20 flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white/90 text-slate-800 shadow-sm transition-colors hover:bg-[#0F172A] hover:text-white focus-visible:outline-2 focus-visible:outline-[#1E40AF] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>

            {/* Scrollable Modal Content */}
            <div className="overflow-y-auto">
              {/* Media Viewer */}
              <div className="relative aspect-video w-full border-b border-slate-200 bg-slate-100">
                {project.images[activeIndex] && !imgError ? (
                  <img
                    src={resolveAssetUrl(project.images[activeIndex])}
                    alt={`${project.title} 화면 ${activeIndex + 1}`}
                    referrerPolicy="no-referrer"
                    onError={() => setImgError(true)}
                    className="h-full w-full bg-slate-100 object-contain"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center text-slate-500">
                    <Layers className="mb-2 h-8 w-8" />
                    <span className="text-sm">{project.title}</span>
                  </div>
                )}

                {project.images.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        setActiveIndex(
                          (prev) => (prev - 1 + project.images.length) % project.images.length
                        )
                      }
                      aria-label="이전 이미지"
                      className="absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-slate-200 bg-white/90 text-slate-900 shadow-sm transition-colors hover:bg-white cursor-pointer"
                    >
                      <ChevronLeft className="h-5 w-5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveIndex((prev) => (prev + 1) % project.images.length)}
                      aria-label="다음 이미지"
                      className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-slate-200 bg-white/90 text-slate-900 shadow-sm transition-colors hover:bg-white cursor-pointer"
                    >
                      <ChevronRight className="h-5 w-5" />
                    </button>
                  </>
                )}
              </div>

              {/* Multi-screenshot thumbnail strip */}
              {project.images.length > 1 && (
                <div className="flex items-center gap-2 border-b border-slate-200 bg-slate-50 px-6 py-3">
                  {project.images.map((img, idx) => (
                    <button
                      key={img}
                      type="button"
                      onClick={() => {
                        setImgError(false);
                        setActiveIndex(idx);
                      }}
                      className={`relative h-12 w-20 overflow-hidden rounded-lg border transition-all cursor-pointer ${
                        idx === activeIndex
                          ? 'border-[#1E40AF] ring-2 ring-[#1E40AF]/25'
                          : 'border-slate-200 opacity-65 hover:opacity-100'
                      }`}
                    >
                      <img
                        src={resolveAssetUrl(img)}
                        alt={`미리보기 ${idx + 1}`}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover object-top"
                      />
                    </button>
                  ))}
                  <span className="font-mono-tabular ml-auto text-xs text-slate-500">
                    {activeIndex + 1} / {project.images.length}
                  </span>
                </div>
              )}

              {/* Details Body */}
              <div className="p-6 md:p-8">
                <div className="mb-3 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <span className="font-semibold text-[#1E40AF]">{project.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>{project.client}</span>
                </div>

                <h2
                  id="modal-project-title"
                  className="font-display mb-3 text-2xl font-bold tracking-tight text-[#0F172A] md:text-3xl"
                >
                  {project.title}
                </h2>

                <p className="mb-6 text-sm leading-relaxed text-slate-600 md:text-base">
                  {project.summary}
                </p>

                {/* Structured Metadata Table */}
                <dl className="mb-6 grid grid-cols-1 gap-4 border-y border-slate-200 py-5 sm:grid-cols-3">
                  <div>
                    <dt className="mb-1 text-xs font-medium text-slate-500">수행처</dt>
                    <dd className="text-sm font-semibold text-[#0F172A]">{project.client}</dd>
                  </div>
                  <div>
                    <dt className="mb-1 text-xs font-medium text-slate-500">개발 Tool · 스택</dt>
                    <dd className="text-sm font-semibold text-[#0F172A]">{project.tool}</dd>
                  </div>
                  <div>
                    <dt className="mb-1 text-xs font-medium text-slate-500">참여범위</dt>
                    <dd className="text-sm font-semibold text-[#0F172A]">{project.scope}</dd>
                  </div>
                </dl>

                {/* Modules list if present */}
                {project.modules && project.modules.length > 0 && (
                  <div className="mb-6">
                    <h3 className="mb-2.5 text-xs font-semibold tracking-wide text-slate-500">
                      주요 설계 모듈
                    </h3>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-slate-800">
                      {project.modules.map((mod, idx) => (
                        <React.Fragment key={mod}>
                          <span className="font-medium">{mod}</span>
                          {idx < project.modules!.length - 1 && (
                            <span aria-hidden="true" className="text-slate-300">
                              /
                            </span>
                          )}
                        </React.Fragment>
                      ))}
                    </div>
                  </div>
                )}

                {/* Action Row */}
                <div className="flex flex-wrap items-center gap-3">
                  {project.liveUrl && (
                    <a
                      href={project.liveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 rounded-xl bg-[#1E40AF] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#1D4ED8] whitespace-nowrap"
                    >
                      <span>실제 사이트 방문</span>
                      <ExternalLink className="h-4 w-4" />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={handleCopyShareLink}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-[#0F172A] transition-colors hover:border-slate-500 hover:bg-slate-50 whitespace-nowrap cursor-pointer"
                  >
                    {copied ? (
                      <>
                        <Check className="h-4 w-4 text-emerald-700" />
                        <span>링크 복사 완료</span>
                      </>
                    ) : (
                      <>
                        <Share2 className="h-4 w-4" />
                        <span>공유 링크 복사</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
