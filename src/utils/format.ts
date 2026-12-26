export function formatDuration(seconds: number): string {
  const m = Math.max(1, Math.round(seconds / 60));
  return m >= 60 ? `${Math.floor(m / 60)}h ${m % 60 ? `${m % 60}m` : ''}`.trim() : `${m}m`;
}
export function formatTimecode(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds || 0));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = String(s % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${r}` : `${m}:${r}`;
}
/** For screen readers: "4 minutes 10 seconds". */
export function spokenTime(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds || 0)), m = Math.floor(s / 60), r = s % 60;
  const unit = (n: number, u: string) => `${n} ${u}${n === 1 ? '' : 's'}`;
  return m ? `${unit(m, 'minute')}${r ? ` ${unit(r, 'second')}` : ''}` : unit(r, 'second');
}
export const formatDate = (iso: string) => new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(new Date(iso));
export function daysUntil(iso: string, now = Date.now()) { return Math.ceil((Date.parse(iso) - now) / 86_400_000); }
export function relativeDays(iso: string, now = Date.now()): string {
  const d = daysUntil(iso, now);
  return new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' }).format(d === 0 ? 0 : d, 'day');
}
export function timeAgo(iso: string, now = Date.now()): string {
  const h = Math.round((now - Date.parse(iso)) / 3.6e6);
  const f = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' });
  return h < 24 ? f.format(-Math.max(h, 0), 'hour') : f.format(-Math.round(h / 24), 'day');
}
