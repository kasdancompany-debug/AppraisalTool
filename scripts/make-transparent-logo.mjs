/**
 * Flood-fill from edges: remove black interior + navy frame (JPEG or PNG source).
 * Run: node scripts/make-transparent-logo.mjs
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import sharp from "sharp";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, "..");

const LOCAL_SRC = path.join(root, "assets", "pricepulse-logo-source.jpg");
const FALLBACK_SRC = path.join(
  "C:",
  "Users",
  "Dania",
  ".cursor",
  "projects",
  "c-Users-Dania-OneDrive-Desktop-SAULT-NISSAN-APPRAISAL-TOOL",
  "assets",
  "c__Users_Dania_AppData_Roaming_Cursor_User_workspaceStorage_6d77f515c1a28d1b4394800da836cdec_images_Logo-5bf73908-d501-4e30-90c9-aa3b0c02fa0c.png"
);
const DST = path.join(root, "public", "pricepulse-logo.png");

function isBackground(r, g, b) {
  const L = 0.299 * r + 0.587 * g + 0.114 * b;
  const mx = Math.max(r, g, b);
  const mn = Math.min(r, g, b);
  // Light / white matte (common on exported JPEGs)
  if (r > 248 && g > 248 && b > 248) return true;
  if (L > 252 && mx - mn < 6) return true;
  // Black fill + dark navy frame
  if (L < 44 && mx < 58) return true;
  if (r < 78 && g < 88 && b < 112 && b >= r - 12 && L < 105) return true;
  return false;
}

async function main() {
  const SRC = fs.existsSync(LOCAL_SRC) ? LOCAL_SRC : FALLBACK_SRC;
  if (!fs.existsSync(SRC)) {
    console.error("Source logo not found. Add assets/pricepulse-logo-source.jpg or update FALLBACK_SRC.");
    process.exit(1);
  }

  const { data, info } = await sharp(SRC)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const w = info.width;
  const h = info.height;
  const buf = new Uint8Array(data);

  const at = (x, y) => (y * w + x) * 4;
  const seen = new Uint8Array(w * h);
  const q = [];

  function trySeed(x, y) {
    if (x < 0 || x >= w || y < 0 || y >= h) return;
    const i = at(x, y);
    const r = buf[i];
    const g = buf[i + 1];
    const b = buf[i + 2];
    if (!isBackground(r, g, b)) return;
    const k = y * w + x;
    if (seen[k]) return;
    seen[k] = 1;
    q.push([x, y]);
  }

  for (let x = 0; x < w; x++) {
    trySeed(x, 0);
    trySeed(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    trySeed(0, y);
    trySeed(w - 1, y);
  }

  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];
  while (q.length) {
    const [x, y] = q.pop();
    for (const [dx, dy] of dirs) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
      const k = ny * w + nx;
      if (seen[k]) continue;
      const i = at(nx, ny);
      const r = buf[i];
      const g = buf[i + 1];
      const b = buf[i + 2];
      if (!isBackground(r, g, b)) continue;
      seen[k] = 1;
      q.push([nx, ny]);
    }
  }

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (seen[y * w + x]) {
        buf[at(x, y) + 3] = 0;
      }
    }
  }

  fs.mkdirSync(path.dirname(DST), { recursive: true });
  await sharp(buf, { raw: { width: w, height: h, channels: 4 } })
    .png()
    .toFile(DST);

  console.log("Wrote", DST, `${w}x${h}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
