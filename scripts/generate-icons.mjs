import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const publicDir = path.resolve('public');
fs.mkdirSync(publicDir, { recursive: true });

// CRC32 lookup table for valid PNG chunks
const crcTable = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  crcTable[n] = c >>> 0;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcInput = Buffer.concat([typeBuf, data]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(crcInput), 0);
  return Buffer.concat([lenBuf, crcInput, crcBuf]);
}

function encodePNG(width, height, rgba) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4 + 1;
  const raw = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    raw[y * stride] = 0; // filter None
    rgba.copy(raw, y * stride + 1, y * width * 4, (y + 1) * width * 4);
  }
  const compressed = zlib.deflateSync(raw, { level: 9 });

  return Buffer.concat([
    signature,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', compressed),
    makeChunk('IEND', Buffer.alloc(0)),
  ]);
}

function clamp(v, min = 0, max = 1) {
  return Math.max(min, Math.min(max, v));
}

function sdRoundedBox(px, py, cx, cy, hw, hh, r) {
  const qx = Math.abs(px - cx) - (hw - r);
  const qy = Math.abs(py - cy) - (hh - r);
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
}

function blend(dst, srcR, srcG, srcB, srcA) {
  const a = clamp(srcA);
  const inv = 1 - a;
  dst[0] = srcR * a + dst[0] * inv;
  dst[1] = srcG * a + dst[1] * inv;
  dst[2] = srcB * a + dst[2] * inv;
  dst[3] = a + dst[3] * inv;
}

function renderSiteDeckIcon(size, maskable = false) {
  const buf = Buffer.alloc(size * size * 4);
  const scale = maskable ? 0.78 : 0.92;
  const aa = 1.4 / size;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const nx = (x + 0.5) / size;
      const ny = (y + 0.5) / size;
      const px = [0, 0, 0, 0];

      // Outer squircle or full bleed for maskable/apple-touch-icon
      let outerAlpha = 1;
      if (!maskable) {
        const dOuter = sdRoundedBox(nx, ny, 0.5, 0.5, 0.47, 0.47, 0.21);
        outerAlpha = clamp(0.5 - dOuter / aa);
      }

      if (outerAlpha > 0) {
        // Rich deep Liquid Glass aurora gradient background
        const g1 = clamp(1 - Math.hypot(nx - 0.2, ny - 0.15) * 1.15);
        const g2 = clamp(1 - Math.hypot(nx - 0.85, ny - 0.85) * 1.1);
        const g3 = clamp(1 - Math.hypot(nx - 0.78, ny - 0.22) * 1.3);

        const bgR = clamp(12 + g1 * 38 + g2 * 24 + g3 * 95, 0, 255);
        const bgG = clamp(18 + g1 * 112 + g2 * 65 + g3 * 45, 0, 255);
        const bgB = clamp(38 + g1 * 205 + g2 * 155 + g3 * 185, 0, 255);
        blend(px, bgR, bgG, bgB, outerAlpha);

        // Normalize inner artwork coordinates
        const ix = (nx - 0.5) / scale + 0.5;
        const iy = (ny - 0.5) / scale + 0.5;

        // Back layered glass deck card (tilted visual depth via offset)
        const dBack = sdRoundedBox(ix, iy, 0.5, 0.36, 0.26, 0.16, 0.065);
        const aBack = clamp(0.5 - dBack / aa) * outerAlpha;
        if (aBack > 0) {
          blend(px, 125, 211, 252, 0.28 * aBack);
        }

        // Middle layered glass deck card
        const dMid = sdRoundedBox(ix, iy, 0.5, 0.46, 0.30, 0.18, 0.075);
        const aMid = clamp(0.5 - dMid / aa) * outerAlpha;
        if (aMid > 0) {
          blend(px, 165, 180, 252, 0.38 * aMid);
        }

        // Front primary Liquid Glass window card
        const dFront = sdRoundedBox(ix, iy, 0.5, 0.58, 0.34, 0.22, 0.085);
        const aFront = clamp(0.5 - dFront / aa) * outerAlpha;
        if (aFront > 0) {
          const sheen = clamp(1 - (iy - 0.36) * 2.1);
          blend(px, 240 + sheen * 15, 248 + sheen * 7, 255, (0.86 + sheen * 0.1) * aFront);

          // Specular border highlight on front card
          const borderBand = Math.abs(dFront) < 0.011 ? 1 : 0;
          if (borderBand) {
            blend(px, 255, 255, 255, 0.55 * aFront);
          }

          // Window pill dots / accent bar inside front card
          const dBar = sdRoundedBox(ix, iy, 0.5, 0.465, 0.22, 0.022, 0.011);
          const aBar = clamp(0.5 - dBar / aa) * aFront;
          if (aBar > 0) {
            blend(px, 37, 99, 235, 0.85 * aBar);
          }

          // Two mini tile pills inside front card representing wrapped apps
          const dTile1 = sdRoundedBox(ix, iy, 0.385, 0.625, 0.085, 0.085, 0.032);
          const aTile1 = clamp(0.5 - dTile1 / aa) * aFront;
          if (aTile1 > 0) {
            blend(px, 14, 165, 233, 0.92 * aTile1);
          }

          const dTile2 = sdRoundedBox(ix, iy, 0.615, 0.625, 0.085, 0.085, 0.032);
          const aTile2 = clamp(0.5 - dTile2 / aa) * aFront;
          if (aTile2 > 0) {
            blend(px, 99, 102, 241, 0.92 * aTile2);
          }
        }
      }

      const idx = (y * size + x) * 4;
      buf[idx] = Math.round(clamp(px[0], 0, 255));
      buf[idx + 1] = Math.round(clamp(px[1], 0, 255));
      buf[idx + 2] = Math.round(clamp(px[2], 0, 255));
      buf[idx + 3] = Math.round(clamp(px[3], 0, 1) * 255);
    }
  }

  return encodePNG(size, size, buf);
}

fs.writeFileSync(path.join(publicDir, 'favicon-32x32.png'), renderSiteDeckIcon(32, false));
fs.writeFileSync(path.join(publicDir, 'apple-touch-icon.png'), renderSiteDeckIcon(180, true));
fs.writeFileSync(path.join(publicDir, 'pwa-192x192.png'), renderSiteDeckIcon(192, false));
fs.writeFileSync(path.join(publicDir, 'pwa-512x512.png'), renderSiteDeckIcon(512, false));
fs.writeFileSync(path.join(publicDir, 'pwa-maskable-512x512.png'), renderSiteDeckIcon(512, true));

console.log('Generated SiteDeck PNG icons successfully.');
