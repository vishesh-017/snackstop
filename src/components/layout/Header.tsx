import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Check,
  ChevronDown,
  LogIn,
  LogOut,
  MapPin,
  Search,
  ShieldCheck,
  ShoppingBag,
  Store,
  Truck,
  User,
  X,
} from 'lucide-react';
import { CAMPUS_LOCATIONS } from '../../data/snackstopData';
import { useSnackStop } from '../../context/useSnackStop';
import { NotificationBell } from './NotificationBell';

export function Header() {
  const {
    role,
    setRole,
    platformConfig,
    activeStudent,
    studentSession,
    operatorSession,
    adminSession,
    logoutOperator,
    logoutAdmin,
    selectedLocation,
    setSelectedLocationById,
    searchQuery,
    setSearchQuery,
    totalCartCount,
    setIsCartDrawerOpen,
  } = useSnackStop();

  const [locationOpen, setLocationOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const routeLocation = useLocation();

  const isOperatorRoute =
    routeLocation.pathname.startsWith('/operator') && Boolean(operatorSession);
  const isAdminRoute =
    routeLocation.pathname.startsWith('/admin') && Boolean(adminSession);
  const isPortalWorkspace = isOperatorRoute || isAdminRoute;

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setLocationOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    if (routeLocation.pathname !== '/explore' && value.trim().length > 0) {
      navigate('/explore');
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-neutral-200/80">
      {/* Platform Maintenance or Suspended Account Notice */}
      {role === 'student' &&
        (platformConfig.maintenanceMode ||
          activeStudent?.accountStatus === 'Suspended') && (
          <div className="bg-red-50 border-b border-red-200 px-4 py-2 text-center text-xs font-semibold text-red-700">
            {platformConfig.maintenanceMode
              ? 'Platform Maintenance Mode is active — new orders are temporarily paused.'
              : `Account notice (${activeStudent?.name}): Your student account is currently suspended. New orders are disabled.`}
          </div>
        )}

      {/* Main Header */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="h-16 flex items-center justify-between gap-2.5 lg:gap-4">
          {/* Left: Logo + Location Selector (Student mode) or Portal Label */}
          <div className="flex items-center gap-2 sm:gap-4 min-w-0 flex-1 md:flex-initial">
            <Link
              to="/"
              onClick={() => {
                if (!isPortalWorkspace) setRole('student');
              }}
              className="flex items-center gap-2.5 shrink-0 group"
            >
              <div className="w-9 h-9 rounded-xl bg-[#FC8019] text-white flex items-center justify-center shadow-xs group-hover:bg-[#E56E0C] transition-colors">
                <Truck className="w-5 h-5" />
              </div>
              <div className="leading-none">
                <span className="block text-[10px] font-bold uppercase tracking-wider text-[#FC8019]">
                  Swiggy
                </span>
                <span className="block font-display text-base sm:text-lg font-extrabold text-[#242424] tracking-tight">
                  SnackStop
                </span>
              </div>
            </Link>

            <div className="h-6 w-px bg-neutral-200 hidden sm:block shrink-0" />

            {isPortalWorkspace ? (
              <div className="flex items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${
                    isAdminRoute
                      ? 'bg-[#6B21A8]/10 text-[#6B21A8]'
                      : 'bg-[#FFF8F2] border border-[#FC8019]/25 text-[#FC8019]'
                  }`}
                >
                  {isAdminRoute ? (
                    <ShieldCheck className="w-3.5 h-3.5" />
                  ) : (
                    <Store className="w-3.5 h-3.5" />
                  )}
                  {isAdminRoute ? 'Super Admin Console' : 'Food Partner Console'}
                </span>
              </div>
            ) : (
              <div
                className="relative min-w-0 flex-1 md:flex-initial"
                ref={dropdownRef}
              >
                <button
                  type="button"
                  onClick={() => setLocationOpen((o) => !o)}
                  className="flex items-center gap-1.5 py-1.5 px-2 rounded-lg hover:bg-[#F5F5F5] transition-colors text-left w-full max-w-full md:w-auto lg:max-w-none cursor-pointer"
                  aria-expanded={locationOpen}
                  aria-haspopup="listbox"
                >
                  <MapPin className="w-4 h-4 text-[#FC8019] shrink-0" />
                  <div className="min-w-0">
                    <span className="hidden md:block text-[10px] font-semibold uppercase tracking-wide text-neutral-400 leading-none">
                      Campus Location
                    </span>
                    <span className="block text-xs sm:text-sm font-semibold text-[#242424] truncate">
                      {selectedLocation.label}
                    </span>
                  </div>
                  <ChevronDown
                    className={`w-4 h-4 text-neutral-500 shrink-0 transition-transform duration-150 ${
                      locationOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {locationOpen && (
                  <div
                    className="absolute left-0 mt-2 w-72 sm:w-80 bg-white rounded-xl shadow-xl border border-neutral-200 py-2 z-50"
                    role="listbox"
                    aria-label="Select campus pickup location"
                  >
                    <div className="px-3.5 py-1.5 border-b border-neutral-100">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">
                        Select Campus Zone
                      </p>
                    </div>
                    <div className="py-1">
                      {CAMPUS_LOCATIONS.map((loc) => {
                        const isActive = loc.id === selectedLocation.id;
                        return (
                          <button
                            key={loc.id}
                            type="button"
                            role="option"
                            aria-selected={isActive}
                            onClick={() => {
                              setSelectedLocationById(loc.id);
                              setLocationOpen(false);
                            }}
                            className={`w-full px-3.5 py-2.5 flex items-start justify-between gap-2 text-left transition-colors cursor-pointer ${
                              isActive
                                ? 'bg-[#FFF8F2]'
                                : 'hover:bg-[#F5F5F5]'
                            }`}
                          >
                            <div className="min-w-0">
                              <p
                                className={`text-sm font-semibold truncate ${
                                  isActive ? 'text-[#FC8019]' : 'text-[#242424]'
                                }`}
                              >
                                {loc.label}
                              </p>
                              <p className="text-xs text-neutral-500 truncate">
                                {loc.areaDetail}
                              </p>
                            </div>
                            {isActive && (
                              <Check className="w-4 h-4 text-[#FC8019] shrink-0 mt-0.5" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Desktop Search Bar (Student mode only) */}
          {!isPortalWorkspace && (
            <div className="hidden md:flex flex-1 min-w-[260px] max-w-md lg:max-w-lg">
              <div className="relative w-full">
                <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="desktop-search"
                  name="desktop-search"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => handleSearchChange(e.target.value)}
                  placeholder="Search food, vans or campus locations"
                  aria-label="Search food, vans or campus locations"
                  className="w-full pl-9 pr-8 py-2 rounded-xl bg-[#F5F5F5] border border-transparent focus:bg-white focus:border-[#FC8019]/50 focus:outline-none text-[13px] lg:text-sm text-[#242424] placeholder:text-neutral-500 transition-all"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-full text-neutral-400 hover:text-[#242424] cursor-pointer"
                    aria-label="Clear search"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Right Controls */}
          {isPortalWorkspace ? (
            <div className="flex items-center gap-2.5 shrink-0">
              <Link
                to="/explore"
                onClick={() => setRole('student')}
                className="hidden sm:inline-flex items-center px-3 py-1.5 rounded-xl border border-neutral-200 hover:border-[#FC8019] text-xs font-semibold text-[#242424] transition-colors"
              >
                Student View
              </Link>
              <div className="hidden sm:inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#F5F5F5] text-xs font-bold text-[#242424]">
                <User className="w-3.5 h-3.5 text-[#FC8019]" />
                <span className="max-w-[140px] truncate">
                  {isAdminRoute
                    ? adminSession?.name
                    : operatorSession?.partnerName}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (isAdminRoute) {
                    logoutAdmin();
                    navigate('/login');
                  } else {
                    logoutOperator();
                    navigate('/login');
                  }
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-neutral-200 hover:bg-red-50 hover:text-red-700 hover:border-red-200 text-xs font-bold text-[#242424] transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 lg:gap-2.5 shrink-0">
              <nav
                className="hidden lg:flex items-center gap-0.5"
                aria-label="Primary navigation"
              >
                <NavLink
                  to="/explore"
                  end
                  onClick={() => setRole('student')}
                  className={({ isActive }) =>
                    `px-2.5 py-2 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap ${
                      isActive
                        ? 'text-[#FC8019] bg-[#FFF8F2]'
                        : 'text-[#242424] hover:text-[#FC8019] hover:bg-[#F5F5F5]'
                    }`
                  }
                >
                  Vans
                </NavLink>
                <NavLink
                  to="/orders"
                  className={({ isActive }) =>
                    `px-2.5 py-2 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap ${
                      isActive
                        ? 'text-[#FC8019] bg-[#FFF8F2]'
                        : 'text-[#242424] hover:text-[#FC8019] hover:bg-[#F5F5F5]'
                    }`
                  }
                >
                  Orders
                </NavLink>
              </nav>

              <NotificationBell />

              <button
                type="button"
                onClick={() => setIsCartDrawerOpen(true)}
                className="relative inline-flex items-center gap-1.5 px-2.5 xl:px-3 py-2 rounded-xl border border-neutral-200 bg-white hover:border-[#FC8019]/50 hover:bg-[#FFF8F2] text-sm font-semibold text-[#242424] transition-all cursor-pointer"
                aria-label={`Open cart with ${totalCartCount} items`}
              >
                <ShoppingBag className="w-4 h-4 text-[#FC8019]" />
                <span className="hidden xl:inline">Bag</span>
                <span
                  className={`inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full text-xs font-bold tabular-nums ${
                    totalCartCount > 0
                      ? 'bg-[#FC8019] text-white'
                      : 'bg-[#F5F5F5] text-neutral-600'
                  }`}
                >
                  {totalCartCount}
                </span>
              </button>

              {adminSession ? (
                <NavLink
                  to="/admin/dashboard"
                  className="hidden md:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#6B21A8] text-white text-xs font-bold"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>Admin</span>
                </NavLink>
              ) : operatorSession ? (
                <NavLink
                  to="/operator/dashboard"
                  className="hidden md:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#242424] text-white text-xs font-bold"
                >
                  <Store className="w-4 h-4 text-[#FC8019]" />
                  <span>Dashboard</span>
                </NavLink>
              ) : studentSession ? (
                <NavLink
                  to="/profile"
                  className={({ isActive }) =>
                    `hidden md:inline-flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-sm font-semibold transition-colors ${
                      isActive
                        ? 'bg-[#242424] text-white'
                        : 'text-[#242424] hover:bg-[#F5F5F5] border border-neutral-200'
                    }`
                  }
                  aria-label="Student profile"
                >
                  <span className="w-7 h-7 rounded-full bg-[#FFF8F2] border border-[#FC8019]/30 text-[#FC8019] flex items-center justify-center">
                    <User className="w-4 h-4" />
                  </span>
                  <span className="max-w-[96px] truncate">
                    {studentSession.name.split(' ')[0]}
                  </span>
                </NavLink>
              ) : (
                <NavLink
                  to="/login"
                  className={({ isActive }) =>
                    `hidden md:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-bold transition-colors whitespace-nowrap ${
                      isActive
                        ? 'bg-[#242424] text-white'
                        : 'bg-[#FC8019] hover:bg-[#E56E0C] text-white shadow-xs'
                    }`
                  }
                  aria-label="Student login"
                >
                  <LogIn className="w-4 h-4" />
                  <span>Login</span>
                </NavLink>
              )}
            </div>
          )}
        </div>

        {/* Mobile Search Bar (Student mode only) */}
        {!isPortalWorkspace && (
          <div className="md:hidden pb-3">
            <div className="relative">
              <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="mobile-search"
                name="mobile-search"
                type="search"
                value={searchQuery}
                onChange={(e) => handleSearchChange(e.target.value)}
                placeholder="Search food, vans or campus locations"
                aria-label="Search food, vans or campus locations"
                className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-[#F5F5F5] border border-transparent focus:bg-white focus:border-[#FC8019]/50 focus:outline-none text-sm text-[#242424] placeholder:text-neutral-500 transition-all"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-full text-neutral-400 hover:text-[#242424] cursor-pointer"
                  aria-label="Clear search"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
