import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useScroll, useSpring } from 'motion/react';
import { ArrowDown, ArrowUpRight, ExternalLink, Search, Settings, X } from 'lucide-react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  CAPABILITIES,
  CATEGORIES,
  MARQUEE_ITEMS,
  PROJECTS,
  type ProjectCategory,
  type ProjectItem,
} from './data/projects';
import {
  auth,
  checkIsAdminUser,
  db,
  handleFirestoreError,
  OperationType,
  signInWithGoogle,
  signOutAdmin,
} from './lib/firebase';
import { resolveAssetUrl } from './lib/assetUrl';
import { recordSiteVisit } from './lib/analytics';
import { ShowcaseCard } from './components/ShowcaseCard';
import { ProjectModal } from './components/ProjectModal';
import { AiServiceSection } from './components/AiServiceSection';
import { MarketingSection } from './components/MarketingSection';
import { InquirySection } from './components/InquirySection';
import { AdminPage } from './components/AdminPage';
import { AdminLoginGate } from './components/AdminLoginGate';

function toFirestoreProjectPayload(
  project: ProjectItem,
  sortOrder: number,
  uid: string
) {
  return {
    id: project.id,
    title: project.title,
    client: project.client,
    tool: project.tool,
    scope: project.scope,
    category: project.category,
    summary: project.summary,
    ...(project.liveUrl ? { liveUrl: project.liveUrl } : {}),
    ...(project.modules && project.modules.length > 0
      ? { modules: project.modules }
      : {}),
    images: project.images,
    featured: Boolean(project.featured),
    sortOrder,
    updatedBy: uid,
    updatedAt: serverTimestamp(),
  };
}

const HERO_SLIDES = [
  {
    src: '/src/assets/images/hero_it_architect_1795419522079.jpg',
    alt: '시스템 아키텍처 설계를 수행하는 IT 전문가 워크스테이션',
    label: '01 · Systems Architecture',
  },
  {
    src: '/src/assets/images/hero_it_strategy_1795419522086.jpg',
    alt: '웹 기획과 와이어프레임을 설계하는 IT 기획 전문가',
    label: '02 · Web Planning & UX',
  },
  {
    src: '/src/assets/images/hero_it_analytics_1795419522833.jpg',
    alt: '검색 데이터와 마케팅 지표를 분석하는 디지털 엔지니어',
    label: '03 · Growth & Analytics',
  },
];

