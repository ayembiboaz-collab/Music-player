import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const publicDir = path.resolve(process.cwd(), 'public');
fs.mkdirSync(publicDir, { recursive: true });

function crc32(buf: Buffer): number {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc ^= buf[i];
    for (let j = 0; j < 8; j++) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function sdRoundedBox(px: number, py: number, bx: number, by: number, r: number): number {
  const qx = Math.abs(px) - bx + r;
  const qy = Math.abs(py) - by + r;
  const outDist = Math.hypot(Math.max(qx, 0), Math.max(qy, 0));
  const inDist = Math.min(Math.max(qx, qy), 0);
  return outDist + inDist - r;
}

function renderSiteDeckIcon(size: number, maskable: boolean): Buffer {
  const raw = Buffer.alloc(size * (size * 4 + 1));

  for (let y = 0; y < size; y++) {
    const rowOffset = y * (size * 4 + 1);
    raw[rowOffset] = 0; // filter None

    for (let x = 0; x < size; x++) {
      const u = (x + 0.5) / size;
      const v = (y + 0.5) / size;
      const cx = (u - 0.5) * 2;
      const cy = (v - 0.5) * 2;

      // Base Liquid Glass deep twilight-indigo gradient
      const bgMix = 0.5 * u + 0.5 * v;
      let r = 10 + 26 * (1 - v) + 20 * bgMix;
      let g = 16 + 44 * (1 - v) + 18 * u;
      let b = 36 + 98 * (1 - v * 0.65) + 42 * u;

      // Ambient cyan-violet aurora glow
      const glow1 = Math.exp(-((cx + 0.35) ** 2 + (cy + 0.38) ** 2) * 2.2);
      const glow2 = Math.exp(-((cx - 0.38) ** 2 + (cy - 0.35) ** 2) * 2.4);
      r += glow1 * 38 + glow2 * 112;
      g += glow1 * 145 + glow2 * 62;
      b += glow1 * 215 + glow2 * 195;

      // Back tilted glass card
      const scale = maskable ? 1.28 : 1.0;
      const sx = cx * scale;
      const sy = cy * scale;

      const backDist = sdRoundedBox(sx - 0.08, sy + 0.1, 0.42, 0.32, 0.12);
      const backAlpha = 1 - smoothstep(-0.01, 0.015, backDist);
      if (backAlpha > 0) {
        const glassR = 120 + 60 * (1 - v);
        const glassG = 195 + 45 * (1 - v);
        const glassB = 255;
        const blend = backAlpha * 0.34;
        r = r * (1 - blend) + glassR * blend;
        g = g * (1 - blend) + glassG * blend;
        b = b * (1 - blend) + glassB * blend;
      }

      // Front primary Liquid Glass deck window
      const frontDist = sdRoundedBox(sx + 0.06, sy - 0.06, 0.46, 0.36, 0.13);
      const frontAlpha = 1 - smoothstep(-0.01, 0.014, frontDist);
      if (frontAlpha > 0) {
        const sheen = Math.max(0, 1 - (v * 1.3 + u * 0.3));
        const glassR = 215 + 38 * sheen;
        const glassG = 236 + 18 * sheen;
        const glassB = 255;
        const fillBlend = frontAlpha * (0.28 + 0.32 * sheen);
        r = r * (1 - fillBlend) + glassR * fillBlend;
        g = g * (1 - fillBlend) + glassG * fillBlend;
        b = b * (1 - fillBlend) + glassB * fillBlend;

        // Specular rim border on front glass card
        const rim = (1 - smoothstep(0.0, 0.022, Math.abs(frontDist + 0.012))) * frontAlpha;
        r = r * (1 - rim * 0.72) + 255 * (rim * 0.72);
        g = g * (1 - rim * 0.72) + 255 * (rim * 0.72);
        b = b * (1 - rim * 0.72) + 255 * (rim * 0.72);

        // Luminous launch tile inside the glass window
        const tileDist = sdRoundedBox(sx + 0.06, sy - 0.04, 0.16, 0.16, 0.06);
        const tileAlpha = (1 - smoothstep(-0.008, 0.012, tileDist)) * frontAlpha;
        r = r * (1 - tileAlpha * 0.88) + 248 * (tileAlpha * 0.88);
        g = g * (1 - tileAlpha * 0.88) + 252 * (tileAlpha * 0.88);
        b = b * (1 - tileAlpha * 0.88) + 255 * (tileAlpha * 0.88);
      }

      // Outer squircle mask for non-maskable icons
      let alpha = 255;
      if (!maskable) {
        const outerDist = sdRoundedBox(cx, cy, 0.94, 0.94, 0.42);
        const outerCov = 1 - smoothstep(-0.012, 0.012, outerDist);
        alpha = Math.round(outerCov * 255);
      }

      const pxOffset = rowOffset + 1 + x * 4;
      raw[pxOffset] = Math.max(0, Math.min(255, Math.round(r)));
      raw[pxOffset + 1] = Math.max(0, Math.min(255, Math.round(g)));
      raw[pxOffset + 2] = Math.max(0, Math.min(255, Math.round(b)));
      raw[pxOffset + 3] = alpha;
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    signature,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', idat),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

fs.writeFileSync(path.join(publicDir, 'apple-touch-icon.png'), renderSiteDeckIcon(180, true));
fs.writeFileSync(path.join(publicDir, 'pwa-192x192.png'), renderSiteDeckIcon(192, false));
fs.writeFileSync(path.join(publicDir, 'pwa-512x512.png'), renderSiteDeckIcon(512, false));
fs.writeFileSync(path.join(publicDir, 'pwa-maskable-512x512.png'), renderSiteDeckIcon(512, true));
console.log('Generated SiteDeck PNG icons successfully.');
