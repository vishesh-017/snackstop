import { describe, expect, it } from 'vitest';
import { INITIAL_USERS, NEARBY_VANS } from '../data/snackstopData';
import {
  assertAdminSession,
  assertOperatorCanAct,
  assertStudentCanOrder,
  createAuditLogEntry,
} from '../utils/adminRBAC';
import {
  generateSecurePickupCode,
  sanitizeText,
  validateImageUpload,
} from '../utils/security';

describe('Role-Based Access Control & Security Guards', () => {
  it('enforces admin session for administrative actions', () => {
    expect(assertAdminSession(null).ok).toBe(false);
    const valid = assertAdminSession({
      adminId: 'admin-super-01',
      name: 'Super Admin',
      email: 'admin@snackstop.demo',
      role: 'admin',
      loggedInAt: new Date().toISOString(),
    });
    expect(valid.ok).toBe(true);
    if (!valid.ok) return;

    const audit = createAuditLogEntry({
      admin: valid.admin,
      action: 'SUSPEND_STUDENT',
      entityType: 'student',
      entityId: 'student-1',
      reason: 'Policy test',
    });
    expect(audit.auditId).toMatch(/^AUD-/);
    expect(audit.reason).toBe('Policy test');
  });

  it('blocks suspended students and maintenance mode', () => {
    const activeStudent = INITIAL_USERS.find((u) => u.role === 'student')!;
    expect(assertStudentCanOrder(activeStudent, false).ok).toBe(true);
    expect(assertStudentCanOrder(activeStudent, true).ok).toBe(false);

    const suspendedStudent = { ...activeStudent, accountStatus: 'Suspended' as const };
    expect(assertStudentCanOrder(suspendedStudent, false).ok).toBe(false);
  });

  it('blocks suspended operators and suspended vans', () => {
    const op = INITIAL_USERS.find((u) => u.role === 'operator')!;
    const van = NEARBY_VANS[0];
    expect(assertOperatorCanAct(op, van).ok).toBe(true);
    expect(
      assertOperatorCanAct({ ...op, accountStatus: 'Suspended' }, van).ok
    ).toBe(false);
    expect(
      assertOperatorCanAct(op, { ...van, approvalStatus: 'Suspended' }).ok
    ).toBe(false);
  });

  it('validates file uploads, sanitises text, and produces valid pickup codes', () => {
    expect(sanitizeText('  <script>Veg Frankie</script>  ')).toBe(
      'scriptVeg Frankie/script'
    );
    expect(generateSecurePickupCode()).toMatch(/^[A-Z]\d{3}$/);

    const goodFile = new File(['abc'], 'dish.png', { type: 'image/png' });
    expect(validateImageUpload(goodFile).ok).toBe(true);

    const badType = new File(['abc'], 'hack.svg', { type: 'image/svg+xml' });
    expect(validateImageUpload(badType).ok).toBe(false);

    const oversized = new File([new Uint8Array(2 * 1024 * 1024 + 5)], 'big.jpg', {
      type: 'image/jpeg',
    });
    expect(validateImageUpload(oversized).ok).toBe(false);
  });
});
