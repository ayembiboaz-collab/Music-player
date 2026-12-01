# Testing & Quality Assurance — SiteDeck

## 1. Automated Test Layers

SiteDeck uses a multi-layered testing setup designed to verify core logic, IndexedDB storage integrity, UI workflows, and production builds:

1. **Static Verification:**
   - `npm run typecheck` — Runs `tsc -b --noEmit` across application, scripts, and E2E TypeScript configs with `strict: true`, `noUnusedLocals: true`, and `noUnusedParameters: true`.
   - `npm run lint` — Runs ESLint v10 with `typescript-eslint`, `eslint-plugin-react-hooks`, and `eslint-plugin-react-refresh`.

2. **Unit & Storage Layer (`Vitest` + `fake-indexeddb`):**
   - `src/utils/url.test.ts`:
     - Safe HTTP/HTTPS normalization (`open.spotify.com` → `https://open.spotify.com/`).
     - Rejection of unsafe schemes (`javascript:`, `data:`, `file:`, `ftp:`) and embedded-credential URLs.
     - Tracking query-parameter stripping (`utm_*`, `fbclid`, `gclid`).
     - Automatic site metadata, monogram, and frame-restriction recognition.
     - Scale filtering & sorting across 120 generated website entries.
   - `src/storage/db.test.ts`:
     - Full IndexedDB CRUD for websites, collections, settings, and activity logs.
     - Cascading cleanup when collections are deleted.
     - Zod-validated JSON export and import (both Merge with duplicate detection and Replace modes), plus rejection of tampered backups containing unsafe URLs.
     - Persistence of 105+ synthetic websites in IndexedDB.

3. **Component & Full User-Journey Integration (`React Testing Library` + `@testing-library/user-event`):**
   - `src/app/App.test.tsx`:
     - Launches `<App />` against a real in-memory IndexedDB (`IDBFactory`).
     - Completes first-run onboarding and customizes workspace name.
     - Verifies URL error handling, adds websites, customizes monogram icons, marks favorites, searches, opens the Smart Viewer fallback, edits websites, unmounts/remounts `<App />` to verify persistence across refreshes, deletes with confirmation, and restores deleted entries via JSON file upload in Settings → Storage.
   - `src/features/ComponentFlows.test.tsx`:
     - Verifies starter selection in onboarding, switching across all 4 library display modes (`Large Grid`, `Compact Grid`, `List View`, `Categorized`), `/` keyboard shortcut search focus, custom collection creation, dark/light Liquid Glass theme switching, and the 100-entry scale benchmark utility.

4. **Browser End-to-End Suite (`Playwright`):**
   - `e2e/sitedeck.spec.ts` & `playwright.config.ts` (Desktop Chrome + iPhone 14 Pro viewport projects).
   - Configured and executed automatically inside `.github/workflows/deploy-pages.yml` (`npx playwright install --with-deps chromium && npm run test:e2e`) prior to every GitHub Pages deployment.
   - *Sandbox Environment Note:* In restricted offline/allowlisted sandboxes where `cdn.playwright.dev` cannot be reached to download the Chromium binary, run `npm test` (Vitest + RTL + `fake-indexeddb`) locally and rely on the GitHub Actions CI workflow for full Chromium E2E execution.

---

## 2. Running Tests

```bash
# TypeScript strict check
npm run typecheck

# ESLint check
npm run lint

# Unit, Storage & Full Component Integration Tests
npm test

# Production PWA Build
npm run build

# Playwright End-to-End Tests (requires Chromium binary installed via `npx playwright install chromium`)
npm run test:e2e
```
