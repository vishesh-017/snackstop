import { useMemo, useState } from 'react';
import { BarChart3, IndianRupee, ShoppingBag, Users } from 'lucide-react';
import { useSnackStop } from '../../context/useSnackStop';
import {
  computePlatformAnalytics,
  isWithinDateFilter,
  type AnalyticsDateFilter,
} from '../../utils/adminRBAC';

export function AdminAnalyticsSection() {
  const { orders, vans, users, callRequests, products } = useSnackStop();
  const [dateFilter, setDateFilter] = useState<AnalyticsDateFilter>('all');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');

  const scopedOrders = useMemo(
    () =>
      orders.filter((o) =>
        isWithinDateFilter(o.createdAt, dateFilter, customStart, customEnd)
      ),
    [orders, dateFilter, customStart, customEnd]
  );

  const metrics = useMemo(
    () =>
      computePlatformAnalytics({
        orders: scopedOrders,
        vans,
        users,
        callRequests,
        products,
      }),
    [scopedOrders, vans, users, callRequests, products]
  );

  const maxVanOrders = Math.max(
    1,
    ...metrics.vanBreakdown.map((v) => v.totalOrders)
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-extrabold text-[#242424]">
            Reports &amp; Platform Analytics
          </h2>
          <p className="text-xs sm:text-sm text-neutral-500">
            All metrics computed dynamically from live persisted orders, vans,
            and users. No predictive forecasting is active in Stage 5.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter analytics by date range"
            value={dateFilter}
            onChange={(e) =>
              setDateFilter(e.target.value as AnalyticsDateFilter)
            }
            className="px-3 py-2 rounded-xl border border-neutral-200 bg-white text-xs sm:text-sm font-semibold text-[#242424]"
          >
            <option value="all">All Time</option>
            <option value="today">Today</option>
            <option value="week">This Week</option>
            <option value="month">This Month</option>
            <option value="custom">Custom Range</option>
          </select>

          {dateFilter === 'custom' && (
            <>
              <input
                type="date"
                aria-label="Start date"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
                className="px-2.5 py-1.5 rounded-xl border border-neutral-200 bg-white text-xs"
              />
              <input
                type="date"
                aria-label="End date"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                className="px-2.5 py-1.5 rounded-xl border border-neutral-200 bg-white text-xs"
              />
            </>
          )}
        </div>
      </div>

      {/* Order & Revenue Analytics */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Order Analytics */}
        <div className="bg-white rounded-2xl border border-neutral-200 p-5 space-y-4">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-4 h-4 text-[#FC8019]" />
            <h3 className="font-display text-base font-extrabold text-[#242424]">
              Order Analytics
            </h3>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <MiniMetric label="Total Orders" value={metrics.totalOrders} />
            <MiniMetric label="Daily Volume" value={metrics.dailyOrderVolume} />
            <MiniMetric label="Weekly Volume" value={metrics.weeklyOrderVolume} />
            <MiniMetric
              label="Monthly Volume"
              value={metrics.monthlyOrderVolume}
            />
          </div>
          <div className="grid grid-cols-3 gap-3 text-xs pt-2 border-t border-neutral-100">
            <MiniMetric
              label="Completed"
              value={metrics.completedOrders}
              tone="green"
            />
            <MiniMetric
              label="Cancelled"
              value={metrics.cancelledOrders}
              tone="amber"
            />
            <MiniMetric
              label="Rejected"
              value={metrics.rejectedOrders}
              tone="red"
            />
          </div>
        </div>

        {/* Revenue Analytics (Gross vs Confirmed Payments) */}
        <div className="bg-white rounded-2xl border border-neutral-200 p-5 space-y-4">
          <div className="flex items-center gap-2">
            <IndianRupee className="w-4 h-4 text-[#FC8019]" />
            <h3 className="font-display text-base font-extrabold text-[#242424]">
              Revenue Analytics
            </h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <MiniMetric
              label="Gross Order Value"
              value={`₹${metrics.grossOrderValue}`}
            />
            <MiniMetric
              label="Confirmed Collected"
              value={`₹${metrics.confirmedCollectedRevenue}`}
              tone="green"
            />
            <MiniMetric
              label="Pending Pickup Cash/Pay"
              value={`₹${metrics.pendingPickupCollection}`}
              tone="amber"
            />
          </div>
          <div className="grid grid-cols-3 gap-3 text-xs pt-2 border-t border-neutral-100">
            <MiniMetric label="Daily Value" value={`₹${metrics.dailyOrderValue}`} />
            <MiniMetric
              label="Weekly Value"
              value={`₹${metrics.weeklyOrderValue}`}
            />
            <MiniMetric
              label="Monthly Value"
              value={`₹${metrics.monthlyOrderValue}`}
            />
          </div>
          <p className="text-[11px] text-neutral-500">
            Note: Pay at Pickup and Cash at Pickup orders count toward Confirmed
            Collected only after pickup verification / completion.
          </p>
        </div>
      </div>

      {/* Food Van Analytics & Bar Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white rounded-2xl border border-neutral-200 p-5 space-y-4">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-[#FC8019]" />
            <h3 className="font-display text-base font-extrabold text-[#242424]">
              Orders &amp; Revenue by Food Van
            </h3>
          </div>

          <div className="space-y-3">
            {metrics.vanBreakdown.map((v) => {
              const widthPct = Math.round((v.totalOrders / maxVanOrders) * 100);
              return (
                <div key={v.vanId} className="space-y-1.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[#242424]">{v.vanName}</span>
                    <span className="text-neutral-600 tabular-nums">
                      {v.totalOrders} orders • Gross ₹{v.grossRevenue} •
                      Collected ₹{v.collectedRevenue} • AOV ₹
                      {v.averageOrderValue}
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-[#F5F5F5] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#FC8019] transition-all"
                      style={{ width: `${Math.max(4, widthPct)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Top Ordered Items & Student Analytics */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white rounded-2xl border border-neutral-200 p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-[#FC8019]" />
              <h3 className="font-display text-base font-extrabold text-[#242424]">
                Student Analytics
              </h3>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <MiniMetric
                label="Registered Students"
                value={metrics.totalStudents}
              />
              <MiniMetric
                label="Active Students"
                value={metrics.activeStudents}
                tone="green"
              />
              <MiniMetric
                label="Students with Orders"
                value={metrics.studentsWithOrders}
              />
              <MiniMetric
                label="Repeat Customers"
                value={metrics.repeatCustomers}
              />
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-neutral-200 p-5 space-y-3">
            <h3 className="font-display text-base font-extrabold text-[#242424]">
              Most Ordered Items
            </h3>
            {metrics.topOrderedItems.length === 0 ? (
              <p className="text-xs text-neutral-500">
                No ordered items recorded in the selected date filter.
              </p>
            ) : (
              <div className="space-y-2 text-xs">
                {metrics.topOrderedItems.map((item) => (
                  <div
                    key={item.name}
                    className="flex items-center justify-between gap-2 py-1.5 border-b border-neutral-100 last:border-b-0"
                  >
                    <div>
                      <p className="font-bold text-[#242424]">{item.name}</p>
                      <p className="text-[11px] text-neutral-500">
                        {item.vanName}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-[#FC8019]">
                        {item.quantity} sold
                      </p>
                      <p className="text-[11px] text-neutral-500">
                        ₹{item.revenue}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function MiniMetric({
  label,
  value,
  tone = 'default',
}: {
  label: string;
  value: string | number;
  tone?: 'default' | 'green' | 'amber' | 'red';
}) {
  const toneClass = {
    default: 'text-[#242424]',
    green: 'text-[#0F8A45]',
    amber: 'text-amber-700',
    red: 'text-red-600',
  }[tone];

  return (
    <div className="rounded-xl bg-[#F5F5F5] p-3">
      <p className="text-[11px] font-semibold text-neutral-500">{label}</p>
      <p className={`font-display text-lg font-extrabold mt-0.5 ${toneClass}`}>
        {value}
      </p>
    </div>
  );
}
