# SiteDeck — Personal Web-App Workspace & Launcher

**SiteDeck** is a privacy-first, local-only Progressive Web App (PWA), website-wrapper workspace, and personal web-app launcher inspired by Apple's **Liquid Glass** design language. Turn any general-purpose website—dashboards, docs, wikis, developer tools, creative canvases, mail, or media players—into an organized, customizable, app-like workspace on iPhone, iPad, Mac, Windows, or Linux.

---

## Key Features

- **Liquid Glass Interface**: Translucent frosted navigation rail and mobile dock, specular hairline borders, 7 semantic accent palettes, Light / Dark / System themes, plus **Reduce Glass Transparency** and **Reduced Motion** accessibility controls.
- **5-Step Add Website Wizard**:
  1. **URL Validation & Normalization**: Enforces safe `http://` / `https://` URLs, strips embedded credentials, and supports optional tracking-parameter cleanup (`utm_*`, `fbclid`, `gclid`, etc.).
  2. **Privacy-Safe Metadata Discovery**: Infers clean app titles, categories, accent palettes, frame-compatibility expectations, and direct origin `/favicon.ico` candidates without routing your URLs through third-party scraping proxies.
  3. **Visual Identity Studio**: Customize app name, description, category, custom launch URL, icon type (**Origin Favicon**, **Curated Vector Glyph**, **Generated Monogram**, or **Custom Image Upload** auto-resized to crisp 192×192 PNG), icon background, and accent color with a live card preview.
  4. **Per-Website Behavior**: Choose **Smart Embed + Fallback**, **Dedicated App Window**, or **New Browser Tab**, plus **Screen Wake Lock**, **Favorite Pinning**, **Collections**, and **Personal Notes**.
  5. **Instant IndexedDB Persistence**: Saved locally with zero accounts, cloud sync fees, or telemetry.
- **Rich Library & Organization**:
  - **Pinned Favorites Dock**, **Recently Opened Strip**, **Recently Added**, **All Websites**, and **Custom Collections**.
  - **4 View Modes**: Large Grid, Compact Grid, List View, and Categorized View.
  - **5 Sort Modes**: Manual Drag-and-Drop (`@dnd-kit`), Recently Opened, Recently Added, Most Visited, and Alphabetical (`A–Z`).
  - **Command Palette (`⌘K` / `Ctrl+K`)** & Keyboard Shortcuts (`⌘⇧A` Add Website, `/` Search).
  - **Scale-Tested**: Verified with 100–120+ saved website entries and includes a 1-click 100-site benchmark generator/remover in **Settings → Library**.
- **Honest, Resilient Website Viewer**:
  - Dedicated collapsible Liquid Glass toolbar with Back/Forward session controls, Reload, Fullscreen, Screen Wake Lock toggle, Sleep Timer trigger, and 1-click External Launch.
  - **Zero Blank Iframes**: Automatically detects or classifies sites that block `<iframe>` embedding via `X-Frame-Options` / `CSP: frame-ancestors`, presenting an immediate **Direct Launch** card (`Open App Window` / `Open in New Tab`) and optional `Always Open Externally` preference.
  - **Duplicate Entries Supported**: Save multiple entries for the same domain (e.g., *Gmail Personal* `/mail/u/0/` and *Gmail Work* `/mail/u/1/`) with distinct icons, titles, notes, and collections, accompanied by transparent cookie-sharing disclosure.
- **Portable Data Ownership**:
  - Full JSON **Export** (file download or clipboard) and **Zod-Validated Import** (**Merge** with duplicate detection or **Replace**).
  - Real-time IndexedDB storage usage estimate, Clear Activity History, Reset Settings, and Clear All Local Data.

---

## Quick Start (Local Development)

### Prerequisites
- **Node.js** `20.x` or `22.x`+
- **npm** `10.x`+

### Install & Run

```bash
# 1. Install dependencies
npm install

# 2. Start local Vite development server (binds to 0.0.0.0:5173)
npm run dev
```

### Verification Commands

```bash
# Strict TypeScript check
npm run typecheck

# ESLint check
npm run lint

# Run Vitest unit + full 15-step workflow + 120-entry scale tests
npm test

# Build production bundle + PWA manifest + Workbox service worker
npm run build

# Preview production build locally (binds to 0.0.0.0:4173)
npm run preview
```

