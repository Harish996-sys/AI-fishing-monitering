/**
 * Service worker: receives URL from content script.
 * Optionally auto-checks on page load and updates icon.
 */
const API_BASE = "http://127.0.0.1:8000";

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type === "PAGE_URL" && message.url) {
    checkUrl(message.url)
      .then((data) => sendResponse({ ok: true, data }))
      .catch(() => sendResponse({ ok: false }));
    return true; // async response
  }
});

async function checkUrl(url) {
  const res = await fetch(
    `${API_BASE}/check-url?url=${encodeURIComponent(url)}`
  );
  return res.json();
}
