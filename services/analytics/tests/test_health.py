from fastapi.testclient import TestClient
from zoneinfo import ZoneInfo
from app.main import app


def test_health():
    response = TestClient(app).get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_windows_timezone_available():
    assert ZoneInfo("Asia/Jakarta").key == "Asia/Jakarta"
