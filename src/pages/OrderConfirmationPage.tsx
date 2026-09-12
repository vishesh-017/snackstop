import { Link, useParams } from 'react-router-dom';
import {
  CheckCircle2,
  Clock,
  CreditCard,
  MapPin,
  ReceiptText,
  Truck,
} from 'lucide-react';
import { useSnackStop } from '../context/useSnackStop';
import { formatCustomisationSummary } from '../utils/cartUtils';
import { VegBadge } from '../components/common/VegBadge';

export function OrderConfirmationPage() {
  const { orderId } = useParams<{ orderId: string }>();
  const { getOrderById, orders } = useSnackStop();

  const order = (orderId ? getOrderById(orderId) : undefined) ?? orders[0];

  if (!order) {
    return (
      <section className="py-16 bg-white">
        <div className="max-w-xl mx-auto px-4 text-center space-y-4">
          <h1 className="font-display text-2xl font-extrabold text-[#242424]">
            Order confirmation not found
          </h1>
          <p className="text-sm text-neutral-600">
            No saved demo order matches this reference. Place a preorder from
            any campus van menu to view your confirmation.
          </p>
          <Link
            to="/"
            className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-[#FC8019] text-white text-sm font-bold hover:bg-[#E56E0C] transition-colors"
          >
            Back to SnackStop
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className="py-8 sm:py-14 bg-[#F5F5F5]/60 min-h-[75vh] pb-24">
      <div className="max-w-2xl mx-auto px-4 sm:px-6">
        <div className="bg-white rounded-2xl border border-neutral-200 shadow-sm overflow-hidden">
          {/* Top Confirmation Banner */}
          <div className="bg-[#FFF8F2] border-b border-[#FC8019]/20 px-6 py-7 text-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-[#0F8A45]/10 text-[#0F8A45] flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-7 h-7" />
            </div>
            <div className="space-y-1">
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#6B21A8]/10 text-[#6B21A8]">
                {order.status}
              </span>
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#242424]">
                Your order is confirmed!
              </h1>
              <p className="text-sm text-neutral-600">
                Show your pickup code at the {order.vanName} counter when you
                arrive.
              </p>
            </div>

            {/* Order ID & Pickup Code Highlight */}
            <div className="pt-2 grid grid-cols-2 gap-3 max-w-md mx-auto">
              <div className="rounded-xl bg-white border border-neutral-200 px-4 py-3 text-left">
                <p className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">
                  Order ID
                </p>
                <p className="font-display text-base sm:text-lg font-extrabold text-[#242424] mt-0.5">
                  {order.id}
                </p>
              </div>
              <div className="rounded-xl bg-[#242424] text-white px-4 py-3 text-left">
                <p className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">
                  Pickup Code
                </p>
                <p className="font-display text-base sm:text-lg font-extrabold text-[#FC8019] tracking-wider mt-0.5">
                  {order.pickupCode}
                </p>
              </div>
            </div>
          </div>

          {/* Pickup & Van Details */}
          <div className="p-6 space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div className="flex items-start gap-2.5">
                <Truck className="w-4 h-4 text-[#FC8019] mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs font-semibold text-neutral-400">
                    Food Van
                  </p>
                  <p className="font-bold text-[#242424]">{order.vanName}</p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#FC8019] mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs font-semibold text-neutral-400">
                    Pickup Location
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
                    Selected Pickup Slot (Demo)
                  </p>
                  <p className="font-bold text-[#242424]">
                    {order.pickupSlot.label}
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

            {/* Ordered Items */}
            <div className="rounded-xl border border-neutral-200 bg-[#F5F5F5]/50 p-4 space-y-3">
              <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-neutral-500">
                <span>Ordered Items</span>
                <span>Amount</span>
              </div>

              <div className="space-y-2.5">
                {order.items.map((item) => {
                  const customSummary = formatCustomisationSummary(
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
                          {customSummary && (
                            <p className="text-xs text-neutral-500">
                              {customSummary}
                            </p>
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
                  ₹{order.subtotal}
                </span>
              </div>
            </div>

            {/* Actions */}
            <div className="flex flex-col sm:flex-row gap-3 pt-1">
              <Link
                to={`/orders/${order.id}`}
                className="flex-1 inline-flex items-center justify-center gap-2 py-3 px-5 rounded-xl bg-[#FC8019] hover:bg-[#E56E0C] text-white text-sm font-bold transition-colors"
              >
                <ReceiptText className="w-4 h-4" />
                Track My Order
              </Link>
              <Link
                to="/"
                className="flex-1 inline-flex items-center justify-center py-3 px-5 rounded-xl border border-neutral-300 hover:bg-[#F5F5F5] text-[#242424] text-sm font-semibold transition-colors"
              >
                Back to SnackStop
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
