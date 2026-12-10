import sqlite3
from pathlib import Path


DATABASE = Path(__file__).resolve().parent.parent / "echo.db"


def connect():
    connection = sqlite3.connect(DATABASE)
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys = ON")
    return connection


def initialize_database():
    with connect() as connection:
        connection.executescript(
            """
            CREATE TABLE IF NOT EXISTS sessions (
                id TEXT PRIMARY KEY,
                started_at TEXT NOT NULL,
                ended_at TEXT
            );
            CREATE TABLE IF NOT EXISTS player_behavior (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                session_id TEXT NOT NULL,
                recorded_at TEXT NOT NULL,
                movement_speed REAL NOT NULL,
                sprint_frequency REAL NOT NULL,
                hiding_duration REAL NOT NULL,
                exploration_rate REAL NOT NULL,
                resource_consumption REAL NOT NULL,
                damage_taken REAL NOT NULL,
                time_spent REAL NOT NULL,
                sound_events REAL NOT NULL,
                FOREIGN KEY(session_id) REFERENCES sessions(id)
            );
            CREATE TABLE IF NOT EXISTS player_profiles (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                session_id TEXT NOT NULL,
                profile TEXT NOT NULL,
                confidence REAL NOT NULL,
                recorded_at TEXT NOT NULL,
                FOREIGN KEY(session_id) REFERENCES sessions(id)
            );
            CREATE TABLE IF NOT EXISTS adaptation_events (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                session_id TEXT NOT NULL,
                decision TEXT NOT NULL,
                recorded_at TEXT NOT NULL,
                FOREIGN KEY(session_id) REFERENCES sessions(id)
            );
            CREATE INDEX IF NOT EXISTS idx_behavior_session
                ON player_behavior(session_id);
            CREATE INDEX IF NOT EXISTS idx_profiles_session
                ON player_profiles(session_id);
            CREATE INDEX IF NOT EXISTS idx_adaptation_session
                ON adaptation_events(session_id);
            """
        )
