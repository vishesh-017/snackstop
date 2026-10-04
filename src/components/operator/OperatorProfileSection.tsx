import { useState, type FormEvent } from 'react';
import { CheckCircle2, Save } from 'lucide-react';
import {
  DEMO_PAYMENT_METHODS,
  MENU_CATEGORIES,
  OPERATOR_CAMPUS_LOCATIONS,
  VAN_COVER_PRESETS,
} from '../../data/snackstopData';
import type { PaymentMethod, Van } from '../../types/snackstop';
import { useSnackStop } from '../../context/useSnackStop';
import { SafeImage } from '../common/SafeImage';

const AVAILABLE_CATEGORIES = MENU_CATEGORIES.filter((c) => c !== 'All Items');

export function OperatorProfileSection({ van }: { van: Van }) {
  const { updateVanProfile } = useSnackStop();

  const [name, setName] = useState(van.name);
  const [description, setDescription] = useState(van.description);
  const [categories, setCategories] = useState<string[]>(van.categories ?? []);
  const [coverImage, setCoverImage] = useState(van.coverImage || van.image);
  const [logo, setLogo] = useState(van.logo || '/favicon.svg');
  const [phone, setPhone] = useState(van.contactDetails?.phone ?? '');
  const [email, setEmail] = useState(van.contactDetails?.email ?? '');
  const [operatingHours, setOperatingHours] = useState(
    van.operatingHours || van.serviceWindow
  );
  const [pickupLocation, setPickupLocation] = useState(van.currentLocation);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>(
    van.supportedPaymentMethods ?? ['UPI (Demo)', 'Pay at Pickup', 'Cash at Pickup']
  );

  const [error, setError] = useState('');
  const [savedBanner, setSavedBanner] = useState('');

  const toggleCategory = (cat: string) => {
    setCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  const togglePayment = (method: PaymentMethod) => {
    setPaymentMethods((prev) =>
      prev.includes(method)
        ? prev.filter((m) => m !== method)
        : [...prev, method]
    );
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      setError('Van name must be at least 2 characters.');
      return;
    }
    if (description.trim().length < 10) {
      setError('Please enter a business description (10+ characters).');
      return;
    }
    if (categories.length === 0) {
      setError('Select at least one food category.');
      return;
    }
    if (!phone.trim() || !email.trim().includes('@')) {
      setError('Please provide valid partner contact phone and email.');
      return;
    }
    if (!operatingHours.trim()) {
      setError('Please specify operating hours.');
      return;
    }
    if (paymentMethods.length === 0) {
      setError('Select at least one supported payment method.');
      return;
    }

    setError('');
    const res = updateVanProfile(van.id, {
      name: name.trim(),
      description: description.trim(),
      categories,
      coverImage,
      image: coverImage,
      logo,
      contactDetails: { phone: phone.trim(), email: email.trim() },
      operatingHours: operatingHours.trim(),
      serviceWindow: operatingHours.trim(),
      currentLocation: pickupLocation,
      supportedPaymentMethods: paymentMethods,
    });
    if (!res.ok) {
      setError(res.error ?? 'Action restricted.');
      return;
    }
    setSavedBanner(
      'Van profile updated! Changes are now live on Student Home and the van menu page.'
    );
  };

  return (
    <div className="space-y-5 max-w-4xl">
      <div>
        <h2 className="font-display text-xl font-extrabold text-[#242424]">
          Van Profile Management
        </h2>
        <p className="text-xs sm:text-sm text-neutral-500">
          Updates here reflect immediately on the Student Home cards, Van Menu
          banner, and Checkout options.
        </p>
      </div>

      {savedBanner && (
        <div
          role="status"
          className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 flex items-center justify-between gap-2 text-xs sm:text-sm font-semibold text-emerald-800"
        >
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {savedBanner}
          </span>
          <button
            type="button"
            onClick={() => setSavedBanner('')}
            className="text-xs underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl border border-neutral-200 p-5 sm:p-6 space-y-5"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label
              htmlFor="van-profile-name"
              className="block text-xs font-bold text-[#242424]"
            >
              Van Name
            </label>
            <input
              id="van-profile-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm font-semibold focus:outline-none focus:border-[#FC8019]"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="van-profile-hours"
              className="block text-xs font-bold text-[#242424]"
            >
              Operating Hours
            </label>
            <input
              id="van-profile-hours"
              type="text"
              value={operatingHours}
              onChange={(e) => setOperatingHours(e.target.value)}
              placeholder="e.g. 12 PM – 10 PM"
              className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm focus:outline-none focus:border-[#FC8019]"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="van-profile-desc"
            className="block text-xs font-bold text-[#242424]"
          >
            Business Description
          </label>
          <textarea
            id="van-profile-desc"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm focus:outline-none focus:border-[#FC8019]"
          />
        </div>

        {/* Food Categories */}
        <div className="space-y-2">
          <span className="block text-xs font-bold text-[#242424]">
            Food Categories
          </span>
          <div className="flex flex-wrap gap-2">
            {AVAILABLE_CATEGORIES.map((cat) => {
              const active = categories.includes(cat);
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => toggleCategory(cat)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#FFF8F2] border-[#FC8019] text-[#FC8019]'
                      : 'bg-white border-neutral-200 text-neutral-600 hover:border-neutral-300'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        {/* Cover Image & Logo */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <label
              htmlFor="van-cover-preset"
              className="block text-xs font-bold text-[#242424]"
            >
              Van Cover Image
            </label>
            <div className="flex items-center gap-3">
              <SafeImage
                src={coverImage}
                alt="Van cover preview"
                className="w-20 h-14 rounded-xl object-cover border border-neutral-200 shrink-0"
              />
              <select
                id="van-cover-preset"
                value={coverImage}
                onChange={(e) => setCoverImage(e.target.value)}
                className="flex-1 px-3 py-2 rounded-xl border border-neutral-300 bg-white text-xs font-semibold focus:outline-none focus:border-[#FC8019]"
              >
                {VAN_COVER_PRESETS.map((preset) => (
                  <option key={preset.path} value={preset.path}>
                    {preset.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <label
              htmlFor="van-logo-path"
              className="block text-xs font-bold text-[#242424]"
            >
              Van Logo Asset
            </label>
            <div className="flex items-center gap-3">
              <img
                src={logo}
                alt="Van logo"
                className="w-12 h-12 rounded-xl border border-neutral-200 p-1.5 bg-[#FFF8F2] shrink-0 object-contain"
              />
              <input
                id="van-logo-path"
                type="text"
                value={logo}
                onChange={(e) => setLogo(e.target.value)}
                className="flex-1 px-3 py-2 rounded-xl border border-neutral-300 text-xs focus:outline-none focus:border-[#FC8019]"
              />
            </div>
          </div>
        </div>

        {/* Contact & Pickup Location */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <label
              htmlFor="van-phone"
              className="block text-xs font-bold text-[#242424]"
            >
              Contact Phone
            </label>
            <input
              id="van-phone"
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-sm focus:outline-none focus:border-[#FC8019]"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="van-email"
              className="block text-xs font-bold text-[#242424]"
            >
              Contact Email
            </label>
            <input
              id="van-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-sm focus:outline-none focus:border-[#FC8019]"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="van-pickup-loc"
              className="block text-xs font-bold text-[#242424]"
            >
              Default Pickup Location
            </label>
            <select
              id="van-pickup-loc"
              value={pickupLocation}
              onChange={(e) => setPickupLocation(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-neutral-300 bg-white text-sm focus:outline-none focus:border-[#FC8019]"
            >
              {OPERATOR_CAMPUS_LOCATIONS.map((loc) => (
                <option key={loc} value={loc}>
                  {loc}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Supported Payment Methods */}
        <div className="space-y-2">
          <span className="block text-xs font-bold text-[#242424]">
            Supported Payment Methods (Demo)
          </span>
          <div className="flex flex-wrap gap-3">
            {DEMO_PAYMENT_METHODS.map((m) => (
              <label
                key={m.id}
                className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-neutral-200 text-xs font-semibold text-[#242424] cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={paymentMethods.includes(m.id)}
                  onChange={() => togglePayment(m.id)}
                  className="accent-[#FC8019] w-4 h-4"
                />
                {m.label}
              </label>
            ))}
          </div>
        </div>

        {error && (
          <p
            role="alert"
            className="text-xs font-semibold text-red-600 bg-red-50 border border-red-200 rounded-xl px-3 py-2"
          >
            {error}
          </p>
        )}

        <div className="pt-2 border-t border-neutral-100 flex justify-end">
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#FC8019] hover:bg-[#E56E0C] text-white text-sm font-bold shadow-xs transition-colors cursor-pointer"
          >
            <Save className="w-4 h-4" />
            Save Van Profile
          </button>
        </div>
      </form>
    </div>
  );
}
