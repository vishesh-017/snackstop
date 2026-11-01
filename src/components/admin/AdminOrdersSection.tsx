import { useMemo, useState } from 'react';
import { Eye, Search, ShieldAlert, X } from 'lucide-react';
import type { Order, OrderStatus } from '../../types/snackstop';
import { useSnackStop } from '../../context/useSnackStop';
import {
  isWithinDateFilter,
  type AnalyticsDateFilter,
} from '../../utils/adminRBAC';
import {
  formatOrderDateTime,
  formatOrderTimestamp,
  getStatusBadgeStyle,
} from '../../utils/orderLifecycle';

const ALL_ORDER_STATUSES: OrderStatus[] = [
  'Order Placed',
  'Order Accepted',
  'Preparing Food',
  'Ready for Pickup',
  'Picked Up',
  'Completed',
  'Order Rejected',
  'Order Cancelled',
];

export function AdminOrdersSection() {
  const { orders, vans, users, adminCorrectOrder } = useSnackStop();

  const [searchId, setSearchId] = useState('');
  const [dateFilter, setDateFilter] = useState<AnalyticsDateFilter>('all');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [vanFilter, setVanFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | OrderStatus>('all');
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 15;
  const [inspectOrder, setInspectOrder] = useState<Order | null>(null);

  const [correctionStatus, setCorrectionStatus] =
    useState<OrderStatus>('Completed');
  const [correctionReason, setCorrectionReason] = useState('');
  const [correctionFeedback, setCorrectionFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const operators = users.filter((u) => u.role === 'operator');

  const filteredOrders = useMemo(() => {
    const q = searchId.trim().toLowerCase();
    return orders.filter((ord) => {
      const mId =
        !q ||
        ord.orderId.toLowerCase().includes(q) ||
        ord.studentId.toLowerCase().includes(q) ||
        (ord.studentLabel ?? '').toLowerCase().includes(q);
      const mVan = vanFilter === 'all' || ord.vanId === vanFilter;
      const mStatus =
        statusFilter === 'all' || ord.currentStatus === statusFilter;
      const mDate = isWithinDateFilter(
        ord.createdAt,
        dateFilter,
        customStart,
        customEnd
      );
      return mId && mVan && mStatus && mDate;
    });
  }, [orders, searchId, vanFilter, statusFilter, dateFilter, customStart, customEnd]);

  const totalPages = Math.max(1, Math.ceil(filteredOrders.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedOrders = useMemo(
    () =>
      filteredOrders.slice(
        (safePage - 1) * PAGE_SIZE,
        safePage * PAGE_SIZE
      ),
    [filteredOrders, safePage]
  );

  const getOperatorName = (vanId: string) => {
    const van = vans.find((v) => v.id === vanId);
    const op = operators.find(
      (u) => u.userId === van?.operatorId || u.vanId === vanId
    );
    return op?.name ?? van?.operatorId ?? 'Partner';
  };

  const handleApplyCorrection = () => {
    if (!inspectOrder) return;
    const res = adminCorrectOrder(
      inspectOrder.orderId,
      correctionStatus,
      correctionReason
    );
    if (!res.ok) {
      setCorrectionFeedback({
        type: 'error',
        message: res.error ?? 'Could not apply administrative correction.',
      });
      return;
    }
    if (res.order) {
      setInspectOrder(res.order);
    }
    setCorrectionFeedback({
      type: 'success',
      message: `Administrative correction recorded in order history and audit logs.`,
    });
    setCorrectionReason('');
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-display text-xl font-extrabold text-[#242424]">
          All Platform Orders ({orders.length})
        </h2>
        <p className="text-xs sm:text-sm text-neutral-500">
          Central oversight across every food van. All administrative status
          corrections require an explicit audit reason.
        </p>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-neutral-200 p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchId}
              onChange={(e) => setSearchId(e.target.value)}
              placeholder="Search Order ID or student..."
              aria-label="Search orders by Order ID"
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#F5F5F5] text-sm focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#FC8019]"
            />
          </div>

          <select
            aria-label="Filter orders by timeframe"
            value={dateFilter}
            onChange={(e) =>
              setDateFilter(e.target.value as AnalyticsDateFilter)
            }
            className="px-3 py-2 rounded-xl border border-neutral-200 bg-white text-sm font-semibold"
          >
            <option value="all">All Dates</option>
            <option value="today">Today</option>
            <option value="week">This Week</option>
            <option value="month">This Month</option>
            <option value="custom">Custom Date</option>
          </select>

          <select
            aria-label="Filter orders by food van"
            value={vanFilter}
            onChange={(e) => setVanFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-neutral-200 bg-white text-sm font-semibold"
          >
            <option value="all">All Food Vans</option>
            {vans.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter orders by status"
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as 'all' | OrderStatus)
            }
            className="px-3 py-2 rounded-xl border border-neutral-200 bg-white text-sm font-semibold"
          >
            <option value="all">All Statuses</option>
            {ALL_ORDER_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        {dateFilter === 'custom' && (
          <div className="flex flex-wrap items-center gap-3 text-xs pt-1">
            <label className="flex items-center gap-1.5 font-semibold text-neutral-600">
              From:
              <input
                type="date"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg border border-neutral-300"
              />
            </label>
            <label className="flex items-center gap-1.5 font-semibold text-neutral-600">
              To:
              <input
                type="date"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg border border-neutral-300"
              />
            </label>
          </div>
        )}
      </div>

      {/* Orders Table */}
      <div className="bg-white rounded-2xl border border-neutral-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-neutral-200 bg-[#F5F5F5]/80 text-[11px] font-bold uppercase tracking-wider text-neutral-500">
                <th className="py-3 px-4">Order ID &amp; Date</th>
                <th className="py-3 px-4">Student</th>
                <th className="py-3 px-4">Van &amp; Operator</th>
                <th className="py-3 px-4">Items &amp; Pickup</th>
                <th className="py-3 px-4">Amount &amp; Payment</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Inspect</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {filteredOrders.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="py-8 text-center text-sm text-neutral-500"
                  >
                    No orders match your filters.
                  </td>
                </tr>
              ) : (
                paginatedOrders.map((ord) => (
                  <tr key={ord.orderId} className="hover:bg-[#FFF8F2]/40">
                    <td className="py-3 px-4">
                      <p className="font-display font-bold text-[#242424]">
                        {ord.orderId}
                      </p>
                      <p className="text-[11px] text-neutral-500">
                        {formatOrderDateTime(ord.createdAt)}
                      </p>
                    </td>
                    <td className="py-3 px-4 text-xs">
                      <p className="font-semibold text-[#242424]">
                        {ord.studentLabel ?? ord.studentId}
                      </p>
                      <p className="text-neutral-400 font-mono">
                        {ord.studentId}
                      </p>
                    </td>
                    <td className="py-3 px-4 text-xs">
                      <p className="font-bold text-[#242424]">{ord.vanName}</p>
                      <p className="text-neutral-500">
                        {getOperatorName(ord.vanId)}
                      </p>
                    </td>
                    <td className="py-3 px-4 text-xs">
                      <p className="font-semibold text-[#242424]">
                        {ord.items
                          .map((i) => `${i.quantity}× ${i.productName}`)
                          .join(', ')}
                      </p>
                      <p className="text-neutral-500">
                        {ord.pickupLocation.label}
                      </p>
                    </td>
                    <td className="py-3 px-4 text-xs">
                      <p className="font-extrabold text-[#242424]">
                        ₹{ord.totalAmount}
                      </p>
                      <p className="text-neutral-500">{ord.paymentMethod}</p>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${getStatusBadgeStyle(
                          ord.currentStatus
                        )}`}
                      >
                        {ord.currentStatus}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          setInspectOrder(ord);
                          setCorrectionStatus(ord.currentStatus);
                          setCorrectionFeedback(null);
                          setCorrectionReason('');
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-neutral-200 hover:border-[#FC8019] text-xs font-semibold text-[#242424] cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        Details
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {filteredOrders.length > PAGE_SIZE && (
          <div className="px-4 py-3 border-t border-neutral-200 flex items-center justify-between text-xs text-neutral-600">
            <span>
              Showing {(safePage - 1) * PAGE_SIZE + 1}–
              {Math.min(safePage * PAGE_SIZE, filteredOrders.length)} of{' '}
              {filteredOrders.length} orders
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage(Math.max(1, safePage - 1))}
                className="px-3 py-1.5 rounded-lg border border-neutral-200 font-semibold disabled:opacity-40 cursor-pointer"
              >
                Previous
              </button>
              <span className="font-bold text-[#242424]">
                Page {safePage} / {totalPages}
              </span>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage(Math.min(totalPages, safePage + 1))}
                className="px-3 py-1.5 rounded-lg border border-neutral-200 font-semibold disabled:opacity-40 cursor-pointer"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Inspect Order & Audited Correction Modal */}
      {inspectOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#242424]/50 p-4"
          onClick={() => setInspectOrder(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="w-full max-w-xl bg-white rounded-2xl shadow-2xl border border-neutral-200 overflow-hidden max-h-[90vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-neutral-200 flex items-center justify-between">
              <div>
                <h3 className="font-display text-lg font-extrabold text-[#242424]">
                  Order {inspectOrder.orderId}
                </h3>
                <p className="text-xs text-neutral-500">
                  {inspectOrder.vanName} • Pickup Code:{' '}
                  <span className="font-bold text-[#FC8019]">
                    {inspectOrder.pickupCode}
                  </span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInspectOrder(null)}
                className="p-1.5 rounded-lg text-neutral-500 hover:bg-neutral-100 cursor-pointer"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-5 overflow-y-auto text-xs">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 bg-[#F5F5F5] p-3.5 rounded-xl">
                <div>
                  <span className="text-neutral-400 block">Status</span>
                  <span className="font-bold text-[#242424]">
                    {inspectOrder.currentStatus}
                  </span>
                </div>
                <div>
                  <span className="text-neutral-400 block">Pickup Verified</span>
                  <span className="font-bold text-[#242424]">
                    {inspectOrder.pickedUpAt
                      ? formatOrderTimestamp(inspectOrder.pickedUpAt)
                      : 'Not yet'}
                  </span>
                </div>
                <div>
                  <span className="text-neutral-400 block">Total</span>
                  <span className="font-bold text-[#242424]">
                    ₹{inspectOrder.totalAmount} ({inspectOrder.paymentMethod})
                  </span>
                </div>
              </div>

              {/* Status History */}
              <div className="space-y-2">
                <h4 className="font-bold uppercase tracking-wider text-neutral-500">
                  Order Status History
                </h4>
                <div className="rounded-xl border border-neutral-200 divide-y divide-neutral-100">
                  {inspectOrder.statusHistory.map((h, i) => (
                    <div
                      key={`${h.newStatus}-${i}`}
                      className="p-2.5 flex items-center justify-between gap-2"
                    >
                      <div>
                        <span className="font-bold text-[#242424]">
                          {h.newStatus}
                        </span>
                        {h.note && (
                          <p className="text-[11px] text-neutral-500">
                            {h.note}
                          </p>
                        )}
                      </div>
                      <span className="text-neutral-500 capitalize">
                        {h.updatedBy} • {formatOrderTimestamp(h.timestamp)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Audited Admin Correction */}
              <div className="rounded-xl border border-[#FC8019]/30 bg-[#FFF8F2] p-4 space-y-3">
                <div className="flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-[#FC8019]" />
                  <h4 className="font-bold text-[#242424]">
                    Audited Administrative Correction
                  </h4>
                </div>
                <p className="text-[11px] text-neutral-600">
                  Overrides are explicitly logged in both order status history
                  and platform Audit Logs. A reason is mandatory.
                </p>

                {correctionFeedback && (
                  <p
                    className={`rounded-lg px-3 py-2 font-semibold ${
                      correctionFeedback.type === 'error'
                        ? 'bg-red-50 text-red-700 border border-red-200'
                        : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                    }`}
                  >
                    {correctionFeedback.message}
                  </p>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <select
                    aria-label="Target order status for correction"
                    value={correctionStatus}
                    onChange={(e) =>
                      setCorrectionStatus(e.target.value as OrderStatus)
                    }
                    className="px-3 py-2 rounded-xl border border-neutral-300 bg-white font-semibold"
                  >
                    {ALL_ORDER_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={correctionReason}
                    onChange={(e) => setCorrectionReason(e.target.value)}
                    placeholder="Mandatory audit reason..."
                    className="px-3 py-2 rounded-xl border border-neutral-300 bg-white"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleApplyCorrection}
                  className="px-4 py-2 rounded-xl bg-[#242424] hover:bg-[#FC8019] text-white font-bold cursor-pointer transition-colors"
                >
                  Apply Audited Correction
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
