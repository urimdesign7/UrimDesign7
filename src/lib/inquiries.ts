import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  type Timestamp,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase';

export type InquiryTrackId = 'plan' | 'build' | 'marketing' | 'ai';

export interface InquiryTrack {
  id: InquiryTrackId;
  label: string;
  recipient: string;
  subjectTag: string;
  description: string;
  options: string[];
}

export const INQUIRY_TRACKS: InquiryTrack[] = [
  {
    id: 'plan',
    label: '기획 상담',
    recipient: 'urimdesign7+plan@gmail.com',
    subjectTag: '[기획 상담]',
    description: '정보구조(IA) 설계, 화면 기획서, 요구사항 분석 및 리뉴얼 전략',
    options: [
      '사이트 리뉴얼 및 기획·설계',
      '신규 웹 서비스 정보구조(IA) 설계',
      '요구사항 분석 · 베타테스트 · PMO',
      '웹 구축 + AI 서비스 + 홍보 통합 기획',
    ],
  },
  {
    id: 'build',
    label: '구축 상담',
    recipient: 'urimdesign7+build@gmail.com',
    subjectTag: '[구축 상담]',
    description: 'React·Next.js 모던 풀스택, CMS, 공공·기업 플랫폼 및 MIS 개발',
    options: [
      'React · Next.js · TypeScript 모던 웹 구축',
      'WordPress · 기업/대학 홈페이지 구축',
      '그누보드5 · 포럼 및 커뮤니티 구축',
      '공공 CMS · PaaS-TA · MIS 구축',
    ],
  },
  {
    id: 'marketing',
    label: '홍보 상담',
    recipient: 'urimdesign7+marketing@gmail.com',
    subjectTag: '[홍보 상담]',
    description: 'SEO 검색 최적화, AI 콘텐츠 브랜딩, 리드 퍼널 및 B2B PR',
    options: [
      '홍보 마케팅 · SEO & 검색 유입',
      '홍보 마케팅 · AI 콘텐츠 & 브랜딩',
      '홍보 마케팅 · 퍼포먼스 & 리드 퍼널',
      '홍보 마케팅 · B2B PR & 뉴스레터',
    ],
  },
  {
    id: 'ai',
    label: 'AI 서비스 상담',
    recipient: 'urimdesign7+ai@gmail.com',
    subjectTag: '[AI 서비스 상담]',
    description: 'RAG 지식 챗봇, 업무 자동화 에이전트 및 AI 웹 MVP 개발',
    options: [
      'AI 서비스 · 맞춤형 챗봇 & RAG 구축',
      'AI 서비스 · 업무 자동화 에이전트',
      'AI 서비스 · AI 웹 서비스 MVP 개발',
      'AI 서비스 · AI 콘텐츠 생성 시스템',
    ],
  },
];

export const INQUIRY_STATUSES = [
  '신규 접수',
  '검토 중',
  '상담 진행',
  '계약 · 진행',
  '보류 · 완료',
] as const;

export type InquiryStatus = (typeof INQUIRY_STATUSES)[number];

