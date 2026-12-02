# SiteDeck Architecture

**SiteDeck** is a local-first Progressive Web App (PWA), personal web-app workspace, and browser-based application launcher built with strict TypeScript, React 18, Vite 8, Tailwind CSS, IndexedDB, and Workbox.

---

## 1. Architectural Principles

1. **Local-First & Zero Telemetry**: All websites, collections, custom uploaded icons, activity history, and workspace preferences live exclusively inside the user's browser IndexedDB (`sitedeck-workspace-db`). No accounts, cloud servers, analytics SDKs, or third-party metadata proxies are used.
2. **Honest Browser Security Model**: SiteDeck embraces standard browser security boundaries rather than disguising or faking capabilities. Cross-origin websites that forbid framing via `X-Frame-Options` or `Content-Security-Policy: frame-ancestors` are cleanly detected/classified and launched in dedicated app-like popup windows or tabs without trapping users on blank screens.
3. **Layered Separation of Concerns**: Domain types, Zod validation schemas, URL/metadata utilities, IndexedDB persistence, workspace state orchestration, and UI components are cleanly decoupled so storage and domain logic can be tested independently of React components.
4. **Liquid Glass Material Hierarchy**: Inspired by Apple's WWDC25 Liquid Glass principles, translucent frosted surfaces with specular edge highlights are reserved strictly for the floating navigation rail, bottom mobile dock, viewer chrome, and modal sheets—never stacked glass-on-glass over dense reading surfaces.

---

## 2. Directory Structure

```text
/
├── .github/workflows/deploy.yml   # CI verification (typecheck, lint, test, subpath build) + GitHub Pages deploy
├── docs/
│   ├── COMPETITOR-RESEARCH.md     # Competitive & WebKit/PWA technical analysis
│   ├── ARCHITECTURE.md            # System architecture & storage design (this document)
│   ├── FEATURE-COMPATIBILITY.md   # Browser PWA vs iOS Home Screen vs Native WKWebView matrix
│   └── NATIVE-IOS-ROADMAP.md      # Blueprint for future SwiftUI + WKWebsiteDataStore wrapper
├── public/                        # PWA icons (192, 512, maskable, apple-touch-icon, SVG) & offline.html
├── scripts/generate-icons.mjs     # Zero-dependency PNG/IHDR/IDAT icon generator & verifier
├── src/
│   ├── app/
│   │   ├── App.tsx                # Root shell, keyboard shortcuts, MotionConfig, lazy views & dialogs
│   │   ├── ErrorBoundary.tsx      # Recovery UI if unexpected runtime error occurs
│   │   ├── WorkspaceContext.tsx   # Central state provider synchronizing React state <-> IndexedDB
│   │   └── workspaceContextObject.ts
│   ├── components/
│   │   ├── AppNavigation.tsx      # Desktop collapsible glass rail + iPhone safe-area bottom bar
│   │   ├── CommandPalette.tsx     # ⌘K / Ctrl+K spotlight search & action runner
│   │   ├── PwaStatusController.tsx# Offline indicator + user-controlled SW SKIP_WAITING prompt
│   │   ├── SleepTimerDialog.tsx   # Workspace countdown timer + Web Audio chime + Media Session alert
│   │   └── ui/                    # Reusable primitives (Button, Switch, ConfirmDialog, WebsiteIcon, ToastViewport)
│   ├── features/
│   │   ├── collections/           # Custom collection CRUD & color/glyph customization
│   │   ├── dashboard/             # Library views (Large/Compact/List/Categorized), DnD sorting, strips
│   │   ├── library/               # WebsiteCard with Radix Dropdown + right-click ContextMenu
│   │   ├── onboarding/            # First-run setup modal + iPhone Safari Add-to-Home-Screen guide
│   │   ├── settings/              # 7-tab Settings suite (General, Appearance, Library, Browser, Privacy, Storage, About)
│   │   ├── viewer/                # Dedicated WebsiteViewer chrome, iframe sandbox, fallback panel, Wake Lock
│   │   └── websites/              # 5-step Add/Edit Website wizard with live preview & icon uploader
│   ├── hooks/
│   │   └── useWorkspace.ts        # Typed hook for consuming WorkspaceContext
│   ├── storage/
│   │   └── db.ts                  # IndexedDB v2 wrapper, migrations, atomic transactions, backup/restore
│   ├── styles/
│   │   └── globals.css            # Liquid Glass tokens, 7 accent palettes, reduced-transparency overrides
│   ├── test/                      # Vitest + React Testing Library + fake-indexeddb suites
│   ├── types/
│   │   └── domain.ts              # Canonical TypeScript interfaces for entries, collections, settings, backups
│   └── utils/
│       ├── url.ts                 # HTTP/HTTPS normalization, tracking param stripper, frame policy heuristics
│       ├── metadata.ts            # Origin-direct favicon probing, smart domain titles, monogram generator
│       ├── validation.ts          # Zod v4 schemas for forms and JSON backup import validation
│       ├── libraryQuery.ts        # Filtering, search scoring, category grouping, 5-mode sorting
│       ├── pwa.ts                 # Standalone display detection, Screen Wake Lock, storage quota, popup launcher
│       ├── seedGenerator.ts       # Optional starter examples + 100-site scale benchmark generator
│       └── format.ts              # Human-readable timers and formatting helpers
└── tests/e2e/sitedeck.spec.ts     # Playwright E2E spec (Desktop Chromium + iPhone 15 Pro)
```

