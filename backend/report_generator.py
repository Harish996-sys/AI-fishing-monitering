"""
Threat Analysis Report PDF Generator
Uses ReportLab to produce a professional PDF with scores, risk meter, and recommendations.
"""
from datetime import datetime, timezone
from pathlib import Path
from typing import Optional
import os
import uuid

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch
from reportlab.platypus import (
    SimpleDocTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle,
    Image,
)
from reportlab.lib.enums import TA_CENTER, TA_LEFT

# Directory to save generated reports
REPORTS_DIR = Path(__file__).resolve().parent / "reports"
REPORTS_DIR.mkdir(exist_ok=True)


def _get_recommendations(risk_level: str) -> list[str]:
    """Return security recommendations based on risk level."""
    if risk_level == "critical" or risk_level == "high":
        return [
            "Do not click any links or open attachments in the analyzed content.",
            "Verify the sender through a separate channel (e.g., official website, phone) before trusting the message.",
            "Report the incident to your security team or IT department.",
            "Enable multi-factor authentication (MFA) on all critical accounts.",
            "Consider blocking the domain at the email gateway.",
        ]
    if risk_level == "medium":
        return [
            "Exercise caution—do not enter credentials or sensitive data until verified.",
            "Hover over links to verify the destination URL before clicking.",
            "Forward suspicious emails to your security team for review.",
            "Ensure your antivirus and email filtering are up to date.",
        ]
    # low / safe
    return [
        "Continue to follow standard security hygiene.",
        "Be cautious of unexpected or unusual requests even from known senders.",
        "Keep software and security tools updated.",
    ]


