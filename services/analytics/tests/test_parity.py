import json
from pathlib import Path
from app.aggregate import aggregate_period, stamp


def test_golden_days_weeks_months():
    root = Path(__file__).resolve().parents[3]
    sample = json.loads((root / "Inputs" / "sample-data.json").read_text(encoding="utf-8"))
    expected = json.loads((root / "Inputs" / "expected-stats.json").read_text(encoding="utf-8"))
    blocks = [{**b, "tag_id": b["tag_ids"][0]} for b in sample["time_blocks"]]
    result = aggregate_period(blocks, sample["tags"], sample["tag_categories"], sample["settings"]["sleep_tag_id"],
                              *expected["meta"]["window"], stamp(sample["meta"]["reference_now"]))
    for key in ["days", "weeks", "months"]:
        assert result[key] == expected[key]
