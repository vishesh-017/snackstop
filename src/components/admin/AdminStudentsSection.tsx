import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  Search,
  ShieldBan,
  ShieldCheck,
  X,
} from 'lucide-react';
import type { AccountStatus, User } from '../../types/snackstop';
import { useSnackStop } from '../../context/useSnackStop';
import {
  formatOrderDateTime,
  getStatusBadgeStyle,
} from '../../utils/orderLifecycle';

export function AdminStudentsSection() {
  const {
    users,
    orders,
    activeStudentId,
    setActiveStudentId,
    adminSetStudentStatus,
  } = useSnackStop();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | AccountStatus>('all');
  const [inspectStudent, setInspectStudent] = useState<User | null>(null);
  const [actionModal, setActionModal] = useState<{
    student: User;
    nextStatus: AccountStatus;
  } | null>(null);
  const [reason, setReason] = useState('');
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const students = useMemo(
    () => users.filter((u) => u.role === 'student'),
    [users]
  );

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter((s) => {
      const matchStatus =
        statusFilter === 'all' || s.accountStatus === statusFilter;
      const matchQuery =
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        s.userId.toLowerCase().includes(q);
      return matchStatus && matchQuery;
    });
  }, [students, search, statusFilter]);

  const getStudentOrders = (studentId: string) =>
    orders.filter((o) => o.studentId === studentId);

  const handleConfirmAction = () => {
    if (!actionModal) return;
    const res = adminSetStudentStatus(
      actionModal.student.userId,
      actionModal.nextStatus,
      reason.trim() || `Admin updated account to ${actionModal.nextStatus}`
    );
    if (!res.ok) {
      setFeedback({ type: 'error', message: res.error ?? 'Action failed.' });
      return;
    }
    setFeedback({
      type: 'success',
      message: `${actionModal.student.name} is now "${actionModal.nextStatus}". Historical orders remain preserved.`,
    });
    setActionModal(null);
    setReason('');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-extrabold text-[#242424]">
            Students Management ({students.length})
          </h2>
          <p className="text-xs sm:text-sm text-neutral-500">
            Inspect student profiles, order history, and activate or suspend
            accounts. Suspending preserves historical orders.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="text-neutral-500 font-medium">
            Active Demo Student:
          </span>
          <select
            aria-label="Active demo student perspective"
            value={activeStudentId}
            onChange={(e) => setActiveStudentId(e.target.value)}
            className="px-2.5 py-1.5 rounded-lg border border-neutral-200 bg-white font-semibold text-[#242424]"
          >
            {students.map((s) => (
              <option key={s.userId} value={s.userId}>
                {s.name} ({s.accountStatus})
              </option>
            ))}
          </select>
        </div>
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

      {/* Search & Status Filters */}
      <div className="bg-white rounded-2xl border border-neutral-200 p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by student ID, name, or email"
            aria-label="Search students"
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#F5F5F5] text-sm focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#FC8019]"
          />
        </div>
        <select
          aria-label="Filter students by account status"
          value={statusFilter}
          onChange={(e) =>
            setStatusFilter(e.target.value as 'all' | AccountStatus)
          }
          className="px-3 py-2 rounded-xl border border-neutral-200 bg-white text-sm font-semibold text-[#242424]"
        >
          <option value="all">All Statuses</option>
          <option value="Active">Active</option>
          <option value="Suspended">Suspended</option>
        </select>
      </div>

      {/* Students Table */}
      <div className="bg-white rounded-2xl border border-neutral-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-neutral-200 bg-[#F5F5F5]/80 text-[11px] font-bold uppercase tracking-wider text-neutral-500">
                <th className="py-3 px-4">Student ID</th>
                <th className="py-3 px-4">Name &amp; Email</th>
                <th className="py-3 px-4">Registered</th>
                <th className="py-3 px-4">Orders</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {filteredStudents.map((student) => {
                const sOrders = getStudentOrders(student.userId);
                const isSuspended = student.accountStatus === 'Suspended';
                return (
                  <tr
                    key={student.userId}
                    className="hover:bg-[#FFF8F2]/40 transition-colors"
                  >
                    <td className="py-3 px-4 font-mono text-xs font-semibold text-neutral-600">
                      {student.userId}
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-bold text-[#242424]">{student.name}</p>
                      <p className="text-xs text-neutral-500">{student.email}</p>
                    </td>
                    <td className="py-3 px-4 text-xs text-neutral-600">
                      {formatOrderDateTime(student.createdAt)}
                    </td>
                    <td className="py-3 px-4 font-bold text-[#242424] tabular-nums">
                      {sOrders.length}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold border ${
                          isSuspended
                            ? 'bg-red-50 text-red-700 border-red-200'
                            : 'bg-emerald-50 text-[#0F8A45] border-emerald-200'
                        }`}
                      >
                        {student.accountStatus}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setInspectStudent(student)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-neutral-200 hover:border-[#FC8019] text-xs font-semibold text-[#242424] cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Details
                        </button>
                        {isSuspended ? (
                          <button
                            type="button"
                            onClick={() => {
                              setReason('Verified student appeal');
                              setActionModal({
                                student,
                                nextStatus: 'Active',
                              });
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                          >
                            <ShieldCheck className="w-3.5 h-3.5" />
                            Restore
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setReason('');
                              setActionModal({
                                student,
                                nextStatus: 'Suspended',
                              });
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-red-200 hover:bg-red-50 text-red-600 text-xs font-bold cursor-pointer"
                          >
                            <ShieldBan className="w-3.5 h-3.5" />
                            Suspend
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

      {/* Inspect Student Details & Order History Modal */}
      {inspectStudent && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#242424]/50 p-4"
          onClick={() => setInspectStudent(null)}
          role="dialog"
          aria-modal="true"
          aria-label="Student details"
        >
          <div
            className="w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-neutral-200 overflow-hidden max-h-[85vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-neutral-200 flex items-center justify-between">
              <div>
                <h3 className="font-display text-lg font-extrabold text-[#242424]">
                  {inspectStudent.name}
                </h3>
                <p className="text-xs text-neutral-500">
                  {inspectStudent.userId} • {inspectStudent.email}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInspectStudent(null)}
                className="p-1.5 rounded-lg text-neutral-500 hover:bg-neutral-100 cursor-pointer"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4 overflow-y-auto">
              <div className="grid grid-cols-2 gap-3 text-xs bg-[#F5F5F5] p-3.5 rounded-xl">
                <div>
                  <span className="text-neutral-400 block font-semibold">
                    Account Status
                  </span>
                  <span className="font-bold text-[#242424]">
                    {inspectStudent.accountStatus}
                  </span>
                </div>
                <div>
                  <span className="text-neutral-400 block font-semibold">
                    Preferred Zone
                  </span>
                  <span className="font-bold text-[#242424]">
                    {inspectStudent.campusZone ?? 'Nirma University'}
                  </span>
                </div>
              </div>

              <div className="space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-500">
                  Order History (
                  {getStudentOrders(inspectStudent.userId).length})
                </h4>
                {getStudentOrders(inspectStudent.userId).length === 0 ? (
                  <p className="text-xs text-neutral-500 py-4 text-center border border-dashed border-neutral-200 rounded-xl">
                    No orders recorded for this student yet.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {getStudentOrders(inspectStudent.userId).map((ord) => (
                      <div
                        key={ord.orderId}
                        className="rounded-xl border border-neutral-200 p-3 text-xs flex items-center justify-between gap-2"
                      >
                        <div>
                          <p className="font-bold text-[#242424]">
                            {ord.orderId} • {ord.vanName}
                          </p>
                          <p className="text-neutral-500">
                            {formatOrderDateTime(ord.createdAt)} • ₹
                            {ord.totalAmount}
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
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Activate / Suspend Modal */}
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
              {actionModal.nextStatus === 'Suspended'
                ? `Suspend ${actionModal.student.name}?`
                : `Restore ${actionModal.student.name}?`}
            </h3>
            <p className="text-xs sm:text-sm text-neutral-600">
              {actionModal.nextStatus === 'Suspended'
                ? 'Suspended students cannot place new orders or Call the Van requests. Existing historical orders remain preserved.'
                : 'Restoring this account re-enables ordering and campus van requests.'}
            </p>
            <div className="space-y-1">
              <label
                htmlFor="student-audit-reason"
                className="block text-xs font-bold text-[#242424]"
              >
                Audit Reason (required)
              </label>
              <input
                id="student-audit-reason"
                type="text"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="e.g. Repeated no-show at pickup window"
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
                onClick={handleConfirmAction}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-white text-xs font-bold cursor-pointer ${
                  actionModal.nextStatus === 'Suspended'
                    ? 'bg-red-600 hover:bg-red-700'
                    : 'bg-emerald-600 hover:bg-emerald-700'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
