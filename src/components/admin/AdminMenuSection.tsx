import { useMemo, useState, type FormEvent } from 'react';
import { Edit3, Search, X } from 'lucide-react';
import { MENU_CATEGORIES } from '../../data/snackstopData';
import type { Product, ProductCategory } from '../../types/snackstop';
import { useSnackStop } from '../../context/useSnackStop';
import { SafeImage } from '../common/SafeImage';
import { VegBadge } from '../common/VegBadge';

const ITEM_CATEGORIES = MENU_CATEGORIES.filter(
  (c): c is ProductCategory => c !== 'All Items'
);

export function AdminMenuSection() {
  const { products, vans, adminUpdateMenuProduct } = useSnackStop();

  const [search, setSearch] = useState('');
  const [vanFilter, setVanFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [editing, setEditing] = useState<Product | null>(null);
  const [editName, setEditName] = useState('');
  const [editPrice, setEditPrice] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editCategory, setEditCategory] =
    useState<ProductCategory>('Frankies & Rolls');
  const [editAvailable, setEditAvailable] = useState(true);
  const [feedback, setFeedback] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      const mVan = vanFilter === 'all' || p.vanId === vanFilter;
      const mCat = categoryFilter === 'all' || p.category === categoryFilter;
      const mSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.vanName.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q);
      return mVan && mCat && mSearch;
    });
  }, [products, vanFilter, categoryFilter, search]);

  const openEdit = (p: Product) => {
    setEditing(p);
    setEditName(p.name);
    setEditPrice(String(p.price));
    setEditDesc(p.description);
    setEditCategory(p.category);
    setEditAvailable(p.isAvailable !== false && p.approvalStatus !== 'Disabled');
  };

  const handleSave = (e: FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const priceNum = Number(editPrice);
    if (!editName.trim() || !Number.isFinite(priceNum) || priceNum <= 0) return;

    const res = adminUpdateMenuProduct(
      editing.id,
      {
        name: editName.trim(),
        price: Math.round(priceNum),
        description: editDesc.trim(),
        category: editCategory,
        isAvailable: editAvailable,
        approvalStatus: editAvailable ? 'Approved' : 'Disabled',
      },
      'Admin central menu modification'
    );
    if (res.ok) {
      setFeedback(
        `Updated "${editName.trim()}" across central, operator, and student menus.`
      );
      setEditing(null);
    }
  };

  const handleToggleItem = (item: Product) => {
    const currentlyActive =
      item.isAvailable !== false && item.approvalStatus !== 'Disabled';
    const nextAvail = !currentlyActive;
    const res = adminUpdateMenuProduct(
      item.id,
      {
        isAvailable: nextAvail,
        approvalStatus: nextAvail ? 'Approved' : 'Disabled',
      },
      nextAvail ? 'Admin enabled menu item' : 'Admin disabled menu item'
    );
    if (res.ok) {
      setFeedback(
        `${item.name} (${item.vanName}) ${
          nextAvail ? 'approved & enabled' : 'disabled'
        }.`
      );
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-display text-xl font-extrabold text-[#242424]">
          Central Menu Management ({products.length} items)
        </h2>
        <p className="text-xs sm:text-sm text-neutral-500">
          Single shared menu catalogue across every food van. Edits and disables
          sync immediately to Operator and Student views.
        </p>
      </div>

      {feedback && (
        <div
          role="status"
          className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 flex items-center justify-between gap-2 text-xs sm:text-sm font-semibold text-emerald-800"
        >
          <span>{feedback}</span>
          <button
            type="button"
            onClick={() => setFeedback('')}
            className="text-xs underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Search & Filters */}
      <div className="bg-white rounded-2xl border border-neutral-200 p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search food items..."
            aria-label="Search central menu items"
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#F5F5F5] text-sm focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#FC8019]"
          />
        </div>

        <select
          aria-label="Filter menu by food van"
          value={vanFilter}
          onChange={(e) => setVanFilter(e.target.value)}
          className="px-3 py-2 rounded-xl border border-neutral-200 bg-white text-sm font-semibold text-[#242424]"
        >
          <option value="all">All Food Vans</option>
          {vans.map((v) => (
            <option key={v.id} value={v.id}>
              {v.name}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter menu by category"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="px-3 py-2 rounded-xl border border-neutral-200 bg-white text-sm font-semibold text-[#242424]"
        >
          <option value="all">All Categories</option>
          {ITEM_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      {/* Central Menu Table */}
      <div className="bg-white rounded-2xl border border-neutral-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-neutral-200 bg-[#F5F5F5]/80 text-[11px] font-bold uppercase tracking-wider text-neutral-500">
                <th className="py-3 px-4">Item</th>
                <th className="py-3 px-4">Van</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Price</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {filtered.map((item) => {
                const active =
                  item.isAvailable !== false &&
                  item.approvalStatus !== 'Disabled';
                return (
                  <tr key={item.id} className="hover:bg-[#FFF8F2]/40">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <SafeImage
                          src={item.image}
                          alt={item.name}
                          className="w-10 h-10 rounded-lg object-cover shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            {item.isVeg && <VegBadge />}
                            <span className="font-bold text-[#242424]">
                              {item.name}
                            </span>
                          </div>
                          <p className="text-[11px] text-neutral-500 truncate max-w-xs">
                            {item.description}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs font-semibold text-[#242424]">
                      {item.vanName}
                    </td>
                    <td className="py-3 px-4 text-xs text-neutral-600">
                      {item.category}
                    </td>
                    <td className="py-3 px-4 font-extrabold text-[#242424]">
                      ₹{item.price}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold border ${
                          active
                            ? 'bg-emerald-50 text-[#0F8A45] border-emerald-200'
                            : 'bg-neutral-100 text-neutral-600 border-neutral-300'
                        }`}
                      >
                        {active ? 'Approved' : 'Disabled'}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => openEdit(item)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-neutral-200 hover:border-[#FC8019] text-xs font-semibold text-[#242424] cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleItem(item)}
                          className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                            active
                              ? 'border-red-200 text-red-600 hover:bg-red-50'
                              : 'border-emerald-200 text-[#0F8A45] bg-emerald-50 hover:bg-emerald-100'
                          }`}
                        >
                          {active ? 'Disable' : 'Approve / Enable'}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Edit Item Modal */}
      {editing && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#242424]/50 p-4"
          onClick={() => setEditing(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="w-full max-w-md bg-white rounded-2xl shadow-2xl border border-neutral-200 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-neutral-200 flex items-center justify-between">
              <h3 className="font-display text-lg font-extrabold text-[#242424]">
                Edit {editing.name}
              </h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="p-1.5 rounded-lg text-neutral-500 hover:bg-neutral-100 cursor-pointer"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-5 space-y-4 text-sm">
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2 space-y-1">
                  <label className="block text-xs font-bold text-[#242424]">
                    Item Name
                  </label>
                  <input
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-neutral-300"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-[#242424]">
                    Price (₹)
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={editPrice}
                    onChange={(e) => setEditPrice(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-neutral-300 font-bold"
                  />
                </div>
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-bold text-[#242424]">
                  Category
                </label>
                <select
                  value={editCategory}
                  onChange={(e) =>
                    setEditCategory(e.target.value as ProductCategory)
                  }
                  className="w-full px-3 py-2 rounded-xl border border-neutral-300 bg-white"
                >
                  {ITEM_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-bold text-[#242424]">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-neutral-300"
                />
              </div>
              <label className="inline-flex items-center gap-2 text-xs font-bold text-[#242424] cursor-pointer">
                <input
                  type="checkbox"
                  checked={editAvailable}
                  onChange={(e) => setEditAvailable(e.target.checked)}
                  className="accent-[#FC8019] w-4 h-4"
                />
                Approved &amp; Available on Student Menu
              </label>
              <div className="flex justify-end gap-2 pt-2 border-t border-neutral-100">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="px-4 py-2 rounded-xl border border-neutral-300 text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#FC8019] hover:bg-[#E56E0C] text-white text-xs font-bold cursor-pointer"
                >
                  Save Menu Item
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
