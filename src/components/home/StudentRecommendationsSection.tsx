import { useMemo, useState } from 'react';
import { Sparkles } from 'lucide-react';
import type { Product } from '../../types/snackstop';
import { useSnackStop } from '../../context/useSnackStop';
import { generateStudentRecommendations } from '../../utils/demandIntelligence';
import { ProductCard } from './ProductCard';
import { ProductDetailModal } from '../menu/ProductDetailModal';

type RecommendationShelf = 'popular' | 'combos' | 'quick-bites';

export function StudentRecommendationsSection() {
  const { orders, vans, products, includeTestSamplesInIntel } = useSnackStop();
  const [activeShelf, setActiveShelf] =
    useState<RecommendationShelf>('popular');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  const recs = useMemo(
    () =>
      generateStudentRecommendations(
        orders,
        vans,
        products,
        includeTestSamplesInIntel
      ),
    [orders, vans, products, includeTestSamplesInIntel]
  );

  const shelfItems =
    activeShelf === 'popular'
      ? recs.popularAroundCampus
      : activeShelf === 'combos'
        ? recs.trendingCombos
        : recs.quickBitesForBreak;

  if (
    recs.popularAroundCampus.length === 0 &&
    recs.trendingCombos.length === 0 &&
    recs.quickBitesForBreak.length === 0
  ) {
    return null;
  }

  return (
    <section className="py-10 sm:py-14 bg-white border-b border-neutral-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#6B21A8] mb-1 inline-flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              Smart Campus Recommendations
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#242424] tracking-tight">
              {activeShelf === 'popular'
                ? 'Popular Around Campus'
                : activeShelf === 'combos'
                  ? 'Trending Combos'
                  : 'Quick Bites for Your Break'}
            </h2>
            <p className="text-xs sm:text-sm text-neutral-500 mt-1">
              {recs.hasRecordedOrderHistory
                ? 'Rankings based on recorded SnackStop orders from currently open campus vans.'
                : 'Showing available items from open campus vans (order rankings update as orders are placed).'}
            </p>
          </div>

          <div
            className="flex flex-wrap items-center gap-2"
            role="tablist"
            aria-label="Recommendation shelves"
          >
            {(
              [
                { id: 'popular', label: 'Popular Around Campus' },
                { id: 'combos', label: 'Trending Combos' },
                { id: 'quick-bites', label: 'Quick Bites for Your Break' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={activeShelf === tab.id}
                onClick={() => setActiveShelf(tab.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                  activeShelf === tab.id
                    ? 'bg-[#242424] text-white'
                    : 'bg-[#F5F5F5] text-[#242424] hover:bg-neutral-200/70'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {shelfItems.length === 0 ? (
          <div className="rounded-xl border border-dashed border-neutral-300 bg-[#F5F5F5]/60 p-6 text-center text-xs text-neutral-500">
            No available items in this shelf from currently open vans.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {shelfItems.map((product) => (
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
