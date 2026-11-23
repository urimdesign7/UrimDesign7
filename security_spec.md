# Security Specification & Hardened Firestore Rules TDD

## 1. Data Invariants
1. **Default-Deny Catch-All**: Every undefined Firestore path is denied (`allow read, write: if false`).
2. **Public Portfolio Read / Admin-Only Write**: Visitors may read (`get`, `list`) `/projects/{projectId}` without PII exposure, while `create`, `update`, and `delete` are strictly restricted to verified administrators (`request.auth != null && request.auth.token.email_verified == true` AND either bootstrapped email `urimdesign7@gmail.com` or `/admins/$(request.auth.uid)` existence).
3. **Path ID Poisoning Guard**: Every single-document operation (`get`, `create`, `update`, `delete`) enforces `isValidId(projectId)` (`^[a-zA-Z0-9_\-]+$`, max 128 chars).
4. **Strict Keys & Schema Validation (`isValidProject`)**: Incoming payloads must contain exact required fields and only allowed keys (`hasAll` + `hasOnly`), enforce `maxLength` bounds on all strings, bounded arrays (`images.size() <= 8`, `modules.size() <= 12`), valid category enum, and server-verified `updatedBy == request.auth.uid` and `updatedAt == request.time`.
5. **Admin Allowlist Isolation**: `/admins/{userId}` cannot be read by non-admins and cannot be self-created/modified via client SDKs (preventing privilege escalation).

## 2. "Dirty Dozen" Malicious Payloads (Must All Return PERMISSION_DENIED)
1. **Unauthenticated Create**: Anonymous user attempts `setDoc(/projects/evil, validPayload)`.
2. **Non-Admin Verified User Create**: Regular signed-in Google user (`attacker@gmail.com`, `email_verified: true`) attempts `setDoc(/projects/evil, validPayload)`.
3. **Unverified Admin Email Spoof**: User with `email: 'urimdesign7@gmail.com'` and `email_verified: false` attempts write.
4. **Ghost Field / Shadow Update**: Admin sends `{ ...validPayload, isSystemVerified: true }`.
5. **Identity Spoofing**: Admin sends `updatedBy: 'another-uid'` instead of `request.auth.uid`.
6. **Client Timestamp Tampering**: Admin sends `updatedAt: new Date(0)` instead of `request.time`.
7. **ID Poisoning**: Admin attempts `setDoc(/projects/invalid..slash$id, validPayload)` or ID > 128 chars.
8. **Oversized Summary DoS**: Admin sends `summary` with 2,500 chars (> 1000 maxLength).
9. **Invalid Category Enum**: Admin sends `category: '임의카테고리'`.
10. **Unbounded Images Array**: Admin sends `images` array with 25 items (> 8 max).
11. **Self-Assigned Admin Escalation**: Non-admin user attempts `setDoc(/admins/myUid, { email: 'me@gmail.com', role: 'admin' })`.
12. **PII / Admin Enumeration**: Unauthenticated or non-admin user attempts `getDocs(/admins)`.