def generate_threat_report(
    email_score: float = 0,
    url_score: float = 0,
    deepfake_score: float = 0,
    final_risk_percent: float = 0,
    email_verdict: str = "safe",
    url_verdict: str = "safe",
    media_verdict: str = "safe",
    reasons: Optional[list[str]] = None,
    logo_path: Optional[str] = None,
    base_url: str = "http://127.0.0.1:8000",
) -> tuple[str, str]:
    """
    Generate a Threat Analysis Report PDF.

    Returns:
        (file_path, download_link)
    """
    reasons = reasons or []
    date_str = datetime.now(timezone.utc).strftime("%B %d, %Y at %H:%M UTC")

    # Risk level for recommendations
    if final_risk_percent >= 75:
        risk_level = "critical"
    elif final_risk_percent >= 50:
        risk_level = "high"
    elif final_risk_percent >= 25:
        risk_level = "medium"
    else:
        risk_level = "low"

    filename = f"threat-report-{datetime.now(timezone.utc).strftime('%Y%m%d')}-{uuid.uuid4().hex[:8]}.pdf"
    filepath = REPORTS_DIR / filename

    doc = SimpleDocTemplate(
        str(filepath),
        pagesize=A4,
        rightMargin=0.75 * inch,
        leftMargin=0.75 * inch,
        topMargin=0.75 * inch,
        bottomMargin=0.75 * inch,
    )
    styles = getSampleStyleSheet()
    story = []

    # --- Header with logo ---
    if logo_path and os.path.isfile(logo_path):
        try:
            img = Image(logo_path, width=1.5 * inch, height=0.5 * inch)
            img.hAlign = "CENTER"
            story.append(img)
        except Exception:
            pass

    title_style = ParagraphStyle(
        name="ReportTitle",
        parent=styles["Heading1"],
        fontSize=18,
        spaceAfter=6,
        alignment=TA_CENTER,
    )
    story.append(Paragraph("Threat Analysis Report", title_style))

    subtitle_style = ParagraphStyle(
        name="Subtitle",
        parent=styles["Normal"],
        fontSize=10,
        textColor=colors.grey,
        alignment=TA_CENTER,
        spaceAfter=20,
    )
    story.append(Paragraph("AI-Powered Phishing Threat Monitor", subtitle_style))
    story.append(Paragraph(f"Analysis Date: {date_str}", subtitle_style))
    story.append(Spacer(1, 0.3 * inch))

    # --- Individual scores table ---
    story.append(Paragraph("Individual Risk Scores", styles["Heading2"]))
    story.append(Spacer(1, 0.15 * inch))

    scores_data = [
        ["Channel", "Score (0–100)", "Verdict"],
        ["Email", str(round(email_score, 1)), email_verdict],
        ["URL", str(round(url_score, 1)), url_verdict],
        ["Deepfake / Media", str(round(deepfake_score, 1)), media_verdict],
    ]
    t = Table(scores_data, colWidths=[2 * inch, 1.5 * inch, 2.5 * inch])
    t.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#1e293b")),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("ALIGN", (0, 0), (-1, -1), "CENTER"),
                ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                ("FONTSIZE", (0, 0), (-1, 0), 10),
                ("BOTTOMPADDING", (0, 0), (-1, 0), 10),
                ("TOPPADDING", (0, 0), (-1, 0), 10),
                ("BACKGROUND", (0, 1), (-1, -1), colors.HexColor("#f8fafc")),
                ("GRID", (0, 0), (-1, -1), 0.5, colors.grey),
                ("FONTSIZE", (0, 1), (-1, -1), 10),
            ]
        )
    )
    story.append(t)
    story.append(Spacer(1, 0.4 * inch))

    # --- Final risk meter ---
    story.append(Paragraph("Final Risk Meter", styles["Heading2"]))
    story.append(Spacer(1, 0.15 * inch))

    risk_color = (
        colors.HexColor("#ef4444")
        if final_risk_percent >= 70
        else colors.HexColor("#f97316")
        if final_risk_percent >= 40
        else colors.HexColor("#22c55e")
    )
    risk_style = ParagraphStyle(
        name="RiskValue",
        parent=styles["Normal"],
        fontSize=28,
        textColor=risk_color,
        alignment=TA_CENTER,
    )
    story.append(Paragraph(f"{round(final_risk_percent)}%", risk_style))
    story.append(
        Paragraph(
            f"Overall threat level: {risk_level.upper()}",
            ParagraphStyle(
                name="RiskLabel",
                parent=styles["Normal"],
                fontSize=11,
                alignment=TA_CENTER,
                spaceAfter=20,
            ),
        )
    )
    story.append(Spacer(1, 0.3 * inch))

    # --- Key findings (reasons) ---
    if reasons:
        story.append(Paragraph("Key Findings", styles["Heading2"]))
        story.append(Spacer(1, 0.15 * inch))
        for r in reasons[:15]:  # Limit to 15
            story.append(
                Paragraph(
                    f"• {r}",
                    ParagraphStyle(
                        name="Reason",
                        parent=styles["Normal"],
                        fontSize=9,
                        leftIndent=10,
                        spaceAfter=4,
                    ),
                )
            )
        story.append(Spacer(1, 0.3 * inch))

    # --- Security recommendations ---
    story.append(Paragraph("Security Recommendations", styles["Heading2"]))
    story.append(Spacer(1, 0.15 * inch))

    recs = _get_recommendations(risk_level)
    for rec in recs:
        story.append(
            Paragraph(
                f"• {rec}",
                ParagraphStyle(
                    name="Rec",
                    parent=styles["Normal"],
                    fontSize=10,
                    leftIndent=10,
                    spaceAfter=6,
                ),
            )
        )

    doc.build(story)

    download_link = f"{base_url.rstrip('/')}/reports/{filename}"
    return str(filepath), download_link


if __name__ == "__main__":
    # Standalone test: generate a sample report
    filepath, link = generate_threat_report(
        email_score=65,
        url_score=45,
        deepfake_score=0,
        final_risk_percent=55,
        email_verdict="phishing",
        url_verdict="suspicious",
        media_verdict="safe",
        reasons=[
            "[Email] Urgency language detected: 'urgent'",
            "[Email] Credential harvesting signal: 'verify'",
            "[URL] Missing HTTPS — connection is unencrypted",
            "[URL] Suspicious keyword 'login' in domain name",
        ],
    )
    print(f"Report saved to: {filepath}")
    print(f"Download link: {link}")
