/**
 * Content script: runs on each page.
 * Sends the current URL to the background script for checking.
 * The background can trigger automatic checks on navigation (optional).
 */
(function () {
  const url = window.location.href;
  if (!url || url.startsWith("chrome-") || url.startsWith("edge:")) return;

  // Notify background of current page URL (for optional auto-check)
  chrome.runtime.sendMessage({ type: "PAGE_URL", url }, () => {
    // Ignore response/errors (e.g. if popup handles checks manually)
    if (chrome.runtime.lastError) void 0;
  });
})();
