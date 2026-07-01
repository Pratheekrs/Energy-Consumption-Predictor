import MainLayout from "../layout/MainLayout";
import { useState } from "react";
import { api } from "../services/api";
import { Zap, Plus, Trash2, Sparkles, Gauge, Clock3 } from "lucide-react";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
} from "recharts";

export default function DeviceEstimator() {
  const [inputs, setInputs] = useState({
    kitchen: 1.5,
    laundry: 0.3,
    ac: 2.5,
    voltage: 240,
    intensity: 10,
    hours: 24,
  });

  const [customDevices, setCustomDevices] = useState([]);
  const [result, setResult] = useState(null);
  const [bestTimes, setBestTimes] = useState(null);
  const [comparison, setComparison] = useState(null);
  const [loading, setLoading] = useState(false);

  const COLORS = [
    "#8b5cf6",
    "#ec4899",
    "#22c55e",
    "#0ea5e9",
    "#f97316",
    "#64748b",
  ];

  function updateInput(field, value) {
    setInputs({ ...inputs, [field]: value });
  }

  function addDevice() {
    setCustomDevices([
      ...customDevices,
      { label: "New Device", kwh: 0.5 },
    ]);
  }

  function updateDevice(index, field, value) {
    const updated = [...customDevices];
    updated[index][field] = value;
    setCustomDevices(updated);
  }

  function removeDevice(index) {
    const updated = [...customDevices];
    updated.splice(index, 1);
    setCustomDevices(updated);
  }

  async function estimate() {
    setLoading(true);
    setResult(null);
    setBestTimes(null);
    setComparison(null);

    try {
      // MAIN ESTIMATE
      const res = await api.post("/predict-device", {
        sub_metering_1: inputs.kitchen,
        sub_metering_2: inputs.laundry,
        sub_metering_3: inputs.ac,
        voltage: inputs.voltage,
        global_intensity: inputs.intensity,
        hours: inputs.hours,
        custom_devices: customDevices,
      });
      setResult(res.data);

      // AI BEST TIME TO USE
      const bt = await api.get("/ai/best-usage-time");
      setBestTimes(bt.data);

      // COMPARE DEVICE USAGE VS HISTORY
      const cmp = await api.get("/analytics/device-vs-history");
      setComparison(cmp.data);

    } catch (err) {
      console.error(err);
      alert("Estimation failed");
    } finally {
      setLoading(false);
    }
  }

  const chartData = result?.graphs?.daily?.map((d) => ({
    name: d.label,
    value: d.kwh,
  })) || [];

  return (
    <MainLayout>
      <h2 className="text-3xl font-semibold mb-6 tracking-tight flex items-center gap-2">
        ⚡ Smart Device Energy Estimator
      </h2>

      {/* MAIN CARD */}
      <div className="w-full max-w-5xl mx-auto bg-white p-10 rounded-2xl shadow-xl border border-gray-100">

        {/* TITLE SECTION */}
        <div className="flex items-center gap-3 mb-8">
          <div className="w-14 h-14 rounded-full bg-purple-600 text-white flex items-center justify-center shadow-lg">
            <Zap size={28} />
          </div>
          <h3 className="text-2xl font-bold">Device Estimator</h3>
        </div>

        {/* INPUTS GRID */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

          <div>
            <label className="block mb-1 font-medium">Kitchen Load (kWh)</label>
            <input
              type="number"
              value={inputs.kitchen}
              onChange={(e) => updateInput("kitchen", Number(e.target.value))}
              className="w-full border p-3 rounded-lg"
            />
          </div>

          <div>
            <label className="block mb-1 font-medium">Laundry Load (kWh)</label>
            <input
              type="number"
              value={inputs.laundry}
              onChange={(e) => updateInput("laundry", Number(e.target.value))}
              className="w-full border p-3 rounded-lg"
            />
          </div>

          <div>
            <label className="block mb-1 font-medium">AC / Heating (kWh)</label>
            <input
              type="number"
              value={inputs.ac}
              onChange={(e) => updateInput("ac", Number(e.target.value))}
              className="w-full border p-3 rounded-lg"
            />
          </div>

          <div>
            <label className="block mb-1 font-medium">Voltage (V)</label>
            <input
              type="number"
              value={inputs.voltage}
              onChange={(e) => updateInput("voltage", Number(e.target.value))}
              className="w-full border p-3 rounded-lg"
            />
          </div>

          <div>
            <label className="block mb-1 font-medium">Global Intensity (A)</label>
            <input
              type="number"
              value={inputs.intensity}
              onChange={(e) =>
                updateInput("intensity", Number(e.target.value))
              }
              className="w-full border p-3 rounded-lg"
            />
          </div>

          {/* HOURS SLIDER */}
          <div>
            <label className="block mb-1 font-medium">Hours of Usage</label>
            <input
              type="range"
              min="1"
              max="168"
              value={inputs.hours}
              onChange={(e) => updateInput("hours", Number(e.target.value))}
              className="w-full accent-purple-600"
            />
            <p className="font-semibold mt-2">{inputs.hours} hours</p>
          </div>
        </div>

        {/* ADD CUSTOM DEVICE */}
        <button
          onClick={addDevice}
          className="
            mt-8 flex items-center gap-2 px-4 py-2 
            bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition
          "
        >
          <Plus size={18} /> Add Custom Device
        </button>

        {/* CUSTOM DEVICES LIST */}
        {customDevices.length > 0 && (
          <div className="mt-6 space-y-4">
            {customDevices.map((dev, idx) => (
              <div
                key={idx}
                className="flex items-center gap-3 bg-gray-50 p-4 rounded-lg border"
              >
                <input
                  value={dev.label}
                  onChange={(e) =>
                    updateDevice(idx, "label", e.target.value)
                  }
                  className="flex-1 border p-2 rounded-lg"
                />

                <input
                  type="number"
                  value={dev.kwh}
                  onChange={(e) =>
                    updateDevice(idx, "kwh", Number(e.target.value))
                  }
                  className="w-24 border p-2 rounded-lg"
                />

                <button
                  className="text-red-500 hover:text-red-700"
                  onClick={() => removeDevice(idx)}
                >
                  <Trash2 size={20} />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* ESTIMATE BUTTON */}
        <button
          onClick={estimate}
          disabled={loading}
          className="
            w-full py-4 mt-8 rounded-lg text-white font-semibold text-lg
            bg-gradient-to-r from-purple-600 to-fuchsia-500
            hover:opacity-90 transition disabled:opacity-60
          "
        >
          {loading ? "Estimating…" : "Estimate Usage"}
        </button>

        {/* RESULTS */}
        {result && (
          <div className="mt-10 animate-fadeIn">
            <p className="text-xl font-bold text-gray-800 mb-2">
              Total Energy:{" "}
              <span className="text-purple-600">
                {result.total_kwh.toFixed(2)} kWh
              </span>
            </p>

            <p className="text-xl font-bold text-gray-800">
              Estimated Bill:{" "}
              <span className="text-green-600">
                ₹ {result.total_bill.toFixed(2)}
              </span>
            </p>

            {/* DEVICE USAGE PIE CHART */}
            <div className="mt-10 h-80 bg-white rounded-xl border border-gray-200 shadow-sm">
              <h4 className="text-lg font-semibold px-4 pt-4">
                Device Contribution Breakdown
              </h4>

              <ResponsiveContainer width="100%" height="85%">
                <PieChart>
                  <Pie
                    data={chartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={100}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {chartData.map((entry, index) => (
                      <Cell
                        key={index}
                        fill={COLORS[index % COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>

            {/* AI BEST TIME TO USE */}
            {bestTimes && (
              <div className="mt-8 p-5 bg-purple-50 border-l-4 border-purple-600 rounded-xl">
                <h3 className="text-xl font-bold mb-3 flex items-center gap-2">
                  <Clock3 size={22} /> Best Time To Use Appliances
                </h3>

                {bestTimes.best_hours.map((slot, i) => (
                  <div
                    key={i}
                    className="p-3 bg-white rounded-md mb-2 shadow-sm"
                  >
                    <p className="font-semibold">
                      {new Date(slot.time).toLocaleString()}
                    </p>
                    <p className="text-sm text-gray-600">
                      {slot.reason}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {/* DEVICE VS HISTORICAL */}
            {comparison && (
              <div className="mt-8 p-5 bg-blue-50 border-l-4 border-blue-600 rounded-xl">
                <h3 className="text-xl font-bold mb-3">📊 Usage vs Historical Avg</h3>

                {["kitchen", "laundry", "ac"].map((dev) => {
                  const today = comparison.today[dev];
                  const avg = comparison.historical_avg[dev];
                  const diff = today - avg;
                  const status =
                    diff > 0
                      ? "Higher than usual"
                      : diff < 0
                      ? "Lower than usual"
                      : "Normal";

                  return (
                    <div
                      key={dev}
                      className="p-3 bg-white rounded-md mb-2 shadow-sm flex justify-between"
                    >
                      <span className="capitalize font-semibold">{dev}</span>
                      <span>
                        Today: {today.toFixed(2)} kWh • Avg: {avg.toFixed(2)} kWh
                        <span
                          className={`ml-2 font-bold ${
                            diff > 0
                              ? "text-red-600"
                              : diff < 0
                              ? "text-green-600"
                              : "text-gray-600"
                          }`}
                        >
                          {" "}
                          {status}
                        </span>
                      </span>
                    </div>
                  );
                })}
              </div>
            )}

            {/* AI INSIGHT */}
            <div className="mt-8 p-5 bg-green-50 border-l-4 border-green-500 rounded-lg">
              <div className="flex items-center gap-2 mb-2">
                <Gauge className="text-green-600" size={22} />
                <h4 className="font-semibold text-lg">AI Insight</h4>
              </div>
              <p className="text-gray-700 text-sm leading-relaxed">
                High consumption detected in major appliances. Optimizing usage
                during off-peak hours or using energy-efficient options can
                significantly lower your bill.
              </p>
            </div>
          </div>
        )}
      </div>
    </MainLayout>
  );
}
