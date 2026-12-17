// Checks the pure functions of src/ui.html: the code between its "core" and "page" marker lines.
// Run: node tests/core.test.js
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { execFileSync } = require('child_process');
const assert = require('assert/strict');

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'src', 'ui.html'), 'utf8').replace(/\r\n/g, '\n');  // CRLF on a Windows checkout
const from = html.indexOf('// ---------- core (pure: no DOM) ----------');
const to = html.indexOf('// ---------- page ----------');
assert.ok(from > 0 && to > from, 'marker lines not found in src/ui.html');
const ctx = vm.createContext({});
vm.runInContext(html.slice(from, to), ctx);
const get = name => vm.runInContext(name, ctx);

let failed = 0, passed = 0;
function test(name, fn) {
  try {
    fn();
    passed++;
  } catch (e) {
    failed++;
    console.log(`FAIL ${name}\n  ${e.message.split('\n').join('\n  ')}`);
  }
}

const WORDS = get('WORDS'), setLanguage = get('setLanguage'), tr = get('tr');
const dayNum = get('dayNum'), fromDayNum = get('fromDayNum'), weekday = get('weekday');
const toLunar = get('toLunar'), fromLunar = get('fromLunar'), lunarRange = get('lunarRange'), lunarMonths = get('lunarMonths');
const termsOf = get('termsOf'), termOn = get('termOn'), nextTerm = get('nextTerm');
const yearCycle = get('yearCycle'), dayCycle = get('dayCycle'), zodiac = get('zodiac'), festivals = get('festivals');
const fullAge = get('fullAge'), nominalAge = get('nominalAge'), nextSolarBirthday = get('nextSolarBirthday'), nextLunarBirthday = get('nextLunarBirthday');
const lunarDayName = get('lunarDayName'), lunarText = get('lunarText'), cellLunarText = get('cellLunarText'), solarText = get('solarText');
const rocText = get('rocText'), monthInfo = get('monthInfo'), daySummary = get('daySummary'), monthGrid = get('monthGrid');
const pickYear = get('pickYear'), monthChoices = get('monthChoices'), dayCount = get('dayCount'), resolvePick = get('resolvePick'), pickOf = get('pickOf');

const D = s => { const [y, m, d] = s.split('-').map(Number); return dayNum(y, m, d); };
const iso = n => { const s = fromDayNum(n); return `${s.y}-${String(s.m).padStart(2, '0')}-${String(s.d).padStart(2, '0')}`; };
const L = s => { const l = toLunar(D(s)); return l && `${l.year}/${l.leap ? 'L' : ''}${l.month}/${l.day}`; };

test('both languages have the same words', () => {
  assert.deepEqual(Object.keys(WORDS['zh-TW']).sort(), Object.keys(WORDS.en).sort());
  for (const k of Object.keys(WORDS.en)) {
    if (Array.isArray(WORDS.en[k])) assert.equal(WORDS['zh-TW'][k].length, WORDS.en[k].length, k);
  }
});

test('every data-t and data-tip key exists', () => {
  for (const m of html.matchAll(/data-(?:t|tip)="([^"]+)"/g)) assert.ok(WORDS.en[m[1]] !== undefined, m[1]);
});

test('every festival key has words', () => {
  for (const k of Object.values(get('LUNAR_FESTIVALS'))) assert.ok(WORDS.en[k] && WORDS['zh-TW'][k], k);
  for (const ks of Object.values(get('SOLAR_FESTIVALS'))) for (const k of ks) assert.ok(WORDS.en[k] && WORDS['zh-TW'][k], k);
  for (const k of ['f_eve', 'g_mother']) assert.ok(WORDS.en[k] && WORDS['zh-TW'][k], k);
});

test('the data lines are what tools/gen-lunar.mjs makes', () => {
  const lines = execFileSync(process.execPath, [path.join(root, 'tools', 'gen-lunar.mjs')], { encoding: 'utf8' }).trim().split(/\r?\n/);
  assert.equal(lines.length, 4);
  for (const line of lines) assert.ok(html.includes('\n' + line + '\n'), 'src/ui.html lacks: ' + line.slice(0, 60) + ' (run node tools/gen-lunar.mjs --write)');
});

test('day numbers and weekdays', () => {
  assert.equal(dayNum(1970, 1, 1), 0);
  assert.deepEqual({ ...fromDayNum(D('2026-12-17')) }, { y: 2026, m: 12, d: 17 });
  assert.equal(weekday(D('2026-12-17')), 4);  // Thursday
  assert.equal(weekday(D('1900-01-01')), 1);  // Monday
  for (let n = D('1899-12-25'); n < D('1900-01-10'); n++) assert.equal(D(iso(n)), n);
});

