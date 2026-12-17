# lunar-calendar

A small Windows calendar that shows Gregorian and Chinese lunar dates side by side, with the 24
solar terms and Taiwan's festivals, and converts between Gregorian, lunar and ROC (民國) dates.
The interface is in English or Traditional Chinese (國曆農曆換算), following Windows.

- **One exe, nothing installed, no internet.** About 270 KB, using the WebView2 that ships with
  Windows 11. The lunar table is built in.
- **A month at a glance.** Every day shows its lunar date (the month's name on the 1st, 閏 for a
  leap month), the solar terms and the festivals: 春節, 元宵, 端午, 七夕, 中元, 中秋, 重陽, 尾牙, 除夕
  and more, plus Taiwan's Gregorian days such as 和平紀念日 and 國慶日.
- **Convert either way.** Gregorian to lunar and back, leap months included, with years typed as
  Western or ROC years. Each date comes with its weekday, the year's animal, and the year's and
  day's 干支.
- **Ages.** Full age (足歲) and nominal age (虛歲), the zodiac animal, and the next Gregorian and
  lunar birthdays.
- **1900 to 2100.** Lunar dates from 1900-01-31 to 2101-01-28; solar terms for 1901 to 2100.

## Use

1. Download `lunar-calendar.exe` from [Releases](../../releases) and run it.
2. Click a day to see it in the panel on the right. ‹ › or Page Up / Page Down change the month,
   the arrow keys move the day, Home goes back to today.
3. The panel's tabs: **Day** (the selected day in full, with a Copy button), **Convert**
   (Gregorian or lunar date in, both out) and **Age** (a Gregorian or lunar birthday).

The week can start on Sunday or Monday, and the language is chosen at the top right.

Windows SmartScreen may warn about an unknown publisher the first time, because the exe isn't
signed. Click "More info", then "Run anyway".

Settings are in `%LOCALAPPDATA%\LunarCalendar`. To uninstall, delete the exe and that folder.

**Requirements:** Windows 10 or 11 (x64) with the
[Microsoft Edge WebView2 Runtime](https://developer.microsoft.com/microsoft-edge/webview2/).
Windows 11 already has it.

## How it works

The lunar months and solar terms were computed by `tools/gen-lunar.mjs` from astronomy, using Jean
Meeus's *Astronomical Algorithms* (new moons from chapter 49, the Sun's position from VSOP87) and
Espenak & Meeus's ΔT, with the rules of the Chinese calendar standard GB/T 33661-2017: days in
UTC+8 (Beijing local time before 1929), months starting on the day of the new moon, the winter
solstice in the 11th month, and the first month without a major solar term as the leap month.

Every day from 1901 to 2100 matches the Hong Kong Observatory's table (as .NET's
`ChineseLunisolarCalendar` carries it). Four new moons fall within minutes of midnight, in 1906,
2057, 2089 and 2097; those follow the observatory's table. Dates that far ahead could still be
settled differently by future almanacs. See [docs/PLAN.md](docs/PLAN.md) for the details.

## Build

You need Visual Studio 2022 or later, or just the Build Tools, with the
**Desktop development with C++** workload. Then run:

```powershell
powershell -ExecutionPolicy Bypass -File build.ps1        # out\lunar-calendar.exe
powershell -ExecutionPolicy Bypass -File build.ps1 -Test  # tests of src\core.h
node tests/core.test.js                                   # tests of the calendar logic
node tools/gen-lunar.mjs --write                          # recompute the data in src\ui.html
```

The script downloads the WebView2 SDK from nuget.org into `third_party\` the first time. The icon
is drawn by `tools\make-icon.ps1`.
