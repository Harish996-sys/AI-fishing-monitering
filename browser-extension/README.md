# Phishing Threat Monitor — Chrome Extension

Manifest V3 extension that checks the current tab's URL against your Phishing Detection API.

## Files

| File | Purpose |
|------|---------|
| `manifest.json` | Extension config (MV3) |
| `popup.html` | Popup UI when you click the icon |
| `popup.js` | Gets tab URL, calls API, shows result, sets red badge |
| `content.js` | Runs on pages; sends URL to background (for future auto-check) |
| `background.js` | Service worker; handles messages from content script |
| `icons/` | Extension icons (run `python create-icons.py` if missing) |

## Setup

1. **Create icons** (if not present):
   ```bash
   cd browser-extension
   python create-icons.py
   ```

2. **Start your backend**:
   ```bash
   cd backend
   uvicorn main:app --reload --port 8000
   ```

3. **Load the extension in Chrome**:
   - Open `chrome://extensions/`
   - Enable "Developer mode"
   - Click "Load unpacked"
   - Select the `browser-extension` folder

4. **Use it**: Visit any page, click the extension icon, then "Check this page". If the API returns `suspicious`, `phishing`, or `malicious`, a red badge (!) appears on the icon.

## API Endpoint

The extension calls:

```
GET http://127.0.0.1:8000/check-url?url=<encoded_url>
```

Response: `{ "status": "safe"|"suspicious"|"phishing"|"malicious", "score": 0-100, "reasons": [] }`

## Custom Icons

Replace `icons/icon16.png` and `icons/icon48.png` with your own 16×16 and 48×48 PNG files.
