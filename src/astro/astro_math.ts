export const d2r = Math.PI / 180.0;
export const r2d = 180.0 / Math.PI;

export function norm360(x: number): number {
  const r = x % 360.0;
  return r < 0 ? r + 360.0 : r;
}

export function norm24(x: number): number {
  const r = x % 24.0;
  return r < 0 ? r + 24.0 : r;
}

export function sinD(x: number): number {
  return Math.sin(x * d2r);
}

export function cosD(x: number): number {
  return Math.cos(x * d2r);
}

export function tanD(x: number): number {
  return Math.tan(x * d2r);
}

export function asinD(x: number): number {
  return Math.asin(Math.max(-1, Math.min(1, x))) * r2d;
}

export function acosD(x: number): number {
  return Math.acos(Math.max(-1, Math.min(1, x))) * r2d;
}

export function atan2D(y: number, x: number): number {
  return Math.atan2(y, x) * r2d;
}

/**
 * Julian Day from UTC Date (Meeus Astronomical Algorithms)
 */
export function julianDay(u: Date): number {
  let y = u.getUTCFullYear();
  let m = u.getUTCMonth() + 1;
  const d =
    u.getUTCDate() +
    (u.getUTCHours() +
      (u.getUTCMinutes() +
        (u.getUTCSeconds() + u.getUTCMilliseconds() / 1000.0) / 60.0) /
        60.0) /
      24.0;

  if (m <= 2) {
    y -= 1;
    m += 12;
  }
  const a = Math.floor(y / 100);
  const b = 2 - a + Math.floor(a / 4);
  return (
    Math.floor(365.25 * (y + 4716)) +
    Math.floor(30.6001 * (m + 1)) +
    d +
    b -
    1524.5
  );
}

/**
 * Delta T (seconds) approximation (Espenak/Meeus polynomials)
 */
export function deltaT(y: number): number {
  if (y >= 1900 && y < 1920) {
    const t = y - 1900;
    return (
      -2.79 +
      1.494119 * t -
      0.0598939 * t * t +
      0.0061966 * t * t * t -
      0.000197 * t * t * t * t
    );
  }
  if (y >= 1920 && y < 1941) {
    const t = y - 1920;
    return 21.2 + 0.84493 * t - 0.0761 * t * t + 0.0020936 * t * t * t;
  }
  if (y >= 1941 && y < 1961) {
    const t = y - 1950;
    return 29.07 + 0.407 * t - (t * t) / 233 + (t * t * t) / 2547;
  }
  if (y >= 1961 && y < 1986) {
    const t = y - 1975;
    return 45.45 + 1.067 * t - (t * t) / 260 - (t * t * t) / 718;
  }
  if (y >= 1986 && y < 2005) {
    const t = y - 2000;
    return (
      63.86 +
      0.3345 * t -
      0.060374 * t * t +
      0.0017275 * t * t * t +
      0.000651814 * t * t * t * t +
      0.00002373599 * t * t * t * t * t
    );
  }
  if (y >= 2005 && y < 2050) {
    const t = y - 2000;
    return 62.92 + 0.32217 * t + 0.005589 * t * t;
  }
  const u = (y - 1820) / 100;
  return -20 + 32 * u * u;
}