export interface ProjectInquiryItem {
  id: string;
  trackId: InquiryTrackId;
  trackLabel: string;
  recipient: string;
  scope: string;
  name: string;
  organization: string;
  email: string;
  message: string;
  status: InquiryStatus;
  adminMemo: string;
  updatedBy?: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface CreateProjectInquiryInput {
  trackId: InquiryTrackId;
  scope: string;
  name: string;
  organization: string;
  email: string;
  message: string;
  status?: InquiryStatus;
  adminMemo?: string;
}

const VALID_TRACK_LABELS = new Set(INQUIRY_TRACKS.map((t) => t.label));

function randomToken(length = 8): string {
  const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = '';
  for (let i = 0; i < length; i += 1) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

function clampText(value: string | undefined | null, maxLen: number): string {
  return (value || '').trim().slice(0, maxLen);
}

export function getInquiryTrackMeta(trackId: InquiryTrackId): InquiryTrack {
  return INQUIRY_TRACKS.find((t) => t.id === trackId) || INQUIRY_TRACKS[0];
}

export async function createProjectInquiry(
  input: CreateProjectInquiryInput,
  options?: { asAdmin?: boolean }
): Promise<string> {
  const track = getInquiryTrackMeta(input.trackId);
  const inquiryId = `inq_${Date.now()}_${randomToken(8)}`;
  const path = `projectInquiries/${inquiryId}`;

  const cleanName = clampText(input.name, 80);
  const cleanOrg = clampText(input.organization, 120);
  const cleanEmail = clampText(input.email, 160);
  const cleanScope = clampText(input.scope || track.options[0], 160) || track.options[0];
  const cleanMessage = clampText(input.message, 3000);

  const isAdminCreate = Boolean(options?.asAdmin && auth.currentUser?.uid);
  const status: InquiryStatus =
    isAdminCreate && input.status && INQUIRY_STATUSES.includes(input.status)
      ? input.status
      : '신규 접수';
  const adminMemo = isAdminCreate ? clampText(input.adminMemo, 2000) : '';

  const basePayload: Record<string, unknown> = {
    id: inquiryId,
    trackId: track.id,
    trackLabel: track.label,
    recipient: track.recipient.slice(0, 160),
    scope: cleanScope,
    name: cleanName,
    organization: cleanOrg,
    email: cleanEmail,
    message: cleanMessage,
    status,
    adminMemo,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (isAdminCreate && auth.currentUser?.uid) {
    basePayload.updatedBy = auth.currentUser.uid;
  }

  try {
    await setDoc(doc(db, 'projectInquiries', inquiryId), basePayload);
    return inquiryId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchProjectInquiries(maxRows = 200): Promise<ProjectInquiryItem[]> {
  const path = 'projectInquiries';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(maxRows));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      const createdTs = data.createdAt as Timestamp | undefined;
      const updatedTs = data.updatedAt as Timestamp | undefined;
      const createdAtMs =
        createdTs && typeof createdTs.toMillis === 'function' ? createdTs.toMillis() : Date.now();
      const updatedAtMs =
        updatedTs && typeof updatedTs.toMillis === 'function' ? updatedTs.toMillis() : createdAtMs;

      const trackId: InquiryTrackId =
        data.trackId === 'build' || data.trackId === 'marketing' || data.trackId === 'ai'
          ? data.trackId
          : 'plan';
      const fallbackTrack = getInquiryTrackMeta(trackId);
      const trackLabel = VALID_TRACK_LABELS.has(data.trackLabel)
        ? String(data.trackLabel)
        : fallbackTrack.label;
      const status: InquiryStatus = INQUIRY_STATUSES.includes(data.status)
        ? (data.status as InquiryStatus)
        : '신규 접수';

      return {
        id: String(data.id || d.id),
        trackId,
        trackLabel,
        recipient: String(data.recipient || fallbackTrack.recipient),
        scope: String(data.scope || fallbackTrack.options[0]),
        name: String(data.name || ''),
        organization: String(data.organization || ''),
        email: String(data.email || ''),
        message: String(data.message || ''),
        status,
        adminMemo: String(data.adminMemo || ''),
        updatedBy: data.updatedBy ? String(data.updatedBy) : undefined,
        createdAtMs,
        updatedAtMs,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateProjectInquiry(
  inquiryId: string,
  patch: {
    status: InquiryStatus;
    adminMemo: string;
    trackId: InquiryTrackId;
    scope: string;
  }
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error('관리자 인증 정보가 없습니다.');
  }
  const track = getInquiryTrackMeta(patch.trackId);
  const path = `projectInquiries/${inquiryId}`;

  try {
    await updateDoc(doc(db, 'projectInquiries', inquiryId), {
      status: INQUIRY_STATUSES.includes(patch.status) ? patch.status : '신규 접수',
      adminMemo: clampText(patch.adminMemo, 2000),
      trackId: track.id,
      trackLabel: track.label,
      recipient: track.recipient.slice(0, 160),
      scope: clampText(patch.scope || track.options[0], 160) || track.options[0],
      updatedBy: uid,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteProjectInquiry(inquiryId: string): Promise<void> {
  const path = `projectInquiries/${inquiryId}`;
  try {
    await deleteDoc(doc(db, 'projectInquiries', inquiryId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
