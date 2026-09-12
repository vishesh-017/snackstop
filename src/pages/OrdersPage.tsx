import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Clock,
  MapPin,
  ReceiptText,
  ShoppingBag,
  Truck,
} from 'lucide-react';
import { useSnackStop } from '../context/useSnackStop';
import { formatCustomisationSummary } from '../utils/cartUtils';
import {
  formatOrderDateTime,
  getStatusBadgeStyle,
} from '../utils/orderLifecycle';

export function OrdersPage() {
  const {
    orders,
    cartItems,
    totalCartCount,
    cartSubtotal,
    setIsCartDrawerOpen,
  } = useSnackStop();

  const activeOrders = orders.filter(
    (o) =>
      o.currentStatus !== 'Completed' &&
      o.currentStatus !== 'Order Rejected' &&
      o.currentStatus !== 'Order Cancelled'
  );
  const pastOrders = orders.filter(
    (o) =>
      o.currentStatus === 'Completed' ||
      o.currentStatus === 'Order Rejected' ||
      o.currentStatus === 'Order Cancelled'
  );

  return (
    <section className="py-8 sm:py-12 bg-[#F5F5F5]/60 min-h-[75vh] pb-24">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#FC8019] mb-1">
              Campus Pickup Orders
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#242424] tracking-tight">
              Your SnackStop Orders
            </h1>
          </div>
          <Link
            to="/van/the-frankie-stop"
            className="text-sm font-bold text-[#FC8019] hover:underline"
          >
            Order from a van →
          </Link>
        </div>

        {/* Active Bag Banner */}
        {cartItems.length > 0 && (
          <div className="rounded-2xl border border-[#FC8019]/30 bg-[#FFF8F2] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-white text-[#FC8019] flex items-center justify-center border border-[#FC8019]/20">
                <ShoppingBag className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-[#242424]">
                  {totalCartCount} {totalCartCount === 1 ? 'item' : 'items'} in
                  your bag (₹{cartSubtotal})
                </p>
                <p className="text-xs text-neutral-600">
                  Ready for checkout whenever you are.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setIsCartDrawerOpen(true)}
                className="px-3.5 py-2 rounded-xl border border-neutral-300 bg-white text-[#242424] text-xs font-bold hover:bg-[#F5F5F5] transition-colors cursor-pointer"
              >
                Inspect Bag
              </button>
              <Link
                to="/checkout"
                className="px-4 py-2 rounded-xl bg-[#FC8019] text-white text-xs font-bold hover:bg-[#E56E0C] transition-colors"
              >
                Checkout
              </Link>
            </div>
          </div>
        )}

        {orders.length === 0 ? (
          <div className="bg-white rounded-2xl border border-neutral-200 p-10 text-center space-y-3">
            <div className="w-14 h-14 rounded-2xl bg-[#FFF8F2] text-[#FC8019] flex items-center justify-center mx-auto">
              <ReceiptText className="w-7 h-7" />
            </div>
            <h2 className="font-display text-lg font-extrabold text-[#242424]">
              No orders placed yet
            </h2>
            <p className="text-sm text-neutral-500 max-w-md mx-auto">
              Explore nearby campus food vans, add snacks to your bag, and place
              a preorder to track it live here.
            </p>
            <div className="pt-2">
              <Link
                to="/"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#FC8019] hover:bg-[#E56E0C] text-white text-sm font-bold transition-colors"
              >
                Explore Nearby Vans
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-8">
            {activeOrders.length > 0 && (
              <div className="space-y-3">
                <h2 className="text-xs font-bold uppercase tracking-wider text-neutral-500">
                  Active Orders ({activeOrders.length})
                </h2>
                <div className="space-y-3">
                  {activeOrders.map((order) => (
                    <OrderSummaryCard key={order.orderId} order={order} />
                  ))}
                </div>
              </div>
            )}

            {pastOrders.length > 0 && (
              <div className="space-y-3">
                <h2 className="text-xs font-bold uppercase tracking-wider text-neutral-500">
                  Past Orders ({pastOrders.length})
                </h2>
                <div className="space-y-3">
                  {pastOrders.map((order) => (
                    <OrderSummaryCard key={order.orderId} order={order} />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

function OrderSummaryCard({
  order,
}: {
  order: ReturnType<typeof useSnackStop>['orders'][number];
}) {
  return (
    <div className="bg-white rounded-2xl border border-neutral-200 p-4 sm:p-5 shadow-xs hover:border-neutral-300 transition-colors space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="font-display text-base font-extrabold text-[#242424]">
            {order.orderId}
          </span>
          <span className="px-2.5 py-0.5 rounded-md bg-[#242424] text-[#FC8019] text-xs font-extrabold tracking-wider">
            Code: {order.pickupCode}
          </span>
        </div>
        <span
          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold border ${getStatusBadgeStyle(
            order.currentStatus
          )}`}
        >
          {order.currentStatus}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-neutral-600">
        <span className="inline-flex items-center gap-1 font-semibold text-[#242424]">
          <Truck className="w-3.5 h-3.5 text-[#FC8019]" />
          {order.vanName}
        </span>
        <span className="inline-flex items-center gap-1">
          <MapPin className="w-3.5 h-3.5 text-neutral-400" />
          {order.pickupLocation.label}
        </span>
        <span className="inline-flex items-center gap-1">
          <Clock className="w-3.5 h-3.5 text-neutral-400" />
          {order.pickupTime} • {formatOrderDateTime(order.createdAt)}
        </span>
      </div>

      <div className="text-xs text-neutral-600 space-y-1 pt-2 border-t border-neutral-100">
        {order.items.map((item) => {
          const custom = formatCustomisationSummary(
            item.selectedCustomisations
          );
          return (
            <div
              key={item.lineId}
              className="flex items-center justify-between gap-2"
            >
              <span>
                {item.productName} × {item.quantity}
                {custom ? ` (${custom})` : ''}
              </span>
              <span className="font-semibold text-[#242424]">
                ₹{item.lineTotal}
              </span>
            </div>
          );
        })}
      </div>

      <div className="pt-3 border-t border-neutral-100 flex flex-wrap items-center justify-between gap-3">
        <div className="text-sm">
          <span className="text-neutral-500 mr-2">{order.paymentMethod}</span>
          <span className="font-extrabold text-[#242424]">
            Total: ₹{order.totalAmount}
          </span>
        </div>

        <Link
          to={`/orders/${order.orderId}`}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FC8019] hover:bg-[#E56E0C] text-white text-xs font-bold transition-colors"
        >
          Track Order
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </div>
  );
}
