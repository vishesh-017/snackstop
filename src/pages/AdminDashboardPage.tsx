import { useEffect, useMemo, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Bell,
  FileClock,
  LayoutDashboard,
  LogOut,
  MapPin,
  Navigation,
  ReceiptText,
  Settings,
  ShieldCheck,
  Sparkles,
  Store,
  Truck,
  Users,
  Utensils,
} from 'lucide-react';
import { useSnackStop } from '../context/useSnackStop';
import { isTodayIso } from '../utils/orderLifecycle';
import { AdminStudentsSection } from '../components/admin/AdminStudentsSection';
import { AdminOperatorsSection } from '../components/admin/AdminOperatorsSection';
import { AdminVansSection } from '../components/admin/AdminVansSection';
import { AdminMenuSection } from '../components/admin/AdminMenuSection';
import { AdminOrdersSection } from '../components/admin/AdminOrdersSection';
import { AdminCallRequestsSection } from '../components/admin/AdminCallRequestsSection';
import { AdminLocationsSection } from '../components/admin/AdminLocationsSection';
import { AdminAnalyticsSection } from '../components/admin/AdminAnalyticsSection';
import { AdminNotificationsSection } from '../components/admin/AdminNotificationsSection';
import { AdminSettingsSection } from '../components/admin/AdminSettingsSection';
import { AdminAuditLogsSection } from '../components/admin/AdminAuditLogsSection';
import { AdminDemandIntelligenceSection } from '../components/admin/AdminDemandIntelligenceSection';

type AdminTab =
  | 'overview'
  | 'demand-intelligence'
  | 'students'
  | 'operators'
  | 'food-vans'
  | 'menu-management'
  | 'all-orders'
  | 'call-requests'
  | 'campus-locations'
  | 'analytics'
  | 'notifications'
  | 'platform-settings'
  | 'audit-logs';

