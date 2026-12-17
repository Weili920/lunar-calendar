// Computes the Chinese lunisolar calendar and the 24 solar terms for 1900-2100 (China/Taiwan
// time, UTC+8) and writes them into src/ui.html as two compact strings. Dev tool: the app only
// carries the result.
//   node tools/gen-lunar.mjs           prints the two data lines
//   node tools/gen-lunar.mjs --write   puts them into src/ui.html (replacing the old lines)
//   node tools/gen-lunar.mjs --times   prints every solar term and new moon as UTC+8 times
//
// Astronomy (Jean Meeus, Astronomical Algorithms, 2nd ed.):
//   new moons: ch. 49 (mean phase plus all periodic and A1-A14 corrections), a few seconds off
//   the Sun:   apparent longitude from VSOP87 Earth (the truncated series of Meeus app. III, the
//              same as NREL's SPA), FK5 correction, nutation in longitude (ch. 22 short form) and
//              aberration
//   Delta T:   Espenak & Meeus polynomials (NASA Five Millennium Canon)
// Calendar rules (GB/T 33661-2017, used by both sides of the strait):
//   - a day starts at midnight UTC+8 (Beijing local mean time before 1929, see zone); the day
//     holding a new moon is the 1st of a month
//   - the month holding the winter solstice is the 11th
//   - when 13 months lie between two 11th months, the first one without a major term (中氣:
//     a solar longitude that is a multiple of 30 degrees) is a leap month and repeats the
//     previous month's number
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const RAD = Math.PI / 180;
const norm360 = x => ((x % 360) + 360) % 360;

