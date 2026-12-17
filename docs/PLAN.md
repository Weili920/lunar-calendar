# lunar-calendar — plan

Lunar Calendar (國曆農曆換算) is a small Windows calendar: a month page with Gregorian and Chinese
lunar dates, the 24 solar terms and Taiwan's festivals, a converter between Gregorian, lunar and
ROC (民國) dates, and an age calculator. Everything works offline from a table built into the page.

## v0.1 (2026-12-17)

### Window
- Opens centered at 1000×680 CSS px the first time, then where it was last closed (maximized
  too). Minimum 760×540. Starting it again shows the running copy's window.
- Browser behavior is off: no F5, Ctrl+F/P or zoom, no DevTools, dropped files are ignored, links
  never navigate the window, only text fields get a context menu.

### Month page
- Seven columns, six rows: the month and the days before and after it (dimmed; clicking one goes
  to its month). Sundays in red, Saturdays in blue; today has a red outline, the selected day a
  red fill.
- Each day: the Gregorian day; under it the lunar day (初一 … 三十), or the lunar month's name on
  the 1st (正月, 二月 … 十二月, 閏四月 for a leap month; in English "M4", "Leap 4"); under that one
  tag: a lunar festival (red), else a solar term (green), else a Gregorian festival (red).
  Hovering shows the day's whole summary.
- The header: ‹ ›, year (1900–2101) and month lists, Today, and the month's lunar year(s) with
  their animal and the ROC year (乙巳年（蛇） → 丙午年（馬）｜民國 115 年 when 正月 starts that month).
- Keys: arrows move the selected day (a week up or down), Page Up / Page Down a month (same day
  of the month, or its last day), Home today. The selection moves the page along.
- The week starts on Sunday (default) or Monday: the list at the top right.
- After midnight the page moves "today" on its own (checked every 30 seconds).

### Day panel
- The selected date, weekday and ROC year; the lunar date (十一月初九), the lunar year's 干支 and
  animal, and whether the lunar month is 大 (30 days) or 小 (29).
- 干支 of the year and of the day; the solar term that day; the next solar term and how far it is;
  the day's festivals.
- Copy: one line with all of it, e.g. `2026年12月17日 星期四｜民國 115 年｜農曆 丙午年 十一月初九｜生肖 馬`.

### Converter
- From Gregorian or from lunar (a switch). The year is typed as AD or ROC (民國 1 = 1912; ROC is
  refused for years before 1912). Months: 1–12, or for a lunar year its months in order with the
  leap month (閏六月) after its namesake. Days: the month's real length.
- The result: the Gregorian date with weekday, the ROC year, the lunar date, the animal, 干支 of
  the year and day, the solar term and festivals. "Show on the calendar" selects that day.
- Switching between Gregorian and lunar keeps the same day; a leap month that a new year doesn't
  have falls back to the regular month.
- Errors: a year outside 1900–2101 (ROC 1–190), and dates outside 1900-01-31 – 2101-01-28.

### Age
- A birthday given as a Gregorian or a lunar date (same picker as the converter), counted to
  today; a birthday after today is refused.
- Full age (足歲): years since the birthday; someone born on 29 February turns a year older on
  1 March in common years.
- Nominal age (虛歲): 1 at birth, one more at every Lunar New Year (lunar year now − lunar year of
  birth + 1).
- The animal and 干支 of the lunar birth year (the lunar new year, not 立春, is the boundary).
- The birthday in the other calendar, the next Gregorian birthday (29 February: 1 March in common
  years) and the next lunar birthday: a leap-month birthday is kept in the regular month of the
  same number, and the 30th falls back to the 29th in a 29-day month. Each with "in N days".

### Festivals
- Lunar (regular months only, not in a leap month): 春節 1/1, 天公生 1/9, 元宵節 1/15, 頭牙 2/2,
  端午節 5/5, 七夕 7/7, 中元節 7/15, 中秋節 8/15, 重陽節 9/9, 臘八 12/8, 尾牙 12/16, 送神 12/24,
  除夕 (the last day of the lunar year, 29th or 30th).
- Gregorian (Taiwan): 元旦 1/1, 和平紀念日 2/28, 婦女節 3/8, 植樹節 3/12, 青年節 3/29, 兒童節 4/4,
  勞動節 5/1, 母親節 (the second Sunday of May), 父親節 8/8, 教師節 9/28, 國慶日 10/10, 光復節
  10/25, 行憲紀念日 and 聖誕節 12/25. Names only: whether a day is off work isn't shown.
- 清明 shows as its solar term.

### The calendar data
- `tools/gen-lunar.mjs` computes it; `--write` puts four lines into `src/ui.html` (`LUNAR_START`,
  `LUNAR_YEARS`, `TERM_BASE`, `SOLAR_TERMS`) and `tests/core.test.js` checks that the page has what
  the generator makes.
  - `LUNAR_YEARS`: 5 hex digits per lunar year 1900–2100: bits 15..4 are months 1..12 (1 = 30 days),
    the low 4 bits the leap month (0: none), bit 16 the leap month's length. `LUNAR_START` is
    1900's 正月初一 (1900-01-31); later years follow from the lengths.
  - `SOLAR_TERMS`: 24 digits per Gregorian year 1901–2100, 小寒 to 冬至, each the term's day of
    the month minus `TERM_BASE[i]` (0–3).
- Astronomy (Jean Meeus, *Astronomical Algorithms*): new moons from chapter 49 (all periodic terms
  and A1–A14), the Sun's apparent longitude from VSOP87 Earth (the truncated series of appendix
  III) with the FK5 correction, nutation in longitude and aberration; ΔT from Espenak & Meeus.
  Checked against Meeus's examples 25.b and 49.a.
- Rules (GB/T 33661-2017): a day runs from midnight UTC+8 (Beijing local mean time, UTC+7:45:40,
  before 1929); a month starts on the day of the new moon; the month holding the winter solstice is
  the 11th; when 13 months lie between two 11th months, the first without a major term (中氣) is
  the leap month.
- Checked: every day 1901-02-19 – 2101-01-28 equals .NET's `ChineseLunisolarCalendar` (and
  `TaiwanLunisolarCalendar` from 1912), i.e. the Hong Kong Observatory's table, once four
  new moons are moved to the next day as that table has them: 1906-04-23 (Beijing time 23:52;
  the Qing almanac used an older theory), 2057-09-28 23:59:57, 2089-09-04 23:57:35 and 2097-08-07
  23:59:39 (UTC+8; within ΔT's uncertainty). Solar terms of 2024 and 2025 match the published
  times within a minute.

### Language
- Same as Windows (the first of the preferred languages: Traditional Chinese for
  zh-Hant/TW/HK/MO, else English), English or 繁體中文, chosen at the top right. In English the
  stems and branches are in pinyin (Bingwu), the lunar months numbered ("Month 11, day 9").

### Files
- `%LOCALAPPDATA%\LunarCalendar`: `settings.txt` (`lang`, `week` 0/1, `tab` day/convert/age),
  `window.bin` (the window's place) and WebView2's cache. Nothing is written next to the exe.
- `--data <folder>` (for tests): everything goes there instead, Copy writes `copied.txt` rather
  than the clipboard, and it runs alongside a normal copy.

### Page ↔ app messages
- Page to app (strings): `ready`, `lang:<auto|en|zh-TW>`, `set:<week|tab>=<value>`,
  `copy:<text>`, `quit`.
- App to page (JSON, field `t`): `boot` (`ui` the language in use, `version`, `settings`
  {lang, week, tab}, `test` true under `--data`), `toast` (`key`: `copyFail`).
