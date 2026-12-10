import pickle
from functools import lru_cache
from pathlib import Path


FEATURE_NAMES = [
    "movement_speed",
    "sprint_frequency",
    "hiding_duration",
    "exploration_rate",
    "resource_consumption",
    "damage_taken",
    "time_spent",
    "sound_events",
]

MODEL_PATH = Path(__file__).with_name("model.pkl")


def predict_profile(features: dict[str, float]) -> tuple[str, float]:
    model = load_model()
    if model is None:
        profile = (
            "Aggressive" if features["sprint_frequency"] > 0.28
            else "Cautious" if features["hiding_duration"] > 12
            else "Resource-Conservative" if features["resource_consumption"] <= 1
            else "Explorer"
        )
        confidence = min(0.95, 0.55 + features["sprint_frequency"] * 0.25)
        return profile, confidence

    values = [[features[name] for name in FEATURE_NAMES]]
    profile = str(model.predict(values)[0])
    probabilities = model.predict_proba(values)[0]
    confidence = float(max(probabilities))
    return profile, confidence


@lru_cache(maxsize=1)
def load_model():
    if not MODEL_PATH.exists():
        return None
    try:
        with MODEL_PATH.open("rb") as model_file:
            return pickle.load(model_file)
    except (OSError, pickle.UnpicklingError, EOFError):
        return None


def reload_model():
    load_model.cache_clear()
