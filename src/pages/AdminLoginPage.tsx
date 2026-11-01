import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ArrowLeft, Info, Lock, Mail, ShieldAlert, ShieldCheck } from 'lucide-react';
import { useSnackStop } from '../context/useSnackStop';

export function AdminLoginPage() {
  const { adminSession, loginAdmin, setRole } = useSnackStop();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [showForgotNote, setShowForgotNote] = useState(false);

  if (adminSession) {
    return <Navigate to="/admin/dashboard" replace />;
  }

  const handleDemoFill = () => {
    setEmail('superadmin@snackstop.demo');
    setPassword('admin-demo');
    setError('');
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = email.trim();
    if (!cleaned || !cleaned.includes('@')) {
      setError('Please enter a valid administrator email address.');
      return;
    }
    if (password.trim().length < 6) {
      setError('Please enter a demo admin password (minimum 6 characters).');
      return;
    }

    loginAdmin({ email: cleaned, name: 'SnackStop Super Admin' });
    navigate('/admin/dashboard');
  };

  return (
    <section className="py-10 sm:py-16 bg-[#F5F5F5]/75 min-h-[82vh] flex items-center">
      <div className="max-w-md w-full mx-auto px-4">
        <Link
          to="/"
          onClick={() => setRole('student')}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-neutral-600 hover:text-[#FC8019] transition-colors mb-5"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Student Home
        </Link>

        <div className="bg-white rounded-2xl border border-neutral-200 shadow-sm overflow-hidden">
          <div className="bg-[#242424] text-white px-6 py-6 space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#FC8019] text-white flex items-center justify-center">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <span className="block text-[10px] font-bold uppercase tracking-wider text-[#FC8019]">
                    Swiggy SnackStop
                  </span>
                  <span className="font-display text-base font-extrabold text-white">
                    Super Admin Console
                  </span>
                </div>
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-white/10 text-amber-300 text-[11px] font-bold">
                Dev Demo Mode
              </span>
            </div>

            <h1 className="font-display text-xl sm:text-2xl font-extrabold pt-2">
              Central Platform Sign In
            </h1>
            <p className="text-xs sm:text-sm text-neutral-300">
              Restricted to authorised Super Admin accounts. Student and
              Operator accounts cannot access platform governance controls.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            <div className="rounded-xl bg-[#FFF8F2] border border-[#FC8019]/25 p-3 text-xs text-neutral-700 flex items-start gap-2">
              <ShieldAlert className="w-4 h-4 text-[#FC8019] shrink-0 mt-0.5" />
              <p>
                Development-only demo authentication. No production credentials
                are stored or exposed in client code.
              </p>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="admin-email"
                className="block text-xs font-bold text-[#242424]"
              >
                Admin Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="admin-email"
                  name="admin-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="superadmin@snackstop.demo"
                  autoComplete="username"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-neutral-300 bg-white text-sm text-[#242424] focus:outline-none focus:border-[#FC8019]"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="admin-password"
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
                  id="admin-password"
                  name="admin-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter demo admin password"
                  autoComplete="current-password"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-neutral-300 bg-white text-sm text-[#242424] focus:outline-none focus:border-[#FC8019]"
                />
              </div>
            </div>

            {showForgotNote && (
              <div className="rounded-xl bg-[#F5F5F5] border border-neutral-200 p-3 text-xs text-neutral-700 flex items-start gap-2">
                <Info className="w-4 h-4 text-[#FC8019] shrink-0 mt-0.5" />
                <p>
                  In this local demo environment, enter any valid email and a
                  password of 6+ characters—or click &ldquo;Fill Demo Admin
                  Details&rdquo; below.
                </p>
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
                Sign In to Admin Dashboard
              </button>

              <button
                type="button"
                onClick={handleDemoFill}
                className="w-full py-2.5 px-4 rounded-xl border border-neutral-300 bg-white hover:bg-[#F5F5F5] text-xs font-semibold text-[#242424] transition-colors cursor-pointer"
              >
                Fill Demo Admin Details
              </button>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}
