import pickle
import random
from pathlib import Path

from app.ml.predict import reload_model

from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import accuracy_score, classification_report
from sklearn.model_selection import train_test_split


PROFILES = ["Explorer", "Aggressive", "Cautious", "Resource-Conservative"]
MODEL_PATH = Path(__file__).with_name("model.pkl")


def synthetic_sample(profile: str) -> list[float]:
    if profile == "Explorer":
        values = [random.uniform(1.5, 3.2), random.uniform(0.05, 0.25), random.uniform(0, 5), random.uniform(180, 500), random.uniform(2, 5), random.uniform(0, 25), random.uniform(120, 300), random.uniform(1, 8)]
    elif profile == "Aggressive":
        values = [random.uniform(2.5, 4.5), random.uniform(0.30, 0.75), random.uniform(0, 3), random.uniform(100, 350), random.uniform(2, 6), random.uniform(25, 90), random.uniform(90, 260), random.uniform(5, 20)]
    elif profile == "Cautious":
        values = [random.uniform(0.8, 2), random.uniform(0, 0.12), random.uniform(15, 60), random.uniform(80, 300), random.uniform(1, 3), random.uniform(0, 20), random.uniform(180, 400), random.uniform(0, 5)]
    else:
        values = [random.uniform(1, 2.8), random.uniform(0.05, 0.25), random.uniform(3, 20), random.uniform(100, 280), random.uniform(0, 1), random.uniform(0, 30), random.uniform(150, 350), random.uniform(0, 4)]
    return values


def train() -> dict:
    random.seed(42)
    samples = []
    labels = []
    for profile in PROFILES:
        for _ in range(150):
            samples.append(synthetic_sample(profile))
            labels.append(profile)

    train_x, test_x, train_y, test_y = train_test_split(
        samples, labels, test_size=0.25, random_state=42, stratify=labels
    )
    model = RandomForestClassifier(n_estimators=100, random_state=42, max_depth=10)
    model.fit(train_x, train_y)
    predictions = model.predict(test_x)

    with MODEL_PATH.open("wb") as model_file:
        pickle.dump(model, model_file)
    reload_model()

    return {
        "accuracy": accuracy_score(test_y, predictions),
        "report": classification_report(test_y, predictions, zero_division=0),
        "model": str(MODEL_PATH),
    }


if __name__ == "__main__":
    print(train())
