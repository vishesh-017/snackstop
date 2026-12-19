import type {
  Order,
  OrderActor,
  OrderNotification,
  OrderStatus,
} from '../types/snackstop';

export const ORDER_PROGRESS_STEPS: {
  status: OrderStatus;
  shortTitle: string;
  studentMessage: string;
}[] = [
  {
    status: 'Order Placed',
    shortTitle: 'Order Placed',
    studentMessage: 'Your order has been successfully received.',
  },
  {
    status: 'Order Accepted',
    shortTitle: 'Accepted',
    studentMessage: 'The food van has accepted your order.',
  },
  {
    status: 'Preparing Food',
    shortTitle: 'Preparing',
    studentMessage: 'Your delicious food is being prepared.',
  },
  {
    status: 'Ready for Pickup',
    shortTitle: 'Ready for Pickup',
    studentMessage: 'Your order is ready! Head to the selected pickup location.',
  },
  {
    status: 'Picked Up',
    shortTitle: 'Picked Up',
    studentMessage: 'Your food has been handed over successfully.',
  },
  {
    status: 'Completed',
    shortTitle: 'Completed',
    studentMessage: 'Enjoy your meal! Thank you for ordering with SnackStop.',
  },
];

export const ALLOWED_STATUS_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  'Order Placed': ['Order Accepted', 'Order Rejected', 'Order Cancelled'],
  'Order Accepted': ['Preparing Food', 'Order Cancelled'],
  'Preparing Food': ['Ready for Pickup'],
  'Ready for Pickup': ['Picked Up'],
  'Picked Up': ['Completed'],
  Completed: [],
  'Order Rejected': [],
  'Order Cancelled': [],
};

export function isValidStatusTransition(
  currentStatus: OrderStatus,
  nextStatus: OrderStatus
): boolean {
  return ALLOWED_STATUS_TRANSITIONS[currentStatus]?.includes(nextStatus) ?? false;
}

export function getStatusTimestamp(
  order: Order,
  status: OrderStatus
): string | null {
  switch (status) {
    case 'Order Placed':
      return order.createdAt;
    case 'Order Accepted':
      return order.acceptedAt;
    case 'Preparing Food':
      return order.preparingAt;
    case 'Ready for Pickup':
      return order.readyAt;
    case 'Picked Up':
      return order.pickedUpAt;
    case 'Completed':
      return order.completedAt;
    case 'Order Rejected':
      return order.rejectedAt;
    case 'Order Cancelled':
      return order.cancelledAt;
    default:
      return null;
  }
}

