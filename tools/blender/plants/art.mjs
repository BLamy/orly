// Paints the pictures the plant models wear: leaves with their outlines cut out, striped
// and banded blades, cactus skin, six glazes and potting soil.
//
//   node tools/blender/plants/art.mjs            all of them, into tools/blender/plants/art/
//   node tools/blender/plants/art.mjs monstera   only the ones named
//
// Everything is drawn from distances and seeded noise, so the same script always paints the
// same pictures. Pots, blades and cactus skin stand upright: the foot is the bottom row.
// Leaf pictures are sheets of 2 x 2 different leaves, and those hang: the stalk joins near
// the top of the tile and the tip is near the bottom. art.json has the exact points, as
// fractions of a tile from its top left corner, and the width a tile should be drawn at for
// a height of 1.
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const OUT = new URL('./art/', import.meta.url);

// ---------- small maths ----------

const clamp = (v, lo = 0, hi = 1) => (v < lo ? lo : v > hi ? hi : v);
const mix = (a, b, t) => a + (b - a) * t;
const step = (lo, hi, v) => { const t = clamp((v - lo) / (hi - lo)); return t * t * (3 - 2 * t); };
const blend = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
/** The larger of two, with the corner where they cross rounded over a width of `k`. */
const roundMax = (a, b, k) => { const h = clamp(0.5 + (0.5 * (a - b)) / k); return mix(b, a, h) + k * h * (1 - h); };

function hash(x, y, seed) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(seed, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
/** Smooth noise from 0 to 1. `wrap` makes it repeat every that many units of x. */
function noise(x, y, seed, wrap = 0) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const u = step(0, 1, x - xi), v = step(0, 1, y - yi);
  const at = (i, j) => hash(wrap ? (((xi + i) % wrap) + wrap) % wrap : xi + i, yi + j, seed);
  return mix(mix(at(0, 0), at(1, 0), u), mix(at(0, 1), at(1, 1), u), v);
}
function cloud(x, y, seed, octaves = 4, wrap = 0) {
  let sum = 0, size = 0.5, total = 0;
  for (let o = 0; o < octaves; o++) {
    const f = 2 ** o;
    sum += size * noise(x * f, y * f, seed + o * 17, wrap * f);
    total += size;
    size /= 2;
  }
  return sum / total;
}
const random = (seed) => { let n = 0; return (lo = 0, hi = 1) => mix(lo, hi, hash(n++, 7, seed)); };

/** Points along a chain of cubic curves: [start, control, control, end, control, control, end, ...]. */
function curve(p, each = 18) {
  const out = [p[0]];
  for (let i = 0; i + 3 < p.length; i += 3) {
    const [a, b, c, d] = p.slice(i, i + 4);
    for (let n = 1; n <= each; n++) {
      const t = n / each, s = 1 - t;
      out.push([0, 1].map((k) => s * s * s * a[k] + 3 * s * s * t * b[k] + 3 * s * t * t * c[k] + t * t * t * d[k]));
    }
  }
  return out;
}
/** Distance from a point to a line of points, and how far along the line (0 to 1) it is nearest. */
function toLine(px, py, line) {
  let best = Infinity, along = 0;
  for (let i = 0; i + 1 < line.length; i++) {
    const [ax, ay] = line[i], [bx, by] = line[i + 1];
    const dx = bx - ax, dy = by - ay;
    const t = clamp(((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1));
    const d = (px - ax - t * dx) ** 2 + (py - ay - t * dy) ** 2;
    if (d < best) { best = d; along = (i + t) / (line.length - 1); }
  }
  return [Math.sqrt(best), along];
}
/** Distance to a closed outline, negative inside it. */
function toOutline(px, py, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ax, ay] = ring[i], [bx, by] = ring[j];
    if (ay > py !== by > py && px < ((bx - ax) * (py - ay)) / (by - ay) + ax) inside = !inside;
  }
  const d = toLine(px, py, [...ring, ring[0]])[0];
  return inside ? -d : d;
}

// ---------- pictures ----------

