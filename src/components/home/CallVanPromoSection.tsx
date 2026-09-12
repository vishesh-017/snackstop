import { Link } from 'react-router-dom';
import { ArrowRight, MapPin } from 'lucide-react';
import { CALL_VAN_PROMO } from '../../data/snackstopData';

export function CallVanPromoSection() {
  return (
    <section className="py-10 sm:py-14 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-2xl bg-[#FFF8F2] border border-[#FC8019]/25 p-6 sm:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2.5 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#6B21A8]/10 text-[#6B21A8] text-xs font-semibold">
              <MapPin className="w-3.5 h-3.5" />
              <span>Campus Van Request • Live</span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#242424] tracking-tight">
              {CALL_VAN_PROMO.heading}
            </h2>
            <p className="text-sm sm:text-base text-neutral-600 leading-relaxed">
              {CALL_VAN_PROMO.description}
            </p>
          </div>

          <div className="shrink-0">
            <Link
              to="/call-a-van"
              className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-[#FC8019] hover:bg-[#E56E0C] text-white text-sm sm:text-base font-bold shadow-xs hover:shadow transition-all w-full sm:w-auto"
            >
              {CALL_VAN_PROMO.ctaLabel}
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
