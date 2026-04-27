const API_BASE = "http://127.0.0.1:8000";

document.addEventListener("DOMContentLoaded", async () => {
  const urlDisplay = document.getElementById("url-display");
  const checkBtn = document.getElementById("check-btn");
  const resultEl = document.getElementById("result");

  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const currentUrl = tab?.url || "";
  urlDisplay.textContent = currentUrl || "No URL";

  checkBtn.addEventListener("click", async () => {
    if (!currentUrl) {
      resultEl.innerHTML = '<div class="error">Cannot read this page URL</div>';
      return;
    }
    checkBtn.disabled = true;
    resultEl.innerHTML = '<div class="result loading">Checking…</div>';

    try {
      const res = await fetch(
        `${API_BASE}/check-url?url=${encodeURIComponent(currentUrl)}`
      );
      const data = await res.json();
      const status = (data.status || "safe").toLowerCase();
      const isSuspicious = ["suspicious", "phishing", "malicious"].includes(status);

      // Red badge when suspicious, clear when safe
      if (isSuspicious) {
        chrome.action.setBadgeBackgroundColor({ color: "#ef4444" });
        chrome.action.setBadgeText({ text: "!" });
      } else {
        chrome.action.setBadgeText({ text: "" });
      }

      // Show result
      const cls = isSuspicious ? "suspicious" : "safe";
      let html = `<div class="result ${cls}">
        <span class="status">${status}</span>
        <div class="score">Score: ${data.score ?? 0}/100</div>`;
      if (data.reasons?.length) {
        html += "<ul>" + data.reasons.map((r) => `<li>${r}</li>`).join("") + "</ul>";
      }
      html += "</div>";
      resultEl.innerHTML = html;
    } catch (err) {
      resultEl.innerHTML = `<div class="error">API error. Is the backend running at ${API_BASE}?</div>`;
      chrome.action.setBadgeText({ text: "" });
    } finally {
      checkBtn.disabled = false;
    }
  });
});
