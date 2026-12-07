// Draws the cover animal for "The Golden Run": a leaping salmon as black line art on pure white, no lettering.
// Authored by hand as geometry (a spine curve, a girth profile, fins, scale arcs), rendered with sharp.
import sharp from 'sharp';
import { writeFileSync } from 'node:fs';

const W = 1024, H = 1024;
const INK = '#151515';
// --- spine: tail base (t=0) to snout (t=1), an arched leap -------------------------------------------------
const P = [[214, 742], [330, 480], [560, 286], [858, 330]];
const S = (t) => { const u = 1 - t; return [0, 1].map((k) => u*u*u*P[0][k] + 3*u*u*t*P[1][k] + 3*u*t*t*P[2][k] + t*t*t*P[3][k]); };
const dS = (t) => { const u = 1 - t; return [0, 1].map((k) => 3*u*u*(P[1][k]-P[0][k]) + 6*u*t*(P[2][k]-P[1][k]) + 3*t*t*(P[3][k]-P[2][k])); };
const unit = ([x, y]) => { const l = Math.hypot(x, y); return [x / l, y / l]; };
const T = (t) => unit(dS(t));
const N = (t) => { const [x, y] = T(t); return [y, -x]; }; // points to the fish's back (up/left of travel)
// --- girth profile (half width) ----------------------------------------------------------------------------
const PROFILE = [[0, 30], [0.08, 40], [0.2, 68], [0.36, 102], [0.52, 120], [0.66, 118], [0.78, 104], [0.87, 84], [0.94, 58], [0.985, 26], [1, 5]];
function girth(t) {
  for (let i = 1; i < PROFILE.length; i++) {
    const [t0, w0] = PROFILE[i - 1], [t1, w1] = PROFILE[i];
    if (t <= t1) { const u = (t - t0) / (t1 - t0); const s = u * u * (3 - 2 * u); return w0 + (w1 - w0) * s; }
  }
  return 2;
}
const BACK = 0.86, BELLY = 1.12; // the belly is fuller than the back
const at = (t, r) => { // r in [-1, 1]: -1 belly edge, +1 back edge
  const [x, y] = S(t), [nx, ny] = N(t), w = girth(t) * (r >= 0 ? BACK : BELLY);
  return [x + nx * w * r, y + ny * w * r];
};
const f = (n) => n.toFixed(1);
const pt = ([x, y]) => `${f(x)} ${f(y)}`;
const poly = (pts) => 'M ' + pts.map(pt).join(' L ');
const el = [];
const path = (d, o = {}) => el.push(`<path d="${d}" fill="${o.fill ?? 'none'}" stroke="${o.stroke ?? INK}" stroke-width="${o.w ?? 3}" stroke-linecap="round" stroke-linejoin="round" opacity="${o.o ?? 1}"/>`);

// seeded jitter so the engraving is not mechanical, and the file is reproducible
let seed = 20261207;
const rnd = () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// --- fins (drawn first, so the body outline sits over their roots) ----------------------------------------
function fin(tA, tB, side, reach, sweep, rays, opt = {}) {
  // a fin rooted on the body edge between tA and tB (tA nearer the tail), tip thrown back toward the tail
  const a = at(tA, side), b = at(tB, side);
  const mid = S((tA + tB) / 2), n = N((tA + tB) / 2), tg = T((tA + tB) / 2);
  const tip = [mid[0] + n[0] * side * (girth((tA + tB) / 2) + reach) - tg[0] * sweep, mid[1] + n[1] * side * (girth((tA + tB) / 2) + reach) - tg[1] * sweep];
  const lead = [b[0] + (tip[0] - b[0]) * 0.55 + n[0] * side * reach * 0.28, b[1] + (tip[1] - b[1]) * 0.55 + n[1] * side * reach * 0.28];
  const trail = [a[0] + (tip[0] - a[0]) * 0.5 - tg[0] * 6, a[1] + (tip[1] - a[1]) * 0.5 - tg[1] * 6];
  path(`M ${pt(b)} Q ${pt(lead)} ${pt(tip)} Q ${pt(trail)} ${pt(a)}`, { fill: '#fff', w: opt.w ?? 3 });
  for (let i = 1; i <= rays; i++) {
    const u = i / (rays + 1);
    const root = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
    // the far end of a ray lies on the trailing edge, between the tip and the tail-side root
    const edge = [trail[0] + (tip[0] - trail[0]) * u * 0.95 + (a[0] - trail[0]) * (1 - u) * 0.2, trail[1] + (tip[1] - trail[1]) * u * 0.95 + (a[1] - trail[1]) * (1 - u) * 0.2];
    const end = [root[0] + (edge[0] - root[0]) * 0.92, root[1] + (edge[1] - root[1]) * 0.92];
    path(`M ${pt(root)} L ${pt(end)}`, { w: 1.5, o: 0.85 });
  }
}
fin(0.42, 0.58, +1, 78, 62, 9); // dorsal
fin(0.17, 0.22, +1, 30, 30, 0, { w: 2.5 }); // adipose
fin(0.14, 0.27, -1, 62, 46, 7); // anal
fin(0.4, 0.5, -1, 58, 52, 6); // pelvic

