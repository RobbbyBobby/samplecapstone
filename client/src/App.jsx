import { useState } from "react";
import HomePage from "./HomePage";
import PantryPage from "./PantryPage";
import RecipesPage from "./RecipesPage";
import AnalyticsPage from "./AnalyticsPage";

function App() {
  const [activePage, setActivePage] = useState("dashboard");

  const renderPage = () => {
    switch (activePage) {
      case "dashboard":
        return <HomePage />;
      case "pantry":
        return <PantryPage />;
      case "recipes":
        return <RecipesPage />;
      case "analytics":
        return <AnalyticsPage />;
      default:
        return <HomePage />;
    }
  };

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Top Nav */}
      <nav className="bg-white shadow-sm px-6 py-3 flex items-center justify-between">
        <div className="text-2xl font-bold text-green-700">
          SmartGrocery
        </div>
        <div className="flex gap-4">
          <NavButton
            label="Dashboard"
            isActive={activePage === "dashboard"}
            onClick={() => setActivePage("dashboard")}
          />
          <NavButton
            label="Pantry"
            isActive={activePage === "pantry"}
            onClick={() => setActivePage("pantry")}
          />
          <NavButton
            label="Recipes"
            isActive={activePage === "recipes"}
            onClick={() => setActivePage("recipes")}
          />
          <NavButton
            label="Analytics"
            isActive={activePage === "analytics"}
            onClick={() => setActivePage("analytics")}
          />
        </div>
      </nav>

      {/* Page content */}
      <main className="p-6">
        {renderPage()}
      </main>
    </div>
  );
}

function NavButton({ label, isActive, onClick }) {
  return (
    <button
      className={
        "px-4 py-2 rounded-full text-sm font-medium transition " +
        (isActive
          ? "bg-green-600 text-white shadow"
          : "text-gray-700 hover:bg-gray-100")
      }
      onClick={onClick}
    >
      {label}
    </button>
  );
}

export default App;
