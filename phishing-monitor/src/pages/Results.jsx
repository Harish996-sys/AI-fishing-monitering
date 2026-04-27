import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Doughnut } from "react-chartjs-2";
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from "chart.js";
import { generateReport } from "../services/api";

ChartJS.register(ArcElement, Tooltip, Legend);

const Results = () => {
  const { state } = useLocation();
  const navigate = useNavigate();
  const [reportLoading, setReportLoading] = useState(false);
  const [reportError, setReportError] = useState(null);

  if (!state) {
    return (
      <div className="p-10 text-center">
        <p>No data available</p>
        <button
          onClick={() => navigate("/")}
          className="mt-2 px-3 py-1.5 rounded-lg border border-slate-600 text-slate-300 hover:bg-slate-800"
        >
          Go Back
        </button>
      </div>
    );
  }

  const {
    emailVerdict,
    urlVerdict,
    mediaVerdict = "safe",
    deepfakeProb,
    riskScore,
    emailScore = 0,
    urlScore = 0,
    emailReasons = [],
    urlReasons = [],
    mediaReasons = [],
    combinedReasons = [],
  } = state;

  const handleDownloadReport = async () => {
    setReportError(null);
    setReportLoading(true);
    try {
      const { download_link, filename } = await generateReport({
        email_score: emailScore,
        url_score: urlScore,
        deepfake_score: deepfakeProb,
        final_risk_percent: riskPercentage,
        email_verdict: emailVerdict,
        url_verdict: urlVerdict,
        media_verdict: mediaVerdict,
        reasons: combinedReasons,
      });
      window.open(download_link, "_blank");
    } catch (err) {
      setReportError("Could not generate report. Is the backend running?");
    } finally {
      setReportLoading(false);
    }
  };

  const clampedRisk = Math.max(0, Math.min(1, Number(riskScore ?? 0)));
  const riskPercentage = Math.round(clampedRisk * 100);

  const riskColor =
    clampedRisk >= 0.7
      ? "rgba(239, 68, 68, 0.95)"
      : clampedRisk >= 0.4
        ? "rgba(249, 115, 22, 0.95)"
        : "rgba(34, 197, 94, 0.95)";

  const gaugeData = {
    labels: ["Risk", "Remaining"],
    datasets: [
      {
        data: [riskPercentage, 100 - riskPercentage],
        backgroundColor: [riskColor, "rgba(30, 41, 59, 0.9)"],
        borderWidth: 0,
        hoverOffset: 2,
      },
    ],
  };

  const gaugeOptions = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: "72%",
    circumference: 360,
    rotation: 270,
    plugins: {
      legend: { display: false },
      tooltip: { enabled: false },
    },
  };

  const isHighRisk = (v) =>
    ["suspicious", "phishing", "malicious", "likely_deepfake"].includes(v);

  const ReasonList = ({ title, items, verdict }) => {
    const isHigh = isHighRisk(verdict);
    const isCritical = ["phishing", "malicious", "likely_deepfake"].includes(verdict);
    const glowClass = isCritical ? "glow-red glow-pulse-red" : isHigh ? "glow-amber" : "";
    return (
      <div
        className={`soc-card p-4 space-y-2 text-xs md:text-sm transition-all duration-300 ${glowClass}`}
      >
        <div className="flex items-center justify-between">
          <span className="text-slate-400 text-[11px] uppercase tracking-widest font-medium">
            {title}
          </span>
          <span
            className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-md ${
              verdict === "safe"
                ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                : isCritical
                  ? "bg-red-500/25 text-red-400 border border-red-500/50"
                  : "bg-amber-500/20 text-amber-400 border border-amber-500/40"
            }`}
          >
            {verdict}
          </span>
        </div>
        {items.length > 0 ? (
          <ul className="space-y-1.5">
            {items.map((r, i) => (
              <li key={i} className="flex items-start gap-2 text-slate-300">
                <span className="text-cyan-400 mt-0.5">•</span>
                <span>{r}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-slate-500">No reasons provided.</p>
        )}
      </div>
    );
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 grid gap-8 lg:grid-cols-[1.5fr,1fr]">
      <section className="space-y-6">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-50">
            Threat Analysis Result
          </h1>
          <p className="text-xs md:text-sm text-slate-400 max-w-lg mt-1">
            Unified verdict across email, URL, and deepfake analysis.
            Explainable AI section shows why each signal was flagged.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-4">
          <ReasonList
            title="Email"
            items={emailReasons}
            verdict={emailVerdict}
          />
          <ReasonList
            title="URL"
            items={urlReasons}
            verdict={urlVerdict}
          />
          <ReasonList
            title="Media (Deepfake)"
            items={mediaReasons}
            verdict={mediaVerdict}
          />
        </div>

        {/* Explainable AI — All Reasons */}
        {combinedReasons.length > 0 && (
          <div className="soc-card p-4 glow-cyan border-cyan-500/40 space-y-2">
            <h3 className="text-sm font-semibold text-cyan-300">
              Explainable AI — Why flagged
            </h3>
            <ul className="space-y-1.5 text-xs md:text-sm text-slate-300">
              {combinedReasons.map((r, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="text-cyan-400 shrink-0">•</span>
                  <span>{r}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          <button
            onClick={handleDownloadReport}
            disabled={reportLoading}
            className="inline-flex items-center gap-2 text-xs px-3 py-1.5 rounded-full border border-cyan-500/60 bg-cyan-500/10 text-cyan-300 hover:bg-cyan-500/20 disabled:opacity-50"
          >
            {reportLoading ? (
              <>
                <span className="h-3 w-3 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin" />
                Generating…
              </>
            ) : (
              "Download PDF Report"
            )}
          </button>
          <button
            onClick={() => navigate("/")}
            className="inline-flex gap-2 text-xs px-3 py-1.5 rounded-full border border-slate-700 text-slate-300 hover:bg-slate-800"
          >
            Run another analysis
          </button>
        </div>
        {reportError && (
          <p className="text-xs text-amber-400">{reportError}</p>
        )}
      </section>

      <aside
        className={`soc-card p-6 flex flex-col items-center justify-center relative ${
          riskPercentage >= 70
            ? "glow-red glow-pulse-red"
            : riskPercentage >= 40
              ? "glow-amber"
              : ""
        }`}
      >
        <div className="relative flex flex-col items-center">
          <div className="w-48 h-48">
            <Doughnut data={gaugeData} options={gaugeOptions} />
          </div>
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
            <div className="text-[10px] uppercase tracking-widest text-slate-500 font-medium">
              Risk meter
            </div>
            <div
              className={`text-4xl font-bold ${
                riskPercentage >= 70
                  ? "text-red-400"
                  : riskPercentage >= 40
                    ? "text-amber-400"
                    : "text-emerald-400"
              }`}
            >
              {riskPercentage}%
            </div>
            <div className="text-[11px] text-slate-500 mt-1">
              Combined signal
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
};

export default Results;
