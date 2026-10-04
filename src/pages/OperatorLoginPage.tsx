import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Info,
  Lock,
  LogIn,
  Mail,
  ShieldCheck,
  Truck,
  UserPlus,
} from 'lucide-react';
import { useSnackStop } from '../context/useSnackStop';

export function OperatorLoginPage() {
  const {
    vans,
    operatorSession,
    loginOperator,
    registerOperator,
    enabledCampusLocations,
    setRole,
  } = useSnackStop();
  const navigate = useNavigate();
  const location = useLocation();

  const [tab, setTab] = useState<'login' | 'register'>(
    location.pathname === '/operator/register' ? 'register' : 'login'
  );

  // Login form state
  const [selectedVanId, setSelectedVanId] = useState<string>(
    vans[0]?.id ?? 'the-frankie-stop'
  );
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [error, setError] = useState<string>('');
  const [showForgotNote, setShowForgotNote] = useState<boolean>(false);

  // Registration form state
  const [regName, setRegName] = useState<string>('');
  const [regEmail, setRegEmail] = useState<string>('');
  const [regPhone, setRegPhone] = useState<string>('');
  const [regVanName, setRegVanName] = useState<string>('');
  const [regDescription, setRegDescription] = useState<string>('');
  const [regCategory, setRegCategory] = useState<string>('Frankies & Rolls');
  const [regHours, setRegHours] = useState<string>('11:00 AM – 9:30 PM');
  const [regLocation, setRegLocation] = useState<string>(
    enabledCampusLocations[0]?.name ?? 'Nirma University, Main Gate'
  );

  if (operatorSession) {
    return <Navigate to="/operator/dashboard" replace />;
  }

  const handleDemoFill = () => {
    const van = vans.find((v) => v.id === selectedVanId) ?? vans[0];
    setEmail(van?.contactDetails?.email ?? 'partner@snackstop.demo');
    setPassword('demo-partner');
    setError('');
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleanedEmail = email.trim();
    if (!cleanedEmail || !cleanedEmail.includes('@')) {
      setError('Please enter a valid partner email address.');
      return;
    }
    if (password.trim().length < 4) {
      setError('Please enter a demo password (minimum 4 characters).');
      return;
    }

    const van = vans.find((v) => v.id === selectedVanId) ?? vans[0];
    const res = loginOperator({
      email: cleanedEmail,
      partnerName: `${van?.name ?? 'SnackStop'} Partner`,
      vanId: selectedVanId,
    });
    if (!res.ok) {
      setError(res.error ?? 'Could not sign in as operator.');
      return;
    }
    navigate('/operator/dashboard');
  };

  const handleRegister = (e: FormEvent) => {
    e.preventDefault();
    setError('');
    const res = registerOperator({
      name: regName,
      email: regEmail,
      phone: regPhone,
      vanName: regVanName,
      vanDescription: regDescription,
      categories: [regCategory],
      operatingHours: regHours,
      currentLocation: regLocation,
    });
    if (!res.ok) {
      setError(res.error ?? 'Could not submit partner registration.');
      return;
    }
    navigate('/operator/dashboard');
  };

  return (
    <section className="py-10 sm:py-14 bg-[#F5F5F5]/70 min-h-[82vh] flex items-center">
      <div className="max-w-lg w-full mx-auto px-4">
        <Link
          to="/"
          onClick={() => setRole('student')}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-neutral-600 hover:text-[#FC8019] transition-colors mb-5"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Student Home
        </Link>

        <div className="bg-white rounded-2xl border border-neutral-200 shadow-sm overflow-hidden">
          <div className="bg-[#FFF8F2] border-b border-[#FC8019]/20 px-6 py-5 space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#FC8019] text-white flex items-center justify-center">
                  <Truck className="w-5 h-5" />
                </div>
                <div>
                  <span className="block text-[10px] font-bold uppercase tracking-wider text-[#FC8019]">
                    Swiggy SnackStop
                  </span>
                  <span className="font-display text-base font-extrabold text-[#242424]">
                    Partner Portal
                  </span>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#6B21A8]/10 text-[#6B21A8] text-[11px] font-bold">
                <ShieldCheck className="w-3.5 h-3.5" />
                Demo Login
              </span>
            </div>
            <h1 className="font-display text-xl sm:text-2xl font-extrabold text-[#242424] pt-1">
              {tab === 'login'
                ? 'Sign in as a Food Van Partner'
                : 'Register Your Campus Food Van'}
            </h1>
            <p className="text-xs sm:text-sm text-neutral-600">
              {tab === 'login'
                ? 'Demo operator access for managing incoming orders, menus, van location, and Call the Van requests.'
                : 'Submit your van partner application for Super Admin review and onboarding.'}
            </p>
          </div>

          <div className="grid grid-cols-2 border-b border-neutral-200 bg-[#F5F5F5]/60">
            <button
              type="button"
              onClick={() => {
                setTab('login');
                setError('');
              }}
              className={`py-3 text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 border-b-2 transition-colors cursor-pointer ${
                tab === 'login'
                  ? 'border-[#FC8019] text-[#FC8019] bg-white'
                  : 'border-transparent text-neutral-500 hover:text-[#242424]'
              }`}
            >
              <LogIn className="w-4 h-4" />
              Partner Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('register');
                setError('');
              }}
              className={`py-3 text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 border-b-2 transition-colors cursor-pointer ${
                tab === 'register'
                  ? 'border-[#FC8019] text-[#FC8019] bg-white'
                  : 'border-transparent text-neutral-500 hover:text-[#242424]'
              }`}
            >
              <UserPlus className="w-4 h-4" />
              Register Van Partner
            </button>
          </div>

          {tab === 'login' ? (
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="operator-van-select"
                  className="block text-xs font-bold text-[#242424]"
                >
                  Select Your Food Van (Demo)
                </label>
                <select
                  id="operator-van-select"
                  value={selectedVanId}
                  onChange={(e) => setSelectedVanId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 bg-white text-sm font-semibold text-[#242424] focus:outline-none focus:border-[#FC8019]"
                >
                  {vans.map((van) => (
                    <option key={van.id} value={van.id}>
                      {van.name} — {van.currentLocation} ({van.approvalStatus})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="operator-email"
                  className="block text-xs font-bold text-[#242424]"
                >
                  Partner Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="operator-email"
                    name="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="partner@snackstop.demo"
                    autoComplete="username"
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-neutral-300 bg-white text-sm text-[#242424] focus:outline-none focus:border-[#FC8019]"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="operator-password"
                    className="block text-xs font-bold text-[#242424]"
                  >
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowForgotNote((s) => !s)}
                    className="text-xs font-semibold text-[#FC8019] hover:underline cursor-pointer"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="operator-password"
                    name="password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter demo password"
                    autoComplete="current-password"
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-neutral-300 bg-white text-sm text-[#242424] focus:outline-none focus:border-[#FC8019]"
                  />
                </div>
              </div>

              {showForgotNote && (
                <div className="rounded-xl bg-[#FFF8F2] border border-[#FC8019]/25 p-3 text-xs text-neutral-700 flex items-start gap-2">
                  <Info className="w-4 h-4 text-[#FC8019] shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold text-[#242424]">
                      Prototype Demo Authentication
                    </p>
                    <p className="mt-0.5">
                      No real credentials are required. Enter any valid demo email
                      and password (4+ characters), or use the button below to
                      auto-fill demo fields.
                    </p>
                  </div>
                </div>
              )}

              {error && (
                <p
                  role="alert"
                  className="text-xs font-semibold text-red-600 bg-red-50 border border-red-200 rounded-xl px-3 py-2"
                >
                  {error}
                </p>
              )}

              <div className="space-y-2.5 pt-1">
                <button
                  type="submit"
                  className="w-full py-3 px-4 rounded-xl bg-[#FC8019] hover:bg-[#E56E0C] text-white text-sm font-bold shadow-xs transition-colors cursor-pointer"
                >
                  Login to Operator Dashboard
                </button>

                <button
                  type="button"
                  onClick={handleDemoFill}
                  className="w-full py-2.5 px-4 rounded-xl border border-neutral-300 bg-white hover:bg-[#F5F5F5] text-xs font-semibold text-[#242424] transition-colors cursor-pointer"
                >
                  Fill Demo Partner Details
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleRegister} className="p-6 space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label htmlFor="op-reg-name" className="block text-xs font-bold text-[#242424]">
                    Owner / Partner Name
                  </label>
                  <input
                    id="op-reg-name"
                    type="text"
                    required
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    placeholder="e.g. Suresh Joshi"
                    className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-sm text-[#242424] focus:outline-none focus:border-[#FC8019]"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="op-reg-phone" className="block text-xs font-bold text-[#242424]">
                    Contact Phone
                  </label>
                  <input
                    id="op-reg-phone"
                    type="tel"
                    value={regPhone}
                    onChange={(e) => setRegPhone(e.target.value)}
                    placeholder="+91 98250 11223"
                    className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-sm text-[#242424] focus:outline-none focus:border-[#FC8019]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label htmlFor="op-reg-email" className="block text-xs font-bold text-[#242424]">
                    Partner Email
                  </label>
                  <input
                    id="op-reg-email"
                    type="email"
                    required
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="partner@yourvan.demo"
                    className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-sm text-[#242424] focus:outline-none focus:border-[#FC8019]"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="op-reg-van-name" className="block text-xs font-bold text-[#242424]">
                    Food Van Name
                  </label>
                  <input
                    id="op-reg-van-name"
                    type="text"
                    required
                    value={regVanName}
                    onChange={(e) => setRegVanName(e.target.value)}
                    placeholder="e.g. Kathiyawadi Express"
                    className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-sm text-[#242424] focus:outline-none focus:border-[#FC8019]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label htmlFor="op-reg-cat" className="block text-xs font-bold text-[#242424]">
                    Primary Category
                  </label>
                  <select
                    id="op-reg-cat"
                    value={regCategory}
                    onChange={(e) => setRegCategory(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-neutral-300 bg-white text-sm text-[#242424] focus:outline-none focus:border-[#FC8019]"
                  >
                    <option value="Frankies & Rolls">Frankies &amp; Rolls</option>
                    <option value="Burgers">Burgers</option>
                    <option value="Sandwiches">Sandwiches</option>
                    <option value="Quick Bites">Quick Bites</option>
                    <option value="Beverages">Beverages</option>
                    <option value="Combos">Combos</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label htmlFor="op-reg-loc" className="block text-xs font-bold text-[#242424]">
                    Campus Spot
                  </label>
                  <select
                    id="op-reg-loc"
                    value={regLocation}
                    onChange={(e) => setRegLocation(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-neutral-300 bg-white text-sm text-[#242424] focus:outline-none focus:border-[#FC8019]"
                  >
                    {enabledCampusLocations.map((loc) => (
                      <option key={loc.id} value={loc.name}>
                        {loc.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label htmlFor="op-reg-hours" className="block text-xs font-bold text-[#242424]">
                  Operating Hours
                </label>
                <input
                  id="op-reg-hours"
                  type="text"
                  value={regHours}
                  onChange={(e) => setRegHours(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-sm text-[#242424] focus:outline-none focus:border-[#FC8019]"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="op-reg-desc" className="block text-xs font-bold text-[#242424]">
                  Short Van Description
                </label>
                <textarea
                  id="op-reg-desc"
                  rows={2}
                  value={regDescription}
                  onChange={(e) => setRegDescription(e.target.value)}
                  placeholder="Specialties, hygiene standards, and popular student combos."
                  className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-sm text-[#242424] focus:outline-none focus:border-[#FC8019]"
                />
              </div>

              {error && (
                <p
                  role="alert"
                  className="text-xs font-semibold text-red-600 bg-red-50 border border-red-200 rounded-xl px-3 py-2"
                >
                  {error}
                </p>
              )}

              <button
                type="submit"
                className="w-full py-3 px-4 rounded-xl bg-[#FC8019] hover:bg-[#E56E0C] text-white text-sm font-bold shadow-xs transition-colors cursor-pointer"
              >
                Submit Partner Registration
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
