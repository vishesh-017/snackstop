import { Link } from 'react-router-dom';
import { BellRing, X } from 'lucide-react';
import { useSnackStop } from '../../context/useSnackStop';

export function StatusToastBanner() {
  const {
    role,
    latestToastNotification,
    dismissToastNotification,
    markNotificationRead,
  } = useSnackStop();

  if (
    !latestToastNotification ||
    role === 'operator' ||
    latestToastNotification.audience !== 'student'
  ) {
    return null;
  }

  const isCall = latestToastNotification.kind === 'call_request';
  const targetUrl = isCall
    ? `/call-requests/${latestToastNotification.requestId}`
    : `/orders/${latestToastNotification.orderId}`;

  return (
    <div
      className="fixed bottom-20 md:bottom-5 right-4 left-4 sm:left-auto sm:w-96 z-40"
      role="status"
      aria-live="polite"
    >
      <div className="rounded-2xl bg-[#242424] text-white p-4 shadow-xl border border-white/10 flex items-start gap-3">
        <div className="w-9 h-9 rounded-xl bg-[#FC8019] text-white flex items-center justify-center shrink-0">
          <BellRing className="w-4 h-4" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-xs font-bold text-[#FC8019] uppercase tracking-wider">
            {latestToastNotification.vanName}
          </p>
          <p className="text-sm font-bold text-white mt-0.5">
            {latestToastNotification.title}
          </p>
          <p className="text-xs text-neutral-300 mt-0.5 leading-snug">
            {latestToastNotification.message}
          </p>
          <Link
            to={targetUrl}
            onClick={() => {
              markNotificationRead(latestToastNotification.id);
              dismissToastNotification();
            }}
            className="inline-block mt-2 text-xs font-bold text-[#FC8019] hover:underline"
          >
            {isCall
              ? `Track request ${latestToastNotification.requestId} →`
              : `Track order ${latestToastNotification.orderId} →`}
          </Link>
        </div>
        <button
          type="button"
          onClick={dismissToastNotification}
          className="p-1 rounded-lg text-neutral-400 hover:text-white cursor-pointer shrink-0"
          aria-label="Dismiss notification"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
