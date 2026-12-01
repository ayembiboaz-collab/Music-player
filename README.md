# SiteDeck

**Turn virtually any website into a dedicated, app-like experience.**

SiteDeck is a personal, local-first website-wrapper platform, web-app launcher, and Progressive Web App (PWA) crafted with an original **Apple Liquid Glass** visual identity. Designed for both **iPhone Home Screen standalone mode** and **desktop browsers**, SiteDeck lets you organize, customize, and launch all of your favorite web applications—without mandatory accounts, subscriptions, or telemetry.

---

## Key Capabilities

- **Universal Website Library:** Add any HTTP/HTTPS URL—Spotify, YouTube, YouTube Music, Netflix, Discord, Reddit, Gmail, Google Drive, ChatGPT, Notion, GitHub, internal dashboards, or personal web tools.
- **Guided Multi-Step Website Studio:**
  - Strict URL validation & normalization with automatic tracker-query stripping (`utm_*`, `fbclid`, `gclid`).
  - Automatic domain & compatibility inspection (100% local, zero third-party URL-scraping proxies).
  - Custom app name, category, description, accent lighting, background color, and icon studio (Direct Favicon, Monogram, 18 Vector Symbols, or Custom Image Upload).
  - Multiple independent entries for the same domain (e.g., *Spotify Personal*, *Spotify Focus*, *YouTube Music*) with custom deep launch URLs and notes.
- **Four Switchable Library Views:** Large App Cards, Compact Springboard Icon Grid, Detailed List View, and Categorized View.
- **Rich Organization:** Pinned Favorites, Recently Opened spotlight, Custom Collections (Spaces), Drag-and-Drop manual ordering (`@dnd-kit`), A–Z & recency sorting, and instant keyboard search (`/` or `Cmd/Ctrl + K`).
- **Intelligent Hybrid Website Viewer:**
  - Embedded app-chrome viewing with Back/Forward session history, Reload, Fullscreen toggle, Screen Wake Lock (**Keep Screen Awake**), and a slide-over local Notes drawer.
  - Proactive `X-Frame-Options` / `CSP frame-ancestors` compatibility engine that never leaves you staring at a blank frame—providing one-tap Direct Tab or Current Window launching while preserving your SiteDeck library state.
- **100% Private & Local-First:**
  - Powered by IndexedDB (`idb`) with Zod runtime validation.
  - Zero registration, zero analytics, zero ad SDKs, and zero collection of third-party passwords.
  - Full **JSON Backup Export & Validated Restore** (Merge with duplicate detection or Replace workspace).
- **Installable Offline-Ready PWA:** Valid `manifest.webmanifest`, Apple Touch Icon, Workbox Service Worker app-shell caching, `viewport-fit=cover` safe areas for iPhone Notch / Dynamic Island, and built-in installation instructions.

---

## Technology Stack

- **Framework:** React 19 + Strict TypeScript 6
- **Build & Bundler:** Vite 8 + `vite-plugin-pwa` (Workbox)
- **Styling & Design System:** Tailwind CSS v4 + Custom Liquid Glass CSS Tokens
- **Accessible UI Primitives:** Radix UI (`Dialog`, `DropdownMenu`, `Tabs`, `Switch`) + Lucide Icons
- **Drag & Drop:** `@dnd-kit/core` + `@dnd-kit/sortable`
- **Storage & Validation:** IndexedDB (`idb`) + Zod v4
- **Testing:** Vitest + React Testing Library + `fake-indexeddb` + Playwright E2E

---

## Getting Started (Local Development)

### Prerequisites
- Node.js `20+` (Node `22 LTS` recommended)
- `npm` `10+`

### Installation & Commands

```bash
# 1. Install dependencies
npm install

# 2. Start the development server
npm run dev

# 3. Run strict TypeScript checks & ESLint
npm run typecheck
npm run lint

# 4. Run unit, storage & integration tests
npm test

# 5. Build the production PWA bundle
npm run build

# 6. Preview the production build locally
npm run preview
```

