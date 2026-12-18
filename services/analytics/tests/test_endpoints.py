import copy
import json
from pathlib import Path
import pytest
import os
import sqlite3
import subprocess
import tempfile
from contextlib import closing
from fastapi.testclient import TestClient
from app.main import app, clock, snapshot
from app.aggregate import stamp
from app.metrics import Metrics, correlation
from app.repository import load_snapshot

ROOT = Path(__file__).resolve().parents[3]
SAMPLE = json.loads((ROOT / 'Inputs/sample-data.json').read_text(encoding='utf8'))
EXPECTED = json.loads((ROOT / 'Inputs/expected-stats.json').read_text(encoding='utf8'))
QUERY = '?from=2026-11-02&to=2026-12-01&tz=Asia/Jakarta'


def fixture_data():
    data = copy.deepcopy(SAMPLE)
    data['time_blocks'] = [{**b, 'tag_id': b['tag_ids'][0]} for b in data['time_blocks']]
    data['habit_tags'] = [{'habit_id': h['id'], 'tag_id': t} for h in data['habits'] for t in h['tag_ids']]
    for h in data['habits']:
        h['builtin'] = 'journal' if h['name'] == 'Journal' else None
    data['transaction_categories'] = [{'transaction_id': t['id'], 'category_id': c, 'is_primary': c == t['primary_category_id']} for t in data['transactions'] for c in t['category_ids']]
    for b in data['budgets']:
        b.setdefault('created_at', SAMPLE['meta']['start_date'] + 'T00:00:00Z')
    return data


@pytest.fixture
def client():
    app.dependency_overrides[snapshot] = fixture_data
    app.dependency_overrides[clock] = lambda: stamp(SAMPLE['meta']['reference_now'])
    with TestClient(app) as client:
        yield client
    app.dependency_overrides.clear()


@pytest.mark.parametrize('endpoint', ['time-distribution', 'daily-breakdown', 'utilization', 'heatmap', 'time-rules', 'correlations', 'insights', 'plan-vs-actual', 'expenses'])
def test_all_get_endpoints(client, endpoint):
    response = client.get('/analytics/' + endpoint + QUERY + '&compare=previous')
    assert response.status_code == 200, response.text
    assert response.json()['to'] == '2026-12-01'


def test_endpoint_golden_and_today_exclusion(client):
    result = client.get('/analytics/daily-breakdown' + QUERY.replace('2026-12-01', '2026-12-02')).json()
    assert result['days'] == EXPECTED['days']
    pva = client.get('/analytics/plan-vs-actual' + QUERY).json()
    assert pva['weeks'] == EXPECTED['weeks']
    assert pva['months'] == EXPECTED['months']
    for day in EXPECTED['days']:
        assert pva['days'][day] == EXPECTED['days'][day]['plan_vs_actual']
    distribution = client.get('/analytics/time-distribution' + QUERY).json()
    assert sum(i['minutes'] for i in distribution['items']) == sum(d['tracked_min'] for d in EXPECTED['days'].values())
    heat = client.get('/analytics/heatmap' + QUERY).json()['cells']
    assert sum(map(sum, heat)) == sum(d['tracked_min'] for d in EXPECTED['days'].values())


def test_rules_golden(client):
    rules = client.get('/analytics/time-rules' + QUERY).json()['items']
    for rule, golden in zip(rules, EXPECTED['time_rules']):
        for day, value in rule['results'].items():
            assert {k: value[k] for k in ['minutes', 'met']} == golden['results'][day]


def test_correlations_and_custom(client):
    first = client.get('/analytics/correlations' + QUERY).json()['items'][0]
    assert first['n'] == 29
    assert first['r_pearson'] == EXPECTED['correlations']['mood_vs_sleep_prev_night']['pearson']
    result = client.post('/analytics/correlations/custom' + QUERY, json={'x': 'mood', 'y': 'sleep_prev_night'})
    assert result.status_code == 200
    assert result.json()['r_pearson'] == first['r_pearson']
    short = client.get('/analytics/correlations?from=2026-11-02&to=2026-11-07').json()['items'][0]
    assert short['n'] < 7 and short['r_pearson'] is None and short['points'] == []
    assert client.post('/analytics/correlations/custom' + QUERY, json={'x': 'bogus', 'y': 'mood'}).status_code == 422


