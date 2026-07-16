import type {
  AdminAuditLog,
  AdminSession,
  AuditEntityType,
  CallRequest,
  Order,
  OrderNotification,
  Product,
  User,
  Van,
} from '../types/snackstop';
import { isTodayIso } from './orderLifecycle';

export function assertAdminSession(
  session: AdminSession | null
): { ok: true; admin: AdminSession } | { ok: false; error: string } {
  if (!session || session.role !== 'admin') {
    return {
      ok: false,
      error:
        'Unauthorised: Super Admin authentication is required for this operation.',
    };
  }
  return { ok: true, admin: session };
}

export function assertStudentCanOrder(
  student: User | undefined,
  maintenanceMode: boolean
): { ok: true } | { ok: false; error: string } {
  if (maintenanceMode) {
    return {
      ok: false,
      error:
        'SnackStop is currently in Maintenance Mode. New orders and van requests are temporarily paused.',
    };
  }
  if (student && student.accountStatus === 'Suspended') {
    return {
      ok: false,
      error:
        'Your student account is suspended. New ordering and Call the Van requests are restricted.',
    };
  }
  return { ok: true };
}

export function assertOperatorCanAct(
  operator: User | undefined,
  van: Van | undefined
): { ok: true } | { ok: false; error: string } {
  if (!operator) {
    return {
      ok: false,
      error: 'Operator profile not found.',
    };
  }
  if (operator.accountStatus !== 'Active') {
    return {
      ok: false,
      error: `Operator actions restricted: account status is "${operator.accountStatus}".`,
    };
  }
  if (
    van &&
    (van.approvalStatus === 'Suspended' || van.approvalStatus === 'Rejected')
  ) {
    return {
      ok: false,
      error: `Food van "${van.name}" is currently "${van.approvalStatus}". Actions are disabled.`,
    };
  }
  return { ok: true };
}

export function createAuditLogEntry(params: {
  admin: AdminSession;
  action: string;
  entityType: AuditEntityType;
  entityId: string;
  reason?: string;
  details?: string;
}): AdminAuditLog {
  const rand = Math.floor(1000 + Math.random() * 9000);
  return {
    auditId: `AUD-${Date.now().toString().slice(-4)}${rand}`,
    adminId: params.admin.adminId,
    adminEmail: params.admin.email,
    action: params.action,
    entityType: params.entityType,
    entityId: params.entityId,
    reason: params.reason?.trim() || undefined,
    details: params.details?.trim() || undefined,
    createdAt: new Date().toISOString(),
  };
}

