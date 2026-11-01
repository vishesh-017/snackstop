import { useState, type FormEvent } from 'react';
import { Edit3, MapPin, Navigation, Plus, Truck, X } from 'lucide-react';
import type { ManagedCampusLocation } from '../../types/snackstop';
import { useSnackStop } from '../../context/useSnackStop';

export function AdminLocationsSection() {
  const {
    campusLocations,
    vans,
    callRequests,
    adminAddCampusLocation,
    adminUpdateCampusLocation,
    adminToggleCampusLocation,
  } = useSnackStop();

  const [isAdding, setIsAdding] = useState(false);
  const [editing, setEditing] = useState<ManagedCampusLocation | null>(null);
  const [name, setName] = useState('');
  const [areaDetail, setAreaDetail] = useState('');
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const openAdd = () => {
    setIsAdding(true);
    setEditing(null);
    setName('');
    setAreaDetail('');
  };

  const openEdit = (loc: ManagedCampusLocation) => {
    setIsAdding(false);
    setEditing(loc);
    setName(loc.name);
    setAreaDetail(loc.areaDetail);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (isAdding) {
      const res = adminAddCampusLocation(name, areaDetail);
      if (!res.ok) {
        setFeedback({ type: 'error', message: res.error ?? 'Failed to add.' });
        return;
      }
      setFeedback({
        type: 'success',
        message: `Added campus location "${name.trim()}".`,
      });
      setIsAdding(false);
    } else if (editing) {
      const res = adminUpdateCampusLocation(editing.id, {
        name: name.trim(),
        areaDetail: areaDetail.trim(),
      });
      if (!res.ok) {
        setFeedback({ type: 'error', message: res.error ?? 'Failed.' });
        return;
      }
      setFeedback({
        type: 'success',
        message: `Updated location "${name.trim()}". Historical orders remain untouched.`,
      });
      setEditing(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-extrabold text-[#242424]">
            Campus Locations ({campusLocations.length})
          </h2>
          <p className="text-xs sm:text-sm text-neutral-500">
            Manage pickup zones across campus. Disabling a location blocks new
            requests while preserving historical orders.
          </p>
        </div>

        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#FC8019] hover:bg-[#E56E0C] text-white text-xs sm:text-sm font-bold cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          Add Location
        </button>
      </div>

      {feedback && (
        <div
          role="status"
          className={`rounded-xl border px-4 py-3 flex items-center justify-between gap-2 text-xs sm:text-sm font-semibold ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-red-50 border-red-200 text-red-700'
          }`}
        >
          <span>{feedback.message}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-xs underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {campusLocations.map((loc) => {
          const associatedVans = vans.filter(
            (v) => v.currentLocation === loc.name
          );
          const callsCount = callRequests.filter(
            (r) => r.requestedLocation === loc.name
          ).length;

          return (
            <article
              key={loc.id}
              className={`bg-white rounded-2xl border p-5 space-y-4 ${
                loc.enabled
                  ? 'border-neutral-200'
                  : 'border-neutral-200 bg-neutral-50 opacity-85'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-[#FFF8F2] text-[#FC8019] flex items-center justify-center shrink-0">
                    <MapPin className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="font-display text-base font-extrabold text-[#242424]">
                      {loc.name}
                    </h3>
                    <p className="text-xs text-neutral-500">{loc.areaDetail}</p>
                  </div>
                </div>

                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                    loc.enabled
                      ? 'bg-emerald-50 text-[#0F8A45] border-emerald-200'
                      : 'bg-red-50 text-red-700 border-red-200'
                  }`}
                >
                  {loc.enabled ? 'Enabled' : 'Disabled'}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 rounded-xl bg-[#F5F5F5] p-3 text-xs">
                <div className="flex items-center gap-2">
                  <Truck className="w-4 h-4 text-[#FC8019]" />
                  <div>
                    <p className="font-bold text-[#242424]">
                      {associatedVans.length} vans stationed
                    </p>
                    <p className="text-[11px] text-neutral-500 truncate max-w-[140px]">
                      {associatedVans.map((v) => v.name).join(', ') || 'None'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Navigation className="w-4 h-4 text-[#6B21A8]" />
                  <div>
                    <p className="font-bold text-[#242424]">
                      {callsCount} Call requests
                    </p>
                    <p className="text-[11px] text-neutral-500">
                      Campus demand activity
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-1 border-t border-neutral-100">
                <button
                  type="button"
                  onClick={() => openEdit(loc)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-neutral-200 hover:border-[#FC8019] text-xs font-semibold cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => {
                    adminToggleCampusLocation(loc.id);
                    setFeedback({
                      type: 'success',
                      message: `${loc.name} ${
                        loc.enabled ? 'disabled' : 'enabled'
                      } for new requests.`,
                    });
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                    loc.enabled
                      ? 'border-red-200 text-red-600 hover:bg-red-50'
                      : 'border-emerald-200 bg-emerald-50 text-[#0F8A45] hover:bg-emerald-100'
                  }`}
                >
                  {loc.enabled ? 'Disable Location' : 'Enable Location'}
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {/* Add / Edit Location Modal */}
      {(isAdding || editing) && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#242424]/50 p-4"
          onClick={() => {
            setIsAdding(false);
            setEditing(null);
          }}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="w-full max-w-md bg-white rounded-2xl shadow-2xl border border-neutral-200 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-neutral-200 flex items-center justify-between">
              <h3 className="font-display text-lg font-extrabold text-[#242424]">
                {isAdding ? 'Add Campus Location' : `Edit ${editing?.name}`}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setIsAdding(false);
                  setEditing(null);
                }}
                className="p-1.5 rounded-lg text-neutral-500 hover:bg-neutral-100 cursor-pointer"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-5 space-y-4 text-sm">
              <div className="space-y-1">
                <label className="block text-xs font-bold text-[#242424]">
                  Location Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Nirma University Library Lawn"
                  className="w-full px-3 py-2 rounded-xl border border-neutral-300"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-bold text-[#242424]">
                  Area Detail
                </label>
                <input
                  type="text"
                  value={areaDetail}
                  onChange={(e) => setAreaDetail(e.target.value)}
                  placeholder="e.g. Central Library East Walkway"
                  className="w-full px-3 py-2 rounded-xl border border-neutral-300"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-neutral-100">
                <button
                  type="button"
                  onClick={() => {
                    setIsAdding(false);
                    setEditing(null);
                  }}
                  className="px-4 py-2 rounded-xl border border-neutral-300 text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#FC8019] hover:bg-[#E56E0C] text-white text-xs font-bold cursor-pointer"
                >
                  {isAdding ? 'Add Location' : 'Save Location'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
