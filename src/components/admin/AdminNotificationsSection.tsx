import { Bell, CheckCheck } from 'lucide-react';
import { useSnackStop } from '../../context/useSnackStop';
import { formatOrderDateTime } from '../../utils/orderLifecycle';

export function AdminNotificationsSection() {
  const {
    adminNotifications,
    unreadAdminNotificationCount,
    markNotificationRead,
    markAllNotificationsRead,
  } = useSnackStop();

  return (
    <div className="space-y-5 max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-extrabold text-[#242424]">
            Platform Notifications &amp; Alerts ({adminNotifications.length})
          </h2>
          <p className="text-xs sm:text-sm text-neutral-500">
            Persisted alerts generated directly from platform events (orders,
            van approvals, operator updates, Call the Van requests, and system
            changes).
          </p>
        </div>

        {unreadAdminNotificationCount > 0 && (
          <button
            type="button"
            onClick={() => markAllNotificationsRead('admin')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FFF8F2] border border-[#FC8019]/30 text-xs font-bold text-[#FC8019] hover:bg-[#FC8019] hover:text-white transition-colors cursor-pointer shrink-0"
          >
            <CheckCheck className="w-4 h-4" />
            Mark all as read ({unreadAdminNotificationCount})
          </button>
        )}
      </div>

      <div className="bg-white rounded-2xl border border-neutral-200 overflow-hidden divide-y divide-neutral-100">
        {adminNotifications.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <Bell className="w-7 h-7 text-neutral-400 mx-auto" />
            <p className="text-sm font-bold text-[#242424]">
              No platform alerts recorded yet
            </p>
            <p className="text-xs text-neutral-500">
              Platform activity—such as new orders, van approvals, and Call the
              Van requests—appears here automatically.
            </p>
          </div>
        ) : (
          adminNotifications.map((notif) => (
            <div
              key={notif.id}
              className={`p-4 flex items-start justify-between gap-4 ${
                notif.read ? 'bg-white' : 'bg-[#FFF8F2]/55'
              }`}
            >
              <div className="flex items-start gap-3 min-w-0">
                <span
                  className={`mt-1.5 w-2.5 h-2.5 rounded-full shrink-0 ${
                    notif.read ? 'bg-neutral-300' : 'bg-[#FC8019]'
                  }`}
                />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-bold text-[#242424]">
                      {notif.title}
                    </p>
                    <span className="px-2 py-0.5 rounded-full bg-[#F5F5F5] text-[10px] font-bold text-neutral-600 uppercase">
                      {notif.kind.replace('_', ' ')}
                    </span>
                  </div>
                  <p className="text-xs text-neutral-600 mt-0.5">
                    {notif.message}
                  </p>
                  <p className="text-[11px] text-neutral-400 mt-1">
                    {formatOrderDateTime(notif.createdAt)}
                  </p>
                </div>
              </div>

              {!notif.read && (
                <button
                  type="button"
                  onClick={() => markNotificationRead(notif.id)}
                  className="text-xs font-bold text-[#FC8019] hover:underline shrink-0 cursor-pointer"
                >
                  Mark read
                </button>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
