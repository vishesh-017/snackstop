import { Minus, Plus } from 'lucide-react';
import type { Product } from '../../types/snackstop';
import { useSnackStop } from '../../context/useSnackStop';
import { SafeImage } from '../common/SafeImage';
import { VegBadge } from '../common/VegBadge';

interface ProductCardProps {
  product: Product;
  onSelect?: (product: Product) => void;
}

export function ProductCard({ product, onSelect }: ProductCardProps) {
  const {
    addToCart,
    decrementProductDefaultOrLatest,
    getProductQuantity,
    isProductAvailable,
  } = useSnackStop();
  const quantity = getProductQuantity(product.id);
  const available = isProductAvailable(product.id);
  const hasCustomisations = Boolean(
    product.customisations && product.customisations.length > 0
  );

  return (
    <article
      className={`group bg-white rounded-xl border border-neutral-200/90 overflow-hidden shadow-xs transition-all duration-200 flex flex-col ${
        available
          ? 'hover:shadow-md hover:border-neutral-300'
          : 'opacity-75 bg-neutral-50'
      }`}
    >
      <button
        type="button"
        onClick={() => onSelect?.(product)}
        className="relative aspect-[4/3] bg-[#F5F5F5] overflow-hidden text-left cursor-pointer w-full"
        aria-label={`View details for ${product.name}`}
      >
        <SafeImage
          src={product.image}
          alt={product.name}
          className={`w-full h-full object-cover transition-transform duration-300 ${
            available ? 'group-hover:scale-[1.03]' : 'grayscale-[45%]'
          }`}
          fallbackLabel={product.name}
        />
        {!available ? (
          <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md bg-[#242424]/90 text-white text-[11px] font-bold shadow-xs">
            Unavailable
          </span>
        ) : (
          product.tag && (
            <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md bg-white/95 text-[#242424] text-[11px] font-bold shadow-xs">
              {product.tag}
            </span>
          )
        )}
      </button>

      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-start gap-2">
            {product.isVeg && <VegBadge className="mt-0.5" />}
            <button
              type="button"
              onClick={() => onSelect?.(product)}
              className="font-display text-base font-bold text-[#242424] group-hover:text-[#FC8019] transition-colors leading-snug text-left cursor-pointer"
            >
              {product.name}
            </button>
          </div>
          <p className="text-xs text-neutral-500 font-medium">
            {product.vanName}
          </p>
          {hasCustomisations && available && (
            <p className="text-[11px] text-neutral-400">Customisable</p>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 pt-2 border-t border-neutral-100">
          <span className="text-base font-extrabold text-[#242424]">
            ₹{product.price}
          </span>

          {!available ? (
            <span className="px-3 py-1.5 rounded-lg bg-neutral-100 text-neutral-500 text-xs font-bold">
              Unavailable
            </span>
          ) : quantity === 0 ? (
            <button
              type="button"
              onClick={() => addToCart(product)}
              className="px-4 py-1.5 rounded-lg bg-white border border-[#FC8019] text-[#FC8019] hover:bg-[#FC8019] hover:text-white text-xs font-extrabold uppercase tracking-wide transition-colors cursor-pointer"
            >
              Add
            </button>
          ) : (
            <div className="inline-flex items-center rounded-lg bg-[#FC8019] text-white shadow-xs">
              <button
                type="button"
                onClick={() => decrementProductDefaultOrLatest(product.id)}
                className="p-1.5 hover:bg-[#E56E0C] rounded-l-lg transition-colors cursor-pointer"
                aria-label={`Remove one ${product.name}`}
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="px-2.5 text-xs font-extrabold tabular-nums">
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => addToCart(product)}
                className="p-1.5 hover:bg-[#E56E0C] rounded-r-lg transition-colors cursor-pointer"
                aria-label={`Add one more ${product.name}`}
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
