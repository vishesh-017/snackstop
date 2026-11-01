import { useMemo, useState } from 'react';
import { FileClock, Search } from 'lucide-react';
import type { AuditEntityType } from '../../types/snackstop';
import { useSnackStop } from '../../context/useSnackStop';
import { formatOrderDateTime } from '../../utils/orderLifecycle';

export function AdminAuditLogsSection() {
  const { auditLogs } = useSnackStop();
  const [search, setSearch] = useState('');
  const [entityFilter, setEntityFilter] = useState<'all' | AuditEntityType>(
    'all'
  );
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 15;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return auditLogs.filter((log) => {
      const mEntity = entityFilter === 'all' || log.entityType === entityFilter;
      const mQuery =
        !q ||
        log.auditId.toLowerCase().includes(q) ||
        log.action.toLowerCase().includes(q) ||
        log.entityId.toLowerCase().includes(q) ||
        (log.reason ?? '').toLowerCase().includes(q) ||
        (log.details ?? '').toLowerCase().includes(q);
      return mEntity && mQuery;
    });
  }, [auditLogs, search, entityFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginated = useMemo(
    () => filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [filtered, safePage]
  );

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-display text-xl font-extrabold text-[#242424]">
          Platform Audit Logs ({auditLogs.length})
        </h2>
        <p className="text-xs sm:text-sm text-neutral-500">
          Append-only record of administrative actions across students,
          operators, vans, menus, orders, locations, and platform settings.
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-neutral-200 p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search audit ID, action, affected record, or reason..."
            aria-label="Search audit logs"
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#F5F5F5] text-sm focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#FC8019]"
          />
        </div>
        <select
          aria-label="Filter audit logs by entity type"
          value={entityFilter}
          onChange={(e) =>
            setEntityFilter(e.target.value as 'all' | AuditEntityType)
          }
          className="px-3 py-2 rounded-xl border border-neutral-200 bg-white text-sm font-semibold"
        >
          <option value="all">All Entities</option>
          <option value="student">Students</option>
          <option value="operator">Operators</option>
          <option value="van">Food Vans</option>
          <option value="menu_item">Menu Items</option>
          <option value="order">Orders</option>
          <option value="call_request">Call Requests</option>
          <option value="location">Campus Locations</option>
          <option value="platform_settings">Platform Settings</option>
        </select>
      </div>

      <div className="bg-white rounded-2xl border border-neutral-200 overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <FileClock className="w-7 h-7 text-neutral-400 mx-auto" />
            <p className="text-sm font-bold text-[#242424]">
              No audit entries recorded yet
            </p>
            <p className="text-xs text-neutral-500">
              Every administrative change (suspensions, approvals, menu edits,
              corrections, settings) is logged here permanently.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-neutral-200 bg-[#F5F5F5]/80 text-[11px] font-bold uppercase tracking-wider text-neutral-500">
                  <th className="py-3 px-4">Audit ID</th>
                  <th className="py-3 px-4">Actor</th>
                  <th className="py-3 px-4">Action</th>
                  <th className="py-3 px-4">Affected Record</th>
                  <th className="py-3 px-4">Reason &amp; Details</th>
                  <th className="py-3 px-4">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 text-xs">
                {paginated.map((log) => (
                  <tr key={log.auditId} className="hover:bg-[#FFF8F2]/40">
                    <td className="py-3 px-4 font-mono font-semibold text-neutral-600">
                      {log.auditId}
                    </td>
                    <td className="py-3 px-4 font-semibold text-[#242424]">
                      {log.adminEmail}
                    </td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded-md bg-[#FFF8F2] border border-[#FC8019]/25 text-[#FC8019] font-bold">
                        {log.action}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono text-neutral-700">
                      {log.entityType}: {log.entityId}
                    </td>
                    <td className="py-3 px-4">
                      {log.reason && (
                        <p className="font-semibold text-[#242424]">
                          {log.reason}
                        </p>
                      )}
                      {log.details && (
                        <p className="text-neutral-500">{log.details}</p>
                      )}
                    </td>
                    <td className="py-3 px-4 text-neutral-500 whitespace-nowrap">
                      {formatOrderDateTime(log.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {filtered.length > PAGE_SIZE && (
          <div className="px-4 py-3 border-t border-neutral-200 flex items-center justify-between text-xs text-neutral-600">
            <span>
              Showing {(safePage - 1) * PAGE_SIZE + 1}–
              {Math.min(safePage * PAGE_SIZE, filtered.length)} of{' '}
              {filtered.length} entries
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
    </div>
  );
}