export default function App() {
  const [projects, setProjects] = useState<ProjectItem[]>(PROJECTS);
  const [firestoreEmpty, setFirestoreEmpty] = useState<boolean>(false);
  const [firestoreLoaded, setFirestoreLoaded] = useState<boolean>(false);
  const [hasUrimhouseInFirestore, setHasUrimhouseInFirestore] = useState<boolean>(true);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [isAdmin, setIsAdmin] = useState<boolean>(false);
  const [isAdminView, setIsAdminView] = useState<boolean>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('admin') === '1';
  });
  const [activeCategory, setActiveCategory] = useState<ProjectCategory>('전체');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(null);
  const [preselectedScope, setPreselectedScope] = useState<string | undefined>(undefined);
  const [heroSlideIndex, setHeroSlideIndex] = useState(0);
  const gridRef = useRef<HTMLDivElement>(null);
  const urimhouseSyncInFlightRef = useRef<boolean>(false);

  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 160, damping: 28, restDelta: 0.001 });

  useEffect(() => {
    void recordSiteVisit();
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setHeroSlideIndex((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 3000);
    return () => clearInterval(timer);
  }, [heroSlideIndex]);

  // Listen to Firebase Auth state and verify admin access
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);
      if (!user) {
        setIsAdmin(false);
        setAuthReady(true);
        return;
      }
      try {
        const adminOk = await checkIsAdminUser(user);
        setIsAdmin(adminOk);
      } catch {
        setIsAdmin(false);
      } finally {
        setAuthReady(true);
      }
    });
    return () => unsubscribe();
  }, []);

  // Subscribe to public portfolio projects from Firestore
  useEffect(() => {
    const path = 'projects';
    const q = query(collection(db, path), orderBy('sortOrder', 'asc'));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        setFirestoreLoaded(true);
        if (snapshot.empty) {
          setFirestoreEmpty(true);
          setHasUrimhouseInFirestore(false);
          setProjects(PROJECTS);
          return;
        }
        setFirestoreEmpty(false);
        const loaded: ProjectItem[] = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: String(data.id || d.id),
            title: String(data.title || ''),
            client: String(data.client || ''),
            tool: String(data.tool || ''),
            scope: String(data.scope || ''),
            category: data.category as Exclude<ProjectCategory, '전체'>,
            summary: String(data.summary || ''),
            ...(data.liveUrl ? { liveUrl: String(data.liveUrl) } : {}),
            ...(Array.isArray(data.modules) && data.modules.length > 0
              ? { modules: data.modules.map(String) }
              : {}),
            images: Array.isArray(data.images) ? data.images.map(String) : [],
            featured: Boolean(data.featured),
          };
        });

        const hasUrimhouse = loaded.some((p) => p.id === 'urimhouse-atelier');
        setHasUrimhouseInFirestore(hasUrimhouse);

        let isDeletedByAdmin = false;
        try {
          isDeletedByAdmin = window.localStorage.getItem('urim_deleted_urimhouse_v1') === '1';
        } catch {
          isDeletedByAdmin = false;
        }

        if (!hasUrimhouse && !isDeletedByAdmin) {
          const urimhouseProj = PROJECTS.find((p) => p.id === 'urimhouse-atelier');
          if (urimhouseProj) {
            const pgiIdx = loaded.findIndex((p) => p.id === 'pgi-mission');
            const insertAt = pgiIdx >= 0 ? pgiIdx + 1 : Math.min(2, loaded.length);
            loaded.splice(insertAt, 0, urimhouseProj);
          }
        }

        setProjects(loaded);
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, path);
      }
    );
    return () => unsubscribe();
  }, []);

  // Bootstrap default projects into Firestore on first verified admin sign-in
  useEffect(() => {
    if (!authReady || !isAdmin || !currentUser || !firestoreEmpty) return;
    let cancelled = false;
    const seedDefaults = async () => {
      const batch = writeBatch(db);
      PROJECTS.forEach((proj, idx) => {
        batch.set(
          doc(db, 'projects', proj.id),
          toFirestoreProjectPayload(proj, idx, currentUser.uid)
        );
      });
      try {
        await batch.commit();
      } catch (error) {
        if (!cancelled) {
          handleFirestoreError(error, OperationType.WRITE, 'projects');
        }
      }
    };
    void seedDefaults();
    return () => {
      cancelled = true;
    };
  }, [authReady, isAdmin, currentUser, firestoreEmpty]);

  // Guarded auto-sync for newly added urimhouse-atelier project into existing Firestore DB
  useEffect(() => {
    if (
      !authReady ||
      !isAdmin ||
      !currentUser ||
      !firestoreLoaded ||
      firestoreEmpty ||
      hasUrimhouseInFirestore
    ) {
      return;
    }
    let isDeletedByAdmin = false;
    try {
      isDeletedByAdmin = window.localStorage.getItem('urim_deleted_urimhouse_v1') === '1';
    } catch {
      isDeletedByAdmin = false;
    }
    if (isDeletedByAdmin || urimhouseSyncInFlightRef.current) return;

    const urimhouseProj = PROJECTS.find((p) => p.id === 'urimhouse-atelier');
    if (!urimhouseProj) return;

    urimhouseSyncInFlightRef.current = true;
    let cancelled = false;
    const syncUrimhouse = async () => {
      try {
        await setDoc(
          doc(db, 'projects', urimhouseProj.id),
          toFirestoreProjectPayload(urimhouseProj, 2, currentUser.uid)
        );
      } catch (error) {
        if (!cancelled) {
          console.error('Failed to sync urimhouse-atelier to Firestore:', error);
        }
      } finally {
        urimhouseSyncInFlightRef.current = false;
      }
    };
    void syncUrimhouse();
    return () => {
      cancelled = true;
    };
  }, [authReady, isAdmin, currentUser, firestoreLoaded, firestoreEmpty, hasUrimhouseInFirestore]);

  useEffect(() => {
    const param = new URLSearchParams(window.location.search).get('project');
    if (param) {
      const found = projects.find((p) => p.id === param);
      if (found) setSelectedProject(found);
    }
  }, [projects]);

  const handleSaveProject = useCallback(
    async (project: ProjectItem, isNew: boolean) => {
      if (!currentUser || !isAdmin) {
        return { ok: false, error: '관리자 로그인이 필요합니다.' };
      }
      const path = `projects/${project.id}`;
      try {
        const batch = writeBatch(db);
        const existingIndex = projects.findIndex((p) => p.id === project.id);
        const sortOrder = isNew ? 0 : existingIndex >= 0 ? existingIndex : projects.length;

        if (isNew) {
          projects.forEach((p, idx) => {
            batch.set(
              doc(db, 'projects', p.id),
              toFirestoreProjectPayload(
                project.featured ? { ...p, featured: false } : p,
                idx + 1,
                currentUser.uid
              )
            );
          });
        } else if (project.featured) {
          projects.forEach((p, idx) => {
            if (p.id !== project.id && p.featured) {
              batch.set(
                doc(db, 'projects', p.id),
                toFirestoreProjectPayload({ ...p, featured: false }, idx, currentUser.uid)
              );
            }
          });
        }

        batch.set(
          doc(db, 'projects', project.id),
          toFirestoreProjectPayload(project, sortOrder, currentUser.uid)
        );

        await batch.commit();
        return { ok: true };
      } catch (error) {
        handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
      }
    },
    [currentUser, isAdmin, projects]
  );

  const handleDeleteProject = useCallback(
    async (id: string) => {
      if (!currentUser || !isAdmin) return;
      const path = `projects/${id}`;
      try {
        if (id === 'urimhouse-atelier') {
          try {
            window.localStorage.setItem('urim_deleted_urimhouse_v1', '1');
          } catch {
            // Ignore storage restrictions
          }
        }
        await deleteDoc(doc(db, 'projects', id));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, path);
      }
    },
    [currentUser, isAdmin]
  );

  const handleSetFeatured = useCallback(
    async (id: string) => {
      if (!currentUser || !isAdmin) return;
      const path = `projects/${id}`;
      try {
        const batch = writeBatch(db);
        projects.forEach((p, idx) => {
          const nextFeatured = p.id === id;
          if (Boolean(p.featured) !== nextFeatured) {
            batch.set(
              doc(db, 'projects', p.id),
              toFirestoreProjectPayload({ ...p, featured: nextFeatured }, idx, currentUser.uid)
            );
          }
        });
        await batch.commit();
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    },
    [currentUser, isAdmin, projects]
  );

  const handleResetDefaults = useCallback(async () => {
    if (!currentUser || !isAdmin) return;
    try {
      const batch = writeBatch(db);
      const defaultIds = new Set(PROJECTS.map((p) => p.id));
      for (const existingProj of projects) {
        if (!defaultIds.has(existingProj.id)) {
          batch.delete(doc(db, 'projects', existingProj.id));
        }
      }
      PROJECTS.forEach((proj, idx) => {
        batch.set(
          doc(db, 'projects', proj.id),
          toFirestoreProjectPayload(proj, idx, currentUser.uid)
        );
      });
      await batch.commit();
      try {
        window.localStorage.removeItem('urim_deleted_urimhouse_v1');
      } catch {
        // Ignore storage restrictions
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'projects');
    }
  }, [currentUser, isAdmin, projects]);

  const handleAdminSignIn = useCallback(async () => {
    await signInWithGoogle();
  }, []);

  const handleAdminSignOut = useCallback(async () => {
    await signOutAdmin();
  }, []);

  const openAdminPage = useCallback(() => {
    setSelectedProject(null);
    setIsAdminView(true);
    const url = new URL(window.location.href);
    url.searchParams.set('admin', '1');
    url.searchParams.delete('project');
    window.history.replaceState(null, '', url.toString());
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const closeAdminPage = useCallback(
    (openProjectId?: string) => {
      setIsAdminView(false);
      const url = new URL(window.location.href);
      url.searchParams.delete('admin');
      if (openProjectId) {
        const found = projects.find((p) => p.id === openProjectId);
        if (found) {
          setSelectedProject(found);
          url.searchParams.set('project', openProjectId);
        }
      }
      window.history.replaceState(null, '', url.toString());
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [projects]
  );

  const handleOpenProject = useCallback((project: ProjectItem) => {
    setSelectedProject(project);
    const url = new URL(window.location.href);
    url.searchParams.set('project', project.id);
    window.history.replaceState(null, '', url.toString());
  }, []);

  const handleCloseProject = useCallback(() => {
    setSelectedProject(null);
    const url = new URL(window.location.href);
    url.searchParams.delete('project');
    window.history.replaceState(null, '', url.toString());
  }, []);

  const handleSelectInquiryScope = useCallback((scope: string) => {
    setIsAdminView(false);
    setPreselectedScope(scope);
    setTimeout(() => {
      document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  }, []);

  const categoryCounts = useMemo(() => {
    const counts: Record<ProjectCategory, number> = {
      전체: projects.length,
      '보안 · 기관': 0,
      '대학 · 교육': 0,
      '기업 · 커머스': 0,
      '선교 · 단체': 0,
      '공공 · CMS · MIS': 0,
    };
    for (const p of projects) {
      counts[p.category] += 1;
    }
    return counts;
  }, [projects]);

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return projects.filter((p) => {
      const matchesCat = activeCategory === '전체' || p.category === activeCategory;
      if (!matchesCat) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.client.toLowerCase().includes(q) ||
        p.tool.toLowerCase().includes(q) ||
        p.scope.toLowerCase().includes(q) ||
        p.summary.toLowerCase().includes(q)
      );
    });
  }, [projects, activeCategory, searchQuery]);

  const featuredProject = useMemo(
    () => projects.find((p) => p.featured) || projects[0] || null,
    [projects]
  );

  const marqueeCompanies = useMemo(() => {
    const combined = [...MARQUEE_ITEMS];
    for (const p of projects) {
      if (p.client && !combined.some((c) => c.includes(p.client) || p.client.includes(c))) {
        combined.push(p.client);
      }
    }
    return combined;
  }, [projects]);

  const navigateToSection = (sectionId: string) => {
    if (isAdminView) {
      closeAdminPage();
      setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 80);
      return;
    }
    document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const scrollToProjects = () => {
    gridRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const scrollToMarketing = () => {
    document.getElementById('marketing')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const scrollToContact = () => {
    navigateToSection('contact');
  };

  return (
    <div className="min-h-screen bg-white text-[#0F172A]">
      {/* Scroll Progress Bar */}
      <motion.div
        aria-hidden="true"
        style={{ scaleX, transformOrigin: 'left' }}
        className="fixed left-0 right-0 top-0 z-50 h-0.5 bg-[#1E40AF]"
      />

      {/* Top Navigation Bar — Strict 3-Zone Contract */}
      <header className="sticky top-0 z-40 border-b border-neutral-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-8 px-6 md:h-16">
          {/* Zone 1: Brand Circular Logo + Wordmark */}
          <a
            href="#top"
            onClick={(e) => {
              if (isAdminView) {
                e.preventDefault();
                closeAdminPage();
              }
            }}
            className="inline-flex items-center gap-2.5 font-display text-lg font-extrabold tracking-tight text-[#0F172A] whitespace-nowrap shrink-0 md:text-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E40AF] rounded-md"
          >
            <img
              src={resolveAssetUrl('/assets/aistudio/channels4_profile_e156bd9a.jpg')}
              alt="우림 로고"
              className="h-8 w-8 rounded-full border border-slate-200 bg-white object-cover shrink-0 shadow-xs md:h-9 md:w-9"
            />
            <span>UrimDesign7</span>
          </a>

          {/* Zone 2: 5 Single-line Text Links */}
          <nav
            aria-label="주 메뉴"
            className="hidden items-center gap-7 text-sm font-medium text-neutral-600 md:flex"
          >
            <a
              href="#projects"
              onClick={(e) => {
                if (isAdminView) {
                  e.preventDefault();
                  navigateToSection('projects');
                }
              }}
              className="hover:text-[#0A0A0A] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              프로젝트
            </a>
            <a
              href="#ai-service"
              onClick={(e) => {
                if (isAdminView) {
                  e.preventDefault();
                  navigateToSection('ai-service');
                }
              }}
              className="hover:text-[#0A0A0A] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              AI 서비스
            </a>
            <a
              href="#marketing"
              onClick={(e) => {
                if (isAdminView) {
                  e.preventDefault();
                  navigateToSection('marketing');
                }
              }}
              className="hover:text-[#0A0A0A] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              홍보 마케팅
            </a>
            <a
              href="#capabilities"
              onClick={(e) => {
                if (isAdminView) {
                  e.preventDefault();
                  navigateToSection('capabilities');
                }
              }}
              className="hover:text-[#0A0A0A] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              수행 역량
            </a>
            <a
              href="#contact"
              onClick={(e) => {
                if (isAdminView) {
                  e.preventDefault();
                  navigateToSection('contact');
                }
              }}
              className="hover:text-[#0A0A0A] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              문의하기
            </a>
          </nav>

          {/* Zone 3: Boxed YouTube Channel Button + Boxed Admin Settings Button + Primary CTA */}
          <div className="flex items-center gap-2 shrink-0">
            <a
              href="https://www.youtube.com/@urimdesign7"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="UrimDesign7 유튜브 채널"
              title="UrimDesign7 유튜브 채널"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-[#FF0000] transition-colors hover:border-slate-400 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E40AF] shrink-0"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                className="h-4 w-4 fill-current"
              >
                <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814ZM9.545 15.568V8.432L15.818 12l-6.273 3.568Z" />
              </svg>
            </a>
            <button
              type="button"
              onClick={() => (isAdminView ? closeAdminPage() : openAdminPage())}
              aria-label="프로젝트 관리 페이지"
              aria-pressed={isAdminView}
              title={isAdminView ? '쇼케이스로 돌아가기' : '프로젝트 관리 페이지'}
              className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E40AF] shrink-0 cursor-pointer ${
                isAdminView
                  ? 'border-[#1E40AF] bg-[#F4F7FF] text-[#1E40AF]'
                  : 'border-slate-200 bg-white text-slate-600 hover:border-slate-400 hover:bg-slate-50 hover:text-[#0F172A]'
              }`}
            >
              <Settings className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={scrollToContact}
              className="inline-flex h-8 items-center justify-center rounded-lg bg-[#1E40AF] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#1D4ED8] whitespace-nowrap shrink-0 cursor-pointer"
            >
              프로젝트 의뢰
            </button>
          </div>
        </div>
      </header>

      {isAdminView ? (
        authReady && currentUser && isAdmin ? (
          <AdminPage
            projects={projects}
            adminEmail={currentUser.email || ''}
            onSaveProject={handleSaveProject}
            onDeleteProject={handleDeleteProject}
            onSetFeatured={handleSetFeatured}
            onResetDefaults={handleResetDefaults}
            onSignOut={handleAdminSignOut}
            onBackToShowcase={closeAdminPage}
          />
        ) : (
          <AdminLoginGate
            user={currentUser}
            authReady={authReady}
            isAdmin={isAdmin}
            onSignIn={handleAdminSignIn}
            onSignOut={handleAdminSignOut}
            onBackToShowcase={() => closeAdminPage()}
          />
        )
      ) : (
        <>
      <main id="top">
        {/* Hero Section with 3-Second IT Specialist Background Slideshow */}
        <section className="relative overflow-hidden border-b border-neutral-800 bg-[#0B0F17] pt-20 pb-16 text-white md:pt-28 md:pb-24">
          {/* Crossfading Background Images */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
            <AnimatePresence mode="sync">
              <motion.img
                key={HERO_SLIDES[heroSlideIndex].src}
                src={resolveAssetUrl(HERO_SLIDES[heroSlideIndex].src)}
                alt={HERO_SLIDES[heroSlideIndex].alt}
                referrerPolicy="no-referrer"
                initial={{ opacity: 0, scale: 1.03 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
                className="absolute inset-0 h-full w-full object-cover object-center"
              />
            </AnimatePresence>
            {/* Measured Dark Scrim for >= 4.5:1 Text Contrast */}
            <div className="absolute inset-0 bg-gradient-to-b from-black/75 via-black/60 to-black/85" />
          </div>

          <div className="relative z-10 mx-auto max-w-5xl px-6 text-center">
            <motion.p
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="mb-5 text-xs font-semibold tracking-[0.14em] text-neutral-300"
            >
              AI 1인 기업 · AI 서비스 &amp; WEB 기획.설계 및 마케팅
            </motion.p>

            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
              className="font-display mx-auto mb-6 max-w-4xl text-4xl font-extrabold leading-[1.15] tracking-tight text-white [text-wrap:balance] sm:text-5xl md:text-6xl"
            >
              AI 1인 기업
              <br />
              <span className="mt-1 inline-block text-[#93C5FD]">
                AI 서비스 &amp; Web 기획.설계 및 마케팅
              </span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.15 }}
              className="mx-auto mb-9 max-w-2xl text-base leading-relaxed text-neutral-200 md:text-lg"
            >
              보안 기업, 공공기관, 대학, 커머스를 아우르는 Web Site 기획 및 설계 경험과
              <br className="hidden sm:inline" />
              SEO · AI 콘텐츠 · 리드 전환 홍보 마케팅을 하나로 연결하는 AI 1인 기업 쇼케이스입니다.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.25 }}
              className="mb-12 flex flex-wrap items-center justify-center gap-3"
            >
              <button
                type="button"
                onClick={scrollToProjects}
                className="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3.5 text-sm font-semibold text-[#0A0A0A] transition-all hover:-translate-y-0.5 hover:bg-neutral-200 whitespace-nowrap cursor-pointer"
              >
                <span>구축 사례 둘러보기</span>
                <ArrowDown className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={scrollToMarketing}
                className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-6 py-3.5 text-sm font-semibold text-white backdrop-blur-xs transition-colors hover:border-white hover:bg-white/20 whitespace-nowrap cursor-pointer"
              >
                <span>홍보 마케팅 전략 보기</span>
                <ArrowUpRight className="h-4 w-4" />
              </button>
            </motion.div>

            {/* 3-Slide Controls */}
            <div
              role="tablist"
              aria-label="배경 슬라이드 전환"
              className="flex flex-wrap items-center justify-center gap-3"
            >
              {HERO_SLIDES.map((slide, idx) => {
                const isActive = idx === heroSlideIndex;
                return (
                  <button
                    key={slide.src}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setHeroSlideIndex(idx)}
                    className={`group flex flex-col items-start gap-1.5 rounded-lg px-2.5 py-1.5 text-left transition-colors cursor-pointer ${
                      isActive ? 'text-white' : 'text-neutral-400 hover:text-neutral-200'
                    }`}
                  >
                    <span className="font-mono-tabular text-[11px] font-medium whitespace-nowrap">
                      {slide.label}
                    </span>
                    <span className="block h-0.5 w-28 overflow-hidden rounded-full bg-white/20">
                      {isActive && (
                        <motion.span
                          key={`progress-${heroSlideIndex}`}
                          initial={{ scaleX: 0 }}
                          animate={{ scaleX: 1 }}
                          transition={{ duration: 3, ease: 'linear' }}
                          style={{ transformOrigin: 'left' }}
                          className="block h-full w-full bg-white"
                        />
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Infinite Partner Company Marquee Strip (Bright Surface, Left-to-Right Continuous Flow) */}
        <section
          aria-label="수행 파트너 기업 및 기관"
          className="overflow-hidden border-b border-slate-200 bg-[#F1F5F9] py-5 text-[#0F172A]"
        >
          <div className="mx-auto mb-3 px-6 text-center text-xs font-medium tracking-[0.12em] text-slate-600">
            Web Site 기획 및 설계 수행 파트너 · 플랫폼 · 홍보 역량
          </div>
          <div className="relative overflow-hidden">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 z-10 w-16 bg-gradient-to-r from-[#F1F5F9] to-transparent sm:w-28"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 right-0 z-10 w-16 bg-gradient-to-l from-[#F1F5F9] to-transparent sm:w-28"
            />
            <motion.div
              initial={{ x: '-50%' }}
              animate={{ x: ['-50%', '0%'] }}
              transition={{
                duration: 72,
                ease: 'linear',
                repeat: Infinity,
                repeatType: 'loop',
              }}
              className="flex w-max will-change-transform"
            >
              {[0, 1].map((track) => (
                <div
                  key={track}
                  aria-hidden={track === 1}
                  className="flex shrink-0 items-center"
                >
                  {marqueeCompanies.map((company) => (
                    <span
                      key={`${track}-${company}`}
                      className="inline-flex items-center whitespace-nowrap"
                    >
                      <span className="font-display px-5 text-sm font-bold tracking-tight text-[#0F172A] md:px-7 md:text-base">
                        {company}
                      </span>
                      <span aria-hidden="true" className="text-sm font-bold text-[#1E40AF]">
                        ·
                      </span>
                    </span>
                  ))}
                </div>
              ))}
            </motion.div>
          </div>
        </section>

        {/* Editorial Manifesto Section */}
        <section className="mx-auto max-w-4xl px-6 py-16 text-center md:py-20">
          <p className="font-display text-2xl font-bold leading-snug tracking-tight text-[#0A0A0A] [text-wrap:balance] md:text-4xl">
            단단한 Web Site 기획과 설계 위에,
            <br className="hidden sm:inline" />
            <span className="text-[#1E40AF]">지속 가능한 홍보 마케팅</span>을 더합니다.
          </p>
          <p className="mx-auto mt-5 max-w-2xl text-sm leading-relaxed text-neutral-600 md:text-base">
            엔터프라이즈 보안 사이트부터 공공기관 CMS, 대학 포털, 선교 단체, MIS 전사 시스템까지 —
            실제 현장에서 검증된 {projects.length}건의 웹 구축 실적과 AI 1인 기업 홍보 실행 체계를 확인하세요.
          </p>
        </section>

        {/* Featured Flagship Spotlight (1.3fr 1fr Asymmetric Split) */}
        {featuredProject && (
        <section id="featured" className="mx-auto mb-14 max-w-6xl px-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-lg font-bold tracking-tight text-[#0A0A0A]">
              Web Site 기획 및 설계 사례
            </h2>
            <span className="text-xs font-medium text-neutral-500">
              {featuredProject.client} · {featuredProject.tool}
            </span>
          </div>

          <div
            onClick={() => handleOpenProject(featuredProject)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleOpenProject(featuredProject);
              }
            }}
            tabIndex={0}
            role="button"
            className="group grid cursor-pointer grid-cols-1 overflow-hidden rounded-2xl border border-neutral-200 bg-white transition-all duration-200 hover:border-neutral-400 hover:shadow-[0_18px_48px_rgba(0,0,0,0.07)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E40AF] lg:grid-cols-12 lg:items-stretch"
          >
            <div className="relative aspect-video overflow-hidden bg-neutral-100 lg:col-span-7 lg:aspect-auto lg:min-h-[340px]">
              <img
                src={resolveAssetUrl(featuredProject.images[0])}
                alt={featuredProject.title}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
              />
            </div>

            <div className="flex flex-col justify-between p-6 md:p-9 lg:col-span-5">
              <div>
                <div className="mb-3 flex items-center gap-2 text-xs font-medium text-neutral-500">
                  <span className="font-semibold text-[#1E40AF]">{featuredProject.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>{featuredProject.client}</span>
                </div>

                <h3 className="font-display mb-3 text-2xl font-bold tracking-tight text-[#0A0A0A]">
                  {featuredProject.title}
                </h3>

                <p className="mb-6 text-sm leading-relaxed text-neutral-600">
                  {featuredProject.summary}
                </p>

                <dl className="space-y-2.5 border-t border-neutral-100 pt-4 text-xs">
                  <div className="flex items-center justify-between gap-4">
                    <dt className="text-neutral-500">개발 Tool</dt>
                    <dd className="font-semibold text-neutral-900">{featuredProject.tool}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <dt className="text-neutral-500">참여범위</dt>
                    <dd className="font-semibold text-neutral-900 text-right">
                      {featuredProject.scope}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-1.5 rounded-xl bg-[#1E40AF] px-5 py-3 text-xs font-semibold text-white transition-colors group-hover:bg-[#1D4ED8] whitespace-nowrap">
                  <span>상세 화면 보기 ({featuredProject.images.length}장)</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </span>
                {featuredProject.liveUrl && (
                  <a
                    href={featuredProject.liveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-300 bg-white px-4 py-3 text-xs font-semibold text-neutral-800 transition-colors hover:border-neutral-900 whitespace-nowrap"
                  >
                    <span>실제 사이트</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            </div>
          </div>
        </section>
        )}

        {/* Projects Anchor + Filter Bar */}
        <div id="projects" ref={gridRef} className="scroll-mt-16">
          <div className="border-y border-neutral-200 bg-white/95 py-4 backdrop-blur-md md:sticky md:top-16 md:z-30">
            <div className="mx-auto flex max-w-6xl flex-col gap-3 px-6 lg:flex-row lg:items-center lg:justify-between">
              <div
                role="tablist"
                aria-label="도메인별 프로젝트 필터"
                className="flex flex-wrap items-center gap-1.5 rounded-xl bg-neutral-100 p-1"
              >
                {CATEGORIES.map((category) => {
                  const isActive = activeCategory === category;
                  return (
                    <button
                      key={category}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setActiveCategory(category)}
                      className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        isActive
                          ? 'bg-[#1E40AF] text-white shadow-xs'
                          : 'text-slate-600 hover:text-[#0F172A]'
                      }`}
                    >
                      <span>{category}</span>
                      <span
                        className={`font-mono-tabular text-[11px] ${
                          isActive ? 'text-blue-100' : 'text-slate-400'
                        }`}
                      >
                        {categoryCounts[category]}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="relative w-full lg:w-72 shrink-0">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="프로젝트명, 수행처, 개발 Tool 검색"
                  aria-label="프로젝트 검색"
                  className="w-full rounded-xl border border-neutral-200 bg-[#FAFAFA] py-2 pl-9 pr-8 text-xs font-medium text-[#0A0A0A] placeholder:text-neutral-400 focus:border-[#0A0A0A] focus:bg-white focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="검색어 지우기"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-800 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* 3-Column Showcase Grid */}
          <section className="mx-auto max-w-6xl px-6 py-12 md:py-16">
            <div className="mb-6 flex items-center justify-between text-xs text-neutral-500">
              <span>
                Web Site 기획 및 설계 총{' '}
                <strong className="font-mono-tabular text-[#0A0A0A]">
                  {filteredProjects.length}
                </strong>
                개의 구축 사례
              </span>
              <span>카드를 클릭하면 상세 설계 내역과 화면을 확인할 수 있습니다</span>
            </div>

            {filteredProjects.length > 0 ? (
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                {filteredProjects.map((project) => (
                  <ShowcaseCard
                    key={project.id}
                    project={project}
                    onSelect={handleOpenProject}
                  />
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border border-neutral-200 bg-white py-16 text-center">
                <p className="font-display mb-2 text-lg font-bold text-[#0A0A0A]">
                  조건에 일치하는 프로젝트가 없습니다
                </p>
                <p className="mb-5 text-sm text-neutral-500">
                  다른 카테고리를 선택하거나 검색어를 초기화해 보세요.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setActiveCategory('전체');
                    setSearchQuery('');
                  }}
                  className="rounded-xl bg-[#0A0A0A] px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-neutral-800 cursor-pointer"
                >
                  필터 초기화
                </button>
              </div>
            )}
          </section>
        </div>

        {/* Dedicated AI Service Section */}
        <AiServiceSection onSelectInquiryScope={handleSelectInquiryScope} />

        {/* Dedicated Promotion & Marketing Section */}
        <MarketingSection onSelectInquiryScope={handleSelectInquiryScope} />

        {/* Core Capabilities Section — Clean Editorial Numbering */}
        <section
          id="capabilities"
          className="border-t border-slate-200 bg-[#F8FAFC] py-16 md:py-24 scroll-mt-16"
        >
          <div className="mx-auto max-w-6xl px-6">
            <div className="mb-12 max-w-2xl">
              <p className="mb-2 text-xs font-semibold tracking-wider text-neutral-500">
                수행 역량 및 공정
              </p>
              <h2 className="font-display text-3xl font-bold tracking-tight text-[#0A0A0A] [text-wrap:balance]">
                Web Site 기획·설계, AI 서비스, 홍보 마케팅까지 4단계 원스톱 프로세스
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              {CAPABILITIES.map((cap) => (
                <div
                  key={cap.number}
                  className="flex flex-col justify-between rounded-2xl border border-neutral-200 bg-white p-7"
                >
                  <div>
                    <h3 className="font-display mb-3 text-xl font-bold text-[#0A0A0A]">
                      <span className="font-mono-tabular mr-2 text-[#1E40AF]">{cap.number}</span>
                      {cap.title}
                    </h3>
                    <p className="text-sm leading-relaxed text-neutral-600">{cap.description}</p>
                  </div>
                  <div className="mt-6 border-t border-neutral-100 pt-4 text-xs font-medium text-neutral-500">
                    {cap.evidence}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Project Inquiry Form */}
        <InquirySection preselectedScope={preselectedScope} />
      </main>

      {/* Bright Editorial Footer */}
      <footer className="border-t border-slate-200 bg-[#F1F5F9] py-12 text-slate-600">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-6 sm:flex-row sm:items-center">
          <div>
            <div className="inline-flex items-center gap-2 font-display text-base font-bold tracking-tight text-[#0F172A]">
              <img
                src={resolveAssetUrl('/assets/aistudio/channels4_profile_e156bd9a.jpg')}
                alt="우림 로고"
                className="h-7 w-7 rounded-full border border-slate-200 bg-white object-cover shrink-0"
              />
              <span>UrimDesign7</span>
            </div>
            <p className="mt-1.5 text-xs text-slate-500">
              AI 1인 기업 · Web Site 기획 및 설계 · AI 서비스 · 홍보 마케팅 통합 쇼케이스
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-xs font-medium">
            <a href="#projects" className="hover:text-[#0F172A] transition-colors">
              프로젝트
            </a>
            <a href="#ai-service" className="hover:text-[#0F172A] transition-colors">
              AI 서비스
            </a>
            <a href="#marketing" className="hover:text-[#0F172A] transition-colors">
              홍보 마케팅
            </a>
            <a href="#capabilities" className="hover:text-[#0F172A] transition-colors">
              수행 역량
            </a>
            <a href="#contact" className="hover:text-[#0F172A] transition-colors">
              문의하기
            </a>
          </div>
        </div>
        <div className="mx-auto mt-8 max-w-6xl border-t border-slate-200 px-6 pt-6 text-xs text-slate-500">
          © 2026 UrimDesign7 · AI 1인 기업. All rights reserved.
        </div>
      </footer>

      {/* Interactive Project Detail Modal */}
      <ProjectModal project={selectedProject} onClose={handleCloseProject} />
        </>
      )}
    </div>
  );
}
