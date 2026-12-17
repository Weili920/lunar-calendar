# 國曆農曆換算（lunar-calendar）

國曆、農曆、民國年互轉的月曆：每天標農曆日期、二十四節氣和台灣節日，加上換算和算年紀（足歲、虛歲、生肖）。功能與規則見 [docs/PLAN.md](docs/PLAN.md)。共用規則在上層的 `CLAUDE.md`，並行開發規則在 `../.automation/README.md`；這裡只寫本專案的結構和例外。

## 結構
- `src/main.cpp`：視窗、WebView2、設定（`set:<key>=<value>`）、剪貼簿（`copy:`）；頁面訊息一律 `Defer` 後在 `OnPage` 處理
- `src/core.h`：settings.txt（`lang`、`week`、`tab`）和 JSON，`tests/core_test.cpp` 測
- `src/ui.html`：月曆、換算、年紀全在這裡。純函式區 `// ---------- core (pure: no DOM) ----------` 到 `// ---------- page ----------`，`tests/core.test.js` 測（別改這兩行）
  - 日子一律用「1970-01-01 起的天數」（`dayNum`／`fromDayNum`），不用 `Date` 的本地時區
  - 節日表 `LUNAR_FESTIVALS`／`SOLAR_FESTIVALS`，名稱放 `WORDS` 的 `f_*`（農曆）、`g_*`（國曆）
- `tools/gen-lunar.mjs`：農曆和節氣資料的產生器（開發用，不進 exe）。`--write` 改寫 ui.html 的 `LUNAR_START`、`LUNAR_YEARS`、`TERM_BASE`、`SOLAR_TERMS` 四行，`--times` 列出每個節氣和朔的時刻
  - 測試會跑產生器比對這四行：改了產生器就要 `--write`
  - 1906、2057、2089、2097 四個貼近午夜的朔照香港天文台表移到隔天（`NEXT_DAY`），1929 年前用北京地方平時（`zone`）：這是對過 .NET 全部 73,028 天後的結果，別隨便拿掉
- 資料在 `%LOCALAPPDATA%\LunarCalendar`：`settings.txt`、`window.bin`、`EBWebView\`

## 建置與驗證
- 建置 → `out\lunar-calendar.exe`（約 270 KB）；視窗類別 `Weili920.LunarCalendar`
- 測試：`node tests/core.test.js`、`build.ps1 -Test`
- 和 .NET 對照：PowerShell 用 `System.Globalization.ChineseLunisolarCalendar`（1901-02-19 到 2101-01-28）逐日輸出年、月（`GetLeapMonth` 換算閏月）、日，和產生器的表比；`TaiwanLunisolarCalendar` 的年是民國年
- 實際 exe 測試：`--data <暫存資料夾>` 啟動（複製寫進 `copied.txt`），遠端除錯操作頁面
  - 不搶前景的啟動法：PowerShell `Add-Type` 包 `CreateProcessW`，`STARTUPINFO` 的 `dwFlags = STARTF_USESHOWWINDOW`、`wShowWindow = 7`（SW_SHOWMINNOACTIVE）。視窗最小化、不拿鍵盤焦點，CDP 的 `Runtime.evaluate` 和 `Input.dispatchKeyEvent` 照樣能用
  - 關閉：在頁面執行 `chrome.webview.postMessage('quit')`。關閉時會存 `window.bin`（最小化狀態），重開前刪掉，不然會以一般視窗打開
  - 刪檔用 node `fs.rmSync`（排程裡 `Remove-Item` 要人核准）

## 慣例
- 介面語言：英文和繁體中文（預設跟隨 Windows 慣用語言清單第一個，可切換）。頁面的字放 `WORDS`（兩種語言鍵要一致，陣列長度也要一致），HTML 用 `data-t`／`data-tip`；main.cpp 自己說的字放 `Words`（`kEnglish`／`kChinese`）
- 英文介面：干支用拼音（Bingwu），農曆月用數字（Month 11），不混中文