// ---------- VSOP87 Earth (amplitude 1e-8, phase rad, frequency rad per millennium) ----------
const L0 = [
  [175347046, 0, 0], [3341656, 4.6692568, 6283.07585], [34894, 4.6261, 12566.1517], [3497, 2.7441, 5753.3849],
  [3418, 2.8289, 3.5231], [3136, 3.6277, 77713.7715], [2676, 4.4181, 7860.4194], [2343, 6.1352, 3930.2097],
  [1324, 0.7425, 11506.7698], [1273, 2.0371, 529.691], [1199, 1.1096, 1577.3435], [990, 5.233, 5884.927],
  [902, 2.045, 26.298], [857, 3.508, 398.149], [780, 1.179, 5223.694], [753, 2.533, 5507.553],
  [505, 4.583, 18849.228], [492, 4.205, 775.523], [357, 2.92, 0.067], [317, 5.849, 11790.629],
  [284, 1.899, 796.298], [271, 0.315, 10977.079], [243, 0.345, 5486.778], [206, 4.806, 2544.314],
  [205, 1.869, 5573.143], [202, 2.458, 6069.777], [156, 0.833, 213.299], [132, 3.411, 2942.463],
  [126, 1.083, 20.775], [115, 0.645, 0.98], [103, 0.636, 4694.003], [102, 0.976, 15720.839],
  [102, 4.267, 7.114], [99, 6.21, 2146.17], [98, 0.68, 155.42], [86, 5.98, 161000.69],
  [85, 1.3, 6275.96], [85, 3.67, 71430.7], [80, 1.81, 17260.15], [79, 3.04, 12036.46],
  [75, 1.76, 5088.63], [74, 3.5, 3154.69], [74, 4.68, 801.82], [70, 0.83, 9437.76],
  [62, 3.98, 8827.39], [61, 1.82, 7084.9], [57, 2.78, 6286.6], [56, 4.39, 14143.5],
  [56, 3.47, 6279.55], [52, 0.19, 12139.55], [52, 1.33, 1748.02], [51, 0.28, 5856.48],
  [49, 0.49, 1194.45], [41, 5.37, 8429.24], [41, 2.4, 19651.05], [39, 6.17, 10447.39],
  [37, 6.04, 10213.29], [37, 2.57, 1059.38], [36, 1.71, 2352.87], [36, 1.78, 6812.77],
  [33, 0.59, 17789.85], [30, 0.44, 83996.85], [30, 2.74, 1349.87], [25, 3.16, 4690.48],
];
const L1 = [
  [628331966747, 0, 0], [206059, 2.678235, 6283.07585], [4303, 2.6351, 12566.1517], [425, 1.59, 3.523],
  [119, 5.796, 26.298], [109, 2.966, 1577.344], [93, 2.59, 18849.23], [72, 1.14, 529.69],
  [68, 1.87, 398.15], [67, 4.41, 5507.55], [59, 2.89, 5223.69], [56, 2.17, 155.42],
  [45, 0.4, 796.3], [36, 0.47, 775.52], [29, 2.65, 7.11], [21, 5.34, 0.98],
  [19, 1.85, 5486.78], [19, 4.97, 213.3], [17, 2.99, 6275.96], [16, 0.03, 2544.31],
  [16, 1.43, 2146.17], [15, 1.21, 10977.08], [12, 2.83, 1748.02], [12, 3.26, 5088.63],
  [12, 5.27, 1194.45], [12, 2.08, 4694], [11, 0.77, 553.57], [10, 1.3, 6286.6],
  [10, 4.24, 1349.87], [9, 2.7, 242.73], [9, 5.64, 951.72], [8, 5.3, 2352.87],
  [6, 2.65, 9437.76], [6, 4.67, 4690.48],
];
const L2 = [
  [52919, 0, 0], [8720, 1.0721, 6283.0758], [309, 0.867, 12566.152], [27, 0.05, 3.52],
  [16, 5.19, 26.3], [16, 3.68, 155.42], [10, 0.76, 18849.23], [9, 2.06, 77713.77],
  [7, 0.83, 775.52], [5, 4.66, 1577.34], [4, 1.03, 7.11], [4, 3.44, 5573.14],
  [3, 5.14, 796.3], [3, 6.05, 5507.55], [3, 1.19, 242.73], [3, 6.12, 529.69],
  [3, 0.31, 398.15], [3, 2.28, 553.57], [2, 4.38, 5223.69], [2, 3.75, 0.98],
];
const L3 = [[289, 5.844, 6283.076], [35, 0, 0], [17, 5.49, 12566.15], [3, 5.2, 155.42], [1, 4.72, 3.52], [1, 5.3, 18849.23], [1, 5.97, 242.73]];
const L4 = [[114, 3.142, 0], [8, 4.13, 6283.08], [1, 3.84, 12566.15]];
const L5 = [[1, 3.14, 0]];
const R0 = [
  [100013989, 0, 0], [1670700, 3.0984635, 6283.07585], [13956, 3.05525, 12566.1517], [3084, 5.1985, 77713.7715],
  [1628, 1.1739, 5753.3849], [1576, 2.8469, 7860.4194], [925, 5.453, 11506.77], [542, 4.564, 3930.21],
  [472, 3.661, 5884.927], [346, 0.964, 5507.553], [329, 5.9, 5223.694], [307, 0.299, 5573.143],
  [243, 4.273, 11790.629], [212, 5.847, 1577.344], [186, 5.022, 10977.079], [175, 3.012, 18849.228],
  [110, 5.055, 5486.778], [98, 0.89, 6069.78], [86, 5.69, 15720.84], [86, 1.27, 161000.69],
  [65, 0.27, 17260.15], [63, 0.92, 529.69], [57, 2.01, 83996.85], [56, 5.24, 71430.7],
  [49, 3.25, 2544.31], [47, 2.58, 775.52], [45, 5.54, 9437.76], [43, 6.01, 6275.96],
  [39, 5.36, 4694], [38, 2.39, 8827.39], [37, 0.83, 19651.05], [37, 4.9, 12139.55],
  [36, 1.67, 12036.46], [35, 1.84, 2942.46], [33, 0.24, 7084.9], [32, 0.18, 5088.63],
  [32, 1.78, 398.15], [28, 1.21, 6286.6], [28, 1.9, 6279.55], [26, 4.59, 10447.39],
];
const R1 = [
  [103019, 1.10749, 6283.07585], [1721, 1.0644, 12566.1517], [702, 3.142, 0], [32, 1.02, 18849.23],
  [31, 2.84, 5507.55], [25, 1.32, 5223.69], [18, 1.42, 1577.34], [10, 5.91, 10977.08],
  [9, 1.42, 6275.96], [9, 0.27, 5486.78],
];
const R2 = [[4359, 5.7846, 6283.0758], [124, 5.579, 12566.152], [12, 3.14, 0], [9, 3.63, 77713.77], [6, 1.87, 5573.14], [3, 5.47, 18849.23]];
const R3 = [[145, 4.273, 6283.076], [7, 3.92, 12566.15]];
const R4 = [[4, 2.56, 6283.08]];

