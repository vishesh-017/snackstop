import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck } from 'lucide-react';
import { useSnackStop } from '../../context/useSnackStop';
import {
  formatOrderTimestamp,
  getStatusBadgeStyle,
} from '../../utils/orderLifecycle';
import { getCallStatusBadgeStyle } from '../../utils/callRequestLifecycle';
import type { CallRequestStatus, OrderStatus } from '../../types/snackstop';

export function NotificationBell() {
  const {
    studentNotifications,
    unreadNotificationCount,
    markNotificationRead,
    markAllNotificationsRead,
    setRole,
  } = useSnackStop();

  const [open, setOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  return (
    <div className="relative" ref={panelRef}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="relative inline-flex items-center justify-center w-9 h-9 rounded-xl border border-neutral-200 bg-white hover:border-[#FC8019]/50 hover:bg-[#FFF8F2] text-[#242424] transition-all cursor-pointer"
        aria-label={`Notifications (${unreadNotificationCount} unread)`}
        aria-expanded={open}
      >
        <Bell className="w-4 h-4 text-[#242424]" />
        {unreadNotificationCount > 0 && (
          <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#FC8019] text-white text-[10px] font-extrabold flex items-center justify-center tabular-nums shadow-xs">
            {unreadNotificationCount > 9 ? '9+' : unreadNotificationCount}
          </span>
        )}
      </button>

      {open && (
        <div
          className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-xl border border-neutral-200 overflow-hidden z-50"
          role="region"
          aria-label="Student notifications"
        >
          <div className="px-4 py-3 border-b border-neutral-100 flex items-center justify-between bg-[#FFF8F2]/60">
            <div>
              <h3 className="text-sm font-bold text-[#242424]">
                Campus Updates
              </h3>
              <p className="text-[11px] text-neutral-500">
                Order &amp; Call the Van notifications
              </p>
            </div>
            {unreadNotificationCount > 0 && (
              <button
                type="button"
                onClick={() => markAllNotificationsRead('student')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#FC8019] hover:underline cursor-pointer"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                Mark all read
              </button>
            )}
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-neutral-100">
            {studentNotifications.length === 0 ? (
              <div className="px-4 py-8 text-center">
                <p className="text-sm font-semibold text-[#242424]">
                  No notifications yet
                </p>
                <p className="text-xs text-neutral-500 mt-1">
                  Order updates and Call the Van updates appear here.
                </p>
              </div>
            ) : (
              studentNotifications.map((notif) => {
                const isCall = notif.kind === 'call_request';
                const targetUrl = isCall
                  ? `/call-requests/${notif.requestId}`
                  : `/orders/${notif.orderId}`;
                const badgeStyle = isCall
                  ? getCallStatusBadgeStyle(notif.status as CallRequestStatus)
                  : getStatusBadgeStyle(notif.status as OrderStatus);

                return (
                  <button
                    key={notif.id}
                    type="button"
                    onClick={() => {
                      markNotificationRead(notif.id);
                      setRole('student');
                      setOpen(false);
                      navigate(targetUrl);
                    }}
                    className={`w-full px-4 py-3 text-left hover:bg-[#F5F5F5] transition-colors flex items-start gap-3 cursor-pointer ${
                      notif.read ? 'bg-white' : 'bg-[#FFF8F2]/55'
                    }`}
                  >
                    <span
                      className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${
                        notif.read ? 'bg-neutral-300' : 'bg-[#FC8019]'
                      }`}
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-bold text-[#242424] truncate">
                          {notif.title}
                        </p>
                        <span className="text-[10px] text-neutral-400 shrink-0">
                          {formatOrderTimestamp(notif.createdAt)}
                        </span>
                      </div>
                      <p className="text-xs text-neutral-600 mt-0.5 leading-snug">
                        {notif.message}
                      </p>
                      <div className="mt-1.5 flex items-center gap-2">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold border ${badgeStyle}`}
                        >
                          {notif.status}
                        </span>
                        <span className="text-[10px] font-semibold text-neutral-400">
                          {isCall ? notif.requestId : notif.orderId}
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
