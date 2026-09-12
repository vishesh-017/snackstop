import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Clock,
  MapPin,
  Minus,
  Navigation,
  Plus,
  Search,
  ShoppingBag,
  SlidersHorizontal,
  Star,
  X,
} from 'lucide-react';
import { MENU_CATEGORIES } from '../data/snackstopData';
import type { MenuCategory, Product, Van } from '../types/snackstop';
import { useSnackStop } from '../context/useSnackStop';
import { SafeImage } from '../components/common/SafeImage';
import { VegBadge } from '../components/common/VegBadge';
import { ProductDetailModal } from '../components/menu/ProductDetailModal';
import { CallVanModal } from '../components/home/CallVanModal';

export function VanMenuPage() {
  const { vanId } = useParams<{ vanId: string }>();
  const {
    vans,
    products,
    getVanDistance,
    selectedLocation,
    addToCart,
    decrementProductDefaultOrLatest,
    getProductQuantity,
    isProductAvailable,
    totalCartCount,
    cartSubtotal,
    cart,
    setIsCartDrawerOpen,
  } = useSnackStop();

  const [selectedCategory, setSelectedCategory] =
    useState<MenuCategory>('All Items');
  const [menuSearch, setMenuSearch] = useState<string>('');
  const [activeProduct, setActiveProduct] = useState<Product | null>(null);
  const [callModalVan, setCallModalVan] = useState<Van | null>(null);

  const van = vans.find((v) => v.id === vanId);

  const vanProducts = useMemo(() => {
    if (!van) return [];
    return products.filter((p) => p.vanId === van.id);
  }, [van, products]);

  const filteredMenu = useMemo(() => {
    const query = menuSearch.trim().toLowerCase();
    return vanProducts.filter((item) => {
      const matchesCategory =
        selectedCategory === 'All Items' || item.category === selectedCategory;
      const matchesQuery =
        !query ||
        item.name.toLowerCase().includes(query) ||
        item.description.toLowerCase().includes(query) ||
        item.category.toLowerCase().includes(query);
      return matchesCategory && matchesQuery;
    });
  }, [vanProducts, selectedCategory, menuSearch]);

  if (!van) {
    return (
      <section className="py-16 bg-white">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-4">
          <h1 className="font-display text-2xl font-extrabold text-[#242424]">
            Food van not found
          </h1>
          <p className="text-sm text-neutral-600">
            We could not match this van in the current campus demo list.
          </p>
          <Link
            to="/"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#FC8019] text-white text-sm font-bold hover:bg-[#E56E0C] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Student Home
          </Link>
        </div>
      </section>
    );
  }

  const vanAvailability = van.availability ?? van.status;
  const isOpen = vanAvailability === 'Open';
  const distanceMeters = getVanDistance(van);

  return (
    <div className="bg-white pb-24">
      {/* Top Van Overview Banner */}
      <section className="bg-[#FFF8F2]/65 border-b border-neutral-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-neutral-600 hover:text-[#FC8019] transition-colors mb-5"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to nearby vans
          </Link>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
            <div className="lg:col-span-5">
              <div className="relative rounded-2xl overflow-hidden border border-neutral-200 bg-[#F5F5F5] shadow-sm">
                <SafeImage
                  src={van.coverImage || van.image}
                  alt={van.name}
                  className="w-full aspect-[16/10] object-cover block"
                  fallbackLabel={van.name}
                />
                <div className="absolute top-3 left-3">
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold shadow-xs ${
                      isOpen
                        ? 'bg-white/95 text-[#0F8A45]'
                        : vanAvailability === 'Closed'
                          ? 'bg-white/95 text-red-700'
                          : 'bg-white/95 text-amber-700'
                    }`}
                  >
                    <span
                      className={`w-2 h-2 rounded-full ${
                        isOpen
                          ? 'bg-[#0F8A45]'
                          : vanAvailability === 'Closed'
                            ? 'bg-red-600'
                            : 'bg-amber-500'
                      }`}
                    />
                    {vanAvailability}
                  </span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 space-y-4">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="px-2.5 py-1 rounded-lg bg-white border border-neutral-200 text-xs font-semibold text-[#242424]">
                  {van.category}
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-neutral-200 text-xs font-bold text-[#242424]">
                  <Star className="w-3.5 h-3.5 fill-[#FC8019] text-[#FC8019]" />
                  {van.rating}
                </span>
                {van.isVegOnly && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-neutral-200 text-xs font-semibold text-[#0F8A45]">
                    <VegBadge />
                    Pure Veg Van
                  </span>
                )}
              </div>

              <div>
                <h1 className="font-display text-2xl sm:text-4xl font-extrabold text-[#242424] tracking-tight">
                  {van.name}
                </h1>
                <p className="text-sm sm:text-base text-neutral-600 mt-2 leading-relaxed max-w-2xl">
                  {van.description}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1 text-xs sm:text-sm text-neutral-600">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#242424]">
                  <MapPin className="w-4 h-4 text-[#FC8019]" />
                  {distanceMeters} m from {selectedLocation.shortLabel}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-neutral-400" />
                  {van.operatingHours || van.serviceWindow}
                </span>
                <span className="inline-flex items-center gap-1.5 text-neutral-600 font-medium">
                  Current spot: {van.currentLocation}
                </span>
              </div>

              <div className="pt-1 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  disabled={!isOpen}
                  onClick={() => setCallModalVan(van)}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold transition-colors ${
                    isOpen
                      ? 'bg-[#242424] hover:bg-[#FC8019] text-white cursor-pointer'
                      : 'bg-neutral-200 text-neutral-500 cursor-not-allowed'
                  }`}
                >
                  <Navigation className="w-4 h-4" />
                  CALL THE VAN
                </button>
                {!isOpen && (
                  <span className="text-xs font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-xl">
                    Van is currently {vanAvailability.toLowerCase()} — ordering
                    paused
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Menu Heading + Search + Sticky Categories */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#242424] tracking-tight">
              What&apos;s cooking today?
            </h2>
            <p className="text-sm text-neutral-500 mt-1">
              Freshly prepared favourites, made for campus life.
            </p>
          </div>

          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="menu-search"
              name="menu-search"
              type="search"
              value={menuSearch}
              onChange={(e) => setMenuSearch(e.target.value)}
              placeholder={`Search in ${van.name}`}
              aria-label={`Search menu items in ${van.name}`}
              className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-[#F5F5F5] border border-transparent focus:bg-white focus:border-[#FC8019]/50 focus:outline-none text-sm text-[#242424] placeholder:text-neutral-500 transition-all"
            />
            {menuSearch && (
              <button
                type="button"
                onClick={() => setMenuSearch('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-full text-neutral-400 hover:text-[#242424] cursor-pointer"
                aria-label="Clear menu search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Sticky Category Bar */}
      <div className="sticky top-[101px] z-30 bg-white/95 backdrop-blur-md border-y border-neutral-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div
            className="flex items-center gap-2 py-3 overflow-x-auto no-scrollbar"
            role="tablist"
            aria-label="Menu categories"
          >
            {MENU_CATEGORIES.map((category) => {
              const active = selectedCategory === category;
              const count =
                category === 'All Items'
                  ? vanProducts.length
                  : vanProducts.filter((p) => p.category === category).length;

              if (category !== 'All Items' && count === 0) return null;

              return (
                <button
                  key={category}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedCategory(category)}
                  className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap transition-all cursor-pointer shrink-0 ${
                    active
                      ? 'bg-[#FC8019] text-white shadow-xs'
                      : 'bg-[#F5F5F5] text-[#242424] hover:bg-neutral-200/70'
                  }`}
                >
                  {category}
                  <span
                    className={`ml-1.5 text-[11px] ${
                      active ? 'text-white/85' : 'text-neutral-500'
                    }`}
                  >
                    ({count})
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Menu Product Catalogue */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-7">
        {filteredMenu.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-neutral-300 bg-[#F5F5F5]/60 p-10 text-center space-y-3">
            <p className="text-base font-bold text-[#242424]">
              No menu items match your filter
            </p>
            <p className="text-sm text-neutral-500">
              Clear your search or switch back to All Items to see everything on{' '}
              {van.name}.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('All Items');
                setMenuSearch('');
              }}
              className="px-4 py-2 rounded-xl bg-[#FC8019] text-white text-xs font-bold hover:bg-[#E56E0C] transition-colors cursor-pointer"
            >
              Show All Items
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            {filteredMenu.map((item) => {
              const qty = getProductQuantity(item.id);
              const available = isProductAvailable(item.id);
              const hasCustomisations = Boolean(
                item.customisations && item.customisations.length > 0
              );

              return (
                <article
                  key={item.id}
                  className={`group bg-white rounded-xl border border-neutral-200 transition-all p-3.5 sm:p-4 flex md:flex-col justify-between gap-3.5 ${
                    available
                      ? 'hover:border-neutral-300 hover:shadow-sm'
                      : 'opacity-75 bg-neutral-50'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setActiveProduct(item)}
                    className="relative w-24 h-24 sm:w-28 sm:h-28 md:w-full md:h-auto md:aspect-[4/3] rounded-xl overflow-hidden bg-[#F5F5F5] shrink-0 cursor-pointer order-2 md:order-1"
                    aria-label={`Inspect ${item.name}`}
                  >
                    <SafeImage
                      src={item.image}
                      alt={item.name}
                      className={`w-full h-full object-cover transition-transform duration-300 ${
                        available
                          ? 'group-hover:scale-[1.03]'
                          : 'grayscale-[45%]'
                      }`}
                      fallbackLabel={item.name}
                    />
                    {!available ? (
                      <span className="hidden md:inline-block absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md bg-[#242424]/90 text-white text-[11px] font-bold shadow-xs">
                        Unavailable
                      </span>
                    ) : (
                      item.tag && (
                        <span className="hidden md:inline-block absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md bg-white/95 text-[#242424] text-[11px] font-bold shadow-xs">
                          {item.tag}
                        </span>
                      )
                    )}
                  </button>

                  <div className="flex-1 min-w-0 flex flex-col justify-between gap-3 order-1 md:order-2">
                    <div className="space-y-1">
                      <div className="flex items-start gap-2">
                        {item.isVeg && <VegBadge className="mt-1" />}
                        <button
                          type="button"
                          onClick={() => setActiveProduct(item)}
                          className="font-display text-sm sm:text-base font-bold text-[#242424] group-hover:text-[#FC8019] transition-colors text-left leading-snug cursor-pointer"
                        >
                          {item.name}
                        </button>
                      </div>

                      <p className="text-xs text-neutral-500 line-clamp-2 leading-relaxed">
                        {item.description}
                      </p>

                      {hasCustomisations && available && (
                        <button
                          type="button"
                          onClick={() => setActiveProduct(item)}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#6B21A8] hover:underline pt-0.5 cursor-pointer"
                        >
                          <SlidersHorizontal className="w-3 h-3" />
                          Customisable
                        </button>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-3 pt-2 border-t border-neutral-100">
                      <span className="text-base font-extrabold text-[#242424]">
                        ₹{item.price}
                      </span>

                      {!available ? (
                        <span className="px-3 py-1.5 rounded-lg bg-neutral-100 text-neutral-500 text-xs font-bold">
                          Unavailable
                        </span>
                      ) : qty === 0 ? (
                        <button
                          type="button"
                          onClick={() =>
                            hasCustomisations
                              ? setActiveProduct(item)
                              : addToCart(item)
                          }
                          className="px-4 py-1.5 rounded-lg bg-white border border-[#FC8019] text-[#FC8019] hover:bg-[#FC8019] hover:text-white text-xs font-extrabold uppercase tracking-wide transition-colors cursor-pointer"
                        >
                          Add
                        </button>
                      ) : (
                        <div className="inline-flex items-center rounded-lg bg-[#FC8019] text-white shadow-xs">
                          <button
                            type="button"
                            onClick={() =>
                              decrementProductDefaultOrLatest(item.id)
                            }
                            className="p-1.5 hover:bg-[#E56E0C] rounded-l-lg transition-colors cursor-pointer"
                            aria-label={`Remove one ${item.name}`}
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="px-2.5 text-xs font-extrabold tabular-nums">
                            {qty}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              hasCustomisations
                                ? setActiveProduct(item)
                                : addToCart(item)
                            }
                            className="p-1.5 hover:bg-[#E56E0C] rounded-r-lg transition-colors cursor-pointer"
                            aria-label={`Add more ${item.name}`}
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Floating Cart Bar */}
      {totalCartCount > 0 && (
        <div className="fixed bottom-16 md:bottom-5 inset-x-0 z-30 px-4 pointer-events-none">
          <div className="max-w-xl mx-auto pointer-events-auto">
            <div className="rounded-2xl bg-[#242424] text-white px-4 py-3 shadow-xl flex items-center justify-between gap-4 border border-white/10">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-[#FC8019] text-white flex items-center justify-center shrink-0">
                  <ShoppingBag className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold truncate">
                    {totalCartCount} {totalCartCount === 1 ? 'item' : 'items'} • ₹
                    {cartSubtotal}
                  </p>
                  <p className="text-[11px] text-neutral-300 truncate">
                    {cart.vanName}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsCartDrawerOpen(true)}
                  className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold transition-colors cursor-pointer"
                >
                  View Cart
                </button>
                <Link
                  to="/checkout"
                  className="px-4 py-2 rounded-xl bg-[#FC8019] hover:bg-[#E56E0C] text-white text-xs sm:text-sm font-bold transition-colors"
                >
                  Checkout →
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      <ProductDetailModal
        product={activeProduct}
        onClose={() => setActiveProduct(null)}
      />
      <CallVanModal
        key={callModalVan?.id ?? 'closed'}
        van={callModalVan}
        onClose={() => setCallModalVan(null)}
      />
    </div>
  );
}