/** Runs `paint(x, y)` for every pixel of a picture, x and y from 0 to 1. It returns
 *  { rgb, alpha = 1, height }: a colour of 0 to 255 values, and how far the surface stands
 *  out, from which a normal map is made when any pixel gives one. */
async function picture(name, width, height, paint, { relief = 0, wrap = false, quality = 86, lossyAlpha = 92 } = {}) {
  const colour = Buffer.alloc(width * height * 4);
  const rise = new Float32Array(width * height);
  let cut = false;
  for (let j = 0; j < height; j++) {
    for (let i = 0; i < width; i++) {
      const { rgb, alpha = 1, height: h = 0 } = paint((i + 0.5) / width, (j + 0.5) / height);
      const at = j * width + i;
      for (let c = 0; c < 3; c++) colour[at * 4 + c] = Math.round(clamp(rgb[c], 0, 255));
      colour[at * 4 + 3] = Math.round(clamp(alpha) * 255);
      if (alpha < 1) cut = true;
      rise[at] = h;
    }
  }
  const image = sharp(colour, { raw: { width, height, channels: 4 } });
  await (cut ? image : image.removeAlpha()).webp({ quality, alphaQuality: lossyAlpha, effort: 6, exact: true }).toFile(fileURLToPath(new URL(`${name}.webp`, OUT)));
  if (relief) {
    const normal = Buffer.alloc(width * height * 3);
    const get = (i, j) => rise[clamp(j, 0, height - 1) * width + (wrap ? (i + width) % width : clamp(i, 0, width - 1))];
    for (let j = 0; j < height; j++) {
      for (let i = 0; i < width; i++) {
        const nx = (get(i - 1, j) - get(i + 1, j)) * relief, ny = (get(i, j - 1) - get(i, j + 1)) * relief;
        const n = 127.5 / Math.hypot(nx, ny, 1);
        const at = (j * width + i) * 3;
        normal[at] = 127.5 + nx * n;
        normal[at + 1] = 127.5 - ny * n; // glTF normals have y up, pictures have it down
        normal[at + 2] = 127.5 + n;
      }
    }
    await sharp(normal, { raw: { width, height, channels: 3 } })
      .resize(Math.round(width / 2)).webp({ quality: 80, effort: 6 }).toFile(fileURLToPath(new URL(`${name}-normal.webp`, OUT)));
  }
}

/** A 2 x 2 sheet of leaves. Each leaf paints { rgb, alpha, height } in its own tile. */
function sheet(name, tile, leaves, options) {
  return picture(name, tile * 2, tile * 2, (x, y) => {
    const i = x < 0.5 ? 0 : 1, j = y < 0.5 ? 0 : 1;
    return leaves[j * 2 + i](x * 2 - i, y * 2 - j, 1 / tile);
  }, options);
}
const mirror = (points) => points.map(([x, y]) => [1 - x, y]);

// ---------- monstera ----------

/** One leaf. Lobes run between side veins that leave the midrib flat near the stalk and
 *  steeper toward the tip; the cuts between them end round, well short of the midrib. */
