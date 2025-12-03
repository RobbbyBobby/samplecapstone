import { useEffect, useState } from "react";

export default function AnalyticsPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    async function load() {
      try {
        setLoading(true);
        const res = await fetch("http://localhost:3000/api/analytics/summary");
        if (!res.ok) throw new Error("Failed to load analytics");
        setData(await res.json());
        setError(null);
      } catch (err) {
        setError(err.message || "Error loading analytics");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const renderTopList = (title, list) => (
    <div className="bg-white rounded-2xl shadow p-4">
      <h3 className="text-lg font-semibold mb-3">{title}</h3>
      {(!list || list.length === 0) ? (
        <p className="text-gray-500 text-sm">No data this month.</p>
      ) : (
        <ul className="space-y-2">
          {list.map((item) => (
            <li key={item.name} className="flex justify-between text-sm">
              <span className="font-medium">{item.name}</span>
              <span className="text-gray-600">{item.count}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Analytics</h1>
          <p className="text-gray-600 text-sm">Current month overview</p>
        </div>
      </div>

      {loading && <p className="text-gray-500">Loading...</p>}
      {error && <p className="text-red-600">{error}</p>}

      {!loading && !error && data && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-white rounded-2xl shadow p-4">
              <p className="text-gray-600 text-sm">Expired (this month)</p>
              <p className="text-2xl font-bold">{data.expiredCount ?? 0}</p>
            </div>
            <div className="bg-white rounded-2xl shadow p-4">
              <p className="text-gray-600 text-sm">Unused (added this month)</p>
              <p className="text-2xl font-bold">{data.unusedCount ?? 0}</p>
            </div>
            <div className="bg-white rounded-2xl shadow p-4">
              <p className="text-gray-600 text-sm">Top Purchased</p>
              <p className="text-2xl font-bold">{data.purchasedTop?.[0]?.count ?? 0}</p>
              <p className="text-sm text-gray-500 truncate">
                {data.purchasedTop?.[0]?.name || "—"}
              </p>
            </div>
            <div className="bg-white rounded-2xl shadow p-4">
              <p className="text-gray-600 text-sm">Top Used</p>
              <p className="text-2xl font-bold">{data.usedTop?.[0]?.count ?? 0}</p>
              <p className="text-sm text-gray-500 truncate">
                {data.usedTop?.[0]?.name || "—"}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {renderTopList("Most Purchased (this month)", data.purchasedTop)}
            {renderTopList("Most Used (this month)", data.usedTop)}
          </div>
        </>
      )}
    </div>
  );
}
