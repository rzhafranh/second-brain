const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
export function formatDuration(minutes: number) {
  const rounded = Number.isFinite(minutes) ? Math.round(minutes) : 0;
  const value = Math.abs(rounded), hours = Math.floor(value / 60), rest = value % 60;
  return `${rounded < 0 ? '−' : ''}${hours ? `${hours}j` : ''}${rest || !hours ? `${rest}m` : ''}`;
}
export function formatRupiah(value: number, withSymbol = true) { return `${withSymbol ? 'Rp ' : ''}${new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 }).format(Number.isFinite(value) ? Math.round(value) : 0)}`; }
export function formatDate(value: string | Date, timezone = 'Asia/Jakarta') {
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) { const [year, month, day] = value.split('-'); return `${day} ${months[Number(month) - 1]} ${year}`; }
  const date = value instanceof Date ? value : new Date(value);
  if (!Number.isFinite(date.getTime())) return '—';
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: timezone, day: '2-digit', month: 'numeric', year: 'numeric' }).formatToParts(date);
  const part = (key: string) => parts.find(p => p.type === key)?.value ?? '';
  return `${part('day')} ${months[Number(part('month')) - 1]} ${part('year')}`;
}
export function formatClock(minutes: number) { const value = Math.max(0, Math.round(Number.isFinite(minutes) ? minutes : 0)); return `${String(Math.floor(value / 60)).padStart(2, '0')}.${String(value % 60).padStart(2, '0')}`; }
