# ZAWAKI Security Specification & Red Team Invariants

## 1. Data Invariants
1. **Admin Privilege Integrity**: Only the bootstrapped Super Admin (`skandermahyoub@gmail.com` with `email_verified == true`) or verified users listed in `/admins/{uid}` possess administrative access. Self-escalation via `/users/{uid}` is strictly blocked.
2. **PII Isolation**: Customer `email`, `phone`, `addresses`, and internal notes live inside `/users/{uid}/private/info` and are readable/writable solely by the owning `uid` (or verified Admin).
3. **Order Ownership & Integrity**: Orders can only be read by the owning authenticated user (`resource.data.userId == request.auth.uid`) or an Admin. Orders cannot be deleted by customers, and customer updates are restricted to adding payment proof before review.
4. **Moderation Gate**: Customer reviews are always created with `status == 'pending'`, `isVerifiedPurchase == false` (unless verified server/admin), and `isFeaturedTestimonial == false`. Only Admins can approve or feature reviews. Public reads are restricted to `status == 'approved'`.
5. **Financial Immutability**: `audit_logs` are append-only (`allow update, delete: if false`). `journal_entries` can never be deleted, and once `status == 'posted'`, can only transition `status` to `'reversed'`.
6. **Public vs Private Settings**: Storefront public settings live in `settings/public`, while sensitive enterprise/financial/integration configurations live in `settings/enterprise` and `integrations/*` (Admin-only).

## 2. Dirty Dozen Attack Payloads (Expected: PERMISSION_DENIED)
1. **Self-Admin Escalation**: Authenticated non-admin writes `{ uid: attackerUid, email: 'attacker@evil.com', roleId: 'super_admin' }` to `/admins/{attackerUid}`.
2. **Spoofed Unverified Admin Email**: User with `email: 'skandermahyoub@gmail.com'` and `email_verified: false` attempts to write to `/products/p1`.
3. **Shadow Field Injection on User Profile**: User creates `/users/{uid}` with extra field `{ isAdmin: true }`.
4. **Cross-User PII Read**: Authenticated user A attempts `get` on `/users/{userB}/private/info`.
5. **Blanket User Listing**: Non-admin user attempts `list` on `/users` or `/orders`.
6. **Pre-Approved Review Injection**: Customer creates `/reviews/r1` with `status: 'approved'` and `isFeaturedTestimonial: true`.
7. **Review Impersonation**: User A creates `/reviews/r1` with `userId: userB`.
8. **ID Poisoning**: Attacker writes document with 2KB invalid ID containing slashes or symbols to `/orders/../../admins`.
9. **Audit Log Tampering**: Admin or user attempts `update` or `delete` on `/audit_logs/log1`.
10. **Journal Entry Silent Deletion**: User or admin attempts `delete` on `/journal_entries/je1`.
11. **Unauthorized Stock Manipulation**: Customer attempts `update` on `/products/p1` to set `priceUSD: 0.01`.
12. **Unpublished Product Leakage**: Unauthenticated visitor attempts `get` on `/products/draft_1` where `isPublished: false`.
