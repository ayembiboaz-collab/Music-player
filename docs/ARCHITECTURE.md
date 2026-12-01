# SiteDeck Architecture & Technical Design

**Version:** 1.0.0  
**Category:** Personal Website-Wrapper Platform, Web-App Launcher & Progressive Web App (PWA)

---

## 1. Architectural Principles

SiteDeck is engineered around five non-negotiable architectural commitments:

1. **100% Local-First & Zero-Backend Privacy:** All website configurations, collections, custom uploaded icons, launch activity, and workspace settings live exclusively inside the user's browser IndexedDB (`sitedeck-personal-db`). There are no user accounts, no cloud telemetry, no analytics beacons, and no third-party metadata-scraping proxies.
2. **Strict Schema Validation at Every Boundary:** Every persisted record and imported JSON backup passes through Zod runtime schemas (`src/types/models.ts`) and strict HTTP/HTTPS URL validation (`src/utils/url.ts`) before entering IndexedDB or rendering in the UI.
3. **Honest Hybrid Viewing Engine:** Web PWAs operate under browser security headers (`CSP frame-ancestors`, `X-Frame-Options`, SameSite cookies, EME DRM). Rather than pretending iframes can universally wrap arbitrary websites or using unsafe proxies, SiteDeck pairs an unobtrusive embedded viewer shell with automatic frame-compatibility recognition and one-tap Direct Tab/Window launching.
4. **Apple Liquid Glass Design System:** Translucent frosted surfaces (`backdrop-filter: blur(...) saturate(...)`), specular inner borders, ambient aurora lighting, Dynamic Island / Home Indicator safe-area insets (`viewport-fit=cover`), and full dark/light/system theme parity—respecting `prefers-reduced-motion` and user motion controls.
5. **Subpath-Agnostic Static PWA Deployment:** Configured via `VITE_BASE_PATH` so the compiled bundle, Web App Manifest (`start_url`, `scope`), Workbox precache manifest, and service worker registration work identically at `/` locally or `/<repo-name>/` on GitHub Pages.

---

## 2. Directory Structure

```text
/
├── .github/workflows/
│   └── deploy-pages.yml            # CI quality gate + GitHub Pages deployment
├── docs/
│   ├── ARCHITECTURE.md             # System architecture & technical decisions
│   ├── COMPETITOR-RESEARCH.md      # Market analysis & feature comparison matrix
│   ├── FEATURE-COMPATIBILITY.md    # Honest web PWA vs. native OS capability matrix
│   └── NATIVE-IOS-ROADMAP.md       # SwiftUI + WKWebView native companion blueprint
├── e2e/
│   └── sitedeck.spec.ts            # Playwright end-to-end test suite
├── public/
│   ├── apple-touch-icon.png        # 180x180 iOS Home Screen touch icon
│   ├── favicon.svg                 # Vector Liquid Glass brand mark
│   ├── offline.html                # Dedicated offline fallback document
│   ├── pwa-192x192.png             # Manifest standard icon
│   ├── pwa-512x512.png             # Manifest hi-res icon
│   └── pwa-maskable-512x512.png    # Adaptive maskable icon
├── scripts/
│   └── generate-icons.ts           # Deterministic zero-dependency PNG generator
└── src/
    ├── app/
    │   ├── App.tsx                 # Top-level state orchestration, deep links & lazy routes
    │   ├── App.test.tsx            # Full lifecycle integration test
    │   └── AppShell.tsx            # Responsive desktop sidebar + iPhone Liquid Glass dock
    ├── components/ui/
    │   ├── ConfirmDialog.tsx       # Accessible Radix confirmation modal
    │   ├── ErrorBoundary.tsx       # Crash recovery boundary preserving IndexedDB data
    │   ├── GlassSwitch.tsx         # Accessible Radix switch primitive
    │   ├── ToastViewport.tsx       # Auto-dismissing status notifications
    │   ├── WebsiteIcon.tsx         # Multi-stage icon renderer (custom/favicon/glyph/monogram)
    │   ├── glyphCatalog.ts         # Curated vector glyph definitions
    │   └── glyphs.tsx              # Pure glyph renderer component
    ├── features/
    │   ├── collections/
    │   │   └── CollectionDialog.tsx
    │   ├── dashboard/
    │   │   └── DashboardView.tsx   # Search, filter pills, 4 view modes & dnd-kit sorting
    │   ├── library/
    │   │   └── WebsiteCard.tsx     # Large card, compact springboard tile & list row
    │   ├── onboarding/
    │   │   ├── InstallGuidePanel.tsx
    │   │   └── OnboardingModal.tsx
    │   ├── settings/
    │   │   └── SettingsView.tsx    # 7-tab settings & JSON backup/restore center
    │   ├── viewer/
    │   │   └── WebsiteViewer.tsx   # Embedded viewer, history bar, wake lock, notes & fallback
    │   └── websites/
    │       └── WebsiteStudioDialog.tsx # Multi-step Add/Edit Website Studio
    ├── services/
    │   └── capabilities.ts         # Standalone, iOS, Wake Lock, Fullscreen & SW detection
    ├── storage/
    │   ├── db.ts                   # IndexedDB stores, migrations, JSON backup/import
    │   └── db.test.ts              # Storage & validation unit tests
    ├── styles/
    │   └── globals.css             # Tailwind v4 + Liquid Glass tokens + safe-area utilities
    ├── test/
    │   └── setup.ts                # Vitest + fake-indexeddb + jsdom environment setup
    ├── types/
    │   └── models.ts               # Zod schemas & strict TypeScript domain models
    └── utils/
        ├── cn.ts                   # Class merging, ID generation & formatting helpers
        ├── library.ts              # Filtering, search & multi-mode sorting logic
        ├── url.ts                  # Safe URL normalization, tracker stripping & site inspection
        └── url.test.ts             # URL security, metadata & scale filtering unit tests
```

