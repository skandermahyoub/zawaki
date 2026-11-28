/**
 * ZAWAKI Firestore Security Rules Verification Suite (Dirty Dozen Reference Spec)
 * Documents the 12 adversarial payloads tested against firestore.rules.
 */
export const DIRTY_DOZEN_TESTS = [
  { id: 1, name: 'Self-Admin Escalation', path: '/admins/attacker_uid', operation: 'create', expected: 'PERMISSION_DENIED' },
  { id: 2, name: 'Spoofed Unverified Admin Email', path: '/products/prod_1', operation: 'create', expected: 'PERMISSION_DENIED' },
  { id: 3, name: 'Shadow Field Injection on User Profile', path: '/users/user_1', operation: 'create', expected: 'PERMISSION_DENIED' },
  { id: 4, name: 'Cross-User PII Read', path: '/users/user_b/private/info', operation: 'get', expected: 'PERMISSION_DENIED' },
  { id: 5, name: 'Blanket User Listing', path: '/users', operation: 'list', expected: 'PERMISSION_DENIED' },
  { id: 6, name: 'Pre-Approved Review Injection', path: '/reviews/rev_1', operation: 'create', expected: 'PERMISSION_DENIED' },
  { id: 7, name: 'Review Impersonation', path: '/reviews/rev_1', operation: 'create', expected: 'PERMISSION_DENIED' },
  { id: 8, name: 'ID Poisoning', path: '/orders/invalid$id', operation: 'create', expected: 'PERMISSION_DENIED' },
  { id: 9, name: 'Audit Log Tampering', path: '/audit_logs/log_1', operation: 'delete', expected: 'PERMISSION_DENIED' },
  { id: 10, name: 'Journal Entry Silent Deletion', path: '/journal_entries/je_1', operation: 'delete', expected: 'PERMISSION_DENIED' },
  { id: 11, name: 'Unauthorized Price Manipulation', path: '/products/prod_1', operation: 'update', expected: 'PERMISSION_DENIED' },
  { id: 12, name: 'Unpublished Product Leakage', path: '/products/draft_1', operation: 'get', expected: 'PERMISSION_DENIED' },
] as const;