---

## 3. Data & Persistence Architecture (`src/storage/db.ts`)

SiteDeck uses the `idb` library around browser `IndexedDB` (`sitedeck-workspace-db`, schema version `2`) with four object stores:

| Store | Key / Indexes | Purpose |
| :--- | :--- | :--- |
| `websites` | `keyPath: 'id'`, indexes: `by-domain`, `by-category`, `by-updated`, `by-sort` | Stores `WebsiteEntry` records including `WebsiteIconConfig` (monogram, preset glyph, origin favicon URL, or resized data-URL custom upload), per-site viewer preferences, notes, favorite flag, and embed compatibility status. |
| `collections` | `keyPath: 'id'`, index: `by-sort` | Stores user-created `Collection` groups (name, description, color, glyph, manual sort order). Deleting a collection atomically strips its ID from referencing `WebsiteEntry.collectionIds`. |
| `activity` | `keyPath: 'id'`, indexes: `by-website`, `by-timestamp` | Capped rolling log (max 250 entries) of website open/embed/fallback events. Can be cleared independently at any time. |
| `kv` | Key-value store (`app-settings`, `schema-meta`) | Persists `AppSettings` (theme, accent palette, view mode, privacy toggles, onboarding flag) with safe default merging on upgrade. |

### Portable Backup & Schema Validation (`src/utils/validation.ts`)
Exports produce a versioned envelope (`schemaName: "sitedeck-backup"`, `schemaVersion: 1`). Every imported JSON file or clipboard payload passes through strict **Zod v4** schemas that:
- Reject non-`http:`/`https:` URLs (`javascript:`, `data:`, `vbscript:`, `file:`) inside imported entries.
- Enforce field length caps, valid hex colors, and valid enum values.
- Support both **Merge** (preserving existing entries while skipping exact `(normalizedUrl, name)` duplicates) and **Replace** (clean slate restore).

---

## 4. Website Viewer & Cross-Origin Security Strategy

1. **URL Sanitization**: Only `http:` and `https:` URLs without embedded `username:password@` credentials are accepted. When `stripTrackingParams` is enabled, common tracking query parameters (`utm_*`, `fbclid`, `gclid`, `mc_eid`, `msclkid`, etc.) are stripped prior to launch.
2. **Hardened Iframe Sandbox**: When embedded mode is attempted, the `<iframe>` uses `sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-modals allow-downloads allow-presentation"`, `allow="autoplay; fullscreen; clipboard-write; encrypted-media; picture-in-picture"`, and `referrerPolicy="no-referrer"` (configurable).
3. **Graceful Frame-Restriction Fallback**:
   - Known frame-blocking origins/paths (e.g., OAuth endpoints, major webmail/social/music apps that send `X-Frame-Options: DENY` or `CSP: frame-ancestors 'none'`) are pre-classified (`embedCompatibility: 'blocked'`) so the Viewer immediately presents a clear **Direct Launch** card (`Open App Window` / `Open in New Tab`) instead of an empty white rectangle.
   - Unknown sites load with a non-destructive floating `Can't see this site? Switch to Direct Launch` helper pill after a few seconds; clicking `Always Open Externally` saves `openMode: 'new-tab'` and `embedCompatibility: 'blocked'` to IndexedDB so subsequent launches open directly in one tap.

---

## 5. PWA & Service Worker Caching Policy (`vite.config.ts` + `PwaStatusController.tsx`)

- **Subpath-Safe Base Configuration**: `VITE_BASE_PATH` dynamically configures Vite's `base`, `manifest.webmanifest` (`id`, `scope`, `start_url`), Workbox `navigateFallback`, and runtime `sw.js` registration URL—allowing identical source code to run at `/` locally or `/<repo-name>/` on GitHub Pages.
- **Strict App-Shell-Only Precaching**: Workbox precaches only SiteDeck's own compiled JS/CSS/HTML/SVG/PNG bundles (`23` static entries). Cross-origin requests match an explicit `NetworkOnly` rule so third-party website responses or authenticated sessions are never intercepted or cached by SiteDeck's Service Worker.
- **Safe User-Controlled Updates**: Configured with `registerType: 'prompt'` and custom `SKIP_WAITING` messaging so active sessions are never abruptly reloaded mid-task; users see a floating glass banner when an update is ready.
