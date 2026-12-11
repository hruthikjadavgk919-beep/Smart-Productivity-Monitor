import sqlite3
from datetime import date, timedelta
from pathlib import Path

DATABASE_PATH = Path(__file__).with_name("usage.db")


def get_connection():
    connection = sqlite3.connect(DATABASE_PATH, timeout=10)
    connection.row_factory = sqlite3.Row
    return connection


def initialize():
    """Create the usage table if it does not already exist."""
    with get_connection() as connection:
        connection.execute("""
            CREATE TABLE IF NOT EXISTS usage (
                usage_date TEXT NOT NULL,
                app TEXT NOT NULL,
                seconds INTEGER NOT NULL DEFAULT 0,
                PRIMARY KEY (usage_date, app)
            )
        """)
        connection.commit()


def add_usage(app_name, seconds=1):
    """Add elapsed seconds to an application's total for today."""
    if not app_name or seconds <= 0:
        return

    today = date.today().isoformat()
    with get_connection() as connection:
        connection.execute("""
            INSERT INTO usage (usage_date, app, seconds)
            VALUES (?, ?, ?)
            ON CONFLICT(usage_date, app)
            DO UPDATE SET seconds = seconds + excluded.seconds
        """, (today, app_name.lower(), int(seconds)))
        connection.commit()


def get_today():
    today = date.today().isoformat()
    with get_connection() as connection:
        rows = connection.execute("""
            SELECT app, seconds
            FROM usage
            WHERE usage_date = ?
            ORDER BY seconds DESC
        """, (today,)).fetchall()

    return [
        {"app": row["app"], "seconds": row["seconds"]}
        for row in rows
    ]


def get_weekly():
    """Return the last seven calendar days, including days with no activity."""
    today = date.today()
    start = today - timedelta(days=6)

    with get_connection() as connection:
        rows = connection.execute("""
            SELECT usage_date, app, seconds
            FROM usage
            WHERE usage_date >= ? AND usage_date <= ?
            ORDER BY usage_date ASC, seconds DESC
        """, (start.isoformat(), today.isoformat())).fetchall()

    grouped = {}
    for row in rows:
        grouped.setdefault(row["usage_date"], []).append({
            "app": row["app"],
            "seconds": row["seconds"],
        })

    result = []
    for offset in range(7):
        day = start + timedelta(days=offset)
        day_key = day.isoformat()
        result.append({
            "date": day_key,
            "label": day.strftime("%a"),
            "records": grouped.get(day_key, []),
        })
    return result
