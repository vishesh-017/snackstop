import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import { useSnackStop } from '../../context/useSnackStop';
import { formatCustomisationSummary } from '../../utils/cartUtils';
import { SafeImage } from '../common/SafeImage';
import { VegBadge } from '../common/VegBadge';

export function CartDrawer() {
  const {
    cart,
    cartItems,
    totalCartCount,
    cartSubtotal,
    isCartDrawerOpen,
    setIsCartDrawerOpen,
    incrementCartLine,
    decrementCartLine,
    removeCartLine,
    clearCart,
    selectedLocation,
    isProductAvailable,
    cartHasUnavailableItems,
  } = useSnackStop();

  const navigate = useNavigate();

  if (!isCartDrawerOpen) return null;

  const handleProceedToCheckout = () => {
    setIsCartDrawerOpen(false);
    navigate('/checkout');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#242424]/45 backdrop-blur-[1px]"
      onClick={() => setIsCartDrawerOpen(false)}
      role="dialog"
      aria-modal="true"
      aria-label="Your SnackStop Cart"
    >
      <div
        className="w-full max-w-md bg-white h-full flex flex-col shadow-2xl border-l border-neutral-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-neutral-200 flex items-center justify-between">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-[#FFF8F2] text-[#FC8019] flex items-center justify-center shrink-0">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-bold text-[#242424]">
                Your SnackStop Bag ({totalCartCount})
              </h2>
              <p className="text-xs text-neutral-500 truncate">
                {cart.vanName
                  ? `From ${cart.vanName}`
                  : `Pickup near ${selectedLocation.label}`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsCartDrawerOpen(false)}
            className="p-2 rounded-lg text-neutral-500 hover:bg-neutral-100 hover:text-[#242424] transition-colors cursor-pointer shrink-0"
            aria-label="Close cart drawer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          {cartItems.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <div className="w-14 h-14 rounded-2xl bg-[#F5F5F5] text-neutral-400 flex items-center justify-center mb-4">
                <ShoppingBag className="w-7 h-7" />
              </div>
              <h3 className="text-base font-bold text-[#242424]">
                Your SnackStop bag is empty
              </h3>
              <p className="text-sm text-neutral-500 mt-1.5 max-w-xs">
                Explore nearby vans and add fresh campus snacks to start your
                pickup preorder.
              </p>
              <Link
                to="/van/the-frankie-stop"
                onClick={() => setIsCartDrawerOpen(false)}
                className="mt-5 px-4 py-2.5 rounded-xl bg-[#FC8019] text-white text-sm font-bold hover:bg-[#E56E0C] transition-colors"
              >
                Explore The Frankie Stop Menu
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs text-neutral-500 pb-1">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#242424]">
                  <Truck className="w-3.5 h-3.5 text-[#FC8019]" />
                  {cart.vanName}
                </span>
                <button
                  type="button"
                  onClick={clearCart}
                  className="inline-flex items-center gap-1 text-neutral-500 hover:text-red-600 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Clear bag
                </button>
              </div>

              {cartItems.map((item) => {
                const customSummary = formatCustomisationSummary(
                  item.selectedCustomisations
                );
                const available = isProductAvailable(item.product.id);
                return (
                  <div
                    key={item.lineId}
                    className={`flex items-start gap-3 p-3.5 rounded-xl border ${
                      available
                        ? 'border-neutral-200 bg-white'
                        : 'border-amber-200 bg-amber-50/50'
                    }`}
                  >
                    <SafeImage
                      src={item.product.image}
                      alt={item.product.name}
                      className="w-16 h-16 rounded-lg object-cover shrink-0 bg-[#F5F5F5]"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        {item.product.isVeg && <VegBadge />}
                        <h4 className="text-sm font-bold text-[#242424] truncate">
                          {item.product.name}
                        </h4>
                      </div>
                      {!available && (
                        <span className="inline-block mt-1 px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 text-[10px] font-bold">
                          Item currently unavailable
                        </span>
                      )}
                      {customSummary && (
                        <p className="text-xs text-neutral-500 mt-0.5 leading-snug">
                          {customSummary}
                        </p>
                      )}
                      <p className="text-xs text-neutral-500 mt-1">
                        ₹{item.unitPrice} × {item.quantity} ={' '}
                        <span className="font-bold text-[#242424]">
                          ₹{item.lineTotal}
                        </span>
                      </p>
                    </div>

                    <div className="flex flex-col items-end gap-1.5 shrink-0">
                      <div className="inline-flex items-center rounded-lg border border-[#FC8019]/30 bg-[#FFF8F2]">
                        <button
                          type="button"
                          onClick={() => decrementCartLine(item.lineId)}
                          className="p-1.5 text-[#FC8019] hover:bg-[#FC8019]/10 rounded-l-lg transition-colors cursor-pointer"
                          aria-label={`Decrease quantity of ${item.product.name}`}
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="px-2.5 text-xs font-bold text-[#242424] tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          disabled={!available}
                          onClick={() => incrementCartLine(item.lineId)}
                          className={`p-1.5 rounded-r-lg transition-colors ${
                            available
                              ? 'text-[#FC8019] hover:bg-[#FC8019]/10 cursor-pointer'
                              : 'text-neutral-300 cursor-not-allowed'
                          }`}
                          aria-label={`Increase quantity of ${item.product.name}`}
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeCartLine(item.lineId)}
                        className="text-[11px] text-neutral-400 hover:text-red-600 cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {cartItems.length > 0 && (
          <div className="p-5 border-t border-neutral-200 bg-[#FFF8F2]/60 space-y-3">
            <div className="space-y-1">
              <div className="flex items-center justify-between text-sm">
                <span className="text-neutral-600 font-medium">
                  Subtotal ({totalCartCount}{' '}
                  {totalCartCount === 1 ? 'item' : 'items'})
                </span>
                <span className="text-lg font-extrabold text-[#242424]">
                  ₹{cartSubtotal}
                </span>
              </div>
              <p className="text-[11px] text-neutral-500">
                Illustrative demo prices • Zero extra fees or taxes
              </p>
            </div>

            {cartHasUnavailableItems && (
              <p className="text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                Remove unavailable items above before proceeding to checkout.
              </p>
            )}

            <button
              type="button"
              disabled={cartHasUnavailableItems}
              onClick={handleProceedToCheckout}
              className={`w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-bold transition-colors shadow-xs ${
                cartHasUnavailableItems
                  ? 'bg-neutral-200 text-neutral-500 cursor-not-allowed'
                  : 'bg-[#FC8019] text-white hover:bg-[#E56E0C] cursor-pointer'
              }`}
            >
              Proceed to Checkout
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
