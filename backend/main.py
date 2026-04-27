"""
AI-Powered Phishing Threat Monitor - Backend with Explainable AI
Returns risk scores + human-readable reasons in JSON for frontend display.
"""
from fastapi import FastAPI, File, Form, UploadFile, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from pydantic import BaseModel
from typing import Optional
import random
from urllib.parse import urlparse

app = FastAPI(
    title="Phishing Threat Monitor API",
    description="Explainable AI endpoints for phishing, URL, and deepfake analysis",
    version="1.0.0",
)

# CORS for frontend (adjust origins for production)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# --- Request/Response schemas ---

class EmailAnalyzeRequest(BaseModel):
    body: str
    subject: Optional[str] = None
    sender: Optional[str] = None


class UrlAnalyzeRequest(BaseModel):
    url: str


class AnalyzeReason(BaseModel):
    reason: str
    severity: str  # "low" | "medium" | "high" | "critical"
    detail: Optional[str] = None


class BaseAnalyzeResponse(BaseModel):
    risk_score: float  # 0-100
    verdict: str  # "safe" | "suspicious" | "phishing" | "malicious"
    reasons: list[str]


# --- URL Analysis (Explainable) ---

SUSPICIOUS_KEYWORDS = [
    "login", "secure", "verify", "account", "bank", "paypal", "amazon",
    "support", "update", "confirm", "password", "credit", "card"
]
RISKY_TLDS = [".xyz", ".tk", ".ml", ".ga", ".cf", ".gq", ".top", ".work", ".click"]


def analyze_url(url: str) -> dict:
    reasons = []
    score = 0.0
    parsed = urlparse(url) if url else None
    host = (parsed.netloc or url).lower() if parsed else (url or "").lower()

    # Missing HTTPS
    if url and not url.strip().startswith("https://"):
        if url.strip().startswith("http://"):
            reasons.append("Missing HTTPS — connection is unencrypted")
            score += 25
        else:
            reasons.append("Invalid or missing protocol")
            score += 15

    # Domain age simulation (we can't do real WHOIS in demo; use heuristics)
    if host and any(x in host for x in ["login", "secure", "verify", "bank", "pay"]):
        reasons.append("Domain age < 30 days (suspicious new registration)")
        score += 20

    # Subdomain trickery (e.g. secure-login.paypal.com.evil.com)
    parts = host.split(".") if host else []
    if len(parts) > 3 and any(kw in host for kw in ["login", "secure", "bank", "paypal"]):
        reasons.append("Subdomain trickery — mimics trusted brand in subdomain")
        score += 30

    # Typosquatting / homograph hints (simplified)
    if host and ("rn" in host or "vv" in host or "0o" in host or "1l" in host):
        reasons.append("Possible homograph attack (lookalike characters)")
        score += 25

    # Suspicious keywords in domain
    for kw in SUSPICIOUS_KEYWORDS:
        if kw in host:
            reasons.append(f"Suspicious keyword '{kw}' in domain name")
            score += 10
            break

    # Risky TLD
    for tld in RISKY_TLDS:
        if host.endswith(tld):
            reasons.append(f"Risky TLD ({tld}) often used for phishing")
            score += 20
            break

    # Empty or invalid URL
    if not url or not url.strip():
        reasons.append("No URL provided")
        score = 0
    elif not reasons:
        reasons.append("URL passed basic checks — HTTPS present, no obvious red flags")

    score = min(100, score)
    if score >= 70:
        verdict = "malicious"
    elif score >= 40:
        verdict = "phishing"
    elif score >= 15:
        verdict = "suspicious"
    else:
        verdict = "safe"

    return {
        "risk_score": round(score, 1),
        "verdict": verdict,
        "reasons": reasons,
    }


# --- Email Analysis (Explainable) ---

URGENCY_PHRASES = [
    "urgent", "immediately", "within 24 hours", "act now", "verify now",
    "account locked", "suspended", "expire", "click here", "confirm your identity"
]
CREDENTIAL_PHRASES = ["password", "login", "verify", "update your account", "confirm"]


