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

export const BASE_VALID_INQUIRY = {
  id: 'inq_20261205_abc12345',
  trackId: 'plan',
  trackLabel: '기획 상담',
  recipient: 'urimdesign7+plan@gmail.com',
  scope: '사이트 리뉴얼 및 기획·설계',
  name: '홍길동',
  organization: '테스트 기관',
  email: 'hong@example.com',
  message: '홈페이지 리뉴얼 기획 및 구축 상담 요청드립니다.',
  status: '신규 접수',
  adminMemo: '',
  createdAt: '__SERVER_TIMESTAMP__',
  updatedAt: '__SERVER_TIMESTAMP__',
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
    name: '4. Ghost Field in ProjectInquiry Create',
    auth: null,
    operation: 'create',
    path: '/projectInquiries/inq_ghost_001',
    payload: { ...BASE_VALID_INQUIRY, id: 'inq_ghost_001', isApproved: true },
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
    name: '6. Client Timestamp Tampering on ProjectInquiry',
    auth: null,
    operation: 'create',
    path: '/projectInquiries/inq_ts_evil1',
    payload: { ...BASE_VALID_INQUIRY, id: 'inq_ts_evil1', createdAt: '1970-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '7. ID Poisoning on ProjectInquiry',
    auth: null,
    operation: 'create',
    path: '/projectInquiries/invalid$id..evil',
    payload: { ...BASE_VALID_INQUIRY, id: 'invalid$id..evil' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '8. Oversized Inquiry Message DoS',
    auth: null,
    operation: 'create',
    path: '/projectInquiries/inq_dos_0001',
    payload: { ...BASE_VALID_INQUIRY, id: 'inq_dos_0001', message: 'a'.repeat(3500) },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '9. Invalid Inquiry Status Enum',
    auth: null,
    operation: 'create',
    path: '/projectInquiries/inq_enum_001',
    payload: { ...BASE_VALID_INQUIRY, id: 'inq_enum_001', status: '해킹완료' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '10. Non-Admin ProjectInquiry PII List Snooping',
    auth: { uid: 'user-99', email: 'attacker@gmail.com', email_verified: true },
    operation: 'list',
    path: '/projectInquiries',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '11. Public Inquiry Initial Status Bypass Attempt',
    auth: null,
    operation: 'create',
    path: '/projectInquiries/inq_status_bypass',
    payload: { ...BASE_VALID_INQUIRY, id: 'inq_status_bypass', status: '계약 · 진행' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '12. Inquiry Original Client Field Tampering by Update',
    auth: { uid: 'admin-uid-1', email: 'urimdesign7@gmail.com', email_verified: true },
    operation: 'update',
    path: '/projectInquiries/inq_20261205_abc12345',
    payload: {
      ...BASE_VALID_INQUIRY,
      email: 'tampered@evil.com',
      updatedBy: 'admin-uid-1',
    },
    expected: 'PERMISSION_DENIED',
  },
];
