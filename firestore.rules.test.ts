/**
 * Payload-First Security Rule Verification Suite ("Dirty Dozen")
 * Target rules: firestore.rules
 */
export interface DirtyPayloadCase {
  name: string;
  auth: { uid: string; email: string; email_verified: boolean } | null;
  operation: 'create' | 'update' | 'get' | 'list' | 'delete';
  path: string;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const BASE_VALID_PROJECT = {
  id: 'valid-proj-1',
  title: '테스트 프로젝트',
  client: '테스트 기관',
  tool: 'React · TypeScript',
  scope: '기획, 설계, 개발',
  category: '기업 · 커머스',
  summary: '정상적인 테스트 프로젝트 설명입니다.',
  images: ['/projects/proj_1_190a755b.png'],
  featured: false,
  sortOrder: 0,
  updatedBy: 'admin-uid-1',
  updatedAt: '__SERVER_TIMESTAMP__',
};

export const BASE_VALID_VISIT_LOG = {
  id: 'visit_20261205_abc12345',
  dateKey: '2026-12-05',
  hour: 18,
  source: '구글 검색',
  referrerHost: 'google.com',
  landingPath: '/',
  utmSource: 'none',
  utmMedium: 'none',
  utmCampaign: 'none',
  deviceType: 'desktop',
  browser: 'Chrome',
  visitorHash: 'vis_a1b2c3d4e5',
  createdAt: '__SERVER_TIMESTAMP__',
};

export const DIRTY_DOZEN_CASES: DirtyPayloadCase[] = [
  {
    name: '1. Unauthenticated Project Create',
    auth: null,
    operation: 'create',
    path: '/projects/evil-1',
    payload: { ...BASE_VALID_PROJECT, id: 'evil-1' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '2. Non-Admin Verified User Project Create',
    auth: { uid: 'user-99', email: 'attacker@gmail.com', email_verified: true },
    operation: 'create',
    path: '/projects/evil-2',
    payload: { ...BASE_VALID_PROJECT, id: 'evil-2', updatedBy: 'user-99' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '3. Unverified Admin Email Spoof',
    auth: { uid: 'spoof-1', email: 'urimdesign7@gmail.com', email_verified: false },
    operation: 'create',
    path: '/projects/evil-3',
    payload: { ...BASE_VALID_PROJECT, id: 'evil-3', updatedBy: 'spoof-1' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '4. Ghost Field in VisitLog Create',
    auth: null,
    operation: 'create',
    path: '/visitLogs/visit_ghost_001',
    payload: { ...BASE_VALID_VISIT_LOG, id: 'visit_ghost_001', isAdmin: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '5. Identity Spoofing in updatedBy',
    auth: { uid: 'admin-uid-1', email: 'urimdesign7@gmail.com', email_verified: true },
    operation: 'create',
    path: '/projects/evil-5',
    payload: { ...BASE_VALID_PROJECT, id: 'evil-5', updatedBy: 'other-uid' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '6. Client Timestamp Tampering on VisitLog',
    auth: null,
    operation: 'create',
    path: '/visitLogs/visit_ts_evil1',
    payload: { ...BASE_VALID_VISIT_LOG, id: 'visit_ts_evil1', createdAt: '1970-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '7. ID Poisoning on VisitLog',
    auth: null,
    operation: 'create',
    path: '/visitLogs/invalid$id..evil',
    payload: { ...BASE_VALID_VISIT_LOG, id: 'invalid$id..evil' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '8. Oversized ReferrerHost DoS',
    auth: null,
    operation: 'create',
    path: '/visitLogs/visit_dos_0001',
    payload: { ...BASE_VALID_VISIT_LOG, id: 'visit_dos_0001', referrerHost: 'a'.repeat(300) },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '9. Invalid Traffic Source Enum',
    auth: null,
    operation: 'create',
    path: '/visitLogs/visit_enum_001',
    payload: { ...BASE_VALID_VISIT_LOG, id: 'visit_enum_001', source: 'FakeSource' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '10. Non-Admin VisitLogs List Snooping',
    auth: { uid: 'user-99', email: 'attacker@gmail.com', email_verified: true },
    operation: 'list',
    path: '/visitLogs',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '11. Self-Assigned Admin Escalation',
    auth: { uid: 'user-99', email: 'attacker@gmail.com', email_verified: true },
    operation: 'create',
    path: '/admins/user-99',
    payload: { email: 'attacker@gmail.com', role: 'admin' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '12. VisitLog Update Immutability Violation',
    auth: { uid: 'admin-uid-1', email: 'urimdesign7@gmail.com', email_verified: true },
    operation: 'update',
    path: '/visitLogs/visit_20261205_abc12345',
    payload: { ...BASE_VALID_VISIT_LOG, source: '직접 유입' },
    expected: 'PERMISSION_DENIED',
  },
];
