import { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  MapPin,
  Navigation,
  Truck,
  User,
  XCircle,
} from 'lucide-react';
import type { CallRequest, CallRequestStatus } from '../../types/snackstop';
import { useSnackStop } from '../../context/useSnackStop';
import { formatOrderDateTime } from '../../utils/orderLifecycle';
import { getCallStatusBadgeStyle } from '../../utils/callRequestLifecycle';

export function OperatorCallRequestsSection({ vanId }: { vanId: string }) {
  const { callRequests, updateCallRequestStatus } = useSnackStop();
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const vanRequests = callRequests.filter((r) => r.vanId === vanId);
  const pendingRequests = vanRequests.filter((r) => r.status === 'Pending');
  const activeRequests = vanRequests.filter(
    (r) => r.status === 'Accepted' || r.status === 'On the Way'
  );
  const pastRequests = vanRequests.filter(
    (r) =>
      r.status === 'Arrived' ||
      r.status === 'Rejected' ||
      r.status === 'Cancelled'
  );

  const handleAction = (
    request: CallRequest,
    nextStatus: CallRequestStatus,
    successMsg: string
  ) => {
    const res = updateCallRequestStatus({
      requestId: request.requestId,
      nextStatus,
      updatedBy: 'operator',
    });
    if (!res.ok) {
      setFeedback({
        type: 'error',
        message: res.error ?? 'Could not update request.',
      });
      return;
    }
    setFeedback({ type: 'success', message: successMsg });
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-xl font-extrabold text-[#242424]">
          Call the Van Requests ({vanRequests.length})
        </h2>
        <p className="text-xs sm:text-sm text-neutral-500">
          Review student requests to bring your food van to nearby campus
          pickup spots.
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
          <span className="inline-flex items-center gap-2">
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            {feedback.message}
          </span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-xs underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {vanRequests.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-neutral-300 p-10 text-center space-y-2">
          <Navigation className="w-7 h-7 text-neutral-400 mx-auto" />
          <p className="text-sm font-bold text-[#242424]">
            No Call the Van requests yet
          </p>
          <p className="text-xs text-neutral-500 max-w-md mx-auto">
            When a student clicks &ldquo;CALL THE VAN&rdquo; on your van card,
            their campus location request appears here immediately.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Pending */}
          {pendingRequests.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-500">
                Pending Requests ({pendingRequests.length})
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {pendingRequests.map((req) => (
                  <CallRequestCard
                    key={req.requestId}
                    request={req}
                    onAction={handleAction}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Accepted / On the Way */}
          {activeRequests.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-500">
                In Progress ({activeRequests.length})
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {activeRequests.map((req) => (
                  <CallRequestCard
                    key={req.requestId}
                    request={req}
                    onAction={handleAction}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Past (Arrived / Rejected / Cancelled) */}
          {pastRequests.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-500">
                Completed &amp; Past Requests ({pastRequests.length})
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {pastRequests.map((req) => (
                  <CallRequestCard
                    key={req.requestId}
                    request={req}
                    onAction={handleAction}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function CallRequestCard({
  request,
  onAction,
}: {
  request: CallRequest;
  onAction: (
    request: CallRequest,
    nextStatus: CallRequestStatus,
    successMsg: string
  ) => void;
}) {
  return (
    <article className="bg-white rounded-2xl border border-neutral-200 p-4 sm:p-5 shadow-xs space-y-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-display text-base font-extrabold text-[#242424]">
              {request.requestId}
            </span>
            <span
              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${getCallStatusBadgeStyle(
                request.status
              )}`}
            >
              {request.status}
            </span>
          </div>
          <p className="text-xs text-neutral-500 mt-1 flex items-center gap-1">
            <User className="w-3.5 h-3.5 text-neutral-400" />
            Student: {request.studentId}
          </p>
        </div>
        <span className="text-[11px] text-neutral-500 flex items-center gap-1 shrink-0">
          <Clock className="w-3.5 h-3.5 text-neutral-400" />
          {formatOrderDateTime(request.createdAt)}
        </span>
      </div>

      <div className="rounded-xl bg-[#F5F5F5]/80 p-3 space-y-1.5 text-xs">
        <p className="flex items-center gap-1.5 text-[#242424] font-bold">
          <MapPin className="w-3.5 h-3.5 text-[#FC8019]" />
          Requested Location: {request.requestedLocation}
        </p>
        <p className="flex items-center gap-1.5 text-neutral-600">
          <Truck className="w-3.5 h-3.5 text-neutral-400" />
          Van Location at Request: {request.currentLocation}
        </p>
      </div>

      {request.status === 'Pending' && (
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() =>
              onAction(
                request,
                'Accepted',
                `Accepted request ${request.requestId} for ${request.requestedLocation}.`
              )
            }
            className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-[#FC8019] hover:bg-[#E56E0C] text-white text-xs font-extrabold tracking-wide cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4" />
            ACCEPT REQUEST
          </button>
          <button
            type="button"
            onClick={() =>
              onAction(
                request,
                'Rejected',
                `Rejected request ${request.requestId}.`
              )
            }
            className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl border border-red-200 bg-white hover:bg-red-50 text-red-600 text-xs font-extrabold tracking-wide cursor-pointer"
          >
            <XCircle className="w-4 h-4" />
            REJECT REQUEST
          </button>
        </div>
      )}

      {request.status === 'Accepted' && (
        <button
          type="button"
          onClick={() =>
            onAction(
              request,
              'On the Way',
              `Marked ${request.requestId} as On the Way to ${request.requestedLocation}.`
            )
          }
          className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#6B21A8] hover:bg-purple-800 text-white text-xs font-extrabold tracking-wide cursor-pointer"
        >
          <Navigation className="w-4 h-4" />
          MARK ON THE WAY
        </button>
      )}

      {request.status === 'On the Way' && (
        <button
          type="button"
          onClick={() =>
            onAction(
              request,
              'Arrived',
              `Marked Arrived at ${request.requestedLocation}! Van location updated.`
            )
          }
          className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#0F8A45] hover:bg-emerald-700 text-white text-xs font-extrabold tracking-wide cursor-pointer"
        >
          <MapPin className="w-4 h-4" />
          MARK AS ARRIVED
        </button>
      )}
    </article>
  );
}
