import MainLayout from "../layout/MainLayout";
import { useState } from "react";
import { api } from "../services/api";
import { Sparkles, Clock } from "lucide-react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";

export default function Predictions() {
  const [hours, setHours] = useState(24);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  async function predict() {
    setLoading(true);
    setResult(null);

    try {
      const res = await api.post("/predict-bill", { hours: Number(hours) });
      setResult(res.data);
    } catch (err) {
      console.error(err);
      alert("Prediction failed");
    } finally {
      setLoading(false);
    }
  }

  // Graph data
  const graphData = result?.details?.map((d) => ({
    time: new Date(d.reading_time).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    }),
    kwh: d.predicted_kwh,
  }));

  return (
    <MainLayout>
      <h2 className="text-3xl font-semibold mb-6 tracking-tight flex items-center gap-2">
        ⚡ Smart Consumption Predictor
      </h2>

      {/* MAIN CARD -- NOW FULL WIDTH */}
      <div className="w-full max-w-5xl mx-auto bg-white p-10 rounded-2xl shadow-xl border border-gray-100">

        {/* Header */}
        <div className="flex items-center gap-3 mb-8">
          <div className="w-14 h-14 rounded-full bg-purple-600 text-white flex items-center justify-center shadow-lg">
            <Clock size={28} />
          </div>
          <h3 className="text-2xl font-bold">Prediction Tool</h3>
        </div>

        {/* Hours Input */}
        <label className="block mb-2 text-gray-700 font-medium text-lg">
          Hours Ahead
        </label>
        <input
          type="number"
          value={hours}
          min="1"
          max="168"
          onChange={(e) => setHours(e.target.value)}
          className="w-full border p-4 rounded-lg mb-4 focus:ring-2 focus:ring-purple-500 text-lg"
        />

        {/* Slider */}
        <input
          type="range"
          min="1"
          max="168"
          value={hours}
          onChange={(e) => setHours(e.target.value)}
          className="w-full mb-6 accent-purple-600"
        />

        {/* Predict Button */}
        <button
          onClick={predict}
          disabled={loading}
          className="
            w-full py-4 rounded-lg text-white font-semibold text-lg
            bg-gradient-to-r from-purple-600 to-fuchsia-500
            hover:opacity-90 transition disabled:opacity-60
          "
        >
          {loading ? "Predicting…" : "Predict"}
        </button>

        {/* Results + Graph */}
        {result && (
          <div className="mt-10 animate-fadeIn">

            {/* Summary Numbers */}
            <p className="text-xl font-bold text-gray-800 mb-2">
              Total kWh:{" "}
              <span className="text-purple-600">
                {result.total_kwh.toFixed(2)}
              </span>
            </p>
            <p className="text-xl font-bold text-gray-800">
              Total Bill:{" "}
              <span className="text-green-600">
                ₹ {result.total_bill.toFixed(2)}
              </span>
            </p>

            {/* Prediction Graph */}
            <div className="mt-8 h-80 bg-white rounded-xl border border-gray-200 shadow-sm">
              <h4 className="text-lg font-semibold px-4 pt-4">
                Predicted Energy Trend (Next {hours} Hours)
              </h4>

              <ResponsiveContainer width="100%" height="85%">
                <LineChart data={graphData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="time" />
                  <YAxis />
                  <Tooltip />
                  <Line
                    type="monotone"
                    dataKey="kwh"
                    stroke="#a855f7"
                    strokeWidth={3}
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>

            {/* Insight Box */}
            <div className="mt-8 p-5 bg-purple-50 border-l-4 border-purple-500 rounded-lg">
              <div className="flex items-center gap-2 mb-2">
                <Sparkles className="text-purple-600" size={22} />
                <h4 className="font-semibold text-lg">AI Insight</h4>
              </div>
              <p className="text-gray-700 text-sm leading-relaxed">
                Your predicted usage shows a stable pattern for the selected
                period. For detailed analysis, explore the Device Estimator to
                see how individual appliances contribute to overall consumption.
              </p>
            </div>
          </div>
        )}
      </div>
    </MainLayout>
  );
}
