import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const SRC = path.resolve("public/athlete.jpeg");
const OUT_DIR = path.resolve("public/icons");
const PUBLIC_DIR = path.resolve("public");
fs.mkdirSync(OUT_DIR, { recursive: true });

// public/athlete.jpeg is 735 x 785.
// Tight face square crop for crisp favicons & app icons.
const FACE_CROP = { left: 107, top: 0, width: 520, height: 520 };
// Full-bleed square crop for maskable icon (head sits safely inside the inner 80% circle).
const MASKABLE_CROP = { left: 0, top: 0, width: 735, height: 735 };

async function makePng(size, crop) {
  return sharp(SRC)
    .extract(crop)
    .resize(size, size, { fit: "cover", position: "top" })
    .png()
    .toBuffer();
}

function buildIco(entries) {
  const count = entries.length;
  const headerSize = 6 + count * 16;
  const header = Buffer.alloc(headerSize);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(count, 4);

  let offset = headerSize;
  const buffers = [header];
  entries.forEach((entry, idx) => {
    const pos = 6 + idx * 16;
    header.writeUInt8(entry.size >= 256 ? 0 : entry.size, pos + 0);
    header.writeUInt8(entry.size >= 256 ? 0 : entry.size, pos + 1);
    header.writeUInt8(0, pos + 2);
    header.writeUInt8(0, pos + 3);
    header.writeUInt16LE(1, pos + 4);
    header.writeUInt16LE(32, pos + 6);
    header.writeUInt32LE(entry.buf.length, pos + 8);
    header.writeUInt32LE(offset, pos + 12);
    offset += entry.buf.length;
    buffers.push(entry.buf);
  });
  return Buffer.concat(buffers);
}

const fav16 = await makePng(16, FACE_CROP);
const fav32 = await makePng(32, FACE_CROP);
const apple180 = await makePng(180, FACE_CROP);
const icon192 = await makePng(192, FACE_CROP);
const icon512 = await makePng(512, FACE_CROP);
const maskable512 = await makePng(512, MASKABLE_CROP);

fs.writeFileSync(path.join(OUT_DIR, "favicon-16.png"), fav16);
fs.writeFileSync(path.join(OUT_DIR, "favicon-32.png"), fav32);
fs.writeFileSync(path.join(OUT_DIR, "apple-touch-icon.png"), apple180);
fs.writeFileSync(path.join(OUT_DIR, "icon-192.png"), icon192);
fs.writeFileSync(path.join(OUT_DIR, "icon-512.png"), icon512);
fs.writeFileSync(path.join(OUT_DIR, "maskable-512.png"), maskable512);

fs.writeFileSync(
  path.join(PUBLIC_DIR, "favicon.ico"),
  buildIco([
    { size: 16, buf: fav16 },
    { size: 32, buf: fav32 },
  ])
);

const oldSvg = path.join(OUT_DIR, "icon.svg");
if (fs.existsSync(oldSvg)) fs.unlinkSync(oldSvg);

console.log("Generated all face-cropped icons from public/athlete.jpeg (maskable full-bleed).");