function monsteraLeaf({ seed, lobes, depth, young = false }) {
  const r = random(seed);
  const top = 0.205, tip = 0.985;
  const side = () => {
    const w = r(0.435, 0.47), shoulder = r(0.055, 0.085);
    return [[0.5, top], [0.508, 0.14], [0.55, shoulder], [0.65, shoulder - 0.012], [0.5 + w * 0.8, shoulder - 0.02], [0.5 + w * 1.02, 0.2], [0.5 + w, 0.37], [0.5 + w * 0.95, 0.6], [0.5 + w * 0.52, 0.83], [0.5, tip]];
  };
  const right = curve(side()), left = mirror(curve(side()));
  const outline = [...right, ...left.reverse().slice(1, -1)];
  const spine = curve([[0.5, top], [0.5 + r(-0.012, 0.012), 0.45], [0.5 + r(-0.012, 0.012), 0.75], [0.5, tip]], 24);

  const veins = [], cuts = [], holes = [];
  for (const s of [1, -1]) {
    // where each side vein leaves the midrib, and how steeply it heads for the tip
    const vein = (t) => {
      const start = [0.5, mix(top, tip, t)];
      const angle = mix(-0.32, 0.92, Math.pow(clamp(t / 0.82), 0.72));
      return (along) => [start[0] + s * along * Math.cos(angle), start[1] + along * Math.sin(angle) + along * along * 0.34];
    };
    veins.push(Array.from({ length: 12 }, (_, i) => { const a = i / 11; return [0.5 + s * a * 0.4, top + 0.005 - a * 0.2 + a * a * 0.05]; }));
    const first = r(0.055, 0.075), last = 0.74;
    const places = Array.from({ length: lobes }, (_, i) => mix(first, last, Math.pow(i / (lobes - 1), 0.93)) + r(-0.012, 0.012));
    for (const t of places) veins.push(Array.from({ length: 14 }, (_, i) => vein(t)((i / 13) * 0.56)));
    for (let i = 0; i + 1 < places.length; i++) {
      if (young && i % 2) continue;
      const between = vein(mix(places[i], places[i + 1], 0.52));
      const reach = mix(0.47, 0.2, Math.pow(i / (places.length - 1), 1.1)); // half width of the leaf about there
      const from = young ? reach * r(0.62, 0.74) : reach * mix(0.62, 0.36, depth) * r(0.86, 1.14);
      cuts.push({ line: Array.from({ length: 16 }, (_, n) => between(from + (n / 15) * 0.6)), wide: r(0.0125, 0.0165) });
      // small windows beside the midrib, in line with some of the cuts
      if (!young && i < places.length - 2 && r() < 0.72) {
        const near = Math.max(0.045, from * 0.42);
        holes.push({ line: [between(near), between(near + Math.min(0.05, from * 0.24))], wide: r(0.0105, 0.0145) });
      }
    }
  }
  const deep = young ? [44, 112, 48] : [21, 74, 38], fresh = young ? [92, 160, 72] : [47, 116, 54], rib = young ? [168, 205, 120] : [134, 176, 104];

  return (x, y, px) => {
    let d = toOutline(x, y, outline);
    if (d > 0.03) return { rgb: deep, alpha: 0 };
    for (const c of cuts) {
      const [far, along] = toLine(x, y, c.line);
      // widest at its round inner end, then narrow, then opening at the edge of the leaf
      d = roundMax(d, c.wide * (1.18 - 0.5 * step(0, 0.3, along) + 1.1 * step(0.3, 1, along)) - far, 0.026);
    }
    for (const h of holes) d = Math.max(d, h.wide - toLine(x, y, h.line)[0]);
    const alpha = 0.5 - d / px;

    const [toRib, ribAlong] = toLine(x, y, spine);
    let nearest = Infinity;
    let lit = 0;
    for (const v of veins) {
      const [far, along] = toLine(x, y, v);
      nearest = Math.min(nearest, far);
      lit = Math.max(lit, (1 - step(0, mix(0.0062, 0.0028, along), far)) * (1 - 0.45 * along));
    }
    const puff = step(0, 0.045, nearest); // the leaf swells between its veins
    const age = cloud(x * 5, y * 5, seed);
    let rgb = blend(deep, fresh, clamp(0.16 + 0.42 * puff + 0.5 * (age - 0.5) + 0.22 * step(0.1, 0.42, Math.abs(x - 0.5)) + 0.12 * (y - 0.5)));
    // light from the upper left catches one side of each swelling
    const lean = step(-0.03, 0.03, nearest * Math.sign(x - 0.5) * -1);
    rgb = blend(rgb, fresh, 0.1 * lean * puff);
    rgb = blend(rgb, rib, 0.62 * lit);
    const width = mix(0.0115, 0.0035, ribAlong);
    rgb = blend(rgb, rib, 0.95 * (1 - step(width * 0.55, width * 1.25, toRib)));
    rgb = blend(rgb, [16, 58, 30], 0.35 * step(width, width * 1.5, toRib) * (1 - step(width * 1.5, width * 4, toRib)));
    rgb = blend(rgb, fresh, 0.4 * (1 - step(0, 0.012, -d))); // the thin edge lets light through
    return { rgb, alpha, height: 0.55 * puff - 0.35 * lit - 0.6 * (1 - step(width * 0.5, width * 3, toRib)) };
  };
}

