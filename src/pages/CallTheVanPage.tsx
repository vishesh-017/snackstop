import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Ban,
  Check,
  CheckCircle2,
  Clock,
  MapPin,
  Navigation,
  RefreshCw,
  Truck,
} from 'lucide-react';
import type { CallRequest, CallRequestStatus, Van } from '../types/snackstop';
import { useSnackStop } from '../context/useSnackStop';
import {
  CALL_REQUEST_PROGRESS_STEPS,
  getCallRequestTimestamp,
  getCallStatusBadgeStyle,
} from '../utils/callRequestLifecycle';
import {
  formatOrderDateTime,
  formatOrderTimestamp,
} from '../utils/orderLifecycle';
import { CallVanModal } from '../components/home/CallVanModal';

function getCallStepIcon(status: CallRequestStatus) {
  switch (status) {
    case 'Pending':
      return Clock;
    case 'Accepted':
      return CheckCircle2;
    case 'On the Way':
      return Truck;
    case 'Arrived':
      return MapPin;
    default:
      return Clock;
  }
}

export function CallTheVanPage() {
  const { requestId } = useParams<{ requestId?: string }>();
  const {
    vans,
    callRequests,
    getCallRequestById,
    cancelCallRequest,
  } = useSnackStop();

  const [modalVan, setModalVan] = useState<Van | null>(null);
  const [cancelError, setCancelError] = useState<string>('');

  const featuredRequest =
    (requestId ? getCallRequestById(requestId) : undefined) ?? callRequests[0];

  const eligibleVans = vans.filter(
    (v) => v.approvalStatus === 'Approved' && v.availability === 'Open'
  );

  const handleCancel = (req: CallRequest) => {
    const res = cancelCallRequest(req.requestId);
    if (!res.ok) {
      setCancelError(res.error ?? 'Could not cancel request.');
    } else {
      setCancelError('');
    }
  };

  return (
    <section className="py-8 sm:py-12 bg-[#F5F5F5]/60 min-h-[80vh] pb-24">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-neutral-600 hover:text-[#FC8019] transition-colors mb-2"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Student Home
            </Link>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#242424] tracking-tight">
              Call the Van &amp; Live Request Tracker
            </h1>
            <p className="text-sm text-neutral-500 mt-1">
              Request an available food van to your campus spot and track
              operator updates in real time.
            </p>
          </div>

          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white border border-neutral-200 text-xs font-semibold text-neutral-600">
            <RefreshCw className="w-3.5 h-3.5 text-[#0F8A45]" />
            <span>Operator-driven updates (no GPS simulation)</span>
          </div>
        </div>

        {/* Featured Request Tracker */}
        {featuredRequest ? (
          <div className="bg-white rounded-2xl border border-neutral-200 shadow-xs overflow-hidden">
            <div className="p-5 sm:p-6 border-b border-neutral-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h2 className="font-display text-xl font-extrabold text-[#242424]">
                    Request {featuredRequest.requestId}
                  </h2>
                  <span
                    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold border ${getCallStatusBadgeStyle(
                      featuredRequest.status
                    )}`}
                  >
                    {featuredRequest.status}
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-neutral-500">
                  Requested {formatOrderDateTime(featuredRequest.createdAt)} •{' '}
                  <span className="font-bold text-[#242424]">
                    {featuredRequest.vanName}
                  </span>
                </p>
              </div>

              {featuredRequest.status === 'Pending' && (
                <button
                  type="button"
                  onClick={() => handleCancel(featuredRequest)}
                  className="px-4 py-2 rounded-xl border border-red-200 text-red-600 hover:bg-red-50 text-xs font-bold transition-colors cursor-pointer self-start sm:self-auto"
                >
                  Cancel Request
                </button>
              )}
            </div>

            {cancelError && (
              <p className="mx-6 mt-4 text-xs font-semibold text-red-600 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
                {cancelError}
              </p>
            )}

            <div className="p-5 sm:p-6 grid grid-cols-1 md:grid-cols-12 gap-6">
              {/* Progress Tracker */}
              <div className="md:col-span-7">
                {featuredRequest.status === 'Rejected' ||
                featuredRequest.status === 'Cancelled' ? (
                  <div className="rounded-xl bg-red-50 border border-red-200 p-4 flex items-start gap-3">
                    {featuredRequest.status === 'Rejected' ? (
                      <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                    ) : (
                      <Ban className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                    )}
                    <div className="text-xs sm:text-sm text-red-800 space-y-1">
                      <p className="font-bold">
                        Request {featuredRequest.status}
                      </p>
                      <p>
                        {featuredRequest.status === 'Rejected'
                          ? 'The food van operator declined this move request.'
                          : 'You cancelled this pending Call the Van request.'}
                      </p>
                      <p className="text-xs text-red-600">
                        Updated at{' '}
                        {formatOrderDateTime(
                          featuredRequest.status === 'Rejected'
                            ? featuredRequest.rejectedAt
                            : featuredRequest.cancelledAt
                        )}
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-0">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-500 mb-4">
                      Request Progress
                    </h3>
                    {CALL_REQUEST_PROGRESS_STEPS.map((step, index) => {
                      const StepIcon = getCallStepIcon(step.status);
                      const currentIdx = CALL_REQUEST_PROGRESS_STEPS.findIndex(
                        (s) => s.status === featuredRequest.status
                      );
                      const isArrived = featuredRequest.status === 'Arrived';
                      const isCompleted = isArrived || index < currentIdx;
                      const isCurrent = !isArrived && index === currentIdx;
                      const isLast =
                        index === CALL_REQUEST_PROGRESS_STEPS.length - 1;
                      const ts = getCallRequestTimestamp(
                        featuredRequest,
                        step.status
                      );

                      return (
                        <div key={step.status} className="flex gap-4">
                          <div className="flex flex-col items-center">
                            <div
                              className={`w-9 h-9 rounded-full flex items-center justify-center border-2 shrink-0 ${
                                isCompleted
                                  ? 'bg-[#0F8A45] border-[#0F8A45] text-white'
                                  : isCurrent
                                    ? 'bg-[#FC8019] border-[#FC8019] text-white ring-4 ring-[#FC8019]/20'
                                    : 'bg-white border-neutral-200 text-neutral-400'
                              }`}
                            >
                              {isCompleted ? (
                                <Check className="w-4 h-4 stroke-[3]" />
                              ) : (
                                <StepIcon className="w-4 h-4" />
                              )}
                            </div>
                            {!isLast && (
                              <div
                                className={`w-0.5 flex-1 min-h-[26px] my-1 ${
                                  isCompleted ? 'bg-[#0F8A45]' : 'bg-neutral-200'
                                }`}
                              />
                            )}
                          </div>

                          <div
                            className={`pb-5 flex-1 min-w-0 ${
                              isLast ? 'pb-0' : ''
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <p
                                className={`text-sm font-bold ${
                                  isCurrent
                                    ? 'text-[#FC8019]'
                                    : isCompleted
                                      ? 'text-[#242424]'
                                      : 'text-neutral-400'
                                }`}
                              >
                                {step.shortTitle}
                              </p>
                              {ts && (
                                <span className="text-xs text-neutral-500 tabular-nums">
                                  {formatOrderTimestamp(ts)}
                                </span>
                              )}
                            </div>
                            <p
                              className={`text-xs mt-0.5 ${
                                isCurrent || isCompleted
                                  ? 'text-neutral-600'
                                  : 'text-neutral-400'
                              }`}
                            >
                              {step.studentMessage}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Request Metadata */}
              <div className="md:col-span-5 rounded-xl bg-[#F5F5F5]/80 p-4 space-y-3 text-sm h-fit">
                <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-500">
                  Request Details
                </h3>
                <div className="space-y-2.5 text-xs sm:text-sm">
                  <div>
                    <span className="text-xs text-neutral-400 block font-semibold">
                      Food Van
                    </span>
                    <span className="font-bold text-[#242424]">
                      {featuredRequest.vanName}
                    </span>
                  </div>
                  <div>
                    <span className="text-xs text-neutral-400 block font-semibold">
                      Requested Pickup Point
                    </span>
                    <span className="font-bold text-[#242424]">
                      {featuredRequest.requestedLocation}
                    </span>
                  </div>
                  <div>
                    <span className="text-xs text-neutral-400 block font-semibold">
                      Current Van Location
                    </span>
                    <span className="font-semibold text-[#242424]">
                      {featuredRequest.currentLocation}
                    </span>
                  </div>
                  <div>
                    <span className="text-xs text-neutral-400 block font-semibold">
                      Latest Update
                    </span>
                    <span className="font-semibold text-[#242424]">
                      {featuredRequest.statusHistory[
                        featuredRequest.statusHistory.length - 1
                      ]?.newStatus ?? featuredRequest.status}{' '}
                      at{' '}
                      {formatOrderTimestamp(
                        featuredRequest.statusHistory[
                          featuredRequest.statusHistory.length - 1
                        ]?.timestamp
                      )}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-neutral-200 p-8 text-center space-y-2">
            <Navigation className="w-8 h-8 text-[#FC8019] mx-auto" />
            <h2 className="font-display text-lg font-extrabold text-[#242424]">
              No Call the Van requests yet
            </h2>
            <p className="text-sm text-neutral-500 max-w-md mx-auto">
              Choose an open campus van below to request it near your hostel,
              main gate, canteen side, or academic block.
            </p>
          </div>
        )}

        {/* Request an Eligible Van */}
        <div className="space-y-3">
          <h2 className="font-display text-lg font-extrabold text-[#242424]">
            Request a Campus Van
          </h2>
          {eligibleVans.length === 0 ? (
            <div className="bg-white rounded-2xl border border-dashed border-neutral-300 p-6 text-center text-sm text-neutral-500">
              No food vans are currently marked Open for Call the Van requests.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {eligibleVans.map((van) => (
                <div
                  key={van.id}
                  className="bg-white rounded-2xl border border-neutral-200 p-4 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display text-base font-bold text-[#242424]">
                        {van.name}
                      </h3>
                      <span className="text-[11px] font-bold text-[#0F8A45]">
                        {van.availability}
                      </span>
                    </div>
                    <p className="text-xs text-neutral-500">{van.category}</p>
                    <p className="text-xs text-neutral-600 flex items-center gap-1 pt-1">
                      <MapPin className="w-3.5 h-3.5 text-[#FC8019] shrink-0" />
                      {van.currentLocation}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setModalVan(van)}
                    className="w-full py-2 px-3 rounded-xl bg-[#FC8019] hover:bg-[#E56E0C] text-white text-xs font-extrabold tracking-wide cursor-pointer"
                  >
                    CALL THE VAN
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* All Call Requests History */}
        {callRequests.length > 1 && (
          <div className="space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-neutral-500">
              Your Call Requests ({callRequests.length})
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {callRequests.map((req) => (
                <Link
                  key={req.requestId}
                  to={`/call-requests/${req.requestId}`}
                  className={`bg-white rounded-xl border p-4 flex items-center justify-between gap-3 hover:border-[#FC8019] transition-colors ${
                    featuredRequest?.requestId === req.requestId
                      ? 'border-[#FC8019] bg-[#FFF8F2]/40'
                      : 'border-neutral-200'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#242424] truncate">
                      {req.vanName} • {req.requestId}
                    </p>
                    <p className="text-xs text-neutral-500 truncate">
                      {req.requestedLocation}
                    </p>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border shrink-0 ${getCallStatusBadgeStyle(
                      req.status
                    )}`}
                  >
                    {req.status}
                  </span>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>

      <CallVanModal van={modalVan} onClose={() => setModalVan(null)} />
    </section>
  );
}
