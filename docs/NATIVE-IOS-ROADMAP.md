# Native iOS Roadmap (`SwiftUI` + `WebKit`)

SiteDeck's data model, backup schema (`sitedeck-backup` v1), and component boundaries were intentionally designed so a future native iOS/iPadOS companion app can import a user's SiteDeck JSON workspace with zero data loss and unlock OS-level capabilities that web browsers restrict.

---

## 1. Capabilities Unlocked by Native iOS (`iOS 17+` / `iOS 26`)

| Limitation in Browser PWA | Native iOS Solution (`Swift` + `WebKit`) |
| :--- | :--- |
| `X-Frame-Options` & `CSP: frame-ancestors` block `<iframe>` embedding on many major sites | **`WKWebView`** acts as a top-level browsing context, rendering virtually all standard websites inside SiteDeck's custom Liquid Glass navigation chrome. |
| Duplicate entries share the browser's single cookie jar | **`WKWebsiteDataStore(forIdentifier: UUID)`** (introduced in iOS 17) creates persistent, hardware-isolated cookie, `localStorage`, and `IndexedDB` containers per `WebsiteEntry.id`. |
| Web JS cannot filter third-party subresource requests inside cross-origin frames | **`WKContentRuleListStore`** compiles WebKit content-blocker rulesets into native bytecode applied directly to each `WKWebViewConfiguration`, paired with optional `WKUserScript` cosmetic rules. |
| Web JS cannot inspect cross-origin back/forward history or force-pause cross-origin media on Sleep Timer expiry | **`WKWebView`** exposes `canGoBack`, `canGoForward`, `estimatedProgress`, `title`, `url`, and `pauseAllMediaPlayback()` natively. |
| Home Screen PWAs have limited background audio persistence and no CarPlay integration | **`UIBackgroundModes: ["audio"]`** + `AVAudioSession.sharedInstance().setCategory(.playback)` + `MPNowPlayingInfoCenter` / `MPRemoteCommandCenter` enable reliable Lock Screen, Control Center, and CarPlay media controls. |

---

## 2. Recommended Native iOS Architecture

```text
SiteDeck-iOS/
├── App/
│   ├── SiteDeckApp.swift              # SwiftUI @main + deep-link router (sitedeck://open/<uuid>)
│   └── Shortcuts/                     # AppIntents / AppShortcutsProvider for Spotlight, Siri & Home Screen icons
├── Models/
│   ├── WebsiteEntryModel.swift        # SwiftData @Model mirroring src/types/domain.ts WebsiteEntry
│   ├── CollectionModel.swift          # SwiftData @Model mirroring Collection
│   └── BackupCodable.swift            # Codable importer/exporter for sitedeck-backup schemaVersion 1
├── WebEngine/
│   ├── DataStorePool.swift            # In-memory cache & lifecycle manager for WKWebsiteDataStore(forIdentifier:)
│   ├── ContentBlockerManager.swift    # Compiles & attaches WKContentRuleList rulesets per entry
│   ├── WebViewCoordinator.swift       # WKNavigationDelegate + WKUIDelegate (popups, mailto:, tel:, downloads)
│   └── MediaSessionBridge.swift       # AVAudioSession + Sleep Timer native pauseAllMediaPlayback()
└── UI/
    ├── LibraryGridView.swift          # SwiftUI Liquid Glass (.glassEffect on iOS 26+, ultraThinMaterial fallback on iOS 17–18)
    └── NativeWebsiteViewer.swift      # Collapsible floating glass capsule bar + pull-to-refresh + zoom control
```

---

## 3. Critical WebKit Engineering Caveats to Respect

Based on our technical research (`docs/COMPETITOR-RESEARCH.md`):

1. **`WKWebsiteDataStore` Instance Caching & Deletion Order**:
   - Always retain active `WKWebsiteDataStore(forIdentifier: entry.uuid)` instances in `DataStorePool` while a site is open so cookies flush deterministically.
   - Before calling `WKWebsiteDataStore.remove(forIdentifier: entry.uuid)` when a user deletes a website entry, tear down its `WKWebView` and release all strong references to the data store—otherwise WebKit throws an active-reference error.
2. **Passkeys (`WebAuthn`) & "Sign in with Google" OAuth User-Agent Rules**:
   - Standard `WKWebView` has restricted `WebAuthn` passkey support compared to `ASWebAuthenticationSession` / `SFSafariViewController`, and certain OAuth providers inspect user agents.
   - Detect OAuth/passkey challenge URLs in `WKNavigationDelegate.decidePolicyFor` and offer seamless handoff via `ASWebAuthenticationSession` when needed.
3. **Apple App Store Review Guideline 4.2 & 5.2 Compliance**:
   - Frame SiteDeck strictly as a user-configured personal web workspace (never pre-populate pirated or trademarked streaming services, and never claim unauthorized circumvention of third-party subscription terms).
4. **Lossless Migration Path**:
   - Implementing `BackupCodable.swift` against `SiteDeckBackupPayload` (`schemaVersion: 1`) allows any user of the SiteDeck Web/PWA version to export their `.json` backup and import their entire library, custom PNG icons (`customDataUrl`), collections, notes, and per-site settings into the native iOS app in seconds.
