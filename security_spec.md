# Security Specification & Hardened Firestore Rules TDD

## 1. Data Invariants
1. **Default-Deny Catch-All**: Every undefined Firestore path is denied (`allow read, write: if false`).
2. **Public Portfolio Read / Admin-Only Write**: Visitors may read (`get`, `list`) `/projects/{projectId}` without PII exposure, while `create`, `update`, and `delete` are strictly restricted to verified administrators (`request.auth != null && request.auth.token.email_verified == true` AND either bootstrapped email `urimdesign7@gmail.com` or `/admins/$(request.auth.uid)` existence).
3. **Path ID Poisoning Guard**: Every single-document operation (`get`, `create`, `update`, `delete`) enforces `isValidId(docId)` (`^[a-zA-Z0-9_\-]+$`, max 128 chars).
4. **Strict Keys & Schema Validation (`isValidProject`, `isValidVisitLog`, `isValidProjectInquiry`)**: Incoming payloads must contain exact required fields and only allowed keys (`hasAll` + `hasOnly`), enforce `maxLength` and `pattern` bounds on all strings, bounded enums, and server-verified timestamps (`request.time`).
5. **Admin Allowlist Isolation**: `/admins/{userId}` cannot be read by non-admins and cannot be self-created/modified via client SDKs (preventing privilege escalation).
6. **Analytics Privacy & Immutability (`/visitLogs/{visitId}`)**: Public visitors may only `create` strictly bounded, PII-free `VisitLog` documents (`createdAt == request.time`, no IP/email/raw query strings). All `get`, `list`, and `delete` operations on `/visitLogs` are strictly restricted to verified admins (`isAdmin()`), and `update` is universally denied (`if false`).
7. **Client Inquiry PII Isolation & Workflow Integrity (`/projectInquiries/{inquiryId}`)**: Public visitors may `create` inquiries only with `status == '신규 접수'`, `adminMemo == ''`, no `updatedBy`, and server timestamps (`createdAt == request.time && updatedAt == request.time`). Because inquiries contain client PII (`name`, `email`, `organization`, `message`), `get`, `list`, `update`, and `delete` are strictly restricted to verified admins (`isAdmin()`). Admin updates cannot alter original client submission fields (`name`, `email`, `organization`, `message`, `createdAt`, `id`) and must record `updatedBy == request.auth.uid` and `updatedAt == request.time`.

## 2. "Dirty Dozen" Malicious Payloads (Must All Return PERMISSION_DENIED)
1. **Unauthenticated Project Create**: Anonymous user attempts `setDoc(/projects/evil, validPayload)`.
2. **Non-Admin Verified User Project Create**: Regular signed-in Google user (`attacker@gmail.com`, `email_verified: true`) attempts `setDoc(/projects/evil, validPayload)`.
3. **Unverified Admin Email Spoof**: User with `email: 'urimdesign7@gmail.com'` and `email_verified: false` attempts write.
4. **Ghost Field / Shadow Update**: Admin sends `{ ...validProject, isSystemVerified: true }` or visitor sends `{ ...validInquiry, isApproved: true }`.
5. **Identity Spoofing**: Admin sends `updatedBy: 'another-uid'` instead of `request.auth.uid`.
6. **Client Timestamp Tampering**: Visitor sends `createdAt: new Date(0)` on `/visitLogs` or `/projectInquiries` instead of `request.time`.
7. **ID Poisoning**: Attacker attempts `setDoc(/projectInquiries/invalid..slash$id, validInquiry)` or ID > 128 chars.
8. **Oversized Message / Referrer DoS**: Attacker sends `message` > 3000 chars on `/projectInquiries` or `referrerHost` > 160 chars on `/visitLogs`.
9. **Invalid Enum Injection**: Attacker sends `status: '해킹완료'` or `trackId: 'unknown'` on `/projectInquiries`, or `source: 'FakeSource'` on `/visitLogs`.
10. **Non-Admin Inquiry PII Snooping**: Unauthenticated or non-admin signed-in user attempts `getDocs(/projectInquiries)` or `getDoc(/projectInquiries/inq_1)`.
11. **Inquiry Initial Status Tampering**: Public visitor attempts `setDoc(/projectInquiries/inq_2, { ...validInquiry, status: '계약 · 진행' })` or injects `adminMemo`.
12. **Inquiry Client Record Tampering / Analytics Update Violation**: Even an admin attempts to overwrite original inquiry `email`/`message`/`createdAt` via `update`, or update immutable `/visitLogs`.
