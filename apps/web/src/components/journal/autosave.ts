'use client';
import { useCallback, useEffect, useRef, useState, type SetStateAction } from 'react';

// One request at a time; a late response only acknowledges its own snapshot.
export function useJournalAutosave<T>({ initial, draftKey, save, ready, onSaved, onDirty }: { initial: T; draftKey: string; save: (value: T) => Promise<void>; ready?: (value: T) => boolean; onSaved?: () => Promise<void>; onDirty?: (dirty: boolean) => void }) {
  const [value, setValue] = useState(initial), [status, setStatus] = useState(ready?.(initial) === false ? 'chooseMood' : 'saved');
  const current = useRef(initial), persisted = useRef(JSON.stringify(initial)), active = useRef(false), mounted = useRef(false), timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const options = useRef({ save, ready, onSaved, onDirty });
  useEffect(() => { options.current = { save, ready, onSaved, onDirty }; });
  const dirty = () => JSON.stringify(current.current) !== persisted.current;
  const flush = useCallback(async () => {
    if (active.current || !dirty() || options.current.ready?.(current.current) === false) return;
    active.current = true; if (mounted.current) setStatus('saving');
    try {
      while (dirty()) {
        const snapshot = current.current; if (options.current.ready?.(snapshot) === false) break;
        await options.current.save(snapshot); persisted.current = JSON.stringify(snapshot);
      }
      if (!dirty()) { localStorage.removeItem(draftKey); if (mounted.current) { setStatus('saved'); options.current.onDirty?.(false); void options.current.onSaved?.().catch(() => undefined); } }
    } catch { if (mounted.current) setStatus('failed'); }
    finally { active.current = false; }
  }, [draftKey]);
  const change = useCallback((update: SetStateAction<T>) => {
    const next = typeof update === 'function' ? (update as (v: T) => T)(current.current) : update;
    // Persist before scheduling React or starting the network, including pre-mood drafts.
    try { localStorage.setItem(draftKey, JSON.stringify(next)); } catch { setStatus('failed'); }
    current.current = next; setValue(next); options.current.onDirty?.(dirty() || active.current);
    if (!dirty() && !active.current) { localStorage.removeItem(draftKey); setStatus(options.current.ready?.(next) === false ? 'chooseMood' : 'saved'); return; }
    if (timer.current) clearTimeout(timer.current);
    if (options.current.ready?.(next) === false) { setStatus('chooseMood'); return; }
    setStatus('saving'); timer.current = setTimeout(() => void flush(), 600);
  }, [draftKey, flush]);
  useEffect(() => {
    mounted.current = true;
    const restore = setTimeout(() => { try { const stored = localStorage.getItem(draftKey); if (stored && mounted.current) change(JSON.parse(stored) as T); } catch { if (mounted.current) setStatus('failed'); } }, 0);
    const prevent = (event: BeforeUnloadEvent) => { if (dirty() || active.current) { event.preventDefault(); event.returnValue = ''; } };
    const navigate = (event: Event) => { if (dirty() || active.current) { event.preventDefault(); void flush(); } };
    const link = (event: MouseEvent) => { if ((dirty() || active.current) && event.target instanceof Element && event.target.closest('a[href]')) { event.preventDefault(); event.stopPropagation(); void flush(); } };
    window.addEventListener('beforeunload', prevent); window.addEventListener('journal:navigate', navigate); document.addEventListener('click', link, true);
    return () => { mounted.current = false; clearTimeout(restore); if (timer.current) clearTimeout(timer.current); void flush(); window.removeEventListener('beforeunload', prevent); window.removeEventListener('journal:navigate', navigate); document.removeEventListener('click', link, true); options.current.onDirty?.(false); };
  }, [draftKey, change, flush]);
  return { value, change, status, flush };
}