// tail: a forked caudal fin behind the peduncle
{
  const base = S(0), tg = T(0), n = N(0);
  const top = at(0.015, 1), bot = at(0.015, -1);
  const tipT = [base[0] - tg[0] * 158 + n[0] * 132, base[1] - tg[1] * 158 + n[1] * 132];
  const tipB = [base[0] - tg[0] * 164 - n[0] * 126, base[1] - tg[1] * 164 - n[1] * 126];
  const notch = [base[0] - tg[0] * 84, base[1] - tg[1] * 84];
  const cT = [base[0] - tg[0] * 40 + n[0] * 62, base[1] - tg[1] * 40 + n[1] * 62];
  const cB = [base[0] - tg[0] * 46 - n[0] * 64, base[1] - tg[1] * 46 - n[1] * 64];
  const iT = [notch[0] + n[0] * 44 - tg[0] * 16, notch[1] + n[1] * 44 - tg[1] * 16];
  const iB = [notch[0] - n[0] * 40 - tg[0] * 22, notch[1] - n[1] * 40 - tg[1] * 22];
  path(`M ${pt(top)} Q ${pt(cT)} ${pt(tipT)} Q ${pt(iT)} ${pt(notch)} Q ${pt(iB)} ${pt(tipB)} Q ${pt(cB)} ${pt(bot)} Z`, { fill: '#fff', w: 3 });
  for (let i = 0; i <= 14; i++) {
    const u = i / 14; // fan from the top lobe to the bottom lobe
    const root = [top[0] + (bot[0] - top[0]) * u, top[1] + (bot[1] - top[1]) * u];
    const far = u < 0.5
      ? [tipT[0] + (notch[0] - tipT[0]) * (u / 0.5), tipT[1] + (notch[1] - tipT[1]) * (u / 0.5)]
      : [notch[0] + (tipB[0] - notch[0]) * ((u - 0.5) / 0.5), notch[1] + (tipB[1] - notch[1]) * ((u - 0.5) / 0.5)];
    const bulge = Math.sin(Math.PI * u) * 0.0;
    const end = [root[0] + (far[0] - root[0]) * (0.86 + bulge), root[1] + (far[1] - root[1]) * (0.86 + bulge)];
    path(`M ${pt(root)} L ${pt(end)}`, { w: 1.5, o: 0.85 });
  }
}

// --- body outline -----------------------------------------------------------------------------------------
const steps = 120;
const back = [], belly = [];
for (let i = 0; i <= steps; i++) { const t = i / steps; back.push(at(t, 1)); belly.push(at(t, -1)); }
path(poly([...back, ...belly.reverse()]) + ' Z', { fill: '#fff', w: 3.6 });

// --- scales: staggered arcs, denser and heavier toward the back --------------------------------------------
const GILL = 0.8;
for (let row = 0; row < 15; row++) {
  const r = -0.86 + (row / 14) * 1.74;
  const stepT = 0.0165;
  for (let t = 0.02 + (row % 2) * stepT * 0.5; t < GILL - 0.02; t += stepT) {
    const g = girth(t);
    if (g < 34) continue;
    const c = at(t, r);
    const tg = T(t), n = N(t);
    const rad = 4.4 + g * 0.058;
    const heavy = r > 0.25 ? 1 : r > -0.25 ? 0.72 : 0.42; // back darker than belly
    if (r < -0.45 && rnd() < 0.45) continue; // the belly is mostly bare
    // an open arc "(" whose bow faces the tail
    const a = [c[0] + n[0] * rad, c[1] + n[1] * rad];
    const b = [c[0] - n[0] * rad, c[1] - n[1] * rad];
    const bow = [c[0] - tg[0] * rad * 1.25, c[1] - tg[1] * rad * 1.25];
    path(`M ${pt(a)} Q ${pt(bow)} ${pt(b)}`, { w: 1.1 + heavy * 0.9, o: 0.45 + heavy * 0.5 });
  }
}
// hatching along the back, for the dark dorsal band
for (let t = 0.03; t < GILL - 0.01; t += 0.0058) {
  const g = girth(t);
  const r0 = 0.62 + rnd() * 0.1, r1 = 0.97;
  const a = at(t, r0), b = at(t + 0.012, r1);
  path(`M ${pt(a)} L ${pt(b)}`, { w: 1.2, o: g < 30 ? 0.5 : 0.8 });
}
// spots on the back
for (let i = 0; i < 46; i++) {
  const t = 0.1 + rnd() * 0.7, r = 0.3 + rnd() * 0.5;
  const [x, y] = at(t, r);
  el.push(`<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(2.4 + rnd() * 2.2)}" ry="${f(1.8 + rnd() * 1.6)}" fill="${INK}"/>`);
}
// lateral line
{
  const pts = [];
  for (let t = 0.03; t <= GILL; t += 0.01) pts.push(at(t, 0.06));
  path(poly(pts), { w: 2, o: 0.9 });
}

