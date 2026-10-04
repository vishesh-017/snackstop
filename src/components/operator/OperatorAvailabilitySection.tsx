import { useState } from 'react';
import { CheckCircle2, Clock, MapPin, Power } from 'lucide-react';
import { OPERATOR_CAMPUS_LOCATIONS } from '../../data/snackstopData';
import type { Van, VanAvailability } from '../../types/snackstop';
import { useSnackStop } from '../../context/useSnackStop';
import { formatOrderDateTime } from '../../utils/orderLifecycle';

const AVAILABILITY_OPTIONS: {
  value: VanAvailability;
  label: string;
  hint: string;
}[] = [
  {
    value: 'Open',
    label: 'Open',
    hint: 'Students can discover your van, place orders, and send Call the Van requests.',
  },
  {
    value: 'Temporarily Unavailable',
    label: 'Temporarily Unavailable',
    hint: 'Short break or restocking. Ordering paused while keeping your campus listing visible.',
  },
  {
    value: 'Closed',
    label: 'Closed',
    hint: 'Van is off-campus or closed for the day. New orders and call requests disabled.',
  },
];

export function OperatorAvailabilitySection({ van }: { van: Van }) {
  const { updateVanAvailabilityAndLocation } = useSnackStop();
  const [feedback, setFeedback] = useState('');

  const handleAvailabilityChange = (nextStatus: VanAvailability) => {
    const res = updateVanAvailabilityAndLocation({
      vanId: van.id,
      availability: nextStatus,
    });
    setFeedback(
      res.ok
        ? `Van availability updated to "${nextStatus}".`
        : res.error ?? 'Action restricted.'
    );
  };

  const handleQuickToggle = () => {
    const nextStatus: VanAvailability =
      van.availability === 'Open' ? 'Closed' : 'Open';
    handleAvailabilityChange(nextStatus);
  };

  const handleLocationChange = (loc: string) => {
    const res = updateVanAvailabilityAndLocation({
      vanId: van.id,
      currentLocation: loc,
    });
    setFeedback(
      res.ok
        ? `Van campus location updated to "${loc}".`
        : res.error ?? 'Action restricted.'
    );
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h2 className="font-display text-xl font-extrabold text-[#242424]">
          Availability &amp; Campus Location
        </h2>
        <p className="text-xs sm:text-sm text-neutral-500">
          Manually control your van status and campus stop location. Updates
          reflect immediately on Student Home (no GPS hardware claimed).
        </p>
      </div>

      {feedback && (
        <div
          role="status"
          className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 flex items-center justify-between gap-2 text-xs sm:text-sm font-semibold text-emerald-800"
        >
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {feedback}
          </span>
          <button
            type="button"
            onClick={() => setFeedback('')}
            className="text-xs underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Current Summary Card */}
      <div className="bg-white rounded-2xl border border-neutral-200 p-5 sm:p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 block">
            Current Availability
          </span>
          <span
            className={`inline-flex items-center gap-1.5 mt-1.5 px-2.5 py-1 rounded-full text-xs font-bold ${
              van.availability === 'Open'
                ? 'bg-emerald-50 text-[#0F8A45]'
                : van.availability === 'Temporarily Unavailable'
                  ? 'bg-amber-50 text-amber-700'
                  : 'bg-red-50 text-red-700'
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                van.availability === 'Open'
                  ? 'bg-[#0F8A45]'
                  : van.availability === 'Temporarily Unavailable'
                    ? 'bg-amber-500'
                    : 'bg-red-600'
              }`}
            />
            {van.availability}
          </span>
        </div>

        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 block">
            Current Van Location
          </span>
          <p className="text-sm font-bold text-[#242424] mt-1.5 flex items-center gap-1">
            <MapPin className="w-3.5 h-3.5 text-[#FC8019] shrink-0" />
            {van.currentLocation}
          </p>
        </div>

        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 block">
            Operating Hours
          </span>
          <p className="text-sm font-semibold text-[#242424] mt-1.5 flex items-center gap-1">
            <Clock className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
            {van.operatingHours}
          </p>
        </div>

        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 block">
            Last Location Update
          </span>
          <p className="text-sm font-semibold text-[#242424] mt-1.5">
            {formatOrderDateTime(van.lastLocationUpdatedAt) || 'Just now'}
          </p>
        </div>
      </div>

      {/* Availability Control */}
      <div className="bg-white rounded-2xl border border-neutral-200 p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-base font-extrabold text-[#242424]">
              Van Status Control
            </h3>
            <p className="text-xs text-neutral-500">
              Toggle open/closed quickly or choose a specific status.
            </p>
          </div>

          <button
            type="button"
            onClick={handleQuickToggle}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
              van.availability === 'Open'
                ? 'bg-emerald-50 border-emerald-300 text-[#0F8A45] hover:bg-emerald-100'
                : 'bg-neutral-100 border-neutral-300 text-[#242424] hover:bg-neutral-200'
            }`}
          >
            <Power className="w-3.5 h-3.5" />
            {van.availability === 'Open'
              ? 'Availability: ON (Click to Close)'
              : 'Availability: OFF (Click to Open)'}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {AVAILABILITY_OPTIONS.map((opt) => {
            const active = van.availability === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => handleAvailabilityChange(opt.value)}
                className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${
                  active
                    ? 'border-[#FC8019] bg-[#FFF8F2]'
                    : 'border-neutral-200 hover:border-neutral-300 bg-white'
                }`}
              >
                <p className="text-sm font-bold text-[#242424]">{opt.label}</p>
                <p className="text-xs text-neutral-500 mt-1 leading-relaxed">
                  {opt.hint}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Predefined Campus Location Selector */}
      <div className="bg-white rounded-2xl border border-neutral-200 p-5 sm:p-6 space-y-4">
        <div>
          <h3 className="font-display text-base font-extrabold text-[#242424]">
            Update Campus Location
          </h3>
          <p className="text-xs text-neutral-500">
            Select the campus zone where your food van is currently stationed.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {OPERATOR_CAMPUS_LOCATIONS.map((loc) => {
            const active = van.currentLocation === loc;
            return (
              <button
                key={loc}
                type="button"
                onClick={() => handleLocationChange(loc)}
                className={`p-3.5 rounded-xl border flex items-center justify-between gap-2 text-left transition-all cursor-pointer ${
                  active
                    ? 'border-[#FC8019] bg-[#FFF8F2]'
                    : 'border-neutral-200 hover:border-neutral-300 bg-white'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <MapPin
                    className={`w-4 h-4 shrink-0 ${
                      active ? 'text-[#FC8019]' : 'text-neutral-400'
                    }`}
                  />
                  <span className="text-sm font-bold text-[#242424]">
                    {loc}
                  </span>
                </div>
                {active && (
                  <span className="px-2 py-0.5 rounded-md bg-[#FC8019] text-white text-[10px] font-bold">
                    Current
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
