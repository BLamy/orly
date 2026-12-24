// Draws the bookcase's wood grain: `node tools/shelf/wood.mjs`
//
// Three seamless tiles, white where the wood is plain and shading to a warm brown
// along the growth rings, fibres and pores. library.css multiplies them over each
// finish's own colour, so one set of tiles serves walnut, oak and the painted cases
// alike. Everything comes from seeded noise: the script always draws the same wood.
import { mkdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const OUT = fileURLToPath(new URL('../../apps/bookshelf/src/library/wood/', import.meta.url));
mkdirSync(OUT, { recursive: true });

/** What the darkest line in the wood multiplies the finish by. */
const LINE = [0.42, 0.25, 0.15];

const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const mod = (x, n) => ((x % n) + n) % n;
/** A steady random number, 0 to 1, for a pair of whole numbers. */
function pick(x, y, seed) {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 2246822519)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

/** Gradient noise that repeats every `px` by `py` cells, about -1 to 1. u and v run 0 to 1 over the tile. */
function noise(seed, px, py) {
  const dot = (ix, iy, fx, fy) => {
    const a = pick(mod(ix, px), mod(iy, py), seed) * Math.PI * 2;
    return Math.cos(a) * fx + Math.sin(a) * fy;
  };
  const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10);
  return (u, v) => {
    const x = u * px;
    const y = v * py;
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = x - ix;
    const fy = y - iy;
    const sx = fade(fx);
    const sy = fade(fy);
    const top = dot(ix, iy, fx, fy) * (1 - sx) + dot(ix + 1, iy, fx - 1, fy) * sx;
    const low = dot(ix, iy + 1, fx, fy - 1) * (1 - sx) + dot(ix + 1, iy + 1, fx - 1, fy - 1) * sx;
    return (top * (1 - sy) + low * sy) * 1.5;
  };
}

/** One board's grain, 0 (plain) to 1 (darkest line). `along` runs with the grain and `across`
 *  over it, both 0 to 1 and both seamless. */
function board(seed, { rings, sway, fibres, length }) {
  const drift = noise(seed, 2, 2); // the slow wander that opens the rings into cathedrals
  const bend = noise(seed + 1, 4, 5);
  const ripple = noise(seed + 2, 15, 13);
  const crowd = noise(seed + 3, 1, Math.max(3, Math.round(rings / 3))); // rings bunch up in lean years
  const long = noise(seed + 4, Math.round(length / 3), Math.round(fibres * 0.55));
  const strand = noise(seed + 5, length, fibres);
  const fine = noise(seed + 6, length * 4, fibres * 2);
  const pore = noise(seed + 7, length * 6, fibres * 1.5);
  const cloud = noise(seed + 8, 4, 2);
  const ribbon = noise(seed + 9, 13, 3);
  return (along, across) => {
    const at =
      across * rings + sway * drift(along, across) + sway * 0.36 * bend(along, across) +
      0.1 * ripple(along, across) + 0.75 * crowd(along, across);
    const index = Math.floor(at);
    const ring = at - index;
    const bold = 0.25 + 0.75 * pick(mod(index, rings), 7, seed) ** 1.4; // no two rings are equally dark
    // spring wood darkens slowly into a thin summer line, then starts again pale
    const late = smooth(0.4, 0.92, ring) ** 2.2 * (1 - smooth(0.94, 1, ring));
    const fibre = 0.5 + 0.34 * long(along, across) + 0.36 * strand(along, across) + 0.22 * fine(along, across);
    const pores = smooth(0.4, 0.66, pore(along, across)) * (0.4 + 0.6 * late);
    const tone = 0.5 + 0.42 * cloud(along, across) + 0.3 * ribbon(along, across);
    return 0.36 * late * bold + 0.3 * fibre + 0.22 * pores + 0.2 * tone;
  };
}

async function save(name, width, height, quality, at) {
  const px = Buffer.alloc(width * height * 3);
  for (let y = 0, i = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const [dark, light = 1] = at(x, y);
      for (let k = 0; k < 3; k++) px[i++] = Math.round(255 * Math.min(1, Math.max(0, light * (1 - dark * (1 - LINE[k])))));
    }
  }
  const file = `${OUT}${name}.webp`;
  await sharp(px, { raw: { width, height, channels: 3 } }).webp({ quality, effort: 6 }).toFile(file);
  console.log(`${name}.webp`, `${width}x${height}`, `${(statSync(file).size / 1024).toFixed(0)} KB`);
}

// Boards, crown and plinth: grain runs left to right. Drawn at twice its size on the page.
{
  const W = 2048;
  const H = 320;
  const grain = board(11, { rings: 23, sway: 3.4, fibres: 150, length: 20 });
  await save('grain-across', W, H, 56, (x, y) => [grain(x / W, y / H)]);
}
// Uprights: the same timber stood on end.
{
  const W = 256;
  const H = 2048;
  const grain = board(29, { rings: 19, sway: 2.8, fibres: 118, length: 20 });
  await save('grain-up', W, H, 56, (x, y) => [grain(y / H, x / W)]);
}
// The back panel: four tongue-and-groove planks, each cut from a different board. It stands in
// shade behind the books, so it is drawn at its size on the page and left a little soft.
{
  const PLANKS = 4;
  const PLANK = 172;
  const W = PLANKS * PLANK;
  const H = 1024;
  const cuts = Array.from({ length: PLANKS }, (_, i) =>
    board(60 + i * 17, { rings: 15 + (i % 3) * 3, sway: 3.6 - (i % 2) * 1.1, fibres: 84, length: 11 }));
  const tones = [0.97, 0.91, 1, 0.94];
  await save('planks', W, H, 50, (x, y) => {
    const i = Math.floor(x / PLANK);
    const at = x - i * PLANK;
    const dark = 0.8 * cuts[i](y / H, (at + 0.5) / PLANK);
    // the groove between two planks: a dark slot with a lit lip on its right
    if (at === 0) return [dark, 0.34];
    if (at === PLANK - 1) return [dark, 0.55];
    if (at === 1) return [dark * 0.6, 1];
    return [dark, tones[i] * (1 - 0.14 * (1 - smooth(1, 10, Math.min(at, PLANK - 1 - at))))];
  });
}