test('the table covers 1900-01-31 to 2101-01-28', () => {
  const r = lunarRange();
  assert.equal(iso(r.min), '1900-01-31');
  assert.equal(iso(r.max), '2101-01-28');
  assert.equal(toLunar(r.min - 1), null);
  assert.equal(toLunar(r.max + 1), null);
  assert.equal(L('1900-01-31'), '1900/1/1');
  assert.equal(L('2101-01-28'), '2100/12/29');
});

test('lunar dates (as the Hong Kong Observatory / .NET tables have them)', () => {
  const want = {
    '1901-02-19': '1901/1/1', '1914-11-17': '1914/10/1', '1984-02-02': '1984/1/1', '2000-02-04': '1999/12/29',
    '2000-02-05': '2000/1/1', '2020-05-23': '2020/L4/1', '2023-03-22': '2023/L2/1', '2024-09-17': '2024/8/15',
    '2025-01-28': '2024/12/29', '2025-07-25': '2025/L6/1', '2026-12-17': '2026/11/9', '2033-12-22': '2033/L11/1',
    '2034-01-20': '2033/12/1', '2057-09-28': '2057/8/30', '2057-09-29': '2057/9/1',
  };
  for (const [s, l] of Object.entries(want)) assert.equal(L(s), l, s);
});

test('Lunar New Year 2020-2030 and leap months', () => {
  for (const s of ['2020-01-25', '2021-02-12', '2022-02-01', '2023-01-22', '2024-02-10', '2025-01-29', '2026-02-17',
    '2027-02-06', '2028-01-26', '2029-02-13', '2030-02-03']) assert.equal(L(s), s.slice(0, 4) + '/1/1', s);
  const leaps = { 2020: 4, 2021: 0, 2023: 2, 2025: 6, 2028: 5, 2031: 3, 2033: 11 };
  for (const [y, m] of Object.entries(leaps)) {
    const ms = lunarMonths(Number(y));
    assert.equal(ms.length, m ? 13 : 12, y);
    assert.equal((ms.find(x => x.leap) || { month: 0 }).month, m, y);
  }
});

test('fromLunar undoes toLunar on every day', () => {
  const r = lunarRange();
  for (let n = r.min; n <= r.max; n++) {
    const l = toLunar(n);
    if (fromLunar(l.year, l.month, l.leap, l.day) !== n) assert.fail(`${iso(n)}: ${JSON.stringify(l)}`);
  }
});

test('fromLunar refuses dates that do not exist', () => {
  assert.equal(fromLunar(2024, 4, true, 1), null);     // no leap month in 2024
  assert.equal(fromLunar(2023, 2, true, 30), null);    // 閏二月 2023 has 29 days
  assert.equal(iso(fromLunar(2023, 2, true, 29)), '2023-04-19');
  assert.equal(fromLunar(2024, 13, false, 1), null);
  assert.equal(fromLunar(2024, 1, false, 0), null);
  assert.equal(fromLunar(1899, 1, false, 1), null);
  assert.equal(fromLunar(2101, 1, false, 1), null);
});

test('solar terms', () => {
  const t2024 = termsOf(2024).map(iso);
  assert.equal(t2024.length, 24);
  assert.equal(t2024[2], '2024-02-04');   // 立春
  assert.equal(t2024[5], '2024-03-20');   // 春分
  assert.equal(t2024[6], '2024-04-04');   // 清明
  assert.equal(t2024[11], '2024-06-21');  // 夏至
  assert.equal(t2024[17], '2024-09-22');  // 秋分
  assert.equal(t2024[23], '2024-12-21');  // 冬至
  assert.equal(iso(termsOf(2025)[2]), '2025-02-03');
  assert.equal(iso(termsOf(2025)[23]), '2025-12-21');
  assert.equal(termsOf(1900), null);
  assert.equal(termsOf(2101), null);
  assert.ok(termsOf(1901) && termsOf(2100));
  assert.equal(termOn(D('2024-02-04')), 2);
  assert.equal(termOn(D('2024-02-05')), -1);
  const nt = nextTerm(D('2026-12-17'));
  assert.equal(nt.index, 23);
  assert.equal(iso(nt.day), '2026-12-22');
  assert.equal(nextTerm(D('2024-12-21')).index, 0);  // after 冬至: next year's 小寒
  for (let y = 1901; y <= 2100; y++) {
    const t = termsOf(y);
    for (let k = 1; k < 24; k++) assert.ok(t[k] - t[k - 1] >= 13 && t[k] - t[k - 1] <= 17, `${y} term ${k}`);
  }
});

test('every 11th month holds the winter solstice', () => {
  for (let y = 1901; y <= 2100; y++) {
    const l = toLunar(termsOf(y)[23]);
    assert.ok(l.month === 11 && !l.leap, `${y}: ${JSON.stringify(l)}`);
  }
});

