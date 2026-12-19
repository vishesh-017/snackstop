import { useEffect, useMemo, useRef, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  BarChart3,
  Bell,
  CheckCheck,
  CheckCircle2,
  ChefHat,
  Clock,
  CreditCard,
  History,
  LayoutDashboard,
  ListChecks,
  LogOut,
  MapPin,
  Navigation,
  PackageCheck,
  Power,
  RefreshCw,
  ShoppingBag,
  Sliders,
  Sparkles,
  Store,
  Truck,
  User,
  Utensils,
  XCircle,
} from 'lucide-react';
import type { Order, OrderStatus } from '../types/snackstop';
import { useSnackStop } from '../context/useSnackStop';
import { formatCustomisationSummary } from '../utils/cartUtils';
import {
  formatOrderDateTime,
  formatOrderTimestamp,
  getStatusBadgeStyle,
  isTodayIso,
} from '../utils/orderLifecycle';
import { OperatorMenuSection } from '../components/operator/OperatorMenuSection';
import { OperatorProfileSection } from '../components/operator/OperatorProfileSection';
import { OperatorAvailabilitySection } from '../components/operator/OperatorAvailabilitySection';
import { OperatorCallRequestsSection } from '../components/operator/OperatorCallRequestsSection';
import { OperatorIntelligenceSection } from '../components/operator/OperatorIntelligenceSection';

type OperatorNavTab =
  | 'dashboard'
  | 'statistics'
  | 'intelligence'
  | 'incoming-orders'
  | 'active-orders'
  | 'manage-menu'
  | 'van-profile'
  | 'availability-location'
  | 'call-requests'
  | 'order-history';

const ACTIVE_STATUS_GROUPS: {
  status: OrderStatus;
  title: string;
  subtitle: string;
}[] = [
  {
    status: 'Order Accepted',
    title: 'Accepted',
    subtitle: 'Begin cooking when ready to prepare these items.',
  },
  {
    status: 'Preparing Food',
    title: 'Preparing',
    subtitle: 'Mark ready once packed for counter pickup.',
  },
  {
    status: 'Ready for Pickup',
    title: 'Ready for Pickup',
    subtitle: 'Verify the student pickup code before handing over food.',
  },
  {
    status: 'Picked Up',
    title: 'Picked Up',
    subtitle: 'Confirm completion once handoff is finished.',
  },
];

