import {
  collection,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  type Timestamp,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';

export const TRAFFIC_SOURCES = [
  '직접 유입',
  '구글 검색',
  '네이버 검색',
  '유튜브',
  '인스타그램',
  'GitHub',
  '카카오 · 메신저',
  'AI Studio · 프리뷰',
  '기타 외부 링크',
] as const;

export type TrafficSource = (typeof TRAFFIC_SOURCES)[number];
export type DeviceType = 'desktop' | 'mobile' | 'tablet';

export interface VisitLogItem {
  id: string;
  dateKey: string;
  hour: number;
  source: TrafficSource;
  referrerHost: string;
  landingPath: string;
  utmSource: string;
  utmMedium: string;
  utmCampaign: string;
  deviceType: DeviceType;
  browser: string;
  visitorHash: string;
  createdAtMs: number;
}

const VISITOR_HASH_KEY = 'urim_visitor_hash_v1';
const SESSION_RECORDED_KEY = 'urim_visit_recorded_v1';

function randomToken(length = 10): string {
  const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = '';
  for (let i = 0; i < length; i += 1) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

function getOrCreateVisitorHash(): string {
  try {
    const existing = window.localStorage.getItem(VISITOR_HASH_KEY);
    if (existing && /^[a-zA-Z0-9_\-]{8,64}$/.test(existing)) {
      return existing;
    }
    const created = `vis_${randomToken(14)}`;
    window.localStorage.setItem(VISITOR_HASH_KEY, created);
    return created;
  } catch {
    return `vis_${randomToken(14)}`;
  }
}

function sanitizeShortText(value: string | null | undefined, maxLen: number, fallback: string): string {
  const cleaned = (value || '').trim().replace(/[\r\n\t]+/g, ' ');
  if (!cleaned) return fallback;
  return cleaned.slice(0, maxLen);
}

function formatLocalDateKey(date: Date): string {
  const year = date.getFullYear();
  const clampedYear = year >= 2020 && year <= 2099 ? year : 2026;
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${clampedYear}-${month}-${day}`;
}

function parseReferrerHost(referrer: string): string {
  if (!referrer) return 'direct';
  try {
    const parsed = new URL(referrer);
    const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
    if (!host || host === window.location.hostname.toLowerCase().replace(/^www\./, '')) {
      return 'direct';
    }
    return host.slice(0, 160);
  } catch {
    return 'direct';
  }
}

function classifyTrafficSource(referrerHost: string, utmSource: string): TrafficSource {
  const signal = `${utmSource !== 'none' ? utmSource : ''} ${referrerHost}`.toLowerCase();

  if (signal.includes('youtube') || signal.includes('youtu.be')) {
    return '유튜브';
  }
  if (signal.includes('instagram')) {
    return '인스타그램';
  }
  if (signal.includes('naver')) {
    return '네이버 검색';
  }
  if (signal.includes('github')) {
    return 'GitHub';
  }
  if (signal.includes('kakao') || signal.includes('daum.net') || signal.includes('t.me') || signal.includes('line.me')) {
    return '카카오 · 메신저';
  }
  if (signal.includes('aistudio.google') || signal.includes('run.app') || signal.includes('localhost')) {
    return 'AI Studio · 프리뷰';
  }
  if (signal.includes('google.') || utmSource.toLowerCase() === 'google') {
    return '구글 검색';
  }
  if (referrerHost === 'direct' && utmSource === 'none') {
    return '직접 유입';
  }
  return '기타 외부 링크';
}

function detectDeviceType(ua: string): DeviceType {
  const lower = ua.toLowerCase();
  if (/ipad|tablet|(android(?!.*mobile))/.test(lower)) {
    return 'tablet';
  }
  if (/mobi|iphone|ipod|android.*mobile|windows phone|blackberry/.test(lower)) {
    return 'mobile';
  }
  return 'desktop';
}

function detectBrowser(ua: string): string {
  if (/edg\//i.test(ua)) return 'Edge';
  if (/whale\//i.test(ua)) return 'Whale';
  if (/samsungbrowser\//i.test(ua)) return 'Samsung Internet';
  if (/firefox\//i.test(ua)) return 'Firefox';
  if (/opr\//i.test(ua) || /opera/i.test(ua)) return 'Opera';
  if (/chrome\//i.test(ua) || /crios\//i.test(ua)) return 'Chrome';
  if (/safari\//i.test(ua)) return 'Safari';
  return 'Other';
}

export async function recordSiteVisit(options?: { force?: boolean }): Promise<boolean> {
  const force = Boolean(options?.force);
  if (typeof window === 'undefined') return false;

  const params = new URLSearchParams(window.location.search);
  if (!force && params.get('admin') === '1') {
    return false;
  }

  if (!force) {
    try {
      if (window.sessionStorage.getItem(SESSION_RECORDED_KEY) === '1') {
        return false;
      }
    } catch {
      // Continue if sessionStorage is restricted
    }
  }

  const now = new Date();
  const visitId = `visit_${now.getTime()}_${randomToken(8)}`;
  const utmSource = sanitizeShortText(params.get('utm_source'), 80, 'none');
  const utmMedium = sanitizeShortText(params.get('utm_medium'), 80, 'none');
  const utmCampaign = sanitizeShortText(params.get('utm_campaign'), 100, 'none');
  const referrerHost = parseReferrerHost(document.referrer || '');
  const source = classifyTrafficSource(referrerHost, utmSource);
  const rawLanding = `${window.location.pathname || '/'}${window.location.hash || ''}`;
  const landingPath = sanitizeShortText(rawLanding, 180, '/');
  const ua = navigator.userAgent || '';

  const payload = {
    id: visitId,
    dateKey: formatLocalDateKey(now),
    hour: Math.min(23, Math.max(0, now.getHours())),
    source,
    referrerHost,
    landingPath,
    utmSource,
    utmMedium,
    utmCampaign,
    deviceType: detectDeviceType(ua),
    browser: sanitizeShortText(detectBrowser(ua), 40, 'Other'),
    visitorHash: getOrCreateVisitorHash(),
    createdAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'visitLogs', visitId), payload);
    if (!force) {
      try {
        window.sessionStorage.setItem(SESSION_RECORDED_KEY, '1');
      } catch {
        // Ignore storage errors
      }
    }
    return true;
  } catch (error) {
    if (force) {
      handleFirestoreError(error, OperationType.CREATE, `visitLogs/${visitId}`);
    }
    return false;
  }
}

export async function fetchVisitLogs(maxRows = 500): Promise<VisitLogItem[]> {
  const path = 'visitLogs';
  try {
    const q = query(
      collection(db, path),
      orderBy('createdAt', 'desc'),
      limit(maxRows)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      const ts = data.createdAt as Timestamp | undefined;
      const createdAtMs = ts && typeof ts.toMillis === 'function' ? ts.toMillis() : Date.now();
      return {
        id: String(data.id || d.id),
        dateKey: String(data.dateKey || ''),
        hour: Number.isFinite(Number(data.hour)) ? Number(data.hour) : 0,
        source: (TRAFFIC_SOURCES.includes(data.source)
          ? data.source
          : '기타 외부 링크') as TrafficSource,
        referrerHost: String(data.referrerHost || 'direct'),
        landingPath: String(data.landingPath || '/'),
        utmSource: String(data.utmSource || 'none'),
        utmMedium: String(data.utmMedium || 'none'),
        utmCampaign: String(data.utmCampaign || 'none'),
        deviceType: (data.deviceType === 'mobile' || data.deviceType === 'tablet'
          ? data.deviceType
          : 'desktop') as DeviceType,
        browser: String(data.browser || 'Other'),
        visitorHash: String(data.visitorHash || ''),
        createdAtMs,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}