def test_validation(client):
    for query in ['?from=nope', '?tz=Invalid/Timezone', '?from=2026-12-01&to=2026-11-01', '?group_by=bogus', '?compare=bogus', '?from=2000-01-01']:
        assert client.get('/analytics/time-distribution' + query).status_code == 422


def test_cross_midnight_and_manual_override():
    data = fixture_data()
    tag = data['tags'][0]['id']
    data['time_blocks'] = [{'layer': 'actual', 'tag_id': tag, 'start_at': '2026-12-01T16:00:00Z', 'end_at': '2026-12-01T18:00:00Z'}]
    m = Metrics(data, '2026-12-01', '2026-12-02', stamp(SAMPLE['meta']['reference_now']), 'Asia/Jakarta')
    assert list(m.days) == ['2026-12-01']
    assert m.total()['tracked_min'] == 60
    assert sum(map(sum, m.heatmap())) == 60
    h = next(h for h in data['habits'] if h['type'] == 'duration')
    data['habit_tags'] = [{'habit_id': h['id'], 'tag_id': tag}]
    data['habit_logs'] = []
    assert next(r for r in m.habits('2026-12-01')['rows'] if r['habit_id'] == h['id'])['value'] == 60
    data['habit_logs'] = [{'habit_id': h['id'], 'date': '2026-12-01', 'source': 'manual', 'value': 0, 'completed': False}]
    assert next(r for r in m.habits('2026-12-01')['rows'] if r['habit_id'] == h['id'])['value'] == 60