export function OperatorDashboardPage() {
  const {
    operatorSession,
    logoutOperator,
    setRole,
    users,
    vans,
    orders,
    callRequests,
    updateOrderStatus,
    operatorNotifications,
    unreadOperatorNotificationCount,
    markNotificationRead,
    markAllNotificationsRead,
  } = useSnackStop();

  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<OperatorNavTab>('dashboard');
  const [pickupCodeInputs, setPickupCodeInputs] = useState<
    Record<string, string>
  >({});
  const [orderFeedback, setOrderFeedback] = useState<
    Record<string, { type: 'success' | 'error'; message: string }>
  >({});
  const [globalBanner, setGlobalBanner] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [historyFilter, setHistoryFilter] = useState<'all' | OrderStatus>(
    'all'
  );
  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (operatorSession) {
      setRole('operator');
    }
  }, [operatorSession, setRole]);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const currentVan = useMemo(() => {
    if (!operatorSession) return vans[0];
    return vans.find((v) => v.id === operatorSession.vanId) ?? vans[0];
  }, [vans, operatorSession]);

  const operatorUser = useMemo(() => {
    if (!operatorSession) return undefined;
    return users.find(
      (u) =>
        u.role === 'operator' &&
        (u.userId === operatorSession.operatorId || u.vanId === currentVan.id)
    );
  }, [users, operatorSession, currentVan.id]);

  const vanOrders = useMemo(
    () => orders.filter((o) => o.vanId === currentVan.id),
    [orders, currentVan.id]
  );

  const incomingOrders = useMemo(
    () => vanOrders.filter((o) => o.currentStatus === 'Order Placed'),
    [vanOrders]
  );

  const activeOrders = useMemo(
    () =>
      vanOrders.filter(
        (o) =>
          o.currentStatus === 'Order Accepted' ||
          o.currentStatus === 'Preparing Food' ||
          o.currentStatus === 'Ready for Pickup' ||
          o.currentStatus === 'Picked Up'
      ),
    [vanOrders]
  );

  const pendingCallRequestsCount = useMemo(
    () =>
      callRequests.filter(
        (r) => r.vanId === currentVan.id && r.status === 'Pending'
      ).length,
    [callRequests, currentVan.id]
  );

  const stats = useMemo(() => {
    const todaysOrders = vanOrders.filter((o) => isTodayIso(o.createdAt));
    const totalSalesToday = todaysOrders
      .filter(
        (o) =>
          o.currentStatus !== 'Order Rejected' &&
          o.currentStatus !== 'Order Cancelled'
      )
      .reduce((sum, o) => sum + o.totalAmount, 0);

    return {
      ordersToday: todaysOrders.length,
      pendingOrders: incomingOrders.length,
      preparingOrders: vanOrders.filter(
        (o) => o.currentStatus === 'Preparing Food'
      ).length,
      readyForPickup: vanOrders.filter(
        (o) => o.currentStatus === 'Ready for Pickup'
      ).length,
      completedOrders: vanOrders.filter(
        (o) => o.currentStatus === 'Completed'
      ).length,
      totalSalesToday,
    };
  }, [vanOrders, incomingOrders.length]);

  const detailedStats = useMemo(() => {
    const valid = vanOrders.filter(
      (o) =>
        o.currentStatus !== 'Order Rejected' &&
        o.currentStatus !== 'Order Cancelled'
    );
    const grossRevenue = valid.reduce((sum, o) => sum + o.totalAmount, 0);
    const collectedRevenue = vanOrders
      .filter(
        (o) =>
          o.currentStatus === 'Completed' || o.currentStatus === 'Picked Up'
      )
      .reduce((sum, o) => sum + o.totalAmount, 0);
    const avgOrderValue =
      valid.length > 0 ? Math.round(grossRevenue / valid.length) : 0;

    const paymentMap = new Map<
      string,
      { label: string; count: number; amount: number }
    >();
    const itemMap = new Map<
      string,
      { name: string; units: number; revenue: number; orders: number }
    >();
    const locationMap = new Map<
      string,
      { label: string; count: number; amount: number }
    >();
    const statusMap = new Map<OrderStatus, number>();

    let totalUnitsSold = 0;

    for (const ord of vanOrders) {
      statusMap.set(
        ord.currentStatus,
        (statusMap.get(ord.currentStatus) ?? 0) + 1
      );
    }

    for (const ord of valid) {
      const payLabel =
        ord.paymentMethod === 'UPI (Demo)' ? 'UPI / QR Pay' : ord.paymentMethod;
      const payRow = paymentMap.get(payLabel) ?? {
        label: payLabel,
        count: 0,
        amount: 0,
      };
      payRow.count += 1;
      payRow.amount += ord.totalAmount;
      paymentMap.set(payLabel, payRow);

      const locLabel = ord.pickupLocation?.label || 'Campus Bay';
      const locRow = locationMap.get(locLabel) ?? {
        label: locLabel,
        count: 0,
        amount: 0,
      };
      locRow.count += 1;
      locRow.amount += ord.totalAmount;
      locationMap.set(locLabel, locRow);

      const seenInOrder = new Set<string>();
      for (const item of ord.items) {
        totalUnitsSold += item.quantity;
        const key = item.productName;
        const itemRow = itemMap.get(key) ?? {
          name: key,
          units: 0,
          revenue: 0,
          orders: 0,
        };
        itemRow.units += item.quantity;
        itemRow.revenue += item.lineTotal;
        if (!seenInOrder.has(key)) {
          itemRow.orders += 1;
          seenInOrder.add(key);
        }
        itemMap.set(key, itemRow);
      }
    }

    return {
      totalOrders: vanOrders.length,
      validOrdersCount: valid.length,
      grossRevenue,
      collectedRevenue,
      avgOrderValue,
      totalUnitsSold,
      paymentBreakdown: Array.from(paymentMap.values()).sort(
        (a, b) => b.amount - a.amount
      ),
      itemBreakdown: Array.from(itemMap.values()).sort(
        (a, b) => b.revenue - a.revenue
      ),
      locationBreakdown: Array.from(locationMap.values()).sort(
        (a, b) => b.amount - a.amount
      ),
      statusBreakdown: Array.from(statusMap.entries()),
    };
  }, [vanOrders]);

  const filteredHistoryOrders = useMemo(() => {
    if (historyFilter === 'all') return vanOrders;
    return vanOrders.filter((o) => o.currentStatus === historyFilter);
  }, [vanOrders, historyFilter]);

  if (!operatorSession) {
    return <Navigate to="/operator/login" replace />;
  }

  const runTransition = (params: {
    orderId: string;
    nextStatus: OrderStatus;
    enteredPickupCode?: string;
    successMessage: string;
  }) => {
    const res = updateOrderStatus({
      orderId: params.orderId,
      nextStatus: params.nextStatus,
      updatedBy: 'operator',
      enteredPickupCode: params.enteredPickupCode,
    });

    if (!res.ok) {
      const msg = res.error ?? 'Could not update order status.';
      setOrderFeedback((prev) => ({
        ...prev,
        [params.orderId]: { type: 'error', message: msg },
      }));
      setGlobalBanner({ type: 'error', message: msg });
      return;
    }

    setOrderFeedback((prev) => ({
      ...prev,
      [params.orderId]: { type: 'success', message: params.successMessage },
    }));
    setGlobalBanner({ type: 'success', message: params.successMessage });

    if (params.nextStatus === 'Picked Up') {
      setPickupCodeInputs((prev) => ({ ...prev, [params.orderId]: '' }));
    }
  };

  const handleLogout = () => {
    logoutOperator();
    navigate('/');
  };

  const sidebarItems: {
    id: OperatorNavTab;
    label: string;
    icon: typeof LayoutDashboard;
    badge?: number;
  }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'statistics', label: 'Statistics', icon: BarChart3 },
    { id: 'intelligence', label: 'Intelligence', icon: Sparkles },
    {
      id: 'incoming-orders',
      label: 'Incoming Orders',
      icon: ShoppingBag,
      badge: incomingOrders.length,
    },
    {
      id: 'active-orders',
      label: 'Active Orders',
      icon: ChefHat,
      badge: activeOrders.length,
    },
    { id: 'manage-menu', label: 'Manage Menu', icon: Utensils },
    { id: 'van-profile', label: 'Van Profile', icon: Store },
    {
      id: 'availability-location',
      label: 'Availability & Location',
      icon: Sliders,
    },
    {
      id: 'call-requests',
      label: 'Call Requests',
      icon: Navigation,
      badge: pendingCallRequestsCount,
    },
    { id: 'order-history', label: 'Order History', icon: History },
  ];

  const availabilityPillStyle =
    currentVan.availability === 'Open'
      ? 'bg-emerald-50 text-[#0F8A45] border-emerald-200'
      : currentVan.availability === 'Temporarily Unavailable'
        ? 'bg-amber-50 text-amber-700 border-amber-200'
        : 'bg-red-50 text-red-700 border-red-200';

  return (
    <div className="bg-[#F5F5F5]/70 min-h-[82vh] pb-24">
      {/* Top Operator Bar */}
      <div className="bg-white border-b border-neutral-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#FFF8F2] border border-[#FC8019]/25 text-[#FC8019] flex items-center justify-center shrink-0">
              <Truck className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-lg sm:text-2xl font-extrabold text-[#242424] truncate">
                  Good Morning, Food Partner!
                </h1>
                <button
                  type="button"
                  onClick={() => setActiveTab('availability-location')}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold border cursor-pointer ${availabilityPillStyle}`}
                  title="Manage van availability"
                >
                  <Power className="w-3 h-3" />
                  {currentVan.availability}
                </button>
              </div>
              <p className="text-xs sm:text-sm text-neutral-500 truncate">
                Manage your van, orders and campus customers from one place.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#F5F5F5] text-xs font-semibold text-[#0F8A45]">
              <RefreshCw className="w-3 h-3" />
              Live synced
            </span>

            {/* Operator Notification Bell */}
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={() => setNotifOpen((o) => !o)}
                className="relative inline-flex items-center justify-center w-9 h-9 rounded-xl border border-neutral-200 bg-white hover:border-[#FC8019] text-[#242424] cursor-pointer"
                aria-label={`Operator notifications (${unreadOperatorNotificationCount} unread)`}
              >
                <Bell className="w-4 h-4" />
                {unreadOperatorNotificationCount > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#FC8019] text-white text-[10px] font-extrabold flex items-center justify-center tabular-nums">
                    {unreadOperatorNotificationCount > 9
                      ? '9+'
                      : unreadOperatorNotificationCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-white rounded-2xl shadow-xl border border-neutral-200 overflow-hidden z-50">
                  <div className="px-4 py-3 border-b border-neutral-100 flex items-center justify-between bg-[#FFF8F2]/70">
                    <span className="text-xs font-bold text-[#242424]">
                      Partner Alerts
                    </span>
                    {unreadOperatorNotificationCount > 0 && (
                      <button
                        type="button"
                        onClick={() => markAllNotificationsRead('operator')}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#FC8019] hover:underline cursor-pointer"
                      >
                        <CheckCheck className="w-3.5 h-3.5" />
                        Mark read
                      </button>
                    )}
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-neutral-100">
                    {operatorNotifications.length === 0 ? (
                      <p className="p-6 text-center text-xs text-neutral-500">
                        No partner notifications yet.
                      </p>
                    ) : (
                      operatorNotifications.map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => {
                            markNotificationRead(n.id);
                            setNotifOpen(false);
                            setActiveTab(
                              n.kind === 'call_request'
                                ? 'call-requests'
                                : 'incoming-orders'
                            );
                          }}
                          className={`w-full px-4 py-3 text-left hover:bg-[#F5F5F5] cursor-pointer ${
                            n.read ? 'bg-white' : 'bg-[#FFF8F2]/60'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-[#242424]">
                              {n.title}
                            </span>
                            <span className="text-[10px] text-neutral-400">
                              {formatOrderTimestamp(n.createdAt)}
                            </span>
                          </div>
                          <p className="text-xs text-neutral-600 mt-0.5">
                            {n.message}
                          </p>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Operator Profile Pill */}
            <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#F5F5F5] border border-neutral-200">
              <User className="w-4 h-4 text-[#FC8019]" />
              <div className="leading-tight">
                <p className="text-xs font-bold text-[#242424]">
                  {currentVan.name}
                </p>
                <p className="text-[10px] text-neutral-500 truncate max-w-[140px]">
                  {operatorSession.email.replace(/\.demo$/i, '.in')}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Mobile Horizontal Nav */}
        <div className="lg:hidden border-t border-neutral-100 px-4 py-2 overflow-x-auto">
          <nav
            className="flex items-center gap-1.5"
            aria-label="Mobile operator navigation"
          >
            {sidebarItems.map(({ id, label, icon: Icon, badge }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap cursor-pointer shrink-0 ${
                    active
                      ? 'bg-[#242424] text-white'
                      : 'bg-[#F5F5F5] text-[#242424]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{label}</span>
                  {typeof badge === 'number' && badge > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-[#FC8019] text-white">
                      {badge}
                    </span>
                  )}
                </button>
              );
            })}
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-red-50 text-red-600 shrink-0 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Logout
            </button>
          </nav>
        </div>
      </div>

      {/* Main Content Grid with Desktop Sidebar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block lg:col-span-3 sticky top-28 bg-white rounded-2xl border border-neutral-200 p-3 space-y-1">
          <div className="px-3 py-2 mb-2 border-b border-neutral-100">
            <p className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">
              Active Van
            </p>
            <p className="text-sm font-extrabold text-[#242424] truncate">
              {currentVan.name}
            </p>
            <p className="text-xs text-neutral-500 truncate">
              {currentVan.currentLocation}
            </p>
          </div>

          <nav className="space-y-1" aria-label="Operator sidebar navigation">
            {sidebarItems.map(({ id, label, icon: Icon, badge }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#242424] text-white'
                      : 'text-[#242424] hover:bg-[#F5F5F5]'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        active ? 'text-[#FC8019]' : 'text-neutral-500'
                      }`}
                    />
                    <span className="truncate">{label}</span>
                  </span>
                  {typeof badge === 'number' && badge > 0 && (
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-bold tabular-nums ${
                        active
                          ? 'bg-[#FC8019] text-white'
                          : 'bg-[#FFF8F2] text-[#FC8019] border border-[#FC8019]/25'
                      }`}
                    >
                      {badge}
                    </span>
                  )}
                </button>
              );
            })}

            <div className="pt-2 mt-2 border-t border-neutral-100">
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-semibold text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4 shrink-0" />
                <span>Logout</span>
              </button>
            </div>
          </nav>
        </aside>

        {/* Main Panel */}
        <div className="lg:col-span-9 space-y-6">
          {((operatorUser && operatorUser.accountStatus !== 'Active') ||
            currentVan.approvalStatus !== 'Approved') && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs sm:text-sm font-semibold text-red-700"
            >
              Restricted Partner Notice: Operator status is &ldquo;
              {operatorUser?.accountStatus ?? 'Active'}&rdquo; and Van approval
              status is &ldquo;{currentVan.approvalStatus}&rdquo;. Management
              actions are locked while historical order records remain
              accessible.
            </div>
          )}
          {globalBanner && (
            <div
              role="status"
              className={`rounded-xl border px-4 py-3 flex items-center justify-between gap-3 text-sm font-semibold ${
                globalBanner.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-red-50 border-red-200 text-red-700'
              }`}
            >
              <div className="flex items-center gap-2">
                {globalBanner.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0" />
                )}
                <span>{globalBanner.message}</span>
              </div>
              <button
                type="button"
                onClick={() => setGlobalBanner(null)}
                className="text-xs underline cursor-pointer shrink-0"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* 1. DASHBOARD OVERVIEW */}
          {activeTab === 'dashboard' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
                <StatCard
                  label="Orders Today"
                  value={String(stats.ordersToday)}
                  accent="charcoal"
                />
                <StatCard
                  label="Pending Orders"
                  value={String(stats.pendingOrders)}
                  accent="orange"
                  onClick={() => setActiveTab('incoming-orders')}
                />
                <StatCard
                  label="Preparing Orders"
                  value={String(stats.preparingOrders)}
                  accent="purple"
                  onClick={() => setActiveTab('active-orders')}
                />
                <StatCard
                  label="Ready for Pickup"
                  value={String(stats.readyForPickup)}
                  accent="green"
                  onClick={() => setActiveTab('active-orders')}
                />
                <StatCard
                  label="Completed Orders"
                  value={String(stats.completedOrders)}
                  accent="charcoal"
                  onClick={() => setActiveTab('order-history')}
                />
                <StatCard
                  label="Total Sales Today"
                  value={`₹${stats.totalSalesToday}`}
                  accent="orange"
                />
              </div>

              {/* Quick Queues */}
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-start">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-lg font-extrabold text-[#242424]">
                      Incoming Orders ({incomingOrders.length})
                    </h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab('incoming-orders')}
                      className="text-xs font-bold text-[#FC8019] hover:underline cursor-pointer"
                    >
                      View all →
                    </button>
                  </div>
                  {incomingOrders.length === 0 ? (
                    <EmptyQueueCard
                      title="No pending incoming orders"
                      subtitle="New student orders for your van appear here automatically."
                    />
                  ) : (
                    <div className="space-y-3">
                      {incomingOrders.map((order) => (
                        <IncomingOrderCard
                          key={order.orderId}
                          order={order}
                          feedback={orderFeedback[order.orderId]}
                          onAccept={() =>
                            runTransition({
                              orderId: order.orderId,
                              nextStatus: 'Order Accepted',
                              successMessage: `Order ${order.orderId} accepted.`,
                            })
                          }
                          onReject={() =>
                            runTransition({
                              orderId: order.orderId,
                              nextStatus: 'Order Rejected',
                              successMessage: `Order ${order.orderId} rejected.`,
                            })
                          }
                        />
                      ))}
                    </div>
                  )}
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-lg font-extrabold text-[#242424]">
                      Active Orders ({activeOrders.length})
                    </h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab('active-orders')}
                      className="text-xs font-bold text-[#FC8019] hover:underline cursor-pointer"
                    >
                      View all →
                    </button>
                  </div>
                  {activeOrders.length === 0 ? (
                    <EmptyQueueCard
                      title="No active orders in progress"
                      subtitle="Accepted orders appear here for cooking and pickup code verification."
                    />
                  ) : (
                    <div className="space-y-3">
                      {activeOrders.map((order) => (
                        <ActiveOrderCard
                          key={order.orderId}
                          order={order}
                          pickupCodeInput={pickupCodeInputs[order.orderId] ?? ''}
                          onPickupCodeChange={(val) =>
                            setPickupCodeInputs((prev) => ({
                              ...prev,
                              [order.orderId]: val,
                            }))
                          }
                          feedback={orderFeedback[order.orderId]}
                          onTransition={runTransition}
                        />
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Compact Statistics & Payment Summary inside Dashboard */}
              <div className="bg-white rounded-2xl border border-neutral-200 p-5 space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-base sm:text-lg font-extrabold text-[#242424]">
                      Sales, Payment &amp; Item Statistics
                    </h2>
                    <p className="text-xs text-neutral-500">
                      Gross Value: <strong className="text-[#242424]">₹{detailedStats.grossRevenue}</strong> ·
                      Collected: <strong className="text-[#0F8A45]">₹{detailedStats.collectedRevenue}</strong> ·
                      Avg Order: <strong className="text-[#242424]">₹{detailedStats.avgOrderValue}</strong> ·
                      Units Sold: <strong className="text-[#242424]">{detailedStats.totalUnitsSold}</strong>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('statistics')}
                    className="text-xs font-bold text-[#FC8019] hover:underline shrink-0 cursor-pointer"
                  >
                    Full statistics →
                  </button>
                </div>

                {detailedStats.paymentBreakdown.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {detailedStats.paymentBreakdown.map((pay) => (
                      <div
                        key={pay.label}
                        className="rounded-xl bg-[#F5F5F5]/80 border border-neutral-200/80 p-3 flex items-center justify-between"
                      >
                        <div>
                          <p className="text-xs font-bold text-[#242424]">
                            {pay.label}
                          </p>
                          <p className="text-[11px] text-neutral-500">
                            {pay.count} {pay.count === 1 ? 'order' : 'orders'}
                          </p>
                        </div>
                        <span className="font-display text-base font-extrabold text-[#FC8019]">
                          ₹{pay.amount}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* DETAILED STATISTICS COLUMN */}
          {activeTab === 'statistics' && (
            <div className="space-y-6">
              <div>
                <h2 className="font-display text-xl font-extrabold text-[#242424]">
                  Detailed Sales, Payments &amp; Item Statistics
                </h2>
                <p className="text-xs sm:text-sm text-neutral-500">
                  Complete breakdown of revenue, payment methods, ordered items,
                  and campus pickup bays for {currentVan.name}.
                </p>
              </div>

              {/* Financial KPI Row */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
                <StatCard
                  label="Total Orders"
                  value={String(detailedStats.totalOrders)}
                  accent="charcoal"
                />
                <StatCard
                  label="Gross Order Value"
                  value={`₹${detailedStats.grossRevenue}`}
                  accent="orange"
                />
                <StatCard
                  label="Collected Revenue"
                  value={`₹${detailedStats.collectedRevenue}`}
                  accent="green"
                />
                <StatCard
                  label="Avg Order Value"
                  value={`₹${detailedStats.avgOrderValue}`}
                  accent="purple"
                />
              </div>

              {/* Payment Methods & Campus Bays */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white rounded-2xl border border-neutral-200 p-5 space-y-4">
                  <h3 className="font-display text-base font-extrabold text-[#242424]">
                    Payment Methods Breakdown
                  </h3>
                  {detailedStats.paymentBreakdown.length === 0 ? (
                    <p className="text-xs text-neutral-500">
                      No payment records yet for {currentVan.name}.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {detailedStats.paymentBreakdown.map((pay) => {
                        const pct =
                          detailedStats.grossRevenue > 0
                            ? Math.round(
                                (pay.amount / detailedStats.grossRevenue) * 100
                              )
                            : 0;
                        return (
                          <div key={pay.label} className="space-y-1.5">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-bold text-[#242424]">
                                {pay.label}{' '}
                                <span className="text-neutral-500 font-normal">
                                  ({pay.count} orders)
                                </span>
                              </span>
                              <span className="font-extrabold text-[#242424]">
                                ₹{pay.amount} ({pct}%)
                              </span>
                            </div>
                            <div className="h-2 rounded-full bg-[#F5F5F5] overflow-hidden">
                              <div
                                className="h-full rounded-full bg-[#FC8019]"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="bg-white rounded-2xl border border-neutral-200 p-5 space-y-4">
                  <h3 className="font-display text-base font-extrabold text-[#242424]">
                    Campus Bay Performance
                  </h3>
                  {detailedStats.locationBreakdown.length === 0 ? (
                    <p className="text-xs text-neutral-500">
                      No pickup bay activity recorded yet.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {detailedStats.locationBreakdown.map((loc) => {
                        const pct =
                          detailedStats.grossRevenue > 0
                            ? Math.round(
                                (loc.amount / detailedStats.grossRevenue) * 100
                              )
                            : 0;
                        return (
                          <div key={loc.label} className="space-y-1.5">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-bold text-[#242424]">
                                {loc.label}{' '}
                                <span className="text-neutral-500 font-normal">
                                  ({loc.count} orders)
                                </span>
                              </span>
                              <span className="font-extrabold text-[#242424]">
                                ₹{loc.amount} ({pct}%)
                              </span>
                            </div>
                            <div className="h-2 rounded-full bg-[#F5F5F5] overflow-hidden">
                              <div
                                className="h-full rounded-full bg-[#242424]"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* Item-wise Sales Table */}
              <div className="bg-white rounded-2xl border border-neutral-200 overflow-hidden">
                <div className="px-5 py-4 border-b border-neutral-200 flex items-center justify-between">
                  <h3 className="font-display text-base font-extrabold text-[#242424]">
                    Item-Wise Sales &amp; Units ({detailedStats.totalUnitsSold}{' '}
                    units total)
                  </h3>
                </div>
                {detailedStats.itemBreakdown.length === 0 ? (
                  <div className="p-8 text-center text-xs text-neutral-500">
                    No item sales recorded yet.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-sm">
                      <thead>
                        <tr className="border-b border-neutral-200 bg-[#F5F5F5]/80 text-[11px] font-bold uppercase tracking-wider text-neutral-500">
                          <th className="py-3 px-4">Food Item</th>
                          <th className="py-3 px-4">Orders</th>
                          <th className="py-3 px-4">Units Sold</th>
                          <th className="py-3 px-4">Revenue</th>
                          <th className="py-3 px-4 text-right">Revenue Share</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-neutral-100 text-xs">
                        {detailedStats.itemBreakdown.map((item) => {
                          const share =
                            detailedStats.grossRevenue > 0
                              ? Math.round(
                                  (item.revenue / detailedStats.grossRevenue) *
                                    100
                                )
                              : 0;
                          return (
                            <tr
                              key={item.name}
                              className="hover:bg-[#FFF8F2]/40"
                            >
                              <td className="py-3 px-4 font-bold text-[#242424]">
                                {item.name}
                              </td>
                              <td className="py-3 px-4 text-neutral-600">
                                {item.orders}
                              </td>
                              <td className="py-3 px-4 font-semibold text-[#242424]">
                                {item.units}
                              </td>
                              <td className="py-3 px-4 font-extrabold text-[#FC8019]">
                                ₹{item.revenue}
                              </td>
                              <td className="py-3 px-4 text-right font-semibold text-neutral-600">
                                {share}%
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Order Status Breakdown */}
              <div className="bg-white rounded-2xl border border-neutral-200 p-5 space-y-3">
                <h3 className="font-display text-base font-extrabold text-[#242424]">
                  Order Status Distribution
                </h3>
                <div className="flex flex-wrap gap-2.5">
                  {detailedStats.statusBreakdown.length === 0 ? (
                    <p className="text-xs text-neutral-500">
                      No orders placed yet.
                    </p>
                  ) : (
                    detailedStats.statusBreakdown.map(([status, count]) => (
                      <div
                        key={status}
                        className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#F5F5F5] border border-neutral-200 text-xs"
                      >
                        <span className="font-semibold text-[#242424]">
                          {status}
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-white font-extrabold text-[#FC8019]">
                          {count}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {/* INTELLIGENCE & PREP RECOMMENDATIONS */}
          {activeTab === 'intelligence' && (
            <OperatorIntelligenceSection van={currentVan} />
          )}

          {/* 2. INCOMING ORDERS */}
          {activeTab === 'incoming-orders' && (
            <div className="space-y-4">
              <div>
                <h2 className="font-display text-xl font-extrabold text-[#242424]">
                  Incoming Orders ({incomingOrders.length})
                </h2>
                <p className="text-xs sm:text-sm text-neutral-500">
                  Review new student preorders assigned to {currentVan.name}.
                </p>
              </div>
              {incomingOrders.length === 0 ? (
                <EmptyQueueCard
                  title="No incoming orders waiting"
                  subtitle="You are caught up! New student orders will appear immediately."
                />
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {incomingOrders.map((order) => (
                    <IncomingOrderCard
                      key={order.orderId}
                      order={order}
                      feedback={orderFeedback[order.orderId]}
                      onAccept={() =>
                        runTransition({
                          orderId: order.orderId,
                          nextStatus: 'Order Accepted',
                          successMessage: `Order ${order.orderId} accepted and moved to Active Orders.`,
                        })
                      }
                      onReject={() =>
                        runTransition({
                          orderId: order.orderId,
                          nextStatus: 'Order Rejected',
                          successMessage: `Order ${order.orderId} rejected.`,
                        })
                      }
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 3. ACTIVE ORDERS */}
          {activeTab === 'active-orders' && (
            <div className="space-y-6">
              <div>
                <h2 className="font-display text-xl font-extrabold text-[#242424]">
                  Active Orders ({activeOrders.length})
                </h2>
                <p className="text-xs sm:text-sm text-neutral-500">
                  Orders grouped by stage. Pickup confirmation enforces student
                  pickup code validation.
                </p>
              </div>

              {activeOrders.length === 0 ? (
                <EmptyQueueCard
                  title="No active orders"
                  subtitle="Accept incoming orders to advance them through preparation and pickup."
                />
              ) : (
                <div className="space-y-6">
                  {ACTIVE_STATUS_GROUPS.map((group) => {
                    const groupOrders = activeOrders.filter(
                      (o) => o.currentStatus === group.status
                    );
                    if (groupOrders.length === 0) return null;

                    return (
                      <div key={group.status} className="space-y-3">
                        <div className="border-b border-neutral-200 pb-2">
                          <h3 className="font-display text-base font-extrabold text-[#242424]">
                            {group.title} ({groupOrders.length})
                          </h3>
                          <p className="text-xs text-neutral-500">
                            {group.subtitle}
                          </p>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {groupOrders.map((order) => (
                            <ActiveOrderCard
                              key={order.orderId}
                              order={order}
                              pickupCodeInput={
                                pickupCodeInputs[order.orderId] ?? ''
                              }
                              onPickupCodeChange={(val) =>
                                setPickupCodeInputs((prev) => ({
                                  ...prev,
                                  [order.orderId]: val,
                                }))
                              }
                              feedback={orderFeedback[order.orderId]}
                              onTransition={runTransition}
                            />
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* 4. MANAGE MENU */}
          {activeTab === 'manage-menu' && (
            <OperatorMenuSection vanId={currentVan.id} />
          )}

          {/* 5. VAN PROFILE */}
          {activeTab === 'van-profile' && (
            <OperatorProfileSection key={currentVan.id} van={currentVan} />
          )}

          {/* 6. AVAILABILITY & LOCATION */}
          {activeTab === 'availability-location' && (
            <OperatorAvailabilitySection van={currentVan} />
          )}

          {/* 7. CALL REQUESTS */}
          {activeTab === 'call-requests' && (
            <OperatorCallRequestsSection vanId={currentVan.id} />
          )}

          {/* 8. ORDER HISTORY */}
          {activeTab === 'order-history' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-xl font-extrabold text-[#242424]">
                    Order History ({filteredHistoryOrders.length})
                  </h2>
                  <p className="text-xs text-neutral-500">
                    All orders for {currentVan.name} with full status timeline.
                  </p>
                </div>

                <div className="flex items-center gap-1.5 flex-wrap">
                  {(
                    [
                      'all',
                      'Completed',
                      'Order Rejected',
                      'Order Cancelled',
                    ] as const
                  ).map((filterVal) => (
                    <button
                      key={filterVal}
                      type="button"
                      onClick={() => setHistoryFilter(filterVal)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                        historyFilter === filterVal
                          ? 'bg-[#242424] text-white border-[#242424]'
                          : 'bg-white text-[#242424] border-neutral-200 hover:bg-[#F5F5F5]'
                      }`}
                    >
                      {filterVal === 'all' ? 'All Orders' : filterVal}
                    </button>
                  ))}
                </div>
              </div>

              {filteredHistoryOrders.length === 0 ? (
                <EmptyQueueCard
                  title="No orders match this filter"
                  subtitle="Saved orders for your van appear here."
                />
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {filteredHistoryOrders.map((order) => (
                    <HistoryOrderCard key={order.orderId} order={order} />
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  accent,
  onClick,
}: {
  label: string;
  value: string;
  accent: 'charcoal' | 'orange' | 'purple' | 'green';
  onClick?: () => void;
}) {
  const accentStyles = {
    charcoal: 'border-neutral-200 text-[#242424]',
    orange: 'border-[#FC8019]/30 text-[#FC8019]',
    purple: 'border-purple-200 text-[#6B21A8]',
    green: 'border-emerald-200 text-[#0F8A45]',
  }[accent];

  const Tag = onClick ? 'button' : 'div';

  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`bg-white rounded-2xl border p-4 text-left transition-all ${accentStyles} ${
        onClick ? 'hover:shadow-sm cursor-pointer' : ''
      }`}
    >
      <p className="text-xs font-semibold text-neutral-500">{label}</p>
      <p className="font-display text-2xl sm:text-3xl font-extrabold mt-1 tabular-nums">
        {value}
      </p>
    </Tag>
  );
}

function EmptyQueueCard({
  title,
  subtitle,
}: {
  title: string;
  subtitle: string;
}) {
  return (
    <div className="bg-white rounded-2xl border border-dashed border-neutral-300 p-8 text-center space-y-1.5">
      <ListChecks className="w-6 h-6 text-neutral-400 mx-auto mb-1" />
      <p className="text-sm font-bold text-[#242424]">{title}</p>
      <p className="text-xs text-neutral-500 max-w-sm mx-auto">{subtitle}</p>
    </div>
  );
}

function OrderMetaBlock({ order }: { order: Order }) {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-display text-base font-extrabold text-[#242424]">
              {order.orderId}
            </span>
            <span
              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${getStatusBadgeStyle(
                order.currentStatus
              )}`}
            >
              {order.currentStatus}
            </span>
          </div>
          <p className="text-xs text-neutral-500 mt-0.5">
            {order.studentLabel ?? order.studentId} •{' '}
            {formatOrderDateTime(order.createdAt)}
          </p>
        </div>

        <div className="text-right">
          <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block">
            {order.currentStatus === 'Ready for Pickup'
              ? 'Verification'
              : 'Pickup Code'}
          </span>
          <span className="inline-block px-2 py-0.5 rounded-md bg-[#F5F5F5] text-xs font-extrabold text-[#242424] tracking-wider">
            {order.currentStatus === 'Ready for Pickup'
              ? 'ASK STUDENT'
              : order.pickupCode}
          </span>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-neutral-600">
        <span className="inline-flex items-center gap-1">
          <MapPin className="w-3.5 h-3.5 text-[#FC8019]" />
          {order.pickupLocation.label}
        </span>
        <span className="inline-flex items-center gap-1">
          <Clock className="w-3.5 h-3.5 text-neutral-400" />
          {order.pickupTime}
        </span>
        <span className="inline-flex items-center gap-1">
          <CreditCard className="w-3.5 h-3.5 text-neutral-400" />
          {order.paymentMethod}
        </span>
      </div>

      <div className="rounded-xl bg-[#F5F5F5]/80 p-3 space-y-1.5 text-xs">
        {order.items.map((item) => {
          const custom = formatCustomisationSummary(
            item.selectedCustomisations
          );
          return (
            <div
              key={item.lineId}
              className="flex items-start justify-between gap-2"
            >
              <span className="text-[#242424] font-semibold">
                {item.quantity} × {item.productName}
                {custom ? (
                  <span className="block text-[11px] font-normal text-neutral-500">
                    {custom}
                  </span>
                ) : null}
              </span>
              <span className="font-bold text-[#242424] shrink-0">
                ₹{item.lineTotal}
              </span>
            </div>
          );
        })}
        <div className="pt-1.5 border-t border-neutral-200 flex items-center justify-between font-extrabold text-[#242424]">
          <span>Order Total</span>
          <span>₹{order.totalAmount}</span>
        </div>
      </div>
    </div>
  );
}

function IncomingOrderCard({
  order,
  feedback,
  onAccept,
  onReject,
}: {
  order: Order;
  feedback?: { type: 'success' | 'error'; message: string };
  onAccept: () => void;
  onReject: () => void;
}) {
  return (
    <article className="bg-white rounded-2xl border border-neutral-200 p-4 sm:p-5 shadow-xs space-y-4">
      <OrderMetaBlock order={order} />

      {feedback && (
        <p
          className={`text-xs font-semibold rounded-lg px-3 py-2 ${
            feedback.type === 'error'
              ? 'bg-red-50 text-red-700 border border-red-200'
              : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
          }`}
        >
          {feedback.message}
        </p>
      )}

      <div className="grid grid-cols-2 gap-2.5 pt-1">
        <button
          type="button"
          onClick={onAccept}
          className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-[#FC8019] hover:bg-[#E56E0C] text-white text-xs font-extrabold tracking-wide transition-colors cursor-pointer"
        >
          <CheckCircle2 className="w-4 h-4" />
          ACCEPT ORDER
        </button>
        <button
          type="button"
          onClick={onReject}
          className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl border border-red-200 bg-white hover:bg-red-50 text-red-600 text-xs font-extrabold tracking-wide transition-colors cursor-pointer"
        >
          <XCircle className="w-4 h-4" />
          REJECT ORDER
        </button>
      </div>
    </article>
  );
}

function ActiveOrderCard({
  order,
  pickupCodeInput,
  onPickupCodeChange,
  feedback,
  onTransition,
}: {
  order: Order;
  pickupCodeInput: string;
  onPickupCodeChange: (value: string) => void;
  feedback?: { type: 'success' | 'error'; message: string };
  onTransition: (params: {
    orderId: string;
    nextStatus: OrderStatus;
    enteredPickupCode?: string;
    successMessage: string;
  }) => void;
}) {
  const status = order.currentStatus;
  const inputId = `pickup-code-${order.orderId}`;

  return (
    <article className="bg-white rounded-2xl border border-neutral-200 p-4 sm:p-5 shadow-xs space-y-4">
      <OrderMetaBlock order={order} />

      {feedback && (
        <p
          role="alert"
          className={`text-xs font-semibold rounded-lg px-3 py-2 ${
            feedback.type === 'error'
              ? 'bg-red-50 text-red-700 border border-red-200'
              : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
          }`}
        >
          {feedback.message}
        </p>
      )}

      {status === 'Order Accepted' && (
        <button
          type="button"
          onClick={() =>
            onTransition({
              orderId: order.orderId,
              nextStatus: 'Preparing Food',
              successMessage: `Started preparing order ${order.orderId}.`,
            })
          }
          className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#6B21A8] hover:bg-purple-800 text-white text-xs font-extrabold tracking-wide transition-colors cursor-pointer"
        >
          <ChefHat className="w-4 h-4" />
          START PREPARING
        </button>
      )}

      {status === 'Preparing Food' && (
        <button
          type="button"
          onClick={() =>
            onTransition({
              orderId: order.orderId,
              nextStatus: 'Ready for Pickup',
              successMessage: `Order ${order.orderId} is now Ready for Pickup!`,
            })
          }
          className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#0F8A45] hover:bg-emerald-700 text-white text-xs font-extrabold tracking-wide transition-colors cursor-pointer"
        >
          <ShoppingBag className="w-4 h-4" />
          MARK READY FOR PICKUP
        </button>
      )}

      {status === 'Ready for Pickup' && (
        <div className="rounded-xl bg-[#FFF8F2] border border-[#FC8019]/25 p-3.5 space-y-2.5">
          <label
            htmlFor={inputId}
            className="block text-xs font-bold text-[#242424]"
          >
            Enter Student Pickup Code
          </label>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              id={inputId}
              name={inputId}
              type="text"
              value={pickupCodeInput}
              onChange={(e) => onPickupCodeChange(e.target.value.toUpperCase())}
              placeholder="e.g. A123"
              maxLength={8}
              className="flex-1 px-3 py-2 rounded-xl border border-neutral-300 bg-white text-sm font-bold tracking-wider text-[#242424] uppercase focus:outline-none focus:border-[#FC8019]"
            />
            <button
              type="button"
              onClick={() =>
                onTransition({
                  orderId: order.orderId,
                  nextStatus: 'Picked Up',
                  enteredPickupCode: pickupCodeInput,
                  successMessage: `Pickup verified! Order ${order.orderId} marked as Picked Up.`,
                })
              }
              className="inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl bg-[#FC8019] hover:bg-[#E56E0C] text-white text-xs font-extrabold tracking-wide transition-colors cursor-pointer shrink-0"
            >
              <PackageCheck className="w-4 h-4" />
              CONFIRM PICKUP
            </button>
          </div>
        </div>
      )}

      {status === 'Picked Up' && (
        <button
          type="button"
          onClick={() =>
            onTransition({
              orderId: order.orderId,
              nextStatus: 'Completed',
              successMessage: `Order ${order.orderId} marked as Completed.`,
            })
          }
          className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#242424] hover:bg-neutral-800 text-white text-xs font-extrabold tracking-wide transition-colors cursor-pointer"
        >
          <Sparkles className="w-4 h-4 text-[#FC8019]" />
          MARK COMPLETED
        </button>
      )}
    </article>
  );
}

function HistoryOrderCard({ order }: { order: Order }) {
  return (
    <article className="bg-white rounded-2xl border border-neutral-200 p-4 sm:p-5 shadow-xs space-y-3">
      <OrderMetaBlock order={order} />
      <div className="pt-2 border-t border-neutral-100 text-[11px] text-neutral-500 space-y-1">
        <p className="font-bold text-[#242424] uppercase tracking-wider text-[10px]">
          Timeline
        </p>
        <div className="flex flex-wrap gap-x-3 gap-y-1">
          {order.statusHistory.map((h, i) => (
            <span key={`${h.newStatus}-${i}`}>
              {h.newStatus} ({formatOrderTimestamp(h.timestamp)})
            </span>
          ))}
        </div>
      </div>
    </article>
  );
}
