// One-off: cut design/Tech Engineer Evolution_ Beginner to Master.png (4x2 transparent sheet)
// into public/character/stage-N.webp on one shared canvas, feet on one baseline.
// Usage: node scripts/slice-character.mjs   (sharp comes with Next; not a direct dependency)
import sharp from "sharp";
import { mkdirSync } from "node:fs";

const SRC = "design/Tech Engineer Evolution_ Beginner to Master.png";
const OUT = "public/character";
const W = 512,
  H = 544,
  FOOT = H - 12; // canvas and baseline, same for every stage
const HAZE = 12; // the sheet has a faint alpha haze (<= 12) that shows as box edges once cut
const TOP = 1.1; // the top row is drawn ~10% smaller than the bottom row

// Region on the sheet, the character's body centre (x) and feet (y), and an optional mask
// for stages 7/8, whose hologram and cape sit too close for a straight cut.
const cut78 = (x, y) => (y < 680 ? x < 1080 : x < 1035);
const STAGES = [
  { x0: 40, x1: 400, y0: 0, y1: 470, cx: 190, foot: 466, scale: TOP },
  { x0: 400, x1: 740, y0: 0, y1: 470, cx: 565, foot: 466, scale: TOP },
  { x0: 740, x1: 1100, y0: 0, y1: 470, cx: 885, foot: 466, scale: TOP },
  { x0: 1100, x1: 1536, y0: 0, y1: 470, cx: 1290, foot: 466, scale: TOP },
  { x0: 0, x1: 330, y0: 470, y1: 1024, cx: 175, foot: 994 },
  { x0: 330, x1: 680, y0: 470, y1: 1024, cx: 510, foot: 994 },
  { x0: 680, x1: 1100, y0: 470, y1: 1024, cx: 830, foot: 994, keep: cut78 },
  {
    x0: 1030,
    x1: 1536,
    y0: 470,
    y1: 1024,
    cx: 1290,
    foot: 994,
    keep: (x, y) => !cut78(x, y),
  },
];

mkdirSync(OUT, { recursive: true });
for (const [i, s] of STAGES.entries()) {
  const k = s.scale ?? 1;
  let w = s.x1 - s.x0,
    h = s.y1 - s.y0;
  const src = await sharp(SRC).extract({ left: s.x0, top: s.y0, width: w, height: h }).ensureAlpha().raw().toBuffer();
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const a = (y * w + x) * 4 + 3;
      if (src[a] <= HAZE || (s.keep && !s.keep(x + s.x0, y + s.y0))) src[a] = 0;
    }
  w = Math.round(w * k);
  h = Math.round(h * k);
  const data = await sharp(src, {
    raw: { width: s.x1 - s.x0, height: s.y1 - s.y0, channels: 4 },
  })
    .resize(w, h)
    .raw()
    .toBuffer();
  const left = Math.round(W / 2 - (s.cx - s.x0) * k),
    top = Math.round(FOOT - (s.foot - s.y0) * k);
  // Clip the region to the canvas; anything cut off must be empty, or the art would lose pixels.
  const cl = Math.max(0, -left),
    ct = Math.max(0, -top),
    cr = Math.min(w, W - left),
    cb = Math.min(h, H - top);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      if ((x < cl || x >= cr || y < ct || y >= cb) && data[(y * w + x) * 4 + 3] > 24)
        throw new Error(`stage ${i + 1} does not fit the canvas (region pixel ${x},${y})`);
  const piece = await sharp(data, { raw: { width: w, height: h, channels: 4 } })
    .extract({ left: cl, top: ct, width: cr - cl, height: cb - ct })
    .png()
    .toBuffer();
  await sharp({
    create: {
      width: W,
      height: H,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .composite([{ input: piece, left: left + cl, top: top + ct }])
    .webp({ quality: 86, alphaQuality: 90 })
    .toFile(`${OUT}/stage-${i + 1}.webp`);
  console.log(`stage-${i + 1}.webp`);
}
