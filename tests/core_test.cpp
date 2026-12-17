// Tests of src/core.h. Run from the repo root: powershell -ExecutionPolicy Bypass -File build.ps1 -Test
#include <cstdio>

#include "core.h"

static int g_fail = 0, g_pass = 0;

#define CHECK(...)                                                      \
  do {                                                                  \
    if (__VA_ARGS__) {                                                  \
      g_pass++;                                                         \
    } else {                                                            \
      g_fail++;                                                         \
      std::printf("FAIL %s:%d  %s\n", __FILE__, __LINE__, #__VA_ARGS__); \
    }                                                                   \
  } while (0)

using namespace core;

static std::string J(std::string_view s) {
  std::string o;
  Json(o, s);
  return o;
}

int main() {
  CHECK(J("a\"b\\c\n\x01") == "\"a\\\"b\\\\c\\n\\u0001\"");
  CHECK(J("中文") == "\"中文\"");
  CHECK(Trim("  x \r\n") == "x");
  CHECK(Lines("a\nb").size() == 2 && Lines("").empty());

  CHECK(LoadSettings("").lang == "auto");
  CHECK(LoadSettings("").week == 0 && LoadSettings("").tab == "day");
  CHECK(LoadSettings("lang=zh-TW\r\n").lang == "zh-TW");
  CHECK(LoadSettings("lang=fr").lang == "auto");
  CHECK(LoadSettings("junk\nother=1\nlang = en").lang == "en");
  CHECK(LoadSettings("week=1\r\ntab=age\r\n").week == 1 && LoadSettings("tab=age").tab == "age");
  CHECK(LoadSettings("week=2\ntab=x").week == 0 && LoadSettings("tab=x").tab == "day");

  Settings s;
  s.lang = "en";
  s.week = 1;
  s.tab = "convert";
  const Settings r = LoadSettings(SaveSettings(s));
  CHECK(r.lang == "en" && r.week == 1 && r.tab == "convert");
  CHECK(SettingsJson(s) == "{\"lang\":\"en\",\"week\":1,\"tab\":\"convert\"}");
  CHECK(!SetValue(s, "week", "yes") && s.week == 1);
  CHECK(!SetValue(s, "tab", "") && s.tab == "convert");
  CHECK(!SetValue(s, "colour", "red"));
  CHECK(SetValue(s, " week ", " 0 ") && s.week == 0);

  std::printf("%d passed, %d failed\n", g_pass, g_fail);
  return g_fail ? 1 : 0;
}