// ---------- pothos ----------

/** One heart-shaped leaf, splashed with gold that runs out along its side veins. */
function pothosLeaf({ seed, gold }) {
  const r = random(seed);
  const top = 0.17, lean = r(-0.035, 0.035);
  const tip = [0.5 + lean, 0.978];
  const side = (s) => {
    const w = r(0.385, 0.43);
    return curve([[0.5, top], [0.505, 0.115], [0.55, 0.055], [0.64, 0.052], [0.5 + w * 0.82, 0.058], [0.5 + w * 1.03, 0.2], [0.5 + w, 0.4], [0.5 + w * 0.94, 0.62], [0.545 + s * lean, 0.82], [0.5 + s * lean, tip[1]]]);
  };
  const right = side(1), left = mirror(side(-1));
  const outline = [...right, ...left.reverse().slice(1, -1)];
  const spine = curve([[0.5, top], [0.5 - lean * 0.6, 0.42], [0.5, 0.7], tip], 20);
  const green = [58, 134, 46], dark = [30, 92, 34], yellow = [212, 208, 96], cream = [238, 234, 170];

  return (x, y, px) => {
    const d = toOutline(x, y, outline);
    if (d > 0.03) return { rgb: green, alpha: 0 };
    const [toRib, along] = toLine(x, y, spine);
    const out = Math.abs(x - 0.5), s = x > 0.5 ? 1 : 2;
    const across = y - 0.42 * out - 0.55 * out * out; // the same all along one side vein
    const vein = 1 - step(0.05, 0.16, Math.abs(((across * 9.5) % 1 + 1) % 1 - 0.5));
    const wander = cloud(x * 4, y * 4, seed + 5, 3) * 0.09;
    const streak = cloud((across + wander) * 17, out * 4.2 + s * 9, seed + 40, 4) + 0.22 * (cloud(x * 2.4, y * 2.4 + s, seed + 60, 2) - 0.5) * 2;
    const line = mix(0.86, 0.44, gold) + 0.07 * (1 - step(0, 0.05, toRib)); // the gold stops short of the rib
    const splash = step(line, line + 0.055, streak);
    const halo = step(line - 0.09, line + 0.02, streak);
    let rgb = blend(dark, green, clamp(0.42 + 0.75 * (cloud(x * 4, y * 4, seed) - 0.4) + 0.5 * out));
    rgb = blend(rgb, [104, 160, 58], 0.55 * halo);
    rgb = blend(rgb, blend(yellow, cream, cloud(x * 9, y * 9, seed + 3) * 0.8), splash);
    rgb = blend(rgb, [22, 74, 28], 0.2 * vein * step(0.02, 0.08, toRib) * (1 - splash * 0.6));
    const width = mix(0.012, 0.004, along);
    rgb = blend(rgb, [150, 190, 96], 0.7 * (1 - step(width * 0.4, width * 1.3, toRib)));
    rgb = blend(rgb, [20, 70, 26], 0.3 * step(width, width * 1.6, toRib) * (1 - step(width * 1.6, width * 4.5, toRib)));
    return { rgb, alpha: 0.5 - d / px, height: 0.28 * (1 - vein) - 0.7 * (1 - step(width * 0.5, width * 4, toRib)) };
  };
}

// ---------- string of hearts ----------

/** Tiny: about a dozen pixels on the shelf. Silver between dark veins, and a dark rim that
 *  keeps neighbours apart. */
