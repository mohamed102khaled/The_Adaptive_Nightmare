from typing import Literal


PlayerProfile = Literal[
    "Explorer",
    "Aggressive",
    "Cautious",
    "Resource-Conservative",
]


def build_adaptation(profile: PlayerProfile) -> dict[str, float | str]:
    if profile == "Aggressive":
        return {
            "enemy_speed": 1.12,
            "event_cooldown": 0.85,
            "resource_multiplier": 1.0,
            "description": "Fast movement draws stronger, bounded pursuit.",
        }
    if profile == "Cautious":
        return {
            "enemy_speed": 1.0,
            "event_cooldown": 0.80,
            "resource_multiplier": 1.10,
            "description": "Deceptive sounds add gradual pressure.",
        }
    if profile == "Resource-Conservative":
        return {
            "enemy_speed": 0.95,
            "event_cooldown": 1.0,
            "resource_multiplier": 1.15,
            "description": "Resources are balanced while threats remain controlled.",
        }
    return {
        "enemy_speed": 1.05,
        "event_cooldown": 0.90,
        "resource_multiplier": 1.0,
        "description": "Environmental anomalies expand across explored rooms.",
    }