export function formatOrderTimestamp(iso: string | null | undefined): string {
  if (!iso) return '';
  try {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return '';
    return date.toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

export function formatOrderDateTime(iso: string | null | undefined): string {
  if (!iso) return '';
  try {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return '';
    return date.toLocaleString([], {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

/**
 * Upgrade any Stage 2 persisted order record into the full Stage 3 Order shape cleanly.
 */
export function normalizeOrderRecord(raw: Partial<Order>): Order {
  const createdAt =
    typeof raw.createdAt === 'string'
      ? raw.createdAt
      : new Date().toISOString();
  const status = (raw.currentStatus ??
    raw.status ??
    'Order Placed') as OrderStatus;
  const orderId = String(raw.orderId ?? raw.id ?? 'SS-DEMO');
  const subtotal = Number(raw.subtotal ?? raw.totalAmount ?? 0);
  const totalAmount = Number(raw.totalAmount ?? subtotal);

  const rawStudentId = String(raw.studentId ?? 'NU-STU-101');
  const studentId =
    rawStudentId === 'student-nirma-demo' ? 'NU-STU-101' : rawStudentId;
  const studentLabel =
    raw.studentLabel && raw.studentLabel !== 'student-nirma-demo'
      ? raw.studentLabel
      : studentId === 'NU-STU-101'
        ? 'Aarav Mehta (NU-STU-101)'
        : undefined;

  return {
    ...(raw as Order),
    id: orderId,
    orderId,
    studentId,
    ...(studentLabel ? { studentLabel } : {}),
    pickupTime: String(raw.pickupTime ?? raw.pickupSlot?.label ?? 'ASAP'),
    subtotal,
    totalAmount,
    status,
    currentStatus: status,
    createdAt,
    acceptedAt: raw.acceptedAt ?? null,
    preparingAt: raw.preparingAt ?? null,
    readyAt: raw.readyAt ?? null,
    pickedUpAt: raw.pickedUpAt ?? null,
    completedAt: raw.completedAt ?? null,
    rejectedAt: raw.rejectedAt ?? null,
    cancelledAt: raw.cancelledAt ?? null,
    statusHistory:
      Array.isArray(raw.statusHistory) && raw.statusHistory.length > 0
        ? raw.statusHistory
        : [
            {
              previousStatus: null,
              newStatus: status,
              timestamp: createdAt,
              updatedBy: 'student',
              note: 'Order submitted via SnackStop checkout',
            },
          ],
    isDemo: true,
  };
}

export function transitionOrderStatus(params: {
  order: Order;
  nextStatus: OrderStatus;
  updatedBy: OrderActor;
  enteredPickupCode?: string;
  rejectionReason?: string;
}):
  | { ok: true; updatedOrder: Order }
  | { ok: false; error: string } {
  const { order, nextStatus, updatedBy, enteredPickupCode, rejectionReason } =
    params;

  const current = order.currentStatus;

  // Guard terminal states and duplicate pickup
  if (current === 'Order Rejected') {
    return {
      ok: false,
      error: 'Order has already been rejected and cannot be modified.',
    };
  }
  if (current === 'Order Cancelled') {
    return {
      ok: false,
      error: 'Order has been cancelled and cannot be modified.',
    };
  }
  if (current === 'Completed') {
    return {
      ok: false,
      error: 'Order is already completed.',
    };
  }
  if (nextStatus === 'Picked Up' && order.pickedUpAt) {
    return {
      ok: false,
      error: 'Pickup has already been confirmed for this order.',
    };
  }

  // Only operator can advance order preparation/acceptance/pickup/completion
  if (
    updatedBy !== 'operator' &&
    nextStatus !== 'Order Cancelled' &&
    nextStatus !== 'Order Placed'
  ) {
    return {
      ok: false,
      error: 'Only authorised food van operators can perform this status update.',
    };
  }

  if (!isValidStatusTransition(current, nextStatus)) {
    return {
      ok: false,
      error: `Invalid transition from "${current}" to "${nextStatus}". Stages cannot be skipped.`,
    };
  }

  // Pickup code verification gate when confirming pickup
  if (nextStatus === 'Picked Up') {
    const cleaned = (enteredPickupCode ?? '').trim().toUpperCase();
    const expected = order.pickupCode.trim().toUpperCase();
    if (!cleaned) {
      return {
        ok: false,
        error: 'Please enter the student pickup code before confirming pickup.',
      };
    }
    if (cleaned !== expected) {
      return {
        ok: false,
        error: `Incorrect pickup code "${cleaned}". Please verify the code with the student.`,
      };
    }
  }

  const now = new Date().toISOString();

  const updatedOrder: Order = {
    ...order,
    status: nextStatus,
    currentStatus: nextStatus,
    acceptedAt: nextStatus === 'Order Accepted' ? now : order.acceptedAt,
    preparingAt: nextStatus === 'Preparing Food' ? now : order.preparingAt,
    readyAt: nextStatus === 'Ready for Pickup' ? now : order.readyAt,
    pickedUpAt: nextStatus === 'Picked Up' ? now : order.pickedUpAt,
    completedAt: nextStatus === 'Completed' ? now : order.completedAt,
    rejectedAt: nextStatus === 'Order Rejected' ? now : order.rejectedAt,
    cancelledAt: nextStatus === 'Order Cancelled' ? now : order.cancelledAt,
    rejectionReason:
      nextStatus === 'Order Rejected'
        ? rejectionReason ?? order.rejectionReason
        : order.rejectionReason,
    statusHistory: [
      ...order.statusHistory,
      {
        previousStatus: current,
        newStatus: nextStatus,
        timestamp: now,
        updatedBy,
        note:
          nextStatus === 'Picked Up'
            ? `Pickup code ${order.pickupCode} verified`
            : nextStatus === 'Order Rejected' && rejectionReason
              ? rejectionReason
              : undefined,
      },
    ],
  };

  return { ok: true, updatedOrder };
}

export function buildStatusNotification(order: Order): OrderNotification {
  const map: Record<OrderStatus, { title: string; message: string }> = {
    'Order Placed': {
      title: `Order ${order.orderId} placed`,
      message: `Your order has been sent to ${order.vanName}.`,
    },
    'Order Accepted': {
      title: 'Order accepted!',
      message: `Your food van (${order.vanName}) has accepted your order!`,
    },
    'Preparing Food': {
      title: 'Preparing your food',
      message: `Your food is being prepared at ${order.vanName}.`,
    },
    'Ready for Pickup': {
      title: 'Ready for pickup!',
      message: `Your order is ready for pickup at ${order.pickupLocation.label}! Code: ${order.pickupCode}`,
    },
    'Picked Up': {
      title: 'Order picked up',
      message: 'Your food has been handed over.',
    },
    Completed: {
      title: 'Order completed',
      message: 'Order completed. Enjoy your meal!',
    },
    'Order Rejected': {
      title: 'Order could not be accepted',
      message: `${order.vanName} rejected order ${order.orderId}.`,
    },
    'Order Cancelled': {
      title: 'Order cancelled',
      message: `Order ${order.orderId} was cancelled.`,
    },
  };

  const copy = map[order.currentStatus];

  return {
    id: `notif-${order.orderId}-${order.currentStatus}-${Date.now()}`,
    audience: 'student',
    kind: 'order',
    orderId: order.orderId,
    vanId: order.vanId,
    vanName: order.vanName,
    status: order.currentStatus,
    title: copy.title,
    message: copy.message,
    createdAt: new Date().toISOString(),
    read: false,
  };
}

export function buildOperatorOrderNotification(
  order: Order
): OrderNotification {
  return {
    id: `notif-op-${order.orderId}-${Date.now()}`,
    audience: 'operator',
    kind: 'order',
    orderId: order.orderId,
    vanId: order.vanId,
    vanName: order.vanName,
    status: order.currentStatus,
    title: 'New order received',
    message: `Order ${order.orderId} (₹${order.totalAmount}) placed for pickup at ${order.pickupLocation.label}.`,
    createdAt: new Date().toISOString(),
    read: false,
  };
}

export function normalizeNotificationRecord(
  raw: Partial<OrderNotification>
): OrderNotification {
  return {
    ...(raw as OrderNotification),
    audience: raw.audience ?? 'student',
    kind: raw.kind ?? (raw.requestId ? 'call_request' : 'order'),
    read: Boolean(raw.read),
  };
}

export function getStatusBadgeStyle(status: OrderStatus): string {
  switch (status) {
    case 'Order Placed':
      return 'bg-amber-50 text-amber-700 border-amber-200';
    case 'Order Accepted':
      return 'bg-[#FFF8F2] text-[#FC8019] border-[#FC8019]/30';
    case 'Preparing Food':
      return 'bg-purple-50 text-[#6B21A8] border-purple-200';
    case 'Ready for Pickup':
      return 'bg-emerald-50 text-[#0F8A45] border-emerald-200';
    case 'Picked Up':
      return 'bg-neutral-100 text-[#242424] border-neutral-300';
    case 'Completed':
      return 'bg-emerald-600 text-white border-emerald-600';
    case 'Order Rejected':
    case 'Order Cancelled':
      return 'bg-red-50 text-red-700 border-red-200';
    default:
      return 'bg-neutral-100 text-neutral-700 border-neutral-200';
  }
}

export function isTodayIso(iso: string): boolean {
  try {
    const d = new Date(iso);
    const now = new Date();
    return (
      d.getFullYear() === now.getFullYear() &&
      d.getMonth() === now.getMonth() &&
      d.getDate() === now.getDate()
    );
  } catch {
    return false;
  }
}
