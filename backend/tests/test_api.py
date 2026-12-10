from fastapi.testclient import TestClient

from app.main import app


client = TestClient(app)


def test_session_profile_and_adaptation_flow():
    start = client.post("/api/session/start")
    assert start.status_code == 200
    session_id = start.json()["session_id"]

    behavior = client.post(
        "/api/player/behavior",
        json={
            "session_id": session_id,
            "behavior": {
                "movementSpeed": 3.2,
                "sprintFrequency": 0.42,
                "hidingDuration": 2,
                "explorationRate": 220,
                "resourceConsumption": 2,
                "damageTaken": 18,
                "timeSpent": 60,
                "soundEvents": 6,
            },
        },
    )
    assert behavior.status_code == 200
    assert behavior.json()["profile"] in {
        "Explorer",
        "Aggressive",
        "Cautious",
        "Resource-Conservative",
    }

    profile = client.get("/api/player/profile", params={"session_id": session_id})
    assert profile.status_code == 200

    adaptation = client.get("/api/game/adaptation", params={"session_id": session_id})
    assert adaptation.status_code == 200


def test_unknown_session_is_rejected():
    response = client.post(
        "/api/player/behavior",
        json={
            "session_id": "missing-session",
            "behavior": {
                "movementSpeed": 1,
                "sprintFrequency": 0,
                "hidingDuration": 0,
                "explorationRate": 0,
                "resourceConsumption": 0,
                "damageTaken": 0,
                "timeSpent": 0,
                "soundEvents": 0,
            },
        },
    )
    assert response.status_code == 404


def test_session_end_updates_existing_session():
    start = client.post("/api/session/start")
    session_id = start.json()["session_id"]

    response = client.post("/api/session/end", params={"session_id": session_id})
    assert response.status_code == 200
    assert response.json() == {"ended": True}


def test_adaptation_is_valid_json():
    start = client.post("/api/session/start")
    session_id = start.json()["session_id"]

    client.post(
        "/api/player/behavior",
        json={
            "session_id": session_id,
            "behavior": {
                "movementSpeed": 3,
                "sprintFrequency": 0.5,
                "hidingDuration": 1,
                "explorationRate": 150,
                "resourceConsumption": 2,
                "damageTaken": 10,
                "timeSpent": 40,
                "soundEvents": 5,
            },
        },
    )

    adaptation = client.get(
        "/api/game/adaptation",
        params={"session_id": session_id},
    )
    assert adaptation.status_code == 200
    decision = adaptation.json()["decision"]
    assert isinstance(decision, dict)
    assert "enemy_speed" in decision


def test_health_endpoint():
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"
    assert response.json()["database"] == "connected"


def test_negative_behavior_is_rejected():
    start = client.post("/api/session/start")
    session_id = start.json()["session_id"]
    response = client.post(
        "/api/player/behavior",
        json={
            "session_id": session_id,
            "behavior": {
                "movementSpeed": -1,
                "sprintFrequency": 0,
                "hidingDuration": 0,
                "explorationRate": 0,
                "resourceConsumption": 0,
                "damageTaken": 0,
                "timeSpent": 0,
                "soundEvents": 0,
            },
        },
    )
    assert response.status_code == 422


def test_session_summary_and_idempotent_end():
    start = client.post("/api/session/start")
    session_id = start.json()["session_id"]

    summary = client.get(f"/api/session/{session_id}")
    assert summary.status_code == 200
    assert summary.json()["session_id"] == session_id

    first_end = client.post("/api/session/end", params={"session_id": session_id})
    second_end = client.post("/api/session/end", params={"session_id": session_id})
    assert first_end.status_code == 200
    assert second_end.status_code == 200

    behavior = client.post(
        "/api/player/behavior",
        json={
            "session_id": session_id,
            "behavior": {
                "movementSpeed": 1,
                "sprintFrequency": 0,
                "hidingDuration": 0,
                "explorationRate": 1,
                "resourceConsumption": 0,
                "damageTaken": 0,
                "timeSpent": 10,
                "soundEvents": 0,
            },
        },
    )
    assert behavior.status_code == 409
