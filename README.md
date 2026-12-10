# ECHO - The Adaptive Nightmare

ECHO is a Three.js horror-game prototype with player tracking, a FastAPI backend, and a Random Forest player-profile classifier.

## Run

Frontend:

```powershell
cd frontend
npm install
npm run dev
```

Backend:

```powershell
cd backend
python -m pip install -r requirements.txt
python -c "from app.ml.train import train; print(train())"
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

Open `http://localhost:5173`.

## Controls

- `WASD` / arrow keys: move
- Mouse: look
- `Shift`: sprint
- `C` / `Ctrl`: crouch
- `E`: interact or leave hiding
- `I`: inventory
- `P`: pause
- `F`: flashlight
- `Esc`: release pointer lock
- If pointer lock is unavailable, use WASD and click-drag to move and look.

## Implementation Review

| Phase | Status | Evidence |
|---|---|---|
| 1 Core Foundation | Implemented | Vite/TypeScript, Three.js scene, pointer lock, HUD, fog, flashlight, collision |
| 2 Player Mechanics | Implemented | Movement, stamina, crouch, hiding, health, pickups and interaction |
| 3 Game Environment | Prototype implemented | Traversable security, storage and generator side rooms, corridor obstacles, weak/flickering and emergency lighting |
| 4 Enemy AI | Implemented prototype FSM | Stalker, Hunter and Mimic patrol/detection/chase/search/attack behaviors |
| 5 Gameplay Systems | Implemented prototype | Inventory, card-locked Security Room, fuse-and-key generator puzzle, objectives, win/lose and restart |
| 6 Behavior Tracking | Implemented | Movement, sprint, hiding, distance, damage, resource and sound events in snapshots |
| 7 Machine Learning | Implemented prototype | Synthetic balanced dataset, Random Forest training and evaluation |
| 8 Adaptive Director | Implemented | Local profiles and bounded enemy-speed adaptation; backend profile endpoint |
| 9 Backend | Implemented | FastAPI, SQLite, session, behavior, profile and adaptation APIs |
| 10 Integration | Implemented fallback | 12-second snapshots, backend override and local default when API is unavailable |
| 11 Testing | Automated core + live-play pending | Frontend build and backend API tests pass; real-player gameplay and performance matrix remain |
| 12 Presentation | Partial | README and runnable demo; add final screenshots, demo video and slides |

## Frontend Completion

The runnable frontend now includes:

- Pointer-lock movement, sprint, crouch, stamina recovery and footstep audio.
- Hiding, health damage feedback, medical-kit use and timed battery-powered flashlight.
- Security and exit doors with access requirements.
- Detailed reinforced door frames and access panels, storage shelving and crates, a drawer cabinet, and a powered generator console.
- Industrial corridor wall panels, exposed service conduits, marked room thresholds, illuminated sector signs, and a specimen-analysis bench.
- Physical room layouts with open side entrances, a card-locked security-room door and collision that updates when it opens.
- Security-room computer information and a visible Generator Fuse pickup; collect it before the Storage-room Generator Key to restore power.
- Searchable drawer, item pickups and proximity prompts.
- Facility events for lighting pulses, false footsteps and lost-signal feedback.
- Three distinct enemy FSM behaviors with player collision, horizontal-range attacks, hiding suppression and bounded adaptive speed.
- Room-name HUD, threat meter, low-health vignette and mission briefing.
- Persistent mouse sensitivity and field-of-view settings in the pause menu.

## Validation

```powershell
cd frontend
npm run build

cd ../backend
python -m pytest -q
```

Current validation:

- Frontend production build passes.
- Backend API session, behavior, profile, adaptation and end-session tests pass.
- Hiding suppresses enemy chase state and enemy adaptations remain bounded to 0.85–1.25 speed.
- Synthetic Random Forest holdout accuracy: 1.00.
- Real-user ML evaluation and final presentation assets are not yet complete.

## Machine Learning Evaluation

The initial Random Forest uses 600 synthetic samples and a 25% stratified holdout set. The current run reports 1.00 accuracy and 1.00 macro-F1. This is not evidence from real players; the synthetic model is a pipeline baseline and must be retrained using real test sessions before final claims.

## Known Limitations

- The environment has three connected side rooms but remains a compact prototype rather than a fully textured facility.
- Enemy navigation uses direct movement and obstacle checks rather than a navigation mesh.
- The Mimic, doors and spatial audio are simplified prototypes.
- Synthetic ML metrics do not measure real-player classification quality.

