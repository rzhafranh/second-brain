from datetime import date, datetime, timedelta, timezone
from typing import Literal
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError
import sqlite3
from fastapi import Depends, FastAPI, HTTPException, Query
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from pydantic import BaseModel, ConfigDict
from app.repository import load_snapshot
from app.metrics import Metrics, correlation

app = FastAPI(title="Second Brain Analytics", docs_url=None, redoc_url=None)


@app.exception_handler(HTTPException)
async def http_error(request, exc):
    return JSONResponse({"error": {"code": "ANALYTICS_UNAVAILABLE" if exc.status_code == 503 else "INVALID_INPUT", "message": str(exc.detail)}}, status_code=exc.status_code)


@app.exception_handler(RequestValidationError)
async def validation_error(request, exc):
    return JSONResponse({"error": {"code": "INVALID_INPUT", "message": "Parameter analytics tidak valid."}}, status_code=422)


def clock():
    return datetime.now(timezone.utc)


def snapshot():
    try:
        return load_snapshot()
    except (sqlite3.Error, OSError, ValueError):
        raise HTTPException(503, "Database analytics belum tersedia atau belum dimigrasi.")


def metrics(from_date: date | None = Query(None, alias="from"), to: date | None = None,
            tz: str | None = None, compare: Literal["previous"] | None = None,
            data=Depends(snapshot), now=Depends(clock)):
    tz = tz or data["settings"].get("timezone", "Asia/Jakarta")
    try:
        today = now.astimezone(ZoneInfo(tz)).date()
    except (ZoneInfoNotFoundError, ValueError):
        raise HTTPException(422, "Zona waktu tidak valid.")
    end = min(to or today - timedelta(days=1), today - timedelta(days=1))
    start = from_date or end - timedelta(days=6)
    if to and from_date and to < from_date:
        raise HTTPException(422, "Rentang tanggal terbalik.")
    if (end - start).days > 3660:
        raise HTTPException(422, "Rentang maksimal 3661 hari.")
    result = Metrics(data, start.isoformat(), end.isoformat(), now, tz)
    result.compare = compare
    return result


def response(m, value):
    return {"from": m.start, "to": m.end, "tz": m.tz, **value}


@app.get("/health")
def health():
    return {"status": "ok"}


@app.get("/analytics/plan-vs-actual")
def plan_vs_actual(m=Depends(metrics)):
    value = {"days": {d: r["plan_vs_actual"] for d, r in m.days.items()}, "weeks": m.result["weeks"], "months": m.result["months"]}
    if m.compare:
        p = m.previous()
        value["previous"] = {"days": {d: r["plan_vs_actual"] for d, r in p.days.items()}, "weeks": p.result["weeks"], "months": p.result["months"]}
    return response(m, value)


def distribution(m, group):
    total = m.total()
    return [{"name": name, "minutes": amount, "pct": round(amount / total["tracked_min"], 4) if total["tracked_min"] else None} for name, amount in total[f"{group}_min"].items()]


@app.get("/analytics/time-distribution")
def time_distribution(group_by: Literal["tag", "category"] = "tag", m=Depends(metrics)):
    return response(m, {"group_by": group_by, "items": distribution(m, group_by), "previous": distribution(m.previous(), group_by) if m.compare else None})


@app.get("/analytics/daily-breakdown")
def daily_breakdown(m=Depends(metrics)):
    return response(m, {"days": m.days, "previous": m.previous().days if m.compare else None})


@app.get("/analytics/utilization")
def utilization(m=Depends(metrics)):
    return response(m, {**m.utilization(), "previous": m.previous().utilization() if m.compare else None})


@app.get("/analytics/heatmap")
def heatmap(m=Depends(metrics)):
    return response(m, {"cells": m.heatmap(), "previous": m.previous().heatmap() if m.compare else None})


@app.get("/analytics/time-rules")
def time_rules(m=Depends(metrics)):
    return response(m, {"items": m.rules(), "previous": m.previous().rules() if m.compare else None})


