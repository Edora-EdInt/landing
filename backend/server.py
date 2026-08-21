import os
from datetime import datetime, timezone
from typing import Optional, Annotated
from pathlib import Path

from fastapi import FastAPI, APIRouter
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, BeforeValidator, Field
from motor.motor_asyncio import AsyncIOMotorClient
from dotenv import load_dotenv

ROOT = Path(__file__).parent
load_dotenv(ROOT / ".env")

MONGO_URL = os.environ["MONGO_URL"]
DB_NAME = os.environ["DB_NAME"]

client = AsyncIOMotorClient(MONGO_URL)
db = client[DB_NAME]

app = FastAPI(title="Edora API")
api = APIRouter(prefix="/api")

PyObjectId = Annotated[str, BeforeValidator(str)]


class PilotApplicationIn(BaseModel):
    name: str
    school: str
    board: Optional[str] = ""
    email: str
    message: Optional[str] = ""


class PilotApplication(BaseModel):
    id: Optional[PyObjectId] = Field(default=None, alias="_id")
    name: str
    school: str
    board: str = ""
    email: str
    message: str = ""
    created_at: str


@api.get("/")
async def health():
    return {"status": "ok", "service": "edora"}


@api.post("/pilot-applications")
async def create_pilot_application(payload: PilotApplicationIn):
    doc = payload.model_dump()
    doc["created_at"] = datetime.now(timezone.utc).isoformat()
    result = await db.pilot_applications.insert_one(doc)
    return {"id": str(result.inserted_id), "status": "received"}


@api.get("/pilot-applications")
async def list_pilot_applications():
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