function heartLeaf({ seed, silver }) {
  const r = random(seed);
  const top = 0.27;
  const side = () => {
    const w = r(0.42, 0.46);
    return curve([[0.5, top], [0.51, 0.17], [0.57, 0.075], [0.68, 0.075], [0.5 + w * 0.86, 0.075], [0.5 + w * 1.05, 0.25], [0.5 + w, 0.44], [0.5 + w * 0.88, 0.66], [0.56, 0.84], [0.5, 0.95]]);
  };
  const right = side(), left = mirror(side());
  const outline = [...right, ...left.reverse().slice(1, -1)];
  const dark = [46, 92, 62], mid = [74, 122, 86], light = [146, 178, 148], rim = [40, 70, 52];
  return (x, y, px) => {
    const d = toOutline(x, y, outline);
    if (d > 0.08) return { rgb: rim, alpha: 0 };
    const out = Math.abs(x - 0.5);
    const across = y - 0.5 * out;
    const vein = 1 - step(0.06, 0.24, Math.abs(((across * 4.2 + 0.2) % 1 + 1) % 1 - 0.5));
    const marble = cloud(x * 5, y * 5, seed, 2);
    const shine = clamp(silver * 1.1 * step(0.2, 0.66, marble) * (1 - 0.6 * vein) * step(0.02, 0.14, out));
    let rgb = blend(blend(dark, mid, marble), light, shine);
    rgb = blend(rgb, dark, 0.6 * (1 - step(0.012, 0.05, out)));
    rgb = blend(rgb, rim, 0.75 * (1 - step(0.02, 0.09, -d)));
    return { rgb, alpha: 0.5 - d / px };
  };
}

// ---------- blades ----------

/** Spider plant: x across the blade, y from its base (0) to its tip (1), as below. */
function spiderBlade(x, y) {
  const out = Math.abs(x - 0.5) * 2;
  const edge = 0.46 + 0.05 * (noise(y * 5, 1, 21) - 0.5) + 0.03 * (noise(y * 14, 2, 22) - 0.5);
  const fibre = noise(x * 46, y * 1.6, 23) - 0.5;
  const cream = [232, 232, 188], green = blend([74, 138, 48], [104, 166, 62], noise(x * 8, y * 3, 24));
  let rgb = blend(cream, green, step(edge - 0.05, edge + 0.05, out + fibre * 0.1));
  // a few green threads stray into the cream
  rgb = blend(rgb, green, 0.5 * step(0.8, 0.9, noise(x * 30, y * 0.8, 25)) * step(0.15, 0.3, out));
  rgb = blend(rgb, [58, 112, 40], 0.4 * step(0.86, 1, out));
  rgb = blend(rgb, [198, 214, 140], 0.5 * (1 - step(0, 0.12, y)));
  rgb = blend(rgb, [150, 118, 66], 0.8 * step(0.975, 1, y));
  return { rgb: rgb.map((c) => c * (1 + 0.1 * fibre)) };
}

/** Snake plant: four blades side by side. */
function snakeBlades(x, y) {
  const which = Math.min(3, Math.floor(x * 4)), u = x * 4 - which, seed = 31 + which * 9;
  const out = Math.abs(u - 0.5) * 2;
  // bands run across, bow a little, and tear along the fibres
  const tear = (noise(u * 15, y * 5, seed) - 0.5) * 0.016 + (noise(u * 34, y * 9, seed + 1) - 0.5) * 0.009;
  const bow = 0.02 * Math.cos((u - 0.5) * 3) + 0.03 * (noise(u * 2.2, y * 3, seed + 2) - 0.5);
  const band = cloud((y + tear + bow) * 34, which * 5 + u * 0.7, seed + 3, 2);
  const pale = step(0.47, 0.57, band);
  let rgb = blend([30, 66, 42], [128, 158, 116], pale * (0.72 + 0.28 * noise(u * 5, y * 20, seed + 4)));
  rgb = blend(rgb, [44, 86, 50], 0.35 * step(0.55, 0.8, out)); // darker beside the margin
  const margin = 0.8 + 0.035 * (noise(y * 8, u > 0.5 ? 1 : 2, seed + 5) - 0.5);
  rgb = blend(rgb, blend([214, 200, 98], [190, 186, 84], noise(y * 18, u * 3, seed + 6)), step(margin - 0.02, margin + 0.03, out));
  rgb = blend(rgb, [92, 116, 74], 0.4 * (1 - step(0, 0.07, y)));
  rgb = blend(rgb, [140, 110, 60], 0.85 * step(0.985, 1, y));
  return { rgb: rgb.map((c) => c * (1 + 0.08 * (noise(u * 40, y * 3, seed + 7) - 0.5))) };
}

