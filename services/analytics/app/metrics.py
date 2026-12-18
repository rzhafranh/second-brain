from datetime import date, datetime, time, timedelta
from math import sqrt
from zoneinfo import ZoneInfo
from app.aggregate import aggregate, aggregate_period, clip, stamp, minutes


def text_filled(value):
    if isinstance(value, str):
        return bool(value.strip())
    if isinstance(value, list):
        return any(text_filled(item.get('text', '') if isinstance(item, dict) else item) for item in value)
    return False


def bounds(day, tz):
    start = datetime.combine(date.fromisoformat(day), time(), ZoneInfo(tz))
    end = datetime.combine(date.fromisoformat(day) + timedelta(days=1), time(), ZoneInfo(tz))
    return start.astimezone(ZoneInfo("UTC")), end.astimezone(ZoneInfo("UTC"))


class Metrics:
    def __init__(self, data, start, end, now, tz):
        self.data, self.start, self.end, self.now, self.tz = data, start, end, now, tz
        self.settings = data["settings"]
        self.week_start = self.settings.get("week_start", 0)
        self.result = aggregate_period(data["time_blocks"], data["tags"], data["tag_categories"],
                                       self.settings.get("sleep_tag_id"), start, end, now, tz,
                                       self.week_start, self.settings.get("waste_counts_untracked", False))
        self.days = self.result["days"]

    def previous(self):
        length = max(0, (date.fromisoformat(self.end) - date.fromisoformat(self.start)).days + 1)
        end = date.fromisoformat(self.start) - timedelta(days=1)
        return Metrics(self.data, (end - timedelta(days=length - 1)).isoformat(), end.isoformat(), self.now, self.tz)

    def total(self):
        if not self.days:
            return {**dict.fromkeys(["tracked_min", "untracked_min", "productive_min", "wasted_min", "sleep_min"], 0), "utilization": None, "tag_min": {}, "category_min": {}}
        a, _ = bounds(min(self.days), self.tz)
        _, b = bounds(max(self.days), self.tz)
        return aggregate(self.data["time_blocks"], self.data["tags"], self.data["tag_categories"], self.settings.get("sleep_tag_id"), a, b, self.settings.get("waste_counts_untracked", False))

    def heatmap(self, tag_ids=None):
        cells = [[0 for _ in range(24)] for _ in range(7)]
        for day in self.days:
            start, end = bounds(day, self.tz)
            for block in clip(self.data["time_blocks"], start, end):
                if block["layer"] != "actual" or (tag_ids is not None and block["tag_id"] not in tag_ids):
                    continue
                cursor, stop = stamp(block["start_at"]), stamp(block["end_at"])
                while cursor < stop:
                    local = cursor.astimezone(ZoneInfo(self.tz))
                    # Advance on the UTC timeline so repeated/skipped DST hours remain correct.
                    boundary = min(stop, cursor + timedelta(minutes=60 - local.minute, seconds=-local.second, microseconds=-local.microsecond))
                    cells[local.weekday()][local.hour] += (boundary - cursor).total_seconds() / 60
                    cursor = boundary
        return cells

    def utilization(self):
        cats = {c["id"] for c in self.data["tag_categories"] if c["kind"] == "wasted"}
        tags = [t for t in self.data["tags"] if t["category_id"] in cats]
        top = []
        total = self.total()
        for tag in tags:
            cells = self.heatmap({tag["id"]})
            weekday, hour = max(((d, h) for d in range(7) for h in range(24)), key=lambda pair: cells[pair[0]][pair[1]])
            top.append({"tag_id": tag["id"], "name": tag["name"], "minutes": total["tag_min"].get(tag["name"], 0), "weekday": weekday, "hour": hour})
        return {**total, "top_time_sinks": sorted(top, key=lambda t: -t["minutes"])}

    def rules(self):
        output = []
        for rule in self.data["time_rules"]:
            if not rule.get("active", True):
                continue
            source = "tag_min" if rule["subject_type"] == "tag" else "category_min"
            items = self.data["tags"] if source == "tag_min" else self.data["tag_categories"]
            subject = next(t["name"] for t in items if t["id"] == rule["subject_id"])
            groups = {d: [d] for d in self.days} if rule["period"] == "day" else {}
            if rule["period"] == "week":
                for d in self.days:
                    day = date.fromisoformat(d)
                    week = (day - timedelta(days=(day.weekday() - self.week_start) % 7)).isoformat()
                    groups.setdefault(week, []).append(d)
                groups = {k: v for k, v in groups.items() if len(v) == 7}
            results = {}
            for key, days in groups.items():
                amount = sum(self.days[d][source].get(subject, 0) for d in days)
                results[key] = {"minutes": amount, "met": amount >= rule["minutes"] if rule["rule"] == "at_least" else amount <= rule["minutes"], "diff_min": amount - rule["minutes"]}
            output.append({"rule_id": rule["id"], "subject": subject, "rule": rule["rule"], "target_min": rule["minutes"], "period": rule["period"], "results": results, "periods_met": sum(r["met"] for r in results.values())})
        return output

    def habits(self, day):
        start, end = bounds(day, self.tz)
        blocks = [b for b in clip(self.data["time_blocks"], start, end) if b["layer"] == "actual"]
        result = []
        for habit in self.data["habits"]:
            if habit.get("archived_at") or date.fromisoformat(day).weekday() not in habit["schedule_days"]:
                continue
            log = next((l for l in self.data["habit_logs"] if l["habit_id"] == habit["id"] and l["date"] == day and l["source"] == "manual"), None)
            linked = {l["tag_id"] for l in self.data["habit_tags"] if l["habit_id"] == habit["id"]}
            tomorrow_plan = habit.get("builtin") == "tomorrow_plan" or (habit["type"] == "check" and habit["name"].replace("’", "'").lower() == "tomorrow's scheduling")
            if habit.get("builtin") == "journal" or tomorrow_plan or (habit["type"] == "duration" and linked):
                log = None
            value = sum(minutes(b) for b in blocks if b["tag_id"] in linked) if habit["type"] == "duration" else 0
            filled = any(j["date"] == day and not j.get("deleted_at") and (j.get("mood") or text_filled(j.get("title")) or text_filled(j.get("body_md")) or any(text_filled(v) for v in j.get("sections", {}).values())) for j in self.data["journal_entries"])
            completed = filled if habit.get("builtin") == "journal" else False
            if tomorrow_plan:
                next_day = (date.fromisoformat(day) + timedelta(days=1)).isoformat()
                next_start, next_end = bounds(next_day, self.tz)
                completed = any(b["layer"] == "plan" for b in clip(self.data["time_blocks"], next_start, next_end))
            if log:
                value = log.get("value") or 0
                completed = bool(log.get("completed"))
            if habit["type"] != "check":
                completed = value >= (habit["target_value"] if habit["target_value"] is not None else float('inf'))
            result.append({"habit_id": habit["id"], "value": value, "completed": completed, "source": "manual" if log else "auto"})
        return {"rows": result, "done": sum(r["completed"] for r in result), "total": len(result), "progress": sum(r["completed"] for r in result) / len(result) if result else None}

    def series(self):
        output = {}
        scores = self.settings.get("mood_scores", {})
        sleep = self.settings.get("sleep_tag_id")
        for day, stats in self.days.items():
            journal = next((j for j in self.data["journal_entries"] if j["date"] == day and not j.get("deleted_at")), None)
            # Sleep attributed to the morning: previous noon to this noon.
            noon = datetime.combine(date.fromisoformat(day), time(12), ZoneInfo(self.tz)).astimezone(ZoneInfo("UTC"))
            prev_noon = datetime.combine(date.fromisoformat(day) - timedelta(days=1), time(12), ZoneInfo(self.tz)).astimezone(ZoneInfo("UTC"))
            night = sum(minutes(b) for b in clip(self.data["time_blocks"], prev_noon, noon) if b["layer"] == "actual" and b["tag_id"] == sleep)
            output[day] = {"mood": scores.get(journal["mood"]) if journal else None, "sleep_prev_night": night, "productive_min": stats["productive_min"], "habit_progress": self.habits(day)["progress"], "expenses": sum(t["amount_idr"] for t in self.data["transactions"] if t["date"] == day and t["flow"] == "outcome" and not t.get("deleted_at")), "tasks_done": sum(1 for t in self.data["tasks"] if t.get("completed_at") and not t.get("deleted_at") and stamp(t["completed_at"]).astimezone(ZoneInfo(self.tz)).date().isoformat() == day)}
            output[day].update({f'tag:{t["id"]}': stats["tag_min"].get(t["name"], 0) for t in self.data["tags"]})
            output[day].update({f'category:{c["id"]}': stats["category_min"].get(c["name"], 0) for c in self.data["tag_categories"]})
        return output


def pearson(xs, ys):
    a, b = sum(xs) / len(xs), sum(ys) / len(ys)
    denom = sqrt(sum((x-a)**2 for x in xs) * sum((y-b)**2 for y in ys))
    return round(sum((x-a)*(y-b) for x, y in zip(xs, ys)) / denom, 4) if denom else None


def ranks(values):
    return [sum(i + 1 for i, v in enumerate(sorted(values)) if v == x) / values.count(x) for x in values]


def correlation(series, x, y):
    points = [{"date": d, "x": r[x], "y": r[y]} for d, r in series.items() if r.get(x) is not None and r.get(y) is not None]
    xs, ys = [p["x"] for p in points], [p["y"] for p in points]
    enough = len(points) >= 7
    return {"x": x, "y": y, "n": len(points), "sufficient": enough, "r_pearson": pearson(xs, ys) if enough else None, "r_spearman": pearson(ranks(xs), ranks(ys)) if enough else None, "points": points if enough else [], "note": "Korelasi bukan sebab-akibat."}