export function buildAdminSystemNotification(params: {
  kind: OrderNotification['kind'];
  title: string;
  message: string;
  vanName?: string;
  vanId?: string;
  orderId?: string;
  requestId?: string;
  status?: string;
}): OrderNotification {
  return {
    id: `notif-adm-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
    audience: 'admin',
    kind: params.kind,
    orderId: params.orderId,
    requestId: params.requestId,
    vanId: params.vanId,
    vanName: params.vanName ?? 'Swiggy SnackStop',
    status: params.status ?? 'Alert',
    title: params.title,
    message: params.message,
    createdAt: new Date().toISOString(),
    read: false,
  };
}

export type AnalyticsDateFilter =
  | 'all'
  | 'today'
  | 'week'
  | 'month'
  | 'custom';

export function isWithinDateFilter(
  iso: string,
  filter: AnalyticsDateFilter,
  customStart?: string,
  customEnd?: string
): boolean {
  if (filter === 'all') return true;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return false;

  const now = new Date();
  if (filter === 'today') {
    return isTodayIso(iso);
  }
  if (filter === 'week') {
    const sevenDaysAgo = new Date(now);
    sevenDaysAgo.setDate(now.getDate() - 7);
    sevenDaysAgo.setHours(0, 0, 0, 0);
    return date >= sevenDaysAgo;
  }
  if (filter === 'month') {
    return (
      date.getFullYear() === now.getFullYear() &&
      date.getMonth() === now.getMonth()
    );
  }
  if (filter === 'custom') {
    const startOk = customStart
      ? date >= new Date(`${customStart}T00:00:00`)
      : true;
    const endOk = customEnd
      ? date <= new Date(`${customEnd}T23:59:59.999`)
      : true;
    return startOk && endOk;
  }
  return true;
}

/**
 * Payment collection helper:
 * - UPI (Demo) orders (unless rejected/cancelled) count as confirmed collected demo payment.
 * - Pay at Pickup / Cash at Pickup are ONLY treated as collected once Picked Up or Completed!
 */
export function isPaymentConfirmed(order: Order): boolean {
  if (
    order.currentStatus === 'Order Rejected' ||
    order.currentStatus === 'Order Cancelled'
  ) {
    return false;
  }
  if (order.paymentMethod === 'UPI (Demo)') {
    return true;
  }
  return (
    order.currentStatus === 'Picked Up' || order.currentStatus === 'Completed'
  );
}

export function computePlatformAnalytics(params: {
  orders: Order[];
  vans: Van[];
  users: User[];
  callRequests: CallRequest[];
  products: Product[];
}) {
  const { orders, vans, users } = params;
  const students = users.filter((u) => u.role === 'student');

  const nonTerminated = orders.filter(
    (o) =>
      o.currentStatus !== 'Order Rejected' &&
      o.currentStatus !== 'Order Cancelled'
  );

  const grossOrderValue = nonTerminated.reduce(
    (sum, o) => sum + o.totalAmount,
    0
  );
  const confirmedCollectedRevenue = nonTerminated
    .filter(isPaymentConfirmed)
    .reduce((sum, o) => sum + o.totalAmount, 0);
  const pendingPickupCollection = grossOrderValue - confirmedCollectedRevenue;

  const dailyOrders = orders.filter((o) => isWithinDateFilter(o.createdAt, 'today'));
  const weeklyOrders = orders.filter((o) => isWithinDateFilter(o.createdAt, 'week'));
  const monthlyOrders = orders.filter((o) =>
    isWithinDateFilter(o.createdAt, 'month')
  );

  const sumGross = (list: Order[]) =>
    list
      .filter(
        (o) =>
          o.currentStatus !== 'Order Rejected' &&
          o.currentStatus !== 'Order Cancelled'
      )
      .reduce((s, o) => s + o.totalAmount, 0);

  const vanBreakdown = vans.map((van) => {
    const vOrders = orders.filter((o) => o.vanId === van.id);
    const vValid = vOrders.filter(
      (o) =>
        o.currentStatus !== 'Order Rejected' &&
        o.currentStatus !== 'Order Cancelled'
    );
    const gross = vValid.reduce((s, o) => s + o.totalAmount, 0);
    const collected = vValid
      .filter(isPaymentConfirmed)
      .reduce((s, o) => s + o.totalAmount, 0);
    return {
      vanId: van.id,
      vanName: van.name,
      totalOrders: vOrders.length,
      validOrders: vValid.length,
      grossRevenue: gross,
      collectedRevenue: collected,
      averageOrderValue:
        vValid.length > 0 ? Math.round(gross / vValid.length) : 0,
    };
  });

  // Top ordered items
  const itemCounts = new Map<
    string,
    { name: string; vanName: string; quantity: number; revenue: number }
  >();
  for (const ord of nonTerminated) {
    for (const item of ord.items) {
      const existing = itemCounts.get(item.productName) ?? {
        name: item.productName,
        vanName: item.vanName,
        quantity: 0,
        revenue: 0,
      };
      existing.quantity += item.quantity;
      existing.revenue += item.lineTotal;
      itemCounts.set(item.productName, existing);
    }
  }
  const topOrderedItems = Array.from(itemCounts.values())
    .sort((a, b) => b.quantity - a.quantity)
    .slice(0, 6);

  // Student analytics
  const ordersByStudent = new Map<string, number>();
  for (const ord of orders) {
    ordersByStudent.set(
      ord.studentId,
      (ordersByStudent.get(ord.studentId) ?? 0) + 1
    );
  }
  const studentsWithOrders = Array.from(ordersByStudent.keys()).length;
  const repeatCustomers = Array.from(ordersByStudent.values()).filter(
    (count) => count > 1
  ).length;

  return {
    totalOrders: orders.length,
    dailyOrderVolume: dailyOrders.length,
    weeklyOrderVolume: weeklyOrders.length,
    monthlyOrderVolume: monthlyOrders.length,
    completedOrders: orders.filter((o) => o.currentStatus === 'Completed').length,
    cancelledOrders: orders.filter((o) => o.currentStatus === 'Order Cancelled')
      .length,
    rejectedOrders: orders.filter((o) => o.currentStatus === 'Order Rejected')
      .length,
    grossOrderValue,
    confirmedCollectedRevenue,
    pendingPickupCollection,
    dailyOrderValue: sumGross(dailyOrders),
    weeklyOrderValue: sumGross(weeklyOrders),
    monthlyOrderValue: sumGross(monthlyOrders),
    vanBreakdown: vanBreakdown.sort((a, b) => b.totalOrders - a.totalOrders),
    topOrderedItems,
    totalStudents: students.length,
    activeStudents: students.filter((s) => s.accountStatus === 'Active').length,
    studentsWithOrders,
    repeatCustomers,
  };
}