/** Cactus skin: x around the body, y from soil to crown. Repeats around. */
function cactusSkin(x, y) {
  const tone = cloud(x * 8, y * 5, 61, 4, 8);
  let rgb = blend([52, 98, 66], [100, 144, 96], clamp(0.25 + 0.7 * (tone - 0.3) + 0.35 * y));
  rgb = blend(rgb, [170, 200, 150], 0.4 * flecks(x, y, 62, 96, 48, 0.35));
  rgb = blend(rgb, [150, 128, 84], 0.75 * (1 - step(0, 0.16, y + 0.1 * (cloud(x * 12, y * 6, 63, 3, 12) - 0.5)))); // corky foot
  return { rgb };
}

// ---------- pots ----------

/** Faint rings a potter's fingers leave. */
const rings = (y, seed) => cloud(y * 26, 0.5, seed, 2) - 0.5;
/** Round flecks scattered over the glaze, a few bigger than the rest. */
function flecks(x, y, seed, across, down, chance) {
  let most = 0;
  const gx = x * across, gy = y * down;
  for (let i = -1; i <= 1; i++) {
    for (let j = -1; j <= 1; j++) {
      const cx = Math.floor(gx) + i, cy = Math.floor(gy) + j, col = ((cx % across) + across) % across;
      if (hash(col, cy, seed) > chance) continue;
      const size = 0.1 + 0.32 * hash(col, cy, seed + 1) ** 3;
      const far = Math.hypot(gx - cx - hash(col, cy, seed + 2), gy - cy - hash(col, cy, seed + 3));
      most = Math.max(most, 1 - step(size * 0.7, size, far));
    }
  }
  return most;
}
/** x around the pot, y from its foot (0) to its rim (1). All repeat around. */
const GLAZES = {
  // terracotta, with the pale bloom minerals leave as a pot dries out
  pot0(x, y) {
    const tone = cloud(x * 10, y * 6, 70, 5, 10);
    let rgb = blend([154, 84, 58], [192, 120, 88], clamp(tone + 0.5 * rings(y, 71)));
    const bloom = step(0.5, 0.78, cloud(x * 7, y * 4, 72, 4, 7) + 0.3 * (1 - step(0, 0.35, y)) - 0.05);
    rgb = blend(rgb, [214, 180, 158], 0.3 * bloom);
    return { rgb };
  },
  // speckled stoneware
  pot1(x, y) {
    let rgb = blend([206, 194, 168], [228, 219, 198], clamp(cloud(x * 8, y * 5, 80, 4, 8) + 0.6 * rings(y, 81)));
    rgb = blend(rgb, [106, 78, 52], 0.85 * flecks(x, y, 82, 64, 26, 0.3));
    rgb = blend(rgb, [150, 116, 82], 0.5 * flecks(x, y, 86, 110, 46, 0.22));
    return { rgb };
  },
  // glaze poured over raw clay, pooling thick and dark where it stopped
  pot2(x, y) {
    let run = 0.33 + 0.1 * (cloud(x * 9, 1, 90, 3, 9) - 0.5);
    for (let drip = 0; drip < 11; drip++) {
      let off = Math.abs(x - (drip + 0.2 + 0.6 * hash(drip, 1, 91)) / 11);
      off = Math.min(off, 1 - off) / (0.016 + 0.018 * hash(drip, 2, 91));
      if (off < 1) run -= (0.03 + 0.15 * hash(drip, 3, 91) ** 2) * Math.sqrt(1 - off * off);
    }
    const clay = blend([172, 122, 86], [198, 150, 112], clamp(cloud(x * 12, y * 8, 92, 4, 12) + rings(y, 93)));
    let glaze = blend([70, 122, 112], [122, 168, 152], clamp(cloud(x * 6, y * 3, 94, 4, 6) + 0.5 * rings(y, 95)));
    glaze = blend(glaze, [44, 86, 82], 0.75 * (1 - step(0.005, 0.075, y - run)));
    return { rgb: blend(clay, glaze, step(run - 0.006, run + 0.006, y)) };
  },
  // slate blue, unglazed
  pot3(x, y) {
    return { rgb: blend([78, 94, 108], [112, 128, 140], clamp(cloud(x * 10, y * 7, 100, 5, 10) + 0.6 * rings(y, 101))) };
  },
  // near black, with iron showing through
  pot4(x, y) {
    const rgb = blend([44, 41, 40], [70, 64, 60], clamp(cloud(x * 12, y * 8, 110, 5, 12) + 0.5 * rings(y, 111)));
    return { rgb: blend(rgb, [122, 88, 62], 0.5 * flecks(x, y, 112, 90, 38, 0.2)) };
  },
  // ochre
  pot5(x, y) {
    let rgb = blend([172, 128, 62], [206, 166, 96], clamp(cloud(x * 7, y * 4, 120, 4, 7) + 0.6 * rings(y, 121)));
    rgb = blend(rgb, [120, 84, 42], 0.55 * (1 - step(0, 0.1, y)) + 0.35 * step(0.95, 1, y));
    return { rgb: blend(rgb, [120, 82, 40], 0.6 * flecks(x, y, 122, 80, 34, 0.16)) };
  },
};

