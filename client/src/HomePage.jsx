import { useEffect, useMemo, useState } from "react";
import { ShoppingCart, AlertTriangle, BarChart3, PlusCircle } from "lucide-react";

export default function HomePage() {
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
  const [error, setError] = useState(null); // data load errors
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [form, setForm] = useState({ name: "", category: "", quantity: 1, unit: "" });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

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

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      setFormError("Name is required");
      return;
    }
    setFormError(null);
    setSuccess(null);
    try {
      setSaving(true);
      const res = await fetch("http://localhost:3000/api/pantry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          quantity: Number(form.quantity) || 0,
        }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || "Failed to add item");
      }
      setSuccess("Added!");
      setForm({ name: "", category: "", quantity: 1, unit: "" });
      // refresh dashboard stats
      await loadItems();
    } catch (err) {
      setFormError(err.message || "Error adding item");
    } finally {
      setSaving(false);
    }
  };

  const stats = useMemo(() => {
    const totalItems = items.length;
    const now = new Date();
    const msPerDay = 1000 * 60 * 60 * 24;
    const expiringSoon = [];
    const expired = [];
    const low = [];

    items.forEach((item) => {
      const qty = Number(item.quantity) || 0;
      const unit = item.unit || "";
      const status = item.status || "";
      const expiresAt = item.expiresAt ? new Date(item.expiresAt) : null;

      if (qty <= 1 || status === "low") {
        low.push(item);
      }

      if (expiresAt) {
        const daysDiff = Math.floor((expiresAt - now) / msPerDay);
        if (daysDiff < 0 || status === "expired") {
          expired.push(item);
        } else if (daysDiff <= 3) {
          expiringSoon.push({ ...item, daysLeft: daysDiff });
        }
      }
    });

    // sort expiring soon by soonest
    expiringSoon.sort((a, b) => {
      const aVal = a.daysLeft ?? 9999;
      const bVal = b.daysLeft ?? 9999;
      return aVal - bVal;
    });

    return {
      totalItems,
      expiringCount: expiringSoon.length,
      expiredCount: expired.length,
      lowCount: low.length,
      expiringSoon,
    };
  }, [items]);

  return (
    <div className="min-h-screen bg-gray-100 p-6 flex flex-col gap-8">
      {/* Header */}
      <header className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Smart Grocery Dashboard</h1>
        <button
          onClick={() => setShowForm((v) => !v)}
          className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-xl text-lg shadow hover:bg-blue-700"
        >
          <PlusCircle size={20} /> Add Item
        </button>
      </header>

      {/* Quick Add */}
      {showForm && (
        <div className="bg-white rounded-2xl shadow p-4">
          <h3 className="text-lg font-semibold mb-3">Quick Add</h3>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <input
              name="name"
              value={form.name}
              onChange={handleChange}
              required
              placeholder="Item name"
              className="rounded-lg border border-gray-200 px-3 py-2"
            />
            <select
              name="category"
              value={form.category}
              onChange={handleChange}
              className="rounded-lg border border-gray-200 px-3 py-2 bg-white"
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
            <input
              name="quantity"
              type="number"
              step="0.01"
              value={form.quantity}
              onChange={handleChange}
              className="rounded-lg border border-gray-200 px-3 py-2"
            />
            <select
              name="unit"
              value={form.unit}
              onChange={handleChange}
              className="rounded-lg border border-gray-200 px-3 py-2 bg-white"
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
            <div className="md:col-span-4 flex gap-3 items-center">
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 rounded-lg bg-green-600 text-white font-medium shadow hover:bg-green-700 disabled:opacity-60"
              >
                {saving ? "Saving..." : "Add Item"}
              </button>
              {success && <span className="text-green-700 text-sm">{success}</span>}
              {formError && <span className="text-red-600 text-sm">{formError}</span>}
            </div>
          </form>
        </div>
      )}

      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-2xl shadow p-6 flex items-center gap-4 hover:scale-[1.02] transition">
          <ShoppingCart size={40} />
          <div>
            <p className="text-gray-600">Total Items</p>
            <p className="text-2xl font-bold">
              {loading ? "…" : stats.totalItems}
            </p>
          </div>
        </div>
        <div className="bg-white rounded-2xl shadow p-6 flex items-center gap-4 hover:scale-[1.02] transition">
          <AlertTriangle size={40} className="text-red-500" />
          <div>
            <p className="text-gray-600">Expiring Soon</p>
            <p className="text-2xl font-bold text-red-500">
              {loading ? "…" : stats.expiringCount}
            </p>
          </div>
        </div>
        <div className="bg-white rounded-2xl shadow p-6 flex items-center gap-4 hover:scale-[1.02] transition">
          <BarChart3 size={40} />
          <div>
            <p className="text-gray-600">Expired</p>
            <p className="text-2xl font-bold">
              {loading ? "…" : stats.expiredCount}
            </p>
          </div>
        </div>
      </div>

      {/* Expiring Soon Section */}
      <section>
        <h2 className="text-xl font-semibold mb-4">Items Expiring Soon</h2>
        {loading ? (
          <p className="text-gray-500">Loading...</p>
        ) : error ? (
          <p className="text-red-600">{error}</p>
        ) : stats.expiringSoon.length === 0 ? (
          <p className="text-gray-500 text-sm">No items expiring in the next few days.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {stats.expiringSoon.map((item) => (
              <div key={item.id} className="bg-white rounded-2xl shadow p-4 hover:scale-[1.02] transition">
                <p className="text-lg font-semibold">{item.name}</p>
                <p className="text-sm text-gray-500">
                  {item.expiresAt ? `Expires in ${item.daysLeft ?? 0} days` : "Expires soon"}
                </p>
                <p className="text-xs text-gray-500">
                  Qty: {item.quantity} {item.unit || ""}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
