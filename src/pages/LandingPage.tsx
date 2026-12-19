import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  Clock,
  LogIn,
  MapPin,
  ShieldCheck,
  Sparkles,
  Store,
  Truck,
  UtensilsCrossed,
} from 'lucide-react';
import { BRAND_INFO, HOW_IT_WORKS_STEPS } from '../data/snackstopData';
import { SafeImage } from '../components/common/SafeImage';
import { BrandLogo } from '../components/common/BrandLogo';
import { useSnackStop } from '../context/useSnackStop';

const CORE_FEATURES = [
  {
    icon: MapPin,
    title: 'Hyperlocal Campus Discovery',
    description:
      'Find active food vans parked near Main Gate, Hostel Area, and Canteen Side with live walk-time estimates.',
  },
  {
    icon: UtensilsCrossed,
    title: 'Student-First Menus & Combos',
    description:
      'Customise spice levels, extra cheese, and meal combos starting at ₹49 with zero delivery fees.',
  },
  {
    icon: Clock,
    title: 'Preorder & Pickup Code',
    description:
      'Order ahead between lectures, track preparation milestones live, and collect with a secure 4-digit pickup code.',
  },
  {
    icon: ShieldCheck,
    title: 'Campus Pickup Bays & Slots',
    description:
      'Choose Nirma University Main Gate, Hostel Area, or Canteen Side at checkout—your van prepares and serves right at your selected bay.',
  },
  {
    icon: Store,
    title: 'Food Van Operator Portal',
    description:
      'Dedicated partner console for accepting orders, verifying pickup codes, managing menus, and updating van spots.',
  },
  {
    icon: BarChart3,
    title: 'SnackStop Demand Intelligence',
    description:
      'Peak-hour analysis, statistical demand forecasting, prep recommendations, and campus location heatmaps.',
  },
];

