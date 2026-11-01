import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  ShieldBan,
  ShieldCheck,
  X,
  XCircle,
} from 'lucide-react';
import type { AccountStatus, User } from '../../types/snackstop';
import { useSnackStop } from '../../context/useSnackStop';
import {
  formatOrderDateTime,
  getStatusBadgeStyle,
} from '../../utils/orderLifecycle';

export function AdminOperatorsSection() {
  const { users, vans, orders, adminSetOperatorStatus } = useSnackStop();

  const [inspectOperator, setInspectOperator] = useState<User | null>(null);
  const [actionModal, setActionModal] = useState<{
    operator: User;
    nextStatus: AccountStatus;
    label: string;
  } | null>(null);
  const [reason, setReason] = useState('');
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const operators = useMemo(
    () => users.filter((u) => u.role === 'operator'),
    [users]
  );

  const getOperatorVans = (op: User) =>
    vans.filter((v) => v.operatorId === op.userId || v.id === op.vanId);

  const getOperatorOrders = (op: User) => {
    const vanIds = new Set(getOperatorVans(op).map((v) => v.id));
    return orders.filter((o) => vanIds.has(o.vanId));
  };

  const handleConfirm = () => {
    if (!actionModal) return;
    const res = adminSetOperatorStatus(
      actionModal.operator.userId,
      actionModal.nextStatus,
      reason.trim() || `${actionModal.label} by Super Admin`
    );
    if (!res.ok) {
      setFeedback({ type: 'error', message: res.error ?? 'Failed.' });
      return;
    }
    setFeedback({
      type: 'success',
      message: `${actionModal.operator.name} updated to "${actionModal.nextStatus}".`,
    });
    setActionModal(null);
    setReason('');
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-display text-xl font-extrabold text-[#242424]">
          Food Van Operators ({operators.length})
        </h2>
        <p className="text-xs sm:text-sm text-neutral-500">
          Approve partner registrations, suspend non-compliant operators, and
          inspect associated vans &amp; order history.
        </p>
      </div>

      {feedback && (
        <div
          role="status"
          className={`rounded-xl border px-4 py-3 flex items-center justify-between gap-2 text-xs sm:text-sm font-semibold ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-red-50 border-red-200 text-red-700'
          }`}
        >
          <span>{feedback.message}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-xs underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-neutral-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-neutral-200 bg-[#F5F5F5]/80 text-[11px] font-bold uppercase tracking-wider text-neutral-500">
                <th className="py-3 px-4">Operator ID</th>
                <th className="py-3 px-4">Operator &amp; Email</th>
                <th className="py-3 px-4">Associated Van</th>
                <th className="py-3 px-4">Registered</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {operators.map((op) => {
                const opVans = getOperatorVans(op);
                const status = op.accountStatus;
                const badgeStyle =
                  status === 'Active'
                    ? 'bg-emerald-50 text-[#0F8A45] border-emerald-200'
                    : status === 'Pending Approval'
                      ? 'bg-amber-50 text-amber-700 border-amber-200'
                      : 'bg-red-50 text-red-700 border-red-200';

                return (
                  <tr key={op.userId} className="hover:bg-[#FFF8F2]/40">
                    <td className="py-3 px-4 font-mono text-xs font-semibold text-neutral-600">
                      {op.userId}
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-bold text-[#242424]">{op.name}</p>
                      <p className="text-xs text-neutral-500">{op.email}</p>
                    </td>
                    <td className="py-3 px-4 text-xs font-semibold text-[#242424]">
                      {opVans.map((v) => v.name).join(', ') || op.vanId || '—'}
                    </td>
                    <td className="py-3 px-4 text-xs text-neutral-600">
                      {formatOrderDateTime(op.createdAt)}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold border ${badgeStyle}`}
                      >
                        {status}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex flex-wrap items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setInspectOperator(op)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-neutral-200 hover:border-[#FC8019] text-xs font-semibold text-[#242424] cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Profile
                        </button>

                        {status === 'Pending Approval' && (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setReason('Documents verified');
                                setActionModal({
                                  operator: op,
                                  nextStatus: 'Active',
                                  label: 'Approve Operator',
                                });
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#FC8019] hover:bg-[#E56E0C] text-white text-xs font-bold cursor-pointer"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Approve
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setReason('');
                                setActionModal({
                                  operator: op,
                                  nextStatus: 'Rejected',
                                  label: 'Reject Operator',
                                });
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-red-200 hover:bg-red-50 text-red-600 text-xs font-bold cursor-pointer"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              Reject
                            </button>
                          </>
                        )}

                        {status === 'Active' && (
                          <button
                            type="button"
                            onClick={() => {
                              setReason('');
                              setActionModal({
                                operator: op,
                                nextStatus: 'Suspended',
                                label: 'Suspend Operator',
                              });
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-red-200 hover:bg-red-50 text-red-600 text-xs font-bold cursor-pointer"
                          >
                            <ShieldBan className="w-3.5 h-3.5" />
                            Suspend
                          </button>
                        )}

                        {(status === 'Suspended' || status === 'Rejected') && (
                          <button
                            type="button"
                            onClick={() => {
                              setReason('Compliance confirmed');
                              setActionModal({
                                operator: op,
                                nextStatus: 'Active',
                                label: 'Reactivate Operator',
                              });
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                          >
                            <ShieldCheck className="w-3.5 h-3.5" />
                            Reactivate
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Inspect Operator Profile, Vans & Order History */}
      {inspectOperator && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#242424]/50 p-4"
          onClick={() => setInspectOperator(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-neutral-200 overflow-hidden max-h-[85vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-neutral-200 flex items-center justify-between">
              <div>
                <h3 className="font-display text-lg font-extrabold text-[#242424]">
                  {inspectOperator.name}
                </h3>
                <p className="text-xs text-neutral-500">
                  {inspectOperator.userId} • {inspectOperator.email}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInspectOperator(null)}
                className="p-1.5 rounded-lg text-neutral-500 hover:bg-neutral-100 cursor-pointer"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4 overflow-y-auto text-xs">
              <div className="space-y-2">
                <h4 className="font-bold uppercase tracking-wider text-neutral-500">
                  Associated Food Vans
                </h4>
                {getOperatorVans(inspectOperator).map((v) => (
                  <div
                    key={v.id}
                    className="rounded-xl border border-neutral-200 p-3 flex items-center justify-between"
                  >
                    <div>
                      <p className="font-bold text-sm text-[#242424]">
                        {v.name}
                      </p>
                      <p className="text-neutral-500">
                        {v.currentLocation} • {v.operatingHours}
                      </p>
                    </div>
                    <span className="font-bold text-[#FC8019]">
                      {v.approvalStatus}
                    </span>
                  </div>
                ))}
              </div>

              <div className="space-y-2">
                <h4 className="font-bold uppercase tracking-wider text-neutral-500">
                  Order History ({getOperatorOrders(inspectOperator).length})
                </h4>
                {getOperatorOrders(inspectOperator).length === 0 ? (
                  <p className="text-neutral-500 py-4 text-center border border-dashed border-neutral-200 rounded-xl">
                    No orders recorded for this operator yet.
                  </p>
                ) : (
                  getOperatorOrders(inspectOperator).map((ord) => (
                    <div
                      key={ord.orderId}
                      className="rounded-xl border border-neutral-200 p-3 flex items-center justify-between"
                    >
                      <div>
                        <p className="font-bold text-[#242424]">
                          {ord.orderId} • ₹{ord.totalAmount}
                        </p>
                        <p className="text-neutral-500">
                          {formatOrderDateTime(ord.createdAt)}
                        </p>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${getStatusBadgeStyle(
                          ord.currentStatus
                        )}`}
                      >
                        {ord.currentStatus}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Action Confirmation Modal */}
      {actionModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#242424]/50 p-4"
          onClick={() => setActionModal(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="w-full max-w-md bg-white rounded-2xl p-6 shadow-2xl border border-neutral-200 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-display text-lg font-extrabold text-[#242424]">
              {actionModal.label}: {actionModal.operator.name}
            </h3>
            <div className="space-y-1">
              <label
                htmlFor="op-audit-reason"
                className="block text-xs font-bold text-[#242424]"
              >
                Audit Reason (required)
              </label>
              <input
                id="op-audit-reason"
                type="text"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Enter reason for audit trail"
                className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-sm focus:outline-none focus:border-[#FC8019]"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setActionModal(null)}
                className="px-4 py-2 rounded-xl border border-neutral-300 text-xs font-semibold text-[#242424] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirm}
                className="px-4 py-2 rounded-xl bg-[#FC8019] hover:bg-[#E56E0C] text-white text-xs font-bold cursor-pointer"
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