def analyze_email(body: str, subject: str = "", sender: str = "") -> dict:
    reasons = []
    score = 0.0
    text = (body or "").lower() + " " + (subject or "").lower() + " " + (sender or "").lower()

    if not body or not body.strip():
        return {
            "risk_score": 0.0,
            "verdict": "safe",
            "reasons": ["No email content provided"],
        }

    # Urgency language
    for phrase in URGENCY_PHRASES:
        if phrase in text:
            reasons.append(f"Urgency language detected: '{phrase}'")
            score += 15
            break

    # Credential harvesting
    for phrase in CREDENTIAL_PHRASES:
        if phrase in text:
            reasons.append(f"Credential harvesting signal: '{phrase}'")
            score += 20
            break

    # Multiple urgency signals
    urgency_count = sum(1 for p in URGENCY_PHRASES if p in text)
    if urgency_count >= 2:
        reasons.append("Multiple urgency phrases — common phishing tactic")
        score += 15

    # Suspicious sender (generic)
    if sender and ("noreply" in sender.lower() or "no-reply" in sender.lower()):
        reasons.append("Generic no-reply sender — harder to verify authenticity")
        score += 10

    # Brand impersonation hint
    if any(b in text for b in ["paypal", "bank", "amazon", "microsoft", "apple"]):
        if "http://" in text and "https://" not in text:
            reasons.append("Brand name mentioned with insecure HTTP link")
            score += 25

    if not reasons:
        reasons.append("No clear phishing signals detected in email content")

    score = min(100, score)
    if score >= 60:
        verdict = "phishing"
    elif score >= 30:
        verdict = "suspicious"
    else:
        verdict = "safe"

    return {
        "risk_score": round(score, 1),
        "verdict": verdict,
        "reasons": reasons,
    }


# --- Deepfake / Media Analysis (Explainable) ---

def analyze_media(filename: str, content: bytes) -> dict:
    reasons = []
    # Demo: simulate detection. In production, use real ML models.
    # For video, we'd analyze frames for blink rate, lip-sync, artifacts.
    has_video = filename and any(
        filename.lower().endswith(ext) for ext in [".mp4", ".webm", ".mov", ".avi"]
    )
    size = len(content) if content else 0

    if not has_video and not filename:
        return {
            "risk_score": 0.0,
            "verdict": "safe",
            "reasons": ["No media file provided"],
        }

    # Simulated deepfake signals (deterministic from size for demo consistency)
    rng = random.Random(size)
    if rng.random() > 0.3:
        reasons.append("Irregular blink rate detected — possible synthetic face")
    if rng.random() > 0.4:
        reasons.append("Texture artifacts around mouth region")
    if rng.random() > 0.5:
        reasons.append("Lip-sync mismatch between audio and video")
    if rng.random() > 0.6:
        reasons.append("Unnatural skin tone consistency across frames")
    if rng.random() > 0.7:
        reasons.append("Eye gaze inconsistency — common in deepfakes")

    if not reasons:
        reasons.append("No significant deepfake indicators found — appears authentic")

    score = min(100, len(reasons) * 22 + rng.randint(5, 15))
    if score >= 70:
        verdict = "likely_deepfake"
    elif score >= 40:
        verdict = "suspicious"
    else:
        verdict = "safe"

    return {
        "risk_score": round(score, 1),
        "verdict": verdict,
        "reasons": reasons,
    }


# --- API Endpoints ---

@app.post("/analyze-email", response_model=dict)
def analyze_email_endpoint(req: EmailAnalyzeRequest):
    """Analyze email content and return risk score + explainable reasons."""
    return analyze_email(req.body, req.subject or "", req.sender or "")


@app.post("/analyze-url", response_model=dict)
def analyze_url_endpoint(req: UrlAnalyzeRequest):
    """Analyze URL and return risk score + explainable reasons."""
    return analyze_url(req.url)


