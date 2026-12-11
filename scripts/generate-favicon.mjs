/**
 * Genera favicons PNG/ICO a partir del cuenco del logo Gunnen.
 * Chrome (sobre todo Android) ignora el SVG apaisado y muestra una "G" genérica.
 */
import { execFileSync } from "node:child_process";
import path from "node:path";
import sharp from "sharp";

const ROOT = path.resolve(import.meta.dirname, "..");
const PUBLIC = path.join(ROOT, "public");
const SRC = path.join(PUBLIC, "images", "logo", "gunnen-logo.svg");
const BG = { r: 250, g: 250, b: 249, alpha: 1 }; // #fafaf9

const BOWL = { left: 1966, top: 0, width: 2093, height: 1065 };
const RENDER_DENSITY = 300;
const BOWL_RATIO = 0.8;

async function extractBowl() {
  const rendered = await sharp(SRC, { density: RENDER_DENSITY }).ensureAlpha().png().toBuffer();
  return sharp(rendered).extract(BOWL).png().toBuffer();
}

async function squareIcon(bowl, size) {
  const inner = Math.round(size * BOWL_RATIO);
  const resized = await sharp(bowl)
    .resize({ width: inner, height: inner, fit: "inside" })
    .png()
    .toBuffer();

  return sharp({
    create: { width: size, height: size, channels: 4, background: BG },
  })
    .composite([{ input: resized, gravity: "center" }])
    .png()
    .toBuffer();
}

async function writePng(file, buffer) {
  const dest = path.join(PUBLIC, file);
  await sharp(buffer).png({ compressionLevel: 9 }).toFile(dest);
  const { width, height } = await sharp(dest).metadata();
  console.log(`  ${file}  ${width}x${height}`);
}

const bowl = await extractBowl();

const sizes = {
  "favicon-32x32.png": 32,
  "favicon-48x48.png": 48,
  "apple-touch-icon.png": 180,
  "android-chrome-192x192.png": 192,
  "android-chrome-512x512.png": 512,
};

console.log("Generando favicons…");
for (const [file, size] of Object.entries(sizes)) {
  await writePng(file, await squareIcon(bowl, size));
}

const icoPng = path.join(PUBLIC, "android-chrome-192x192.png");
const icoOut = path.join(PUBLIC, "favicon.ico");
execFileSync(
  "python",
  [
    "-c",
    [
      "from PIL import Image",
      `im = Image.open(r'${icoPng}').convert('RGBA')`,
      `im.save(r'${icoOut}', format='ICO', sizes=[(16,16),(32,32),(48,48)])`,
      "print('  favicon.ico  16/32/48')",
    ].join("\n"),
  ],
  { stdio: "inherit" }
);
