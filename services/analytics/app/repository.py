"""Read-only SQLite snapshots. No migrations or writes in the analytics process."""
import json
import os
import sqlite3
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
TABLES = ("time_blocks", "tags", "tag_categories", "time_rules", "habits", "habit_tags",
          "habit_logs", "journal_entries", "tasks", "transactions", "transaction_categories",
          "expense_categories", "budgets")


def load_snapshot(filename=None):
    filename = Path(filename or os.environ.get("SECOND_BRAIN_DB", ROOT / "data" / "app.db")).resolve()
    connection = sqlite3.connect(filename.as_uri() + "?mode=ro", uri=True)
    connection.row_factory = sqlite3.Row
    try:
        connection.execute("PRAGMA query_only=ON")
        connection.execute("BEGIN")
        result = {table: [dict(row) for row in connection.execute(f'SELECT * FROM "{table}"')] for table in TABLES}
        result["settings"] = {r["key"]: json.loads(r["value"]) for r in connection.execute("SELECT * FROM settings")}
        for table, columns in {"habits": ["schedule_days"], "journal_entries": ["sections"]}.items():
            for row in result[table]:
                for column in columns:
                    row[column] = json.loads(row[column])
        return result
    finally:
        connection.close()
