import { Link } from 'react-router-dom';
import { ArrowDownRight, MapPin, Navigation, Sparkles } from 'lucide-react';
import { BRAND_INFO } from '../../data/snackstopData';
import { useSnackStop } from '../../context/useSnackStop';
import { SafeImage } from '../common/SafeImage';

export function HeroSection() {
  const { selectedLocation, vans } = useSnackStop();
  const openCount = vans.filter((v) => v.availability === 'Open').length;

  const handleExploreVans = () => {
    const target = document.getElementById('nearby-vans');
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <section className="relative bg-white border-b border-neutral-100 overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 lg:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Left Copy */}
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex flex-wrap items-center gap-x-2 gap-y-1 px-3 py-1.5 rounded-2xl sm:rounded-full bg-[#FFF8F2] border border-[#FC8019]/25 text-xs font-semibold text-[#242424] max-w-full">
              <MapPin className="w-3.5 h-3.5 text-[#FC8019]" />
              <span>Active near {selectedLocation.label}</span>
              <span className="text-neutral-300">•</span>
              <span className="text-[#6B21A8] inline-flex items-center gap-1">
                <Sparkles className="w-3 h-3" />
                Zero delivery fee
              </span>
            </div>

            <div className="space-y-4">
              <h1 className="font-display text-3xl sm:text-4xl lg:text-[46px] font-extrabold text-[#242424] leading-[1.12] tracking-tight">
                {BRAND_INFO.heroHeading}
              </h1>
              <p className="text-base sm:text-lg text-neutral-600 leading-relaxed max-w-xl">
                {BRAND_INFO.heroSubheading}
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
              <button
                type="button"
                onClick={handleExploreVans}
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-[#FC8019] hover:bg-[#E56E0C] text-white text-sm sm:text-base font-bold shadow-sm hover:shadow transition-all cursor-pointer"
              >
                Explore Nearby Vans
                <ArrowDownRight className="w-4 h-4" />
              </button>

              <Link
                to="/call-a-van"
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-white border border-neutral-300 hover:border-[#242424] hover:bg-[#F5F5F5] text-[#242424] text-sm sm:text-base font-semibold transition-all"
              >
                <Navigation className="w-4 h-4 text-[#FC8019]" />
                Call a Van
              </Link>
            </div>

            <div className="pt-2 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs sm:text-sm text-neutral-500">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#FC8019]" />
                <span>Meals starting at ₹49</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#FC8019]" />
                <span>Direct counter pickup at campus bays</span>
              </div>
            </div>
          </div>

          {/* Right Visual */}
          <div className="lg:col-span-6">
            <div className="relative rounded-2xl overflow-hidden bg-[#FFF8F2] border border-neutral-200/80 shadow-md">
              <SafeImage
                src={BRAND_INFO.heroImage}
                alt="Swiggy SnackStop food van parked near campus"
                className="w-full aspect-[16/10] object-cover block"
                fallbackLabel="Swiggy SnackStop Campus Food Van"
              />
              <div className="p-4 sm:px-5 sm:py-3.5 bg-white border-t border-neutral-100 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#FC8019]">
                    Campus Pickup Network
                  </p>
                  <p className="text-sm font-semibold text-[#242424] truncate">
                    {openCount} of {vans.length} demo vans open near{' '}
                    {selectedLocation.campusName}
                  </p>
                </div>
                <span className="shrink-0 px-2.5 py-1 rounded-lg bg-[#FFF8F2] border border-[#FC8019]/20 text-xs font-bold text-[#242424]">
                  4–10 min walk
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