test('stems, branches and zodiac', () => {
  setLanguage('zh-TW');
  assert.equal(yearCycle(1984), '甲子');
  assert.equal(yearCycle(2024), '甲辰');
  assert.equal(yearCycle(2026), '丙午');
  assert.equal(dayCycle(D('1949-10-01')), '甲子');
  assert.equal(dayCycle(D('2000-01-01')), '戊午');
  assert.equal(dayCycle(D('1900-01-01')), '甲戌');
  assert.equal(zodiac(2026), '馬');
  assert.equal(zodiac(1900), '鼠');
  setLanguage('en');
  assert.equal(yearCycle(2026), 'Bingwu');
  assert.equal(zodiac(2024), 'Dragon');
});

test('festivals', () => {
  assert.deepEqual([...festivals(D('2024-02-10'))], ['f_spring']);
  assert.deepEqual([...festivals(D('2025-01-28'))], ['f_eve']);
  assert.deepEqual([...festivals(D('2024-02-09'))], ['f_eve']);
  assert.deepEqual([...festivals(D('2024-09-17'))], ['f_moon']);
  assert.deepEqual([...festivals(D('2025-10-06'))], ['f_moon']);
  assert.deepEqual([...festivals(D('2025-05-31'))], ['f_dragon']);
  assert.deepEqual([...festivals(D('2026-05-10'))], ['g_mother']);
  assert.deepEqual([...festivals(D('2026-05-03'))], []);
  assert.deepEqual([...festivals(D('2026-12-25'))], ['g_constitution', 'g_christmas']);
  assert.deepEqual([...festivals(D('2026-10-10'))], ['g_national']);
  // a festival day in a leap month isn't one: 2025 閏六月 has no festival; 2023 閏二月初二 isn't 頭牙
  assert.deepEqual([...festivals(fromLunar(2023, 2, true, 2))], []);
  assert.deepEqual([...festivals(fromLunar(2023, 2, false, 2))], ['f_toya']);
  // 除夕 on the 29th when the 12th month is short
  const eve = D('2025-01-28');
  assert.equal(toLunar(eve).day, 29);
});

test('ages', () => {
  assert.equal(fullAge(D('2000-02-29'), D('2025-02-28')), 24);
  assert.equal(fullAge(D('2000-02-29'), D('2025-03-01')), 25);
  assert.equal(fullAge(D('2000-02-29'), D('2024-02-29')), 24);
  assert.equal(fullAge(D('1990-12-17'), D('2026-12-17')), 36);
  assert.equal(fullAge(D('1990-12-18'), D('2026-12-17')), 35);
  assert.equal(nominalAge(D('2025-01-20'), D('2025-01-28')), 1);  // born before 2025's new year
  assert.equal(nominalAge(D('2025-01-20'), D('2025-01-29')), 2);  // a new year: one more
  assert.equal(nominalAge(D('2000-02-29'), D('2026-12-17')), 27);
  let b = nextSolarBirthday(D('2000-02-29'), D('2026-12-17'));
  assert.equal(iso(b.day), '2027-03-01');
  assert.equal(b.age, 27);
  b = nextSolarBirthday(D('2000-02-29'), D('2027-12-17'));
  assert.equal(iso(b.day), '2028-02-29');
  b = nextSolarBirthday(D('1990-12-17'), D('2026-12-17'));
  assert.equal(iso(b.day), '2026-12-17');
  assert.equal(b.age, 36);
  // lunar birthdays: born 2025 閏六月十五 -> 六月十五; born on a 30th -> the 29th of a short month
  let n = nextLunarBirthday(fromLunar(2025, 6, true, 15), D('2026-01-01'));
  assert.equal(iso(n.day), iso(fromLunar(2026, 6, false, 15)));
  const twelfth = y => lunarMonths(y).find(m => m.month === 12 && !m.leap).days;
  let y = 2000;
  while (!(twelfth(y) === 30 && twelfth(y + 1) === 29)) y++;
  n = nextLunarBirthday(fromLunar(y, 12, false, 30), fromLunar(y + 1, 1, false, 1));
  assert.equal(iso(n.day), iso(fromLunar(y + 1, 12, false, 29)));
  n = nextLunarBirthday(D('2026-12-17'), D('2026-12-17'));
  assert.equal(iso(n.day), '2026-12-17');
});

