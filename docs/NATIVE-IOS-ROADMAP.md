# Native iOS Companion Roadmap (SwiftUI + `WKWebView`)

**Document Purpose:** Technical architecture blueprint for evolving SiteDeck's portable JSON configuration model into an optional native iOS / iPadOS / Apple Silicon macOS companion app using **SwiftUI** and **WebKit (`WKWebView`)**.

> **Scope Note:** GitHub Pages distributes standards-compliant web applications (PWAs) and cannot compile or distribute signed iOS `.ipa` binaries. SiteDeck v1.0 delivers the complete web PWA today, using a portable JSON schema (`BackupPayloadSchema v1`) specifically designed so a future SwiftUI app can import a user's entire SiteDeck library seamlessly.

---

## 1. Why a Native `WKWebView` Companion Complements the PWA

While the SiteDeck PWA runs everywhere with zero App Store fees or sideloading friction, four capabilities are restricted by web browser security models and require Apple's native frameworks:

1. **Universal In-App Rendering:** `WKWebView` acts as a top-level browser frame, so websites with `X-Frame-Options: DENY` or `CSP frame-ancestors 'none'` render directly inside the app's custom chrome.
2. **True Multi-Account Session Isolation:** Staying logged into two separate Google, Spotify, Discord, or Notion accounts simultaneously inside one app.
3. **Persistent Background Audio & Lock Screen Media Controls:** Keeping web audio playing when the iPhone screen locks, with Control Center / Lock Screen track controls.
4. **Native Network Content & Tracker Blocking:** Compiling filter lists into WebKit bytecode via `WKContentRuleListStore`.

---

## 2. Apple Framework Mapping & Implementation Requirements

### 2.1 Native Website Containers (`WKWebView` + SwiftUI)
- **Frameworks:** `SwiftUI`, `WebKit` (`WKWebView`, `WKWebViewConfiguration`, `WKNavigationDelegate`, `WKUIDelegate`).
- **Implementation Details:**
  - Wrap `WKWebView` inside `UIViewRepresentable` (iOS) / `NSViewRepresentable` (macOS).
  - Implement `WKUIDelegate.webView(_:createWebViewWith:for:windowFeatures:)` to handle OAuth pop-up windows (`window.open`) inside a sheet `WKWebView` sharing the parent `WKWebsiteDataStore`—critical for "Sign in with Google/Apple" flows.
  - Note on **Passkeys / WebAuthn**: Embedded `WKWebView` OAuth flows with Google sometimes restrict WebAuthn or custom user-agents; using `ASWebAuthenticationSession` or Safari-compatible `applicationNameForUserAgent` mitigates OAuth blocks where permitted by provider policies.
  - Configure `WKWebpagePreferences.preferredContentMode` (`.mobile` on iPhone, `.desktop` on iPad/Mac) and `pageZoom` per saved website entry.

### 2.2 Persistent & Isolated Multi-Account Data Stores (iOS 17.0+)
- **Official Apple API:** `WKWebsiteDataStore(forIdentifier: UUID)` and `WKWebsiteDataStore.remove(forIdentifier:)` (introduced in **iOS 17.0 / iPadOS 17.0 / macOS 14.0**; ref: `developer.apple.com/documentation/webkit/wkwebsitedatastore/init(foridentifier:)`).
- **Architecture:**
  - Add `profileDataStoreUUID: UUID` to each `WebsiteEntry` model.
  - Entries assigned different UUIDs receive completely isolated, persistent on-disk cookie jars, IndexedDB, Cache API, and `localStorage`—enabling "Gmail Personal" and "Gmail Work" side by side.
  - Entries explicitly assigned to a shared profile group reuse the same cached `WKWebsiteDataStore` instance in memory so SSO works across grouped apps.
  - **Lifecycle Gotcha:** Cache `WKWebsiteDataStore` instances by UUID in a singleton manager (`[UUID: WKWebsiteDataStore]`) so multiple views in the same profile share WebKit's network/content processes, and release all `WKWebView` + cache references before calling `try await WKWebsiteDataStore.remove(forIdentifier:)` when deleting a site.

