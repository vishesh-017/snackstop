import { Link } from 'react-router-dom';
import {
  Clock,
  MapPin,
  Navigation,
  ReceiptText,
} from 'lucide-react';
import { useSnackStop } from '../context/useSnackStop';
import { NearbyVansSection } from '../components/home/NearbyVansSection';
import { StudentRecommendationsSection } from '../components/home/StudentRecommendationsSection';
import { StudentFavouritesSection } from '../components/home/StudentFavouritesSection';
import { CallVanPromoSection } from '../components/home/CallVanPromoSection';

const QUICK_FILTERS = ['All', 'Frankie', 'Burger', 'Coffee', 'Chai'];

export function StudentHomePage() {
  const {
    studentSession,
    selectedLocation,
    vans,
    orders,
    searchQuery,
    setSearchQuery,
    activeStudent,
  } = useSnackStop();

  const openCount = vans.filter(
    (v) => v.approvalStatus === 'Approved' && v.availability === 'Open'
  ).length;
  const activeOrdersCount = orders.filter(
    (o) =>
      !o.isTestSample &&
      o.studentId === (activeStudent?.userId ?? 'student-nirma-demo') &&
      o.currentStatus !== 'Completed' &&
      o.currentStatus !== 'Order Rejected' &&
      o.currentStatus !== 'Order Cancelled'
  ).length;

  return (
    <div>
      {/* Compact Student Dashboard Bar (shows vans list immediately below) */}
      <section className="bg-[#FFF8F2]/80 border-b border-[#FC8019]/15">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-neutral-600">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white border border-[#FC8019]/25 text-[#242424]">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                {openCount} vans open now
              </span>
              <span className="inline-flex items-center gap-1 text-neutral-600">
                <MapPin className="w-3.5 h-3.5 text-[#FC8019]" />
                {selectedLocation.label}
              </span>
            </div>
            <h1 className="font-display text-xl sm:text-2xl font-extrabold text-[#242424]">
              {studentSession
                ? `Welcome back, ${studentSession.name.split(' ')[0]}`
                : 'Campus Food Dashboard'}
            </h1>
            <p className="text-xs sm:text-sm text-neutral-600">
              Pick a nearby food van below to browse live menus, customise items, and preorder for counter pickup.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Quick Food Filter Chips */}
            <div className="flex flex-wrap items-center gap-1.5 mr-1">
              {QUICK_FILTERS.map((tag) => {
                const isAll = tag === 'All';
                const active = isAll
                  ? !searchQuery.trim()
                  : searchQuery.toLowerCase() === tag.toLowerCase();
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => setSearchQuery(isAll ? '' : tag)}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#FC8019] text-white shadow-2xs'
                        : 'bg-white border border-neutral-200 text-[#242424] hover:border-[#FC8019]'
                    }`}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>

            {activeOrdersCount > 0 && (
              <Link
                to="/orders"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#242424] text-white text-xs font-bold hover:bg-neutral-800 transition-colors"
              >
                <Clock className="w-3.5 h-3.5 text-[#FC8019]" />
                {activeOrdersCount} Active {activeOrdersCount === 1 ? 'Order' : 'Orders'}
              </Link>
            )}

            <Link
              to="/orders"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-neutral-200 hover:border-[#FC8019] text-xs font-bold text-[#242424] transition-colors"
            >
              <ReceiptText className="w-3.5 h-3.5 text-[#FC8019]" />
              My Orders
            </Link>

            <Link
              to="/call-a-van"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FC8019] hover:bg-[#E56E0C] text-white text-xs font-bold shadow-2xs transition-colors"
            >
              <Navigation className="w-3.5 h-3.5" />
              Call a Van
            </Link>
          </div>
        </div>
      </section>

      <NearbyVansSection />
      <StudentRecommendationsSection />
      <StudentFavouritesSection />
      <CallVanPromoSection />
    </div>
  );
}
