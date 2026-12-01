# Feature Compatibility Matrix — SiteDeck Web PWA

This document classifies every core and advanced website-wrapper capability transparently across five platform categories:

1. **Fully Implemented in the PWA** — Works reliably across supported mobile and desktop browsers today.
2. **Partially Supported** — Works within documented browser API support boundaries.
3. **Dependent on the External Website** — Controlled by the target website's HTTP security headers or web implementation.
4. **Not Supported by the Web Platform** — Prevented by browser security architecture (Same-Origin Policy / sandboxing).
5. **Requires Native iOS Development** — Achievable in a future SwiftUI + `WKWebView` companion app (see `docs/NATIVE-IOS-ROADMAP.md`).

---

## Classification Table

| Feature / Capability | Status Classification | Technical Explanation & SiteDeck Behavior |
| :--- | :--- | :--- |
| **Unlimited Website Library** | **Fully Implemented in the PWA** | Stored locally in IndexedDB (`sitedeck-personal-db`); tested with 100+ entries. |
| **Safe URL Validation & Normalization** | **Fully Implemented in the PWA** | Enforces HTTP/HTTPS only; blocks `javascript:`, `data:`, `file:`, and embedded-credential URLs. |
| **Custom App Names, Notes & Accent Colors** | **Fully Implemented in the PWA** | Per-entry customization persisted locally and included in JSON backups. |
| **Custom Icons (Upload, Glyph, Monogram, Favicon)** | **Fully Implemented in the PWA** | Supports local image uploads (Data URLs), 18 vector glyphs, monograms, and direct-origin favicons. |
| **Multiple Display Modes (Large, Compact, List, Categorized)** | **Fully Implemented in the PWA** | Instant view switching persisted in user preferences. |
| **Collections, Categories, Favorites & Recent Activity** | **Fully Implemented in the PWA** | Full CRUD for Collections, star toggling, recent spotlight, and activity history clearing. |
| **Drag-and-Drop Manual Reordering & Multi-Sort** | **Fully Implemented in the PWA** | Accessible pointer + keyboard sorting (`@dnd-kit`) plus A–Z, Recent Opened, and Recent Added sorts. |
| **Validated JSON Export, Import & Duplicate Detection** | **Fully Implemented in the PWA** | Zod-validated schema v1 backup with Merge (duplicate skip) and Replace modes; excludes credentials. |
| **Dark, Light & System Liquid Glass Themes** | **Fully Implemented in the PWA** | Real-time theme switching, custom system accent colors, icon shapes, and reduced-motion support. |
| **Launch URL Tracker Stripping (`utm_*`, `fbclid`, `gclid`)** | **Fully Implemented in the PWA** | Strips known marketing/click-tracking query parameters locally before saving or launching URLs. |
| **PWA Manifest, Offline App Shell & iPhone Home Screen Mode** | **Fully Implemented in the PWA** | Valid `manifest.webmanifest`, `apple-touch-icon`, Workbox precache, `viewport-fit=cover`, and standalone detection. |
| **Direct Entry Deep Linking (`?launch=<id>`)** | **Fully Implemented in the PWA** | Copyable shortcut URLs open a saved website entry directly inside SiteDeck. |
| **Embedded In-App Website Viewing (`<iframe>`)** | **Dependent on the External Website** | Works for embed-permissive sites (e.g., Wikipedia, internal dashboards, `/embed/` URLs). Blocked when sites send `X-Frame-Options: DENY/SAMEORIGIN` or restrictive `CSP frame-ancestors` (Spotify, YouTube main, Gmail, Netflix, Discord, ChatGPT). SiteDeck detects restrictions and provides an instant Direct Launch console. |
| **Keep Screen Awake (`navigator.wakeLock`)** | **Partially Supported** | Uses the standard Screen Wake Lock API while SiteDeck Viewer is active (supported on Chromium desktop/Android and iOS Safari 18.4+; degrades gracefully elsewhere). |
| **Fullscreen Viewer Toggle (`requestFullscreen`)** | **Partially Supported** | Supported on desktop browsers and iPadOS; on iPhone, fullscreen edge-to-edge display is achieved via Safari's "Add to Home Screen" standalone mode. |
| **Duplicate Entries for One Website** | **Partially Supported** | Multiple entries with distinct names, icons, collections, notes, and deep launch URLs are **Fully Implemented**. However, independent cookie/login session isolation across entries is **Not Supported by the Web Platform** (shared browser cookie jar). |
| **Third-Party Sign-In, OAuth & Passkeys** | **Dependent on the External Website** | Works fully when launched via Direct Tab/Window (`new-tab` / `same-tab`). Commonly blocked by identity providers (Google, Apple, GitHub) inside cross-origin `<iframe>` embeds. |
| **Picture in Picture (PiP) & Media Playback** | **Dependent on the External Website** | Controlled by the target website's media player when opened directly (or inside embeds that permit `picture-in-picture` and `encrypted-media`). |
| **Wrapper-Controlled Lock Screen / Background Audio for External Sites** | **Requires Native iOS Development** | A web PWA cannot read or control audio playing inside a cross-origin tab (e.g., Spotify/YouTube) or override iOS Safari background tab suspension. Requires native `WKWebView` + `AVAudioSession` + `MPNowPlayingInfoCenter`. |
| **Universal Cross-Origin Ad & Network Tracker Blocking** | **Not Supported by the Web Platform** / **Requires Native iOS Development** | A PWA Service Worker only intercepts same-origin requests; it cannot filter network traffic inside external websites. Native iOS requires `WKContentRuleListStore`. |
| **Per-Entry Isolated Cookie & Storage Containers** | **Requires Native iOS Development** | Web browsers partition third-party storage by top-level site rather than offering app-controlled profile containers. Native iOS 17+ supports this via `WKWebsiteDataStore(forIdentifier: UUID)`. |
| **Native iOS Home Screen Widgets** | **Requires Native iOS Development** | WidgetKit extensions require a compiled Swift/Xcode app bundle signed for iOS. |
