import os
import base64
import time
import random
from typing import List, Optional, Callable, Any
from email.message import EmailMessage

from google.oauth2.credentials import Credentials
from google_auth_oauthlib.flow import InstalledAppFlow
from google.auth.transport.requests import Request
from googleapiclient.discovery import build
from googleapiclient.errors import HttpError

# SCOPES control what access your app requests from Gmail.
# - For reading unread emails (snippets), use:
#   "https://www.googleapis.com/auth/gmail.readonly"
# - For sending emails, use:
#   "https://www.googleapis.com/auth/gmail.send"
# You can combine them into a single list so one token grants both permissions.
# If you only need one capability, include only that scope to follow least-privilege.
SCOPES = [
    "https://www.googleapis.com/auth/gmail.readonly",
    "https://www.googleapis.com/auth/gmail.send",
]


def get_gmail_service(
    credentials_path: str = "credentials.json",
    token_path: str = "token.json",
    scopes: Optional[List[str]] = None,
):
    """
    Initialize and return an authenticated Gmail API service using OAuth2.
    - Reads credentials.json (OAuth client) and persists token.json (user token).
    - Automatically refreshes the token when expired.
    """
    scopes = scopes or SCOPES

    creds = None
    if os.path.exists(token_path):
        creds = Credentials.from_authorized_user_file(token_path, scopes)

    if not creds or not creds.valid:
        if creds and creds.expired and creds.refresh_token:
            # Refresh existing token silently
            creds.refresh(Request())
        else:
            # Launch browser to complete OAuth; saves token.json locally
            flow = InstalledAppFlow.from_client_secrets_file(credentials_path, scopes)
            creds = flow.run_local_server(port=0)

        # Persist credentials for future runs
        with open(token_path, "w", encoding="utf-8") as token_file:
            token_file.write(creds.to_json())

    service = build("gmail", "v1", credentials=creds)
    return service


def _execute_with_retry(
    func: Callable[[], Any],
    max_retries: int = 5,
    base_delay: float = 1.0,
    backoff_factor: float = 2.0,
    jitter: float = 0.3,
):
    """
    Execute an API call with exponential backoff to handle rate limits.
    Retries on 429 (Too Many Requests) or 403 with rate-limit reasons.
    Raises the last exception if retries are exhausted.
    """
    attempt = 0
    while True:
        try:
            return func()
        except HttpError as e:
            status = getattr(e, "status_code", None)
            if status is None and hasattr(e, "resp") and hasattr(e.resp, "status"):
                status = e.resp.status

            # Known rate-limit statuses
            if status in (429, 403):
                # Backoff then retry
                if attempt >= max_retries:
                    raise
                sleep_for = base_delay * (backoff_factor**attempt) + random.uniform(0, jitter)
                time.sleep(sleep_for)
                attempt += 1
                continue
            # Other errors: surface immediately
            raise
        except Exception:
            # Non-HTTP errors: surface immediately
            raise


def list_unread_snippets(service, max_results: int = 10) -> List[str]:
    """
    Return snippets of the last `max_results` unread emails.
    """
    def _list_messages():
        return (
            service.users()
            .messages()
            .list(userId="me", q="is:unread", maxResults=max_results)
            .execute()
        )

    data = _execute_with_retry(_list_messages)
    message_ids = [m["id"] for m in data.get("messages", [])]
    if not message_ids:
        return []

    snippets: List[str] = []
    for mid in message_ids:
        def _get_message():
            return (
                service.users()
                .messages()
                .get(userId="me", id=mid, format="full")
                .execute()
            )

        msg = _execute_with_retry(_get_message)
        snippets.append(msg.get("snippet", ""))

    return snippets


def send_plain_text_email(
    service,
    sender_email: str,
    to_email: str,
    subject: str,
    body_text: str,
) -> str:
    """
    Send a plain-text email using Gmail API.
    Returns the Gmail message ID of the sent email.
    """
    message = EmailMessage()
    message["To"] = to_email
    message["From"] = sender_email
    message["Subject"] = subject
    message.set_content(body_text)

    # Gmail expects the MIME message in base64url-encoded form in 'raw'
    raw_bytes = message.as_bytes()
    raw_b64 = base64.urlsafe_b64encode(raw_bytes).decode("utf-8")
    body = {"raw": raw_b64}

    def _send():
        return service.users().messages().send(userId="me", body=body).execute()

    result = _execute_with_retry(_send)
    return result.get("id", "")


if __name__ == "__main__":
    # Example usage:
    # 1) Place your OAuth client file as "credentials.json" beside this script.
    # 2) On first run, the browser will open for consent. A local "token.json"
    #    will be created and reused later for persistent access.
    # 3) Adjust SCOPES at the top to include only the permissions you need.
    #
    # Reading examples:
    # scopes = ["https://www.googleapis.com/auth/gmail.readonly"]
    # Sending examples:
    # scopes = ["https://www.googleapis.com/auth/gmail.send"]
    # Both:
    # scopes = [
    #     "https://www.googleapis.com/auth/gmail.readonly",
    #     "https://www.googleapis.com/auth/gmail.send",
    # ]
    #
    # NOTE: Keep credentials.json and token.json out of version control.
    # Add them to .gitignore to avoid committing secrets.
    service = get_gmail_service()

    # List last 10 unread snippets
    try:
        snippets = list_unread_snippets(service, max_results=10)
        print("Unread snippets:")
        for i, s in enumerate(snippets, start=1):
            print(f"{i}. {s}")
    except HttpError as e:
        print(f"Error listing unread emails: {e}")

    # Send an email (uncomment to use)
    # try:
    #     msg_id = send_plain_text_email(
    #         service,
    #         sender_email="your_email@example.com",
    #         to_email="recipient@example.com",
    #         subject="Hello from Gmail API",
    #         body_text="This is a plain-text email sent via Gmail API.",
    #     )
    #     print(f"Sent message ID: {msg_id}")
    # except HttpError as e:
    #     print(f"Error sending email: {e}")

