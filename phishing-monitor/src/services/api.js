import axios from "axios";

// Backend always on port 8000; override via .env if needed
const API_BASE =
  (import.meta.env.VITE_API_URL || "http://127.0.0.1:8000").replace(/\/$/, "");

const api = axios.create({
  baseURL: API_BASE,
  timeout: 15000,
});

/**
 * Backend can return { status, score, reasons } (GET /check-url) or
 * { verdict, risk_score, reasons } (POST /analyze-url). Normalize to one shape.
 */
function normalizeUrlResponse(data) {
  if (!data) return null;
  return {
    verdict: data.verdict ?? data.status ?? "safe",
    risk_score: data.risk_score ?? data.score ?? 0,
    reasons: Array.isArray(data.reasons) ? data.reasons : [],
  };
}

/**
 * GET http://127.0.0.1:8000/check-url?url=...
 * Backend returns { status, score, reasons }
 */
export async function checkUrl(url) {
  const { data } = await api.get("/check-url", {
    params: { url: url || "" },
  });
  return normalizeUrlResponse(data);
}

/**
 * POST http://127.0.0.1:8000/analyze-url with body { url }
 * Backend may return { status, score, reasons } or { verdict, risk_score, reasons }
 */
export async function analyzeUrl({ url }) {
  const { data } = await api.post("/analyze-url", { url: url || "" });
  return normalizeUrlResponse(data);
}

/**
 * Unified analysis: calls /analyze-email, /analyze-url, /analyze-media.
 * URL data is read from POST /analyze-url or can use GET /check-url; normalized to verdict, risk_score, reasons.
 */
export async function analyzeUnified({ body, subject, url, file }) {
  const results = {
    email: null,
    url: null,
    media: null,
    combined_risk_score: 0,
    combined_reasons: [],
  };
  const weights = { email: 0.4, url: 0.35, media: 0.25 };
  let totalWeight = 0;
  let weightedSum = 0;

  if (body && body.trim()) {
    const { data } = await api.post("/analyze-email", {
      body: body.trim(),
      subject: subject || null,
      sender: null,
    });
    results.email = data;
    weightedSum += (data.risk_score ?? data.score ?? 0) * weights.email;
    totalWeight += weights.email;
    (data.reasons || []).forEach((r) =>
      results.combined_reasons.push(`[Email] ${r}`)
    );
  }

  if (url && url.trim()) {
    const urlData = await analyzeUrl({ url: url.trim() });
    results.url = urlData;
    if (urlData) {
      weightedSum += (urlData.risk_score || 0) * weights.url;
      totalWeight += weights.url;
      (urlData.reasons || []).forEach((r) =>
        results.combined_reasons.push(`[URL] ${r}`)
      );
    }
  }

  if (file) {
    const form = new FormData();
    form.append("file", file);
    const { data } = await api.post("/analyze-media", form, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    results.media = data;
    weightedSum += (data.risk_score ?? data.score ?? 0) * weights.media;
    totalWeight += weights.media;
    (data.reasons || []).forEach((r) =>
      results.combined_reasons.push(`[Media] ${r}`)
    );
  }

  results.combined_risk_score =
    totalWeight > 0 ? Math.round((weightedSum / totalWeight) * 10) / 10 : 0;
  return results;
}

/**
 * Individual endpoints for explainable AI
 */
export async function analyzeEmail({ body, subject, sender }) {
  const { data } = await api.post("/analyze-email", {
    body: body || "",
    subject: subject || null,
    sender: sender || null,
  });
  return data;
}

export async function analyzeMedia(file) {
  const form = new FormData();
  form.append("file", file);
  const { data } = await api.post("/analyze-media", form, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return data;
}

export async function healthCheck() {
  const { data } = await api.get("/health");
  return data;
}

/**
 * Generate Threat Analysis Report PDF.
 * Returns { download_link, filename }
 */
export async function generateReport(payload) {
  const { data } = await api.post("/report/generate", payload);
  return data;
}
