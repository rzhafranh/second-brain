"""Pure time calculations shared by all analytics endpoints."""
from datetime import datetime, date, time, timedelta
from zoneinfo import ZoneInfo


def stamp(value):
    return datetime.fromisoformat(value.replace("Z", "+00:00"))


def minutes(block):
    return (stamp(block["end_at"]) - stamp(block["start_at"])).total_seconds() / 60


def overlaps(a, b):
    return stamp(a["start_at"]) < stamp(b["end_at"]) and stamp(b["start_at"]) < stamp(a["end_at"])


def clip(blocks, start, end):
    result = []
    for block in blocks:
        s, e = max(stamp(block["start_at"]), start), min(stamp(block["end_at"]), end)
        if e > s:
            result.append({**block, "start_at": s.isoformat(), "end_at": e.isoformat()})
    return result


def plan_vs_actual(blocks, tags, categories):
    plans = [b for b in blocks if b["layer"] == "plan"]
    actuals = [b for b in blocks if b["layer"] == "actual"]
    cats = {c["id"]: c for c in categories}
    per_tag, per_category, lateness = {}, {}, []
    with_status = success = good_plan = good_matched = 0
    for tag in tags:
        ps = [p for p in plans if p["tag_id"] == tag["id"]]
        if not ps:
            continue
        cat = cats[tag["category_id"]]
        matched = [a for a in actuals if a["tag_id"] == tag["id"] and any(overlaps(a, p) for p in ps)]
        plan, actual = sum(map(minutes, ps)), sum(map(minutes, matched))
        polarity = "good" if cat["kind"] == "productive" else "bad" if cat["kind"] == "wasted" else "neutral"
        per_tag[tag["name"]] = {"plan_min": plan, "actual_matched_min": actual, "pct": round(actual / plan, 4), "diff_min": actual - plan, "polarity": polarity}
        metric = per_category.setdefault(cat["name"], {"plan_min": 0, "actual_matched_min": 0, "pct": 0, "diff_min": 0, "kind": cat["kind"]})
        metric["plan_min"] += plan
        metric["actual_matched_min"] += actual
        metric["diff_min"] += actual - plan
        metric["pct"] = round(metric["actual_matched_min"] / metric["plan_min"], 4)
        if polarity == "good":
            good_plan += plan
            good_matched += actual
        for p in ps:
            matches = [a for a in actuals if a["tag_id"] == tag["id"] and overlaps(a, p)]
            if matches:
                lateness.append((min(stamp(a["start_at"]) for a in matches) - stamp(p["start_at"])).total_seconds() / 60)
            if polarity != "neutral":
                with_status += 1
                amount = sum(map(minutes, matches))
                success += int(amount >= minutes(p) if polarity == "good" else amount <= minutes(p))
    return {"per_tag": per_tag, "per_category": per_category, "blocks_with_status": with_status, "blocks_success": success,
            "pct_blocks_success": round(success / with_status, 4) if with_status else None,
            "avg_start_lateness_min": round(sum(lateness) / len(lateness), 1) if lateness else None,
            "daily_score": round(good_matched / good_plan, 4) if good_plan else None}


def aggregate(blocks, tags, categories, sleep_tag, start, end, waste_counts_untracked=False):
    tag_map = {t["id"]: t for t in tags}
    cats = {c["id"]: c for c in categories}
    result = dict.fromkeys(["tracked_min", "untracked_min", "productive_min", "wasted_min", "sleep_min"], 0)
    result.update({"utilization": None, "tag_min": {}, "category_min": {}})
    for block in clip(blocks, start, end):
        if block["layer"] != "actual":
            continue
        tag = tag_map[block["tag_id"]]
        cat = cats[tag["category_id"]]
        amount = minutes(block)
        result["tracked_min"] += amount
        result["tag_min"][tag["name"]] = result["tag_min"].get(tag["name"], 0) + amount
        result["category_min"][cat["name"]] = result["category_min"].get(cat["name"], 0) + amount
        if cat["kind"] == "productive":
            result["productive_min"] += amount
        if cat["kind"] == "wasted":
            result["wasted_min"] += amount
        if tag["id"] == sleep_tag:
            result["sleep_min"] += amount
    period = (end - start).total_seconds() / 60
    result["untracked_min"] = period - result["tracked_min"]
    if waste_counts_untracked:
        result["wasted_min"] += result["untracked_min"]
    if period > result["sleep_min"]:
        result["utilization"] = round(result["productive_min"] / (period - result["sleep_min"]), 4)
    return result


def aggregate_period(blocks, tags, categories, sleep_tag, from_date, to_date, now, timezone="Asia/Jakarta", week_start=0, waste_counts_untracked=False):
    tz = ZoneInfo(timezone)
    today = now.astimezone(tz).date()
    current, last = date.fromisoformat(from_date), date.fromisoformat(to_date)
    days = {}
    while current <= last and current < today:
        # UTC subtraction preserves elapsed minutes across DST transitions.
        start = datetime.combine(current, time(), tz).astimezone(ZoneInfo("UTC"))
        end = datetime.combine(current + timedelta(days=1), time(), tz).astimezone(ZoneInfo("UTC"))
        days[current.isoformat()] = {**aggregate(blocks, tags, categories, sleep_tag, start, end, waste_counts_untracked),
                                     "plan_vs_actual": plan_vs_actual(clip(blocks, start, end), tags, categories)}
        current += timedelta(days=1)

    def periods(kind):
        groups = {}
        for key in days:
            day = date.fromisoformat(key)
            group = key[:7] if kind == "month" else (day - timedelta(days=(day.weekday() - week_start) % 7)).isoformat()
            groups.setdefault(group, []).append(key)
        result = {}
        for group, dates in groups.items():
            total = {field: sum(days[d][field] for d in dates) for field in ["tracked_min", "untracked_min", "productive_min", "wasted_min", "sleep_min"]}
            item = {"days": len(dates), "time": total}
            if kind == "week":
                item["complete"] = len(dates) == 7
            for source, target in [("per_tag", "pva_per_tag"), ("per_category", "pva_per_category")]:
                metrics = {}
                for d in dates:
                    for name, metric in days[d]["plan_vs_actual"][source].items():
                        metrics.setdefault(name, []).append(metric["pct"])
                item[target] = {name: {"avg_pct": round(sum(values) / len(values), 4), "days_counted": len(values)} for name, values in metrics.items()}
            result[group] = item
        return result
    return {"days": days, "weeks": periods("week"), "months": periods("month")}
