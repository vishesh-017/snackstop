import { NavLink, useLocation } from 'react-router-dom';
import { Home, ReceiptText, User } from 'lucide-react';
import { useSnackStop } from '../../context/useSnackStop';

const MOBILE_NAV_ITEMS = [
  { to: '/explore', label: 'Vans', icon: Home, end: true },
  { to: '/orders', label: 'Orders', icon: ReceiptText, end: false },
  { to: '/profile', label: 'Profile', icon: User, end: false },
] as const;

export function MobileBottomNav() {
  const { setRole } = useSnackStop();
  const { pathname } = useLocation();

  const hideBottomNav =
    pathname === '/login' ||
    pathname === '/register' ||
    pathname.startsWith('/operator') ||
    pathname.startsWith('/admin');

  if (hideBottomNav) return null;

  return (
    <nav
      className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-neutral-200 px-2 py-1.5 shadow-[0_-4px_16px_rgba(0,0,0,0.05)]"
      aria-label="Mobile bottom navigation"
    >
      <div className="grid grid-cols-3 gap-1">
        {MOBILE_NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={() => {
              if (to === '/explore') setRole('student');
            }}
            className={({ isActive }) =>
              `flex flex-col items-center justify-center py-1.5 px-1 rounded-xl text-[11px] font-semibold transition-colors ${
                isActive
                  ? 'text-[#FC8019] bg-[#FFF8F2]'
                  : 'text-neutral-500 hover:text-[#242424]'
              }`
            }
          >
            <Icon className="w-5 h-5 mb-0.5" />
            <span className="truncate max-w-full">{label}</span>
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
