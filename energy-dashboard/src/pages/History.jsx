import MainLayout from "../layout/MainLayout";
import { useEffect, useState } from "react";
import { api } from "../services/api";
import { Clock, Search } from "lucide-react";

export default function History() {
  const [history, setHistory] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [search, setSearch] = useState("");
  const [range, setRange] = useState("200");

  useEffect(() => {
    loadHistory();
  }, [range]);

  async function loadHistory() {
    try {
      const res = await api.get(`/latest-data?limit=${range}`);
      setHistory(res.data);
      setFiltered(res.data);
    } catch (err) {
      console.error("History load failed:", err);
    }
  }

  function handleSearch(value) {
    setSearch(value);

    if (!value) {
      setFiltered(history);
      return;
    }

    const filteredRows = history.filter((row) =>
      row.reading_time.toLowerCase().includes(value.toLowerCase())
    );

    setFiltered(filteredRows);
  }

  return (
    <MainLayout>
      <h2 className="text-3xl font-semibold mb-6 tracking-tight flex items-center gap-2">
        🕒 Consumption History
      </h2>

      {/* HISTORY CARD */}
      <div className="w-full max-w-6xl mx-auto bg-white p-8 rounded-2xl shadow-xl border border-gray-100">

        {/* HEADER ROW */}
        <div className="flex justify-between items-center mb-6">

          {/* Title */}
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-purple-600 text-white flex items-center justify-center shadow-md">
              <Clock size={22} />
            </div>
            <h3 className="text-2xl font-bold">Recent Energy Data</h3>
          </div>

          {/* FILTER DROPDOWN */}
          <select
            value={range}
            onChange={(e) => setRange(e.target.value)}
            className="border p-3 rounded-lg text-gray-700 focus:ring-2 focus:ring-purple-500"
          >
            <option value="50">Last 50 Records</option>
            <option value="100">Last 100 Records</option>
            <option value="200">Last 200 Records</option>
            <option value="500">Last 500 Records</option>
            <option value="1000">Last 1000 Records</option>
          </select>
        </div>

        {/* SEARCH BAR */}
        <div className="relative mb-6">
          <input
            type="text"
            value={search}
            onChange={(e) => handleSearch(e.target.value)}
            className="w-full border p-3 pl-11 rounded-lg focus:ring-2 focus:ring-purple-500"
            placeholder="Search by date or time..."
          />
          <Search
            className="absolute left-3 top-3 text-gray-500"
            size={20}
          />
        </div>

        {/* TABLE WRAPPER */}
        <div className="overflow-y-auto max-h-[500px] rounded-lg border">
          <table className="min-w-full border-collapse">
            <thead>
              <tr className="bg-gray-100 text-gray-700 text-left">
                <th className="p-3">Time</th>
                <th className="p-3">Active Power</th>
                <th className="p-3">Voltage</th>
                <th className="p-3">Intensity</th>
                <th className="p-3">Kitchen</th>
                <th className="p-3">Laundry</th>
                <th className="p-3">AC/Heating</th>
              </tr>
            </thead>

            <tbody>
              {filtered.map((row, i) => (
                <tr
                  key={i}
                  className={`border-b hover:bg-purple-50 transition ${
                    i % 2 === 0 ? "bg-white" : "bg-gray-50"
                  }`}
                >
                  <td className="p-3 text-gray-800">
                    {new Date(row.reading_time).toLocaleString()}
                  </td>

                  {/* Color-coded power */}
                  <td
                    className={`p-3 font-semibold ${
                      row.global_active_power > 5
                        ? "text-red-600"
                        : row.global_active_power > 3
                        ? "text-orange-500"
                        : "text-green-600"
                    }`}
                  >
                    {row.global_active_power.toFixed(2)}
                  </td>

                  <td className="p-3">{row.voltage}</td>
                  <td className="p-3">{row.global_intensity}</td>
                  <td className="p-3">{row.sub_metering_1}</td>
                  <td className="p-3">{row.sub_metering_2}</td>
                  <td className="p-3">{row.sub_metering_3}</td>
                </tr>
              ))}
            </tbody>
          </table>

          {filtered.length === 0 && (
            <div className="text-center py-6 text-gray-500">
              No records found.
            </div>
          )}
        </div>
      </div>
    </MainLayout>
  );
}
