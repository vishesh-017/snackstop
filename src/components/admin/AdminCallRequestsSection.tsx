import { useMemo, useState } from 'react';
import { Eye, ShieldAlert, X } from 'lucide-react';
import type { CallRequest, CallRequestStatus } from '../../types/snackstop';
import { useSnackStop } from '../../context/useSnackStop';
import { getCallStatusBadgeStyle } from '../../utils/callRequestLifecycle';
import {
  formatOrderDateTime,
  formatOrderTimestamp,
} from '../../utils/orderLifecycle';

const CALL_STATUSES: CallRequestStatus[] = [
  'Pending',
  'Accepted',
  'On the Way',
  'Arrived',
  'Rejected',
  'Cancelled',
];

export function AdminCallRequestsSection() {
  const {
    callRequests,
    vans,
    campusLocations,
    adminCorrectCallRequest,
  } = useSnackStop();

  const [vanFilter, setVanFilter] = useState('all');
  const [locationFilter, setLocationFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | CallRequestStatus>(
    'all'
  );
  const [dateFilter, setDateFilter] = useState('');
  const [inspectReq, setInspectReq] = useState<CallRequest | null>(null);
  const [nextStatus, setNextStatus] = useState<CallRequestStatus>('Cancelled');
  const [reason, setReason] = useState('');
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const filtered = useMemo(() => {
    return callRequests.filter((r) => {
      const mVan = vanFilter === 'all' || r.vanId === vanFilter;
      const mLoc =
        locationFilter === 'all' || r.requestedLocation === locationFilter;
      const mStatus = statusFilter === 'all' || r.status === statusFilter;
      const mDate = !dateFilter || r.createdAt.startsWith(dateFilter);
      return mVan && mLoc && mStatus && mDate;
    });
  }, [callRequests, vanFilter, locationFilter, statusFilter, dateFilter]);

  const handleApplyCorrection = () => {
    if (!inspectReq) return;
    const res = adminCorrectCallRequest(inspectReq.requestId, nextStatus, reason);
    if (!res.ok) {
      setFeedback({
        type: 'error',
        message: res.error ?? 'Failed to update request.',
      });
      return;
    }
    if (res.request) setInspectReq(res.request);
    setFeedback({
      type: 'success',
      message: `Request ${inspectReq.requestId} updated and logged in Audit Logs.`,
    });
    setReason('');
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-display text-xl font-extrabold text-[#242424]">
          Call the Van Requests ({callRequests.length})
        </h2>
        <p className="text-xs sm:text-sm text-neutral-500">
          Monitor every student van request across campus. Corrections or
          cancellations require an audit reason.
        </p>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-neutral-200 p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <select
          aria-label="Filter call requests by van"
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
          aria-label="Filter call requests by location"
          value={locationFilter}
          onChange={(e) => setLocationFilter(e.target.value)}
          className="px-3 py-2 rounded-xl border border-neutral-200 bg-white text-sm font-semibold"
        >
          <option value="all">All Campus Locations</option>
          {campusLocations.map((l) => (
            <option key={l.id} value={l.name}>
              {l.name}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter call requests by status"
          value={statusFilter}
          onChange={(e) =>
            setStatusFilter(e.target.value as 'all' | CallRequestStatus)
          }
          className="px-3 py-2 rounded-xl border border-neutral-200 bg-white text-sm font-semibold"
        >
          <option value="all">All Statuses</option>
          {CALL_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

        <input
          type="date"
          aria-label="Filter call requests by date"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          className="px-3 py-2 rounded-xl border border-neutral-200 bg-white text-sm"
        />
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-neutral-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-neutral-200 bg-[#F5F5F5]/80 text-[11px] font-bold uppercase tracking-wider text-neutral-500">
                <th className="py-3 px-4">Request ID</th>
                <th className="py-3 px-4">Student</th>
                <th className="py-3 px-4">Food Van</th>
                <th className="py-3 px-4">Requested Location</th>
                <th className="py-3 px-4">Timestamp</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Inspect</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="py-8 text-center text-sm text-neutral-500"
                  >
                    No Call the Van requests match your filters.
                  </td>
                </tr>
              ) : (
                filtered.map((req) => (
                  <tr key={req.requestId} className="hover:bg-[#FFF8F2]/40">
                    <td className="py-3 px-4 font-display font-bold text-[#242424]">
                      {req.requestId}
                    </td>
                    <td className="py-3 px-4 text-xs font-mono text-neutral-600">
                      {req.studentId}
                    </td>
                    <td className="py-3 px-4 text-xs font-bold text-[#242424]">
                      {req.vanName}
                    </td>
                    <td className="py-3 px-4 text-xs text-neutral-700">
                      {req.requestedLocation}
                    </td>
                    <td className="py-3 px-4 text-xs text-neutral-500">
                      {formatOrderDateTime(req.createdAt)}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${getCallStatusBadgeStyle(
                          req.status
                        )}`}
                      >
                        {req.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          setInspectReq(req);
                          setNextStatus('Cancelled');
                          setFeedback(null);
                          setReason('');
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-neutral-200 hover:border-[#FC8019] text-xs font-semibold cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        History
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Inspect Request Modal */}
      {inspectReq && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#242424]/50 p-4"
          onClick={() => setInspectReq(null)}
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
                  Request {inspectReq.requestId}
                </h3>
                <p className="text-xs text-neutral-500">
                  {inspectReq.vanName} → {inspectReq.requestedLocation}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInspectReq(null)}
                className="p-1.5 rounded-lg text-neutral-500 hover:bg-neutral-100 cursor-pointer"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4 overflow-y-auto text-xs">
              <div className="space-y-2">
                <h4 className="font-bold uppercase tracking-wider text-neutral-500">
                  Request History
                </h4>
                <div className="rounded-xl border border-neutral-200 divide-y divide-neutral-100">
                  {inspectReq.statusHistory.map((h, i) => (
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

              <div className="rounded-xl border border-[#FC8019]/30 bg-[#FFF8F2] p-4 space-y-3">
                <div className="flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-[#FC8019]" />
                  <h4 className="font-bold text-[#242424]">
                    Admin Cancellation / Correction
                  </h4>
                </div>
                {feedback && (
                  <p
                    className={`rounded-lg px-3 py-2 font-semibold ${
                      feedback.type === 'error'
                        ? 'bg-red-50 text-red-700 border border-red-200'
                        : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                    }`}
                  >
                    {feedback.message}
                  </p>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <select
                    value={nextStatus}
                    onChange={(e) =>
                      setNextStatus(e.target.value as CallRequestStatus)
                    }
                    className="px-3 py-2 rounded-xl border border-neutral-300 bg-white font-semibold"
                  >
                    {CALL_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="Mandatory audit reason..."
                    className="px-3 py-2 rounded-xl border border-neutral-300 bg-white"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleApplyCorrection}
                  className="px-4 py-2 rounded-xl bg-[#242424] hover:bg-[#FC8019] text-white font-bold cursor-pointer"
                >
                  Apply Audited Update
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
