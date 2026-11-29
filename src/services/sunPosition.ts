const DAY_MS = 86_400_000;
const J2000_UNIX_DAYS = 10_957.5;

function toRadians(degrees: number): number {
  return degrees * Math.PI / 180;
}

function toDegrees(radians: number): number {
  return radians * 180 / Math.PI;
}

function normalizeDegrees(degrees: number): number {
  return ((degrees % 360) + 360) % 360;
}

function normalizeLongitude(degrees: number): number {
  return ((degrees + 180) % 360 + 360) % 360 - 180;
}

/** Approximate geocentric point directly beneath the Sun, accurate enough for the globe's terminator. */
export function getSubsolarPoint(date: Date): { lat: number; lng: number } {
  const timestamp = date.getTime();
  if (!Number.isFinite(timestamp)) throw new RangeError('A valid date is required');

  const daysSinceJ2000 = timestamp / DAY_MS - J2000_UNIX_DAYS;
  const centuries = daysSinceJ2000 / 36_525;
  const meanLongitude = normalizeDegrees(280.46646 + centuries * (36_000.76983 + centuries * 0.0003032));
  const meanAnomaly = normalizeDegrees(357.52911 + centuries * (35_999.05029 - 0.0001537 * centuries));
  const anomalyRadians = toRadians(meanAnomaly);
  const equationOfCenter = Math.sin(anomalyRadians) * (1.914602 - centuries * (0.004817 + 0.000014 * centuries))
    + Math.sin(2 * anomalyRadians) * (0.019993 - 0.000101 * centuries)
    + Math.sin(3 * anomalyRadians) * 0.000289;
  const omega = 125.04 - 1_934.136 * centuries;
  const eclipticLongitude = toRadians(meanLongitude + equationOfCenter - 0.00569 - 0.00478 * Math.sin(toRadians(omega)));
  const obliquity = toRadians(23 + (26 + (21.448 - centuries * (46.815 + centuries * (0.00059 - centuries * 0.001813))) / 60) / 60
    + 0.00256 * Math.cos(toRadians(omega)));

  const rightAscension = Math.atan2(Math.cos(obliquity) * Math.sin(eclipticLongitude), Math.cos(eclipticLongitude));
  const declination = Math.asin(Math.sin(obliquity) * Math.sin(eclipticLongitude));
  const julianDate = timestamp / DAY_MS + 2_440_587.5;
  const julianCenturies = (julianDate - 2_451_545) / 36_525;
  const greenwichSiderealDegrees = normalizeDegrees(
    280.46061837 + 360.98564736629 * (julianDate - 2_451_545)
      + 0.000387933 * julianCenturies ** 2 - julianCenturies ** 3 / 38_710_000,
  );

  return {
    lat: toDegrees(declination),
    lng: normalizeLongitude(toDegrees(rightAscension) - greenwichSiderealDegrees),
  };
}
