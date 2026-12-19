interface BrandLogoProps {
  dark?: boolean;
}

export function BrandLogo({ dark = false }: BrandLogoProps) {
  return (
    <div className="inline-flex items-center gap-2.5 shrink-0">
      {/* Swiggy-inspired Pin + SnackStop Wheel Emblem */}
      <div className="relative w-10 h-10 rounded-xl bg-gradient-to-br from-[#FC8019] to-[#E56E0C] text-white flex items-center justify-center shadow-sm">
        <svg
          viewBox="0 0 32 32"
          className="w-6 h-6"
          fill="none"
          aria-hidden="true"
        >
          {/* Swiggy-style location pin */}
          <path
            d="M16 3C10.477 3 6 7.36 6 12.737c0 6.31 8.46 14.84 9.51 15.87a.7.7 0 0 0 .98 0C17.54 27.577 26 19.047 26 12.737 26 7.36 21.523 3 16 3Z"
            fill="white"
            fillOpacity="0.96"
          />
          {/* SnackStop food-van wheel / bite mark */}
          <circle cx="16" cy="12.5" r="4.2" fill="#FC8019" />
          <circle cx="16" cy="12.5" r="1.6" fill="white" />
        </svg>
      </div>

      <div className="leading-none">
        <span className="block text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#FC8019]">
          Swiggy
        </span>
        <span
          className={`block font-display text-lg font-extrabold tracking-tight ${
            dark ? 'text-white' : 'text-[#242424]'
          }`}
        >
          SnackStop
        </span>
      </div>
    </div>
  );
}
