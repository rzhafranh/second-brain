'use client';
import { useState } from 'react';
export function TimeInput({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  const [draft, setDraft] = useState(value);
  const [previous, setPrevious] = useState(value);
  if (previous !== value) { setPrevious(value); setDraft(value); }
  return <input aria-label={label} type="text" inputMode="numeric" placeholder="HH:mm" pattern="([01][0-9]|2[0-3]):[0-5][0-9]" maxLength={5} required value={draft} onChange={event => { const next = event.target.value; setDraft(next); if (/^([01]\d|2[0-3]):[0-5]\d$/.test(next)) onChange(next); }} onBlur={() => { if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(draft)) setDraft(value); }} />;
}