const series = (terms, tau) => terms.reduce((s, [a, b, c]) => s + a * Math.cos(b + c * tau), 0);
const poly = (parts, tau) => parts.reduceRight((s, terms) => s * tau + series(terms, tau), 0) / 1e8;

// Earth's heliocentric longitude (rad) and distance (AU) at JDE.
export function earth(jde) {
  const tau = (jde - 2451545) / 365250;
  return { L: poly([L0, L1, L2, L3, L4, L5], tau), R: poly([R0, R1, R2, R3, R4], tau) };
}

// Nutation in longitude, degrees (Meeus ch. 22, accurate to 0.5").
export function nutationLongitude(jde) {
  const T = (jde - 2451545) / 36525;
  const om = (125.04452 - 1934.136261 * T) * RAD;
  const ls = (280.4665 + 36000.7698 * T) * RAD;
  const lm = (218.3165 + 481267.8813 * T) * RAD;
  return (-17.2 * Math.sin(om) - 1.32 * Math.sin(2 * ls) - 0.23 * Math.sin(2 * lm) + 0.21 * Math.sin(2 * om)) / 3600;
}

// The Sun's apparent geocentric longitude, degrees, at JDE.
export function sunLongitude(jde) {
  const { L, R } = earth(jde);
  const geometric = L / RAD + 180 - 0.09033 / 3600;  // FK5
  return norm360(geometric + nutationLongitude(jde) - 20.4898 / 3600 / R);
}

// TT - UT in seconds for a decimal year (Espenak & Meeus).
export function deltaT(y) {
  let t;
  if (y < 1900) { t = y - 1860; return 7.62 + 0.5737 * t - 0.251754 * t ** 2 + 0.01680668 * t ** 3 - 0.0004473624 * t ** 4 + t ** 5 / 233174; }
  if (y < 1920) { t = y - 1900; return -2.79 + 1.494119 * t - 0.0598939 * t ** 2 + 0.0061966 * t ** 3 - 0.000197 * t ** 4; }
  if (y < 1941) { t = y - 1920; return 21.2 + 0.84493 * t - 0.0761 * t ** 2 + 0.0020936 * t ** 3; }
  if (y < 1961) { t = y - 1950; return 29.07 + 0.407 * t - t ** 2 / 233 + t ** 3 / 2547; }
  if (y < 1986) { t = y - 1975; return 45.45 + 1.067 * t - t ** 2 / 260 - t ** 3 / 718; }
  if (y < 2005) { t = y - 2000; return 63.86 + 0.3345 * t - 0.060374 * t ** 2 + 0.0017275 * t ** 3 + 0.000651814 * t ** 4 + 0.00002373599 * t ** 5; }
  if (y < 2050) { t = y - 2000; return 62.92 + 0.32217 * t + 0.005589 * t ** 2; }
  if (y < 2150) return -20 + 32 * ((y - 1820) / 100) ** 2 - 0.5628 * (2150 - y);
  t = (y - 1820) / 100;
  return -20 + 32 * t * t;
}

