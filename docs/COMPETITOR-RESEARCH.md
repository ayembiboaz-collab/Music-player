# Competitor Research & Market Analysis — Website-Wrapper & Web-App Launcher Platforms

**Research Date:** 2026-12-01  
**Target Product:** SiteDeck (Progressive Web App & Personal Website-Wrapper Workspace)

---

## 1. Executive Summary

Website-wrapper applications ("site-specific browsers", web-app containers, and personal PWA launchers) exist because traditional web browsers optimize for transient multi-tab browsing rather than persistent, distraction-free application usage. Across iOS, iPadOS, macOS, Windows, Linux, and Android, users want to turn websites—ranging from media players (Spotify, YouTube, YouTube Music) to productivity suites (Gmail, Notion, Linear, ChatGPT, internal dashboards)—into dedicated, icon-driven, configurable app experiences.

Before architecting **SiteDeck**, we researched **11 commercial products, platform mechanisms, and open-source projects** across mobile and desktop ecosystems. This document records verified capabilities, pricing models, UX patterns, architectural limits, and user pain points, and maps how SiteDeck synthesizes the strongest legitimate capabilities within web-platform security boundaries while charting a clear path toward a future native SwiftUI + `WKWebView` companion.

---

## 2. Detailed Competitor Profiles

### 2.1 anyPWA (iOS / iPadOS / macOS Apple Silicon)
- **Developer:** Adam Wallner
- **Platform:** Native SwiftUI + WebKit (`WKWebView`), requires iOS 17.0+ (iOS 18.0+ for Shortcuts icon helper), visionOS 1.0+, Apple Silicon Macs.
- **Main Functionality:** Opens saved websites as standalone fullscreen apps inside a native WebKit container without browser chrome, paired with ad filtering and media enhancements.
- **Best Features:**
  - **Per-App Session Isolation:** Uses persistent `WKWebsiteDataStore` instances so adding the same site twice keeps independent cookies and storage (multi-account logins).
  - **Media Continuity:** Background audio playback, Lock Screen / Control Center / CarPlay integration, Picture-in-Picture, configurable skip/track buttons, and a built-in sleep timer (up to 12 hours).
  - **Content Filtering:** Built-in community filter lists (`WKContentRuleList` + cosmetic rules) with per-site toggles and optional SponsorBlock integration.
  - **Accessibility & Ergonomics:** Per-website page zoom and text size persistence; Home Screen widgets and Apple Shortcuts setup guide for direct launching.
  - **Privacy Posture:** No account required, zero analytics/telemetry, library stays on-device.
- **Weaknesses & Limitations:**
  - **Paywalled Core Library:** Only **1 saved website is free**; saving multiple websites or rearranging the library requires the *Unlimited Websites* IAP ($4.99 USD), *Media Controls* costs $2.99 USD, and *SponsorBlock* costs $2.99 USD.
  - **WebKit / Auth Constraints:** Passkeys were unsupported inside its `WKWebView` (requiring fallback Google sign-in flows in v1.2.0); service-specific media features rely on target website DOM structures that break when Spotify or YouTube ship updates.
  - **Platform Lock-in:** Apple-only; no browser-accessible workspace, Windows, Linux, or Android support, and no documented open JSON backup/portability format.
- **Sources:**
  - Apple App Store (`id6812878208`): https://apps.apple.com/ml/app/anypwa/id6812878208
  - Developer release post & technical Q&A: https://www.reddit.com/r/SideProject/comments/1x2oeqf/anypwa_adfree_youtube_youtube_music_and_spotify/

---

### 2.2 WebNest (iOS / iPadOS / Android & Open-Source Desktop Prototype)
- **Developer:** Unit Villa Ltd. (mobile App Store `id6760178634`) / `meghanni/webnest` (Linux Electron prototype)
- **Main Functionality:** Mobile and desktop web-app launcher that replaces bookmark clutter with an iOS-inspired icon grid and fullscreen browser shell.
- **Best Features:**
  - **SpringBoard-Style Grid:** Familiar, clean app-icon grid with labels and quick search.
  - **Automatic Favicon Detection + Custom Icons:** Fetches site favicons automatically and allows custom icon overrides.
  - **State & Resilience:** Saves last visited page state, includes a dedicated offline fallback screen, and offers trash/archive management before permanent deletion.
  - **Desktop Prototype (`meghanni/webnest`):** Demonstrates versioned JSON configuration export/import and HTTPS-by-default URL validation (allowing HTTP for localhost/LAN).
