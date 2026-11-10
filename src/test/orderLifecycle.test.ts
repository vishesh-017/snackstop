import { describe, expect, it } from 'vitest';
import {
  CAMPUS_LOCATIONS,
  NEARBY_VANS,
  PICKUP_SLOTS,
  VAN_MENU_PRODUCTS,
} from '../data/snackstopData';
import { createOrderRecord } from '../utils/cartUtils';
import { transitionOrderStatus } from '../utils/orderLifecycle';
import {
  checkActionRateLimit,
  resetActionRateLimit,
} from '../utils/security';

function makeSampleOrder() {
  const van = NEARBY_VANS[0];
  const product = VAN_MENU_PRODUCTS.find((p) => p.vanId === van.id)!;
  return createOrderRecord({
    van,
    items: [
      {
        lineId: `${product.id}::default`,
        product,
        quantity: 2,
        selectedCustomisations: [],
        unitPrice: product.price,
        lineTotal: product.price * 2,
      },
    ],
    subtotal: product.price * 2,
    studentLocationLabel: CAMPUS_LOCATIONS[0].label,
    pickupLocation: {
      id: 'nirma-main-gate',
      label: 'Nirma University Main Gate',
      bayHint: 'Near Main Security Gate',
    },
    pickupSlot: PICKUP_SLOTS[0],
    paymentMethod: 'Pay at Pickup',
  });
}

describe('Order Lifecycle & Pickup Verification', () => {
  it('completes full valid lifecycle with matching pickup code', () => {
    const initial = makeSampleOrder();
    expect(initial.currentStatus).toBe('Order Placed');
    expect(initial.pickupCode).toMatch(/^[A-Z]\d{3}$/);

    const accepted = transitionOrderStatus({
      order: initial,
      nextStatus: 'Order Accepted',
      updatedBy: 'operator',
    });
    expect(accepted.ok).toBe(true);
    if (!accepted.ok) return;
    expect(accepted.updatedOrder.acceptedAt).toBeTruthy();

    const preparing = transitionOrderStatus({
      order: accepted.updatedOrder,
      nextStatus: 'Preparing Food',
      updatedBy: 'operator',
    });
    expect(preparing.ok).toBe(true);
    if (!preparing.ok) return;

    const ready = transitionOrderStatus({
      order: preparing.updatedOrder,
      nextStatus: 'Ready for Pickup',
      updatedBy: 'operator',
    });
    expect(ready.ok).toBe(true);
    if (!ready.ok) return;

    // Wrong code must fail
    const badCode = transitionOrderStatus({
      order: ready.updatedOrder,
      nextStatus: 'Picked Up',
      updatedBy: 'operator',
      enteredPickupCode: 'Z999',
    });
    expect(badCode.ok).toBe(false);

    // Correct code (case-insensitive) succeeds
    const pickedUp = transitionOrderStatus({
      order: ready.updatedOrder,
      nextStatus: 'Picked Up',
      updatedBy: 'operator',
      enteredPickupCode: initial.pickupCode.toLowerCase(),
    });
    expect(pickedUp.ok).toBe(true);
    if (!pickedUp.ok) return;

    // Duplicate pickup confirmation must fail
    const duplicatePickup = transitionOrderStatus({
      order: pickedUp.updatedOrder,
      nextStatus: 'Picked Up',
      updatedBy: 'operator',
      enteredPickupCode: initial.pickupCode,
    });
    expect(duplicatePickup.ok).toBe(false);

    const completed = transitionOrderStatus({
      order: pickedUp.updatedOrder,
      nextStatus: 'Completed',
      updatedBy: 'operator',
    });
    expect(completed.ok).toBe(true);
    if (!completed.ok) return;
    expect(completed.updatedOrder.statusHistory).toHaveLength(6);
  });

  it('blocks stage skipping and non-operator status tampering', () => {
    const order = makeSampleOrder();
    const skip = transitionOrderStatus({
      order,
      nextStatus: 'Ready for Pickup',
      updatedBy: 'operator',
    });
    expect(skip.ok).toBe(false);

    const studentAccept = transitionOrderStatus({
      order,
      nextStatus: 'Order Accepted',
      updatedBy: 'student',
    });
    expect(studentAccept.ok).toBe(false);
  });

  it('allows student cancellation before preparation and blocks rate-limited abuse', () => {
    const order = makeSampleOrder();
    const cancelled = transitionOrderStatus({
      order,
      nextStatus: 'Order Cancelled',
      updatedBy: 'student',
    });
    expect(cancelled.ok).toBe(true);

    const key = 'test-pickup-rl';
    resetActionRateLimit(key);
    for (let i = 0; i < 5; i += 1) {
      expect(checkActionRateLimit(key, 5, 30_000).allowed).toBe(true);
    }
    const blocked = checkActionRateLimit(key, 5, 30_000);
    expect(blocked.allowed).toBe(false);
    resetActionRateLimit(key);
  });
});
