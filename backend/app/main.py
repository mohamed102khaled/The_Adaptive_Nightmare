from contextlib import asynccontextmanager
from datetime import UTC, datetime
import json
import uuid

from app.adaptation.director import build_adaptation
from app.database import connect, initialize_database
from app.ml.predict import predict_profile

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, ConfigDict, Field


class Behavior(BaseModel):
    model_config = ConfigDict(extra="forbid", allow_inf_nan=False)

    movementSpeed: float = Field(ge=0)
    sprintFrequency: float = Field(ge=0, le=1)
    hidingDuration: float = Field(ge=0)
    explorationRate: float = Field(ge=0)
    resourceConsumption: float = Field(ge=0)
    damageTaken: float = Field(ge=0)
    timeSpent: float = Field(ge=0)
    soundEvents: float = Field(ge=0)


class BehaviorRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    session_id: str
    behavior: Behavior


@asynccontextmanager
async def lifespan(_: FastAPI):
    initialize_database()
    yield


app = FastAPI(title="ECHO Adaptive Backend", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def require_session(session_id: str):
    with connect() as connection:
        row = connection.execute(
            "SELECT id, ended_at FROM sessions WHERE id = ?",
            (session_id,),
        ).fetchone()
    if row is None:
        raise HTTPException(status_code=404, detail="Session not found")
    if row["ended_at"] is not None:
        raise HTTPException(status_code=409, detail="Session has ended")
    return row


@app.get("/api/health")
def health():
    initialize_database()
    with connect() as connection:
        session_count = connection.execute(
            "SELECT COUNT(*) AS count FROM sessions"
        ).fetchone()["count"]
    return {
        "status": "ok",
        "database": "connected",
        "sessions": session_count,
    }


@app.post("/api/session/start")
def start_session():
    session_id = str(uuid.uuid4())
    with connect() as connection:
        connection.execute(
            "INSERT INTO sessions (id, started_at) VALUES (?, ?)",
            (session_id, datetime.now(UTC).isoformat()),
        )
    return {"session_id": session_id}


@app.post("/api/player/behavior")
def receive_behavior(request: BehaviorRequest):
    behavior = request.behavior
    require_session(request.session_id)
    with connect() as connection:
        connection.execute(
            """
            INSERT INTO player_behavior (
                session_id, recorded_at, movement_speed, sprint_frequency,
                hiding_duration, exploration_rate, resource_consumption,
                damage_taken, time_spent, sound_events
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                request.session_id,
                datetime.now(UTC).isoformat(),
                behavior.movementSpeed,
                behavior.sprintFrequency,
                behavior.hidingDuration,
                behavior.explorationRate,
                behavior.resourceConsumption,
                behavior.damageTaken,
                behavior.timeSpent,
                behavior.soundEvents,
            ),
        )

    profile, confidence = predict_profile({
        "movement_speed": behavior.movementSpeed,
        "sprint_frequency": behavior.sprintFrequency,
        "hiding_duration": behavior.hidingDuration,
        "exploration_rate": behavior.explorationRate,
        "resource_consumption": behavior.resourceConsumption,
        "damage_taken": behavior.damageTaken,
        "time_spent": behavior.timeSpent,
        "sound_events": behavior.soundEvents,
    })

    valid_profiles = {
        "Explorer",
        "Aggressive",
        "Cautious",
        "Resource-Conservative",
    }
    if profile not in valid_profiles:
        raise HTTPException(status_code=500, detail="Model returned an unknown profile")
    decision = build_adaptation(profile)

    with connect() as connection:
        connection.execute(
            "INSERT INTO player_profiles (session_id, profile, confidence, recorded_at) VALUES (?, ?, ?, ?)",
            (request.session_id, profile, confidence, datetime.now(UTC).isoformat()),
        )
        connection.execute(
            "INSERT INTO adaptation_events (session_id, decision, recorded_at) VALUES (?, ?, ?)",
            (request.session_id, json.dumps(decision), datetime.now(UTC).isoformat()),
        )

    return {"profile": profile, "confidence": confidence, "decision": decision}


@app.get("/api/player/profile")
def get_latest_profile(session_id: str):
    require_session(session_id)
    with connect() as connection:
        row = connection.execute(
            """
            SELECT profile, confidence
            FROM player_profiles
            WHERE session_id = ?
            ORDER BY id DESC
            LIMIT 1
            """,
            (session_id,),
        ).fetchone()
    if row is None:
        raise HTTPException(status_code=404, detail="Profile not found")
    return {"profile": row["profile"], "confidence": row["confidence"]}


@app.get("/api/game/adaptation")
def get_latest_adaptation(session_id: str):
    require_session(session_id)
    with connect() as connection:
        row = connection.execute(
            """
            SELECT decision
            FROM adaptation_events
            WHERE session_id = ?
            ORDER BY id DESC
            LIMIT 1
            """,
            (session_id,),
        ).fetchone()
    if row is None:
        raise HTTPException(status_code=404, detail="Adaptation not found")
    return {"decision": json.loads(row["decision"])}


@app.get("/api/session/{session_id}")
def get_session_summary(session_id: str):
    with connect() as connection:
        session = connection.execute(
            "SELECT id, started_at, ended_at FROM sessions WHERE id = ?",
            (session_id,),
        ).fetchone()
        if session is None:
            raise HTTPException(status_code=404, detail="Session not found")
        behavior_count = connection.execute(
            "SELECT COUNT(*) AS count FROM player_behavior WHERE session_id = ?",
            (session_id,),
        ).fetchone()["count"]
        profile_count = connection.execute(
            "SELECT COUNT(*) AS count FROM player_profiles WHERE session_id = ?",
            (session_id,),
        ).fetchone()["count"]
    return {
        "session_id": session["id"],
        "started_at": session["started_at"],
        "ended_at": session["ended_at"],
        "behavior_snapshots": behavior_count,
        "profile_updates": profile_count,
    }


@app.post("/api/session/end")
def end_session(session_id: str):
    with connect() as connection:
        existing = connection.execute(
            "SELECT ended_at FROM sessions WHERE id = ?",
            (session_id,),
        ).fetchone()
        if existing is None:
            raise HTTPException(status_code=404, detail="Session not found")
        if existing["ended_at"] is not None:
            return {"ended": True}
        result = connection.execute(
            "UPDATE sessions SET ended_at = ? WHERE id = ?",
            (datetime.now(UTC).isoformat(), session_id),
        )
        if result.rowcount == 0:
            raise HTTPException(status_code=500, detail="Failed to end session")
    return {"ended": True}