- **Weaknesses & Limitations:**
  - Limited view density options (primarily single icon grid).
  - Minimal per-website advanced configuration or workspace/collection grouping on mobile.
- **Sources:**
  - Official Website: https://webnest.ing/
  - Apple App Store (`id6760178634`): https://apps.apple.com/us/app/webnest/id6760178634
  - Open-Source Desktop Prototype: https://github.com/meghanni/webnest

---

### 2.3 WebApp for iOS (iOS / iPadOS)
- **App Store ID:** `1486157948`
- **Main Functionality:** Fullscreen website wrapper focused on multitasking workspaces and side-by-side dashboard monitoring.
- **Best Features:**
  - **Multi-Pane Split Workspace:** Supports 1, 2, 3, or 4 simultaneous web panes with resizable splitters.
  - **Keep Screen Awake:** Prevents device auto-lock while monitoring dashboards or media.
  - **Workspace Config Sharing:** Exports full layout and pane URL configurations.
  - **Smart External Scheme Handling:** Routes `mailto:`, `tel:`, `sms:`, and App Store links cleanly to system handlers.
- **Weaknesses & Limitations:**
  - Multi-pane layouts and advanced customization moved behind a **Pro subscription** in v2.0+.
  - Utilitarian interface focused on pane splitters rather than a polished personal library with collections, rich iconography, and metadata.
- **Sources:**
  - Apple App Store (`id1486157948`): https://apps.apple.com/se/app/webapp/id1486157948?l=en-GB

---

### 2.4 Beryllium (Open-Source iOS / iPadOS Wrapper)
- **Repository:** `SeanEmcee/beryllium` (Swift 5.9, XcodeGen, `WKWebView`)
- **Main Functionality:** Open-source native iOS/iPadOS container for wrapping websites with dedicated navigation controls, plus a CLI/GitHub Actions single-site IPA generator.
- **Best Features:**
  - **Icon Flexibility:** Photo picker custom upload, auto-fetched favicon, or deterministic color + letter monogram fallback.
  - **Per-Site Container Settings:** Orientation lock (portrait/landscape/auto), fullscreen status-bar hiding, and inline media playback toggles.
  - **Deep Linking & Shortcuts:** `URLSchemeHandler` and `ShortcutManager` for launching saved sites from iOS Home Screen shortcuts.
  - **100% Free & Open Source.**
- **Weaknesses & Limitations:**
  - **Distribution Friction:** Not on the App Store; requires building from source or sideloading IPAs via GitHub Actions (which expire every 7 days without a paid $99/yr Apple Developer Program membership).
  - **Basic Library UX:** Flat `ContentView` list without collections, search filters, multiple grid layouts, or JSON backup/restore UI.
- **Sources:**
  - GitHub Repository: https://github.com/SeanEmcee/beryllium

---

### 2.5 Apple Native Safari Home Screen Web Apps (iOS / iPadOS / macOS Sonoma+)
- **Platform:** Built into iOS Safari (`SpringBoard` Web Clips + isolated WebKit processes). Major milestones in iOS 16.4, iOS 17.2, iOS 18.4, and iOS 26 (Safari 26).
- **Main Functionality:** OS-level installation via *Share → Add to Home Screen* with an *Open as Web App* toggle (enabled by default for all websites starting in iOS 26).
- **Best Features:**
  - **True Standalone OS Integration:** Appears in the iOS App Switcher without Safari address bars, supports `manifest.webmanifest`, `apple-touch-icon`, `manifest.id` (multiple installs of the same origin), Web Push & Badging API (iOS 16.4+), Declarative Web Push & Screen Wake Lock in standalone apps (iOS 18.4+).
  - **Storage Isolation & Generous Quota:** Each installed Home Screen web app gets an isolated data container (~60% of disk quota in iOS 17+) and its first-party origin is exempt from Safari ITP's 7-day script-writable storage eviction. On iOS 17.2+, Safari cookies at install time are copied once into the new container.
