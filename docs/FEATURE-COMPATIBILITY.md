# Feature Compatibility Matrix

SiteDeck is built with strict technical honesty. Because SiteDeck runs as a standards-compliant Web Application and Progressive Web App (PWA), some capabilities work identically to native wrappers while others are governed by browser security boundaries (`X-Frame-Options`, `Content-Security-Policy`, Same-Origin Policy, and cookie-jar scoping).

---

## Platform Capability Comparison

| Capability | Desktop Browser / Installed PWA | iPhone Safari ("Add to Home Screen" Web App) | Future Native iOS Wrapper (`SwiftUI` + `WKWebView`) |
| :--- | :--- | :--- | :--- |
| **Save Unlimited Websites & Custom URLs** | **Supported** (IndexedDB local workspace, tested with 120+ sites) | **Supported** (Isolated Home Screen Web App storage, ~60% disk quota on iOS 17+) | **Supported** (SQLite / SwiftData / CoreData) |
| **Custom Icons (Upload, Glyph, Monogram, Origin Favicon)** | **Supported** (Resized PNG data URLs + vector glyphs + direct `/favicon.ico`) | **Supported** | **Supported** |
| **Collections, Categories, Favorites, Search & 4 View Modes** | **Supported** (Large Grid, Compact Grid, List, Categorized + DnD sort) | **Supported** (Touch-first cards + safe-area bottom bar) | **Supported** |
| **Portable JSON Backup, Export & Zod-Validated Restore** | **Supported** (Download `.json`, Copy/Paste JSON, Merge or Replace) | **Supported** | **Supported** (Compatible with `sitedeck-backup` v1 JSON) |
| **Standalone Fullscreen App Shell (No Browser Address Bar)** | **Supported** (via Desktop PWA install) | **Supported** (`navigator.standalone === true` via Share → Add to Home Screen) | **Supported** (Native iOS app binary) |
| **Embedded In-App Viewing (`<iframe>` vs `WKWebView`)** | **Conditional** — Works for frame-friendly sites; blocked when target site sends `X-Frame-Options: DENY/SAMEORIGIN` or restrictive `CSP: frame-ancestors` | **Conditional** — Same standard iframe security rules apply inside Home Screen web apps | **Full** — `WKWebView` is a top-level browser context and ignores `X-Frame-Options` / `frame-ancestors` |
| **Dedicated Window / Tab Fallback for Frame-Blocked Sites** | **Supported** (`window.open` app-chrome popup window or new tab, plus `Always Open Externally` memory) | **Supported** (Opens in Safari / in-app sheet cleanly without blank screens) | **Not Needed** (Renders directly inside `WKWebView`) |
| **Cross-Origin Back / Forward History Controls** | **Same-Origin / Session Step Only** — Browser SOP prevents reading cross-origin iframe URLs or history stack depth | **Same-Origin / Session Step Only** | **Full** — `WKWebView.canGoBack`, `canGoForward`, and `backForwardList` inspect full navigation state |
| **Duplicate Entries for the Same Website** | **Supported (Shared Browser Cookie Jar)** — Separate cards, icons, titles, notes & deep-link URLs (e.g. `/mail/u/0/` vs `/mail/u/1/`) | **Supported (Shared Home Screen Cookie Jar)** | **Full Per-Entry Session Isolation** — `WKWebsiteDataStore(forIdentifier: UUID)` gives each card an independent cookie & IndexedDB jar |
| **Screen Wake Lock (Keep Screen Awake)** | **Supported** (`navigator.wakeLock.request('screen')` on Chromium, Edge, Safari 16.4+) | **Supported on iOS 18.4+** (Fixed for Home Screen web apps in WebKit) | **Full** (`UIApplication.shared.isIdleTimerDisabled = true`) |
| **Workspace Sleep Timer** | **Supported** (Live countdown + Web Audio chime + notification; cannot force-pause cross-origin tabs due to SOP) | **Supported** (While foregrounded / Wake-Locked; iOS suspends background web timers) | **Full** (Background `AVAudioSession` fade-out + `WKWebView.pauseAllMediaPlayback()`) |
| **Background Audio, Lock Screen & CarPlay Media Controls** | **Browser-Managed** — Controlled by the target site's own Media Session when playing in its tab/window | **Limited** — iOS suspends Home Screen web app audio on app switch more aggressively than native audio apps | **Full** (`UIBackgroundModes: audio` + `AVAudioSession.Category.playback` + `MPRemoteCommandCenter`) |
| **Privacy & Content Protection** | **URL Sanitization + Tracking Param Stripping + `no-referrer` + Zero Telemetry** (Cannot intercept cross-origin network subresources) | **Same** (Plus any system-wide Safari Content Blockers for external tabs) | **Full Network Content Blocking** (`WKContentRuleListStore` declarative ad/tracker filter lists + `WKUserScript`) |
| **Individual iOS Home Screen Icon Per Saved Website** | **N/A** (Desktop browsers can install SiteDeck itself as an app) | **SiteDeck Installs as One Unified Home Screen App** (Web apps cannot programmatically mint extra Home Screen icons) | **Partial via Apple Shortcuts** (Deep-link URL scheme `sitedeck://open/<id>` paired with iOS Shortcuts "Add to Home Screen") |

---

## Why SiteDeck Never Fakes Browser-Restricted Toggles

During competitor analysis (`docs/COMPETITOR-RESEARCH.md`), we observed that native wrappers (`anyPWA`, `Beryllium`, `WebCatalog`, `Native Alpha`) rely on OS-level WebView APIs (`WKWebsiteDataStore`, `WKContentRuleListStore`, `AVAudioSession`) that browsers intentionally withhold from web pages to prevent cross-site data theft (XS-Leaks and clickjacking).

Accordingly, SiteDeck:
- **Never** displays a fake "Ad Blocker" toggle that claims to filter third-party iframe traffic from JavaScript. Instead, it provides genuine **Tracking Query Parameter Stripping**, **`no-referrer` Launch Protection**, and **Hardened Iframe Sandboxing**.
- **Never** claims two duplicate web entries have isolated cookies in a browser PWA. Instead, it clearly explains shared cookie storage and suggests multi-account path URLs (such as `/u/0/` and `/u/1/`) where supported.
- **Never** leaves users staring at a broken white `<iframe>` when a site sends `X-Frame-Options: DENY`. Instead, it provides immediate Direct Launch actions and remembers per-site launch preferences.
