import { useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  Edit3,
  Eye,
  Plus,
  ShieldBan,
  ShieldCheck,
  Star,
  X,
  XCircle,
} from 'lucide-react';
import {
  MENU_CATEGORIES,
  VAN_COVER_PRESETS,
} from '../../data/snackstopData';
import type { Van, VanApprovalStatus } from '../../types/snackstop';
import { useSnackStop } from '../../context/useSnackStop';
import {
  formatOrderDateTime,
  getStatusBadgeStyle,
} from '../../utils/orderLifecycle';

const VAN_CATEGORIES = MENU_CATEGORIES.filter((c) => c !== 'All Items');

export function AdminVansSection() {
  const {
    vans,
    users,
    products,
    orders,
    campusLocations,
    adminAddFoodVan,
    adminUpdateFoodVan,
    adminSetVanApproval,
  } = useSnackStop();

  const operators = users.filter((u) => u.role === 'operator');

  const [inspectVan, setInspectVan] = useState<Van | null>(null);
  const [editingVan, setEditingVan] = useState<Van | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [approvalModal, setApprovalModal] = useState<{
    van: Van;
    status: VanApprovalStatus;
  } | null>(null);
  const [approvalReason, setApprovalReason] = useState('');
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  // Add / Edit form fields
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [categories, setCategories] = useState<string[]>(['Quick Bites']);
  const [operatingHours, setOperatingHours] = useState('11 AM – 9 PM');
  const [currentLocation, setCurrentLocation] = useState(
    campusLocations[0]?.name ?? 'Nirma University Main Gate'
  );
  const [operatorId, setOperatorId] = useState(operators[0]?.userId ?? '');
  const [coverImage, setCoverImage] = useState(VAN_COVER_PRESETS[0].path);
  const [phone, setPhone] = useState('+91 98765 00000 (Demo)');
  const [email, setEmail] = useState('newvan@snackstop.demo');
  const [formError, setFormError] = useState('');

  const openAdd = () => {
    setIsAdding(true);
    setEditingVan(null);
    setName('');
    setDescription('');
    setCategories(['Quick Bites', 'Beverages']);
    setOperatingHours('11 AM – 9 PM');
    setCurrentLocation(
      campusLocations.find((l) => l.enabled)?.name ?? 'Nirma University Main Gate'
    );
    setOperatorId(operators[0]?.userId ?? 'op-frankie-stop');
    setCoverImage(VAN_COVER_PRESETS[3].path);
    setPhone('+91 98765 44444 (Demo)');
    setEmail('partner@snackstop.demo');
    setFormError('');
  };

  const openEdit = (van: Van) => {
    setIsAdding(false);
    setEditingVan(van);
    setName(van.name);
    setDescription(van.description);
    setCategories(van.categories ?? []);
    setOperatingHours(van.operatingHours);
    setCurrentLocation(van.currentLocation);
    setOperatorId(van.operatorId);
    setCoverImage(van.coverImage || van.image);
    setPhone(van.contactDetails.phone);
    setEmail(van.contactDetails.email);
    setFormError('');
  };

  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      setFormError('Van name is required.');
      return;
    }
    if (description.trim().length < 8) {
      setFormError('Description must be at least 8 characters.');
      return;
    }

    if (isAdding) {
      const res = adminAddFoodVan({
        name,
        description,
        categories,
        operatingHours,
        currentLocation,
        operatorId,
        coverImage,
        contactPhone: phone,
        contactEmail: email,
      });
      if (!res.ok) {
        setFormError(res.error ?? 'Could not add food van.');
        return;
      }
      setFeedback({
        type: 'success',
        message: `Food van "${name}" added (${res.van?.approvalStatus}).`,
      });
      setIsAdding(false);
    } else if (editingVan) {
      const res = adminUpdateFoodVan(
        editingVan.id,
        {
          name: name.trim(),
          description: description.trim(),
          categories,
          operatingHours,
          currentLocation,
          operatorId,
          coverImage,
          contactDetails: { phone, email },
        },
        'Admin edited van profile'
      );
      if (!res.ok) {
        setFormError(res.error ?? 'Could not update food van.');
        return;
      }
      setFeedback({
        type: 'success',
        message: `Updated "${name}" across Student & Operator views.`,
      });
      setEditingVan(null);
    }
  };

  const handleApprovalConfirm = () => {
    if (!approvalModal) return;
    const res = adminSetVanApproval(
      approvalModal.van.id,
      approvalModal.status,
      approvalReason.trim() || `Status set to ${approvalModal.status}`
    );
    if (!res.ok) {
      setFeedback({ type: 'error', message: res.error ?? 'Action failed.' });
      return;
    }
    setFeedback({
      type: 'success',
      message: `${approvalModal.van.name} marked as "${approvalModal.status}". Student Home updated automatically.`,
    });
    setApprovalModal(null);
    setApprovalReason('');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-extrabold text-[#242424]">
            Food Vans ({vans.length})
          </h2>
          <p className="text-xs sm:text-sm text-neutral-500">
            Approve new vans, suspend non-compliant vans, edit details, and
            inspect menus &amp; orders.
          </p>
        </div>

        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#FC8019] hover:bg-[#E56E0C] text-white text-xs sm:text-sm font-bold cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          Add Food Van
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

      <div className="bg-white rounded-2xl border border-neutral-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-neutral-200 bg-[#F5F5F5]/80 text-[11px] font-bold uppercase tracking-wider text-neutral-500">
                <th className="py-3 px-4">Van &amp; ID</th>
                <th className="py-3 px-4">Operator</th>
                <th className="py-3 px-4">Location &amp; Hours</th>
                <th className="py-3 px-4">Orders / Rating</th>
                <th className="py-3 px-4">Approval / Availability</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {vans.map((van) => {
                const op = operators.find(
                  (o) => o.userId === van.operatorId || o.vanId === van.id
                );
                const vanOrdersCount = orders.filter(
                  (o) => o.vanId === van.id
                ).length;

                return (
                  <tr key={van.id} className="hover:bg-[#FFF8F2]/40">
                    <td className="py-3 px-4">
                      <p className="font-bold text-[#242424]">{van.name}</p>
                      <p className="text-[11px] text-neutral-500 font-mono">
                        {van.vanId} • {van.category}
                      </p>
                    </td>
                    <td className="py-3 px-4 text-xs">
                      <p className="font-semibold text-[#242424]">
                        {op?.name ?? van.operatorId}
                      </p>
                      <p className="text-neutral-500">
                        {op?.accountStatus ?? 'Active'}
                      </p>
                    </td>
                    <td className="py-3 px-4 text-xs">
                      <p className="font-semibold text-[#242424]">
                        {van.currentLocation}
                      </p>
                      <p className="text-neutral-500">{van.operatingHours}</p>
                    </td>
                    <td className="py-3 px-4 text-xs">
                      <p className="font-bold text-[#242424]">
                        {vanOrdersCount} orders
                      </p>
                      <p className="inline-flex items-center gap-1 text-neutral-600">
                        <Star className="w-3 h-3 fill-[#FC8019] text-[#FC8019]" />
                        {van.rating}
                      </p>
                    </td>
                    <td className="py-3 px-4 text-xs space-y-1">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold border ${
                          van.approvalStatus === 'Approved'
                            ? 'bg-emerald-50 text-[#0F8A45] border-emerald-200'
                            : van.approvalStatus === 'Pending Approval'
                              ? 'bg-amber-50 text-amber-700 border-amber-200'
                              : 'bg-red-50 text-red-700 border-red-200'
                        }`}
                      >
                        {van.approvalStatus}
                      </span>
                      <p className="text-[11px] text-neutral-500">
                        Live: {van.availability}
                      </p>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex flex-wrap items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setInspectVan(van)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-neutral-200 hover:border-[#FC8019] text-xs font-semibold text-[#242424] cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Inspect
                        </button>
                        <button
                          type="button"
                          onClick={() => openEdit(van)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-neutral-200 hover:border-[#FC8019] text-xs font-semibold text-[#242424] cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          Edit
                        </button>

                        {van.approvalStatus === 'Pending Approval' && (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setApprovalReason('Campus bay verified');
                                setApprovalModal({ van, status: 'Approved' });
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#FC8019] hover:bg-[#E56E0C] text-white text-xs font-bold cursor-pointer"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Approve
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setApprovalReason('');
                                setApprovalModal({ van, status: 'Rejected' });
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-red-200 hover:bg-red-50 text-red-600 text-xs font-bold cursor-pointer"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              Reject
                            </button>
                          </>
                        )}

                        {van.approvalStatus === 'Approved' && (
                          <button
                            type="button"
                            onClick={() => {
                              setApprovalReason('');
                              setApprovalModal({ van, status: 'Suspended' });
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-red-200 hover:bg-red-50 text-red-600 text-xs font-bold cursor-pointer"
                          >
                            <ShieldBan className="w-3.5 h-3.5" />
                            Suspend
                          </button>
                        )}

                        {(van.approvalStatus === 'Suspended' ||
                          van.approvalStatus === 'Rejected') && (
                          <button
                            type="button"
                            onClick={() => {
                              setApprovalReason('Re-verified by admin');
                              setApprovalModal({ van, status: 'Approved' });
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                          >
                            <ShieldCheck className="w-3.5 h-3.5" />
                            Reactivate
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Inspect Van Modal (Menu, Operator, Order History) */}
      {inspectVan && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#242424]/50 p-4"
          onClick={() => setInspectVan(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-neutral-200 overflow-hidden max-h-[85vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-neutral-200 flex items-center justify-between">
              <div>
                <h3 className="font-display text-lg font-extrabold text-[#242424]">
                  {inspectVan.name}
                </h3>
                <p className="text-xs text-neutral-500">
                  {inspectVan.currentLocation} • {inspectVan.operatingHours}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInspectVan(null)}
                className="p-1.5 rounded-lg text-neutral-500 hover:bg-neutral-100 cursor-pointer"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-5 overflow-y-auto text-xs">
              <div>
                <h4 className="font-bold uppercase tracking-wider text-neutral-500 mb-2">
                  Assigned Operator
                </h4>
                {(() => {
                  const op = operators.find(
                    (o) =>
                      o.userId === inspectVan.operatorId ||
                      o.vanId === inspectVan.id
                  );
                  return (
                    <div className="rounded-xl bg-[#F5F5F5] p-3">
                      <p className="font-bold text-[#242424]">
                        {op?.name ?? inspectVan.operatorId} ({op?.email})
                      </p>
                      <p className="text-neutral-500">
                        Account: {op?.accountStatus ?? 'Active'}
                      </p>
                    </div>
                  );
                })()}
              </div>

              <div>
                <h4 className="font-bold uppercase tracking-wider text-neutral-500 mb-2">
                  Van Menu (
                  {products.filter((p) => p.vanId === inspectVan.id).length}{' '}
                  items)
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {products
                    .filter((p) => p.vanId === inspectVan.id)
                    .map((p) => (
                      <div
                        key={p.id}
                        className="rounded-xl border border-neutral-200 p-2.5 flex items-center justify-between gap-2"
                      >
                        <span className="font-semibold text-[#242424] truncate">
                          {p.name}
                        </span>
                        <span className="font-bold text-[#242424] shrink-0">
                          ₹{p.price}
                        </span>
                      </div>
                    ))}
                </div>
              </div>

              <div>
                <h4 className="font-bold uppercase tracking-wider text-neutral-500 mb-2">
                  Order History (
                  {orders.filter((o) => o.vanId === inspectVan.id).length})
                </h4>
                {orders.filter((o) => o.vanId === inspectVan.id).length ===
                0 ? (
                  <p className="text-neutral-500 py-3 text-center border border-dashed border-neutral-200 rounded-xl">
                    No orders placed for this van yet.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {orders
                      .filter((o) => o.vanId === inspectVan.id)
                      .map((ord) => (
                        <div
                          key={ord.orderId}
                          className="rounded-xl border border-neutral-200 p-3 flex items-center justify-between"
                        >
                          <div>
                            <p className="font-bold text-[#242424]">
                              {ord.orderId} • ₹{ord.totalAmount}
                            </p>
                            <p className="text-neutral-500">
                              {formatOrderDateTime(ord.createdAt)}
                            </p>
                          </div>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${getStatusBadgeStyle(
                              ord.currentStatus
                            )}`}
                          >
                            {ord.currentStatus}
                          </span>
                        </div>
                      ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Food Van Modal */}
      {(isAdding || editingVan) && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#242424]/50 p-4"
          onClick={() => {
            setIsAdding(false);
            setEditingVan(null);
          }}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-neutral-200 max-h-[90vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-neutral-200 flex items-center justify-between">
              <h3 className="font-display text-lg font-extrabold text-[#242424]">
                {isAdding ? 'Add Food Van' : `Edit ${editingVan?.name}`}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setIsAdding(false);
                  setEditingVan(null);
                }}
                className="p-1.5 rounded-lg text-neutral-500 hover:bg-neutral-100 cursor-pointer"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={handleFormSubmit}
              className="p-5 space-y-4 overflow-y-auto flex-1 text-sm"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-[#242424]">
                    Van Name
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-neutral-300"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-[#242424]">
                    Operating Hours
                  </label>
                  <input
                    type="text"
                    value={operatingHours}
                    onChange={(e) => setOperatingHours(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-neutral-300"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-bold text-[#242424]">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-neutral-300"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-[#242424]">
                    Campus Location
                  </label>
                  <select
                    value={currentLocation}
                    onChange={(e) => setCurrentLocation(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-neutral-300 bg-white"
                  >
                    {campusLocations.map((loc) => (
                      <option key={loc.id} value={loc.name}>
                        {loc.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-[#242424]">
                    Assigned Operator
                  </label>
                  <select
                    value={operatorId}
                    onChange={(e) => setOperatorId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-neutral-300 bg-white"
                  >
                    {operators.map((op) => (
                      <option key={op.userId} value={op.userId}>
                        {op.name} ({op.accountStatus})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="block text-xs font-bold text-[#242424]">
                  Categories
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {VAN_CATEGORIES.map((cat) => {
                    const active = categories.includes(cat);
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() =>
                          setCategories((prev) =>
                            prev.includes(cat)
                              ? prev.filter((c) => c !== cat)
                              : [...prev, cat]
                          )
                        }
                        className={`px-2.5 py-1 rounded-lg text-xs font-semibold border cursor-pointer ${
                          active
                            ? 'bg-[#FFF8F2] border-[#FC8019] text-[#FC8019]'
                            : 'bg-white border-neutral-200 text-neutral-600'
                        }`}
                      >
                        {cat}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-bold text-[#242424]">
                  Cover Image Preset
                </label>
                <select
                  value={coverImage}
                  onChange={(e) => setCoverImage(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-neutral-300 bg-white"
                >
                  {VAN_COVER_PRESETS.map((p) => (
                    <option key={p.path} value={p.path}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </div>

              {formError && (
                <p className="text-xs font-semibold text-red-600 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
                  {formError}
                </p>
              )}

              <div className="flex justify-end gap-2 pt-2 border-t border-neutral-100">
                <button
                  type="button"
                  onClick={() => {
                    setIsAdding(false);
                    setEditingVan(null);
                  }}
                  className="px-4 py-2 rounded-xl border border-neutral-300 text-xs font-semibold text-[#242424] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#FC8019] hover:bg-[#E56E0C] text-white text-xs font-bold cursor-pointer"
                >
                  {isAdding ? 'Create Food Van' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Approval / Suspend Confirmation Modal */}
      {approvalModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#242424]/50 p-4"
          onClick={() => setApprovalModal(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="w-full max-w-md bg-white rounded-2xl p-6 shadow-2xl border border-neutral-200 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-display text-lg font-extrabold text-[#242424]">
              Mark {approvalModal.van.name} as {approvalModal.status}
            </h3>
            <div className="space-y-1">
              <label
                htmlFor="van-audit-reason"
                className="block text-xs font-bold text-[#242424]"
              >
                Audit Reason (required)
              </label>
              <input
                id="van-audit-reason"
                type="text"
                value={approvalReason}
                onChange={(e) => setApprovalReason(e.target.value)}
                placeholder="Enter reason for audit log"
                className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-sm focus:outline-none focus:border-[#FC8019]"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setApprovalModal(null)}
                className="px-4 py-2 rounded-xl border border-neutral-300 text-xs font-semibold text-[#242424] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleApprovalConfirm}
                className="px-4 py-2 rounded-xl bg-[#FC8019] hover:bg-[#E56E0C] text-white text-xs font-bold cursor-pointer"
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
