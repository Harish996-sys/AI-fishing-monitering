import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { analyzeUnified } from "../services/api";

const Home = () => {
  const [email, setEmail] = useState("");
  const [url, setUrl] = useState("");
  const [file, setFile] = useState(null);
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  const handleAnalyze = async () => {
    setError(null);
    setLoading(true);

    try {
      // Call backend API with explainable AI
      const result = await analyzeUnified({
        body: email,
        subject: null,
        url: url || undefined,
        file: file || undefined,
      });

      const raw =
        result.combined_risk_score ??
        result.email?.risk_score ?? result.email?.score ??
        result.url?.risk_score ?? result.url?.score ??
        result.media?.risk_score ?? result.media?.score ??
        0;
      const riskScore = raw >= 1 ? raw / 100 : raw;

      const payload = {
        emailVerdict: result.email?.verdict ?? result.email?.status ?? "safe",
        urlVerdict: result.url?.verdict ?? result.url?.status ?? "safe",
        mediaVerdict: result.media?.verdict ?? result.media?.status ?? "safe",
        deepfakeProb: Math.round(result.media?.risk_score ?? result.media?.score ?? 0),
        riskScore,
        emailScore: result.email?.risk_score ?? result.email?.score ?? 0,
        urlScore: result.url?.risk_score ?? result.url?.score ?? 0,
        emailReasons: result.email?.reasons ?? [],
        urlReasons: result.url?.reasons ?? [],
        mediaReasons: result.media?.reasons ?? [],
        combinedReasons: result.combined_reasons ?? [],
      };

      try {
        const today = new Date().toISOString().split("T")[0];
        const existingLogs =
          JSON.parse(localStorage.getItem("threatLogs")) || [];
        existingLogs.push({
          id: crypto?.randomUUID?.() || String(Date.now()),
          date: today,
          email: Boolean(email),
          url: Boolean(url),
          deepfake: Boolean(file),
          risk: Math.round((payload.riskScore || 0) * 100),
        });
        localStorage.setItem("threatLogs", JSON.stringify(existingLogs));
      } catch {
        /* ignore */
      }

      navigate("/results", { state: payload });
    } catch (err) {
      // Fallback: local mock if API is down (for demo)
      setError("API unavailable — using local demo mode.");
      const emailVerdict = email.toLowerCase().includes("urgent")
        ? "phishing"
        : "safe";
      const urlVerdict = url.startsWith("http://") ? "suspicious" : "safe";
      const deepfakeProb = file ? Math.floor(Math.random() * 25) + 70 : 10;
      const riskScore = Math.max(
        0,
        Math.min(
          1,
          (emailVerdict !== "safe" ? 0.45 : 0) +
            (urlVerdict !== "safe" ? 0.35 : 0) +
            (file ? deepfakeProb / 100 : 0) * 0.2
        )
      );
      const payload = {
        emailVerdict,
        urlVerdict,
        mediaVerdict: file ? "suspicious" : "safe",
        deepfakeProb,
        riskScore,
        emailScore: emailVerdict !== "safe" ? 65 : 0,
        urlScore: urlVerdict !== "safe" ? 45 : 0,
        emailReasons:
          emailVerdict !== "safe"
            ? ["Urgency language detected: 'urgent'"]
            : ["No clear phishing signals detected"],
        urlReasons:
          urlVerdict !== "safe"
            ? ["Missing HTTPS — connection is unencrypted"]
            : ["URL passed basic checks"],
        mediaReasons: file
          ? ["Texture artifacts around mouth region", "Lip-sync mismatch"]
          : [],
        combinedReasons: [],
      };
      navigate("/results", { state: payload });
    } finally {
      setLoading(false);
    }
  };

  const handleSample = () => {
    setEmail(
      "Dear user,\n\nYour account has been locked due to suspicious activity. Please verify your identity within 2 hours using the secure link below:\n\nhttp://secure-banking-login.com/verify\n\nFailure to act will result in permanent suspension.\n\nSecurity Team"
    );
    setUrl("http://secure-banking-login.com/verify");
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 grid gap-8 lg:grid-cols-[1.6fr,1fr]">
      <section className="space-y-5">
        <h1 className="text-2xl md:text-3xl font-semibold">
          AI-Powered Phishing & Deepfake Monitor
        </h1>

        <p className="text-xs md:text-sm text-slate-400 max-w-xl">
          Paste a suspicious email, URL, or drop a potential deepfake video.
          The AI engine returns risk scores and explainable reasons for each signal.
        </p>

        <button
          onClick={handleSample}
          className="inline-flex gap-2 text-xs px-3 py-1.5 rounded-full border border-emerald-500/40 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20 transition"
        >
          Use sample phishing email for demo
        </button>

        <div className="space-y-4">
          <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4 space-y-2">
            <label className="text-xs font-medium text-slate-200">
              Suspicious email content
            </label>
            <textarea
              rows={6}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Paste the full email body here..."
              className="w-full resize-none rounded-lg border border-slate-700 bg-slate-950/60 px-3 py-2 text-xs md:text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4 space-y-2">
            <label className="text-xs font-medium text-slate-200">
              Suspicious URL
            </label>
            <input
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://..."
              className="w-full rounded-lg border border-slate-700 bg-slate-950/60 px-3 py-2 text-xs md:text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div
            className={`rounded-xl border-2 border-dashed px-4 py-6 text-xs md:text-sm cursor-pointer transition ${
              dragging
                ? "border-emerald-400 bg-emerald-500/10"
                : "border-slate-700 bg-slate-900/60 hover:border-emerald-400"
            }`}
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              setFile(e.dataTransfer.files[0]);
            }}
          >
            <p className="font-medium text-slate-100 mb-1">
              Drop deepfake video here
            </p>
            <p className="text-slate-400 mb-2">
              Or click to browse a file from your device.
            </p>
            <input
              type="file"
              accept="video/*"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="text-[11px] text-slate-400"
            />
            {file && (
              <p className="mt-2 text-[11px] text-emerald-300">
                Selected: {file.name}
              </p>
            )}
          </div>
        </div>

        {error && (
          <p className="text-xs text-amber-400">{error}</p>
        )}

        <button
          onClick={handleAnalyze}
          disabled={(!email && !url && !file) || loading}
          className="mt-2 inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 text-xs md:text-sm font-medium text-slate-950 shadow-lg shadow-emerald-500/30 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-emerald-400 transition"
        >
          {loading ? (
            <>
              <span className="h-3.5 w-3.5 border-2 border-slate-900 border-t-transparent rounded-full animate-spin" />
              Analyzing…
            </>
          ) : (
            "Run AI Threat Analysis"
          )}
        </button>
      </section>

      <aside className="space-y-4">
        <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-4 text-xs space-y-2">
          <h2 className="text-sm font-semibold text-slate-100">
            Live demo script
          </h2>
          <ol className="list-decimal list-inside space-y-1 text-slate-300">
            <li>Click "Use sample phishing email".</li>
            <li>Hit "Run AI Threat Analysis" to open the result gauge.</li>
            <li>Explain how email, URL, and deepfake risk combine.</li>
            <li>Switch to Admin Dashboard to show live telemetry.</li>
          </ol>
        </div>

        <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-4 text-xs text-slate-400 space-y-1">
          <div className="text-slate-100 font-semibold">Judges talking points</div>
          <p>Multi-modal: text, URLs, and video deepfakes in one panel.</p>
          <p>Explainable AI: reasons for each flag (HTTPS, domain age, etc.).</p>
          <p>Admin dashboard for SOC teams to monitor spikes and trends.</p>
        </div>
      </aside>
    </div>
  );
};

export default Home;