const UNIX_JD = 2440587.5;  // 1970-01-01 00:00 UT
// JDE (TT) -> JD (UT).
export function toUT(jde) { return jde - deltaT(2000 + (jde - 2451545) / 365.25) / 86400; }
// The calendar's time zone: Beijing's local mean time (116°25'E, UTC+7:45:40) until 1928, the
// 120°E standard time (UTC+8) from 1929 on.
const JD_1929 = 2425612.5;
export const zone = jdUT => (jdUT < JD_1929 ? (7 + 45 / 60 + 40 / 3600) / 24 : 8 / 24);
// JD (UT) -> days since 1970-01-01 of the local date it falls on.
export function localDay(jdUT) { return Math.floor(jdUT - UNIX_JD + zone(jdUT)); }

// New moons that the Hong Kong Observatory's published table (the usual reference, and .NET's
// ChineseLunisolarCalendar) puts on the next day; everything else in 1901-2100 matches it:
//   1906-04-23 23:52:10 Beijing time: the Qing almanac (時憲曆) used an older lunar theory
//   2057-09-28 23:59:57, 2089-09-04 23:57:35, 2097-08-07 23:59:39 UTC+8: within ΔT's uncertainty
//   of midnight (the Espenak & Meeus ΔT already runs a few seconds high today, minutes by then)
export const NEXT_DAY = ['1906-04-23', '2057-09-28', '2089-09-04', '2097-08-07'];
function moonDay(k) {
  const day = localDay(toUT(newMoon(k)));
  return NEXT_DAY.includes(new Date(day * 86400000).toISOString().slice(0, 10)) ? day + 1 : day;
}

// When the Sun's apparent longitude reaches `deg`, as JDE, starting the search near `guess`.
export function sunAt(deg, guess) {
  let jde = guess;
  for (let i = 0; i < 50; i++) {
    const d = ((deg - sunLongitude(jde) + 540) % 360) - 180;
    jde += d * 365.24219 / 360;
    if (Math.abs(d) < 1e-8) break;
  }
  return jde;
}

// The JDE of new moon number k (k = 0 is 2000-01-06; Meeus ch. 49).
export function newMoon(k) {
  const T = k / 1236.85;
  let jde = 2451550.09766 + 29.530588861 * k + 0.00015437 * T ** 2 - 0.00000015 * T ** 3 + 0.00000000073 * T ** 4;
  const E = 1 - 0.002516 * T - 0.0000074 * T ** 2;
  const M = (2.5534 + 29.1053567 * k - 0.0000014 * T ** 2 - 0.00000011 * T ** 3) * RAD;
  const Mp = (201.5643 + 385.81693528 * k + 0.0107582 * T ** 2 + 0.00001238 * T ** 3 - 0.000000058 * T ** 4) * RAD;
  const F = (160.7108 + 390.67050284 * k - 0.0016118 * T ** 2 - 0.00000227 * T ** 3 + 0.000000011 * T ** 4) * RAD;
  const Om = (124.7746 - 1.56375588 * k + 0.0020672 * T ** 2 + 0.00000215 * T ** 3) * RAD;
  const s = Math.sin;
  jde += -0.4072 * s(Mp) + 0.17241 * E * s(M) + 0.01608 * s(2 * Mp) + 0.01039 * s(2 * F)
    + 0.00739 * E * s(Mp - M) - 0.00514 * E * s(Mp + M) + 0.00208 * E * E * s(2 * M)
    - 0.00111 * s(Mp - 2 * F) - 0.00057 * s(Mp + 2 * F) + 0.00056 * E * s(2 * Mp + M)
    - 0.00042 * s(3 * Mp) + 0.00042 * E * s(M + 2 * F) + 0.00038 * E * s(M - 2 * F)
    - 0.00024 * E * s(2 * Mp - M) - 0.00017 * s(Om) - 0.00007 * s(Mp + 2 * M)
    + 0.00004 * s(2 * Mp - 2 * F) + 0.00004 * s(3 * M) + 0.00003 * s(Mp + M - 2 * F)
    + 0.00003 * s(2 * Mp + 2 * F) - 0.00003 * s(Mp + M + 2 * F) + 0.00003 * s(Mp - M + 2 * F)
    - 0.00002 * s(Mp - M - 2 * F) - 0.00002 * s(3 * Mp + M) + 0.00002 * s(4 * Mp);
  const A = [
    [0.000325, 299.77 + 0.107408 * k - 0.009173 * T ** 2], [0.000165, 251.88 + 0.016321 * k],
    [0.000164, 251.83 + 26.651886 * k], [0.000126, 349.42 + 36.412478 * k], [0.00011, 84.66 + 18.206239 * k],
    [0.000062, 141.74 + 53.303771 * k], [0.00006, 207.14 + 2.453732 * k], [0.000056, 154.84 + 7.30686 * k],
    [0.000047, 34.52 + 27.261239 * k], [0.000042, 207.19 + 0.121824 * k], [0.00004, 291.34 + 1.844379 * k],
    [0.000037, 161.72 + 24.198154 * k], [0.000035, 239.56 + 25.513099 * k], [0.000023, 331.55 + 3.592518 * k],
  ];
  for (const [c, a] of A) jde += c * Math.sin(a * RAD);
  return jde;
}

