import { useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  Edit3,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {
  BURGER_SANDWICH_CUSTOMISATIONS,
  COLD_COFFEE_CUSTOMISATIONS,
  FOOD_IMAGE_PRESETS,
  FRANKIE_CUSTOMISATIONS,
  MENU_CATEGORIES,
} from '../../data/snackstopData';
import type {
  Product,
  ProductCategory,
  ProductCustomisation,
} from '../../types/snackstop';
import { useSnackStop } from '../../context/useSnackStop';
import { SafeImage } from '../common/SafeImage';
import { VegBadge } from '../common/VegBadge';
import { validateImageUpload } from '../../utils/security';

const PRODUCT_CATEGORIES: ProductCategory[] = MENU_CATEGORIES.filter(
  (c): c is ProductCategory => c !== 'All Items'
);

type CustomPresetKey = 'none' | 'frankie' | 'burger-sandwich' | 'cold-coffee';

function resolvePresetCustomisations(
  key: CustomPresetKey
): ProductCustomisation[] | undefined {
  switch (key) {
    case 'frankie':
      return FRANKIE_CUSTOMISATIONS;
    case 'burger-sandwich':
      return BURGER_SANDWICH_CUSTOMISATIONS;
    case 'cold-coffee':
      return COLD_COFFEE_CUSTOMISATIONS;
    default:
      return undefined;
  }
}

function detectPresetKey(
  customisations?: ProductCustomisation[]
): CustomPresetKey {
  if (!customisations || customisations.length === 0) return 'none';
  if (customisations.some((c) => c.id === 'spice-level')) return 'frankie';
  if (customisations.some((c) => c.id === 'size')) return 'cold-coffee';
  return 'burger-sandwich';
}

export function OperatorMenuSection({ vanId }: { vanId: string }) {
  const {
    products,
    addMenuProduct,
    updateMenuProduct,
    toggleProductAvailability,
    deleteMenuProduct,
  } = useSnackStop();

  const vanProducts = products.filter((p) => p.vanId === vanId);

  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isAddingNew, setIsAddingNew] = useState<boolean>(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string>('');

  // Form state
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('49');
  const [category, setCategory] =
    useState<ProductCategory>('Frankies & Rolls');
  const [image, setImage] = useState(FOOD_IMAGE_PRESETS[0].path);
  const [isVeg, setIsVeg] = useState(true);
  const [isAvailable, setIsAvailable] = useState(true);
  const [customPreset, setCustomPreset] = useState<CustomPresetKey>('none');
  const [formError, setFormError] = useState('');

  const openAddModal = () => {
    setEditingProduct(null);
    setIsAddingNew(true);
    setName('');
    setDescription('');
    setPrice('59');
    setCategory('Frankies & Rolls');
    setImage(FOOD_IMAGE_PRESETS[0].path);
    setIsVeg(true);
    setIsAvailable(true);
    setCustomPreset('frankie');
    setFormError('');
  };

  const openEditModal = (product: Product) => {
    setIsAddingNew(false);
    setEditingProduct(product);
    setName(product.name);
    setDescription(product.description);
    setPrice(String(product.price));
    setCategory(product.category);
    setImage(product.image);
    setIsVeg(product.isVeg);
    setIsAvailable(product.isAvailable !== false);
    setCustomPreset(detectPresetKey(product.customisations));
    setFormError('');
  };

  const closeModal = () => {
    setIsAddingNew(false);
    setEditingProduct(null);
    setFormError('');
  };

  const handleSave = (e: FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const trimmedDesc = description.trim();
    const parsedPrice = Number(price);

    if (trimmedName.length < 2) {
      setFormError('Product name must be at least 2 characters.');
      return;
    }
    if (trimmedDesc.length < 5) {
      setFormError('Please add a short product description.');
      return;
    }
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      setFormError('Price must be greater than ₹0.');
      return;
    }

    const customisations = resolvePresetCustomisations(customPreset);

    if (isAddingNew) {
      const res = addMenuProduct({
        vanId,
        name: trimmedName,
        description: trimmedDesc,
        price: Math.round(parsedPrice),
        category,
        image: image.trim() || FOOD_IMAGE_PRESETS[0].path,
        isVeg,
        isAvailable,
        customisations,
      });
      if (!res.ok) {
        setFormError(res.error ?? 'Could not add menu item.');
        return;
      }
      setStatusMessage(`Added "${trimmedName}" to your live van menu.`);
    } else if (editingProduct) {
      const res = updateMenuProduct(editingProduct.id, {
        name: trimmedName,
        description: trimmedDesc,
        price: Math.round(parsedPrice),
        category,
        image: image.trim() || editingProduct.image,
        isVeg,
        isAvailable,
        customisations,
      });
      if (!res.ok) {
        setFormError(res.error ?? 'Could not update menu item.');
        return;
      }
      setStatusMessage(`Updated "${trimmedName}" on your live van menu.`);
    }

    closeModal();
  };

  const handleImageFileUpload = (file: File | undefined) => {
    if (!file) return;
    const validation = validateImageUpload(file);
    if (!validation.ok) {
      setFormError(validation.error);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImage(reader.result);
        setFormError('');
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-extrabold text-[#242424]">
            Manage Menu ({vanProducts.length} items)
          </h2>
          <p className="text-xs sm:text-sm text-neutral-500">
            Add, edit, toggle availability, or delete items. Changes sync
            instantly to the student van menu.
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#FC8019] hover:bg-[#E56E0C] text-white text-xs sm:text-sm font-bold shadow-xs transition-colors cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          Add New Item
        </button>
      </div>

      {statusMessage && (
        <div
          role="status"
          className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 flex items-center justify-between gap-3 text-xs sm:text-sm font-semibold text-emerald-800"
        >
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {statusMessage}
          </span>
          <button
            type="button"
            onClick={() => setStatusMessage('')}
            className="text-xs underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {vanProducts.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-neutral-300 p-10 text-center space-y-2">
          <p className="text-sm font-bold text-[#242424]">
            No menu items added yet
          </p>
          <p className="text-xs text-neutral-500">
            Add your first food item so students can preorder from your van.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {vanProducts.map((item) => {
            const available = item.isAvailable !== false;
            return (
              <article
                key={item.id}
                className={`bg-white rounded-2xl border p-4 flex gap-3.5 transition-all ${
                  available
                    ? 'border-neutral-200'
                    : 'border-neutral-200 bg-neutral-50/80 opacity-80'
                }`}
              >
                <SafeImage
                  src={item.image}
                  alt={item.name}
                  className="w-20 h-20 sm:w-24 sm:h-24 rounded-xl object-cover shrink-0 bg-[#F5F5F5]"
                />
                <div className="flex-1 min-w-0 flex flex-col justify-between gap-2">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        {item.isVeg && <VegBadge />}
                        <h3 className="font-display text-sm sm:text-base font-bold text-[#242424] truncate">
                          {item.name}
                        </h3>
                      </div>
                      <span className="text-sm font-extrabold text-[#242424] shrink-0">
                        ₹{item.price}
                      </span>
                    </div>
                    <p className="text-[11px] font-semibold text-neutral-400">
                      {item.category} • ID: {item.id}
                    </p>
                    <p className="text-xs text-neutral-600 line-clamp-2 mt-1">
                      {item.description}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-neutral-100">
                    <button
                      type="button"
                      onClick={() => {
                        const res = toggleProductAvailability(item.id);
                        if (!res.ok) {
                          setStatusMessage(res.error ?? 'Action restricted.');
                          return;
                        }
                        setStatusMessage(
                          `${item.name} is now ${
                            available ? 'disabled' : 'available'
                          } on the student menu.`
                        );
                      }}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                        available
                          ? 'bg-emerald-50 border-emerald-200 text-[#0F8A45]'
                          : 'bg-neutral-100 border-neutral-300 text-neutral-600'
                      }`}
                    >
                      {available ? 'Available' : 'Disabled'}
                    </button>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEditModal(item)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-neutral-200 hover:border-[#FC8019] text-xs font-semibold text-[#242424] hover:text-[#FC8019] transition-colors cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(item.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-red-200 hover:bg-red-50 text-xs font-semibold text-red-600 transition-colors cursor-pointer"
                        aria-label={`Delete ${item.name}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Add / Edit Item Modal */}
      {(isAddingNew || editingProduct) && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#242424]/50 p-4"
          onClick={closeModal}
          role="dialog"
          aria-modal="true"
          aria-label={isAddingNew ? 'Add menu item' : 'Edit menu item'}
        >
          <div
            className="w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-neutral-200 max-h-[90vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-neutral-200 flex items-center justify-between">
              <h3 className="font-display text-lg font-extrabold text-[#242424]">
                {isAddingNew ? 'Add New Food Item' : `Edit ${editingProduct?.name}`}
              </h3>
              <button
                type="button"
                onClick={closeModal}
                className="p-1.5 rounded-lg text-neutral-500 hover:bg-neutral-100 cursor-pointer"
                aria-label="Close item form"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={handleSave}
              className="p-5 space-y-4 overflow-y-auto flex-1"
            >
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2 space-y-1">
                  <label
                    htmlFor="menu-item-name"
                    className="block text-xs font-bold text-[#242424]"
                  >
                    Product Name
                  </label>
                  <input
                    id="menu-item-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Schezwan Veg Frankie"
                    className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-sm focus:outline-none focus:border-[#FC8019]"
                  />
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="menu-item-price"
                    className="block text-xs font-bold text-[#242424]"
                  >
                    Price (₹)
                  </label>
                  <input
                    id="menu-item-price"
                    type="number"
                    min={1}
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-sm font-bold focus:outline-none focus:border-[#FC8019]"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="menu-item-desc"
                  className="block text-xs font-bold text-[#242424]"
                >
                  Description
                </label>
                <textarea
                  id="menu-item-desc"
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Short description shown on the student menu"
                  className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-sm focus:outline-none focus:border-[#FC8019]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label
                    htmlFor="menu-item-cat"
                    className="block text-xs font-bold text-[#242424]"
                  >
                    Category
                  </label>
                  <select
                    id="menu-item-cat"
                    value={category}
                    onChange={(e) =>
                      setCategory(e.target.value as ProductCategory)
                    }
                    className="w-full px-3 py-2 rounded-xl border border-neutral-300 bg-white text-sm focus:outline-none focus:border-[#FC8019]"
                  >
                    {PRODUCT_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="menu-item-custom"
                    className="block text-xs font-bold text-[#242424]"
                  >
                    Customisation Options
                  </label>
                  <select
                    id="menu-item-custom"
                    value={customPreset}
                    onChange={(e) =>
                      setCustomPreset(e.target.value as CustomPresetKey)
                    }
                    className="w-full px-3 py-2 rounded-xl border border-neutral-300 bg-white text-sm focus:outline-none focus:border-[#FC8019]"
                  >
                    <option value="none">None</option>
                    <option value="frankie">
                      Spice Level + Cheese/Paneer Extras
                    </option>
                    <option value="burger-sandwich">Extra Cheese (+₹15)</option>
                    <option value="cold-coffee">Size (Regular / Large)</option>
                  </select>
                </div>
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="menu-item-image-preset"
                  className="block text-xs font-bold text-[#242424]"
                >
                  Food Image (Preset or Upload)
                </label>
                <div className="flex items-center gap-3">
                  <SafeImage
                    src={image}
                    alt="Preview"
                    className="w-14 h-14 rounded-xl object-cover shrink-0 border border-neutral-200"
                  />
                  <div className="flex-1 space-y-2">
                    <select
                      id="menu-item-image-preset"
                      value={
                        FOOD_IMAGE_PRESETS.some((p) => p.path === image)
                          ? image
                          : 'custom'
                      }
                      onChange={(e) => {
                        if (e.target.value !== 'custom') {
                          setImage(e.target.value);
                        }
                      }}
                      className="w-full px-3 py-2 rounded-xl border border-neutral-300 bg-white text-xs font-semibold focus:outline-none focus:border-[#FC8019]"
                    >
                      {FOOD_IMAGE_PRESETS.map((preset) => (
                        <option key={preset.path} value={preset.path}>
                          {preset.label}
                        </option>
                      ))}
                      <option value="custom">Uploaded / Custom Image</option>
                    </select>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) =>
                        handleImageFileUpload(e.target.files?.[0])
                      }
                      className="block w-full text-xs text-neutral-500 file:mr-3 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-[#FFF8F2] file:text-[#FC8019] hover:file:bg-[#FC8019]/15"
                    />
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-6 pt-1">
                <label className="inline-flex items-center gap-2 text-sm font-semibold text-[#242424] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isVeg}
                    onChange={(e) => setIsVeg(e.target.checked)}
                    className="accent-[#0F8A45] w-4 h-4"
                  />
                  Vegetarian item
                </label>

                <label className="inline-flex items-center gap-2 text-sm font-semibold text-[#242424] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isAvailable}
                    onChange={(e) => setIsAvailable(e.target.checked)}
                    className="accent-[#FC8019] w-4 h-4"
                  />
                  Available for ordering
                </label>
              </div>

              {formError && (
                <p className="text-xs font-semibold text-red-600 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
                  {formError}
                </p>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-neutral-100">
                <button
                  type="button"
                  onClick={closeModal}
                  className="px-4 py-2 rounded-xl border border-neutral-300 text-xs font-semibold text-[#242424] hover:bg-[#F5F5F5] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-[#FC8019] hover:bg-[#E56E0C] text-white text-xs sm:text-sm font-bold cursor-pointer"
                >
                  {isAddingNew ? 'Add Item' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {confirmDeleteId && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#242424]/50 p-4"
          onClick={() => setConfirmDeleteId(null)}
          role="dialog"
          aria-modal="true"
          aria-label="Confirm delete product"
        >
          <div
            className="w-full max-w-sm bg-white rounded-2xl p-6 shadow-2xl border border-neutral-200 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-display text-lg font-extrabold text-[#242424]">
              Delete menu item?
            </h3>
            <p className="text-sm text-neutral-600">
              This will remove the item from the student-facing menu. Existing
              cart entries remain safely preserved.
            </p>
            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmDeleteId(null)}
                className="px-4 py-2 rounded-xl border border-neutral-300 text-xs font-semibold text-[#242424] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = vanProducts.find(
                    (p) => p.id === confirmDeleteId
                  );
                  const res = deleteMenuProduct(confirmDeleteId);
                  setConfirmDeleteId(null);
                  if (!res.ok) {
                    setStatusMessage(res.error ?? 'Action restricted.');
                    return;
                  }
                  if (target) {
                    setStatusMessage(`Deleted "${target.name}" from menu.`);
                  }
                }}
                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold cursor-pointer"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
