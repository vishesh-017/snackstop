import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Ban,
  Check,
  CheckCircle2,
  ChefHat,
  Clock,
  CreditCard,
  History,
  MapPin,
  PackageCheck,
  ReceiptText,
  RefreshCw,
  ShoppingBag,
  Sparkles,
  Truck,
} from 'lucide-react';
import type { OrderStatus } from '../types/snackstop';
import { useSnackStop } from '../context/useSnackStop';
import { formatCustomisationSummary } from '../utils/cartUtils';
import {
  ORDER_PROGRESS_STEPS,
  formatOrderDateTime,
  formatOrderTimestamp,
  getStatusBadgeStyle,
  getStatusTimestamp,
} from '../utils/orderLifecycle';
import { VegBadge } from '../components/common/VegBadge';

function getStepIcon(status: OrderStatus) {
  switch (status) {
    case 'Order Placed':
      return ReceiptText;
    case 'Order Accepted':
      return CheckCircle2;
    case 'Preparing Food':
      return ChefHat;
    case 'Ready for Pickup':
      return ShoppingBag;
    case 'Picked Up':
      return PackageCheck;
    case 'Completed':
      return Sparkles;
    default:
      return Clock;
  }
}

export function OrderTrackingPage() {
  const { orderId } = useParams<{ orderId: string }>();
  const { getOrderById, cancelStudentOrder, setRole } = useSnackStop();
  const [cancelError, setCancelError] = useState<string>('');

  const order = orderId ? getOrderById(orderId) : undefined;

  if (!order) {
    return (
      <section className="py-16 bg-white">
        <div className="max-w-xl mx-auto px-4 text-center space-y-4">
          <h1 className="font-display text-2xl font-extrabold text-[#242424]">
            Order not found
          </h1>
          <p className="text-sm text-neutral-600">
            We couldn&apos;t locate order{' '}
            <span className="font-semibold text-[#242424]">{orderId}</span> in
            saved demo orders.
          </p>
          <div className="pt-2 flex flex-wrap justify-center gap-3">
            <Link
              to="/orders"
              className="px-5 py-2.5 rounded-xl bg-[#FC8019] text-white text-sm font-bold hover:bg-[#E56E0C] transition-colors"
            >
              View All Orders
            </Link>
            <Link
              to="/"
              className="px-5 py-2.5 rounded-xl border border-neutral-300 text-sm font-semibold text-[#242424] hover:bg-[#F5F5F5] transition-colors"
            >
              Back to Home
            </Link>
          </div>
        </div>
      </section>
    );
  }

  const currentStatus = order.currentStatus;
  const isRejected = currentStatus === 'Order Rejected';
  const isCancelled = currentStatus === 'Order Cancelled';
  const isCompleted = currentStatus === 'Completed';
  const isReady = currentStatus === 'Ready for Pickup';
  const canCancel = currentStatus === 'Order Placed';

  const currentStepIndex = ORDER_PROGRESS_STEPS.findIndex(
    (s) => s.status === currentStatus
  );

  const handleCancelOrder = () => {
    const res = cancelStudentOrder(order.orderId);
    if (!res.ok && res.error) {
      setCancelError(res.error);
    } else {
      setCancelError('');
    }
  };

  return (
    <section className="py-6 sm:py-10 bg-[#F5F5F5]/60 min-h-[80vh] pb-24">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/orders"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-neutral-600 hover:text-[#FC8019] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            All Orders
          </Link>

          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-neutral-200 text-xs font-semibold text-neutral-600">
            <RefreshCw className="w-3.5 h-3.5 text-[#0F8A45]" />
            <span>Live synced with food van operator</span>
          </div>
        </div>

        {/* Order Header Card */}
        <div className="bg-white rounded-2xl border border-neutral-200 shadow-xs overflow-hidden">
          <div className="p-5 sm:p-6 border-b border-neutral-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="font-display text-xl sm:text-2xl font-extrabold text-[#242424]">
                  Order {order.orderId}
                </h1>
                <span
                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold border ${getStatusBadgeStyle(
                    currentStatus
                  )}`}
                >
                  {currentStatus}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-neutral-500">
                Placed on {formatOrderDateTime(order.createdAt)} •{' '}
                <span className="font-semibold text-[#242424]">
                  {order.vanName}
                </span>
              </p>
            </div>

            {/* Pickup Code Box (always visible, highlighted when Ready) */}
            <div
              className={`rounded-xl px-4 py-3 border text-left sm:text-right shrink-0 ${
                isReady
                  ? 'bg-[#242424] border-[#242424] text-white shadow-sm'
                  : 'bg-[#FFF8F2] border-[#FC8019]/25 text-[#242424]'
              }`}
            >
              <p
                className={`text-[10px] font-bold uppercase tracking-wider ${
                  isReady ? 'text-neutral-400' : 'text-neutral-500'
                }`}
              >
                Pickup Code
              </p>
              <p className="font-display text-xl sm:text-2xl font-extrabold tracking-widest text-[#FC8019]">
                {order.pickupCode}
              </p>
            </div>
          </div>

          {/* Ready for Pickup Prominent Banner */}
          {isReady && (
            <div className="bg-emerald-50 border-b border-emerald-200 px-5 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#0F8A45] text-white flex items-center justify-center shrink-0">
                  <ShoppingBag className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-sm sm:text-base font-extrabold text-[#0F8A45]">
                    Show this code to the food van operator.
                  </p>
                  <p className="text-xs sm:text-sm text-emerald-900 mt-0.5">
                    Pick up at <span className="font-bold">{order.vanName}</span>{' '}
                    — {order.pickupLocation.label}
                  </p>
                </div>
              </div>
              <div className="px-3.5 py-2 rounded-xl bg-white border border-emerald-300 text-center shrink-0">
                <span className="block text-[10px] font-bold uppercase text-neutral-500">
                  Counter Code
                </span>
                <span className="font-display text-lg font-extrabold text-[#242424] tracking-wider">
                  {order.pickupCode}
                </span>
              </div>
            </div>
          )}

          {/* Completed Banner */}
          {isCompleted && (
            <div className="bg-[#FFF8F2] border-b border-[#FC8019]/20 px-5 sm:px-6 py-5 space-y-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#0F8A45] text-white flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-display text-lg sm:text-xl font-extrabold text-[#242424]">
                    Your order has been completed!
                  </h2>
                  <p className="text-sm text-neutral-600 mt-0.5">
                    Enjoy your meal! Thank you for ordering with SnackStop.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs bg-white rounded-xl border border-neutral-200 p-3.5">
                <div>
                  <span className="text-neutral-400 block font-semibold">
                    Order ID
                  </span>
                  <span className="font-bold text-[#242424]">
                    {order.orderId}
                  </span>
                </div>
                <div>
                  <span className="text-neutral-400 block font-semibold">
                    Food Van
                  </span>
                  <span className="font-bold text-[#242424]">
                    {order.vanName}
                  </span>
                </div>
                <div>
                  <span className="text-neutral-400 block font-semibold">
                    Completed At
                  </span>
                  <span className="font-bold text-[#242424]">
                    {formatOrderTimestamp(order.completedAt) || 'Just now'}
                  </span>
                </div>
                <div>
                  <span className="text-neutral-400 block font-semibold">
                    Total Amount
                  </span>
                  <span className="font-bold text-[#242424]">
                    ₹{order.totalAmount} ({order.currentStatus})
                  </span>
                </div>
              </div>

              <div>
                <Link
                  to="/"
                  onClick={() => setRole('student')}
                  className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-[#FC8019] hover:bg-[#E56E0C] text-white text-sm font-bold transition-colors"
                >
                  Back to Home
                </Link>
              </div>
            </div>
          )}

          {/* Rejected / Cancelled Banner */}
          {(isRejected || isCancelled) && (
            <div className="bg-red-50 border-b border-red-200 px-5 sm:px-6 py-4 flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-red-100 text-red-700 flex items-center justify-center shrink-0">
                {isRejected ? (
                  <AlertTriangle className="w-5 h-5" />
                ) : (
                  <Ban className="w-5 h-5" />
                )}
              </div>
              <div className="space-y-1">
                <h2 className="text-sm sm:text-base font-extrabold text-red-800">
                  {isRejected
                    ? 'Order Rejected by Food Van Operator'
                    : 'Order Cancelled'}
                </h2>
                <p className="text-xs sm:text-sm text-red-700">
                  {isRejected
                    ? order.rejectionReason ||
                      'The food van could not fulfil this order right now. Your order record has been preserved.'
                    : 'This order was cancelled before preparation started.'}
                </p>
                <p className="text-xs text-red-600 font-medium">
                  Updated at{' '}
                  {formatOrderDateTime(
                    isRejected ? order.rejectedAt : order.cancelledAt
                  )}
                </p>
              </div>
            </div>
          )}

          {/* Live Progress Tracker */}
          {!isRejected && !isCancelled && (
            <div className="p-5 sm:p-6">
              <h2 className="text-xs font-bold uppercase tracking-wider text-neutral-500 mb-5">
                Live Order Progress
              </h2>

              <div className="space-y-0">
                {ORDER_PROGRESS_STEPS.map((step, index) => {
                  const StepIcon = getStepIcon(step.status);
                  const stepTimestamp = getStatusTimestamp(order, step.status);
                  const isStepCompleted =
                    isCompleted || index < currentStepIndex;
                  const isStepCurrent =
                    !isCompleted && index === currentStepIndex;
                  const isLast = index === ORDER_PROGRESS_STEPS.length - 1;

                  return (
                    <div key={step.status} className="flex gap-4">
                      {/* Vertical Stepper Line + Icon */}
                      <div className="flex flex-col items-center">
                        <div
                          className={`w-9 h-9 rounded-full flex items-center justify-center border-2 shrink-0 transition-colors ${
                            isStepCompleted
                              ? 'bg-[#0F8A45] border-[#0F8A45] text-white'
                              : isStepCurrent
                                ? 'bg-[#FC8019] border-[#FC8019] text-white ring-4 ring-[#FC8019]/20'
                                : 'bg-white border-neutral-200 text-neutral-400'
                          }`}
                        >
                          {isStepCompleted ? (
                            <Check className="w-4 h-4 stroke-[3]" />
                          ) : (
                            <StepIcon className="w-4 h-4" />
                          )}
                        </div>
                        {!isLast && (
                          <div
                            className={`w-0.5 flex-1 min-h-[28px] my-1 ${
                              isStepCompleted
                                ? 'bg-[#0F8A45]'
                                : 'bg-neutral-200'
                            }`}
                          />
                        )}
                      </div>

                      {/* Step Content */}
                      <div className={`pb-6 flex-1 min-w-0 ${isLast ? 'pb-1' : ''}`}>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p
                            className={`text-sm font-bold ${
                              isStepCurrent
                                ? 'text-[#FC8019]'
                                : isStepCompleted
                                  ? 'text-[#242424]'
                                  : 'text-neutral-400'
                            }`}
                          >
                            {step.shortTitle}
                            {isStepCurrent && (
                              <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#FFF8F2] text-[#FC8019] border border-[#FC8019]/30">
                                Current
                              </span>
                            )}
                          </p>
                          {stepTimestamp && (
                            <span className="text-xs font-medium text-neutral-500 tabular-nums">
                              {formatOrderTimestamp(stepTimestamp)}
                            </span>
                          )}
                        </div>
                        <p
                          className={`text-xs sm:text-sm mt-0.5 ${
                            isStepCurrent || isStepCompleted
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
            </div>
          )}
        </div>

        {/* Order Information & Items Grid */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
          {/* Details */}
          <div className="md:col-span-5 bg-white rounded-2xl border border-neutral-200 p-5 space-y-4">
            <h2 className="font-display text-base font-extrabold text-[#242424]">
              Pickup Details
            </h2>
            <div className="space-y-3 text-sm">
              <div className="flex items-start gap-2.5">
                <Truck className="w-4 h-4 text-[#FC8019] mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs font-semibold text-neutral-400">
                    Food Van
                  </p>
                  <p className="font-bold text-[#242424]">{order.vanName}</p>
                  <p className="text-xs text-neutral-500">
                    {order.vanSpotNote}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#FC8019] mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs font-semibold text-neutral-400">
                    Selected Pickup Location
                  </p>
                  <p className="font-bold text-[#242424]">
                    {order.pickupLocation.label}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Clock className="w-4 h-4 text-[#FC8019] mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs font-semibold text-neutral-400">
                    Selected Pickup Time
                  </p>
                  <p className="font-bold text-[#242424]">
                    {order.pickupTime}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <CreditCard className="w-4 h-4 text-[#FC8019] mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs font-semibold text-neutral-400">
                    Payment Method
                  </p>
                  <p className="font-bold text-[#242424]">
                    {order.paymentMethod}
                  </p>
                </div>
              </div>
            </div>

            {canCancel && (
              <div className="pt-3 border-t border-neutral-100 space-y-2">
                {cancelError && (
                  <p className="text-xs text-red-600 font-semibold">
                    {cancelError}
                  </p>
                )}
                <button
                  type="button"
                  onClick={handleCancelOrder}
                  className="w-full py-2 px-3 rounded-xl border border-red-200 text-red-600 hover:bg-red-50 text-xs font-bold transition-colors cursor-pointer"
                >
                  Cancel Order
                </button>
              </div>
            )}
          </div>

          {/* Ordered Items & Status History */}
          <div className="md:col-span-7 space-y-6">
            <div className="bg-white rounded-2xl border border-neutral-200 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-extrabold text-[#242424]">
                  Ordered Items
                </h2>
                <span className="text-xs font-semibold text-neutral-500">
                  {order.items.reduce((sum, i) => sum + i.quantity, 0)} items
                </span>
              </div>

              <div className="space-y-3">
                {order.items.map((item) => {
                  const custom = formatCustomisationSummary(
                    item.selectedCustomisations
                  );
                  return (
                    <div
                      key={item.lineId}
                      className="flex items-start justify-between gap-3 text-sm"
                    >
                      <div className="flex items-start gap-2 min-w-0">
                        <VegBadge className="mt-0.5" />
                        <div className="min-w-0">
                          <p className="font-semibold text-[#242424]">
                            {item.productName} × {item.quantity}
                          </p>
                          {custom && (
                            <p className="text-xs text-neutral-500">{custom}</p>
                          )}
                        </div>
                      </div>
                      <span className="font-bold text-[#242424] shrink-0">
                        ₹{item.lineTotal}
                      </span>
                    </div>
                  );
                })}
              </div>

              <div className="pt-3 border-t border-neutral-200 flex items-center justify-between">
                <span className="text-sm font-bold text-[#242424]">
                  Total Amount
                </span>
                <span className="font-display text-lg font-extrabold text-[#242424]">
                  ₹{order.totalAmount}
                </span>
              </div>
            </div>

            {/* Status History */}
            <div className="bg-white rounded-2xl border border-neutral-200 p-5 space-y-3">
              <div className="flex items-center gap-2">
                <History className="w-4 h-4 text-neutral-500" />
                <h2 className="font-display text-sm font-extrabold text-[#242424]">
                  Status History
                </h2>
              </div>
              <div className="space-y-2 text-xs">
                {order.statusHistory.map((entry, idx) => (
                  <div
                    key={`${entry.newStatus}-${entry.timestamp}-${idx}`}
                    className="flex flex-wrap items-center justify-between gap-2 py-1.5 border-b border-neutral-100 last:border-b-0"
                  >
                    <div>
                      <span className="font-bold text-[#242424]">
                        {entry.newStatus}
                      </span>
                      {entry.previousStatus && (
                        <span className="text-neutral-400">
                          {' '}
                          (from {entry.previousStatus})
                        </span>
                      )}
                      {entry.note && (
                        <p className="text-[11px] text-neutral-500">
                          {entry.note}
                        </p>
                      )}
                    </div>
                    <div className="text-right text-neutral-500">
                      <span className="capitalize">{entry.updatedBy}</span> •{' '}
                      <span className="tabular-nums">
                        {formatOrderTimestamp(entry.timestamp)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