/** Seen from above, for the disc of soil under the rim. */
function soil(x, y) {
  let rgb = blend([40, 28, 20], [86, 62, 44], cloud(x * 26, y * 26, 130, 3));
  rgb = blend(rgb, [24, 16, 12], 0.6 * step(0.55, 0.75, cloud(x * 18, y * 18, 131, 2)));
  return { rgb: blend(rgb, [222, 214, 196], 0.9 * flecks(x, y, 132, 24, 24, 0.05)) };
}

// ---------- the list ----------

const LEAVES = {
  monstera: { tile: 512, stalk: [0.5, 0.205], tip: [0.5, 0.985], width: 1 },
  pothos: { tile: 384, stalk: [0.5, 0.17], tip: [0.5, 0.978], width: 0.8 },
  hearts: { tile: 128, stalk: [0.5, 0.27], tip: [0.5, 0.95], width: 1 },
};
const upright = (paint) => (x, y) => paint(x, 1 - y);
const PICTURES = {
  // the last leaf of the four is a young one, barely cut
  monstera: () => sheet('monstera', LEAVES.monstera.tile, [
    monsteraLeaf({ seed: 3, lobes: 7, depth: 0.9 }),
    monsteraLeaf({ seed: 14, lobes: 6, depth: 0.75 }),
    monsteraLeaf({ seed: 25, lobes: 7, depth: 0.6 }),
    monsteraLeaf({ seed: 36, lobes: 5, depth: 0.5, young: true }),
  ], { relief: 5 }),
  pothos: () => sheet('pothos', LEAVES.pothos.tile, [0.55, 0.8, 0.28, 0.66].map((gold, i) => pothosLeaf({ seed: 8 + i * 11, gold })), { relief: 4 }),
  hearts: () => sheet('hearts', LEAVES.hearts.tile, [0.9, 0.6, 1, 0.4].map((silver, i) => heartLeaf({ seed: 5 + i * 13, silver })), { quality: 92 }),
  spider: () => picture('spider', 64, 512, upright(spiderBlade), { quality: 92 }),
  snake: () => picture('snake', 512, 512, upright(snakeBlades), { quality: 88 }),
  cactus: () => picture('cactus', 512, 256, upright(cactusSkin)),
  ...Object.fromEntries(Object.entries(GLAZES).map(([name, paint]) => [name, () => picture(name, 512, 256, upright(paint), { quality: 80 })])),
  soil: () => picture('soil', 256, 256, soil, { quality: 80 }),
};

mkdirSync(OUT, { recursive: true });
const asked = process.argv.slice(2);
for (const name of asked.length ? asked : Object.keys(PICTURES)) await PICTURES[name]();
writeFileSync(new URL('art.json', OUT), JSON.stringify(LEAVES, null, 2) + '\n');
