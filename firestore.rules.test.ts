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

export const DIRTY_DOZEN_CASES: DirtyPayloadCase[] = [
  {
    name: '1. Unauthenticated Create',
    auth: null,
    operation: 'create',
    path: '/projects/evil-1',
    payload: { ...BASE_VALID_PROJECT, id: 'evil-1' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '2. Non-Admin Verified User Create',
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
    name: '4. Ghost Field / Shadow Update',
    auth: { uid: 'admin-uid-1', email: 'urimdesign7@gmail.com', email_verified: true },
    operation: 'create',
    path: '/projects/evil-4',
    payload: { ...BASE_VALID_PROJECT, id: 'evil-4', isSystemVerified: true },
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
    name: '6. Client Timestamp Tampering',
    auth: { uid: 'admin-uid-1', email: 'urimdesign7@gmail.com', email_verified: true },
    operation: 'create',
    path: '/projects/evil-6',
    payload: { ...BASE_VALID_PROJECT, id: 'evil-6', updatedAt: '1970-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '7. ID Poisoning',
    auth: { uid: 'admin-uid-1', email: 'urimdesign7@gmail.com', email_verified: true },
    operation: 'create',
    path: '/projects/invalid$id..evil',
    payload: { ...BASE_VALID_PROJECT, id: 'invalid$id..evil' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '8. Oversized Summary DoS',
    auth: { uid: 'admin-uid-1', email: 'urimdesign7@gmail.com', email_verified: true },
    operation: 'create',
    path: '/projects/evil-8',
    payload: { ...BASE_VALID_PROJECT, id: 'evil-8', summary: 'x'.repeat(1500) },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '9. Invalid Category Enum',
    auth: { uid: 'admin-uid-1', email: 'urimdesign7@gmail.com', email_verified: true },
    operation: 'create',
    path: '/projects/evil-9',
    payload: { ...BASE_VALID_PROJECT, id: 'evil-9', category: 'InvalidCategory' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '10. Unbounded Images Array',
    auth: { uid: 'admin-uid-1', email: 'urimdesign7@gmail.com', email_verified: true },
    operation: 'create',
    path: '/projects/evil-10',
    payload: {
      ...BASE_VALID_PROJECT,
      id: 'evil-10',
      images: Array.from({ length: 15 }, (_, i) => `/projects/${i}.png`),
    },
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
    name: '12. Admin Collection Enumeration',
    auth: { uid: 'user-99', email: 'attacker@gmail.com', email_verified: true },
    operation: 'list',
    path: '/admins',
    expected: 'PERMISSION_DENIED',
  },
];