@app.get("/analytics/correlations")
def correlations(m=Depends(metrics)):
    tags = m.data["tags"]
    deep = next((t["id"] for t in tags if t["name"] == "Deep Work"), None)
    fun = next((t["id"] for t in tags if t["name"] == "Hiburan"), None)
    pairs = [("mood", "sleep_prev_night"), ("mood", f"tag:{deep}"), ("habit_progress", "productive_min"), ("expenses", f"tag:{fun}")]
    series = m.series()
    saved = m.settings.get("correlation_pairs", [])
    pairs.extend((p["x"], p["y"]) for p in saved if isinstance(p, dict) and isinstance(p.get("x"), str) and isinstance(p.get("y"), str))
    return response(m, {"items": [correlation(series, x, y) for x, y in pairs], "previous": [correlation(m.previous().series(), x, y) for x, y in pairs] if m.compare else None})


class CustomPair(BaseModel):
    model_config = ConfigDict(extra="forbid")
    x: str
    y: str


@app.post("/analytics/correlations/custom")
def custom_pair(pair: CustomPair, m=Depends(metrics)):
    available = {"mood", "sleep_prev_night", "productive_min", "habit_progress", "expenses", "tasks_done"} | {f'tag:{t["id"]}' for t in m.data["tags"]} | {f'category:{c["id"]}' for c in m.data["tag_categories"]}
    if pair.x not in available or pair.y not in available:
        raise HTTPException(422, "Metrik tidak dikenal.")
    return response(m, correlation(m.series(), pair.x, pair.y))


@app.get("/analytics/insights")
def insights(m=Depends(metrics)):
    current, previous = m.total(), m.previous().total()
    items = []
    for name in sorted(current["tag_min"].keys() | previous["tag_min"].keys()):
        amount = current["tag_min"].get(name, 0)
        before = previous["tag_min"].get(name, 0)
        if before and abs(amount - before) / before > .2:
            change = (amount - before) / before
            items.append({"metric": name, "change": round(change, 4), "text": f'{name} {"naik" if change > 0 else "turun"} {abs(change):.0%} dibanding periode sebelumnya.'})
    return response(m, {"items": items})


def expense_summary(m):
    transactions = [t for t in m.data["transactions"] if m.start <= t["date"] <= m.end and not t.get("deleted_at")]
    primary = {t["transaction_id"]: t["category_id"] for t in m.data["transaction_categories"] if t["is_primary"]}
    months = sorted({d[:7] for d in m.days})
    items, trend = [], []
    for month in months:
        ts = [t for t in transactions if t["date"].startswith(month)]
        trend.append({"month": month, **{flow: sum(t["amount_idr"] for t in ts if t["flow"] == flow) for flow in ["income", "outcome", "reserved"]}})
        outcome = sum(t["amount_idr"] for t in ts if t["flow"] == "outcome")
        for category in m.data["expense_categories"]:
            matching = [b for b in m.data["budgets"] if b["category_id"] == category["id"] and (b["year_month"] == month or b["year_month"] is None and datetime.fromisoformat(b["created_at"].replace("Z", "+00:00")).astimezone(ZoneInfo(m.tz)).strftime("%Y-%m") <= month)]
            matching.sort(key=lambda b: b["year_month"] is not None, reverse=True)
            budget = matching[0]["amount_idr"] if matching else None
            used = sum(t["amount_idr"] for t in ts if t["flow"] in ["outcome", "reserved"] and primary.get(t["id"]) == category["id"])
            spent = sum(t["amount_idr"] for t in ts if t["flow"] == "outcome" and primary.get(t["id"]) == category["id"])
            ratio = used / budget if budget else (1 if used and budget == 0 else 0)
            items.append({"month": month, "category_id": category["id"], "name": category["name"], "outcome": spent, "pct": round(spent / outcome, 4) if outcome else None, "budget_pct": round(ratio, 4) if budget is not None else None, "used": used, "budget": budget, "remaining": budget - used if budget is not None else None, "indicator": None if budget is None else "danger" if ratio >= 1 else "warning" if ratio >= .8 else "normal"})
    return {"items": items, "trend": trend}


@app.get("/analytics/expenses")
def expenses(m=Depends(metrics)):
    return response(m, {**expense_summary(m), "previous": expense_summary(m.previous()) if m.compare else None})
