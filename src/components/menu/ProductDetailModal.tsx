import { useEffect, useMemo, useState } from 'react';
import { Check, Minus, Plus, X } from 'lucide-react';
import type { Product, SelectedCustomisation } from '../../types/snackstop';
import { useSnackStop } from '../../context/useSnackStop';
import {
  calculateUnitPrice,
  getDefaultCustomisations,
} from '../../utils/cartUtils';
import { SafeImage } from '../common/SafeImage';
import { VegBadge } from '../common/VegBadge';

interface ProductDetailModalProps {
  product: Product | null;
  onClose: () => void;
}

export function ProductDetailModal({
  product,
  onClose,
}: ProductDetailModalProps) {
  if (!product) return null;
  return (
    <ProductDetailModalBody
      key={product.id}
      product={product}
      onClose={onClose}
    />
  );
}

function ProductDetailModalBody({
  product,
  onClose,
}: {
  product: Product;
  onClose: () => void;
}) {
  const { addToCart, isProductAvailable } = useSnackStop();
  const available = isProductAvailable(product.id);
  const [selected, setSelected] = useState<SelectedCustomisation[]>(() =>
    getDefaultCustomisations(product)
  );
  const [quantity, setQuantity] = useState<number>(1);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const unitPrice = useMemo(
    () => calculateUnitPrice(product.price, selected),
    [product.price, selected]
  );

  const totalPrice = unitPrice * quantity;

  const isOptionSelected = (groupId: string, optionId: string) => {
    return selected.some(
      (item) => item.groupId === groupId && item.optionId === optionId
    );
  };

  const handleSingleSelect = (
    groupId: string,
    groupTitle: string,
    optionId: string,
    optionLabel: string,
    priceDelta: number
  ) => {
    setSelected((prev) => [
      ...prev.filter((item) => item.groupId !== groupId),
      { groupId, groupTitle, optionId, optionLabel, priceDelta },
    ]);
  };

  const handleMultiToggle = (
    groupId: string,
    groupTitle: string,
    optionId: string,
    optionLabel: string,
    priceDelta: number
  ) => {
    setSelected((prev) => {
      const exists = prev.some(
        (item) => item.groupId === groupId && item.optionId === optionId
      );
      if (exists) {
        return prev.filter(
          (item) => !(item.groupId === groupId && item.optionId === optionId)
        );
      }
      return [
        ...prev,
        { groupId, groupTitle, optionId, optionLabel, priceDelta },
      ];
    });
  };

  const handleAddToCart = () => {
    addToCart(product, quantity, selected);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#242424]/50 backdrop-blur-[1px] sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`${product.name} details and customisation`}
    >
      <div
        className="w-full sm:max-w-lg bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Image Header */}
        <div className="relative aspect-[16/10] bg-[#F5F5F5] shrink-0">
          <SafeImage
            src={product.image}
            alt={product.name}
            className="w-full h-full object-cover"
            fallbackLabel={product.name}
          />
          <button
            type="button"
            onClick={onClose}
            className="absolute top-3 right-3 w-9 h-9 rounded-full bg-white/95 text-[#242424] hover:bg-white shadow-md flex items-center justify-center transition-colors cursor-pointer"
            aria-label="Close product modal"
          >
            <X className="w-5 h-5" />
          </button>
          {product.tag && (
            <span className="absolute bottom-3 left-3 px-2.5 py-1 rounded-lg bg-white/95 text-[#242424] text-xs font-bold shadow-xs">
              {product.tag}
            </span>
          )}
        </div>

        {/* Scrollable Content */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-5 flex-1">
          <div className="space-y-2">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5">
                {product.isVeg && <VegBadge className="mt-1" />}
                <div>
                  <h2 className="font-display text-xl font-extrabold text-[#242424]">
                    {product.name}
                  </h2>
                  <p className="text-xs font-semibold text-neutral-500 mt-0.5">
                    {product.vanName} • {product.category}
                  </p>
                </div>
              </div>
              <span className="text-lg font-extrabold text-[#242424] shrink-0">
                ₹{product.price}
              </span>
            </div>

            <p className="text-sm text-neutral-600 leading-relaxed">
              {product.description}
            </p>
          </div>

          {/* Customisation Groups */}
          {product.customisations && product.customisations.length > 0 && (
            <div className="space-y-4 pt-2 border-t border-neutral-100">
              {product.customisations.map((group) => (
                <div key={group.id} className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-[#242424]">
                      {group.title}
                    </h3>
                    <span className="text-[11px] font-semibold text-neutral-500">
                      {group.required ? 'Required • Select 1' : 'Optional'}
                    </span>
                  </div>

                  <div className="space-y-2">
                    {group.options.map((opt) => {
                      const active = isOptionSelected(group.id, opt.id);
                      return (
                        <label
                          key={opt.id}
                          onClick={() => {
                            if (group.type === 'single') {
                              handleSingleSelect(
                                group.id,
                                group.title,
                                opt.id,
                                opt.label,
                                opt.priceDelta
                              );
                            } else {
                              handleMultiToggle(
                                group.id,
                                group.title,
                                opt.id,
                                opt.label,
                                opt.priceDelta
                              );
                            }
                          }}
                          className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl border text-sm transition-all cursor-pointer select-none ${
                            active
                              ? 'border-[#FC8019] bg-[#FFF8F2]'
                              : 'border-neutral-200 bg-white hover:border-neutral-300'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            {group.type === 'single' ? (
                              <span
                                className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                                  active
                                    ? 'border-[#FC8019]'
                                    : 'border-neutral-300'
                                }`}
                              >
                                {active && (
                                  <span className="w-2 h-2 rounded-full bg-[#FC8019]" />
                                )}
                              </span>
                            ) : (
                              <span
                                className={`w-4 h-4 rounded-[4px] border flex items-center justify-center ${
                                  active
                                    ? 'bg-[#FC8019] border-[#FC8019] text-white'
                                    : 'border-neutral-300 bg-white'
                                }`}
                              >
                                {active && <Check className="w-3 h-3 stroke-[3]" />}
                              </span>
                            )}
                            <span
                              className={`font-medium ${
                                active
                                  ? 'text-[#242424] font-semibold'
                                  : 'text-neutral-700'
                              }`}
                            >
                              {opt.label}
                            </span>
                          </div>

                          <span className="text-xs font-bold text-neutral-600">
                            {opt.priceDelta > 0
                              ? `+₹${opt.priceDelta}`
                              : 'Included'}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Sticky Modal Footer */}
        <div className="px-5 py-4 border-t border-neutral-200 bg-white flex items-center gap-3 shrink-0">
          <div className="inline-flex items-center rounded-xl border border-neutral-300 bg-white">
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              className="p-2.5 text-[#242424] hover:bg-[#F5F5F5] rounded-l-xl transition-colors cursor-pointer"
              aria-label="Decrease quantity"
            >
              <Minus className="w-4 h-4" />
            </button>
            <span className="px-3 text-sm font-extrabold text-[#242424] tabular-nums">
              {quantity}
            </span>
            <button
              type="button"
              onClick={() => setQuantity((q) => q + 1)}
              className="p-2.5 text-[#242424] hover:bg-[#F5F5F5] rounded-r-xl transition-colors cursor-pointer"
              aria-label="Increase quantity"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            disabled={!available}
            onClick={handleAddToCart}
            className={`flex-1 py-3 px-4 rounded-xl text-sm sm:text-base font-bold shadow-xs transition-colors ${
              available
                ? 'bg-[#FC8019] hover:bg-[#E56E0C] text-white cursor-pointer'
                : 'bg-neutral-200 text-neutral-500 cursor-not-allowed'
            }`}
          >
            {available ? `Add to Cart — ₹${totalPrice}` : 'Currently Unavailable'}
          </button>
        </div>
      </div>
    </div>
  );
}