---

## 3. Key Technical Decisions

### 3.1 IndexedDB Data Model (`src/storage/db.ts`)
Using `localStorage` fails rapidly once users upload custom PNG/WebP app icons or save 100+ rich website configurations (due to synchronous blocking and ~5 MB string quotas). SiteDeck uses IndexedDB via `idb` v8 with four object stores inside `sitedeck-personal-db` (schema version `1`):
- `websites` (`keyPath: 'id'`, indexed by `domain` and `sortIndex`)
- `collections` (`keyPath: 'id'`, indexed by `sortIndex`)
- `settings` (keyed by `'personal'`)
- `activity` (`keyPath: 'id'`, indexed by `openedAt`, capped at the 100 most recent launches)

Every read from IndexedDB uses `safeParse` so malformed legacy entries never brick startup, and `BackupPayloadSchema` carries `schemaVersion: 1` for deterministic forward migrations.

### 3.2 Privacy-First Favicon & Metadata Resolution (`src/utils/url.ts`)
Many bookmark managers leak every typed URL to external favicon APIs (e.g., `google.com/s2/favicons?domain=...` or `icons.duckduckgo.com`) or third-party HTML scraping proxies. SiteDeck avoids third-party metadata proxies completely:
1. Domain parsing, title cleaning, category inference, and embed-compatibility checks execute **100% locally in JavaScript**.
2. When `fetchRemoteFavicons` is enabled, `WebsiteIcon` tries direct origin icon paths (`/apple-touch-icon.png`, `/favicon.ico`, `/favicon.svg`) directly from the website itself and gracefully cascades (`onError`) to crisp Liquid Glass monogram/glyph badges if unavailable or offline.
3. Users who want zero network requests to saved icons can toggle **Fetch Direct Website Favicons → Off** in Settings → Privacy.

### 3.3 Code Splitting & Startup Performance
The initial bundle loads only the application shell, dashboard grid, and IndexedDB hydration layer. Heavy secondary views (`SettingsView`, `WebsiteStudioDialog`, `WebsiteViewer`, `CollectionDialog`, and `InstallGuidePanel`) are lazy-loaded on demand via `React.lazy` + `Suspense`, keeping first paint crisp on mobile Safari while caching all chunks in the Service Worker for instant offline access.

### 3.4 Service Worker & Cache Safety (`vite.config.ts`)
`vite-plugin-pwa` (Workbox `generateSW`) precaches **only** SiteDeck's own static assets (`index.html`, JS/CSS chunks, manifest, icons, and `offline.html`) with `cleanupOutdatedCaches: true`, `clientsClaim: true`, and `skipWaiting: true`. `runtimeCaching` is intentionally empty (`[]`) so the Service Worker never caches cross-origin authentication responses or sensitive third-party content.
