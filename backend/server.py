import os
from datetime import datetime, timezone, timedelta
from typing import Optional, Annotated
from pathlib import Path
import asyncio
import logging

from dotenv import load_dotenv

ROOT = Path(__file__).parent
load_dotenv(ROOT / ".env")

import jwt
import bcrypt
import resend
from fastapi import FastAPI, APIRouter, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, BeforeValidator, Field, EmailStr, field_validator
from motor.motor_asyncio import AsyncIOMotorClient

logger = logging.getLogger("edora")

MONGO_URL = os.environ["MONGO_URL"]
DB_NAME = os.environ["DB_NAME"]
JWT_SECRET = os.environ["JWT_SECRET"]
ADMIN_EMAIL = os.environ["ADMIN_EMAIL"].lower()
ADMIN_PASSWORD = os.environ["ADMIN_PASSWORD"]
RESEND_API_KEY = os.environ.get("RESEND_API_KEY", "")
SENDER_EMAIL = os.environ.get("SENDER_EMAIL", "onboarding@resend.dev")
NOTIFY_EMAIL = os.environ.get("NOTIFY_EMAIL", "")

JWT_ALGORITHM = "HS256"
resend.api_key = RESEND_API_KEY

client = AsyncIOMotorClient(MONGO_URL)
db = client[DB_NAME]

app = FastAPI(title="Edora API")
api = APIRouter(prefix="/api")

PyObjectId = Annotated[str, BeforeValidator(str)]


# ---------------------------------------------------------------- models
class PilotApplicationIn(BaseModel):
    name: str
    school: str
    board: Optional[str] = ""
    email: EmailStr
    message: Optional[str] = ""

    @field_validator("name", "school")
    @classmethod
    def not_blank(cls, v: str) -> str:
        v = (v or "").strip()
        if not v:
            raise ValueError("This field is required")
        return v


class PilotApplication(BaseModel):
    id: Optional[PyObjectId] = Field(default=None, alias="_id")
    name: str
    school: str
    board: str = ""
    email: str
    message: str = ""
    created_at: str


class LoginIn(BaseModel):
    email: str
    password: str


# ---------------------------------------------------------------- auth helpers
def verify_password(plain: str, hashed: str) -> bool:
    return bcrypt.checkpw(plain.encode("utf-8"), hashed.encode("utf-8"))


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def create_access_token(email: str) -> str:
    payload = {
        "sub": email,
        "role": "admin",
        "type": "access",
        "exp": datetime.now(timezone.utc) + timedelta(hours=12),
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)


def require_admin(request: Request) -> dict:
    auth_header = request.headers.get("Authorization", "")
    token = auth_header[7:] if auth_header.startswith("Bearer ") else None
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Session expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")
    if payload.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Forbidden")
    return payload


# ---------------------------------------------------------------- email
def _send_notification_email(application: dict) -> None:
    if not RESEND_API_KEY or not NOTIFY_EMAIL:
        return
    rows = "".join(
        f'<tr><td style="padding:4px 12px 4px 0;color:#6B6B68;font-family:monospace;'
        f'font-size:12px;text-transform:uppercase;vertical-align:top;">{k}</td>'
        f'<td style="padding:4px 0;color:#1A1A1A;">{application.get(k) or "—"}</td></tr>'
        for k in ["name", "school", "board", "email", "message"]
    )
    html = (
        '<div style="font-family:Arial,sans-serif;color:#1A1A1A;">'
        '<h2 style="font-weight:600;">New Edora pilot application</h2>'
        f'<table style="border-collapse:collapse;">{rows}</table>'
        f'<p style="color:#6B6B68;font-size:12px;margin-top:16px;">Received {application.get("created_at")}</p>'
        "</div>"
    )
    try:
        resend.Emails.send({
            "from": SENDER_EMAIL,
            "to": [NOTIFY_EMAIL],
            "subject": f"New pilot application — {application.get('school')}",
            "html": html,
        })
    except Exception as e:
        logger.error(f"Resend notification failed: {e}")


# ---------------------------------------------------------------- routes
@api.get("/")
async def health():
    return {"status": "ok", "service": "edora"}


@api.post("/auth/login")
async def login(payload: LoginIn):
    email_ok = payload.email.strip().lower() == ADMIN_EMAIL
    password_ok = verify_password(payload.password, _admin_hash)
    if not (email_ok and password_ok):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    return {"token": create_access_token(ADMIN_EMAIL), "email": ADMIN_EMAIL}


@api.post("/pilot-applications")
async def create_pilot_application(payload: PilotApplicationIn):
    doc = payload.model_dump()
    doc["created_at"] = datetime.now(timezone.utc).isoformat()
    result = await db.pilot_applications.insert_one(doc)
    doc["_id"] = str(result.inserted_id)
    asyncio.create_task(asyncio.to_thread(_send_notification_email, dict(doc)))
    return {"id": doc["_id"], "status": "received"}


@api.get("/pilot-applications")
async def list_pilot_applications(request: Request):
    require_admin(request)
    docs = await db.pilot_applications.find().sort("created_at", -1).to_list(2000)
    apps = [PilotApplication.model_validate(d).model_dump() for d in docs]
    return {"count": len(apps), "applications": apps}


app.include_router(api)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# admin password hash held in memory (single admin, no user collection needed)
_admin_hash = hash_password(ADMIN_PASSWORD)
