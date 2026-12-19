import { Link } from 'react-router-dom';
import { Truck } from 'lucide-react';
import { BRAND_INFO } from '../../data/snackstopData';
import { useSnackStop } from '../../context/useSnackStop';

export function Footer() {
  const { setRole } = useSnackStop();

  return (
    <footer className="bg-[#242424] text-white pt-12 pb-24 md:pb-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 pb-10 border-b border-white/10">
          {/* Brand Summary */}
          <div className="md:col-span-2 space-y-3">
            <Link
              to="/"
              onClick={() => setRole('student')}
              className="inline-flex items-center gap-2.5"
            >
              <div className="w-9 h-9 rounded-xl bg-[#FC8019] text-white flex items-center justify-center">
                <Truck className="w-5 h-5" />
              </div>
              <div>
                <span className="block text-[10px] font-bold uppercase tracking-wider text-[#FC8019]">
                  Swiggy
                </span>
                <span className="block font-display text-lg font-extrabold text-white leading-none">
                  SnackStop
                </span>
              </div>
            </Link>
            <p className="text-sm text-neutral-300 max-w-md leading-relaxed">
              {BRAND_INFO.tagline} A mobile food retail and campus pickup network
              connecting students with nearby food vans around college gates and
              hostels.
            </p>
          </div>

          {/* Explore Links */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-400 mb-3">
              Platform
            </h3>
            <ul className="space-y-2.5 text-sm text-neutral-300">
              <li>
                <Link
                  to="/about"
                  className="hover:text-[#FC8019] transition-colors"
                >
                  About SnackStop
                </Link>
              </li>
              <li>
                <a
                  href="/#how-it-works"
                  className="hover:text-[#FC8019] transition-colors"
                >
                  How it works
                </a>
              </li>
              <li>
                <Link
                  to="/call-a-van"
                  className="hover:text-[#FC8019] transition-colors"
                >
                  Request a campus van
                </Link>
              </li>
            </ul>
          </div>

          {/* Operators & Support */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-400 mb-3">
              Partners &amp; Support
            </h3>
            <ul className="space-y-2.5 text-sm text-neutral-300">
              <li>
                <Link
                  to="/operator/login"
                  onClick={() => setRole('operator')}
                  className="hover:text-[#FC8019] transition-colors"
                >
                  For food van operators
                </Link>
              </li>
              <li>
                <Link
                  to="/admin/login"
                  onClick={() => setRole('admin')}
                  className="hover:text-[#FC8019] transition-colors"
                >
                  Super Admin Console
                </Link>
              </li>
              <li>
                <Link
                  to="/support"
                  className="hover:text-[#FC8019] transition-colors"
                >
                  Help and support
                </Link>
              </li>
              <li>
                <Link
                  to="/orders"
                  className="hover:text-[#FC8019] transition-colors"
                >
                  Track your orders
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Campus Network Info */}
        <div className="pt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-neutral-400">
          <div className="flex items-start sm:items-center gap-2.5 max-w-3xl">
            <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-white/10 text-[#FC8019] font-semibold shrink-0">
              Swiggy SnackStop
            </span>
            <p className="leading-relaxed">
              Campus mobile food retail &amp; pickup platform connecting students with local food vans.
            </p>
          </div>
          <p className="shrink-0 text-neutral-500">
            Swiggy Food for Thought 2.0
          </p>
        </div>
      </div>
    </footer>
  );
}
