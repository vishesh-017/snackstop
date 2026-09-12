import { useMemo, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  LogIn,
  LogOut,
  Mail,
  MapPin,
  Phone,
  ShieldAlert,
  ShieldCheck,
  User as UserIcon,
  UserPlus,
} from 'lucide-react';
import { useSnackStop } from '../context/useSnackStop';
import { getStatusBadgeStyle } from '../utils/orderLifecycle';

export function StudentAuthPage() {
  const {
    users,
    activeStudent,
    studentSession,
    registerStudent,
    loginStudent,
    logoutStudent,
    enabledCampusLocations,
    orders,
    callRequests,
    backendMode,
  } = useSnackStop();
  const navigate = useNavigate();
  const location = useLocation();

  const initialTab: 'login' | 'register' =
    location.pathname === '/register' ? 'register' : 'login';
  const [tab, setTab] = useState<'login' | 'register'>(initialTab);

  // Login form
  const [loginEmail, setLoginEmail] = useState<string>('');
  const [showForgotNote, setShowForgotNote] = useState<boolean>(false);

  // Register form
  const [regName, setRegName] = useState<string>('');
  const [regEmail, setRegEmail] = useState<string>('');
  const [regPhone, setRegPhone] = useState<string>('');
  const [regCampusZone, setRegCampusZone] = useState<string>(
    enabledCampusLocations[0]?.name ?? 'Nirma University, Main Gate'
  );

  const [error, setError] = useState<string>('');
  const [notice, setNotice] = useState<string>('');

  const demoStudents = useMemo(
    () => users.filter((u) => u.role === 'student').slice(0, 4),
    [users]
  );

  const myOrders = useMemo(
    () =>
      orders.filter(
        (o) => !o.isTestSample && o.studentId === (activeStudent?.userId ?? 'student-nirma-demo')
      ),
    [orders, activeStudent]
  );

  const myCalls = useMemo(
    () =>
      callRequests.filter(
        (r) => r.studentId === (activeStudent?.userId ?? 'student-nirma-demo')
      ),
    [callRequests, activeStudent]
  );

  const handleLogin = (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    const res = loginStudent({ email: loginEmail });
    if (!res.ok) {
      setError(res.error ?? 'Could not sign in.');
      return;
    }
    setNotice(`Signed in as ${res.user?.name ?? 'Student'}.`);
  };

  const handleRegister = (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    const res = registerStudent({
      name: regName,
      email: regEmail,
      campusZone: regCampusZone,
      phone: regPhone,
    });
    if (!res.ok) {
      setError(res.error ?? 'Could not complete registration.');
      return;
    }
    setNotice(`Welcome to SnackStop, ${res.user?.name}! Your campus account is active.`);
    setRegName('');
    setRegEmail('');
    setRegPhone('');
  };

  const isSuspended = activeStudent?.accountStatus === 'Suspended';

  return (
    <section className="py-8 sm:py-12 bg-[#F5F5F5]/70 min-h-[82vh]">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#FFF8F2] border border-[#FC8019]/25 text-[#FC8019] text-[11px] font-bold uppercase tracking-wider">
              <UserIcon className="w-3.5 h-3.5" />
              Student Account &amp; Profile
            </span>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#242424] mt-2">
              {studentSession ? `Hi, ${studentSession.name}` : 'Campus Student Account'}
            </h1>
            <p className="text-xs sm:text-sm text-neutral-600 mt-1">
              Manage your campus pickup zone, track your orders, or switch demo student profiles.
            </p>
          </div>

          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white border border-neutral-200 text-xs font-semibold text-neutral-700 self-start sm:self-auto">
            <ShieldCheck className="w-4 h-4 text-[#FC8019]" />
            Persistence:{' '}
            <span className="text-[#242424] font-bold">
              {backendMode === 'supabase' ? 'Supabase Connected' : 'Local Demo Mode'}
            </span>
          </div>
        </div>

        {isSuspended && (
          <div
            role="alert"
            className="rounded-2xl bg-red-50 border border-red-200 p-4 flex items-start gap-3 text-sm text-red-800"
          >
            <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5 text-red-600" />
            <div>
              <p className="font-bold">Account Suspended by Platform Admin</p>
              <p className="text-xs mt-0.5">
                Placing new orders and Call the Van requests are blocked for{' '}
                <strong>{activeStudent?.email}</strong>. Historical orders remain visible below.
              </p>
            </div>
          </div>
        )}

        {notice && (
          <div
            role="status"
            className="rounded-2xl bg-emerald-50 border border-emerald-200 px-4 py-3 flex items-center justify-between gap-3 text-xs sm:text-sm font-semibold text-emerald-800"
          >
            <span className="inline-flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              {notice}
            </span>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-emerald-700 text-white text-xs font-bold hover:bg-emerald-800 cursor-pointer"
            >
              Browse Vans
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Auth Card or Active Profile */}
          <div className="lg:col-span-5 bg-white rounded-2xl border border-neutral-200 shadow-xs overflow-hidden">
            {studentSession ? (
              <div className="p-6 space-y-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-[#FFF8F2] border border-[#FC8019]/25 flex items-center justify-center text-[#FC8019] font-display font-extrabold text-lg">
                      {studentSession.name.slice(0, 1).toUpperCase()}
                    </div>
                    <div>
                      <h2 className="font-display text-lg font-extrabold text-[#242424]">
                        {studentSession.name}
                      </h2>
                      <p className="text-xs text-neutral-500">{studentSession.email}</p>
                    </div>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                      isSuspended
                        ? 'bg-red-100 text-red-700'
                        : 'bg-emerald-100 text-emerald-800'
                    }`}
                  >
                    {activeStudent?.accountStatus ?? 'Active'}
                  </span>
                </div>

                <div className="rounded-xl bg-[#F5F5F5] p-3.5 space-y-2 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-neutral-500 inline-flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[#FC8019]" />
                      Campus Zone
                    </span>
                    <span className="font-semibold text-[#242424]">
                      {activeStudent?.campusZone ?? 'Nirma University, Main Gate'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-neutral-500 inline-flex items-center gap-1.5">
                      <ClipboardList className="w-3.5 h-3.5 text-[#FC8019]" />
                      Orders / Van Calls
                    </span>
                    <span className="font-semibold text-[#242424]">
                      {myOrders.length} orders · {myCalls.length} requests
                    </span>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-2.5">
                  <Link
                    to="/orders"
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#FC8019] hover:bg-[#E56E0C] text-white text-xs font-bold transition-colors"
                  >
                    View Order History
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      logoutStudent();
                      setNotice('Signed out of student session.');
                    }}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-neutral-300 bg-white hover:bg-[#F5F5F5] text-xs font-bold text-[#242424] transition-colors cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Sign Out
                  </button>
                </div>
              </div>
            ) : (
              <div>
                <div className="grid grid-cols-2 border-b border-neutral-200 bg-[#F5F5F5]/60">
                  <button
                    type="button"
                    onClick={() => {
                      setTab('login');
                      setError('');
                    }}
                    className={`py-3.5 text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 border-b-2 transition-colors cursor-pointer ${
                      tab === 'login'
                        ? 'border-[#FC8019] text-[#FC8019] bg-white'
                        : 'border-transparent text-neutral-500 hover:text-[#242424]'
                    }`}
                  >
                    <LogIn className="w-4 h-4" />
                    Student Login
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTab('register');
                      setError('');
                    }}
                    className={`py-3.5 text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 border-b-2 transition-colors cursor-pointer ${
                      tab === 'register'
                        ? 'border-[#FC8019] text-[#FC8019] bg-white'
                        : 'border-transparent text-neutral-500 hover:text-[#242424]'
                    }`}
                  >
                    <UserPlus className="w-4 h-4" />
                    New Registration
                  </button>
                </div>

                {tab === 'login' ? (
                  <form onSubmit={handleLogin} className="p-6 space-y-4">
                    <div className="space-y-1.5">
                      <label
                        htmlFor="student-login-email"
                        className="block text-xs font-bold text-[#242424]"
                      >
                        Campus Email Address
                      </label>
                      <div className="relative">
                        <Mail className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          id="student-login-email"
                          type="email"
                          required
                          value={loginEmail}
                          onChange={(e) => setLoginEmail(e.target.value)}
                          placeholder="aarav.patel@nirmauni.ac.in"
                          className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm text-[#242424] focus:outline-none focus:border-[#FC8019]"
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-xs">
                      <button
                        type="button"
                        onClick={() => setShowForgotNote((v) => !v)}
                        className="font-semibold text-[#FC8019] hover:underline cursor-pointer"
                      >
                        Forgot password?
                      </button>
                      <span className="text-neutral-400">
                        {backendMode === 'supabase' ? 'Supabase Auth' : 'Demo Profile Auth'}
                      </span>
                    </div>

                    {showForgotNote && (
                      <p className="rounded-xl bg-[#FFF8F2] border border-[#FC8019]/25 p-3 text-xs text-neutral-700">
                        In local demo mode, select any campus student email below or register a new
                        account without a password.
                      </p>
                    )}

                    {error && (
                      <p
                        role="alert"
                        className="text-xs font-semibold text-red-600 bg-red-50 border border-red-200 rounded-xl px-3 py-2 flex items-center gap-2"
                      >
                        <AlertCircle className="w-4 h-4 shrink-0" />
                        {error}
                      </p>
                    )}

                    <button
                      type="submit"
                      className="w-full py-2.5 px-4 rounded-xl bg-[#FC8019] hover:bg-[#E56E0C] text-white text-sm font-bold shadow-xs transition-colors cursor-pointer"
                    >
                      Sign In as Student
                    </button>

                    <div className="pt-2 border-t border-neutral-100 space-y-2">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-neutral-500">
                        Quick Demo Student Accounts
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {demoStudents.map((stu) => (
                          <button
                            key={stu.userId}
                            type="button"
                            onClick={() => {
                              setLoginEmail(stu.email);
                              setError('');
                            }}
                            className="px-2.5 py-1 rounded-lg border border-neutral-200 bg-[#F5F5F5] hover:border-[#FC8019] text-[11px] font-semibold text-[#242424] cursor-pointer"
                          >
                            {stu.name}
                          </button>
                        ))}
                      </div>
                    </div>
                  </form>
                ) : (
                  <form onSubmit={handleRegister} className="p-6 space-y-4">
                    <div className="space-y-1.5">
                      <label
                        htmlFor="student-reg-name"
                        className="block text-xs font-bold text-[#242424]"
                      >
                        Full Name
                      </label>
                      <input
                        id="student-reg-name"
                        type="text"
                        required
                        value={regName}
                        onChange={(e) => setRegName(e.target.value)}
                        placeholder="e.g. Rohan Mehta"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm text-[#242424] focus:outline-none focus:border-[#FC8019]"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="student-reg-email"
                        className="block text-xs font-bold text-[#242424]"
                      >
                        University Email
                      </label>
                      <input
                        id="student-reg-email"
                        type="email"
                        required
                        value={regEmail}
                        onChange={(e) => setRegEmail(e.target.value)}
                        placeholder="rohan.mehta@nirmauni.ac.in"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm text-[#242424] focus:outline-none focus:border-[#FC8019]"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <label
                          htmlFor="student-reg-zone"
                          className="block text-xs font-bold text-[#242424]"
                        >
                          Preferred Pickup Zone
                        </label>
                        <select
                          id="student-reg-zone"
                          value={regCampusZone}
                          onChange={(e) => setRegCampusZone(e.target.value)}
                          className="w-full px-3 py-2.5 rounded-xl border border-neutral-300 bg-white text-xs sm:text-sm font-medium text-[#242424] focus:outline-none focus:border-[#FC8019]"
                        >
                          {enabledCampusLocations.map((loc) => (
                            <option key={loc.id} value={loc.name}>
                              {loc.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="space-y-1.5">
                        <label
                          htmlFor="student-reg-phone"
                          className="block text-xs font-bold text-[#242424]"
                        >
                          Phone (Optional)
                        </label>
                        <div className="relative">
                          <Phone className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            id="student-reg-phone"
                            type="tel"
                            value={regPhone}
                            onChange={(e) => setRegPhone(e.target.value)}
                            placeholder="+91 98250 12345"
                            className="w-full pl-8 pr-3 py-2.5 rounded-xl border border-neutral-300 text-sm text-[#242424] focus:outline-none focus:border-[#FC8019]"
                          />
                        </div>
                      </div>
                    </div>

                    {error && (
                      <p
                        role="alert"
                        className="text-xs font-semibold text-red-600 bg-red-50 border border-red-200 rounded-xl px-3 py-2 flex items-center gap-2"
                      >
                        <AlertCircle className="w-4 h-4 shrink-0" />
                        {error}
                      </p>
                    )}

                    <button
                      type="submit"
                      className="w-full py-2.5 px-4 rounded-xl bg-[#FC8019] hover:bg-[#E56E0C] text-white text-sm font-bold shadow-xs transition-colors cursor-pointer"
                    >
                      Create Student Account
                    </button>
                  </form>
                )}
              </div>
            )}
          </div>

          {/* Right: Active Student Recent Orders & Call Requests */}
          <div className="lg:col-span-7 space-y-5">
            <div className="bg-white rounded-2xl border border-neutral-200 p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-display text-base sm:text-lg font-extrabold text-[#242424]">
                    Recent Orders ({activeStudent?.name ?? 'Guest Demo'})
                  </h2>
                  <p className="text-xs text-neutral-500">
                    Click any order to view live preparation milestones and pickup code.
                  </p>
                </div>
                <Link
                  to="/orders"
                  className="text-xs font-bold text-[#FC8019] hover:underline"
                >
                  All Orders →
                </Link>
              </div>

              {myOrders.length === 0 ? (
                <div className="rounded-xl bg-[#F5F5F5] p-6 text-center space-y-2">
                  <p className="text-sm font-bold text-[#242424]">No orders placed yet</p>
                  <p className="text-xs text-neutral-500">
                    Discover nearby campus food vans and place a preorder pickup order.
                  </p>
                  <Link
                    to="/"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FC8019] text-white text-xs font-bold mt-1"
                  >
                    Explore Food Vans
                  </Link>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {myOrders.slice(0, 4).map((order) => (
                    <Link
                      key={order.orderId}
                      to={`/orders/${order.orderId}`}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3.5 rounded-xl border border-neutral-200 hover:border-[#FC8019]/50 transition-colors"
                    >
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-extrabold text-[#242424]">
                            {order.orderId}
                          </span>
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold border ${getStatusBadgeStyle(
                              order.currentStatus
                            )}`}
                          >
                            {order.currentStatus}
                          </span>
                        </div>
                        <p className="text-xs text-neutral-600 mt-1">
                          {order.vanName} · {order.items.reduce((s, i) => s + i.quantity, 0)} items ·{' '}
                          <strong className="text-[#242424]">₹{order.totalAmount}</strong>
                        </p>
                      </div>
                      <span className="text-xs font-bold text-[#FC8019] shrink-0">
                        Track →
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white rounded-2xl border border-neutral-200 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="font-display text-sm sm:text-base font-extrabold text-[#242424]">
                  Run a food van near campus?
                </h3>
                <p className="text-xs text-neutral-600 mt-0.5">
                  Register your van partner account for Super Admin review and start receiving preorders.
                </p>
              </div>
              <Link
                to="/operator/register"
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#FC8019] text-[#FC8019] hover:bg-[#FFF8F2] text-xs font-bold shrink-0"
              >
                Partner Registration
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
