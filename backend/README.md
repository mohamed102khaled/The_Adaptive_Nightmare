# ECHO Backend

Start the API:

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload
```

The API runs at `http://127.0.0.1:8000` and persists sessions in `echo.db`.

Train the Random Forest:

```powershell
python -c "from app.ml.train import train; print(train())"
```

API routes:

- `POST /api/session/start`
- `POST /api/player/behavior`
- `GET /api/player/profile?session_id=<id>`
- `GET /api/game/adaptation?session_id=<id>`
- `POST /api/session/end?session_id=<id>`
- `GET /api/health`
- `GET /api/session/<id>`

## Validation

- Behavior values are range-validated by Pydantic.
- Unknown or ended sessions return structured HTTP errors.
- Session end is idempotent.
- The SQLite database path is resolved relative to the backend package.
