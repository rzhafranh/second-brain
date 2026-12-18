from app.aggregate import aggregate, aggregate_period, plan_vs_actual, stamp

CATS = [{'id': k, 'name': k, 'kind': k} for k in ['productive', 'wasted', 'rest']]
TAGS = [{'id': k, 'name': k, 'category_id': k} for k in ['productive', 'wasted', 'rest']]


def block(layer, start, end, tag='productive', day='2026-11-02'):
    return {'layer': layer, 'tag_id': tag, 'start_at': f'{day}T{start}:00Z', 'end_at': f'{day}T{end}:00Z'}


def test_pva_whole_actual_deduplicated_per_tag_but_status_per_plan():
    result = plan_vs_actual([block('plan', '08:00', '09:00'), block('plan', '09:30', '10:30'), block('actual', '08:30', '10:00')], TAGS, CATS)
    assert result['per_tag']['productive'] == {'plan_min': 120, 'actual_matched_min': 90, 'pct': .75, 'diff_min': -30, 'polarity': 'good'}
    assert result['blocks_success'] == 2
    assert result['avg_start_lateness_min'] == -15


def test_neutral_bad_and_good_score_and_lateness():
    result = plan_vs_actual([block('plan', '08:00', '09:00'), block('actual', '07:30', '09:00'), block('plan', '12:00', '13:00', 'rest'), block('actual', '12:30', '13:00', 'rest'), block('plan', '14:00', '15:00', 'wasted'), block('actual', '14:00', '15:30', 'wasted')], TAGS, CATS)
    assert result['daily_score'] == 1.5
    assert result['blocks_with_status'] == 2
    assert result['pct_blocks_success'] == .5
    assert result['per_category']['rest']['pct'] == .5
    assert result['avg_start_lateness_min'] == 0


def test_averages_exclude_no_plan_and_wrong_tag_no_match():
    blocks = [block('plan', '08:00', '09:00'), block('actual', '08:00', '09:00'), block('plan', '08:00', '09:00', day='2026-11-03'), block('actual', '08:00', '09:00', 'rest', day='2026-11-03')]
    result = aggregate_period(blocks, TAGS, CATS, 'rest', '2026-11-02', '2026-11-04', stamp('2026-11-05T00:00:00Z'), 'UTC')
    assert result['weeks']['2026-11-02']['pva_per_tag']['productive'] == {'avg_pct': .5, 'days_counted': 2}
    assert result['months']['2026-11']['pva_per_category']['productive'] == {'avg_pct': .5, 'days_counted': 2}
    assert result['days']['2026-11-03']['plan_vs_actual']['avg_start_lateness_min'] is None


def test_all_sleep_zero_denominator_and_untracked_toggle():
    start, end = stamp('2026-11-02T00:00:00Z'), stamp('2026-11-03T00:00:00Z')
    assert aggregate([{'layer': 'actual', 'tag_id': 'rest', 'start_at': start.isoformat(), 'end_at': end.isoformat()}], TAGS, CATS, 'rest', start, end)['utilization'] is None
    assert aggregate([], TAGS, CATS, 'rest', start, end, True)['wasted_min'] == 1440