def test_tied_ranks_constant_and_minimum_n():
    series = {str(i): {'x': i // 2, 'y': i // 2} for i in range(7)}
    assert correlation(series, 'x', 'y')['r_spearman'] == 1
    assert correlation({str(i): {'x': 1, 'y': i} for i in range(7)}, 'x', 'y')['r_pearson'] is None


def test_real_imported_sqlite_snapshot_and_endpoints(client, monkeypatch):
    folder = Path(os.environ['LOCALAPPDATA']) / 'Temp' / 'opencode'
    with tempfile.TemporaryDirectory(prefix='analytics-', dir=folder) as directory:
        filename = Path(directory) / 'sample.db'
        subprocess.run(['node', 'node_modules/tsx/dist/cli.mjs', 'tests/fixtures/analytics-db.ts', str(filename)], cwd=ROOT, check=True, capture_output=True)
        before = filename.read_bytes()
        data = load_snapshot(filename)
        assert len(data['time_blocks']) == 799
        assert isinstance(data['journal_entries'][0]['sections'], dict)
        monkeypatch.setenv('SECOND_BRAIN_DB', str(filename))
        app.dependency_overrides.pop(snapshot)
        assert client.get('/analytics/daily-breakdown' + QUERY).json()['days'] == EXPECTED['days']
        for endpoint in ['time-rules', 'correlations', 'expenses', 'heatmap']:
            assert client.get('/analytics/' + endpoint + QUERY).status_code == 200
        assert filename.read_bytes() == before
        with closing(sqlite3.connect(filename.as_uri() + '?mode=ro', uri=True)) as db:
            with pytest.raises(sqlite3.OperationalError):
                db.execute('DELETE FROM time_blocks')


def test_insight_threshold_strictly_over_twenty_percent(client):
    data = fixture_data()
    tag = data['tags'][0]['id']
    def block(day, end):
        return {'layer': 'actual', 'tag_id': tag, 'start_at': f'2026-11-{day}T01:00:00Z', 'end_at': f'2026-11-{day}T{end}:00Z'}
    data['time_blocks'] = [block('02', '02:40'), block('03', '03:00')]
    app.dependency_overrides[snapshot] = lambda: data
    url = '/analytics/insights?from=2026-11-03&to=2026-11-03'
    assert client.get(url).json()['items'] == []
    data['time_blocks'][1]['end_at'] = '2026-11-03T03:10:00Z'
    assert client.get(url).json()['items'][0]['change'] == .3
    data['time_blocks'].pop()
    assert client.get(url).json()['items'][0]['change'] == -1


def test_dst_day_elapsed_minutes_and_empty_future_range(client):
    data = fixture_data()
    data['time_blocks'] = []
    m = Metrics(data, '2026-11-01', '2026-11-01', stamp('2026-11-03T00:00:00Z'), 'America/New_York')
    assert m.total()['untracked_min'] == 1500
    assert client.get('/analytics/utilization?from=2026-12-02&to=2026-12-02&compare=previous').json()['tracked_min'] == 0


def test_finance_golden_primary_category_and_reserved(client):
    result = client.get('/analytics/expenses?from=2026-11-01&to=2026-12-01').json()
    for month, expected in EXPECTED['finance'].items():
        trend = next(t for t in result['trend'] if t['month'] == month)
        for flow, amount in expected['flows'].items():
            assert trend[flow] == amount
        for name, golden in expected['categories'].items():
            row = next(r for r in result['items'] if r['month'] == month and r['name'] == name)
            for field in ['budget', 'outcome', 'used']:
                assert row[field] == golden[field]
            assert row['budget_pct'] == golden['pct']


def test_journal_empty_sections_and_legacy_manual_false_ignored():
    data = fixture_data()
    journal = next(h for h in data['habits'] if h['builtin'] == 'journal')
    data['habit_logs'] = []
    entry = {'date': '2026-11-02', 'mood': '', 'title': ' ', 'body_md': '', 'sections': {'check': [{'text': ' ', 'done': True}]}}
    data['journal_entries'] = [entry]
    m = Metrics(data, '2026-11-02', '2026-11-02', stamp(SAMPLE['meta']['reference_now']), 'Asia/Jakarta')
    def done():
        return next(r['completed'] for r in m.habits('2026-11-02')['rows'] if r['habit_id'] == journal['id'])
    assert not done()
    entry['mood'] = 'Happy'
    assert done()
    data['habit_logs'] = [{'habit_id': journal['id'], 'date': '2026-11-02', 'source': 'manual', 'completed': False, 'value': None}]
    assert done()


def test_tomorrow_scheduling_uses_next_local_day_plan_and_ignores_manual():
    data = fixture_data()
    habit = next(h for h in data['habits'] if h['name'] == "Tomorrow's Scheduling")
    data['time_blocks'] = []
    data['habit_logs'] = [{'habit_id': habit['id'], 'date': '2026-11-02', 'source': 'manual', 'completed': True}]
    m = Metrics(data, '2026-11-02', '2026-11-02', stamp(SAMPLE['meta']['reference_now']), 'Asia/Jakarta')
    def done():
        return next(r['completed'] for r in m.habits('2026-11-02')['rows'] if r['habit_id'] == habit['id'])
    assert not done()
    data['time_blocks'] = [{'layer': 'plan', 'tag_id': data['tags'][0]['id'], 'start_at': '2026-11-02T17:00:00Z', 'end_at': '2026-11-02T17:10:00Z'}]
    assert done()


def test_missing_database_returns_503_without_creating_file(client, monkeypatch):
    with tempfile.TemporaryDirectory(prefix='analytics-missing-', dir=Path(os.environ['LOCALAPPDATA']) / 'Temp' / 'opencode') as directory:
        filename = Path(directory) / 'absent.db'
        monkeypatch.setenv('SECOND_BRAIN_DB', str(filename))
        app.dependency_overrides.pop(snapshot)
        result = client.get('/analytics/utilization' + QUERY)
        assert result.status_code == 503
        assert result.json()['error']['code'] == 'ANALYTICS_UNAVAILABLE'
        assert not filename.exists()
