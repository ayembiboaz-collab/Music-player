# Music

A deliberately simple launcher for the music services you actually use: **Spotify**, **YouTube** and **SoundCloud**.

## What it does

- **One screen.** A large tile per service. No sidebar, no dashboard, no collections.
- **Opens in its own window.** Tapping a tile opens the service in an app-style browser window (a new tab on phones and tablets). Tapping it again brings that window forward instead of restarting the music.
- **Add your own.** "+ Add a service" takes any other music site by address.
- **Local only.** Your list is stored in this browser (IndexedDB). No account, no tracking.
- **Light and dark.** Follows your system, with a toggle in the corner.

## Why the music does not play inside the app

Spotify, YouTube and SoundCloud block other sites from showing them inside a page (`X-Frame-Options` / `CSP frame-ancestors`, plus DRM). No web app can get around that, so this one launches them instead of trying to embed them.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
```

Checks:

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

## Deploy

`.github/workflows/deploy.yml` type-checks, lints, tests, builds and publishes to GitHub Pages on every push to `main`. Pages has to be enabled once under **Settings → Pages → Source: GitHub Actions**.

To build manually for a subpath:

```bash
VITE_BASE_PATH=/Music-player/ npm run build
```

## Layout

- `src/features/hub/` — the whole interface: `MusicHubView`, `ServiceTile`, `AddServiceDialog`.
- `src/utils/serviceWindow.ts` — opens each service in its own window and reuses it.
- `src/utils/seedGenerator.ts` — the starter services, plus the retired general-purpose starters that are cleaned out of existing libraries.
- `src/app/WorkspaceContext.tsx` — state and local persistence.
- `src/storage/db.ts` — IndexedDB schema and settings.

## Older workspace features

The original build was a general-purpose "web app workspace". Its collections, five-step add wizard, command palette, settings screens, in-app viewer and sleep timer are still in `src/`, but they are no longer part of the interface. The `docs/` folder describes that earlier design.