- **Weaknesses & Limitations:**
  - **Home Screen Sprawl:** Installing 30–100 web apps clutters iOS SpringBoard pages; there is no unified search bar, tag filter, recent activity tracker, notes system, or cross-device portable backup.
  - **Destructive Deletion:** Deleting a Home Screen icon permanently erases its local container data with no export/restore mechanism.
  - **No Programmatic Install Prompt:** WebKit intentionally omits `beforeinstallprompt`; apps must educate users manually on the *Share → Add to Home Screen* gesture.
  - **Cold-Start Cache Separation:** Service worker caches created inside a regular Safari tab are not shared with the newly created Home Screen container—the first standalone launch requires network connectivity to populate the standalone cache.
- **Sources:**
  - WebKit Blog (WWDC25 / Safari 26): https://webkit.org/blog/16993/news-from-wwdc25-web-technology-coming-this-fall-in-safari-26-beta/
  - OpenPWA iOS Safari Reference & Storage Isolation Study (Oct 2026): https://openpwa.net/reference/platforms/ios-safari/ and https://openpwa.net/reference/storage/home-screen-storage-isolation/
  - ProgressiveWebApps.com 2026 State Report: https://progressivewebapps.com/blog/the-state-of-progressive-web-apps-in-2026/

---

### 2.6 Kiosker (iOS / iPadOS Fullscreen Web Kiosk)
- **Developer:** Top North AB (App Store `id1481691530`)
- **Main Functionality:** Fullscreen WebKit wrapper tailored for interactive kiosks, dashboards, and dedicated displays.
- **Best Features:**
  - **Movable / Collapsible Floating Control Menu:** Keeps the website 100% edge-to-edge while providing an unobtrusive floating pill to navigate back/forward, reload, or return home.
  - **Safe-Area & Notch Handling:** Explicit controls for iPhone notch / Dynamic Island insets.
  - **Idle & Auto-Reload Timers:** Automatic page refresh and return-to-home timers.
- **Weaknesses & Limitations:**
  - Designed for single-app lockdown rather than personal multi-site management; expensive subscription/Pro pricing.
- **Sources:**
  - Apple App Store (`id1481691530`): https://apps.apple.com/us/app/kiosker-fullscreen-web-kiosk/id1481691530

---

### 2.7 Weblet & Native Alpha (Mobile Web-App Containers)
- **Products:** *Weblet: Websites as Apps* (iOS App Store `id6764825994`) and *Native Alpha* (Android GPLv3 open-source, `cylonid/NativeAlpha`).
- **Best Features:**
  - Borderless fullscreen views, accidental back-navigation protection, automatic dark/light theme adaptation, swipe gestures, and per-app configuration overrides.
- **Weaknesses & Limitations:**
  - Native Alpha is Android-only; Weblet lacks desktop parity and deep workspace portability.
- **Sources:**
  - Weblet App Store: https://apps.apple.com/us/app/weblet-websites-as-apps/id6764825994
  - Native Alpha Release Overview: https://www.reddit.com/r/androidapps/comments/1kv5hbb/native_alpha_sandboxed_web_apps_manager_updated/

---

### 2.8 WebCatalog, Ferdium, Pake & Nativefier (Desktop & Open-Source Ecosystem)
- **WebCatalog (`webcatalog.io`):** Market-leading commercial desktop wrapper. Pioneered **Spaces** (grouping apps into isolated project/client/personal collections), instant search across thousands of web apps + custom URLs, and keyboard-first switching. *Limitation:* Free plan restricts users to **2 apps and 2 Spaces** ($5–$8/mo subscription thereafter); heavy Chromium disk/RAM overhead.
- **Ferdium (`github.com/ferdium/ferdium-app`):** Free, open-source Electron + React + TypeScript multi-service container. Features accountless local mode, workspaces drawer, split-screen view, quick-switch command palette, custom accent colors, and monochrome icon options. *Limitation:* Desktop-only Electron footprint; legacy complexity.
- **Pake (`github.com/tw93/Pake`):** 50k+ star Rust + Tauri wrapper CLI/app. Popularized ultra-clean frameless windows, intuitive keyboard shortcuts (`⌘[`, `⌘]`, `⌘R`, `⌘L`, `⌘⇧H`, zoom `⌘+`/`⌘-`/`⌘0`), origin-scoped security permissions, and declarative JSON app schemas. *Limitation:* Compiles individual desktop binaries rather than offering an instant mobile/web launcher library.
- **Nativefier:** Classic MIT CLI Electron packager; now discontinued/unmaintained, no unified library GUI.
- **Sources:**
  - WebCatalog 2026 Review: https://dupple.com/reviews/webcatalog
  - Ferdium Architecture: https://deepwiki.com/ferdium/ferdium-app
  - Pake Repository & Releases: https://github.com/tw93/Pake

