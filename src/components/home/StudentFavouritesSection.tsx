import { useState } from 'react';
import { RotateCcw, ShoppingBag } from 'lucide-react';
import type { Product } from '../../types/snackstop';
import { useSnackStop } from '../../context/useSnackStop';
import { ProductCard } from './ProductCard';
import { ProductDetailModal } from '../menu/ProductDetailModal';

export function StudentFavouritesSection() {
  const {
    filteredProducts,
    searchQuery,
    setSearchQuery,
    totalCartCount,
    cartSubtotal,
    setIsCartDrawerOpen,
  } = useSnackStop();
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  return (
    <section className="py-10 sm:py-14 bg-[#F5F5F5]/70 border-y border-neutral-200/70">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-7">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#FC8019] mb-1">
              Affordable Campus Picks
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#242424] tracking-tight">
              Student favourites under ₹99
            </h2>
          </div>

          {totalCartCount > 0 ? (
            <button
              type="button"
              onClick={() => setIsCartDrawerOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#242424] text-white text-xs sm:text-sm font-semibold hover:bg-neutral-800 transition-colors self-start sm:self-auto cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4 text-[#FC8019]" />
              <span>
                {totalCartCount} {totalCartCount === 1 ? 'item' : 'items'} • ₹
                {cartSubtotal}
              </span>
              <span className="text-[#FC8019] font-bold">View Bag →</span>
            </button>
          ) : (
            <p className="text-xs sm:text-sm text-neutral-500">
              Illustrative demo prices • Pure veg options
            </p>
          )}
        </div>

        {filteredProducts.length === 0 ? (
          <div className="rounded-xl border border-dashed border-neutral-300 bg-white p-8 text-center">
            <p className="text-sm font-semibold text-[#242424]">
              No snacks match &ldquo;{searchQuery}&rdquo;
            </p>
            <p className="text-xs text-neutral-500 mt-1">
              Try searching for Frankie, Sandwich, Coffee, Samosa, or Burger.
            </p>
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#FFF8F2] border border-[#FC8019]/30 text-xs font-semibold text-[#FC8019] cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset search
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
            {filteredProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onSelect={setSelectedProduct}
              />
            ))}
          </div>
        )}
      </div>

      <ProductDetailModal
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
      />
    </section>
  );
}