### 2.3 Background Audio, Now Playing & Lock Screen Controls
- **Official Apple APIs:**
  - `AVFAudio` (`AVAudioSession.sharedInstance().setCategory(.playback, mode: .default)`)
  - `UIBackgroundModes` → `audio` in `Info.plist`
  - `MediaPlayer` (`MPNowPlayingInfoCenter.default()`, `MPRemoteCommandCenter.shared()`)
- **Architecture:**
  - Enable `configuration.allowsInlineMediaPlayback = true` and `configuration.mediaTypesRequiringUserActionForPlayback = []`.
  - When a web page plays HTML5 `<audio>` / `<video>` and populates the standard W3C `navigator.mediaSession` metadata inside `WKWebView`, iOS WebKit automatically bridges basic playback to the system Now Playing session when the `audio` background entitlement is active.
  - For richer skip/seek customization, register handlers on `MPRemoteCommandCenter.shared()` (`playCommand`, `pauseCommand`, `nextTrackCommand`, `previousTrackCommand`) to dispatch standard Media Session events in the active `WKWebView` main frame without violating DRM boundaries.

### 2.4 Picture in Picture (PiP)
- **Official Apple APIs:** `WKWebViewConfiguration.allowsPictureInPictureMediaPlayback = true` + `UIBackgroundModes` (`audio`).
- **Behavior:** Standard HTML5 `<video>` elements on compatible websites automatically gain native iOS Picture in Picture floating window support when minimizing the app or tapping the video's PiP control.

### 2.5 Native Content & Tracker Blocking
- **Official Apple API:** `WKContentRuleListStore` (`compileContentRuleList(forIdentifier:encodedContentRuleList:completionHandler:)`).
- **Architecture:**
  - Uses Apple's declarative Safari Content Blocker JSON syntax (`trigger` with `url-filter` regex + `action` with `block`, `css-display-none`, or `make-https`), compiled into native WebKit bytecode (up to 150,000 rules per rule list).
  - Attach compiled `WKContentRuleList` instances to `configuration.userContentController.add(ruleList)` per website depending on the entry's privacy toggle, with zero JavaScript inspection overhead on network loads.

### 2.6 Home Screen Widgets & Deep-Link Shortcuts
- **Official Apple APIs:** `WidgetKit`, `AppIntents`, Custom URL Scheme (`sitedeck://open?id=<entry-id>`).
- **Architecture:**
  - Share the SiteDeck SwiftData / SQLite database between the main app and a WidgetExtension using an **App Group** container (`group.app.sitedeck.shared`).
  - Provide Small (1 pinned app), Medium (4 favorites), and Large (8 favorites) `StaticConfiguration` / `AppIntentConfiguration` widgets where each icon links to `sitedeck://open?id=<uuid>` to jump directly into that `WKWebView` container.

---

## 3. Native Distribution Options & Constraints

1. **Personal Xcode Build (Free Apple ID):** Can be built locally in Xcode and installed onto a personal iPhone, though free Apple Developer provisioning profiles expire every 7 days unless refreshed (or refreshed wirelessly via tools like AltStore/SideStore).
2. **Apple Developer Program ($99/year):** Enables 1-year ad-hoc/development signing, TestFlight distribution (up to 10,000 testers without public listing), or App Store submission.
   - *App Store Review Guideline 4.2 & 2.5.2 Note:* Generic multi-URL web browsers/containers must provide genuine native utility (workspace organization, `WKWebsiteDataStore` profiles, WidgetKit integration, `WKContentRuleList` privacy controls), respect age-rating / Unrestricted Web Access declarations (`17+` / `16+`), and never claim affiliation with third-party brands or circumvent digital content subscriptions.
