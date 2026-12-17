// Lunar Calendar's logic that needs no Windows: settings.txt and the JSON the page gets.
// tests/core_test.cpp checks it; keep anything testable here, away from main.cpp.
#pragma once
#include <cstdint>
#include <string>
#include <string_view>
#include <vector>

namespace core {

inline bool IsWs(char c) { return c == ' ' || c == '\t' || c == '\n' || c == '\r'; }

inline std::string_view Trim(std::string_view s) {
  while (!s.empty() && IsWs(s.front())) s.remove_prefix(1);
  while (!s.empty() && IsWs(s.back())) s.remove_suffix(1);
  return s;
}

inline std::vector<std::string_view> Lines(std::string_view s) {
  std::vector<std::string_view> v;
  while (!s.empty()) {
    const size_t nl = s.find('\n');
    v.push_back(s.substr(0, nl));
    if (nl == std::string_view::npos) break;
    s.remove_prefix(nl + 1);
  }
  return v;
}

// Appends `s` as a JSON string. Bytes that aren't UTF-8 pass as they are; control characters
// are escaped.
inline void Json(std::string& o, std::string_view s) {
  static const char hex[] = "0123456789abcdef";
  o += '"';
  for (const char ch : s) {
    const unsigned char c = (unsigned char)ch;
    if (c == '"' || c == '\\') {
      o += '\\';
      o += ch;
    } else if (c == '\n') {
      o += "\\n";
    } else if (c == '\r') {
      o += "\\r";
    } else if (c == '\t') {
      o += "\\t";
    } else if (c < 0x20) {
      o += "\\u00";
      o += hex[c >> 4];
      o += hex[c & 15];
    } else {
      o += ch;
    }
  }
  o += '"';
}

// settings.txt: key=value lines. Unknown keys are ignored, so an older app reads a newer file.
// A new setting: add it to Settings, SetValue, SaveSettings and SettingsJson (and the page).
struct Settings {
  std::string lang = "auto";  // auto (follow Windows), en or zh-TW
  int week = 0;               // the first day of the week: 0 Sunday, 1 Monday
  std::string tab = "day";    // the side panel shown: day, convert or age
};

// Sets one setting from its key and text; false (and nothing changed) if either isn't right.
inline bool SetValue(Settings& s, std::string_view k, std::string_view v) {
  k = Trim(k);
  v = Trim(v);
  if (k == "lang") {
    s.lang = v == "en" || v == "zh-TW" ? std::string(v) : "auto";
    return true;
  }
  if (k == "week") {
    if (v != "0" && v != "1") return false;
    s.week = v == "1";
    return true;
  }
  if (k == "tab") {
    if (v != "day" && v != "convert" && v != "age") return false;
    s.tab = std::string(v);
    return true;
  }
  return false;
}

inline Settings LoadSettings(std::string_view text) {
  Settings s;
  for (auto line : Lines(text)) {
    const size_t eq = line.find('=');
    if (eq != std::string_view::npos) SetValue(s, line.substr(0, eq), line.substr(eq + 1));
  }
  return s;
}

inline std::string SaveSettings(const Settings& s) {
  return "lang=" + s.lang + "\nweek=" + (s.week ? "1" : "0") + "\ntab=" + s.tab + "\n";
}

// The settings as the page gets them.
inline std::string SettingsJson(const Settings& s) {
  std::string o = "{\"lang\":";
  Json(o, s.lang);
  o += ",\"week\":";
  o += s.week ? '1' : '0';
  o += ",\"tab\":";
  Json(o, s.tab);
  return o + "}";
}

}  // namespace core
