import { useState, useEffect } from "react";
import MainLayout from "../layout/MainLayout";
import { api } from "../services/api";

export default function Settings() {
  const [tariff, setTariff] = useState({
    tariff_per_kwh: 12,
    fixed_monthly_charge: 0
  });

  const [theme, setTheme] = useState("light");

  // LOAD TARIFF ON PAGE OPEN
  useEffect(() => {
    async function fetchTariff() {
      try {
        const res = await api.get("/settings/tariff");
        setTariff(res.data);
      } catch (err) {
        console.error(err);
      }
    }
    fetchTariff();

    // Load saved theme
    const savedTheme = localStorage.getItem("theme");
    if (savedTheme) setTheme(savedTheme);
  }, []);

  // SAVE TARIFF
  async function saveTariff() {
    try {
      await api.post("/settings/tariff", tariff);
      alert("Tariff saved successfully!");
    } catch (err) {
      console.error(err);
      alert("Failed to save tariff.");
    }
  }

  // APPLY THEME
  function applyTheme() {
    localStorage.setItem("theme", theme);
    alert("Theme applied! (You can implement dark mode CSS later)");
  }

  return (
    <MainLayout>
      <h1 className="text-2xl font-semibold mb-6">Settings</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Tariff Settings */}
        <div className="bg-white p-6 rounded-xl shadow">
          <h2 className="text-xl font-semibold mb-4">Tariff Settings</h2>

          <label className="block mb-3">
            Tariff (₹ per kWh)
            <input
              className="w-full p-2 border rounded mt-1"
              type="number"
              value={tariff.tariff_per_kwh}
              onChange={(e) =>
                setTariff({ ...tariff, tariff_per_kwh: parseFloat(e.target.value) })
              }
            />
          </label>

          <label className="block mb-3">
            Fixed Monthly Charge (₹)
            <input
              className="w-full p-2 border rounded mt-1"
              type="number"
              value={tariff.fixed_monthly_charge}
              onChange={(e) =>
                setTariff({
                  ...tariff,
                  fixed_monthly_charge: parseFloat(e.target.value)
                })
              }
            />
          </label>

          <button
            className="px-4 py-2 bg-purple-600 text-white rounded mt-4"
            onClick={saveTariff}
          >
            Save Tariff
          </button>
        </div>

        {/* Appearance */}
        <div className="bg-white p-6 rounded-xl shadow">
          <h2 className="text-xl font-semibold mb-4">Appearance</h2>

          <label className="block mb-3">
            Theme
            <select
              className="w-full p-2 border rounded mt-1"
              value={theme}
              onChange={(e) => setTheme(e.target.value)}
            >
              <option value="light">Light Mode</option>
              <option value="dark">Dark Mode</option>
            </select>
          </label>

          <button
            className="px-4 py-2 bg-purple-600 text-white rounded mt-4"
            onClick={applyTheme}
          >
            Apply Theme
          </button>
        </div>

      </div>
    </MainLayout>
  );
}