---

## 3. Feature Comparison Matrix

| Capability | anyPWA (iOS) | WebNest (iOS/Web) | WebApp (iOS) | Beryllium (OSS iOS) | Safari Home Screen | WebCatalog (Desktop) | Ferdium / Pake (OSS) | **SiteDeck (This PWA)** |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Price / Free Limit** | 1 free site ($4.99+ IAPs) | Free | Freemium / Pro Sub | Free (Sideload) | Free (OS built-in) | 2 free apps ($5/mo) | Free (OSS) | **100% Free, Unlimited** |
| **No Account Required** | Yes | Yes | Yes | Yes | Yes | Optional (Free) | Yes | **Yes (Strict Local-First)** |
| **Zero Telemetry by Default** | Yes | Unclear | Unclear | Yes | OS-level | Commercial | Yes | **Yes (Zero External Calls)** |
| **iPhone Standalone Mode** | Native App | Native App | Native App | Sideloaded IPA | Native Web Clip | No | No | **Yes (Safari PWA Shell)** |
| **Desktop Support** | Apple Silicon only | Separate Linux repo | Apple Silicon | No | macOS Sonoma+ | Mac / Win / Linux | Mac / Win / Linux | **Universal Responsive Web/PWA** |
| **Library View Modes** | Grid | Single Grid | Saved URL List | Flat List | OS Home Screen | Grid / Dock | Sidebar | **4 Views (Large, Compact, List, Categorized)** |
| **Collections / Spaces** | Favorites Widget | Active / Trash | Multi-pane Sets | No | iOS Folders | Spaces (Paid >2) | Workspaces | **Unlimited Custom Collections** |
| **Drag-and-Drop Reorder** | Paid ($4.99 IAP) | Basic | Pane Swap | No | OS Jiggle Mode | Yes | Sidebar Drag | **Yes (Pointer, Touch & Keyboard)** |
| **Custom Icons & Monograms** | Auto + Helper | Auto + Upload | No | Photo + Monogram | Manifest only | Catalog + Custom | CLI / Custom | **Origin Favicon + Upload + Glyph + Gradient Monogram** |
| **Duplicate Domain Entries** | Yes (Isolated Store) | Yes | Yes | Yes | `manifest.id` | Yes (Isolated) | Yes | **Yes (Custom URLs/Profiles; Honest Cookie Docs)** |
| **Split / Multi-Pane View** | iPad Multi-window | No | 1–4 Panes (Pro) | No | iPad Split View | Separate Windows | Split Mode | **Desktop Side-by-Side Split Viewer** |
| **Keep Screen Awake** | Via Media | No | Yes | Fullscreen | iOS 18.4+ API | OS-dependent | OS-dependent | **Yes (`navigator.wakeLock` API)** |
| **Sleep / Focus Timer** | Paid ($2.99 IAP) | No | No | No | iOS Clock Timer | No | No | **Built-in Workspace Sleep Timer** |
| **JSON Backup / Restore** | No | Desktop proto only | Config Share | Build JSON | None (Lost on delete) | Paid Cloud Sync | Yes | **Validated Zod JSON Export / Import / Merge** |
| **Arbitrary Site Embedding** | Native `WKWebView` | Native WebView | Native `WKWebView` | Native `WKWebView` | Standalone Window | Electron Chromium | Tauri / Electron | **Smart Hybrid (Iframe + Blocked Fallback + Popup App Window + Direct Tab)** |
| **Universal Ad Blocking** | Native `WKContentRuleList` | No | No | No | Safari Extensions | Paid Pro | Basic CLI CSS | **Not Possible in PWA (Honest Referrer/Sandbox Controls)** |