export function AdminDashboardPage({
  initialTab = 'overview',
}: {
  initialTab?: AdminTab;
}) {
  const {
    adminSession,
    logoutAdmin,
    setRole,
    users,
    vans,
    orders,
    callRequests,
    auditLogs,
    unreadAdminNotificationCount,
    platformConfig,
  } = useSnackStop();

  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<AdminTab>(initialTab);

  useEffect(() => {
    if (adminSession) {
      setRole('admin');
    }
  }, [adminSession, setRole]);

  const stats = useMemo(() => {
    const totalStudents = users.filter((u) => u.role === 'student').length;
    const activeOperators = users.filter(
      (u) => u.role === 'operator' && u.accountStatus === 'Active'
    ).length;
    const registeredVans = vans.length;
    const totalOrders = orders.length;
    const ordersToday = orders.filter((o) => isTodayIso(o.createdAt)).length;
    const pendingOrders = orders.filter(
      (o) => o.currentStatus === 'Order Placed'
    ).length;
    const completedOrders = orders.filter(
      (o) => o.currentStatus === 'Completed'
    ).length;
    const totalPlatformSales = orders
      .filter(
        (o) =>
          o.currentStatus !== 'Order Rejected' &&
          o.currentStatus !== 'Order Cancelled'
      )
      .reduce((sum, o) => sum + o.totalAmount, 0);
    const activeCallRequests = callRequests.filter(
      (r) =>
        r.status === 'Pending' ||
        r.status === 'Accepted' ||
        r.status === 'On the Way'
    ).length;

    return {
      totalStudents,
      registeredVans,
      activeOperators,
      totalOrders,
      ordersToday,
      pendingOrders,
      completedOrders,
      totalPlatformSales,
      activeCallRequests,
    };
  }, [users, vans, orders, callRequests]);

  if (!adminSession) {
    return <Navigate to="/admin/login" replace />;
  }

  const handleLogout = () => {
    logoutAdmin();
    navigate('/');
  };

  const navItems: {
    id: AdminTab;
    label: string;
    icon: typeof LayoutDashboard;
    badge?: number;
  }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    {
      id: 'demand-intelligence',
      label: 'Demand Intelligence',
      icon: Sparkles,
    },
    { id: 'students', label: 'Students', icon: Users },
    { id: 'operators', label: 'Food Van Operators', icon: Store },
    { id: 'food-vans', label: 'Food Vans', icon: Truck },
    { id: 'menu-management', label: 'Menu Management', icon: Utensils },
    { id: 'all-orders', label: 'All Orders', icon: ReceiptText },
    {
      id: 'call-requests',
      label: 'Call the Van Requests',
      icon: Navigation,
      badge: stats.activeCallRequests,
    },
    { id: 'campus-locations', label: 'Campus Locations', icon: MapPin },
    { id: 'analytics', label: 'Reports & Analytics', icon: BarChart3 },
    {
      id: 'notifications',
      label: 'Notifications',
      icon: Bell,
      badge: unreadAdminNotificationCount,
    },
    { id: 'platform-settings', label: 'Platform Settings', icon: Settings },
    { id: 'audit-logs', label: 'Audit Logs', icon: FileClock },
  ];

  return (
    <div className="bg-[#F5F5F5]/75 min-h-[82vh] pb-24">
      {/* Admin Top Header */}
      <div className="bg-white border-b border-neutral-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#242424] text-[#FC8019] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-lg sm:text-2xl font-extrabold text-[#242424] truncate">
                  Welcome to SnackStop Admin
                </h1>
                {platformConfig.maintenanceMode && (
                  <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-xs font-bold">
                    Maintenance Mode Active
                  </span>
                )}
              </div>
              <p className="text-xs sm:text-sm text-neutral-500 truncate">
                Your central command centre for campus food operations.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('notifications')}
              className="relative inline-flex items-center justify-center w-9 h-9 rounded-xl border border-neutral-200 bg-white hover:border-[#FC8019] text-[#242424] cursor-pointer"
              aria-label={`Admin notifications (${unreadAdminNotificationCount} unread)`}
            >
              <Bell className="w-4 h-4" />
              {unreadAdminNotificationCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#FC8019] text-white text-[10px] font-extrabold flex items-center justify-center">
                  {unreadAdminNotificationCount}
                </span>
              )}
            </button>

            <div className="hidden sm:block text-right px-3 py-1.5 rounded-xl bg-[#F5F5F5] border border-neutral-200">
              <p className="text-xs font-bold text-[#242424]">
                {adminSession.name}
              </p>
              <p className="text-[10px] text-neutral-500">
                {adminSession.email}
              </p>
            </div>
          </div>
        </div>

        {/* Mobile Admin Nav */}
        <div className="lg:hidden border-t border-neutral-100 px-4 py-2 overflow-x-auto">
          <nav
            className="flex items-center gap-1.5"
            aria-label="Mobile admin navigation"
          >
            {navItems.map(({ id, label, icon: Icon, badge }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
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

      {/* Main Content Grid */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block lg:col-span-3 sticky top-28 bg-white rounded-2xl border border-neutral-200 p-3 space-y-1">
          <nav className="space-y-1" aria-label="Admin sidebar navigation">
            {navItems.map(({ id, label, icon: Icon, badge }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-xs xl:text-sm font-semibold transition-colors cursor-pointer ${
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
                className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs xl:text-sm font-semibold text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4 shrink-0" />
                <span>Logout</span>
              </button>
            </div>
          </nav>
        </aside>

        {/* Main Workspace */}
        <div className="lg:col-span-9 space-y-6">
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* 9 Live Platform Statistics */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
                <OverviewStatCard
                  label="Total Students"
                  value={String(stats.totalStudents)}
                  onClick={() => setActiveTab('students')}
                />
                <OverviewStatCard
                  label="Registered Food Vans"
                  value={String(stats.registeredVans)}
                  onClick={() => setActiveTab('food-vans')}
                />
                <OverviewStatCard
                  label="Active Operators"
                  value={String(stats.activeOperators)}
                  onClick={() => setActiveTab('operators')}
                />
                <OverviewStatCard
                  label="Total Orders"
                  value={String(stats.totalOrders)}
                  onClick={() => setActiveTab('all-orders')}
                />
                <OverviewStatCard
                  label="Orders Today"
                  value={String(stats.ordersToday)}
                  accent="orange"
                  onClick={() => setActiveTab('all-orders')}
                />
                <OverviewStatCard
                  label="Pending Orders"
                  value={String(stats.pendingOrders)}
                  accent="orange"
                  onClick={() => setActiveTab('all-orders')}
                />
                <OverviewStatCard
                  label="Completed Orders"
                  value={String(stats.completedOrders)}
                  accent="green"
                  onClick={() => setActiveTab('all-orders')}
                />
                <OverviewStatCard
                  label="Total Platform Sales"
                  value={`₹${stats.totalPlatformSales}`}
                  accent="orange"
                  onClick={() => setActiveTab('analytics')}
                />
                <OverviewStatCard
                  label="Active Call the Van Requests"
                  value={String(stats.activeCallRequests)}
                  onClick={() => setActiveTab('call-requests')}
                />
              </div>

              {/* Quick Governance Panels */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="bg-white rounded-2xl border border-neutral-200 p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-base font-extrabold text-[#242424]">
                      Pending Approvals
                    </h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab('food-vans')}
                      className="text-xs font-bold text-[#FC8019] hover:underline cursor-pointer"
                    >
                      Manage Vans →
                    </button>
                  </div>
                  <div className="space-y-2 text-xs">
                    {vans.filter((v) => v.approvalStatus === 'Pending Approval')
                      .length === 0 ? (
                      <p className="text-neutral-500 py-3">
                        No food vans awaiting approval.
                      </p>
                    ) : (
                      vans
                        .filter((v) => v.approvalStatus === 'Pending Approval')
                        .map((v) => (
                          <div
                            key={v.id}
                            className="rounded-xl bg-[#FFF8F2] border border-[#FC8019]/25 p-3 flex items-center justify-between"
                          >
                            <div>
                              <p className="font-bold text-[#242424]">
                                {v.name}
                              </p>
                              <p className="text-neutral-500">
                                {v.currentLocation}
                              </p>
                            </div>
                            <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-bold">
                              Pending
                            </span>
                          </div>
                        ))
                    )}
                  </div>
                </div>

                <div className="bg-white rounded-2xl border border-neutral-200 p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-base font-extrabold text-[#242424]">
                      Recent Audit Activity ({auditLogs.length})
                    </h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab('audit-logs')}
                      className="text-xs font-bold text-[#FC8019] hover:underline cursor-pointer"
                    >
                      View Audit Logs →
                    </button>
                  </div>
                  <div className="space-y-2 text-xs">
                    {auditLogs.length === 0 ? (
                      <p className="text-neutral-500 py-3">
                        Administrative actions will appear in the append-only
                        audit trail.
                      </p>
                    ) : (
                      auditLogs.slice(0, 3).map((log) => (
                        <div
                          key={log.auditId}
                          className="rounded-xl bg-[#F5F5F5] p-3 flex items-center justify-between gap-2"
                        >
                          <span className="font-bold text-[#242424] truncate">
                            {log.action} ({log.entityId})
                          </span>
                          <span className="text-neutral-500 shrink-0">
                            {log.auditId}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'demand-intelligence' && (
            <AdminDemandIntelligenceSection />
          )}
          {activeTab === 'students' && <AdminStudentsSection />}
          {activeTab === 'operators' && <AdminOperatorsSection />}
          {activeTab === 'food-vans' && <AdminVansSection />}
          {activeTab === 'menu-management' && <AdminMenuSection />}
          {activeTab === 'all-orders' && <AdminOrdersSection />}
          {activeTab === 'call-requests' && <AdminCallRequestsSection />}
          {activeTab === 'campus-locations' && <AdminLocationsSection />}
          {activeTab === 'analytics' && <AdminAnalyticsSection />}
          {activeTab === 'notifications' && <AdminNotificationsSection />}
          {activeTab === 'platform-settings' && <AdminSettingsSection />}
          {activeTab === 'audit-logs' && <AdminAuditLogsSection />}
        </div>
      </div>
    </div>
  );
}

function OverviewStatCard({
  label,
  value,
  accent = 'default',
  onClick,
}: {
  label: string;
  value: string;
  accent?: 'default' | 'orange' | 'green';
  onClick?: () => void;
}) {
  const color = {
    default: 'text-[#242424] border-neutral-200',
    orange: 'text-[#FC8019] border-[#FC8019]/30',
    green: 'text-[#0F8A45] border-emerald-200',
  }[accent];

  return (
    <button
      type="button"
      onClick={onClick}
      className={`bg-white rounded-2xl border p-4 text-left hover:shadow-sm transition-all cursor-pointer ${color}`}
    >
      <p className="text-xs font-semibold text-neutral-500">{label}</p>
      <p className="font-display text-2xl sm:text-3xl font-extrabold mt-1 tabular-nums">
        {value}
      </p>
    </button>
  );
}
