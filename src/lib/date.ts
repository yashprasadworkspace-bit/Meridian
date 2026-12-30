/**
 * Real-time date & time formatting helpers with local timezone support.
 */

export function nowISO(): string {
  return new Date().toISOString();
}

export function parseDate(input: string | number | Date | null | undefined): Date | null {
  if (!input) return null;
  const d = new Date(input);
  return isNaN(d.getTime()) ? null : d;
}

export function formatExactTime(iso: string | number | Date | null | undefined): string {
  const d = parseDate(iso);
  if (!d) return typeof iso === 'string' ? iso : '';
  return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

export function formatExactDate(iso: string | number | Date | null | undefined): string {
  const d = parseDate(iso);
  if (!d) return typeof iso === 'string' ? iso : '';
  return d.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
}

export function formatExactDateTime(iso: string | number | Date | null | undefined): string {
  const d = parseDate(iso);
  if (!d) return typeof iso === 'string' ? iso : '';
  const dateStr = d.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
  const timeStr = d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  return `${dateStr} · ${timeStr}`;
}

export function formatSmartDate(iso: string | number | Date | null | undefined): string {
  const d = parseDate(iso);
  if (!d) return typeof iso === 'string' ? iso : '';
  const now = new Date();
  const isToday =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();
  if (isToday) {
    return formatExactTime(d);
  }
  return formatExactDate(d);
}

export function minutesAgoISO(minutes: number): string {
  return new Date(Date.now() - minutes * 60 * 1000).toISOString();
}

export function hoursAgoISO(hours: number): string {
  return new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();
}

export function daysAgoISO(days: number): string {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
}
