import { useEffect, useState } from "react";

export default function PantryPage() {
  const categoryOptions = [
    "",
    "Produce",
    "Protein",
    "Dairy",
    "Bakery",
    "Pantry",
    "Grains",
    "Frozen",
    "Beverages",
    "Snacks",
    "Condiments",
    "Household",
    "Other",
  ];
  const unitOptions = [
    "",
    "pcs",
    "bag",
    "box",
    "bottle",
    "can",
    "lb",
    "oz",
    "g",
    "kg",
    "cup",
    "tbsp",
    "tsp",
  ];
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [actionId, setActionId] = useState(null); // for edit/delete in progress
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState(null);
  const [form, setForm] = useState({
    name: "",
    category: "",
    quantity: 1,
    unit: "",
    expiresAt: "",
    notes: "",
  });

  const loadItems = async () => {
    try {
      setLoading(true);
      const res = await fetch("http://localhost:3000/api/pantry");
      if (!res.ok) throw new Error("Failed to load pantry");
      const data = await res.json();
      setItems(data);
      setError(null);
    } catch (err) {
      setError(err.message || "Error loading pantry");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadItems();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      setError("Name is required");
      return;
    }
    try {
      setSaving(true);
      const res = await fetch("http://localhost:3000/api/pantry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          quantity: Number(form.quantity) || 0,
          expiresAt: form.expiresAt || null,
        }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || "Failed to add item");
      }
      setForm({
        name: "",
        category: "",
        quantity: 1,
        unit: "",
        expiresAt: "",
        notes: "",
      });
      await loadItems();
      setError(null);
    } catch (err) {
      setError(err.message || "Error adding item");
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (item) => {
    setEditingId(item.id);
    setEditForm({
      name: item.name || "",
      category: item.category || "",
      quantity: item.quantity || 1,
      unit: item.unit || "",
      expiresAt: item.expiresAt || "",
      status: item.status || "fresh",
      notes: item.notes || "",
    });
    setError(null);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditForm(null);
    setActionId(null);
  };

  const handleEditChange = (e) => {
    const { name, value } = e.target;
    setEditForm((prev) => ({ ...prev, [name]: value }));
  };

  const submitEdit = async (e) => {
    e.preventDefault();
    if (!editingId || !editForm) return;
    try {
      setActionId(editingId);
      const res = await fetch(`http://localhost:3000/api/pantry/${editingId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...editForm,
          quantity: Number(editForm.quantity) || 0,
          expiresAt: editForm.expiresAt || null,
        }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || "Failed to update item");
      }
      await loadItems();
      cancelEdit();
    } catch (err) {
      setError(err.message || "Error updating item");
    } finally {
      setActionId(null);
    }
  };

  const deleteItem = async (id) => {
    if (!id) return;
    try {
      setActionId(id);
      const res = await fetch(`http://localhost:3000/api/pantry/${id}`, {
        method: "DELETE",
      });
      if (res.status === 404) throw new Error("Item not found");
      if (!res.ok && res.status !== 204) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || "Failed to delete item");
      }
      await loadItems();
      if (editingId === id) cancelEdit();
    } catch (err) {
      setError(err.message || "Error deleting item");
    } finally {
      setActionId(null);
    }
  };

  const markExpired = async (id) => {
    if (!id) return;
    try {
      setActionId(id);
      const res = await fetch(`http://localhost:3000/api/pantry/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "expired" }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || "Failed to mark expired");
      }
      await loadItems();
      if (editingId === id) cancelEdit();
    } catch (err) {
      setError(err.message || "Error marking expired");
    } finally {
      setActionId(null);
    }
  };

  const consumeItem = async (id, amount = 1) => {
    if (!id) return;
    try {
      setActionId(id);
      const res = await fetch(`http://localhost:3000/api/pantry/${id}/consume`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || "Failed to consume item");
      }
      await loadItems();
      if (editingId === id) cancelEdit();
    } catch (err) {
      setError(err.message || "Error consuming item");
    } finally {
      setActionId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Pantry</h1>
        <span className="text-sm text-gray-600">
          {items.length} item{items.length === 1 ? "" : "s"}
        </span>
      </div>

      <div className="bg-white rounded-2xl shadow p-4">
        <h2 className="text-lg font-semibold mb-3">Add Item</h2>
        <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          <div>
            <label className="block text-sm text-gray-600 mb-1">Name *</label>
            <input
              name="name"
              value={form.name}
              onChange={handleChange}
              required
              className="w-full rounded-lg border border-gray-200 px-3 py-2"
              placeholder="e.g., Chicken Breast"
            />
          </div>
          <div>
            <label className="block text-sm text-gray-600 mb-1">Category</label>
            <select
              name="category"
              value={form.category}
              onChange={handleChange}
              className="w-full rounded-lg border border-gray-200 px-3 py-2 bg-white"
            >
              <option value="">Category</option>
              {categoryOptions
                .filter((c) => c)
                .map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
            </select>
          </div>
          <div>
            <label className="block text-sm text-gray-600 mb-1">Quantity</label>
            <input
              type="number"
              step="0.01"
              name="quantity"
              value={form.quantity}
              onChange={handleChange}
              className="w-full rounded-lg border border-gray-200 px-3 py-2"
            />
          </div>
          <div>
            <label className="block text-sm text-gray-600 mb-1">Unit</label>
            <select
              name="unit"
              value={form.unit}
              onChange={handleChange}
              className="w-full rounded-lg border border-gray-200 px-3 py-2 bg-white"
            >
              <option value="">Unit</option>
              {unitOptions
                .filter((u) => u)
                .map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
            </select>
          </div>
          <div>
            <label className="block text-sm text-gray-600 mb-1">Expires At</label>
            <input
              type="date"
              name="expiresAt"
              value={form.expiresAt}
              onChange={handleChange}
              className="w-full rounded-lg border border-gray-200 px-3 py-2"
            />
          </div>
          <div className="md:col-span-2 lg:col-span-3">
            <label className="block text-sm text-gray-600 mb-1">Notes</label>
            <textarea
              name="notes"
              value={form.notes}
              onChange={handleChange}
              className="w-full rounded-lg border border-gray-200 px-3 py-2"
              rows={2}
              placeholder="Any special notes..."
            />
          </div>
          <div className="md:col-span-2 lg:col-span-3 flex gap-3">
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-lg bg-green-600 text-white font-medium shadow hover:bg-green-700 disabled:opacity-60"
            >
              {saving ? "Saving..." : "Add Item"}
            </button>
            {error && <span className="text-red-600 text-sm self-center">{error}</span>}
          </div>
        </form>
      </div>

      <div className="bg-white rounded-2xl shadow p-4">
        <h2 className="text-lg font-semibold mb-3">Items</h2>
        {loading ? (
          <p className="text-gray-500">Loading...</p>
        ) : error ? (
          <p className="text-red-600">{error}</p>
        ) : items.length === 0 ? (
          <p className="text-gray-500 text-sm">No items yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead>
                <tr className="border-b">
                  <th className="py-2 pr-4">Name</th>
                  <th className="py-2 pr-4">Category</th>
                  <th className="py-2 pr-4">Quantity</th>
                  <th className="py-2 pr-4">Date Added</th>
                  <th className="py-2 pr-4">Expires</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2 pr-4">Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.id} className="border-b last:border-0">
                    <td className="py-2 pr-4 font-medium">
                      {editingId === item.id ? (
                        <input
                          name="name"
                          value={editForm?.name || ""}
                          onChange={handleEditChange}
                          className="w-full rounded-lg border border-gray-200 px-2 py-1"
                        />
                      ) : (
                        item.name
                      )}
                    </td>
                    <td className="py-2 pr-4">
                      {editingId === item.id ? (
                        <select
                          name="category"
                          value={editForm?.category || ""}
                          onChange={handleEditChange}
                          className="w-full rounded-lg border border-gray-200 px-2 py-1 bg-white"
                        >
                          <option value="">Category</option>
                          {categoryOptions
                            .filter((c) => c)
                            .map((c) => (
                              <option key={c} value={c}>
                                {c}
                              </option>
                            ))}
                        </select>
                      ) : (
                        item.category || "-"
                      )}
                    </td>
                    <td className="py-2 pr-4">
                      {editingId === item.id ? (
                        <div className="flex gap-2">
                          <input
                            type="number"
                            step="0.01"
                            name="quantity"
                            value={editForm?.quantity}
                            onChange={handleEditChange}
                            className="w-20 rounded-lg border border-gray-200 px-2 py-1"
                          />
                          <select
                            name="unit"
                            value={editForm?.unit || ""}
                            onChange={handleEditChange}
                            className="rounded-lg border border-gray-200 px-2 py-1 bg-white"
                          >
                            <option value="">Unit</option>
                            {unitOptions
                              .filter((u) => u)
                              .map((u) => (
                                <option key={u} value={u}>
                                  {u}
                                </option>
                              ))}
                          </select>
                        </div>
                      ) : (
                        <>
                          {item.quantity} {item.unit || ""}
                        </>
                      )}
                    </td>
                    <td className="py-2 pr-4">
                      {item.purchasedAt ? item.purchasedAt : "—"}
                    </td>
                    <td className="py-2 pr-4">
                      {editingId === item.id ? (
                        <input
                          type="date"
                          name="expiresAt"
                          value={editForm?.expiresAt || ""}
                          onChange={handleEditChange}
                          className="w-full rounded-lg border border-gray-200 px-2 py-1"
                        />
                      ) : (
                        item.expiresAt ? item.expiresAt : "—"
                      )}
                    </td>
                    <td className="py-2 pr-4 capitalize">
                      {editingId === item.id ? (
                        <select
                          name="status"
                          value={editForm?.status || "fresh"}
                          onChange={handleEditChange}
                          className="w-full rounded-lg border border-gray-200 px-2 py-1 bg-white"
                        >
                          <option value="fresh">fresh</option>
                          <option value="low">low</option>
                          <option value="expired">expired</option>
                          <option value="consumed">consumed</option>
                        </select>
                      ) : (
                        item.status
                      )}
                    </td>
                    <td className="py-2 pr-4">
                      {editingId === item.id ? (
                        <div className="flex gap-2">
                          <button
                            onClick={submitEdit}
                            disabled={actionId === item.id}
                            className="px-3 py-1 rounded-lg bg-green-600 text-white text-sm disabled:opacity-60"
                          >
                            {actionId === item.id ? "Saving..." : "Save"}
                          </button>
                          <button
                            type="button"
                            onClick={cancelEdit}
                            className="px-3 py-1 rounded-lg bg-gray-200 text-sm"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => startEdit(item)}
                            className="px-3 py-1 rounded-lg bg-blue-600 text-white text-sm"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => consumeItem(item.id, 1)}
                            disabled={actionId === item.id || Number(item.quantity) <= 0}
                            className="px-3 py-1 rounded-lg bg-amber-600 text-white text-sm disabled:opacity-60"
                          >
                            {actionId === item.id ? "Using..." : "Use"}
                          </button>
                          <button
                            type="button"
                            onClick={() => markExpired(item.id)}
                            disabled={
                              actionId === item.id ||
                              item.status === "expired" ||
                              item.status === "consumed"
                            }
                            className="px-3 py-1 rounded-lg bg-gray-600 text-white text-sm disabled:opacity-60"
                          >
                            {actionId === item.id ? "Updating..." : "Mark Expired"}
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteItem(item.id)}
                            disabled={actionId === item.id}
                            className="px-3 py-1 rounded-lg bg-red-600 text-white text-sm disabled:opacity-60"
                          >
                            {actionId === item.id ? "Deleting..." : "Delete"}
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
