import { useState, type FormEvent } from 'react';
import { AlertTriangle, CheckCircle2, Save } from 'lucide-react';
import { useSnackStop } from '../../context/useSnackStop';
import { formatOrderDateTime } from '../../utils/orderLifecycle';

export function AdminSettingsSection() {
  const {
    platformConfig,
    campusLocations,
    adminUpdatePlatformConfig,
  } = useSnackStop();

  const [platformName, setPlatformName] = useState(platformConfig.platformName);
  const [platformLogo, setPlatformLogo] = useState(platformConfig.platformLogo);
  const [primaryBrandColour, setPrimaryBrandColour] = useState(
    platformConfig.primaryBrandColour
  );
  const [allowCancel, setAllowCancel] = useState(
    platformConfig.allowStudentCancellationBeforeAccept
  );
  const [maxCallRequests, setMaxCallRequests] = useState(
    String(platformConfig.maxActiveCallRequestsPerVan)
  );
  const [requireApproval, setRequireApproval] = useState(
    platformConfig.requireVanApprovalForNewVans
  );
  const [maintenanceMode, setMaintenanceMode] = useState(
    platformConfig.maintenanceMode
  );
  const [reason, setReason] = useState('');
  const [confirmMaintenanceModal, setConfirmMaintenanceModal] = useState(false);
  const [error, setError] = useState('');
  const [savedBanner, setSavedBanner] = useState('');

  const commitSave = () => {
    const parsedMax = Number(maxCallRequests);
    if (!platformName.trim()) {
      setError('Platform name cannot be empty.');
      return;
    }
    if (!Number.isFinite(parsedMax) || parsedMax < 1) {
      setError('Max active call requests per van must be at least 1.');
      return;
    }
    if (!reason.trim()) {
      setError('Please enter an audit reason before saving settings.');
      return;
    }

    const res = adminUpdatePlatformConfig(
      {
        platformName: platformName.trim(),
        platformLogo: platformLogo.trim() || '/favicon.svg',
        primaryBrandColour,
        defaultCurrency: 'INR',
        allowStudentCancellationBeforeAccept: allowCancel,
        maxActiveCallRequestsPerVan: Math.round(parsedMax),
        requireVanApprovalForNewVans: requireApproval,
        maintenanceMode,
      },
      reason
    );

    if (!res.ok) {
      setError(res.error ?? 'Could not save platform settings.');
      return;
    }

    setError('');
    setConfirmMaintenanceModal(false);
    setReason('');
    setSavedBanner('Platform settings saved and recorded in Audit Logs.');
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (
      maintenanceMode !== platformConfig.maintenanceMode &&
      maintenanceMode === true
    ) {
      setConfirmMaintenanceModal(true);
      return;
    }
    commitSave();
  };

  return (
    <div className="space-y-5 max-w-4xl">
      <div>
        <h2 className="font-display text-xl font-extrabold text-[#242424]">
          Platform Settings
        </h2>
        <p className="text-xs sm:text-sm text-neutral-500">
          Configure global branding, operating rules, cancellation policy, and
          maintenance mode. Changes are audited.
        </p>
      </div>

      {savedBanner && (
        <div
          role="status"
          className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 flex items-center justify-between gap-2 text-xs sm:text-sm font-semibold text-emerald-800"
        >
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {savedBanner}
          </span>
          <button
            type="button"
            onClick={() => setSavedBanner('')}
            className="text-xs underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl border border-neutral-200 p-5 sm:p-6 space-y-5 text-sm"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label
              htmlFor="setting-platform-name"
              className="block text-xs font-bold text-[#242424]"
            >
              Platform Name
            </label>
            <input
              id="setting-platform-name"
              type="text"
              value={platformName}
              onChange={(e) => setPlatformName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 font-semibold"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="setting-currency"
              className="block text-xs font-bold text-[#242424]"
            >
              Default Currency
            </label>
            <input
              id="setting-currency"
              type="text"
              value="INR (₹)"
              disabled
              className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 bg-[#F5F5F5] text-neutral-600 font-semibold"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="setting-logo"
              className="block text-xs font-bold text-[#242424]"
            >
              Platform Logo Path
            </label>
            <input
              id="setting-logo"
              type="text"
              value={platformLogo}
              onChange={(e) => setPlatformLogo(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="setting-colour"
              className="block text-xs font-bold text-[#242424]"
            >
              Primary Brand Colour
            </label>
            <div className="flex items-center gap-2">
              <input
                id="setting-colour"
                type="color"
                value={primaryBrandColour}
                onChange={(e) => setPrimaryBrandColour(e.target.value)}
                className="w-12 h-10 rounded-lg border border-neutral-300 cursor-pointer"
              />
              <span className="font-mono text-xs font-bold text-neutral-600">
                {primaryBrandColour}
              </span>
            </div>
          </div>
        </div>

        {/* Campus Locations Snapshot */}
        <div className="rounded-xl bg-[#F5F5F5] p-4 space-y-2">
          <p className="text-xs font-bold text-[#242424]">
            Active Campus Locations ({campusLocations.filter((l) => l.enabled).length} of{' '}
            {campusLocations.length} enabled)
          </p>
          <div className="flex flex-wrap gap-2">
            {campusLocations.map((l) => (
              <span
                key={l.id}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold border ${
                  l.enabled
                    ? 'bg-white border-neutral-200 text-[#242424]'
                    : 'bg-neutral-200 border-neutral-300 text-neutral-500 line-through'
                }`}
              >
                {l.name}
              </span>
            ))}
          </div>
        </div>

        {/* Operating & Cancellation Rules */}
        <div className="space-y-3 pt-2 border-t border-neutral-100">
          <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-500">
            Operating &amp; Order Cancellation Rules
          </h3>

          <label className="flex items-start gap-2.5 text-xs sm:text-sm font-semibold text-[#242424] cursor-pointer">
            <input
              type="checkbox"
              checked={allowCancel}
              onChange={(e) => setAllowCancel(e.target.checked)}
              className="accent-[#FC8019] w-4 h-4 mt-0.5"
            />
            <span>
              Allow students to cancel orders while status is &ldquo;Order
              Placed&rdquo; (before operator acceptance)
            </span>
          </label>

          <label className="flex items-start gap-2.5 text-xs sm:text-sm font-semibold text-[#242424] cursor-pointer">
            <input
              type="checkbox"
              checked={requireApproval}
              onChange={(e) => setRequireApproval(e.target.checked)}
              className="accent-[#FC8019] w-4 h-4 mt-0.5"
            />
            <span>
              Require Super Admin approval before newly added food vans appear on
              Student Home
            </span>
          </label>

          <div className="max-w-xs space-y-1">
            <label
              htmlFor="setting-max-calls"
              className="block text-xs font-bold text-[#242424]"
            >
              Max Active Call Requests per Van
            </label>
            <input
              id="setting-max-calls"
              type="number"
              min={1}
              max={10}
              value={maxCallRequests}
              onChange={(e) => setMaxCallRequests(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-neutral-300 font-bold"
            />
          </div>
        </div>

        {/* Maintenance Mode */}
        <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 space-y-2">
          <label className="flex items-start gap-2.5 text-xs sm:text-sm font-bold text-[#242424] cursor-pointer">
            <input
              type="checkbox"
              checked={maintenanceMode}
              onChange={(e) => setMaintenanceMode(e.target.checked)}
              className="accent-amber-600 w-4 h-4 mt-0.5"
            />
            <span>
              Enable Platform Maintenance Mode (pauses new student orders &amp;
              Call the Van requests)
            </span>
          </label>
          <p className="text-xs text-neutral-600">
            Last updated: {formatOrderDateTime(platformConfig.updatedAt)} by{' '}
            {platformConfig.updatedBy}
          </p>
        </div>

        {/* Mandatory Reason */}
        <div className="space-y-1">
          <label
            htmlFor="setting-audit-reason"
            className="block text-xs font-bold text-[#242424]"
          >
            Change Reason (logged to Audit Logs)
          </label>
          <input
            id="setting-audit-reason"
            type="text"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="e.g. Updated campus operating policy"
            className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300"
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

        <div className="flex justify-end">
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#FC8019] hover:bg-[#E56E0C] text-white text-sm font-bold cursor-pointer"
          >
            <Save className="w-4 h-4" />
            Save Platform Settings
          </button>
        </div>
      </form>

      {/* Maintenance Confirmation Modal */}
      {confirmMaintenanceModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#242424]/50 p-4"
          onClick={() => setConfirmMaintenanceModal(false)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="w-full max-w-md bg-white rounded-2xl p-6 shadow-2xl border border-neutral-200 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-6 h-6 text-amber-600 shrink-0" />
              <div>
                <h3 className="font-display text-lg font-extrabold text-[#242424]">
                  Enable Maintenance Mode?
                </h3>
                <p className="text-xs sm:text-sm text-neutral-600 mt-1">
                  Students will be blocked from placing new orders or Call the
                  Van requests until you disable Maintenance Mode.
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmMaintenanceModal(false)}
                className="px-4 py-2 rounded-xl border border-neutral-300 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={commitSave}
                className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold cursor-pointer"
              >
                Confirm &amp; Enable
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