test('names in Chinese', () => {
  setLanguage('zh-TW');
  assert.deepEqual([1, 10, 11, 19, 20, 21, 29, 30].map(lunarDayName), ['初一', '初十', '十一', '十九', '二十', '廿一', '廿九', '三十']);
  assert.equal(lunarText(toLunar(D('2026-12-17'))), '丙午年 十一月初九');
  assert.equal(lunarText(toLunar(D('2025-07-25'))), '乙巳年 閏六月初一');
  assert.equal(cellLunarText(toLunar(D('2025-07-25'))), '閏六月');
  assert.equal(cellLunarText(toLunar(D('2024-02-10'))), '正月');
  assert.equal(cellLunarText(toLunar(D('2024-02-11'))), '初二');
  assert.equal(solarText(D('2026-12-17')), '2026年12月17日 星期四');
  assert.equal(rocText(2026), '民國 115 年');
  assert.equal(rocText(1912), '民國 1 年');
  assert.equal(rocText(1911), '民國前 1 年');
  assert.equal(monthInfo(2026, 12), '丙午年（馬）｜民國 115 年');
  assert.equal(monthInfo(2026, 2), '乙巳年（蛇） → 丙午年（馬）｜民國 115 年');
  assert.equal(monthInfo(1900, 1), '庚子年（鼠）｜民國前 12 年');  // the table starts on 1900-01-31
  assert.equal(monthInfo(2101, 2), '民國 190 年');                 // and ends on 2101-01-28
  setLanguage('en');
  assert.equal(monthInfo(2026, 2), 'Yisi (Snake) → Bingwu (Horse) | ROC year 115');
  setLanguage('zh-TW');
  assert.equal(daySummary(D('2024-02-04')), '2024年2月4日 星期日｜民國 113 年｜農曆 癸卯年 十二月廿五｜生肖 兔｜節氣 立春');
  assert.equal(daySummary(D('2026-12-25')), '2026年12月25日 星期五｜民國 115 年｜農曆 丙午年 十一月十七｜生肖 馬｜行憲紀念日、聖誕節');
  setLanguage('en');
});

test('names in English', () => {
  setLanguage('en');
  assert.equal(lunarText(toLunar(D('2026-12-17'))), 'Month 11, day 9 · Bingwu year');
  assert.equal(cellLunarText(toLunar(D('2025-07-25'))), 'Leap 6');
  assert.equal(solarText(D('2026-12-17')), 'Thursday, December 17, 2026');
  assert.equal(rocText(2026), 'ROC year 115');
  assert.equal(tr('inDays', 3), 'in 3 days');
});

test('month grid', () => {
  const g = monthGrid(2026, 12, 0);
  assert.equal(g.length, 42);
  assert.equal(iso(g[0]), '2026-11-29');  // Dec 1 is a Tuesday
  assert.equal(iso(monthGrid(2026, 12, 1)[0]), '2026-11-30');
  assert.equal(iso(monthGrid(2026, 11, 0)[0]), '2026-11-01');  // Nov 1 is a Sunday
  assert.equal(iso(monthGrid(2026, 11, 1)[0]), '2026-10-26');
});

test('pickers', () => {
  setLanguage('zh-TW');
  assert.deepEqual({ ...pickYear('115', 'roc') }, { year: 2026 });
  assert.deepEqual({ ...pickYear(' 2026 ', 'ad') }, { year: 2026 });
  assert.equal(pickYear('0', 'roc').error, 'errRoc');
  assert.equal(pickYear('1899', 'ad').error, 'errYear');
  assert.equal(pickYear('191', 'roc').error, 'errYear');
  assert.equal(pickYear('20x6', 'ad').error, 'errYear');
  assert.equal(pickYear('', 'ad').error, 'errYear');
  const m2025 = monthChoices('lunar', 2025);
  assert.equal(m2025.length, 13);
  assert.deepEqual({ ...m2025[6] }, { value: '6L', label: '閏六月' });
  assert.equal(monthChoices('solar', 2025).length, 12);
  assert.equal(monthChoices('lunar', 2101).length, 0);
  assert.equal(dayCount('solar', 2024, '2'), 29);
  assert.equal(dayCount('lunar', 2023, '2L'), 29);
  assert.equal(iso(resolvePick('lunar', 2025, '6L', 1).day), '2025-07-25');
  assert.equal(iso(resolvePick('solar', 2026, '12', 17).day), '2026-12-17');
  assert.equal(resolvePick('solar', 2026, '2', 30).error, 'errRange');
  assert.equal(resolvePick('solar', 1900, '1', 30).error, 'errRange');
  assert.equal(resolvePick('solar', 2101, '1', 29).error, 'errRange');
  assert.ok(resolvePick('solar', 2101, '1', 28).day);
  assert.deepEqual({ ...pickOf('lunar', D('2025-07-25')) }, { year: 2025, value: '6L', day: 1 });
  assert.deepEqual({ ...pickOf('solar', D('2025-07-25')) }, { year: 2025, value: '7', day: 25 });
  assert.equal(pickOf('lunar', D('1900-01-01')), null);
  setLanguage('en');
});

console.log(`${passed} passed, ${failed} failed`);
process.exitCode = failed ? 1 : 0;
