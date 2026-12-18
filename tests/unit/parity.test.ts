import { expect, test } from 'vitest';
import sample from '../../Inputs/sample-data.json';
import expected from '../../Inputs/expected-stats.json';
import { aggregatePeriod } from '../../apps/web/src/lib/time/aggregate';
import type { Block, Category } from '../../apps/web/src/lib/time/types';
test('ST-05 / PV-12 golden parity for every day, week and month', () => {
  const blocks: Block[] = sample.time_blocks.map(b => ({ ...b, layer: b.layer as Block['layer'], source: b.source as Block['source'], tag_id: b.tag_ids[0] }));
  const result = aggregatePeriod(blocks, sample.tags, sample.tag_categories as Category[], sample.settings.sleep_tag_id, expected.meta.window[0], expected.meta.window[1], { now: () => new Date(sample.meta.reference_now), timezone: sample.meta.timezone });
  expect(result.days).toEqual(expected.days);
  expect(result.weeks).toEqual(expected.weeks);
  expect(result.months).toEqual(expected.months);
});