---

## 4. Architectural Synthesis: What to Implement vs. Platform Boundaries

### 4.1 Best Ideas Adopted & Elevated in SiteDeck
1. **Apple Liquid Glass Design Language (WWDC25 / iOS 26):** Floating translucent navigation layers (mobile bottom capsule bar respecting Dynamic Island & Home Indicator safe areas; desktop inset frosted sidebar), concentric corner radii, specular highlights, adaptive light/dark/system themes, custom accent tints, and a *Reduce Transparency* accessibility toggle.
2. **Unlimited Local-First Library (Fixing anyPWA & WebCatalog Paywalls):** No artificial 1-app or 2-app limits, no accounts, no cloud lock-in, backed by structured IndexedDB storage and Zod-validated JSON import/export.
3. **Spaces / Collections + 4 Display Modes (WebCatalog + WebNest):** Switch seamlessly between SpringBoard-style Large Icons, Compact Grid, Detailed List, and Categorized layouts, with drag-and-drop ordering and instant `⌘K` Command Palette navigation.
4. **Movable / Collapsible Glass Viewer Chrome + Split View (Kiosker + WebApp + Pake):** Unobtrusive top/floating Liquid Glass bar with Pake-style shortcuts, zoom scaling, per-site notes drawer, Screen Wake Lock (`navigator.wakeLock`), built-in Sleep Timer, and optional desktop side-by-side Split Workspace.
5. **Privacy-Preserving Icon & Metadata Resolution (Beryllium + WebNest):** Probe icons directly from the target origin (`apple-touch-icon.png`, `favicon.ico`) via standard image loading without sending the user's private URLs to third-party favicon-scraping servers, paired with rich customizable monogram, glyph, and uploaded-image icons.

### 4.2 Features Technically Impossible in a Web PWA (Handled Honestly)
In accordance with browser security standards (Same-Origin Policy, CSP `frame-ancestors`, `X-Frame-Options`, and partitioned storage):
- **Universal Iframe Embedding:** Major sites (e.g., Google, GitHub, Spotify, YouTube main site, Reddit, ChatGPT) send `X-Frame-Options: DENY/SAMEORIGIN` or `Content-Security-Policy: frame-ancestors 'none'`. A web PWA cannot—and must not attempt to—strip security headers without an untrusted MITM proxy. **SiteDeck Solution:** Intelligent Launch Engine supporting (a) Embedded App View for embed-friendly apps/dashboards/embeds, (b) Automatic & user-togglable Frame-Block Fallback UI with zero blank screens, (c) Desktop Chromeless-Style Popup App Windows (`window.open` with persistent window geometry), and (d) Direct Tab launch with state preservation.
- **Per-Entry Isolated Third-Party Cookie Jars:** Unlike native `WKWebsiteDataStore(forIdentifier:)` (iOS 17+) or Electron partitions, a PWA cannot create isolated cookie jars for two entries pointing to the same domain. **SiteDeck Solution:** Support multiple entries per domain with distinct names, icons, notes, and path-based account routing URLs (e.g., `https://mail.google.com/mail/u/1/`), while transparently documenting shared browser session behavior in the UI and `docs/FEATURE-COMPATIBILITY.md`.
- **System-Wide Ad Blocking & Cross-Origin Media Control:** A PWA cannot run `WKContentRuleListStore` network filters on third-party tabs/frames or hijack cross-origin `MPNowPlayingInfoCenter` streams. **SiteDeck Solution:** Provide genuine referrer-stripping (`noopener, noreferrer`), restrictive iframe sandbox options, Screen Wake Lock, and a built-in Workspace Sleep Timer with Web Audio / Media Session notification—without fake "Ad Blocker" switches. All native-only capabilities are fully architected for future companion implementation in `docs/NATIVE-IOS-ROADMAP.md`.