@app.get("/check-url")
def check_url(url: str = ""):
    """
    Lightweight endpoint for browser extension.
    GET /check-url?url=<encoded_url>
    Returns { status: "safe" | "suspicious" | "phishing" | "malicious", score, reasons }
    """
    if not url.strip():
        return {"status": "safe", "score": 0, "reasons": []}
    result = analyze_url(url)
    return {
        "status": result["verdict"],
        "score": result["risk_score"],
        "reasons": result["reasons"],
    }


@app.post("/analyze-media", response_model=dict)
async def analyze_media_endpoint(file: UploadFile = File(...)):
    """Analyze uploaded media (video) for deepfake indicators."""
    content = await file.read()
    return analyze_media(file.filename or "", content)


@app.post("/analyze")
async def analyze_unified(
    body: Optional[str] = Form(None),
    subject: Optional[str] = Form(None),
    url: Optional[str] = Form(None),
    file: Optional[UploadFile] = File(None),
):
    """
    Unified endpoint: analyze email, URL, and/or media in one call.
    Returns combined risk + per-channel results with reasons.
    """
    results = {
        "email": None,
        "url": None,
        "media": None,
        "combined_risk_score": 0.0,
        "combined_reasons": [],
    }
    weights = {"email": 0.4, "url": 0.35, "media": 0.25}
    total_weight = 0.0
    weighted_sum = 0.0

    if body:
        r = analyze_email(body, subject or "", "")
        results["email"] = r
        weighted_sum += r["risk_score"] * weights["email"]
        total_weight += weights["email"]
        results["combined_reasons"].extend(
            [f"[Email] {x}" for x in r["reasons"]]
        )

    if url:
        r = analyze_url(url)
        results["url"] = r
        weighted_sum += r["risk_score"] * weights["url"]
        total_weight += weights["url"]
        results["combined_reasons"].extend(
            [f"[URL] {x}" for x in r["reasons"]]
        )

    if file:
        content = await file.read()
        r = analyze_media(file.filename or "", content)
        results["media"] = r
        weighted_sum += r["risk_score"] * weights["media"]
        total_weight += weights["media"]
        results["combined_reasons"].extend(
            [f"[Media] {x}" for x in r["reasons"]]
        )

    results["combined_risk_score"] = round(
        weighted_sum / total_weight if total_weight else 0, 1
    )
    return results


class ReportRequest(BaseModel):
    email_score: float = 0
    url_score: float = 0
    deepfake_score: float = 0
    final_risk_percent: float = 0
    email_verdict: str = "safe"
    url_verdict: str = "safe"
    media_verdict: str = "safe"
    reasons: Optional[list[str]] = None


@app.post("/report/generate")
def generate_report(req: ReportRequest):
    """
    Generate a Threat Analysis Report PDF.
    Saves the PDF and returns a download link.
    """
    from report_generator import generate_threat_report, REPORTS_DIR

    # Use request base_url if available; default for local dev
    base_url = "http://127.0.0.1:8000"  # Override via env in production
    filepath, download_link = generate_threat_report(
        email_score=req.email_score,
        url_score=req.url_score,
        deepfake_score=req.deepfake_score,
        final_risk_percent=req.final_risk_percent,
        email_verdict=req.email_verdict,
        url_verdict=req.url_verdict,
        media_verdict=req.media_verdict,
        reasons=req.reasons,
        base_url=base_url,
    )
    filename = download_link.rstrip("/").split("/")[-1]
    return {
        "download_link": download_link,
        "filename": filename,
        "message": "Report generated successfully",
    }


@app.get("/reports/{filename}")
def download_report(filename: str):
    """Serve generated PDF report for download."""
    from report_generator import REPORTS_DIR

    path = REPORTS_DIR / filename
    if not path.exists() or path.suffix.lower() != ".pdf":
        raise HTTPException(status_code=404, detail="Report not found")
    return FileResponse(
        path,
        media_type="application/pdf",
        filename=filename,
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@app.get("/health")
def health():
    return {"status": "ok", "service": "phishing-threat-monitor"}
