import { expect, test } from 'vitest';
import id from '../../apps/web/src/i18n/id.json';
import en from '../../apps/web/src/i18n/en.json';
import { defaultMoodColors, moodColor, moodColorsSchema } from '../../apps/web/src/lib/journal/moods';
function flatten(value: object, prefix = ''): Record<string, string> { return Object.fromEntries(Object.entries(value).flatMap(([key, v]) => typeof v === 'string' ? [[`${prefix}${key}`, v]] : Object.entries(flatten(v, `${prefix}${key}.`)))); }
test('English has every Indonesian translation key and matching interpolation parameters', () => {
  const a = flatten(id), b = flatten(en); expect(Object.keys(b).sort()).toEqual(Object.keys(a).sort());
  for (const key of Object.keys(a)) expect(b[key].match(/\{[^}]+\}/g)?.sort() ?? [], key).toEqual(a[key].match(/\{[^}]+\}/g)?.sort() ?? []);
});
test('mood score palette defaults and legacy fractional scores', () => { expect(moodColorsSchema.safeParse(defaultMoodColors).success).toBe(true); expect(moodColor(1)).toBe('#EF5E5E'); expect(moodColor(4.5)).toBe('#5F6BD6'); expect(moodColorsSchema.safeParse({ ...defaultMoodColors, '1': 'red' }).success).toBe(false); });