export function LandingPage() {
  const { studentSession, operatorSession, adminSession } = useSnackStop();

  return (
    <div className="min-h-screen bg-white text-[#242424] flex flex-col">
      {/* Clean Editorial Landing Navbar (No Bag / Cart / Clutter) */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-neutral-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="shrink-0">
            <BrandLogo />
          </Link>

          <nav
            className="hidden md:flex items-center gap-6 text-sm font-semibold text-neutral-600"
            aria-label="Landing navigation"
          >
            <a href="#features" className="hover:text-[#FC8019] transition-colors">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-[#FC8019] transition-colors">
              How it Works
            </a>
            <a href="#portals" className="hover:text-[#FC8019] transition-colors">
              Portals
            </a>
            <Link to="/explore" className="hover:text-[#FC8019] transition-colors">
              Explore Vans
            </Link>
          </nav>

          <div className="flex items-center gap-2.5">
            <Link
              to="/explore"
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-neutral-200 hover:border-[#FC8019] text-xs sm:text-sm font-bold text-[#242424] transition-colors"
            >
              Order Food
            </Link>
            {adminSession ? (
              <Link
                to="/admin/dashboard"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#6B21A8] hover:bg-[#581C87] text-white text-xs sm:text-sm font-bold shadow-xs transition-colors"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Admin Console</span>
              </Link>
            ) : operatorSession ? (
              <Link
                to="/operator/dashboard"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#242424] hover:bg-neutral-800 text-white text-xs sm:text-sm font-bold shadow-xs transition-colors"
              >
                <Store className="w-4 h-4 text-[#FC8019]" />
                <span>Partner Dashboard</span>
              </Link>
            ) : studentSession ? (
              <Link
                to="/explore"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FC8019] hover:bg-[#E56E0C] text-white text-xs sm:text-sm font-bold shadow-xs transition-colors"
              >
                <span>{studentSession.name.split(' ')[0]}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <Link
                to="/login"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FC8019] hover:bg-[#E56E0C] text-white text-xs sm:text-sm font-bold shadow-xs transition-colors"
              >
                <LogIn className="w-4 h-4" />
                <span>Login</span>
              </Link>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden bg-[linear-gradient(135deg,#FFF8F2_0%,#FFFFFF_55%,#FFF8F2_100%)] border-b border-neutral-100">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
              <div className="lg:col-span-6 space-y-6">
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-[#FC8019]/25 shadow-2xs text-xs font-bold text-[#242424]">
                  <Sparkles className="w-3.5 h-3.5 text-[#FC8019]" />
                  <span>Swiggy Food for Thought 2.0 • Campus Food Retail</span>
                </div>

                <h1 className="font-display text-4xl sm:text-5xl lg:text-[54px] font-extrabold text-[#242424] leading-[1.06] tracking-tight">
                  Campus cravings,{' '}
                  <span className="text-[#FC8019]">on wheels.</span>
                </h1>

                <p className="text-base sm:text-lg text-neutral-600 leading-relaxed max-w-xl">
                  Swiggy SnackStop connects college students with mobile food
                  vans around campus. Discover nearby vans, preorder affordable
                  meals, and pick up without waiting in line.
                </p>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
                  <Link
                    to="/explore"
                    className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-[#FC8019] hover:bg-[#E56E0C] text-white text-sm sm:text-base font-bold shadow-sm transition-all"
                  >
                    Explore Campus Vans
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <Link
                    to="/login"
                    className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-[#242424] hover:bg-neutral-800 text-white text-sm sm:text-base font-bold transition-all"
                  >
                    <LogIn className="w-4 h-4 text-[#FC8019]" />
                    One-Click Portal Login
                  </Link>
                </div>

                {/* Key Highlights Strip */}
                <div className="grid grid-cols-3 gap-4 pt-4 border-t border-neutral-200/80 max-w-md">
                  <div>
                    <p className="font-display text-xl sm:text-2xl font-extrabold text-[#242424]">
                      ₹49+
                    </p>
                    <p className="text-xs text-neutral-500 font-medium">
                      Student meals
                    </p>
                  </div>
                  <div>
                    <p className="font-display text-xl sm:text-2xl font-extrabold text-[#FC8019]">
                      ₹0
                    </p>
                    <p className="text-xs text-neutral-500 font-medium">
                      Delivery fee
                    </p>
                  </div>
                  <div>
                    <p className="font-display text-xl sm:text-2xl font-extrabold text-[#242424]">
                      3 Portals
                    </p>
                    <p className="text-xs text-neutral-500 font-medium">
                      Student · Van · Admin
                    </p>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="relative rounded-3xl overflow-hidden border border-neutral-200/90 shadow-2xl bg-white">
                  <div className="relative">
                    <SafeImage
                      src={BRAND_INFO.heroImage}
                      alt="Swiggy SnackStop food van on campus"
                      className="w-full aspect-[16/10] object-cover block"
                      fallbackLabel="Swiggy SnackStop"
                    />
                    <div className="absolute top-4 left-4 inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#242424]/85 backdrop-blur-md text-white text-xs font-bold">
                      <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                      <span>Campus Pickup Live</span>
                    </div>
                    <div className="absolute top-4 right-4 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/95 backdrop-blur-md text-[#242424] text-xs font-extrabold shadow-sm">
                      <Clock className="w-3.5 h-3.5 text-[#FC8019]" />
                      <span>4–10 min walk</span>
                    </div>
                  </div>
                  <div className="p-5 bg-[#242424] text-white flex items-center justify-between gap-4">
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[#FC8019]">
                        Mobile Food Retail Network
                      </p>
                      <p className="text-sm font-bold mt-0.5">
                        Nirma University • Main Gate, Hostel Area &amp; Canteen Side
                      </p>
                    </div>
                    <Link
                      to="/explore"
                      className="shrink-0 px-4 py-2 rounded-xl bg-[#FC8019] hover:bg-[#E56E0C] text-white text-xs font-bold transition-colors"
                    >
                      View Vans
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Core Features */}
        <section id="features" className="py-14 sm:py-20 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
            <div className="max-w-2xl space-y-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[#FC8019]">
                Platform Capabilities
              </span>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#242424]">
                Built for campus speed, not restaurant wait times.
              </h2>
              <p className="text-sm sm:text-base text-neutral-600">
                Every workflow connects students, van operators, and campus
                administrators on one shared real-time data layer.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {CORE_FEATURES.map((feat) => {
                const Icon = feat.icon;
                return (
                  <div
                    key={feat.title}
                    className="rounded-2xl border border-neutral-200 bg-white p-6 hover:border-[#FC8019]/50 hover:shadow-sm transition-all space-y-3"
                  >
                    <div className="w-10 h-10 rounded-xl bg-[#FFF8F2] border border-[#FC8019]/25 text-[#FC8019] flex items-center justify-center">
                      <Icon className="w-5 h-5" />
                    </div>
                    <h3 className="font-display text-base font-extrabold text-[#242424]">
                      {feat.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed">
                      {feat.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section
          id="how-it-works"
          className="py-14 sm:py-16 bg-[#FFF8F2] border-y border-[#FC8019]/15"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-[#FC8019]">
                  How SnackStop Works
                </span>
                <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#242424] mt-1">
                  From craving to counter pickup in 4 steps
                </h2>
              </div>
              <Link
                to="/explore"
                className="text-sm font-bold text-[#FC8019] hover:underline inline-flex items-center gap-1"
              >
                Try ordering now <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {HOW_IT_WORKS_STEPS.map((step) => (
                <div
                  key={step.stepNumber}
                  className="bg-white rounded-2xl border border-neutral-200 p-5 space-y-2.5"
                >
                  <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#FC8019] text-white font-display text-xs font-extrabold">
                    {step.stepNumber}
                  </span>
                  <h3 className="font-display text-base font-extrabold text-[#242424]">
                    {step.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed">
                    {step.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Three-Portal Ecosystem */}
        <section id="portals" className="py-14 sm:py-20 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
            <div className="text-center max-w-2xl mx-auto space-y-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[#FC8019]">
                Unified Ecosystem
              </span>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#242424]">
                Three dedicated portals, one shared platform
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="rounded-2xl border border-neutral-200 p-6 flex flex-col justify-between space-y-5">
                <div className="space-y-2">
                  <span className="inline-flex px-2.5 py-1 rounded-full bg-[#FFF8F2] text-[#FC8019] text-xs font-bold">
                    Student Portal
                  </span>
                  <h3 className="font-display text-lg font-extrabold text-[#242424]">
                    Discover, Preorder &amp; Track
                  </h3>
                  <p className="text-xs sm:text-sm text-neutral-600">
                    Browse vans, customise dishes, place pickup orders, request
                    vans to your hostel/gate, and track preparation live.
                  </p>
                </div>
                <Link
                  to="/explore"
                  className="inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl bg-[#FC8019] hover:bg-[#E56E0C] text-white text-xs font-bold"
                >
                  Open Student Home <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              <div className="rounded-2xl border border-neutral-200 p-6 flex flex-col justify-between space-y-5">
                <div className="space-y-2">
                  <span className="inline-flex px-2.5 py-1 rounded-full bg-neutral-100 text-[#242424] text-xs font-bold">
                    Operator Portal
                  </span>
                  <h3 className="font-display text-lg font-extrabold text-[#242424]">
                    Fulfil Orders &amp; Manage Van
                  </h3>
                  <p className="text-xs sm:text-sm text-neutral-600">
                    Accept incoming orders, verify student pickup codes, update
                    menus, and manage campus bay availability.
                  </p>
                </div>
                <Link
                  to="/login"
                  className="inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl bg-[#242424] hover:bg-neutral-800 text-white text-xs font-bold"
                >
                  Operator One-Click Login <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              <div className="rounded-2xl border border-neutral-200 p-6 flex flex-col justify-between space-y-5">
                <div className="space-y-2">
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#6B21A8]/10 text-[#6B21A8] text-xs font-bold">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Super Admin
                  </span>
                  <h3 className="font-display text-lg font-extrabold text-[#242424]">
                    Govern &amp; Analyse Demand
                  </h3>
                  <p className="text-xs sm:text-sm text-neutral-600">
                    Approve vans, moderate users, audit order corrections, and
                    explore peak-hour forecasts in SnackStop Intelligence.
                  </p>
                </div>
                <Link
                  to="/login"
                  className="inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl bg-[#6B21A8] hover:bg-[#581C87] text-white text-xs font-bold"
                >
                  Admin One-Click Login <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Compact Landing Footer */}
      <footer className="bg-[#242424] text-neutral-400 py-8 border-t border-neutral-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-2 text-white font-display font-bold">
            <Truck className="w-4 h-4 text-[#FC8019]" />
            <span>Swiggy SnackStop</span>
            <span className="text-neutral-500 font-normal">
              • Swiggy Food for Thought 2.0
            </span>
          </div>
          <div className="flex items-center gap-5">
            <Link to="/explore" className="hover:text-[#FC8019]">
              Explore Vans
            </Link>
            <Link to="/login" className="hover:text-[#FC8019]">
              Portal Login
            </Link>
            <Link to="/about" className="hover:text-[#FC8019]">
              About
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
