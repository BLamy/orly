// What the Zoom Adds, chapter 1: a huge street photo is squeezed into a blocky view, a box is drawn on the smudge,
// and the same box lifts a sharp crop out of the original; then the question of what that zoom is really doing.
import { line as d3line } from 'd3';
import { Camera, CAMERA_HOME, Timeline, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import {
  BAD,
  BOX,
  CROP,
  Check,
  CropFrame,
  Cross,
  FULL,
  FocusBox,
  GOOD,
  Group,
  Head,
  INK,
  Label,
  Lift,
  MUTED,
  PhotoFrame,
  PhotoWindow,
  SIGN,
  SIGN_BOX,
  StreetDefs,
  TileView,
  VIEWS,
  WINDOW_BOX,
  center,
  clamp,
  lerp,
  lerpRect,
  smooth,
  span,
  subRect,
  tiles,
  typed,
} from './cast';
import type { Rect } from './cast';
import recording from './chapter-1.voice.json';

const voice = voiceTrack(recording);
const PRE = 'what-the-zoom-adds-1';

// layout, stage units
const PHOTO_R: Rect = { x: 40, y: 60, w: 820, h: 512.5 };
const VIEW_R: Rect = { x: 920, y: 56, w: 300, h: 187.5 };
const CROP_R: Rect = { x: 920, y: 292, w: 300, h: 187.5 };
const VBOX = subRect(VIEW_R, SIGN_BOX);
const PBOX2 = subRect(PHOTO_R, WINDOW_BOX);
const SIGN_P = center(subRect(PHOTO_R, SIGN));
const SIGN_V = center(subRect(VIEW_R, SIGN));
const FOV_START: [number, number] = [VIEW_R.x + 300 * 0.1875, VIEW_R.y + 330 * 0.1875];

const CAM_WIDE: CameraState = { x: 470, y: 300, k: 1.6 };
const CAM_SIGN: CameraState = { x: SIGN_P[0], y: SIGN_P[1] + 10, k: 2.3 };
const CAM_VIEW: CameraState = { x: 1110, y: 175.5, k: 2.6 };

const VIEW = VIEWS[32];
const CROP_COARSE = tiles(SIGN_BOX, 8, 5, 0.08);
const CROP_MID = tiles(SIGN_BOX, 16, 10, 0.06);

// the big loop of thinking with images: an oval from the photo's box round to the model's two images and back
const LOOP_C = { x: (SIGN_P[0] + 905) / 2, y: 280, rx: (905 - SIGN_P[0]) / 2, ry: 190 };
const loopAt = (a: number): [number, number] => [LOOP_C.x + LOOP_C.rx * Math.cos(a), LOOP_C.y + LOOP_C.ry * Math.sin(a)];
const LOOP_PTS = Array.from({ length: 97 }, (_, i) => loopAt(Math.PI + (i / 96) * Math.PI * 2));
const LOOP_D = d3line()(LOOP_PTS) ?? '';
const CROP_UP: Rect = { x: 920, y: 222, w: 300, h: 187.5 };

// line 2: one patch of the photograph around the sign, before (the original) and after (the view)
const PATCH: Rect = { x: 745, y: 400.75, w: 160, h: 100 };
const PATCH_MID = tiles(PATCH, 16, 10, 0.03);
const VIEW_THIN = tiles(FULL, 32, 20, 0.025);
const A_R: Rect = { x: 70, y: 186, w: 380, h: 237.5 };
const B_R: Rect = { x: 530, y: 186, w: 380, h: 237.5 };
/** the whole view drawn so that its PATCH lands on `r` */
const viewFor = (r: Rect): Rect => {
  const s = r.w / PATCH.w;
  return { x: r.x - PATCH.x * s, y: r.y - PATCH.y * s, w: FULL.w * s, h: FULL.h * s };
};
const SMUDGE_B: [number, number] = [B_R.x + (SIGN.x + SIGN.w / 2 - PATCH.x) * (B_R.w / PATCH.w), B_R.y + (SIGN.y + SIGN.h / 2 - PATCH.y) * (B_R.w / PATCH.w)];

// line 9: the crop takes the stage
const CR9: Rect = { x: 720, y: 175, w: 400, h: 250 };
// line 10: the photograph, the crop, and three copies of the view, one per trained model, on one shared base
const P10: Rect = { x: 230, y: 152, w: 384, h: 240 };
const CR10: Rect = { x: 720, y: 172, w: 320, h: 200 };
const COPY_CX = [262, 640, 1018]; // across the stage, so each name's body-size line has room under it
const COPY = (i: number): Rect => ({ x: COPY_CX[i] - 64, y: 410, w: 128, h: 80 });
const SLAB: Rect = { x: 180, y: 496, w: 920, h: 24 };
const NAMES = ['Thyme', 'DeepEyes', 'Chain-of-Focus'];
const WHAT = ['crops by running code', 'learns its boxes from reward alone', 'decides when to box'];

const toScreen = (c: CameraState, x: number, y: number): [number, number] => [640 + (x - c.x) * c.k, 360 + (y - c.y) * c.k];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const cam = tl.channel<CameraState>('cam', CAM_WIDE);
  const drift = tl.channel('drift', 0);
  tl.tween(drift, 1, { at: 0, dur: D, ease: ease.linear });

  // line 0: the photograph, then its tiny sign
  const photoIn = tl.channel('photoIn', 0);
  tl.tween(photoIn, 1, { at: 0, dur: 1.2, ease: ease.enter });
  const ill = tl.channel('ill', 0);
  tl.tween(ill, 1, { at: 0.6, dur: 0.6, ease: ease.enter });
  tl.tween(cam, CAM_SIGN, { at: voice.on(0, 'Somewhere'), dur: 2.4, ease: ease.move });
  const ring = tl.channel('ring', 0);
  tl.tween(ring, 1, { at: voice.on(0, 'small shop sign') - 0.1, dur: 0.7, ease: ease.enter });

  // line 1: pull back; the photo squeezes into the corner, row by row
  tl.tween(cam, CAMERA_HOME, { at: voice.on(1, "can't"), dur: 1.6, ease: ease.move });
  tl.tween(ring, 0, { at: voice.on(1, "can't"), dur: 0.5, ease: ease.enter });
  const squeeze = tl.channel('squeeze', 0);
  tl.tween(squeeze, 1, { at: voice.on(1, 'squeezes') - 0.05, dur: 0.9, ease: ease.move });
  const rows = tl.channel('rows', 0);
  tl.tween(rows, 1, { at: voice.on(1, 'squeezes') + 0.6, dur: 1.1, ease: ease.linear });
  const hard = tl.channel('hard', 0);
  tl.tween(hard, 1, { at: voice.on(1, 'fixed'), dur: 0.8, ease: ease.draw });
  const fixedLbl = tl.channel('fixedLbl', 0);
  tl.tween(fixedLbl, 1, { at: voice.on(1, 'fixed'), dur: 0.5, ease: ease.enter });
  tl.tween(fixedLbl, 0, { at: voice.at(2), dur: 0.4, ease: ease.enter });
  tl.tween(ill, 0, { at: voice.at(2), dur: 0.4, ease: ease.enter });

  // line 2: one patch, before and after: crisp on the original, a few blocks in the view; it can't come back
  tl.tween(hard, 0, { at: voice.at(2), dur: 0.6, ease: ease.enter });
  const dim = tl.channel('dim', 1);
  tl.tween(dim, 0.28, { at: voice.on(2, 'Squeezing'), dur: 0.7, ease: ease.enter });
  const patch = tl.channel('patch', 0);
  tl.tween(patch, 1, { at: voice.on(2, 'Squeezing'), dur: 1.0, ease: ease.move });
  const dissolve = tl.channel('dissolve', 0);
  tl.tween(dissolve, 1, { at: voice.on(2, 'loses'), dur: 1.3, ease: ease.linear });
  const smudge = tl.channel('smudge', 0);
  tl.tween(smudge, 1, { at: voice.on(2, 'smudge'), dur: 0.6, ease: ease.pop });
  const back = tl.channel('back', 0);
  tl.tween(back, 1, { at: voice.on(2, 'squeezed view'), dur: 0.8, ease: ease.draw });
  const cross = tl.channel('cross', 0);
  tl.tween(cross, 1, { at: voice.on(2, 'bring it back'), dur: 0.45, ease: ease.enter });
  for (const c of [smudge, back, cross]) tl.tween(c, 0, { at: voice.at(3), dur: 0.5, ease: ease.enter });
  tl.tween(patch, 0, { at: voice.at(3), dur: 0.8, ease: ease.move });
  tl.tween(dim, 1, { at: voice.at(3), dur: 0.8, ease: ease.enter });
  tl.tween(cam, CAM_VIEW, { at: voice.at(3), dur: 1.3, ease: ease.move });

  // line 3: a sharp spot, picked and moved onto the smudge
  const fov = tl.channel('fov', 0);
  tl.tween(fov, 1, { at: voice.on(3, 'Only a small spot'), dur: 0.6, ease: ease.enter });
  const fovAt = tl.channel('fovAt', 0);
  tl.tween(fovAt, 0.25, { at: voice.on(3, 'Only'), dur: 2.0, ease: ease.move });
  tl.tween(fovAt, 1, { at: voice.on(3, 'pick a place'), dur: 1.2, ease: ease.move });
  const fovLbl = tl.channel('fovLbl', 0);
  tl.tween(fovLbl, 1, { at: voice.on(3, 'sharp'), dur: 0.5, ease: ease.enter });
  tl.tween(fovLbl, 0, { at: voice.at(4), dur: 0.5, ease: ease.enter });

  // line 4: the box, corners first, and its name
  tl.tween(fov, 0, { at: voice.on(4, 'draws a box'), dur: 0.5, ease: ease.enter });
  const vbox = tl.channel('vbox', 0);
  tl.tween(vbox, 1, { at: voice.on(4, 'draws a box'), dur: 0.9, ease: ease.draw });
  const ground = tl.channel('ground', 0);
  tl.tween(ground, 1, { at: voice.on(4, 'grounding') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(ground, 0, { at: voice.at(5), dur: 0.5, ease: ease.enter });

  // line 5: back out; the same box on the original (not the view); the patch is cut and resized to the view's size
  tl.tween(cam, CAMERA_HOME, { at: voice.at(5), dur: 1.2, ease: ease.move });
  const fly = tl.channel('fly', 0);
  tl.tween(fly, 1, { at: voice.on(5, 'the box'), dur: 0.6, ease: ease.move });
  const peel = tl.channel('peel', 0);
  tl.tween(peel, 1, { at: voice.on(5, 'cut from'), dur: 0.7, ease: ease.move });
  const notView = tl.channel('notView', 0);
  tl.tween(notView, 1, { at: voice.on(5, 'not the squeezed'), dur: 0.45, ease: ease.enter });
  tl.tween(notView, 0, { at: voice.on(5, 'resized') + 0.3, dur: 0.5, ease: ease.enter });
  const lift = tl.channel('lift', 0);
  tl.tween(lift, 1, { at: voice.on(5, 'resized'), dur: 1.2, ease: ease.move });
  const sizeGhost = tl.channel('sizeGhost', 0);
  tl.tween(sizeGhost, 1, { at: voice.on(5, 'resized'), dur: 1.2, ease: ease.move });
  const sizeLbl = tl.channel('sizeLbl', 0);
  tl.tween(sizeLbl, 1, { at: voice.on(5, 'resized'), dur: 0.5, ease: ease.enter });
  tl.tween(sizeLbl, 0, { at: voice.on(5, 'crop') - 0.35, dur: 0.35, ease: ease.enter });
  const ghostOut = tl.channel('ghostOut', 0);
  tl.tween(ghostOut, 1, { at: voice.on(5, 'crop') - 0.35, dur: 0.4, ease: ease.enter });
  const border = tl.channel('border', 0);
  tl.tween(border, 1, { at: voice.on(5, 'crop'), dur: 0.5, ease: ease.enter });
  const cropLbl = tl.channel('cropLbl', 0);
  tl.tween(cropLbl, 1, { at: voice.on(5, 'crop'), dur: 0.5, ease: ease.enter });
  tl.tween(cropLbl, 0, { at: voice.at(6), dur: 0.4, ease: ease.enter });
  const signLit = tl.channel('signLit', 0);
  tl.tween(signLit, 1, { at: voice.on(5, 'sign'), dur: 0.5, ease: ease.enter });
  tl.tween(signLit, 0, { at: voice.at(6), dur: 0.6, ease: ease.enter });

  // line 6: the crop goes back to the model; it answers, or draws another box
  const ret = tl.channel('ret', 0);
  tl.tween(ret, 1, { at: voice.on(6, 'goes back'), dur: 0.8, ease: ease.move });
  const sweep = tl.channel('sweep', 0);
  tl.tween(sweep, 1, { at: voice.on(6, 'reasons'), dur: 1.2, ease: ease.linear });
  const answer = tl.channel('answer', 0);
  tl.tween(answer, 1, { at: voice.on(6, 'answers'), dur: 0.6, ease: ease.enter });
  const box2 = tl.channel('box2', 0);
  tl.tween(box2, 1, { at: voice.on(6, 'draws another box'), dur: 0.8, ease: ease.draw });
  const fade6 = tl.channel('fade6', 1);
  tl.tween(fade6, 0, { at: voice.at(7), dur: 0.5, ease: ease.enter });

  // line 7: the loop, named; scores rise
  const loop = tl.channel('loop', 0);
  tl.tween(loop, 1, { at: voice.on(7, 'loop') - 0.1, dur: 1.4, ease: ease.draw });
  const twi = tl.channel('twi', 0);
  tl.tween(twi, 1, { at: voice.on(7, 'thinking with images') - 0.1, dur: 0.5, ease: ease.linear });
  const scores = tl.channel('scores', 0);
  tl.tween(scores, 1, { at: voice.on(7, 'raised scores'), dur: 1.1, ease: ease.linear });
  const fade7 = tl.channel('fade7', 1);
  tl.tween(fade7, 0, { at: voice.at(8), dur: 0.6, ease: ease.enter });

  // line 8: everything but photo, box and crop leaves; the question types in
  const viewOut = tl.channel('viewOut', 0);
  tl.tween(viewOut, 1, { at: voice.at(8), dur: 0.8, ease: ease.move });
  const up = tl.channel('up', 0);
  tl.tween(up, 1, { at: voice.at(8) + 0.3, dur: 1.2, ease: ease.move });
  const question = tl.channel('question', 0);
  tl.tween(question, 1, { at: voice.on(8, 'what is the zoom'), dur: 1.1, ease: ease.linear });

  // line 9: the question shrinks to a tag; the crop takes the stage. thinking? an orbit; pixels? they drop into it
  const qTag = tl.channel('qTag', 0);
  tl.tween(qTag, 1, { at: voice.at(9), dur: 0.9, ease: ease.move });
  const big = tl.channel('big', 0);
  tl.tween(big, 1, { at: voice.at(9), dur: 1.1, ease: ease.move });
  tl.tween(dim, 0.55, { at: voice.at(9), dur: 0.8, ease: ease.enter });
  const orbit = tl.channel('orbit', 0);
  tl.tween(orbit, 3.2, { at: voice.on(9, 'thinking'), dur: voice.after(9, 'threw away') - voice.on(9, 'thinking'), ease: ease.linear });
  const orbitOp = tl.channel('orbitOp', 0);
  tl.tween(orbitOp, 1, { at: voice.on(9, 'thinking') - 0.05, dur: 0.4, ease: ease.enter });
  const thinkLbl = tl.channel('thinkLbl', 0);
  tl.tween(thinkLbl, 1, { at: voice.on(9, 'thinking') - 0.05, dur: 0.5, ease: ease.enter });
  const coarse = tl.channel('coarse', 0);
  tl.tween(coarse, 1, { at: voice.on(9, 'get back') - 0.1, dur: 0.35, ease: ease.enter });
  const fillIn = tl.channel('fillIn', 0);
  tl.tween(fillIn, 1, { at: voice.on(9, 'pixels'), dur: voice.after(9, 'threw away') - voice.on(9, 'pixels'), ease: ease.linear });
  const pixLbl = tl.channel('pixLbl', 0);
  tl.tween(pixLbl, 1, { at: voice.on(9, 'pixels') - 0.05, dur: 0.5, ease: ease.enter });
  const t9out = voice.after(9, 'threw away') + 0.15;
  for (const c of [orbitOp, thinkLbl, pixLbl]) tl.tween(c, 0, { at: t9out, dur: 0.5, ease: ease.enter });

  // line 10: the paper, named; three copies of the view slide out of the photograph and take their names
  const l10 = tl.channel('l10', 0);
  tl.tween(l10, 1, { at: voice.at(10), dur: 1.2, ease: ease.move });
  tl.tween(dim, 1, { at: voice.at(10), dur: 0.8, ease: ease.enter });
  const title = tl.channel('title', 0);
  tl.tween(title, 1, { at: voice.on(10, 'Demystifying') - 0.05, dur: voice.after(10, 'Images') - voice.on(10, 'Demystifying') - 0.1, ease: ease.linear });
  const arxiv = tl.channel('arxiv', 0);
  tl.tween(arxiv, 1, { at: voice.after(10, 'Images'), dur: 0.5, ease: ease.enter });
  const copies = tl.channel('copies', 0);
  tl.tween(copies, 1, { at: voice.on(10, 'three') - 0.05, dur: 1.4, ease: ease.linear });
  const slab = tl.channel('slab', 0);
  tl.tween(slab, 1, { at: voice.on(10, 'three models') - 0.05, dur: 0.6, ease: ease.move });
  const base = tl.channel('base', 0);
  tl.tween(base, 1, { at: voice.on(10, 'models'), dur: 0.5, ease: ease.enter });
  const name0 = tl.channel('name0', 0);
  tl.tween(name0, 1, { at: voice.on(10, 'Thyme') - 0.05, dur: 0.45, ease: ease.enter });
  const name1 = tl.channel('name1', 0);
  tl.tween(name1, 1, { at: voice.on(10, 'DeepEyes') - 0.05, dur: 0.45, ease: ease.enter });
  const name2 = tl.channel('name2', 0);
  tl.tween(name2, 1, { at: voice.on(10, 'Chain-of-Focus') - 0.05, dur: 0.45, ease: ease.enter });

  return {
    tl, cam, drift, photoIn, ill, ring, squeeze, rows, hard, fixedLbl, dim, patch, dissolve, smudge, back, cross, fov,
    fovAt, fovLbl, vbox, ground, fly, peel, notView, lift, sizeGhost, sizeLbl, ghostOut, border, cropLbl,
    signLit, ret, sweep, answer, box2, fade6, loop, twi, scores, fade7, viewOut, question, up, qTag, big, orbit, thinkLbl,
    orbitOp, coarse, fillIn, pixLbl, l10, title, arxiv, copies, slab, base, name0, name1, name2,
  };
}
const scene = buildScene();

export function Render({ s }: { s: SceneState }) {
  const g = <T,>(c: { key: string }) => s.get(c as never) as T;
  const base = g<CameraState>(scene.cam);
  const drift = g<number>(scene.drift);
  const tw = drift * Math.PI * 2;
  const cam: CameraState = { x: base.x + 3 * Math.sin(tw * 7), y: base.y + 2 * Math.cos(tw * 5), k: base.k * (1 + 0.004 * Math.sin(tw * 9)) };
  const k = cam.k;

  const photoIn = g<number>(scene.photoIn);
  const dim = g<number>(scene.dim);
  const l10 = smooth(g<number>(scene.l10));
  const photoR = lerpRect(PHOTO_R, P10, l10);
  const pbox = subRect(photoR, SIGN_BOX);
  const squeeze = g<number>(scene.squeeze);
  const rows = g<number>(scene.rows);
  const viewOut = g<number>(scene.viewOut);
  const viewOp = (squeeze > 0 ? 1 : 0) * (1 - viewOut);
  const fly = g<number>(scene.fly);
  const fade6 = g<number>(scene.fade6);
  const fade7 = g<number>(scene.fade7);

  // the ghost of the photograph on its way into the corner
  const ghost = lerpRect(PHOTO_R, VIEW_R, smooth(squeeze));
  const ghostOp = squeeze > 0 && rows < 1 ? 1 : 0;

  // line 2: the patch, before and after
  const patch = smooth(g<number>(scene.patch));
  const patchOp = clamp(g<number>(scene.patch) * 3);
  const aR = lerpRect(subRect(PHOTO_R, PATCH), A_R, patch);
  const bR = lerpRect(subRect(VIEW_R, PATCH), B_R, patch);
  const dissolve = g<number>(scene.dissolve);

  // the sharp spot
  const fovAt = g<number>(scene.fovAt);
  const fx = lerp(FOV_START[0], SIGN_V[0], fovAt);
  const fy = lerp(FOV_START[1], SIGN_V[1], fovAt);
  const fov = g<number>(scene.fov);
  const fovR = 17 + 1.2 * Math.sin(tw * 30);

  // the crop: peeled off the photograph's box, resized to the view's size, then sharp; later it takes the stage
  const CR = lerpRect(lerpRect(lerpRect(CROP_R, CROP_UP, smooth(g<number>(scene.up))), CR9, smooth(g<number>(scene.big))), CR10, l10);
  const peel = smooth(g<number>(scene.peel));
  const [pcx, pcy] = center(pbox);
  const peelR = lerpRect(pbox, { x: pcx - pbox.w * 0.85, y: pcy - pbox.h * 0.85 - 20, w: pbox.w * 1.7, h: pbox.h * 1.7 }, peel);
  const lift = g<number>(scene.lift);
  const cropR = lerpRect(peelR, CR, smooth(lift));
  const border = g<number>(scene.border);
  const coarse = g<number>(scene.coarse);
  const fillIn = g<number>(scene.fillIn);
  const sharpOp = 1 - coarse + coarse * span(fillIn, 0.62, 0.95);
  const coarseOp = coarse * (1 - span(fillIn, 0.25, 0.5));
  const midOp = coarse * span(fillIn, 0.2, 0.45) * (1 - span(fillIn, 0.65, 0.95));
  const sizeGhost = g<number>(scene.sizeGhost);
  const ghostR = lerpRect(VIEW_R, CROP_R, smooth(sizeGhost));

  const vbox = g<number>(scene.vbox);
  const flyR = lerpRect(VBOX, pbox, smooth(fly));
  const ret = g<number>(scene.ret);
  const sweep = g<number>(scene.sweep);
  const loop = g<number>(scene.loop);
  const orbit = g<number>(scene.orbit);
  const orbitOp = g<number>(scene.orbitOp);
  const [ccx, ccy] = center(CR);
  const copies = g<number>(scene.copies);
  const names = [g<number>(scene.name0), g<number>(scene.name1), g<number>(scene.name2)];

  // screen positions for labels that must stay one size while the camera zooms
  const fovS = toScreen(cam, fx, fy);
  const vboxS = toScreen(cam, VBOX.x + VBOX.w / 2, VBOX.y + VBOX.h);
  const [vbx, vby] = center(VBOX);

  const smudge = g<number>(scene.smudge);
  const back = g<number>(scene.back);
  const cross = g<number>(scene.cross);
  const arrowY = SMUDGE_B[1];
  const arrowX0 = B_R.x - 12;
  const arrowX1 = lerp(arrowX0, A_R.x + A_R.w + 16, back);

  const qTag = smooth(g<number>(scene.qTag));

  return (
    <>
      <StreetDefs pre={PRE} />
      <Camera {...cam}>
        {/* the photograph */}
        <Group opacity={photoIn * dim}>
          <PhotoWindow pre={PRE} id="photo" r={photoR} />
          <PhotoFrame r={photoR} />
          {/* ring around the tiny sign */}
          <Group opacity={g<number>(scene.ring)}>
            <circle cx={SIGN_P[0]} cy={SIGN_P[1]} r={26} fill="none" stroke={CROP} strokeWidth={2.2 / k} />
            <circle cx={SIGN_P[0]} cy={SIGN_P[1]} r={26 + 10 * ((tw * 6) % 1)} fill="none" stroke={CROP} strokeOpacity={0.4 * (1 - ((tw * 6) % 1))} strokeWidth={1.4 / k} />
          </Group>
        </Group>

        {/* the photograph, squeezing into the corner */}
        <Group opacity={ghostOp}>
          <PhotoWindow pre={PRE} id="ghost" r={ghost} opacity={0.85} />
          <rect x={ghost.x} y={ghost.y} width={ghost.w} height={ghost.h} fill="none" stroke={INK} strokeOpacity={0.5} strokeWidth={1.2} />
        </Group>

        {/* the model's view */}
        <Group opacity={viewOp}>
          <clipPath id={`${PRE}-rows`}>
            <rect x={VIEW_R.x} y={VIEW_R.y} width={VIEW_R.w} height={VIEW_R.h * rows} />
          </clipPath>
          <TileView t={VIEW} r={VIEW_R} clip={`${PRE}-rows`} />
          <rect x={VIEW_R.x} y={VIEW_R.y} width={VIEW_R.w} height={VIEW_R.h} fill="none" stroke="#6d7d8e" strokeWidth={1.2 / k} />
          {/* a hard frame: the fixed size */}
          <rect
            x={VIEW_R.x - 5}
            y={VIEW_R.y - 5}
            width={VIEW_R.w + 10}
            height={VIEW_R.h + 10}
            fill="none"
            stroke={INK}
            strokeWidth={3 / k}
            pathLength={1}
            strokeDasharray={`${g<number>(scene.hard)} 1`}
          />
          {/* the sharp spot */}
          <Group opacity={fov}>
            <clipPath id={`${PRE}-fov`}>
              <circle cx={fx} cy={fy} r={fovR} />
            </clipPath>
            <g clipPath={`url(#${PRE}-fov)`}>
              <rect x={fx - fovR} y={fy - fovR} width={fovR * 2} height={fovR * 2} fill="#05070a" />
              <PhotoWindow pre={PRE} id="fovphoto" r={VIEW_R} />
            </g>
            <circle cx={fx} cy={fy} r={fovR} fill="none" stroke={CROP} strokeWidth={2.2 / k} />
            <circle cx={fx} cy={fy} r={fovR + 5} fill="none" stroke={CROP} strokeOpacity={0.25} strokeWidth={4 / k} />
          </Group>
          {/* the box on the view: a bright 3 px outline with corner ticks */}
          <FocusBox r={VBOX} draw={vbox} width={3 / (0.7 * k)} glow={0.35} />
          {/* not this one: the crop isn't cut from the view */}
          <Cross x={vbx} y={vby} size={13} p={g<number>(scene.notView)} opacity={clamp(g<number>(scene.notView) * 2)} />
          {/* the reasoning sweep */}
          {sweep > 0 && sweep < 1 && (
            <rect x={VIEW_R.x + VIEW_R.w * sweep - 20} y={VIEW_R.y} width={40} height={CROP_R.y + CROP_R.h - VIEW_R.y} fill={INK} opacity={0.12 * Math.sin(Math.PI * sweep)} />
          )}
        </Group>

        {/* line 2: one patch, before and after */}
        <Group opacity={patchOp}>
          <Lift r={aR} opacity={patch} />
          <PhotoWindow pre={PRE} id="patchA" r={aR} src={PATCH} />
          <rect x={aR.x} y={aR.y} width={aR.w} height={aR.h} fill="none" stroke={CROP} strokeWidth={2} />
          <Lift r={bR} opacity={patch} />
          <PhotoWindow pre={PRE} id="patchB" r={bR} src={PATCH} opacity={1 - span(dissolve, 0, 0.45)} />
          <TileView t={PATCH_MID} r={bR} opacity={span(dissolve, 0, 0.35) * (1 - span(dissolve, 0.55, 1))} />
          <clipPath id={`${PRE}-pb`}>
            <rect x={bR.x} y={bR.y} width={bR.w} height={bR.h} />
          </clipPath>
          <TileView t={VIEW_THIN} r={viewFor(bR)} clip={`${PRE}-pb`} opacity={span(dissolve, 0.5, 1)} />
          <rect x={bR.x} y={bR.y} width={bR.w} height={bR.h} fill="none" stroke="#8d9cad" strokeWidth={2} />
        </Group>

        {/* the same box on the full-size photograph */}
        <FocusBox r={flyR} draw={fly > 0 ? 1 : 0} glow={0.7} width={2.4} />

        {/* the thin line the crop is lifted on */}
        <Group opacity={span(peel, 0.3, 1) * (lift > 0 || peel > 0 ? 1 : 0)}>
          <line x1={pbox.x + pbox.w} y1={pbox.y + pbox.h / 2} x2={cropR.x} y2={cropR.y + cropR.h / 2} stroke={CROP} strokeOpacity={0.6} strokeWidth={1.4} />
        </Group>

        {/* the view's size, carried down to where the crop lands */}
        <Group opacity={(sizeGhost > 0 ? 1 : 0) * (1 - g<number>(scene.ghostOut))}>
          <rect x={ghostR.x} y={ghostR.y} width={ghostR.w} height={ghostR.h} fill="none" stroke={MUTED} strokeWidth={2} strokeDasharray="9 7" />
        </Group>

        {/* the crop */}
        <Group opacity={peel > 0 ? 1 : 0}>
          <Lift r={cropR} opacity={peel} />
          <TileView t={CROP_MID} r={cropR} opacity={midOp} />
          <TileView t={CROP_COARSE} r={cropR} opacity={coarseOp} />
          <PhotoWindow pre={PRE} id="crop" r={cropR} src={SIGN_BOX} lit={g<number>(scene.signLit)} opacity={sharpOp} />
          <rect x={cropR.x} y={cropR.y} width={cropR.w} height={cropR.h} fill="none" stroke={BOX} strokeWidth={2} opacity={1 - border} />
          <CropFrame r={cropR} border={border} opacity={border} />
        </Group>

        {/* pixels dropping from the photo box into the crop */}
        {fillIn > 0 &&
          fillIn < 1 &&
          Array.from({ length: 22 }, (_, i) => {
            const u = clamp(fillIn * 1.9 - i * 0.042);
            if (u <= 0 || u >= 1) return null;
            const x0 = pbox.x + pbox.w * (0.2 + ((i * 37) % 60) / 100);
            const y0 = pbox.y + pbox.h * (0.2 + ((i * 53) % 60) / 100);
            const x1 = CR.x + CR.w * (0.08 + ((i * 41) % 84) / 100);
            const y1 = CR.y + CR.h * (0.08 + ((i * 29) % 84) / 100);
            const e = smooth(u);
            const sz = lerp(5, 24, e);
            return <rect key={i} x={lerp(x0, x1, e) - sz / 2} y={lerp(y0, y1, e) - sz / 2 - 90 * Math.sin(Math.PI * e)} width={sz} height={sz} fill={CROP} opacity={0.9 * Math.sin(Math.PI * u)} />;
          })}

        {/* back to the model, then an answer or another box */}
        <Group opacity={fade6}>
          <Group opacity={span(ret, 0, 0.3)}>
            <line x1={ccx} y1={CROP_R.y - 8} x2={ccx} y2={lerp(CROP_R.y - 8, VIEW_R.y + VIEW_R.h + 14, ret)} stroke={INK} strokeWidth={3} />
            <Head x={ccx} y={lerp(CROP_R.y - 8, VIEW_R.y + VIEW_R.h + 8, ret)} ang={-Math.PI / 2} size={14} opacity={span(ret, 0.5, 1)} />
          </Group>
          <Check x={890} y={CROP_R.y + 60} r={22} p={g<number>(scene.answer)} />
          <FocusBox r={PBOX2} draw={g<number>(scene.box2)} glow={0.5} />
        </Group>

        {/* the loop of thinking with images */}
        <Group opacity={fade7}>
          <path d={LOOP_D} fill="none" stroke={INK} strokeOpacity={0.85} strokeWidth={2.5} pathLength={1} strokeDasharray={`${loop} 1`} />
          {loop > 0.98 && (
            <path d={LOOP_D} fill="none" stroke={INK} strokeWidth={5} pathLength={1} strokeDasharray="0.012 0.113" strokeDashoffset={-drift * 12} strokeLinecap="round" />
          )}
          {[1.5, 2, 2.5].map((q) => {
            const a = Math.PI * q;
            const [x, y] = loopAt(a);
            const tang = Math.atan2(LOOP_C.ry * Math.cos(a), -LOOP_C.rx * Math.sin(a));
            return <Head key={q} x={x} y={y} ang={tang} size={16} opacity={span(loop, (q - 1) / 2, (q - 1) / 2 + 0.1)} />;
          })}
          {Array.from({ length: 6 }, (_, i) => {
            const u = clamp(g<number>(scene.scores) * 1.8 - i * 0.16);
            if (u <= 0) return null;
            const x = LOOP_C.x - 125 + i * 50;
            const y = 330 - 16 * smooth(u);
            return (
              <g key={i} opacity={smooth(u)} stroke={GOOD} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" fill="none">
                <path d={`M${x} ${y + 22}V${y - 8}M${x - 10} ${y + 2}L${x} ${y - 8}L${x + 10} ${y + 2}`} />
              </g>
            );
          })}
        </Group>

        {/* thinking? an orbit around the crop */}
        <Group opacity={orbitOp}>
          {(() => {
            const rx = CR.w / 2 + 62;
            const ry = CR.h / 2 + 52;
            const a1 = -Math.PI / 2 + orbit * Math.PI * 2;
            const a0 = a1 - 2.1;
            const n = 32;
            const pts = Array.from({ length: n + 1 }, (_, i) => {
              const a = a0 + ((a1 - a0) * i) / n;
              return `${i ? 'L' : 'M'}${ccx + rx * Math.cos(a)} ${ccy + ry * Math.sin(a)}`;
            }).join('');
            const tang = Math.atan2(ry * Math.cos(a1), -rx * Math.sin(a1));
            return (
              <>
                <path d={pts} fill="none" stroke={INK} strokeWidth={4} strokeLinecap="round" />
                <Head x={ccx + rx * Math.cos(a1)} y={ccy + ry * Math.sin(a1)} ang={tang} size={20} />
              </>
            );
          })()}
        </Group>

        {/* line 10: one shared base model, a slab the three copies stand on */}
        {(() => {
          const p = smooth(g<number>(scene.slab));
          if (p <= 0.001) return null;
          const w = SLAB.w * p;
          return <rect x={SLAB.x + (SLAB.w - w) / 2} y={SLAB.y} width={w} height={SLAB.h} rx={4} fill="#1c2733" stroke="#6d7d8e" strokeWidth={1.5} opacity={clamp(p * 3)} />;
        })()}
        {/* line 10: three copies of the view, one per trained model, each with its own box */}
        {copies > 0 &&
          [0, 1, 2].map((i) => {
            const u = clamp(copies * 1.7 - i * 0.35);
            if (u <= 0) return null;
            const [px, py] = center(photoR);
            const start: Rect = { x: px - 120, y: py - 75, w: 240, h: 150 };
            const r = lerpRect(start, COPY(i), smooth(u));
            return (
              <g key={i} opacity={clamp(u * 3)}>
                <Lift r={r} opacity={smooth(u)} />
                <TileView t={VIEW} r={r} />
                <rect x={r.x} y={r.y} width={r.w} height={r.h} fill="none" stroke="#7d8d9e" strokeWidth={1.5} />
                {(() => {
                  // the box around the sign, never smaller than a readable mark on a copy this size
                  const b = subRect(r, SIGN_BOX);
                  const w = Math.max(b.w, 30);
                  const h = Math.max(b.h, 19);
                  return <FocusBox r={{ x: b.x + b.w / 2 - w / 2, y: b.y + b.h / 2 - h / 2, w, h }} draw={span(u, 0.6, 1)} width={2.2} glow={0.6} />;
                })()}
              </g>
            );
          })}
      </Camera>

      {/* labels that hold their size through the zoom */}
      <Label x={60} y={92} text="an example: a street photo" size={22} anchor="start" color="#c7d3df" weight={500} opacity={g<number>(scene.ill)} />
      <Label x={VIEW_R.x + VIEW_R.w / 2} y={278} text="fixed number of pixels" size={26} opacity={g<number>(scene.fixedLbl)} />
      {/* line 2 */}
      <Group opacity={span(patch, 0.6, 1) * patchOp}>
        <Label x={A_R.x + A_R.w / 2} y={A_R.y - 18} text="original" size={30} />
        <Label x={B_R.x + B_R.w / 2} y={B_R.y - 18} text="the view" size={30} />
      </Group>
      <Group opacity={smudge}>
        <circle cx={SMUDGE_B[0]} cy={SMUDGE_B[1]} r={66 + 8 * (1 - smudge)} fill="none" stroke={CROP} strokeWidth={2.5} />
        <Label x={SMUDGE_B[0]} y={B_R.y + B_R.h + 46} text="smudge" size={32} color={BAD} />
      </Group>
      <Group opacity={back > 0 ? smudge : 0}>
        <line x1={arrowX0} y1={arrowY} x2={arrowX1} y2={arrowY} stroke={BAD} strokeWidth={3} strokeDasharray="10 8" />
        <Head x={arrowX1 - 4} y={arrowY} ang={Math.PI} size={16} color={BAD} opacity={span(back, 0.6, 1)} />
        <Cross x={(A_R.x + A_R.w + B_R.x) / 2} y={arrowY} size={22} p={cross} />
      </Group>
      <Label x={fovS[0] + 56} y={fovS[1] - 40} text="sharp spot" size={30} anchor="start" opacity={g<number>(scene.fovLbl)} />
      <Label x={vboxS[0]} y={vboxS[1] + 56} text="grounding" size={36} color={BOX} opacity={g<number>(scene.ground)} />
      <Label x={CROP_R.x + CROP_R.w / 2} y={276} text="same size as the view" size={24} color="#c7d3df" opacity={g<number>(scene.sizeLbl)} />
      <Label x={CROP_R.x} y={CROP_R.y - 12} text="crop" size={28} anchor="start" opacity={g<number>(scene.cropLbl)} />
      <Label x={LOOP_C.x} y={262} text={typed('thinking with images', g<number>(scene.twi))} size={36} opacity={fade7} />
      <Label
        x={lerp(450, 640, qTag)}
        y={lerp(130, 62, qTag)}
        text={typed('What is the zoom doing?', g<number>(scene.question))}
        size={lerp(44, 28, qTag)}
        weight={700}
      />
      <Label x={ccx} y={CR.y - 70} text="thinking?" size={40} weight={700} opacity={g<number>(scene.thinkLbl)} />
      <Label x={596} y={226} text="pixels?" size={40} weight={700} opacity={g<number>(scene.pixLbl)} />
      {/* line 10: the paper, and the three models */}
      <Label x={640} y={100} text={typed('Demystifying Thinking With Images', g<number>(scene.title))} size={24} weight={600} color="#d6e0ea" />
      <Label x={640} y={130} text="arXiv 2612.12272" size={20} weight={500} color={MUTED} opacity={g<number>(scene.arxiv)} />
      <Label x={SLAB.x + SLAB.w / 2} y={SLAB.y + 18} text="one base model: Qwen2.5-VL-7B" size={18} weight={500} color="#c7d3df" opacity={g<number>(scene.base)} />
      {NAMES.map((n, i) => (
        <g key={n}>
          <Label x={COPY_CX[i]} y={SLAB.y + SLAB.h + 32} text={n} size={28} opacity={names[i]} />
          {/* not spoken, so it stays, in body-size type, to the chapter's last frame */}
          <Label x={COPY_CX[i]} y={SLAB.y + SLAB.h + 64} text={WHAT[i]} size={23} weight={500} color="#c7d3df" opacity={names[i]} />
        </g>
      ))}
    </>
  );
}

export const vizScene = () => scene;
