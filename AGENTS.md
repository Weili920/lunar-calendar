# AGENTS.md

Project notes for coding agents. The full notes (in Traditional Chinese) are in [CLAUDE.md](CLAUDE.md);
the shared rules for every project here are in the parent folder's `CLAUDE.md`, and the rules for
parallel Codex/Claude work in `../.automation/README.md`.

- A C++ Win32 + WebView2 app: `build.ps1` -> `out\lunar-calendar.exe`; `build.ps1 -Test` runs `tests/core_test.cpp`.
- `src/ui.html` is the whole window; its pure section is tested by `node tests/core.test.js`.
- The lunar and solar-term data in `src/ui.html` come from `tools/gen-lunar.mjs --write`; the tests
  fail if the page and the generator disagree. The four near-midnight new moons in `NEXT_DAY` and the
  pre-1929 Beijing time in `zone` make it match the Hong Kong Observatory table: keep them.
- Days are counted from 1970-01-01 (`dayNum` / `fromDayNum`), never through local-time `Date`s.
- Every word is in `WORDS.en` and `WORDS['zh-TW']` (page) and `kEnglish` / `kChinese` (main.cpp).
- UI language: English and Traditional Chinese, following Windows, switchable.
- Real-exe tests: `--data <folder>` (Copy writes `copied.txt`), remote debugging, started minimized
  without activation (see CLAUDE.md).
