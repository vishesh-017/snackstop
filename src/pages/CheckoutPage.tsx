import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  Clock,
  CreditCard,
  MapPin,
  Minus,
  Plus,
  ShoppingBag,
  Truck,
} from 'lucide-react';
import {
  DEMO_PAYMENT_METHODS,
  PICKUP_LOCATIONS,
  PICKUP_SLOTS,
} from '../data/snackstopData';
import type { PaymentMethod } from '../types/snackstop';
import { useSnackStop } from '../context/useSnackStop';
import { formatCustomisationSummary } from '../utils/cartUtils';
import { VegBadge } from '../components/common/VegBadge';
import { SafeImage } from '../components/common/SafeImage';

export function CheckoutPage() {
  const {
    vans,
    enabledCampusLocations,
    cart,
    cartItems,
    cartSubtotal,
    totalCartCount,
    selectedLocation,
    incrementCartLine,
    decrementCartLine,
    removeCartLine,
    isProductAvailable,
    cartHasUnavailableItems,
    placeOrder,
  } = useSnackStop();

  const availablePickupOptions = useMemo(() => {
    const enabledNames = new Set(enabledCampusLocations.map((l) => l.name));
    const filtered = PICKUP_LOCATIONS.filter((p) => enabledNames.has(p.label));
    return filtered.length > 0 ? filtered : PICKUP_LOCATIONS;
  }, [enabledCampusLocations]);

  const navigate = useNavigate();

  const activeVan = useMemo(() => {
    if (!cart.vanId) return null;
    return vans.find((v) => v.id === cart.vanId) ?? null;
  }, [vans, cart.vanId]);

  const supportedPayments = useMemo(() => {
    const allowed = activeVan?.supportedPaymentMethods;
    if (!allowed || allowed.length === 0) return DEMO_PAYMENT_METHODS;
    return DEMO_PAYMENT_METHODS.filter((m) => allowed.includes(m.id));
  }, [activeVan]);

  const [selectedPickupId, setSelectedPickupId] = useState<string>(() => {
    if (PICKUP_LOCATIONS.some((loc) => loc.id === selectedLocation.id)) {
      return selectedLocation.id;
    }
    return activeVan?.pickupLocationId ?? PICKUP_LOCATIONS[0].id;
  });

  const [selectedSlotId, setSelectedSlotId] = useState<string>(
    PICKUP_SLOTS[0].id
  );
  const [selectedPayment, setSelectedPayment] =
    useState<PaymentMethod>('UPI (Demo)');
  const [validationError, setValidationError] = useState<string>('');

  const chosenPickupLocation = useMemo(
    () =>
      availablePickupOptions.find((l) => l.id === selectedPickupId) ??
      availablePickupOptions[0],
    [availablePickupOptions, selectedPickupId]
  );

  const chosenPickupSlot = useMemo(
    () =>
      PICKUP_SLOTS.find((s) => s.id === selectedSlotId) ?? PICKUP_SLOTS[0],
    [selectedSlotId]
  );

  if (cartItems.length === 0) {
    return (
      <section className="py-16 bg-white">
        <div className="max-w-xl mx-auto px-4 text-center space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-[#FFF8F2] text-[#FC8019] flex items-center justify-center mx-auto">
            <ShoppingBag className="w-8 h-8" />
          </div>
          <h1 className="font-display text-2xl font-extrabold text-[#242424]">
            Your cart is empty
          </h1>
          <p className="text-sm text-neutral-600">
            Add snacks or combos from a nearby campus van before heading to
            checkout.
          </p>
          <div className="pt-2 flex flex-wrap justify-center gap-3">
            <Link
              to="/van/the-frankie-stop"
              className="px-5 py-2.5 rounded-xl bg-[#FC8019] text-white text-sm font-bold hover:bg-[#E56E0C] transition-colors"
            >
              Browse The Frankie Stop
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

  const vanDefaultPickup = PICKUP_LOCATIONS.find(
    (loc) => loc.id === activeVan?.pickupLocationId
  );
  const locationsDiffer =
    selectedLocation.id !== chosenPickupLocation.id ||
    (vanDefaultPickup && vanDefaultPickup.id !== chosenPickupLocation.id);

  const handleConfirmOrder = () => {
    if (cartItems.length === 0) {
      setValidationError('Your cart is empty. Please add at least one item.');
      return;
    }
    if (cartHasUnavailableItems) {
      setValidationError(
        'One or more items in your bag are currently unavailable. Please remove them first.'
      );
      return;
    }
    if (!chosenPickupLocation || !chosenPickupSlot) {
      setValidationError('Please select both a pickup location and time slot.');
      return;
    }

    setValidationError('');
    const result = placeOrder({
      pickupLocation: chosenPickupLocation,
      pickupSlot: chosenPickupSlot,
      paymentMethod: supportedPayments.some((p) => p.id === selectedPayment)
        ? selectedPayment
        : supportedPayments[0].id,
    });

    if (!result.ok) {
      setValidationError(result.error ?? 'Could not place order.');
      return;
    }

    if (result.order) {
      navigate(`/order-confirmation/${result.order.id}`);
    }
  };

  return (
    <section className="py-8 sm:py-12 bg-[#F5F5F5]/60 min-h-[75vh] pb-24">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-6">
          <Link
            to={activeVan ? `/van/${activeVan.id}` : '/'}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-neutral-600 hover:text-[#FC8019] transition-colors mb-3"
          >
            <ArrowLeft className="w-4 h-4" />
            {activeVan ? `Back to ${activeVan.name} menu` : 'Back to Student Home'}
          </Link>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#242424] tracking-tight">
            Almost there. Your food is getting ready.
          </h1>
          <p className="text-sm text-neutral-500 mt-1">
            Review your pickup order, choose your campus bay and slot, and
            confirm in demo mode.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* Left Column: Pickup Location, Time Slot & Payment */}
          <div className="lg:col-span-7 space-y-6">
            {/* B. Pickup Location */}
            <div className="bg-white rounded-2xl border border-neutral-200 p-5 sm:p-6 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-[#FFF8F2] text-[#FC8019] flex items-center justify-center shrink-0">
                    <MapPin className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="font-display text-base sm:text-lg font-bold text-[#242424]">
                      Pickup location
                    </h2>
                    <p className="text-xs text-neutral-500">
                      Choose where you will collect your order on campus
                    </p>
                  </div>
                </div>
              </div>

              {locationsDiffer && activeVan && (
                <div className="rounded-xl bg-[#FFF8F2] border border-[#FC8019]/25 px-3.5 py-2.5 text-xs text-neutral-700 space-y-1">
                  <p>
                    <span className="font-bold text-[#242424]">
                      Your selected campus area:
                    </span>{' '}
                    {selectedLocation.label}
                  </p>
                  <p>
                    <span className="font-bold text-[#242424]">
                      {activeVan.name} van spot:
                    </span>{' '}
                    {activeVan.spotNote}
                  </p>
                </div>
              )}

              <div className="space-y-2.5">
                {availablePickupOptions.map((loc) => {
                  const active = loc.id === selectedPickupId;
                  return (
                    <label
                      key={loc.id}
                      onClick={() => setSelectedPickupId(loc.id)}
                      className={`flex items-center justify-between gap-3 p-3.5 rounded-xl border transition-all cursor-pointer ${
                        active
                          ? 'border-[#FC8019] bg-[#FFF8F2]'
                          : 'border-neutral-200 hover:border-neutral-300'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${
                            active ? 'border-[#FC8019]' : 'border-neutral-300'
                          }`}
                        >
                          {active && (
                            <span className="w-2 h-2 rounded-full bg-[#FC8019]" />
                          )}
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-[#242424]">
                            {loc.label}
                          </p>
                          <p className="text-xs text-neutral-500">{loc.bayHint}</p>
                        </div>
                      </div>
                      {vanDefaultPickup?.id === loc.id && (
                        <span className="px-2 py-0.5 rounded-md bg-white border border-neutral-200 text-[11px] font-semibold text-[#0F8A45] shrink-0">
                          Van bay
                        </span>
                      )}
                    </label>
                  );
                })}
              </div>
            </div>

            {/* C. Pickup Time */}
            <div className="bg-white rounded-2xl border border-neutral-200 p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-[#FFF8F2] text-[#FC8019] flex items-center justify-center shrink-0">
                    <Clock className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="font-display text-base sm:text-lg font-bold text-[#242424]">
                      Pickup time
                    </h2>
                    <p className="text-xs text-neutral-500">
                      Illustrative demo pickup estimates, not live kitchen timers
                    </p>
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-[#6B21A8]/10 text-[#6B21A8] text-[11px] font-semibold shrink-0">
                  Demo Estimate
                </span>
              </div>

              <div className="space-y-2.5">
                {PICKUP_SLOTS.map((slot) => {
                  const active = slot.id === selectedSlotId;
                  return (
                    <label
                      key={slot.id}
                      onClick={() => setSelectedSlotId(slot.id)}
                      className={`flex items-center justify-between gap-3 p-3.5 rounded-xl border transition-all cursor-pointer ${
                        active
                          ? 'border-[#FC8019] bg-[#FFF8F2]'
                          : 'border-neutral-200 hover:border-neutral-300'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${
                            active ? 'border-[#FC8019]' : 'border-neutral-300'
                          }`}
                        >
                          {active && (
                            <span className="w-2 h-2 rounded-full bg-[#FC8019]" />
                          )}
                        </span>
                        <div>
                          <p className="text-sm font-bold text-[#242424]">
                            {slot.label}
                          </p>
                          <p className="text-xs text-neutral-500">
                            {slot.estimateNote}
                          </p>
                        </div>
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* D. Payment Method */}
            <div className="bg-white rounded-2xl border border-neutral-200 p-5 sm:p-6 space-y-4">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#FFF8F2] text-[#FC8019] flex items-center justify-center shrink-0">
                  <CreditCard className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-display text-base sm:text-lg font-bold text-[#242424]">
                    Payment method
                  </h2>
                  <p className="text-xs text-neutral-500">
                    Demo payment options only — no real money or card details
                    collected
                  </p>
                </div>
              </div>

              <div className="space-y-2.5">
                {supportedPayments.map((method) => {
                  const active =
                    (supportedPayments.some((p) => p.id === selectedPayment)
                      ? selectedPayment
                      : supportedPayments[0]?.id) === method.id;
                  return (
                    <label
                      key={method.id}
                      onClick={() => setSelectedPayment(method.id)}
                      className={`flex items-center justify-between gap-3 p-3.5 rounded-xl border transition-all cursor-pointer ${
                        active
                          ? 'border-[#FC8019] bg-[#FFF8F2]'
                          : 'border-neutral-200 hover:border-neutral-300'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${
                            active ? 'border-[#FC8019]' : 'border-neutral-300'
                          }`}
                        >
                          {active && (
                            <span className="w-2 h-2 rounded-full bg-[#FC8019]" />
                          )}
                        </span>
                        <div>
                          <p className="text-sm font-bold text-[#242424]">
                            {method.label}
                          </p>
                          <p className="text-xs text-neutral-500">
                            {method.hint}
                          </p>
                        </div>
                      </div>
                      {active && (
                        <Check className="w-4 h-4 text-[#FC8019] shrink-0" />
                      )}
                    </label>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right Column: A. Order Summary + E. Confirm Order */}
          <div className="lg:col-span-5 lg:sticky lg:top-28">
            <div className="bg-white rounded-2xl border border-neutral-200 p-5 sm:p-6 shadow-xs space-y-5">
              <div className="flex items-center justify-between pb-3 border-b border-neutral-100">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#FC8019]">
                    Order Summary
                  </p>
                  <h2 className="font-display text-lg font-extrabold text-[#242424] flex items-center gap-1.5 mt-0.5">
                    <Truck className="w-4 h-4 text-[#FC8019]" />
                    {cart.vanName}
                  </h2>
                </div>
                <span className="text-xs font-semibold text-neutral-500">
                  {totalCartCount} {totalCartCount === 1 ? 'item' : 'items'}
                </span>
              </div>

              <div className="space-y-3 max-h-[340px] overflow-y-auto pr-1">
                {cartItems.map((item) => {
                  const customSummary = formatCustomisationSummary(
                    item.selectedCustomisations
                  );
                  const available = isProductAvailable(item.product.id);
                  return (
                    <div
                      key={item.lineId}
                      className="flex items-start justify-between gap-3 pb-3 border-b border-neutral-100 last:border-b-0 last:pb-0"
                    >
                      <div className="flex items-start gap-2.5 min-w-0">
                        <SafeImage
                          src={item.product.image}
                          alt={item.product.name}
                          className="w-12 h-12 rounded-lg object-cover shrink-0 bg-[#F5F5F5]"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            {item.product.isVeg && <VegBadge />}
                            <p className="text-sm font-bold text-[#242424] truncate">
                              {item.product.name}
                            </p>
                          </div>
                          {!available && (
                            <button
                              type="button"
                              onClick={() => removeCartLine(item.lineId)}
                              className="text-[11px] font-bold text-red-600 underline mt-0.5 cursor-pointer"
                            >
                              Unavailable — Remove item
                            </button>
                          )}
                          {customSummary && (
                            <p className="text-xs text-neutral-500 mt-0.5">
                              {customSummary}
                            </p>
                          )}
                          <p className="text-xs text-neutral-500 mt-0.5">
                            ₹{item.unitPrice} each
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-col items-end gap-1 shrink-0">
                        <div className="inline-flex items-center rounded-lg border border-neutral-200 bg-[#F5F5F5]">
                          <button
                            type="button"
                            onClick={() => decrementCartLine(item.lineId)}
                            className="p-1 text-[#242424] hover:text-[#FC8019] cursor-pointer"
                            aria-label={`Decrease quantity of ${item.product.name}`}
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="px-2 text-xs font-bold tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            disabled={!available}
                            onClick={() => incrementCartLine(item.lineId)}
                            className={`p-1 ${
                              available
                                ? 'text-[#242424] hover:text-[#FC8019] cursor-pointer'
                                : 'text-neutral-300 cursor-not-allowed'
                            }`}
                            aria-label={`Increase quantity of ${item.product.name}`}
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                        <span className="text-sm font-bold text-[#242424]">
                          ₹{item.lineTotal}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="pt-3 border-t border-neutral-200 space-y-2">
                <div className="flex items-center justify-between text-sm text-neutral-600">
                  <span>Item subtotal</span>
                  <span className="font-semibold text-[#242424]">
                    ₹{cartSubtotal}
                  </span>
                </div>
                <div className="flex items-center justify-between text-sm text-neutral-600">
                  <span>Van pickup fee</span>
                  <span className="font-semibold text-[#0F8A45]">Free</span>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-neutral-100">
                  <span className="font-display text-base font-extrabold text-[#242424]">
                    To Pay
                  </span>
                  <span className="font-display text-xl font-extrabold text-[#242424]">
                    ₹{cartSubtotal}
                  </span>
                </div>
                <p className="text-[11px] text-neutral-500">
                  Demo checkout only — no taxes, surge charges, or real payment
                  processing.
                </p>
              </div>

              {validationError && (
                <p className="text-xs font-semibold text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                  {validationError}
                </p>
              )}

              <button
                type="button"
                onClick={handleConfirmOrder}
                className="w-full py-3.5 px-5 rounded-xl bg-[#FC8019] hover:bg-[#E56E0C] text-white text-base font-bold shadow-sm transition-colors cursor-pointer"
              >
                Confirm Order
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
