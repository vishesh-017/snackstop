import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Clock,
  MapPin,
  Navigation,
  Truck,
  X,
} from 'lucide-react';
import type { Van } from '../../types/snackstop';
import { useSnackStop } from '../../context/useSnackStop';

interface CallVanModalProps {
  van: Van | null;
  onClose: () => void;
}

export function CallVanModal({ van, onClose }: CallVanModalProps) {
  const {
    enabledCampusLocations,
    getActiveCallForVan,
    submitCallRequest,
    selectedLocation,
  } = useSnackStop();
  const navigate = useNavigate();

  const locationOptions = enabledCampusLocations.map((l) => l.name);

  const defaultRequestedLoc =
    locationOptions.find((l) =>
      l.toLowerCase().includes(selectedLocation.shortLabel.toLowerCase())
    ) ??
    locationOptions[0] ??
    '';

  const [requestedLocation, setRequestedLocation] =
    useState<string>(defaultRequestedLoc);
  const [error, setError] = useState<string>('');

  if (!van) return null;

  const activeCall = getActiveCallForVan(van.id);

  const handleConfirm = () => {
    const res = submitCallRequest({
      vanId: van.id,
      requestedLocation,
    });

    if (!res.ok) {
      setError(res.error ?? 'Could not submit Call the Van request.');
      return;
    }

    onClose();
    if (res.request) {
      navigate(`/call-requests/${res.request.requestId}`);
    } else {
      navigate('/call-a-van');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#242424]/50 backdrop-blur-[1px] sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Call ${van.name}`}
    >
      <div
        className="w-full sm:max-w-lg bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl border border-neutral-200 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-[#FFF8F2] border-b border-[#FC8019]/20 px-5 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#FC8019] text-white flex items-center justify-center shrink-0">
              <Navigation className="w-4 h-4" />
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#FC8019]">
                Call the Van
              </p>
              <h2 className="font-display text-lg font-extrabold text-[#242424]">
                Bring your favourite food closer!
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-neutral-500 hover:bg-white cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-5">
          {/* Van & Current Location Info */}
          <div className="rounded-xl bg-[#F5F5F5] p-4 space-y-2 text-sm">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-extrabold text-[#242424]">
                <Truck className="w-4 h-4 text-[#FC8019]" />
                {van.name}
              </span>
              <span className="text-xs font-semibold text-[#0F8A45]">
                {van.availability}
              </span>
            </div>
            <p className="text-xs text-neutral-600 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
              Current location:{' '}
              <span className="font-semibold text-[#242424]">
                {van.currentLocation}
              </span>
            </p>
          </div>

          {activeCall ? (
            <div className="rounded-xl border border-[#FC8019]/30 bg-[#FFF8F2] p-4 space-y-3">
              <div className="flex items-start gap-2.5">
                <AlertCircle className="w-5 h-5 text-[#FC8019] shrink-0 mt-0.5" />
                <div className="text-xs sm:text-sm text-neutral-700">
                  <p className="font-bold text-[#242424]">
                    Active request already in progress ({activeCall.requestId})
                  </p>
                  <p className="mt-0.5">
                    Status:{' '}
                    <span className="font-bold text-[#FC8019]">
                      {activeCall.status}
                    </span>{' '}
                    for {activeCall.requestedLocation}.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  navigate(`/call-requests/${activeCall.requestId}`);
                }}
                className="w-full py-2.5 px-4 rounded-xl bg-[#FC8019] hover:bg-[#E56E0C] text-white text-sm font-bold cursor-pointer"
              >
                Track Active Request
              </button>
            </div>
          ) : (
            <>
              <div className="space-y-2">
                <span className="block text-xs font-bold text-[#242424]">
                  Select Requested Campus Pickup Point
                </span>
                <div className="grid grid-cols-1 gap-2">
                  {locationOptions.length === 0 ? (
                    <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-xl p-3">
                      All campus pickup locations are currently disabled by
                      administration.
                    </p>
                  ) : (
                    locationOptions.map((loc) => {
                    const active = requestedLocation === loc;
                    return (
                      <button
                        key={loc}
                        type="button"
                        onClick={() => setRequestedLocation(loc)}
                        className={`px-3.5 py-2.5 rounded-xl border flex items-center justify-between gap-2 text-left text-sm transition-all cursor-pointer ${
                          active
                            ? 'border-[#FC8019] bg-[#FFF8F2] font-bold text-[#242424]'
                            : 'border-neutral-200 hover:border-neutral-300 text-neutral-700'
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <MapPin
                            className={`w-4 h-4 shrink-0 ${
                              active ? 'text-[#FC8019]' : 'text-neutral-400'
                            }`}
                          />
                          {loc}
                        </span>
                        {loc === van.currentLocation && (
                          <span className="text-[11px] font-semibold text-neutral-400">
                            Currently here
                          </span>
                        )}
                      </button>
                    );
                  })
                  )}
                </div>
              </div>

              <div className="rounded-xl border border-neutral-200 bg-white px-3.5 py-3 flex items-start gap-2.5 text-xs text-neutral-600">
                <Clock className="w-4 h-4 text-[#FC8019] shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-[#242424]">
                    Estimated Operator Response: 5–10 mins (Demo)
                  </p>
                  <p className="mt-0.5">
                    Status updates (Accepted, On the Way, Arrived) are sent
                    directly by the van operator — no live GPS movement is
                    simulated.
                  </p>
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

              <div className="flex items-center justify-end gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 rounded-xl border border-neutral-300 text-sm font-semibold text-[#242424] hover:bg-[#F5F5F5] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirm}
                  className="flex-1 sm:flex-initial px-5 py-2.5 rounded-xl bg-[#FC8019] hover:bg-[#E56E0C] text-white text-sm font-bold shadow-xs cursor-pointer"
                >
                  Confirm Call Request
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
