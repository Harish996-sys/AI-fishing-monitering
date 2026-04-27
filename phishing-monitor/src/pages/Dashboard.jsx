import { useEffect, useState } from "react";
import { Line } from "react-chartjs-2";
import { checkUrl } from "../services/api";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from "chart.js";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

const chartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: { display: false },
    tooltip: {
      backgroundColor: "rgba(15, 23, 42, 0.95)",
      titleColor: "#e2e8f0",
      bodyColor: "#94a3b8",
      borderColor: "rgba(30, 41, 59, 0.9)",
      borderWidth: 1,
    },
  },
  scales: {
    x: {
      grid: { color: "rgba(30, 41, 59, 0.6)" },
      ticks: { color: "#64748b", font: { size: 11 } },
    },
    y: {
      grid: { color: "rgba(30, 41, 59, 0.6)" },
      ticks: { color: "#64748b", font: { size: 11 } },
    },
  },
};

const Dashboard = () => {
  const [chartData, setChartData] = useState({
    labels: [],
    datasets: [],
  });

  const [recent, setRecent] = useState([]);

  const [urlCheckInput, setUrlCheckInput] = useState("");
  const [urlCheckResult, setUrlCheckResult] = useState(null);
  const [urlCheckLoading, setUrlCheckLoading] = useState(false);
  const [urlCheckError, setUrlCheckError] = useState(null);

  const handleUrlCheck = async () => {
    if (!urlCheckInput.trim()) return;
    setUrlCheckError(null);
    setUrlCheckResult(null);
    setUrlCheckLoading(true);
    try {
      const data = await checkUrl(urlCheckInput.trim());
      setUrlCheckResult(data);
    } catch (err) {
      setUrlCheckError("API error. Ensure backend is running on http://127.0.0.1:8000");
    } finally {
      setUrlCheckLoading(false);
    }
  };

  useEffect(() => {
    const loadData = () => {
      const logs =
        JSON.parse(localStorage.getItem("threatLogs")) || [];

      // GROUP BY DATE
      const grouped = {};

      logs.forEach((log) => {
        if (!grouped[log.date]) {
          grouped[log.date] = 0;
        }
        grouped[log.date] += 1;
      });

      const labels = Object.keys(grouped);
      const values = Object.values(grouped);

      setChartData({
        labels,
        datasets: [
          {
            label: "Threats detected",
            data: values,
            borderColor: "rgb(34, 211, 238)",
            backgroundColor: "rgba(34, 211, 238, 0.12)",
            borderWidth: 2,
            tension: 0.35,
            fill: true,
            pointBackgroundColor: "rgb(34, 211, 238)",
            pointBorderColor: "rgba(15, 23, 42, 0.9)",
            pointBorderWidth: 1,
          },
        ],
      });

      // RECENT ALERTS (latest 5)
      const latest = logs
        .slice(-5)
        .reverse()
        .map((item, index) => ({
          id: index,
          vector:
            item.deepfake
              ? "Deepfake"
              : item.phishing && item.url
              ? "Email + URL"
              : item.phishing
              ? "Email"
              : "URL",
          verdict:
            item.risk > 75
              ? "High-risk credential phishing"
              : "Suspicious activity detected",
          risk: item.risk > 75 ? "High" : "Medium",
          timeAgo: "Just now",
        }));

      setRecent(latest);
    };

    loadData();

    // AUTO REFRESH every 3 sec
    const interval = setInterval(loadData, 3000);

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-50">
            Security Operations Center
          </h1>
          <p className="text-xs md:text-sm text-slate-400 mt-0.5">
            Real-time overview of threats detected by the AI engine.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-cyan-500/10 border border-cyan-500/40 px-3 py-1.5 text-[11px] font-medium text-cyan-300">
          <span className="h-1.5 w-1.5 rounded-full bg-cyan-400 animate-pulse" />
          Live · auto-refresh
        </span>
      </div>

      <div className="grid gap-6 md:grid-cols-[1.6fr,1.1fr]">
        {/* Chart */}
        <div className="soc-card p-5 space-y-3">
          <div className="flex items-center justify-between text-xs md:text-sm">
            <span className="font-semibold text-slate-100">
              Threats detected (since Day 1)
            </span>
            <span className="text-slate-500 text-[11px] uppercase tracking-wide">
              Live model logs
            </span>
          </div>
          <div className="h-52">
            <Line data={chartData} options={chartOptions} />
          </div>
        </div>

        {/* Recent Alerts */}
        <div className="soc-card p-5 space-y-3">
          <div className="flex items-center justify-between text-xs md:text-sm">
            <span className="font-semibold text-slate-100">
              Recent alerts
            </span>
            <span className="text-[11px] text-slate-500 uppercase tracking-wide">
              Live feed
            </span>
          </div>
          <ul className="space-y-2 text-xs">
            {recent.length === 0 ? (
              <p className="text-slate-500 py-4">No threats detected yet.</p>
            ) : (
              recent.map((item) => {
                const isHigh = item.risk === "High";
                return (
                  <li
                    key={item.id}
                    className={`flex items-start justify-between gap-3 border-b border-slate-800/60 last:border-0 pb-3 last:pb-0 pt-1 first:pt-0 rounded-lg px-3 py-2 transition-all ${
                      isHigh ? "glow-red -mx-1 bg-red-500/5" : ""
                    }`}
                  >
                    <div>
                      <div className="font-medium text-slate-100">
                        {item.verdict}
                      </div>
                      <div className="text-slate-400 mt-0.5">
                        Vector: {item.vector} ·{" "}
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-semibold ${
                            isHigh
                              ? "bg-red-500/20 text-red-400 border border-red-500/50"
                              : "bg-amber-500/15 text-amber-400 border border-amber-500/40"
                          }`}
                        >
                          {item.risk} risk
                        </span>
                      </div>
                    </div>
                    <div className="text-[11px] text-slate-500 whitespace-nowrap">
                      {item.timeAgo}
                    </div>
                  </li>
                );
              })
            )}
          </ul>
        </div>
      </div>

      {/* Quick URL Check - GET /check-url se data (status, score, reasons) */}
      <div className="soc-card p-5 space-y-3">
        <div className="text-sm font-semibold text-slate-100">
          Quick URL Check
        </div>
        <p className="text-xs text-slate-500">
          GET http://127.0.0.1:8000/check-url — Backend returns status, score, reasons.
        </p>
        <div className="flex gap-2">
          <input
            type="url"
            value={urlCheckInput}
            onChange={(e) => setUrlCheckInput(e.target.value)}
            placeholder="https://example.com"
            className="flex-1 rounded-lg border border-slate-700 bg-slate-950/60 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500"
          />
          <button
            type="button"
            onClick={handleUrlCheck}
            disabled={urlCheckLoading}
            className="rounded-lg bg-cyan-500 px-4 py-2 text-sm font-medium text-slate-900 hover:bg-cyan-400 disabled:opacity-50"
          >
            {urlCheckLoading ? "Checking…" : "Check URL"}
          </button>
        </div>
        {urlCheckError && (
          <p className="text-xs text-red-400">{urlCheckError}</p>
        )}
        {urlCheckResult && (
          <div className="rounded-lg border border-slate-700 bg-slate-900/50 p-4 space-y-2">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <span className="text-xs text-slate-400 uppercase tracking-wide">Status</span>
              <span
                className={`text-sm font-semibold px-2 py-0.5 rounded ${
                  urlCheckResult.verdict === "safe"
                    ? "bg-emerald-500/20 text-emerald-400"
                    : "bg-red-500/20 text-red-400"
                }`}
              >
                {urlCheckResult.verdict}
              </span>
            </div>
            <div className="flex items-center justify-between flex-wrap gap-2">
              <span className="text-xs text-slate-400 uppercase tracking-wide">Score</span>
              <span className="text-sm font-semibold text-cyan-300">
                {urlCheckResult.risk_score}/100
              </span>
            </div>
            {urlCheckResult.reasons?.length > 0 && (
              <div>
                <span className="text-xs text-slate-400 uppercase tracking-wide">Reasons</span>
                <ul className="mt-1.5 space-y-1 text-xs text-slate-300">
                  {urlCheckResult.reasons.map((r, i) => (
                    <li key={i} className="flex gap-2">
                      <span className="text-cyan-400">•</span>
                      {r}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;