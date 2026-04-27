# Phishing Threat Monitor — Backend (Explainable AI)

Python FastAPI backend that returns risk scores **and** human-readable reasons in JSON.

## Run locally

```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

API docs: http://127.0.0.1:8000/docs

## Endpoints

| Method | Endpoint          | Description                                  |
|--------|-------------------|----------------------------------------------|
| POST   | `/analyze-email`  | Analyze email body → `risk_score`, `reasons`  |
| POST   | `/analyze-url`    | Analyze URL → `risk_score`, `reasons`         |
| POST   | `/analyze-media`  | Analyze video file → `risk_score`, `reasons`  |
| POST   | `/analyze`        | Unified: email + URL + optional file          |
| POST   | `/report/generate`| Generate PDF report → `download_link`         |
| GET    | `/reports/{file}` | Download generated PDF                        |
| GET    | `/health`         | Health check                                 |

## Response format (JSON)

```json
{
  "risk_score": 65.0,
  "verdict": "phishing",
  "reasons": [
    "Missing HTTPS — connection is unencrypted",
    "Domain age < 30 days (suspicious new registration)",
    "Suspicious keyword 'login' in domain name"
  ]
}
```

### Example reasons

**URL:** Missing HTTPS, Domain age &lt; 30 days, Subdomain trickery, Homograph attack, Suspicious keywords, Risky TLD  

**Email:** Urgency language, Credential harvesting, Brand impersonation  

**Deepfake:** Irregular blink rate, Texture artifacts around mouth, Lip-sync mismatch, Unnatural skin tone