// --- head --------------------------------------------------------------------------------------------------
{
  // gill cover: a bowed line across the body
  const a = at(GILL - 0.012, 0.92), b = at(GILL + 0.004, -0.9), c = S(GILL - 0.062);
  path(`M ${pt(a)} Q ${pt(c)} ${pt(b)}`, { w: 3 });
  const a2 = at(GILL + 0.03, 0.6), b2 = at(GILL + 0.042, -0.72), c2 = S(GILL - 0.012);
  path(`M ${pt(a2)} Q ${pt(c2)} ${pt(b2)}`, { w: 1.6, o: 0.75 });
  // mouth: from the snout back along the lower jaw, with a slight hook
  const m0 = at(0.998, -0.2), m1 = at(0.95, -0.3), m2 = at(0.895, -0.5);
  path(`M ${pt(m0)} Q ${pt(m1)} ${pt(m2)}`, { w: 2.8 });
  const j = at(0.93, -0.98), j2 = at(0.985, -0.9);
  path(`M ${pt(m2)} L ${pt([m2[0] + (j[0] - m2[0]) * 0.2, m2[1] + (j[1] - m2[1]) * 0.2])}`, { w: 2 });
  // eye
  const e = at(0.905, 0.36);
  el.push(`<circle cx="${f(e[0])}" cy="${f(e[1])}" r="16" fill="#fff" stroke="${INK}" stroke-width="2.6"/>`);
  el.push(`<circle cx="${f(e[0] + 1)}" cy="${f(e[1])}" r="9" fill="${INK}"/>`);
  el.push(`<circle cx="${f(e[0] + 3.4)}" cy="${f(e[1] - 2.6)}" r="2.8" fill="#fff"/>`);
  // nostril and a few head strokes
  const no = at(0.972, 0.42);
  el.push(`<circle cx="${f(no[0])}" cy="${f(no[1])}" r="1.9" fill="${INK}"/>`);
  for (let i = 0; i < 9; i++) {
    const t = GILL + 0.02 + i * 0.012;
    const a = at(t, 0.74 + rnd() * 0.06), b = at(t + 0.01, 0.96);
    path(`M ${pt(a)} L ${pt(b)}`, { w: 1.2, o: 0.75 });
  }
}
// pectoral fin, drawn over the body just behind the gill
{
  const root = at(GILL - 0.025, -0.5), tg = T(GILL - 0.025), n = N(GILL - 0.025);
  const tip = [root[0] - tg[0] * 128 - n[0] * 58, root[1] - tg[1] * 128 - n[1] * 58];
  const up = [root[0] - tg[0] * 62 + n[0] * 6, root[1] - tg[1] * 62 + n[1] * 6];
  const dn = [root[0] - tg[0] * 44 - n[0] * 52, root[1] - tg[1] * 44 - n[1] * 52];
  path(`M ${pt(root)} Q ${pt(up)} ${pt(tip)} Q ${pt(dn)} ${pt(root)} Z`, { fill: '#fff', w: 2.8 });
  for (let i = 1; i <= 5; i++) {
    const u = i / 6;
    const far = [dn[0] + (tip[0] - dn[0]) * u, dn[1] + (tip[1] - dn[1]) * u];
    const mid2 = [up[0] + (tip[0] - up[0]) * u * 0.4, up[1] + (tip[1] - up[1]) * u * 0.4];
    const end = [root[0] + ((far[0] + mid2[0]) / 2 - root[0]) * 0.92, root[1] + ((far[1] + mid2[1]) / 2 - root[1]) * 0.92];
    path(`M ${pt(root)} L ${pt(end)}`, { w: 1.4, o: 0.85 });
  }
}
// a few drops thrown off the tail (no water line, no scene)
for (const [x, y, r] of [[118, 838, 9], [86, 902, 6], [206, 906, 7], [150, 948, 4.5], [262, 866, 5]]) {
  el.push(`<path d="M ${x} ${y - r * 1.9} Q ${x + r * 1.15} ${y} ${x} ${y + r} Q ${x - r * 1.15} ${y} ${x} ${y - r * 1.9} Z" fill="#fff" stroke="${INK}" stroke-width="2.2"/>`);
}

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="#FFFFFF"/>${el.join('')}</svg>`;
const out = process.argv[2];
writeFileSync(`${out}/salmon.svg`, svg);
await sharp(Buffer.from(svg), { density: 144 }).resize(1024, 1024).png().toFile(`${out}/animal.png`);
await sharp(`${out}/animal.png`).resize({ width: 512 }).webp({ quality: 88 }).toFile(`${out}/animal.webp`);
console.log('wrote', out);