// ---------- the calendar ----------
export const FIRST_YEAR = 1900, LAST_YEAR = 2100;
const dayOf = (y, m, d) => Math.round(Date.UTC(y, m - 1, d) / 86400000);

// The 24 terms of Gregorian year y, from 小寒 (285 degrees) to 冬至 (270): UTC+8 days and JD (UT).
export function yearTerms(y) {
  const out = [];
  for (let i = 0; i < 24; i++) {
    const deg = (285 + 15 * i) % 360;
    const guess = UNIX_JD + dayOf(y, 1, 6) + i * 15.22;
    const ut = toUT(sunAt(deg, guess));
    out.push({ deg, ut, day: localDay(ut) });
  }
  return out;
}

// Every month from the 11th month of 1898 to past the end of LAST_YEAR: { start, num, leap }.
export function months() {
  const terms = new Map();  // Gregorian year -> its 24 terms
  for (let y = FIRST_YEAR - 2; y <= LAST_YEAR + 2; y++) terms.set(y, yearTerms(y));
  const majors = [...terms.values()].flat().filter(t => t.deg % 30 === 0).map(t => t.day);
  const solstice = y => terms.get(y)[23].day;
  const k0 = Math.floor((FIRST_YEAR - 2 - 2000) * 12.3685) - 2;
  const k1 = Math.ceil((LAST_YEAR + 3 - 2000) * 12.3685) + 2;
  const moons = [];
  for (let k = k0; k <= k1; k++) moons.push(moonDay(k));
  // The first day of the 11th month: the last new moon day on or before the solstice.
  const eleventh = y => moons.filter(d => d <= solstice(y)).pop();
  const list = [];
  for (let y = FIRST_YEAR - 2; y <= LAST_YEAR + 1; y++) {
    const from = eleventh(y), to = eleventh(y + 1);
    const starts = moons.filter(d => d >= from && d < to);
    let leapAt = -1;
    if (starts.length === 13) {
      leapAt = starts.findIndex((d, i) => !majors.some(t => t >= d && t < (starts[i + 1] ?? to)));
      if (leapAt < 0) throw new Error(`no month without a major term in ${y}-${y + 1}`);
    } else if (starts.length !== 12) {
      throw new Error(`${starts.length} months between the solstices of ${y} and ${y + 1}`);
    }
    let num = 10;
    starts.forEach((start, i) => {
      const leap = i === leapAt;
      if (!leap) num = num % 12 + 1;
      list.push({ start, num, leap });
    });
  }
  return list;
}

