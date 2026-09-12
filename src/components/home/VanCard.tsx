import { Link } from 'react-router-dom';
import { ArrowRight, Clock, MapPin, Navigation, Star } from 'lucide-react';
import type { FoodVan } from '../../types/snackstop';
import { SafeImage } from '../common/SafeImage';

interface VanCardProps {
  van: FoodVan;
  distanceMeters: number;
  onCallVan?: (van: FoodVan) => void;
}

export function VanCard({ van, distanceMeters, onCallVan }: VanCardProps) {
  const effectiveStatus = van.availability ?? van.status;
  const isOpen = effectiveStatus === 'Open';
  const isClosed = effectiveStatus === 'Closed';
  const isEligibleToCall = effectiveStatus === 'Open';

  return (
    <article className="group bg-white rounded-xl border border-neutral-200/90 overflow-hidden shadow-xs hover:shadow-md hover:border-neutral-300 transition-all duration-200 flex flex-col">
      <div className="relative aspect-[16/10] bg-[#F5F5F5] overflow-hidden">
        <SafeImage
          src={van.coverImage || van.image}
          alt={van.name}
          className={`w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300 ${
            isClosed ? 'grayscale-[40%] opacity-85' : ''
          }`}
          fallbackLabel={van.name}
        />

        {/* Status Pill */}
        <div className="absolute top-3 left-3">
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold shadow-xs backdrop-blur-xs ${
              isOpen
                ? 'bg-white/95 text-[#0F8A45]'
                : isClosed
                  ? 'bg-white/95 text-red-700'
                  : 'bg-white/95 text-amber-700'
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                isOpen
                  ? 'bg-[#0F8A45]'
                  : isClosed
                    ? 'bg-red-600'
                    : 'bg-amber-500'
              }`}
            />
            {effectiveStatus}
          </span>
        </div>

        {/* Distance Pill */}
        <div className="absolute bottom-3 right-3">
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#242424]/85 text-white text-xs font-semibold backdrop-blur-xs">
            <MapPin className="w-3 h-3 text-[#FC8019]" />
            {distanceMeters} m
          </span>
        </div>
      </div>

      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-display text-lg font-bold text-[#242424] group-hover:text-[#FC8019] transition-colors">
              {van.name}
            </h3>
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-[#F5F5F5] text-xs font-bold text-[#242424] shrink-0">
              <Star className="w-3 h-3 fill-[#FC8019] text-[#FC8019]" />
              {van.rating}
            </span>
          </div>

          <p className="text-sm font-medium text-neutral-600">{van.category}</p>

          <div className="pt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-neutral-500">
            <span className="inline-flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-neutral-400" />
              {van.operatingHours || van.serviceWindow}
            </span>
            <span className="inline-flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-[#FC8019]" />
              {van.currentLocation}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Link
            to={`/van/${van.id}`}
            className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-[#FFF8F2] border border-[#FC8019]/30 text-[#FC8019] hover:bg-[#FC8019] hover:text-white hover:border-[#FC8019] text-xs sm:text-sm font-bold transition-all"
          >
            View Menu
            <ArrowRight className="w-4 h-4" />
          </Link>

          {onCallVan && (
            <button
              type="button"
              disabled={!isEligibleToCall}
              onClick={() => onCallVan(van)}
              className={`inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs font-extrabold tracking-wide transition-all shrink-0 ${
                isEligibleToCall
                  ? 'bg-[#242424] hover:bg-[#FC8019] text-white cursor-pointer'
                  : 'bg-neutral-100 text-neutral-400 cursor-not-allowed'
              }`}
              title={
                isEligibleToCall
                  ? `Request ${van.name} near you`
                  : `${van.name} is ${effectiveStatus}`
              }
            >
              <Navigation className="w-3.5 h-3.5" />
              CALL THE VAN
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