For Playwright end-to-end tests on a machine with internet access to Playwright's browser CDN:
```bash
npx playwright install chromium
npm run test:e2e
```

---

## Publishing Free on GitHub Pages

SiteDeck includes a ready-to-use GitHub Actions deployment workflow at `.github/workflows/deploy-pages.yml` that automatically configures `VITE_BASE_PATH=/<repository-name>/` so all icons, manifest paths, assets, and service-worker scopes resolve cleanly on repository subpaths.

### One-Time Repository Setup
1. Open your repository on GitHub and navigate to **Settings → Pages**.
2. Under **Build and deployment → Source**, select **GitHub Actions**.
3. Merge your changes into `main` (or trigger **Build, Test & Deploy SiteDeck to GitHub Pages** manually from the **Actions** tab).
4. Once the workflow succeeds (TypeScript, ESLint, Vitest, Playwright E2E, and Vite PWA build), your personal SiteDeck instance will be live at:
   `https://<your-username>.github.io/<repository-name>/`

---

## Installing & Using SiteDeck on Your iPhone

1. Open your published SiteDeck URL in **Safari** on your iPhone.
2. Tap the **Share** button at the bottom of Safari.
3. Scroll down and tap **Add to Home Screen**.
4. Ensure **Open as Web App** is enabled, then tap **Add**.
5. Launch **SiteDeck** from your iPhone Home Screen—it opens fullscreen without Safari's address bar, adapts automatically to the Dynamic Island and Home Indicator safe areas, and keeps its app shell cached for instant startup.

> **Tip:** iOS Safari maintains separate IndexedDB storage between regular Safari tabs and an installed Home Screen Web App. If you add websites before installing to your Home Screen, use **Settings → Storage → Export Backup** and import that JSON file inside your installed Home Screen app.

---

## Known Web Platform Limitations & Documentation

SiteDeck is built with strict engineering honesty about what a standards-compliant Web PWA can and cannot do:

- **Cross-Origin Embedding (`X-Frame-Options` / `CSP frame-ancestors`):** Major services (Spotify, YouTube main pages, Netflix, Gmail, Discord, ChatGPT, GitHub) block cross-origin iframes and require top-level tabs for OAuth/Passkeys and DRM media. SiteDeck detects these automatically and provides seamless one-tap Direct Launch rather than broken frames.
- **Browser Session Sharing:** Multiple saved entries for the same domain have independent names, icons, deep launch URLs, and notes, but share your browser's underlying cookie jar. True per-entry isolated cookie containers require native `WKWebsiteDataStore(forIdentifier:)` on iOS 17+.
- **External Background Audio & System Ad Filtering:** A web PWA cannot control cross-origin audio tabs on the iOS Lock Screen or filter third-party network traffic inside external websites. SiteDeck implements local URL tracker stripping (`utm_*`, `fbclid`, `gclid`) and documents the native SwiftUI + `WKWebView` architecture for system-level capabilities.

### Detailed Technical Documentation
- [`docs/COMPETITOR-RESEARCH.md`](docs/COMPETITOR-RESEARCH.md) — Market research & feature comparison matrix across *anyPWA*, *WebNest*, *WebApp for iOS*, *Beryllium*, *Safari Home Screen Web Apps*, *WebCatalog*, *Ferdium*, *Wavebox*, and *Pake*.
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — System design, IndexedDB schema, zero-proxy privacy model, and PWA caching strategy.
- [`docs/FEATURE-COMPATIBILITY.md`](docs/FEATURE-COMPATIBILITY.md) — Complete capability classification matrix.
- [`docs/NATIVE-IOS-ROADMAP.md`](docs/NATIVE-IOS-ROADMAP.md) — Technical blueprint for a future SwiftUI + `WKWebView` native iOS companion.
- [`docs/TESTING.md`](docs/TESTING.md) — Unit, component, integration, scale, and E2E testing documentation.
