/**
 * Launches a music service in its own app-style browser window.
 *
 * Spotify, YouTube and SoundCloud refuse to run inside another page, so the hub
 * opens them in a standalone window instead of an embedded frame. Each service
 * keeps its own window: tapping a tile again brings that window forward rather
 * than reloading it and restarting whatever is playing.
 */

export type ServiceWindowResult = 'opened' | 'focused' | 'blocked';

export interface ServiceWindowOptions {
  url: string;
  /** Human-readable service name, shown while the window loads. */
  name: string;
  /** Unique window name, so each service reuses its own window. */
  windowName: string;
  width?: number;
  height?: number;
}

const openWindows = new Map<string, Window>();

const HTML_ESCAPES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (ch) => HTML_ESCAPES[ch] ?? ch);
}

function windowFeatures(width: number, height: number): string {
  const screenWidth =
    typeof window.screen?.availWidth === 'number' && window.screen.availWidth > 0
      ? window.screen.availWidth
      : width;
  const screenHeight =
    typeof window.screen?.availHeight === 'number' && window.screen.availHeight > 0
      ? window.screen.availHeight
      : height;

  const w = Math.max(360, Math.min(width, screenWidth));
  const h = Math.max(480, Math.min(height, screenHeight));
  const left = Math.max(0, Math.round((screenWidth - w) / 2));
  const top = Math.max(0, Math.round((screenHeight - h) / 2));

  return [
    `width=${w}`,
    `height=${h}`,
    `left=${left}`,
    `top=${top}`,
    'menubar=no',
    'toolbar=no',
    'location=yes',
    'status=no',
    'resizable=yes',
    'scrollbars=yes',
  ].join(',');
}

/**
 * Writes a short "Opening …" screen into the blank window so it never flashes
 * empty, and so the service does not receive this page as its referrer.
 */
function showLoadingScreen(win: Window, name: string): void {
  const safeName = escapeHtml(name);
  try {
    win.document.open();
    win.document.write(
      `<!doctype html><html><head><meta charset="utf-8">` +
        `<meta name="referrer" content="no-referrer"><title>${safeName}</title></head>` +
        `<body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#0b1020;` +
        `color:#e2e8f0;font:500 15px/1.4 system-ui,-apple-system,'Segoe UI',sans-serif">` +
        `<p>Opening ${safeName}…</p></body></html>`,
    );
    win.document.close();
  } catch {
    // The window is already showing the service, or the browser will not let us
    // write to it. It still navigates below.
  }
}

export function openServiceWindow({
  url,
  name,
  windowName,
  width = 1200,
  height = 800,
}: ServiceWindowOptions): ServiceWindowResult {
  if (typeof window === 'undefined') return 'blocked';

  const existing = openWindows.get(windowName);
  if (existing) {
    if (!existing.closed) {
      try {
        existing.focus();
        return 'focused';
      } catch {
        // The browser would not focus it; fall through and open a fresh window.
      }
    }
    openWindows.delete(windowName);
  }

  const win = window.open('', windowName, windowFeatures(width, height));
  if (!win) return 'blocked';

  try {
    // Sever the link back to this page before the service loads.
    win.opener = null;
  } catch {
    // Older browsers may not allow this; the window still works.
  }

  showLoadingScreen(win, name);

  try {
    win.location.replace(url);
  } catch {
    // The browser refused the navigation; nothing else can be done here.
  }

  openWindows.set(windowName, win);
  return 'opened';
}

/** Phones and tablets have no app-style windows, so they get a plain new tab. */
export function isCoarsePointer(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(pointer: coarse)').matches
  );
}

/** Test helper: forget any windows opened earlier in this page session. */
export function resetServiceWindowsForTests(): void {
  openWindows.clear();
}
