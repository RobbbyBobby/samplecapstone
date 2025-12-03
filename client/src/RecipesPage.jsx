import { useEffect, useMemo, useState } from "react";

export default function RecipesPage() {
  const [recipes, setRecipes] = useState([]);
  const [pantry, setPantry] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    async function load() {
      try {
        setLoading(true);
        const [rRes, pRes] = await Promise.all([
          fetch("http://localhost:3000/api/recipes"),
          fetch("http://localhost:3000/api/pantry"),
        ]);
        if (!rRes.ok) throw new Error("Failed to load recipes");
        if (!pRes.ok) throw new Error("Failed to load pantry");
        setRecipes(await rRes.json());
        setPantry(await pRes.json());
        setError(null);
      } catch (err) {
        setError(err.message || "Error loading recipes");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const pantrySet = useMemo(() => {
    const s = new Set();
    pantry.forEach((p) => {
      if (p.name) s.add(p.name.trim().toLowerCase());
    });
    return s;
  }, [pantry]);

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Recipes</h1>
      <p className="text-gray-600">Here you’ll see recipe suggestions based on what’s in your pantry.</p>

      {loading && <p className="text-gray-500">Loading...</p>}
      {error && <p className="text-red-600">{error}</p>}

      {!loading && !error && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {recipes.length === 0 ? (
            <p className="text-gray-500">No recipes yet.</p>
          ) : (
            recipes.map((r) => (
              <div key={r.id} className="bg-white rounded-2xl shadow p-4 space-y-2">
                <h2 className="font-semibold">{r.title}</h2>
                <div className="text-xs text-gray-500 flex flex-wrap gap-2">
                  {(r.tags || []).map((t) => (
                    <span key={t} className="px-2 py-1 rounded-full bg-gray-100">
                      {t}
                    </span>
                  ))}
                </div>
                <div>
                  <p className="text-sm font-semibold text-gray-700">Ingredients</p>
                  <ul className="text-sm text-gray-600 list-disc pl-4 space-y-1">
                    {(r.ingredients || []).map((ing, idx) => {
                      const name = (ing.name || "").trim();
                      const missing = name ? !pantrySet.has(name.toLowerCase()) : false;
                      return (
                        <li key={idx} className={missing ? "text-red-600 font-medium" : ""}>
                          {name} {ing.qty ? `- ${ing.qty}${ing.unit || ""}` : ""}
                          {missing && <span className="text-xs text-red-500 ml-1">(missing)</span>}
                        </li>
                      );
                    })}
                  </ul>
                </div>
                <div>
                  <p className="text-sm font-semibold text-gray-700">Steps</p>
                  <ol className="text-sm text-gray-600 list-decimal pl-4 space-y-1">
                    {(r.steps || []).map((step, idx) => (
                      <li key={idx}>{step}</li>
                    ))}
                  </ol>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
