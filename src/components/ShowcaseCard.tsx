import React, { useRef, useState } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'motion/react';
import { ArrowUpRight, Layers, Globe } from 'lucide-react';
import type { ProjectItem } from '../data/projects';
import { resolveAssetUrl } from '../lib/assetUrl';

interface ShowcaseCardProps {
  project: ProjectItem;
  onSelect: (project: ProjectItem) => void;
}

export const ShowcaseCard: React.FC<ShowcaseCardProps> = ({ project, onSelect }) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const [imgError, setImgError] = useState(false);

  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const rotateX = useSpring(0, { stiffness: 180, damping: 24 });
  const rotateY = useSpring(0, { stiffness: 180, damping: 24 });

  const spotlightBg = useTransform(
    [mouseX, mouseY],
    ([x, y]) => `radial-gradient(320px circle at ${x}px ${y}px, rgba(10,10,10,0.045), transparent 80%)`
  );

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = cardRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    mouseX.set(x);
    mouseY.set(y);
    rotateX.set(-((y / rect.height) - 0.5) * 4);
    rotateY.set(((x / rect.width) - 0.5) * 6);
  };

  const handleMouseLeave = () => {
    rotateX.set(0);
    rotateY.set(0);
  };

  const primaryImage = project.images[0];

  return (
    <motion.article
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onClick={() => onSelect(project)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(project);
        }
      }}
      tabIndex={0}
      role="button"
      aria-label={`${project.title} 프로젝트 상세 보기`}
      style={{
        rotateX,
        rotateY,
        transformPerspective: 900,
      }}
      className="group relative flex flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white text-left transition-all duration-200 hover:-translate-y-1.5 hover:border-neutral-400 hover:shadow-[0_20px_48px_rgba(0,0,0,0.08)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E40AF] cursor-pointer"
    >
      <motion.div
        aria-hidden="true"
        style={{ background: spotlightBg }}
        className="pointer-events-none absolute inset-0 z-0 rounded-2xl"
      />

      {/* 16:9 Media Frame */}
      <div className="relative aspect-video w-full overflow-hidden bg-neutral-100 border-b border-neutral-100">
        {primaryImage && !imgError ? (
          <img
            src={resolveAssetUrl(primaryImage)}
            alt={project.title}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="h-full w-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-neutral-900 to-neutral-800 px-6 text-center text-white">
            <Layers className="mb-2 h-6 w-6 text-neutral-400" />
            <span className="font-display text-sm font-semibold tracking-tight text-neutral-200">
              {project.title}
            </span>
          </div>
        )}

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-transparent opacity-0 transition-opacity duration-200 group-hover:opacity-100"
        />

        {/* Subtle single floating action hint on hover */}
        {project.liveUrl && (
          <span className="absolute right-3 top-3 z-10 inline-flex items-center gap-1 rounded-md bg-white/95 px-2 py-1 text-[11px] font-semibold text-neutral-900 shadow-sm backdrop-blur-xs">
            <Globe className="h-3 w-3 text-[#1E40AF]" />
            <span>Live</span>
          </span>
        )}

        {project.images.length > 1 && (
          <span className="font-mono-tabular absolute bottom-3 right-3 z-10 rounded-md bg-black/75 px-2 py-0.5 text-[11px] font-medium text-white backdrop-blur-xs">
            1 / {project.images.length}
          </span>
        )}
      </div>

      {/* Card Body — Zero-Pill unboxed metadata */}
      <div className="relative z-10 flex flex-1 flex-col p-6">
        <div className="mb-2.5 flex items-center gap-2 text-xs font-medium text-neutral-500">
          <span className="text-neutral-900 font-semibold truncate">{project.category}</span>
          <span aria-hidden="true">·</span>
          <span className="truncate">{project.client || '기업 프로젝트'}</span>
        </div>

        <h3 className="font-display mb-2 text-lg font-bold tracking-tight text-[#0A0A0A] transition-colors group-hover:text-[#1E40AF]">
          {project.title}
        </h3>

        <p className="mb-4 line-clamp-2 flex-1 text-sm leading-relaxed text-neutral-600">
          {project.summary}
        </p>

        {/* Quiet unboxed tech/scope footer line */}
        <div className="mb-4 border-t border-neutral-100 pt-3 text-xs text-neutral-500">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate font-medium text-neutral-700">{project.tool}</span>
            <span className="shrink-0 text-neutral-400">{project.scope.split(',')[0].trim()}</span>
          </div>
        </div>

        <div className="mt-auto flex w-full items-center justify-center gap-1.5 rounded-xl bg-slate-100 px-4 py-3 text-xs font-semibold text-[#0F172A] transition-colors duration-200 group-hover:bg-[#1E40AF] group-hover:text-white whitespace-nowrap">
          <span>자세히 보기</span>
          <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </div>
      </div>
    </motion.article>
  );
};
