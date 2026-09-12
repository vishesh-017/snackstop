import { useState } from 'react';
import { MapPin, RotateCcw } from 'lucide-react';
import type { Van } from '../../types/snackstop';
import { useSnackStop } from '../../context/useSnackStop';
import { VanCard } from './VanCard';
import { CallVanModal } from './CallVanModal';

export function NearbyVansSection() {
  const {
    filteredVans,
    selectedLocation,
    getVanDistance,
    searchQuery,
    setSearchQuery,
  } = useSnackStop();
  const [callModalVan, setCallModalVan] = useState<Van | null>(null);

  return (
    <section
      id="nearby-vans"
      className="py-10 sm:py-14 bg-white scroll-mt-24"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-7">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#FC8019] mb-1">
              Campus Discovery
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#242424] tracking-tight">
              Vans near your campus
            </h2>
          </div>

          <div className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-neutral-600 bg-[#F5F5F5] px-3 py-1.5 rounded-lg self-start sm:self-auto">
            <MapPin className="w-3.5 h-3.5 text-[#FC8019]" />
            <span>{selectedLocation.pickupNote}</span>
          </div>
        </div>

        {filteredVans.length === 0 ? (
          <div className="rounded-xl border border-dashed border-neutral-300 bg-[#F5F5F5]/60 p-8 text-center">
            <p className="text-sm font-semibold text-[#242424]">
              No vans match &ldquo;{searchQuery}&rdquo;
            </p>
            <p className="text-xs text-neutral-500 mt-1">
              Try searching for Frankie, Burgers, Chai, or reset your filter.
            </p>
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white border border-neutral-300 text-xs font-semibold text-[#242424] hover:border-[#FC8019] cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Show all vans
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredVans.map((van) => (
              <VanCard
                key={van.id}
                van={van}
                distanceMeters={getVanDistance(van)}
                onCallVan={setCallModalVan}
              />
            ))}
          </div>
        )}
      </div>

      <CallVanModal
        key={callModalVan?.id ?? 'closed'}
        van={callModalVan}
        onClose={() => setCallModalVan(null)}
      />
    </section>
  );
}