### End-to-End Browser Tests (Playwright)
Playwright E2E tests (`tests/e2e/sitedeck.spec.ts`) are configured for both **Desktop Chromium** and **iPhone 15 Pro (WebKit)**:

```bash
# One-time browser binary installation on a machine with Playwright CDN access
npx playwright install chromium webkit

# Run E2E suite
npm run test:e2e
```

---

## Installing SiteDeck on iPhone (Safari Home Screen Web App)

Apple iOS does not expose an automatic browser install prompt (`beforeinstallprompt`). To install SiteDeck as a fullscreen standalone app on iPhone or iPad:

1. Open your deployed HTTPS **SiteDeck** URL in **Safari** on iPhone.
2. Tap the **Share** button (square with upward arrow) in the Safari toolbar.
3. Scroll down and tap **Add to Home Screen**.
4. Ensure **Open as Web App** is enabled (default on iOS 17+ / iOS 26), then tap **Add**.
5. Launch **SiteDeck** from your Home Screen—it opens fullscreen without Safari's address bar (`navigator.standalone === true`), respects Dynamic Island and Home Indicator safe areas, and stores your library in isolated Home Screen storage.

*(You can also view this guide anytime inside the app via **iPhone App Setup** in the sidebar or **Settings → General**.)*

---

## GitHub Pages Deployment

SiteDeck includes a subpath-safe Vite + `vite-plugin-pwa` build configuration and an automated GitHub Actions workflow at `.github/workflows/deploy.yml`.

1. In your GitHub repository, navigate to **Settings → Pages**.
2. Under **Build and deployment → Source**, select **GitHub Actions**.
3. Push to `main` (or trigger **Verify, Build & Deploy SiteDeck PWA** manually from the **Actions** tab).
4. The workflow executes `npm ci` → `npm run typecheck` → `npm run lint` → `npm test` → `VITE_BASE_PATH="/<repo-name>/" npm run build` before publishing `./dist` to GitHub Pages.

To build manually for any custom subpath:

```bash
VITE_BASE_PATH=/Music-player/ npm run build
```

---

## Honest Technical Boundaries

SiteDeck is a standards-compliant Web App / PWA and never misleads users with fake system switches:
- **Iframe Embedding (`X-Frame-Options` / `CSP`)**: Websites that explicitly forbid framing cannot be rendered inside an `<iframe>` by any web app without server-side proxying (which would break end-to-end privacy and authentication). SiteDeck detects/classifies these sites and launches them cleanly in a dedicated app window or browser tab.
- **Cookie & Session Sharing**: Multiple entries for the same domain in a browser PWA share the browser's underlying cookie jar. True per-entry isolated cookie stores require a native wrapper using `WKWebsiteDataStore(forIdentifier:)` (documented in `docs/NATIVE-IOS-ROADMAP.md`).
- **Content Filtering & Background Audio**: JavaScript in a web app cannot intercept cross-origin network subresources or override iOS background audio suspension policies. SiteDeck provides real URL sanitization, tracking-parameter stripping, `no-referrer` launches, Screen Wake Lock (`navigator.wakeLock`), and a local Workspace Sleep Timer.

---

## Documentation Index

- [`docs/COMPETITOR-RESEARCH.md`](docs/COMPETITOR-RESEARCH.md) — Detailed analysis of `anyPWA`, `WebNest`, `WebApp`, `Beryllium`, Safari Home Screen Web Apps, `Kiosker`, `Weblet`, `WebCatalog`, `Ferdium`, `Pake`, `Nativefier`, and `Native Alpha`.
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — Component layers, IndexedDB v2 schema, Zod backup validation, and PWA caching rules.
- [`docs/FEATURE-COMPATIBILITY.md`](docs/FEATURE-COMPATIBILITY.md) — Feature-by-feature compatibility across Desktop PWA, iPhone Home Screen Web App, and Native iOS `WKWebView`.
- [`docs/NATIVE-IOS-ROADMAP.md`](docs/NATIVE-IOS-ROADMAP.md) — Architectural blueprint for a future SwiftUI + `WKWebsiteDataStore` native iOS wrapper.
