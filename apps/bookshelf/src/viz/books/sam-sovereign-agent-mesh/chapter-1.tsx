// Sovereign Agent Mesh, chapter 1: a node's lone key becomes a request card, is squeezed and checked, and comes back as a sealed gold Biscuit.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-1.voice.json';
import {
  BAD,
  Backdrop,
  CP,
  CP_LIT,
  CastDefs,
  Cross,
  FlowPath,
  GOLD,
  GOLD_LIT,
  GREY,
  GREY_DEEP,
  Glow,
  INK,
  KEY,
  KeyIcon,
  Label,
  Lens,
  MiniTicket,
  NODE_LIT,
  NodeBox,
  OK,
  Padlock,
  RouterHub,
  SOFT,
  Seal,
  Strike,
  Tick,
  Ticket,
  Tower,
  clamp01,
  lerp,
  mix,
  mono,
  quad,
  smooth,
  ui,
} from './cast';
import type { Pt, TicketRow } from './cast';

const voice = voiceTrack(recording);
const UID = 'sam-sovereign-agent-mesh-1';

// ── geometry, worked out once ──────────────────────────────────────────────
const NODE_A = { x: 400, y: 270, size: 300 };
const NODE_B = { x: 130, y: 270, size: 150 };
const TW = 440; // ticket width
const TH = 490; // ticket height
const SEAL_Y = TH / 2 - 44 - 22; // where the wax seal sits, ticket units
// request rows (ticket units) and the Biscuit rows they move to
const RQ = { login: -130, peer: -72, key: -14, role: 44, labels: 102 };
const BQ = { peer: -100, role: -32, facts: 36, labels: 104 };
const CELLS = ['login', 'peer', 'key', 'role', 'labels'];
const CELL_W = 76;
const CELL_GAP = 10;
const MESH_C: Pt = [960, 270];
const MESH_R = 150;
const MESH_N = 12;
const ADDRS = ['10.0.4.1:4001', '10.0.4.2:4001'];
const TRAY = { x: 45, y: 355, w: 250, h: 125 };
const ROUTER_P = { x: 1104, y: 446, r: 56 };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const life = tl.channel('life', 0);
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  // line 0: the node and its one secret; the mesh does not trust it
  const nodeIn = tl.channel('nodeIn', 0);
  tl.tween(nodeIn, 1, { at: 0, dur: 0.6, ease: ease.enter });
  const nodeP = tl.channel('nodeP', { x: 640, y: NODE_A.y, size: NODE_A.size });
  tl.tween(nodeP, NODE_A, { at: voice.on(0, 'nothing') - 0.15, dur: 1.0, ease: ease.move });
  const secretLbl = tl.channel('secretLbl', 0);
  tl.tween(secretLbl, 1, { at: voice.on(0, 'one') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(secretLbl, 0, { at: voice.at(1) + 0.15, dur: 0.4, ease: ease.move });
  const keyGlow = tl.channel('keyGlow', 0);
  tl.tween(keyGlow, 1, { at: voice.on(0, 'one') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(keyGlow, 0.4, { at: voice.on(0, 'secret') + 0.4, dur: 0.8, ease: ease.move });
  const mesh = tl.channel('mesh', 0);
  tl.tween(mesh, 1, { at: voice.on(0, 'nothing') - 0.1, dur: 0.9, ease: ease.enter });
  tl.tween(mesh, 0, { at: voice.on(1, 'run') + 0.1, dur: 0.6, ease: ease.move });
  const lock = tl.channel('lock', 0);
  tl.tween(lock, 1, { at: voice.on(0, 'trust') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(lock, 0, { at: voice.on(1, 'run') + 0.1, dur: 0.6, ease: ease.move });

  // line 1: a key pair on the first run; the same key comes back from the store
  const st1 = tl.channel('st1', 0);
  tl.tween(st1, 1, { at: voice.on(1, 'first') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(st1, 0, { at: voice.on(1, 'later') - 0.05, dur: 0.3, ease: ease.move });
  const st2 = tl.channel('st2', 0);
  tl.tween(st2, 1, { at: voice.on(1, 'later') + 0.2, dur: 0.4, ease: ease.enter });
  tl.tween(st2, 0, { at: voice.on(2, 'packs'), dur: 0.4, ease: ease.move });
  const split = tl.channel('split', 0);
  tl.tween(split, 1, { at: voice.on(1, 'creates') - 0.05, dur: 1.1, ease: ease.move });
  const power = tl.channel('power', 1);
  tl.tween(power, 0, { at: voice.on(1, 'later') - 0.05, dur: 0.4, ease: ease.move });
  tl.tween(power, 1, { at: voice.on(1, 'recover') - 0.05, dur: 0.4, ease: ease.enter });
  const drawerA = tl.channel('drawerA', 0);
  tl.tween(drawerA, 1, { at: voice.on(1, 'later') - 0.05, dur: 0.5, ease: ease.move });
  tl.tween(drawerA, 0, { at: voice.at(2) + 0.1, dur: 0.5, ease: ease.move });
  const inStore = tl.channel('inStore', 0);
  tl.tween(inStore, 1, { at: voice.on(1, 'later') + 0.2, dur: 0.6, ease: ease.move });
  tl.tween(inStore, 0, { at: voice.on(1, 'recover') - 0.05, dur: 0.9, ease: ease.move });
  const pairLbl = tl.channel('pairLbl', 0);
  tl.tween(pairLbl, 1, { at: voice.on(1, 'key pair') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(pairLbl, 0, { at: voice.on(2, 'packs'), dur: 0.4, ease: ease.move });

  // line 2: the node shrinks to the left and the request card slides out of it
  tl.tween(nodeP, NODE_B, { at: voice.on(2, 'packs') - 0.05, dur: 1.0, ease: ease.move });
  const card = tl.channel('card', { x: NODE_B.x, y: NODE_B.y, k: 0.15, o: 0 });
  tl.tween(card, { x: 560, y: 295, k: 1, o: 1 }, { at: voice.on(2, 'packs') + 0.1, dur: 1.0, ease: ease.move });
  const pubFly = tl.channel('pubFly', 0);
  tl.tween(pubFly, 1, { at: voice.on(2, 'identity') - 0.1, dur: 0.7, ease: ease.move });
  const rIdent = tl.channel('rIdent', 0);
  tl.tween(rIdent, 1, { at: voice.on(2, 'identity') - 0.05, dur: 0.8, ease: ease.linear });
  const rRole = tl.channel('rRole', 0);
  tl.tween(rRole, 1, { at: voice.on(2, 'requested') - 0.05, dur: 0.45, ease: ease.enter });
  const rLabels = tl.channel('rLabels', 0);
  tl.tween(rLabels, 1, { at: voice.on(2, 'operator') - 0.05, dur: 0.45, ease: ease.enter });
  const note = tl.channel('note', 0);
  tl.tween(note, 1, { at: voice.on(2, 'identity') + 0.2, dur: 0.5, ease: ease.enter });
  const title1 = tl.channel('title1', 0);
  tl.tween(title1, 1, { at: voice.on(2, 'enrollment') - 0.05, dur: 0.5, ease: ease.enter });

  // line 3: squeezed into a strip of numbered fields, it crosses to the control plane
  const sq = tl.channel('sq', 0);
  tl.tween(sq, 1, { at: voice.on(3, 'crosses') - 0.1, dur: 1.0, ease: ease.move });
  const strip = tl.channel('strip', { x: 560, y: 295 });
  tl.tween(strip, { x: 700, y: 280 }, { at: voice.on(3, 'crosses') + 0.1, dur: 1.3, ease: ease.move });
  tl.set(card, { x: 440, y: 295, k: 0.92, o: 1 }, voice.on(3, 'crosses') + 1.2);
  const tower = tl.channel('tower', { x: 1080, base: 440, w: 220, h: 370 });
  const towerO = tl.channel('towerO', 0);
  tl.tween(towerO, 1, { at: voice.on(3, 'control') - 0.1, dur: 0.7, ease: ease.enter });
  const towerLbl = tl.channel('towerLbl', 0);
  tl.tween(towerLbl, 1, { at: voice.on(3, 'control') - 0.1, dur: 0.5, ease: ease.enter });
  const protoLbl = tl.channel('protoLbl', 0);
  tl.tween(protoLbl, 1, { at: voice.on(3, 'protobuf') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(protoLbl, 0, { at: voice.at(4), dur: 0.4, ease: ease.move });
  const cellHi = tl.channel('cellHi', 0);
  tl.tween(cellHi, 1, { at: voice.on(3, 'fields') - 0.1, dur: 0.5, ease: ease.enter });
  const lens = tl.channel('lens', { x: 1010, y: 200, o: 0 });
  const cell5: Pt = [700 + 2 * (CELL_W + CELL_GAP), 280];
  tl.tween(lens, { x: cell5[0] + 10, y: cell5[1] - 6, o: 1 }, { at: voice.on(3, 'fields') - 0.1, dur: 0.7, ease: ease.move });

  // line 4: back to a card; the signed login first, then the peer
  tl.tween(sq, 0, { at: voice.at(4) + 0.05, dur: 0.9, ease: ease.move });
  const rowY = (ly: number) => 295 + ly * 0.92;
  tl.tween(lens, { x: 618, y: rowY(RQ.login), o: 1 }, { at: voice.on(4, 'checks') - 0.1, dur: 0.6, ease: ease.move });
  const lift = tl.channel('lift', 0);
  tl.tween(lift, 1, { at: voice.on(4, 'checks') - 0.1, dur: 0.5, ease: ease.move });
  tl.tween(lift, 0, { at: voice.on(4, 'considers') - 0.1, dur: 0.5, ease: ease.move });
  const tLogin = tl.channel('tLogin', 0);
  tl.tween(tLogin, 1, { at: voice.on(4, 'login') - 0.1, dur: 0.6, ease: ease.linear });
  const idp = tl.channel('idp', 0);
  tl.tween(idp, 1, { at: voice.on(4, 'signed') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(idp, 0, { at: voice.at(5) - 0.1, dur: 0.4, ease: ease.move });
  const peerWait = tl.channel('peerWait', 0);
  tl.tween(peerWait, 1, { at: voice.at(4) + 0.4, dur: 0.5, ease: ease.move });
  tl.tween(peerWait, 0, { at: voice.on(4, 'considers') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(lens, { x: 560, y: rowY(RQ.peer), o: 1 }, { at: voice.on(4, 'considers') - 0.1, dur: 0.5, ease: ease.move });
  const tPeer = tl.channel('tPeer', 0);
  tl.tween(tPeer, 1, { at: voice.on(4, 'peer') - 0.05, dur: 0.6, ease: ease.linear });

  // line 5: the labels pass; of the roles asked for, only reviewer is allowed
  tl.tween(lens, { x: 588, y: rowY(RQ.labels), o: 1 }, { at: voice.on(5, 'validates') - 0.1, dur: 0.7, ease: ease.move });
  const tLabels = tl.channel('tLabels', 0);
  tl.tween(tLabels, 1, { at: voice.on(5, 'labels') - 0.05, dur: 0.6, ease: ease.linear });
  tl.tween(lens, { x: 572, y: rowY(RQ.role), o: 1 }, { at: voice.on(5, 'resolves') - 0.1, dur: 0.6, ease: ease.move });
  const roles = tl.channel('roles', 0);
  tl.tween(roles, 1, { at: voice.on(5, 'roles') - 0.1, dur: 0.9, ease: ease.linear });
  tl.tween(roles, 0, { at: voice.at(6) - 0.2, dur: 0.4, ease: ease.move });
  const chipIn = tl.channel('chipIn', 0);
  tl.tween(chipIn, 1, { at: voice.on(5, 'allowed') - 0.05, dur: 0.7, ease: ease.move });
  const tRole = tl.channel('tRole', 0);
  tl.tween(tRole, 1, { at: voice.on(5, 'allowed') - 0.05, dur: 0.6, ease: ease.linear });
  const ticksOut = tl.channel('ticksOut', 0);
  tl.tween(ticksOut, 1, { at: voice.at(6) - 0.1, dur: 0.4, ease: ease.move });
  tl.tween(lens, { x: 572, y: rowY(RQ.role), o: 0 }, { at: voice.at(6) - 0.1, dur: 0.4, ease: ease.move });

  // line 6: the card turns into the Biscuit; the control plane seals it
  tl.tween(card, { x: 600, y: 295, k: 1, o: 1 }, { at: voice.at(6) + 0.05, dur: 1.0, ease: ease.move });
  const gold = tl.channel('gold', 0);
  tl.tween(gold, 1, { at: voice.on(6, 'Biscuit') - 0.1, dur: 0.9, ease: ease.move });
  const subO = tl.channel('subO', 0);
  tl.tween(subO, 1, { at: voice.on(6, 'a signed pass') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(subO, 0, { at: voice.at(7) + 0.1, dur: 0.4, ease: ease.move });
  const sealFly = tl.channel('sealFly', 0);
  tl.tween(sealFly, 1, { at: voice.on(6, 'signed') - 0.35, dur: 0.6, ease: ease.move });
  const seal = tl.channel('seal', 0);
  tl.tween(seal, 1, { at: voice.on(6, 'signed') + 0.2, dur: 0.6, ease: ease.enter });
  const bind = tl.channel('bind', 0);
  tl.tween(bind, 1, { at: voice.on(6, 'binds') - 0.05, dur: 0.6, ease: ease.move });
  const hiPeer = tl.channel('hiPeer', 0);
  tl.tween(hiPeer, 1, { at: voice.on(6, 'peer') - 0.05, dur: 0.4, ease: ease.enter });
  const hiRole = tl.channel('hiRole', 0);
  tl.tween(hiRole, 1, { at: voice.on(6, 'role') - 0.05, dur: 0.4, ease: ease.enter });
  const facts = tl.channel('facts', 0);
  tl.tween(facts, 1, { at: voice.on(6, 'policy') - 0.05, dur: 0.45, ease: ease.enter });
  const hiLabels = tl.channel('hiLabels', 0);
  tl.tween(hiLabels, 1, { at: voice.on(6, 'labels') - 0.05, dur: 0.4, ease: ease.enter });
  const hiAll = tl.channel('hiAll', 1);
  tl.tween(hiAll, 0, { at: voice.at(7) - 0.2, dur: 0.6, ease: ease.move });
  const stamp = tl.channel('stamp', 0);
  tl.tween(stamp, 1, { at: voice.end(6) + 0.1, dur: 0.5, ease: ease.enter });

  // line 7: the node checks its required role, then stores the token and the mesh config
  tl.tween(tower, { x: 1100, base: 320, w: 160, h: 250 }, { at: voice.at(7) - 0.2, dur: 1.0, ease: ease.move });
  tl.tween(card, { x: 590, y: 295, k: 0.92, o: 1 }, { at: voice.at(7), dur: 0.8, ease: ease.move });
  const lens2 = tl.channel('lens2', { x: NODE_B.x, y: NODE_B.y, o: 0 });
  tl.tween(lens2, { x: 690, y: 295 + BQ.role * 0.92, o: 1 }, { at: voice.on(7, 'verifies') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(lens2, { x: 690, y: 295 + BQ.role * 0.92, o: 0 }, { at: voice.on(7, 'saving'), dur: 0.4, ease: ease.move });
  const roleOk = tl.channel('roleOk', 0);
  tl.tween(roleOk, 1, { at: voice.on(7, 'required') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(roleOk, 0, { at: voice.at(8) - 0.1, dur: 0.5, ease: ease.move });
  const tRole2 = tl.channel('tRole2', 0);
  tl.tween(tRole2, 1, { at: voice.on(7, 'role') - 0.05, dur: 0.6, ease: ease.linear });
  tl.tween(tRole2, 0, { at: voice.at(8) - 0.1, dur: 0.4, ease: ease.move });
  const tray = tl.channel('tray', 0);
  tl.tween(tray, 1, { at: voice.on(7, 'saving') - 0.1, dur: 0.5, ease: ease.move });
  const mTok = tl.channel('mTok', 0);
  tl.tween(mTok, 1, { at: voice.on(7, 'token') - 0.15, dur: 0.8, ease: ease.move });
  const mCfg = tl.channel('mCfg', 0);
  tl.tween(mCfg, 1, { at: voice.on(7, 'mesh') - 0.15, dur: 0.8, ease: ease.move });
  const trayLbl = tl.channel('trayLbl', 1);
  tl.tween(trayLbl, 0, { at: voice.at(8) + 1.4, dur: 0.4, ease: ease.move });
  tl.tween(towerLbl, 0, { at: voice.at(8) + 0.2, dur: 0.4, ease: ease.move });

  // line 8: router addresses unfold from the mesh config; a connection starts toward the router
  const list = tl.channel('list', 0);
  tl.tween(list, 1, { at: voice.on(8, 'Router') - 0.05, dur: 1.2, ease: ease.linear });
  const routerO = tl.channel('routerO', 0);
  tl.tween(routerO, 1, { at: voice.on(8, 'Router') - 0.05, dur: 0.7, ease: ease.enter });
  const routerLbl = tl.channel('routerLbl', 0);
  tl.tween(routerLbl, 1, { at: voice.on(8, 'Router') + 0.5, dur: 0.5, ease: ease.enter });
  const listArrow = tl.channel('listArrow', 0);
  tl.tween(listArrow, 1, { at: voice.on(8, 'addresses') + 0.3, dur: 0.8, ease: ease.draw });
  tl.tween(tray, 0, { at: voice.at(8) + 1.9, dur: 0.6, ease: ease.move });
  const proof = tl.channel('proof', 0);
  tl.tween(proof, 1, { at: voice.on(8, 'proof') - 0.1, dur: 1.4, ease: ease.linear });
  const conn = tl.channel('conn', 0);
  tl.tween(conn, 0.78, { at: voice.on(8, 'connection') - 0.1, dur: 1.3, ease: ease.draw });
  const l8out = tl.channel('l8out', 0);
  tl.tween(l8out, 1, { at: voice.at(9) + 0.05, dur: 0.5, ease: ease.move });

  // line 9: the reply leaves the control plane; the Biscuit, not the name, is what the node carries
  const reply = tl.channel('reply', 0);
  tl.tween(reply, 1, { at: voice.on(9, 'leaves') - 0.1, dur: 1.0, ease: ease.draw });
  tl.tween(reply, 2, { at: voice.on(9, 'evidence') + 0.2, dur: 0.5, ease: ease.move });
  tl.tween(towerO, 0, { at: voice.on(9, 'evidence') + 0.2, dur: 0.6, ease: ease.move });
  tl.tween(card, { x: 640, y: 295, k: 1, o: 1 }, { at: voice.on(9, 'evidence') - 0.05, dur: 1.0, ease: ease.move });
  const endGlow = tl.channel('endGlow', 0);
  tl.tween(endGlow, 1, { at: voice.on(9, 'evidence') - 0.05, dur: 1.0, ease: ease.enter });
  const bar = tl.channel('bar', 0);
  tl.tween(bar, 1, { at: voice.on(9, 'evidence') + 0.3, dur: 1.2, ease: ease.draw });
  const nameTag = tl.channel('nameTag', 0);
  tl.tween(nameTag, 1, { at: voice.on(9, 'just a name') - 0.1, dur: 0.6, ease: ease.pop });

  return {
    tl, life, nodeIn, nodeP, secretLbl, keyGlow, mesh, lock, st1, st2, split, power, drawerA, inStore, pairLbl,
    card, pubFly, rIdent, rRole, rLabels, note, title1, sq, strip, tower, towerO, towerLbl, protoLbl, cellHi, lens,
    lift, chipIn, tLogin, idp, peerWait, tPeer, tLabels, roles, tRole, ticksOut, gold, subO, sealFly, seal, bind, hiPeer,
    hiRole, facts, hiLabels, hiAll, stamp, lens2, roleOk, tRole2, tray, mTok, mCfg, trayLbl, list, routerO, routerLbl,
    listArrow, proof, conn, l8out, reply, endGlow, bar, nameTag,
  };
}
const scene = buildScene();

// mesh ring: twelve grey peers, each with its back turned
const MESH_PTS = Array.from({ length: MESH_N }, (_, i) => (i / MESH_N) * Math.PI * 2);

export function Render({ s }: { s: SceneState }) {
  const t = s.get(scene.life);
  const breathe = 0.5 + 0.5 * Math.sin(t * 1.7);
  const nodeIn = s.get(scene.nodeIn);
  const np = s.get(scene.nodeP);
  const power = s.get(scene.power);
  const split = s.get(scene.split);
  const drawerA = s.get(scene.drawerA);
  const inStore = s.get(scene.inStore);
  const card = s.get(scene.card);
  const sq = s.get(scene.sq);
  const strip = s.get(scene.strip);
  const gold = s.get(scene.gold);
  const bind = s.get(scene.bind);
  const ticksOut = s.get(scene.ticksOut);
  const towerP = s.get(scene.tower);
  const towerO = s.get(scene.towerO);
  const l8out = s.get(scene.l8out);
  const tray = s.get(scene.tray);
  const lift = s.get(scene.lift);

  // ── the node and its keys
  const nodeScale = np.size / NODE_A.size;
  const phaseB = clamp01((NODE_A.size - np.size) / (NODE_A.size - NODE_B.size));
  // private key: centre of the node; drops into the store drawer and back
  const drawerTop = np.y + np.size / 2;
  const storeKey: Pt = [np.x, drawerTop + 36];
  const privHome: Pt = [np.x, np.y - lerp(0, 14, split) * nodeScale];
  const privP = [lerp(privHome[0], storeKey[0], inStore), lerp(privHome[1], storeKey[1], inStore)];
  const privS = lerp(lerp(2.0, 1.6, split) * nodeScale, 0.75, inStore);
  // public key: floats out on the first run, flies into the card's key row on line 2
  const pubHome: Pt = [770, 250];
  const keyRowP: Pt = [card.x + (-TW / 2 + 190) * card.k, card.y + RQ.key * card.k];
  const pubFly = s.get(scene.pubFly);
  const pubOut: Pt = [lerp(np.x, pubHome[0], smooth(split)), lerp(np.y, pubHome[1], smooth(split))];
  const pubP = pubFly > 0 ? quad(pubHome, [600, 120], keyRowP, pubFly) : pubOut;
  const pubS = lerp(1.6, 0.45, pubFly);
  const pubO = split > 0.02 ? (1 - clamp01((pubFly - 0.75) * 4)) * lerp(0.35, 1, power) : 0;

  // ── ticket rows
  const rIdent = s.get(scene.rIdent);
  const rowO = (i: number) => clamp01(rIdent * 3 - i);
  const peerWait = s.get(scene.peerWait);
  const hiAll = s.get(scene.hiAll);
  const roleOk = s.get(scene.roleOk);
  const facts = s.get(scene.facts);
  const rowFade = 1 - clamp01(sq / 0.35);
  const goneOnBind = 1 - clamp01(bind * 1.6);
  const rows: TicketRow[] = [
    { key: 'login', value: 'signed token', y: RQ.login, o: rowO(0) * goneOnBind * rowFade, dx: 40 * lift, hi: 0.8 * lift, hiColor: OK },
    { key: 'peer', value: 'node-7', y: lerp(RQ.peer, BQ.peer, bind), o: rowO(1) * (1 - 0.65 * peerWait) * rowFade, mono: true, hi: s.get(scene.hiPeer) * hiAll },
    { key: 'key', value: 'public', y: RQ.key, o: rowO(2) * goneOnBind * rowFade },
    { key: 'role', value: 'reviewer', y: lerp(RQ.role, BQ.role, bind), o: s.get(scene.rRole) * rowFade, hi: Math.max(s.get(scene.hiRole) * hiAll, roleOk), hiColor: roleOk > 0.01 ? OK : GOLD },
    { key: 'facts', value: 'policy', y: BQ.facts, o: facts * rowFade, hi: facts * hiAll },
    { key: 'labels', value: 'team = docs', y: lerp(RQ.labels, BQ.labels, bind), o: s.get(scene.rLabels) * rowFade, chip: true, hi: s.get(scene.hiLabels) * hiAll },
  ];
  const band = lerp(70, 92, gold);
  const title = gold < 0.5 ? 'enrollment request' : 'Biscuit';
  const titleO = gold < 0.5 ? s.get(scene.title1) * (1 - gold * 2) : gold * 2 - 1;
  const proofU = s.get(scene.proof);
  const ticketGlow = gold * (0.35 + 0.25 * breathe) + 0.5 * Math.sin(Math.PI * proofU) + 0.3 * s.get(scene.endGlow);
  const ticketO = card.o * (1 - smooth(clamp01((sq - 0.15) / 0.5)));

  // tick positions on the card
  const tickX = card.x + (TW / 2 + 30) * card.k;
  const ry = (ly: number) => card.y + ly * card.k;

  // ── the squeeze: rows become numbered cells
  const cellRect = (i: number) => ({ x: strip.x - (5 * CELL_W + 4 * CELL_GAP) / 2 + i * (CELL_W + CELL_GAP), y: strip.y - CELL_W / 2, w: CELL_W, h: CELL_W });
  const reqY = [RQ.login, RQ.peer, RQ.key, RQ.role, RQ.labels];
  const rowRect = (i: number) => ({ x: card.x + (-TW / 2 + 14) * card.k, y: card.y + (reqY[i] - 26) * card.k, w: (TW - 28) * card.k, h: 52 * card.k });
  const cellHi = s.get(scene.cellHi);

  // the seal flying from the tower to the ticket
  const sealFly = s.get(scene.sealFly);
  const towerTop: Pt = [towerP.x, towerP.base - towerP.h + 40];
  const sealSpot: Pt = [card.x, card.y + SEAL_Y * card.k];
  const sealPos = quad(towerTop, [(towerTop[0] + sealSpot[0]) / 2, 80], sealSpot, smooth(sealFly));

  // the store tray
  const trayDy = lerp(-TRAY.h * 0.6, 0, smooth(tray));
  const tokSpot: Pt = [TRAY.x + 40, TRAY.y + 58 + trayDy];
  const cfgSpot: Pt = [TRAY.x + 40, TRAY.y + 100 + trayDy];
  const mTok = s.get(scene.mTok);
  const mCfg = s.get(scene.mCfg);
  const tokP = quad([card.x, card.y], [360, 200], tokSpot, smooth(mTok));
  const cfgP = quad([towerP.x - 60, towerP.base - 60], [700, 520], cfgSpot, smooth(mCfg));

  // the router address list
  const list = s.get(scene.list);
  const listO = 1 - l8out;
  const routerO = s.get(scene.routerO) * (1 - l8out);

  const reply = s.get(scene.reply);
  const bar = s.get(scene.bar);
  const nameTag = s.get(scene.nameTag);
  const roles = s.get(scene.roles);

  return (
    <g>
      <CastDefs uid={UID} />
      <Backdrop uid={UID} x={640} y={290} />

      {/* the control plane tower */}
      <Tower uid={UID} x={towerP.x} y={towerP.base} w={towerP.w} h={towerP.h} o={towerO} lit={0.45 + 0.25 * breathe} glow={0.35} />
      <Label x={towerP.x} y={towerP.base + 30} text="control plane" size={28} color={CP_LIT} o={towerO * s.get(scene.towerLbl)} />

      {/* the mesh that does not trust the key yet */}
      {s.get(scene.mesh) > 0.001 ? (
        <g opacity={s.get(scene.mesh)}>
          <circle cx={MESH_C[0]} cy={MESH_C[1]} r={MESH_R} fill="none" stroke={GREY} strokeOpacity={0.22} strokeWidth={2} strokeDasharray="3 9" />
          {MESH_PTS.map((a0, i) => {
            const a = a0 + t * 0.12;
            const x = MESH_C[0] + Math.cos(a) * MESH_R;
            const y = MESH_C[1] + Math.sin(a) * MESH_R;
            const b = MESH_PTS[(i + 1) % MESH_N] + t * 0.12;
            return (
              <g key={i}>
                <line x1={x} y1={y} x2={MESH_C[0] + Math.cos(b) * MESH_R} y2={MESH_C[1] + Math.sin(b) * MESH_R} stroke={GREY} strokeOpacity={0.3} strokeWidth={2} />
                <rect x={x - 17} y={y - 17} width={34} height={34} rx={8} fill={GREY_DEEP} stroke={GREY} strokeWidth={2.5} />
                {/* turned away: the face is a blank back plate */}
                <rect x={x - 8} y={y - 3} width={16} height={6} rx={3} fill={GREY} opacity={0.6} />
              </g>
            );
          })}
          <Label x={MESH_C[0]} y={MESH_C[1]} text="the mesh" size={30} color={SOFT} />
          <Label x={MESH_C[0]} y={MESH_C[1] + MESH_R + 52} text="nobody trusts it yet" size={30} color={SOFT} o={s.get(scene.lock)} />
          <Padlock x={690} y={272} s={1.5} o={s.get(scene.lock)} color={GREY} />
        </g>
      ) : null}

      {/* the store drawer of the first chapter half */}
      {drawerA > 0.001 ? (
        <g opacity={clamp01(drawerA * 2)}>
          <rect x={np.x - 110} y={drawerTop - 60 + 66 * smooth(drawerA)} width={220} height={74} rx={12} fill="#13261a" stroke={NODE_LIT} strokeOpacity={0.6} strokeWidth={3} />
          <rect x={np.x - 22} y={drawerTop - 60 + 66 * smooth(drawerA) + 58} width={44} height={8} rx={4} fill={NODE_LIT} opacity={0.6} />
          <Label x={np.x + 132} y={drawerTop + 42} text="store" size={30} anchor="start" color={NODE_LIT} o={smooth(drawerA)} />
        </g>
      ) : null}

      {/* the node */}
      <NodeBox uid={UID} x={np.x} y={np.y} size={np.size} o={nodeIn} power={power} glow={0.45 + 0.2 * breathe} />
      <Label x={np.x} y={np.y - np.size / 2 - 30} text="node" size={lerp(34, 30, phaseB)} color={NODE_LIT} o={nodeIn * (1 - s.get(scene.nameTag))} />
      <Glow uid={UID} x={privP[0]} y={privP[1]} r={130 * privS * 0.6} tone="key" o={(0.4 + 0.6 * s.get(scene.keyGlow)) * (0.6 + 0.4 * breathe) * lerp(0.3, 1, power) * nodeIn} />
      <KeyIcon x={privP[0]} y={privP[1]} s={privS} o={nodeIn * lerp(0.45, 1, power)} />
      <Label x={np.x} y={np.y + np.size / 2 + 34} text="one secret key" size={32} color={KEY} o={s.get(scene.secretLbl)} />
      <Label x={np.x} y={np.y + 108} text="private" size={28} color={KEY} o={clamp01(split * 2 - 1) * s.get(scene.pairLbl) * (1 - inStore)} />
      {/* the public half */}
      <KeyIcon x={pubP[0]} y={pubP[1]} s={pubS} o={pubO} outline />
      <Label x={pubHome[0]} y={pubHome[1] + 78} text="public" size={28} color={KEY} o={clamp01(split * 2 - 1) * s.get(scene.pairLbl)} />
      <Label x={pubHome[0]} y={pubHome[1] - 72} text="Ed25519" size={28} color={SOFT} weight={500} o={clamp01(split * 2 - 1) * s.get(scene.pairLbl)} />
      <Label x={840} y={100} text="first run: make a key pair" size={34} o={s.get(scene.st1)} />
      <Label x={840} y={100} text="next runs: load the same one" size={34} o={s.get(scene.st2)} />

      {/* the store tray, under the node, for the token and the mesh config */}
      {tray > 0.001 ? (
        <g opacity={clamp01(tray * 2)}>
          <rect x={TRAY.x} y={TRAY.y + trayDy} width={TRAY.w} height={TRAY.h} rx={14} fill="#10221a" stroke={NODE_LIT} strokeOpacity={0.6} strokeWidth={3} />
          <Label x={TRAY.x + 18} y={TRAY.y + 22 + trayDy} text="store" size={24} anchor="start" color={NODE_LIT} />
          <Label x={TRAY.x + 78} y={tokSpot[1]} text="token" size={26} anchor="start" o={clamp01(mTok * 3 - 2) * s.get(scene.trayLbl)} />
          <Label x={TRAY.x + 78} y={cfgSpot[1]} text="mesh config" size={26} anchor="start" o={clamp01(mCfg * 3 - 2) * s.get(scene.trayLbl)} />
        </g>
      ) : null}
      {mTok > 0.001 && tray > 0.05 ? <MiniTicket uid={UID} x={tokP[0]} y={tokP[1]} s={lerp(1, 0.5, smooth(mTok))} o={clamp01(tray * 2)} /> : null}
      {mCfg > 0.001 && tray > 0.05 ? (
        <g transform={`translate(${cfgP[0]} ${cfgP[1]}) scale(${lerp(1, 0.8, mCfg)})`} opacity={clamp01(tray * 2)}>
          <rect x={-22} y={-15} width={44} height={30} rx={5} fill={CP} stroke={CP_LIT} strokeWidth={2.5} />
          <line x1={-12} x2={12} y1={-4} y2={-4} stroke={CP_LIT} strokeWidth={3} strokeLinecap="round" />
          <line x1={-12} x2={6} y1={5} y2={5} stroke={CP_LIT} strokeWidth={3} strokeLinecap="round" />
        </g>
      ) : null}

      {/* the connection with a reason: from the node toward the router, behind the ticket */}
      <FlowPath d={`M ${np.x + 76} ${np.y} C 420 ${np.y + 10}, 700 ${ROUTER_P.y + 4}, ${ROUTER_P.x - ROUTER_P.r - 6} ${ROUTER_P.y + 4}`} u={s.get(scene.conn)} flow={t * 40} color={GOLD} w={4} o={1 - l8out} len={1100} />
      {/* the reply: from the control plane back to the node */}
      <FlowPath d={`M ${towerP.x - towerP.w / 2 - 6} ${towerP.base - towerP.h * 0.55} L ${np.x + 82} ${np.y - 20}`} u={Math.min(1, reply)} flow={t * 40} color={GOLD_LIT} w={5} o={1 - clamp01(reply - 1)} len={1000} />
      {reply > 0.95 && reply < 2 ? <path d={`M ${np.x + 82} ${np.y - 20} l 22 -14 l -2 26 z`} fill={GOLD_LIT} opacity={1 - clamp01(reply - 1)} /> : null}

      {/* the ticket: a request card, then the Biscuit */}
      <Ticket
        uid={UID}
        x={card.x}
        y={card.y}
        w={TW}
        h={TH}
        k={card.k}
        o={ticketO}
        gold={gold}
        band={band}
        title={title}
        titleO={titleO}
        sub={gold > 0.5 ? 'a signed pass any node can check' : ''}
        subO={s.get(scene.subO)}
        rows={rows}
        seal={s.get(scene.seal)}
        sealSlot={gold}
        stamp={s.get(scene.stamp)}
        glow={ticketGlow}
        note="an example"
        noteO={s.get(scene.note) * rowFade}
      />
      {/* order of checks: ticks beside the rows they passed */}
      <Tick x={tickX + 40 * lift * card.k} y={ry(RQ.login)} r={20} u={s.get(scene.tLogin)} o={(1 - ticksOut) * rowFade} />
      <Tick x={tickX} y={ry(RQ.peer)} r={20} u={s.get(scene.tPeer)} o={(1 - ticksOut) * rowFade} />
      <Tick x={tickX} y={ry(RQ.labels)} r={20} u={s.get(scene.tLabels)} o={(1 - ticksOut) * rowFade} />
      <Tick x={tickX} y={ry(RQ.role)} r={20} u={s.get(scene.tRole)} o={(1 - ticksOut) * rowFade} />
      <Tick x={tickX} y={ry(BQ.role)} r={20} u={s.get(scene.tRole2)} />
      <Label x={tickX + 46} y={ry(BQ.role)} text="required role" size={28} anchor="start" color={OK} o={roleOk} />

      {/* the squeeze into numbered fields */}
      {sq > 0.001
        ? CELLS.map((name, i) => {
            const a = rowRect(i);
            const b = cellRect(i);
            const u = smooth(sq);
            const r = { x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), w: lerp(a.w, b.w, u), h: lerp(a.h, b.h, u) };
            const hi = i === 4 ? cellHi : 0;
            const o = clamp01(sq * 4);
            const textO = clamp01((sq - 0.6) / 0.4);
            return (
              <g key={name} opacity={o}>
                <rect x={r.x} y={r.y} width={r.w} height={r.h} rx={10} fill={mix('#1c2636', '#4a3a12', hi)} stroke={mix('#9fb0c8', GOLD_LIT, hi)} strokeWidth={2.5} />
                <text x={r.x + r.w / 2} y={r.y + r.h * 0.42} textAnchor="middle" dominantBaseline="middle" fontFamily={mono} fontWeight={700} fontSize={34} fill={hi > 0.5 ? GOLD_LIT : INK} opacity={textO}>
                  {i + 1}
                </text>
                <text x={r.x + r.w / 2} y={r.y + r.h + 22} textAnchor="middle" dominantBaseline="middle" fontFamily={ui} fontWeight={600} fontSize={21} fill={hi > 0.5 ? GOLD_LIT : SOFT} opacity={textO}>
                  {name}
                </text>
              </g>
            );
          })
        : null}
      {sq > 0.5 ? <FlowPath d={`M ${strip.x + 220} ${strip.y} L ${towerP.x - towerP.w / 2 - 8} ${strip.y}`} u={clamp01((sq - 0.5) * 2)} flow={t * 50} color={CP_LIT} w={3} o={clamp01((sq - 0.5) * 2)} len={200} /> : null}
      <Label x={strip.x} y={strip.y + 104} text="protobuf = compact, numbered fields" size={28} o={s.get(scene.protoLbl) * clamp01((sq - 0.5) * 2)} />

      {/* the signed login, explained beside it */}
      <Label x={838} y={ry(RQ.login) - 4} text="signed by the" size={28} color={OK} o={s.get(scene.idp)} />
      <Label x={838} y={ry(RQ.login) + 32} text="identity provider" size={28} color={OK} o={s.get(scene.idp)} />

      {/* the roles this identity may carry */}
      {roles > 0.001 ? (
        <g>
          {[
            { name: 'reviewer', ok: true, y: 280 },
            { name: 'admin', ok: false, y: 360 },
          ].map((r, i) => {
            const u = clamp01(roles * 2 - i * 0.6);
            const w = r.ok ? 170 : 140;
            const ci = r.ok ? smooth(s.get(scene.chipIn)) : 0;
            const tx = lerp(0, card.x + (-TW / 2 + 150) * card.k + 62 - 790, ci);
            const ty = lerp(0, ry(RQ.role) - r.y, ci);
            const sc = lerp(1, card.k, ci);
            return (
              <g key={r.name} opacity={clamp01(u * 2) * (1 - clamp01((ci - 0.55) / 0.3))} transform={`translate(${790 + tx} ${r.y + ty}) scale(${sc}) translate(${-790} ${-r.y})`}>
                <rect x={790 - w / 2} y={r.y - 26} width={w} height={52} rx={26} fill={r.ok ? 'rgba(52,211,153,0.12)' : 'rgba(251,113,133,0.12)'} stroke={r.ok ? OK : BAD} strokeWidth={2.5} />
                <Label x={790} y={r.y + 1} text={r.name} size={30} color={r.ok ? INK : BAD} halo={false} />
                {r.ok ? <Tick x={790 + w / 2 + 30} y={r.y} r={18} u={u} o={1 - ci} /> : <Cross x={790 + w / 2 + 30} y={r.y} r={18} u={u} />}
                {!r.ok ? <Strike x1={790 - w / 2 + 14} y1={r.y} x2={790 + w / 2 - 14} y2={r.y} u={clamp01(u * 1.5 - 0.3)} /> : null}
              </g>
            );
          })}
          <Label x={790} y={414} text="not allowed" size={26} color={BAD} o={clamp01(roles * 2 - 1)} />
          <Label x={790} y={456} text="an example" size={22} color={SOFT} weight={500} o={clamp01(roles * 2 - 1)} />
        </g>
      ) : null}

      {/* the lenses */}
      <Lens x={s.get(scene.lens).x} y={s.get(scene.lens).y} r={30} o={s.get(scene.lens).o * towerO} color={CP_LIT} />
      <Lens x={s.get(scene.lens2).x} y={s.get(scene.lens2).y} r={30} o={s.get(scene.lens2).o} color={NODE_LIT} />

      {/* the seal on its way from the control plane */}
      {sealFly > 0.001 && sealFly < 0.999 ? <Seal uid={UID} x={sealPos[0]} y={sealPos[1]} r={44 * card.k} /> : null}

      {/* router addresses and the router */}
      <RouterHub uid={UID} x={ROUTER_P.x} y={ROUTER_P.y} r={ROUTER_P.r} o={routerO} glow={0.35} spin={t * 0.1} />
      <Label x={ROUTER_P.x} y={ROUTER_P.y - ROUTER_P.r - 28} text="router" size={28} color={SOFT} o={routerO * s.get(scene.routerLbl)} />
      {list > 0.001
        ? ADDRS.map((a, i) => {
            const u = smooth(clamp01(list * 1.6 - i * 0.6));
            const from = cfgSpot;
            const to: Pt = [900, 296 + i * 42];
            const p = quad(from, [520, 560], to, u);
            return <Label key={a} x={p[0]} y={p[1]} text={a} size={lerp(14, 24, u)} family={mono} color={CP_LIT} o={clamp01(u * 3) * listO} />;
          })
        : null}
      <Label x={900} y={380} text="an example list" size={22} color={SOFT} weight={500} o={clamp01(list * 2 - 1) * listO} />
      <FlowPath d={`M 1002 316 Q 1030 330 1036 ${ROUTER_P.y - 24}`} u={s.get(scene.listArrow)} color={CP_LIT} w={3} o={listO} len={160} />

      {/* the end: a Biscuit's lifetime, and a bare name beside the node */}
      {bar > 0.001 ? (
        <g>
          <Label x={1050} y={300} text="lasts 24 hours" size={30} color={GOLD_LIT} o={clamp01(bar * 3)} />
          <rect x={910} y={336} width={280} height={18} rx={9} fill="#2a2418" stroke={GOLD} strokeOpacity={0.6} strokeWidth={2} />
          <rect x={910} y={336} width={280 * bar} height={18} rx={9} fill={GOLD} />
          <line x1={910 + 280 * 0.8} y1={326} x2={910 + 280 * 0.8} y2={364} stroke={INK} strokeWidth={3} opacity={clamp01(bar * 2 - 1)} />
          <Label x={910 + 280 * 0.8} y={392} text="refresh at 19.2 h" size={24} o={clamp01(bar * 2 - 1)} />
        </g>
      ) : null}
      {nameTag > 0.001 ? (
        <g transform={`translate(${np.x} ${np.y + 128}) scale(${nameTag})`}>
          <line x1={0} y1={-52} x2={0} y2={-22} stroke={GREY} strokeWidth={2} />
          <path d="M -62 -22 L 52 -22 L 66 0 L 52 22 L -62 22 Z" fill={GREY_DEEP} stroke={GREY} strokeWidth={2.5} />
          <circle cx={48} cy={0} r={4} fill={GREY} />
          <text x={-6} y={1} textAnchor="middle" dominantBaseline="middle" fontFamily={mono} fontSize={24} fontWeight={600} fill={SOFT}>
            node-7
          </text>
          <Label x={0} y={56} text="just a name" size={26} color={SOFT} />
        </g>
      ) : null}
    </g>
  );
}
export const vizScene = () => scene;
