import { AlertCircle } from 'lucide-react';
import { useSnackStop } from '../../context/useSnackStop';

export function VanSwitchModal() {
  const { cart, pendingVanSwitch, confirmVanSwitch, cancelVanSwitch } =
    useSnackStop();

  if (!pendingVanSwitch) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#242424]/50 backdrop-blur-[1px] p-4"
      onClick={cancelVanSwitch}
      role="dialog"
      aria-modal="true"
      aria-label="Switch van in bag"
    >
      <div
        className="w-full max-w-md bg-white rounded-2xl p-6 shadow-2xl border border-neutral-200 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#FFF8F2] text-[#FC8019] flex items-center justify-center shrink-0">
            <AlertCircle className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display text-lg font-extrabold text-[#242424]">
              Replace items in your bag?
            </h2>
            <p className="text-sm text-neutral-600 mt-1 leading-relaxed">
              Your bag currently contains items from{' '}
              <span className="font-semibold text-[#242424]">{cart.vanName}</span>.
              Each SnackStop pickup order is placed with one food van at a time.
              Do you want to clear it and add{' '}
              <span className="font-semibold text-[#242424]">
                {pendingVanSwitch.product.name}
              </span>{' '}
              from{' '}
              <span className="font-semibold text-[#242424]">
                {pendingVanSwitch.product.vanName}
              </span>
              ?
            </p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={cancelVanSwitch}
            className="px-4 py-2.5 rounded-xl border border-neutral-300 text-sm font-semibold text-[#242424] hover:bg-[#F5F5F5] transition-colors cursor-pointer"
          >
            Keep Current Bag
          </button>
          <button
            type="button"
            onClick={confirmVanSwitch}
            className="px-4 py-2.5 rounded-xl bg-[#FC8019] hover:bg-[#E56E0C] text-white text-sm font-bold transition-colors cursor-pointer"
          >
            Yes, Start Fresh
          </button>
        </div>
      </div>
    </div>
  );
}