// Lunar years FIRST_YEAR..LAST_YEAR: { year, start (day of 正月初一), months: [{ num, leap, days }] }.
export function lunarYears() {
  const list = months();
  const years = [];
  for (let i = 0; i < list.length - 1; i++) {
    const m = list[i];
    if (m.num === 1 && !m.leap) years.push({ year: new Date(m.start * 86400000).getUTCFullYear(), start: m.start, months: [] });
    if (years.length) years[years.length - 1].months.push({ num: m.num, leap: m.leap, days: list[i + 1].start - m.start });
  }
  return years.filter(y => y.year >= FIRST_YEAR && y.year <= LAST_YEAR);
}

// One year as 5 hex digits (the usual layout): bits 15..4 are months 1..12 (1 = 30 days), the low
// 4 bits the leap month (0: none), bit 16 the leap month's length.
export function encodeYear(y) {
  let v = 0;
  for (const m of y.months) {
    if (m.days !== 29 && m.days !== 30) throw new Error(`${y.year} month ${m.num}: ${m.days} days`);
    if (m.leap) v |= m.num | (m.days === 30 ? 0x10000 : 0);
    else if (m.days === 30) v |= 0x8000 >> (m.num - 1);
  }
  return v.toString(16).padStart(5, '0');
}

// Solar terms for Gregorian years FIRST_YEAR+1..LAST_YEAR: one digit per term, the day minus
// TERM_BASE[i] (0-3).
export const TERM_BASE = [4, 19, 3, 18, 4, 19, 4, 19, 4, 20, 4, 20, 6, 22, 6, 22, 6, 22, 7, 22, 6, 21, 6, 21];
export function termDigits(y) {
  return yearTerms(y).map((t, i) => {
    const d = new Date(t.day * 86400000).getUTCDate() - TERM_BASE[i];
    if (d < 0 || d > 3) throw new Error(`${y} term ${i}: day offset ${d}`);
    return d;
  }).join('');
}

export function dataLines() {
  const years = lunarYears();
  if (years[0].year !== FIRST_YEAR || years.length !== LAST_YEAR - FIRST_YEAR + 1) throw new Error('lunar years missing');
  const first = new Date(years[0].start * 86400000).toISOString().slice(0, 10);
  let terms = '';
  for (let y = FIRST_YEAR + 1; y <= LAST_YEAR; y++) terms += termDigits(y);
  return [
    `const LUNAR_START = '${first}';  // 正月初一 of ${FIRST_YEAR}`,
    `const LUNAR_YEARS = '${years.map(encodeYear).join('')}';`,
    `const TERM_BASE = [${TERM_BASE.join(', ')}];`,
    `const SOLAR_TERMS = '${terms}';  // ${FIRST_YEAR + 1}-${LAST_YEAR}`,
  ];
}

function main() {
  const arg = process.argv[2] || '';
  if (arg === '--times') {
    const fmt = ut => new Date((ut - UNIX_JD + zone(ut)) * 86400000).toISOString().slice(0, 19).replace('T', ' ');
    for (let y = FIRST_YEAR; y <= LAST_YEAR; y++) for (const t of yearTerms(y)) console.log(`T ${String(t.deg).padStart(3)} ${fmt(t.ut)}`);
    const k0 = Math.floor((FIRST_YEAR - 2000) * 12.3685), k1 = Math.ceil((LAST_YEAR + 1 - 2000) * 12.3685);
    for (let k = k0; k <= k1; k++) console.log(`M ${fmt(toUT(newMoon(k)))}`);
    return;
  }
  const lines = dataLines();
  if (arg !== '--write') { console.log(lines.join('\n')); return; }
  const file = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src', 'ui.html');
  let html = fs.readFileSync(file, 'utf8');
  for (const line of lines) {
    const head = line.slice(0, line.indexOf('='));
    const re = new RegExp(`^${head}=.*$`, 'm');
    if (!re.test(html)) throw new Error(`no "${head}=" line in src/ui.html`);
    html = html.replace(re, () => line);
  }
  fs.writeFileSync(file, html);
  console.log('src/ui.html updated');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
