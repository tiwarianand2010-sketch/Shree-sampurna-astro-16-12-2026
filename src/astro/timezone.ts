import { Place } from './models';

function nthWeekday(y: number, m: number, weekday: number, n: number): Date {
  const first = new Date(Date.UTC(y, m - 1, 1));
  const diff = (weekday - first.getUTCDay() + 7) % 7;
  return new Date(Date.UTC(y, m - 1, 1 + diff + 7 * (n - 1)));
}

function lastWeekday(y: number, m: number, weekday: number): Date {
  const last = new Date(Date.UTC(y, m, 0));
  const diff = (last.getUTCDay() - weekday + 7) % 7;
  return new Date(Date.UTC(y, m - 1, last.getUTCDate() - diff));
}

function usDst(t: Date): boolean {
  const y = t.getUTCFullYear();
  let start: Date;
  let end: Date;
  if (y >= 2007) {
    start = nthWeekday(y, 3, 0, 2); // 2nd Sunday of March
    end = nthWeekday(y, 11, 0, 1); // 1st Sunday of November
  } else if (y >= 1987) {
    start = nthWeekday(y, 4, 0, 1); // 1st Sunday of April
    end = lastWeekday(y, 10, 0); // Last Sunday of October
  } else if (y >= 1976) {
    start = lastWeekday(y, 4, 0);
    end = lastWeekday(y, 10, 0);
  } else {
    return false;
  }
  const s = Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), start.getUTCDate(), 2);
  const e = Date.UTC(end.getUTCFullYear(), end.getUTCMonth(), end.getUTCDate(), 2);
  return t.getTime() >= s && t.getTime() < e;
}

function ukDst(t: Date): boolean {
  const y = t.getUTCFullYear();
  if (y < 1981) return false;
  const start = lastWeekday(y, 3, 0); // Last Sunday of March
  const end = lastWeekday(y, 10, 0); // Last Sunday of October
  const s = Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), start.getUTCDate(), 1);
  const e = Date.UTC(end.getUTCFullYear(), end.getUTCMonth(), end.getUTCDate(), 2);
  return t.getTime() >= s && t.getTime() < e;
}

function parseShortOffsetLabel(raw: string): number | null {
  const cleaned = raw.trim().toUpperCase();
  if (cleaned === 'GMT' || cleaned === 'UTC') return 0;
  const m = cleaned.match(/^(?:GMT|UTC)([+-])(\d{1,2})(?::(\d{2}))?(?::(\d{2}))?$/);
  if (!m) return null;
  const sign = m[1] === '-' ? -1 : 1;
  const hours = parseInt(m[2], 10);
  const mins = m[3] ? parseInt(m[3], 10) : 0;
  const secs = m[4] ? parseInt(m[4], 10) : 0;
  if (!Number.isFinite(hours) || !Number.isFinite(mins)) return null;
  const total = sign * (hours + mins / 60 + secs / 3600);
  // Snap modern offsets to clean quarter-hour increments when close
  return Math.round(total * 4) / 4;
}

const FIXED_TZ_OFFSETS: Record<string, number> = {
  'Asia/Kolkata': 5.5,
  'Asia/Calcutta': 5.5,
  'Asia/Colombo': 5.5,
  'Asia/Kathmandu': 5.75,
  'Asia/Katmandu': 5.75,
  'Asia/Dhaka': 6.0,
  'Asia/Thimphu': 6.0,
  'Asia/Karachi': 5.0,
  'Asia/Kabul': 4.5,
  'Asia/Dubai': 4.0,
  'Asia/Muscat': 4.0,
  'Asia/Riyadh': 3.0,
  'Asia/Qatar': 3.0,
  'Asia/Kuwait': 3.0,
  'Asia/Bahrain': 3.0,
  'Asia/Tehran': 3.5,
  'Asia/Yangon': 6.5,
  'Asia/Bangkok': 7.0,
  'Asia/Jakarta': 7.0,
  'Asia/Singapore': 8.0,
  'Asia/Kuala_Lumpur': 8.0,
  'Asia/Shanghai': 8.0,
  'Asia/Hong_Kong': 8.0,
  'Asia/Taipei': 8.0,
  'Asia/Makassar': 8.0,
  'Asia/Tokyo': 9.0,
  'Asia/Seoul': 9.0,
  'Indian/Mauritius': 4.0,
  'Africa/Nairobi': 3.0,
  'Africa/Johannesburg': 2.0,
  'America/Port_of_Spain': -4.0,
  'America/Guyana': -4.0,
  'Pacific/Fiji': 12.0,
  'UTC': 0.0,
};

export function utcOffsetHoursForZone(tz: string, local: Date, lonFallback = 0): number {
  const zone = (tz || '').trim();
  if (zone in FIXED_TZ_OFFSETS) {
    return FIXED_TZ_OFFSETS[zone];
  }
  switch (zone) {
    case 'Europe/London':
      return ukDst(local) ? 1.0 : 0.0;
    case 'America/New_York':
    case 'America/Toronto':
      return -5.0 + (usDst(local) ? 1.0 : 0.0);
    case 'America/Chicago':
      return -6.0 + (usDst(local) ? 1.0 : 0.0);
    case 'America/Denver':
      return -7.0 + (usDst(local) ? 1.0 : 0.0);
    case 'America/Los_Angeles':
    case 'America/Vancouver':
      return -8.0 + (usDst(local) ? 1.0 : 0.0);
    default:
      break;
  }

  // Dynamic IANA lookup via Intl.DateTimeFormat (supports DST worldwide cleanly)
  if (zone && typeof Intl !== 'undefined' && typeof Intl.DateTimeFormat === 'function') {
    try {
      const safeDate =
        local.getUTCFullYear() < 1970
          ? new Date(
              Date.UTC(
                2000,
                local.getUTCMonth(),
                local.getUTCDate(),
                local.getUTCHours(),
                local.getUTCMinutes()
              )
            )
          : local;
      const dtf = new Intl.DateTimeFormat('en-US', {
        timeZone: zone,
        timeZoneName: 'shortOffset',
      });
      const parts = dtf.formatToParts(safeDate);
      const tzPart = parts.find((part) => part.type === 'timeZoneName')?.value;
      if (tzPart) {
        const parsed = parseShortOffsetLabel(tzPart);
        if (parsed !== null) return parsed;
      }
    } catch {
      // Fall through to longitude approximation
    }
  }

  return Math.round(lonFallback / 15.0);
}

export function utcOffsetHours(p: Place, local: Date): number {
  return utcOffsetHoursForZone(p.tz, local, p.lon);
}

export function getBrowserTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata';
  } catch {
    return 'Asia/Kolkata';
  }
}
