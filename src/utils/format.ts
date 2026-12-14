export function formatDateTime(ts: number): string {
  return new Intl.DateTimeFormat(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(ts));
}

export function formatTimeRange(start: number, durationMin: number): string {
  const end = start + durationMin * 60_000;
  const datePart = new Intl.DateTimeFormat(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  }).format(new Date(start));
  const timeFmt = new Intl.DateTimeFormat(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  });
  return `${datePart} · ${timeFmt.format(new Date(start))} – ${timeFmt.format(new Date(end))}`;
}

export function formatDayHeading(ts: number): string {
  return new Intl.DateTimeFormat(undefined, {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  }).format(new Date(ts));
}

export function toDateTimeLocalValue(ts: number): string {
  const d = new Date(ts);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function formatRelativeTimeDelta(targetTs: number, now: number = Date.now()): string {
  const diffMs = targetTs - now;
  const absMin = Math.round(Math.abs(diffMs) / 60_000);
  if (absMin < 60) {
    return diffMs >= 0 ? `in ${absMin}m` : `${absMin}m ago`;
  }
  const hrs = Math.floor(absMin / 60);
  const mins = absMin % 60;
  if (hrs < 24) {
    const label = mins > 0 ? `${hrs}h ${mins}m` : `${hrs}h`;
    return diffMs >= 0 ? `in ${label}` : `${label} ago`;
  }
  const days = Math.floor(hrs / 24);
  return diffMs >= 0 ? `in ${days}d` : `${days}d ago`;
}
