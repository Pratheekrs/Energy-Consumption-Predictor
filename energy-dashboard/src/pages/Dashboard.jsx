import { useEffect, useState } from "react";
import MainLayout from "../layout/MainLayout";
import { api } from "../services/api";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ResponsiveContainer,
  AreaChart,
  Area,
} from "recharts";

export default function Dashboard() {
  const [history, setHistory] = useState([]);
  const [pred24, setPred24] = useState([]);
  const [summary, setSummary] = useState(null);
  const [monthly, setMonthly] = useState([]);
  const [weekly, setWeekly] = useState([]);
  const [metrics, setMetrics] = useState(null);

  useEffect(() => {
    loadHistory();
    loadPrediction24();
    loadMonthly();
    loadWeekly();
    loadMetrics();
  }, []);

  async function loadHistory() {
    try {
      const res = await api.get("/latest-data?limit=200");
      const data = res.data.map((item) => ({
        time: new Date(item.reading_time).toLocaleString(),
        actual: Number(item.global_active_power),
      }));
      setHistory(data.reverse());
    } catch (err) {
      console.error("loadHistory:", err);
    }
  }

  async function loadPrediction24() {
    try {
      const res = await api.post("/predict-bill", { hours: 24 });
      const data = res.data.details.map((item) => ({
        time: new Date(item.reading_time).toLocaleString(),
        predicted: Number(item.predicted_kwh),
      }));
      setPred24(data);
      setSummary({
        total_kwh: res.data.total_kwh,
        total_bill: res.data.total_bill,
      });
    } catch (err) {
      console.error("loadPrediction24:", err);
    }
  }

  async function loadMonthly() {
    try {
      const res = await api.get("/analytics/monthly-bill?months=12");
      const data = res.data.data.map((d) => ({
        period: new Date(d.period).toLocaleString(undefined, {
          month: "short",
          year: "numeric",
        }),
        total_bill: Number(d.total_bill),
      }));
      setMonthly(data);
    } catch (err) {
      console.error("loadMonthly:", err);
    }
  }

  async function loadWeekly() {
    try {
      const res = await api.get("/analytics/weekly-bill?weeks=12");
      const data = res.data.data.map((d) => ({
        period: new Date(d.period).toLocaleDateString(),
        total_bill: Number(d.total_bill),
      }));
      setWeekly(data);
    } catch (err) {
      console.error("loadWeekly:", err);
    }
  }

  async function loadMetrics() {
    try {
      const res = await api.get("/model-metrics");
      setMetrics(res.data);
    } catch (err) {
      console.error("loadMetrics:", err);
    }
  }

  function combinedData() {
    const actualData = history.map((d) => ({
      time: d.time,
      actual: d.actual,
      predicted: null,
    }));

    const predictedData = pred24.map((d) => ({
      time: d.time,
      actual: null,
      predicted: d.predicted,
    }));

    return [...actualData, ...predictedData];
  }

  return (
    <MainLayout>
      <div className="mb-8">
        <h1 className="text-3xl font-bold bg-gradient-to-r from-indigo-500 to-green-500 text-transparent bg-clip-text">
          ⚡ Energy Analytics Dashboard
        </h1>
        <p className="text-gray-500 mt-1">Smart consumption insights & forecasting</p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        {[
          {
            title: "Predicted 24h Consumption",
            value: summary ? `${summary.total_kwh.toFixed(2)} kWh` : "--",
            color: "from-blue-500 to-indigo-500",
          },
          {
            title: "Predicted 24h Bill",
            value: summary ? `₹ ${summary.total_bill.toFixed(2)}` : "--",
            color: "from-green-500 to-emerald-500",
          },
          {
            title: "Total Data Points",
            value: history.length,
            color: "from-purple-500 to-pink-500",
          },
        ].map((item, idx) => (
          <div
            key={idx}
            className={`p-6 rounded-2xl shadow bg-gradient-to-br ${item.color} text-white transform hover:scale-[1.02] transition`}
          >
            <p className="text-sm opacity-80">{item.title}</p>
            <p className="text-3xl font-semibold mt-2">{item.value}</p>
          </div>
        ))}
      </div>

      {/* Model Metrics */}
      {metrics && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          {[
            { label: "RMSE", value: metrics.rmse, color: "text-indigo-500" },
            { label: "MAE", value: metrics.mae, color: "text-blue-500" },
            { label: "MSE", value: metrics.mse, color: "text-purple-500" },
            { label: "R² Score", value: metrics.r2, color: "text-green-500" },
          ].map((m, i) => (
            <div
              key={i}
              className="p-6 bg-white/70 backdrop-blur-md border border-white/40 shadow rounded-2xl text-center"
            >
              <p className="text-sm text-gray-500">{m.label}</p>
              <p className={`text-3xl font-bold mt-2 ${m.color}`}>
                {m.value.toFixed(3)}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* Combined Chart */}
      <div className="bg-white/70 backdrop-blur-md border border-white/40 shadow p-6 rounded-2xl mb-8">
        <h2 className="text-lg font-semibold mb-3">📉 Actual vs Predicted Energy Usage</h2>
        <div className="w-full h-80">
          <ResponsiveContainer>
            <LineChart data={combinedData()}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
              <XAxis dataKey="time" hide />
              <YAxis />
              <Tooltip />
              <Line type="monotone" dataKey="actual" stroke="#3b82f6" dot={false} strokeWidth={2} />
              <Line type="monotone" dataKey="predicted" stroke="#22c55e" dot={false} strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Monthly + Weekly */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {[
          {
            title: "📆 Monthly Bill (Last 12 Months)",
            data: monthly,
            gradient: "monthly",
            color: "#10b981",
          },
          {
            title: "🗓 Weekly Bill (Last 12 Weeks)",
            data: weekly,
            gradient: "weekly",
            color: "#3b82f6",
          },
        ].map((chart, i) => (
          <div
            key={i}
            className="bg-white/70 backdrop-blur-md border border-white/40 shadow p-6 rounded-2xl"
          >
            <h2 className="text-lg font-semibold mb-3">{chart.title}</h2>
            <div className="w-full h-72">
              <ResponsiveContainer>
                <AreaChart data={chart.data}>
                  <defs>
                    <linearGradient id={chart.gradient} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={chart.color} stopOpacity={0.8} />
                      <stop offset="95%" stopColor={chart.color} stopOpacity={0.1} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                  <XAxis dataKey="period" />
                  <YAxis />
                  <Tooltip />
                  <Area
                    type="monotone"
                    dataKey="total_bill"
                    stroke={chart.color}
                    fill={`url(#${chart.gradient})`}
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        ))}
      </div>
    </MainLayout>
  );
}
