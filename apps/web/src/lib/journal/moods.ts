import { z } from 'zod';
export const defaultMoodColors: Record<string, string> = { '1': '#EF5E5E', '2': '#EDA15F', '3': '#EAE360', '4': '#74E8AE', '5': '#5F6BD6' };
export const moodName = z.string().trim().min(1).max(80).refine(v => !['__proto__', 'constructor', 'prototype'].includes(v));
export const moodColorsSchema = z.object({ '1': z.string().regex(/^#[0-9a-f]{6}$/i), '2': z.string().regex(/^#[0-9a-f]{6}$/i), '3': z.string().regex(/^#[0-9a-f]{6}$/i), '4': z.string().regex(/^#[0-9a-f]{6}$/i), '5': z.string().regex(/^#[0-9a-f]{6}$/i) }).strict();
export const moodConfigSchema = z.object({ scores: z.record(z.string(), z.number()), active: z.array(z.string()), colors: moodColorsSchema });
export const moodCommand = z.discriminatedUnion('action', [
  z.object({ action: z.literal('add'), name: moodName, score: z.number().int().min(1).max(5) }).strict(),
  z.object({ action: z.literal('edit'), name: moodName, nextName: moodName, score: z.number().int().min(1).max(5) }).strict(),
  z.object({ action: z.literal('remove'), name: moodName }).strict(),
  z.object({ action: z.literal('colors'), colors: moodColorsSchema }).strict(),
]);
export function moodColor(score: number | undefined, colors: Record<string, string> = defaultMoodColors) { return colors[String(Math.max(1, Math.min(5, Math.round(score ?? 3))))] ?? defaultMoodColors['3']; }
