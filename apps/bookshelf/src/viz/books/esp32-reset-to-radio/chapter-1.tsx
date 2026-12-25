// From Reset to Radio, chapter 1: one long flash strip, read, chosen from, opened and turned into a running program.
import { Camera, CAMERA_HOME, Timeline, cameraInterp, colors, ease, mulberry32, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import { CRIMSON, CRIMSON_DEEP, F, GREY, LANE, Label, QuestionTag, RIGHT, clamp, lerp, ramp } from './cast';
import recording from './chapter-1.voice.json';

const voice = voiceTrack(recording);
const ID = 'esp32-reset-to-radio-1';

// ---- Geometry ----
const SX0 = 240;
const SX1 = 1190;
const FY0 = 360; // front face of the strip
const FY1 = 480;
const BY0 = 370; // blocks inside it
const BY1 = 470;
const SKEW = 20; // depth of the top face

const ROM = { x0: 70, x1: 210, y0: 344, y1: 480 };
const BOOT_SLOT = { x0: 250, x1: 354 };

// Example layout (relative widths from the old scene): nvs 96, otadata 112, factory 210, ota_0 210, ota_1 210.
const RAW = [
  { name: 'nvs', w: 96, color: '#7c8aa5', role: 'storage' },
  { name: 'otadata', w: 112, color: colors.WARM, role: 'update info' },
  { name: 'factory', w: 210, color: colors.SECONDARY, role: 'factory app' },
  { name: 'ota_0', w: 210, color: colors.TEAL, role: '' },
  { name: 'ota_1', w: 210, color: colors.TEAL, role: '' },
];
const PX0 = 364;
const PX1 = 1182;
const SCALE = (PX1 - PX0) / RAW.reduce((a, p) => a + p.w, 0);
const PARTS = (() => {
  let x = PX0;
  return RAW.map((p) => {
    const x0 = x;
    x += p.w * SCALE;
    return { ...p, x0, x1: x, cx: (x0 + x) / 2 };
  });
})();
const OTADATA = PARTS[1];
const OTA0 = PARTS[3];
const OTA1 = PARTS[4];

// The RAM tray above the strip.
const TRAY = { x0: 250, y0: 110, y1: 280 };
const BOOT_IN_TRAY = { x0: 272, y0: 128, w: 150, h: 92 };

// ota_0 opened: two rows of four tiles. Top row is bound for internal RAM, bottom row stays in flash.
const TILE_W = 44;
const TILE_H = 40;
const tileX = (i: number) => OTA0.x0 + 9 + i * (TILE_W + 6);
const TOP_Y = BY0 + 7;
const BOT_Y = BY0 + 53;
const ramTileX = (i: number) => 480 + i * 52;
const RAM_TILE_Y = 128;

// Startup steps along the tray's lower half.
const STEP_Y0 = 184;
const STEP_Y1 = 236;
const BSS = { x0: 272, x1: 412 };
const CACHE = { x0: 500, x1: 640 };
const PSRAM = { x0: 740, x1: 880 };
const GATE = { x0: 990, x1: 1110 };

// Leftover bits in uninitialized memory, wiped by the BSS clear.
const rand = mulberry32(17);
const NOISE = Array.from({ length: 46 }, () => ({ x: BSS.x0 + 8 + rand() * (BSS.x1 - BSS.x0 - 16), y: STEP_Y0 + 6 + rand() * (STEP_Y1 - STEP_Y0 - 12), r: 1.5 + rand() * 2 }));

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const life = tl.channel('life', 0);
  tl.tween(life, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });

  const ch = (name: string) => tl.channel(name, 0);
  const strip = ch('strip');
  const program = ch('program');
  const rom = ch('rom');
  const stamp = ch('stamp');
  const pulse = ch('pulse');
  const thread = ch('thread');
  const lift = ch('lift');
  const tray = ch('tray');
  const bootName = ch('bootName');
  const waitCore = ch('waitCore');
  const waitCache = ch('waitCache');
  const toggles = ch('toggles');
  const flex = ch('flex');
  const bright = ch('bright');
  const ask = ch('ask');
  const efLabel = ch('efLabel');
  const efName = ch('efName');
  const scan = tl.channel('scan', PX0);
  const scanOn = ch('scanOn');
  const example = ch('example');
  const roles = ch('roles');
  const pointer = ch('pointer');
  const pointerX = tl.channel('pointerX', OTADATA.cx);
  const otaPulse = ch('otaPulse');
  const chosen = ch('chosen');
  const bootThis = ch('bootThis');
  const open = ch('open');
  const copy = ch('copy');
  const copyLbl = ch('copyLbl');
  const mmu = ch('mmu');
  const mmuLbl = ch('mmuLbl');
  const sweep = ch('sweep');
  const check = ch('check');
  const trayW = tl.channel('trayW', 760);
  const bootOut = ch('bootOut');
  const bss = ch('bss');
  const cache = ch('cache');
  const psram = ch('psram');
  const gate = ch('gate');
  const steps = ch('steps');
  const fadeAll = ch('fadeAll');
  const moveOta = ch('moveOta');
  const solid = ch('solid');
  const ribbon = ch('ribbon');
  const finale = ch('finale');

  // 0. Reset begins in mask ROM.
  tl.tween(strip, 1, { at: 0, dur: 0.45, ease: ease.enter });
  tl.tween(program, 1, { at: voice.on(0, 'your') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(rom, 1, { at: voice.on(0, 'mask') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(stamp, 1, { at: voice.on(0, 'baked') - 0.1, dur: 0.45, ease: ease.enter });
  tl.tween(pulse, 1, { at: voice.on(0, 'chip'), dur: 0.4, ease: ease.enter });
  tl.tween(program, 0, { at: voice.at(1), dur: 0.5, ease: ease.move });
  tl.tween(stamp, 0, { at: voice.end(1) + 0.3, dur: 0.5, ease: ease.move });

  // 1. ROM pulls the bootloader up into RAM; app core and cache wait.
  tl.tween(thread, 1, { at: voice.on(1, 'pulls') - 0.1, dur: 0.5, ease: ease.draw });
  tl.tween(tray, 1, { at: voice.on(1, 'pulls'), dur: 0.6, ease: ease.enter });
  tl.tween(lift, 1, { at: voice.on(1, 'second-stage'), dur: 1.1, ease: ease.move });
  tl.tween(bootName, 1, { at: voice.on(1, 'bootloader'), dur: 0.5, ease: ease.enter });
  tl.tween(thread, 0, { at: voice.on(1, 'external'), dur: 0.6, ease: ease.move });
  tl.tween(efName, 1, { at: voice.on(1, 'external') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(waitCore, 1, { at: voice.on(1, 'application') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(waitCache, 1, { at: voice.on(1, 'flash#2') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(waitCore, 0, { at: voice.end(1) + 0.4, dur: 0.5, ease: ease.move });
  tl.tween(waitCache, 0, { at: voice.end(1) + 0.4, dur: 0.5, ease: ease.move });

  // 2. Just enough hardware; the flash becomes readable; what can run?
  tl.tween(flex, 1, { at: voice.on(2, 'initializes'), dur: 0.9, ease: ease.linear });
  tl.tween(toggles, 1, { at: voice.on(2, 'just'), dur: 1.0, ease: ease.linear });
  tl.tween(bright, 1, { at: voice.on(2, 'read'), dur: 1.0, ease: ease.move });
  tl.tween(efLabel, 1, { at: voice.on(2, 'safely') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(ask, 1, { at: voice.on(2, 'decide'), dur: 0.6, ease: ease.pop });
  tl.tween(ask, 0, { at: voice.at(3), dur: 0.5, ease: ease.move });
  tl.tween(toggles, 2, { at: voice.at(3), dur: 0.5, ease: ease.move });

  // 3. The partition table is read, block by block, as each is named.
  tl.tween(scanOn, 1, { at: voice.on(3, 'reads'), dur: 0.3, ease: ease.enter });
  tl.tween(example, 1, { at: voice.on(3, 'partition'), dur: 0.5, ease: ease.enter });
  const marks: [string, number][] = [
    ['storage', PARTS[0].x1],
    ['metadata', PARTS[1].x1],
    ['factory', PARTS[2].x1],
    ['over-the-air', PARTS[3].x1],
    ['slots', PARTS[4].x1],
  ];
  let from = voice.on(3, 'reads');
  marks.forEach(([word, x], i) => {
    const until = voice.after(3, word) - 0.05;
    const start = i === 0 ? voice.on(3, 'table') : from;
    tl.tween(scan, x, { at: start, dur: Math.max(0.3, until - start), ease: ease.move });
    from = until;
  });
  tl.tween(scanOn, 0, { at: voice.end(3), dur: 0.4, ease: ease.move });
  tl.tween(roles, 1, { at: voice.on(3, 'storage'), dur: 0.01 });
  tl.tween(roles, 0, { at: voice.at(4) - 0.1, dur: 0.4, ease: ease.move });
  tl.tween(efLabel, 0, { at: voice.at(3), dur: 0.4, ease: ease.move });

  // 4. otadata moves the selector to ota_0.
  tl.tween(pointer, 1, { at: voice.at(4), dur: 0.5, ease: ease.enter });
  tl.tween(otaPulse, 1, { at: voice.at(4), dur: 1.8, ease: ease.linear });
  tl.tween(pointerX, OTA0.cx, { at: voice.on(4, 'moves'), dur: 1.5, ease: ease.move });
  tl.tween(chosen, 1, { at: voice.on(4, 'first') - 0.1, dur: 0.7, ease: ease.move });
  tl.tween(bootThis, 1, { at: voice.on(4, 'slot'), dur: 0.5, ease: ease.enter });
  tl.tween(pointer, 0, { at: voice.end(4) + 0.3, dur: 0.5, ease: ease.move });

  // 5. Copy, map, check.
  tl.tween(open, 1, { at: voice.on(5, 'loader'), dur: 0.6, ease: ease.move });
  tl.tween(copy, 1, { at: voice.on(5, 'copies'), dur: 2.0, ease: ease.move });
  tl.tween(copyLbl, 1, { at: voice.on(5, 'internal'), dur: 0.5, ease: ease.enter });
  tl.tween(mmu, 1, { at: voice.on(5, 'maps') - 0.1, dur: 0.9, ease: ease.draw });
  tl.tween(mmuLbl, 1, { at: voice.on(5, 'memory#2'), dur: 0.5, ease: ease.enter });
  tl.tween(sweep, 1, { at: voice.on(5, 'checks'), dur: 1.1, ease: ease.linear });
  tl.tween(check, 1, { at: voice.on(5, 'image') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(copyLbl, 0, { at: voice.at(6), dur: 0.4, ease: ease.move });
  tl.tween(mmuLbl, 0, { at: voice.at(6), dur: 0.4, ease: ease.move });
  tl.tween(check, 0, { at: voice.at(6), dur: 0.4, ease: ease.move });
  tl.tween(mmu, 0, { at: voice.at(6), dur: 0.4, ease: ease.move });

  // 6. Application startup, in the RAM tray.
  tl.tween(trayW, 1190, { at: voice.at(6) - 0.2, dur: 0.8, ease: ease.move });
  tl.tween(bootOut, 1, { at: voice.at(6) - 0.2, dur: 0.6, ease: ease.move });
  tl.tween(steps, 1, { at: voice.at(6) - 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(bss, 1, { at: voice.on(6, 'clears'), dur: 1.2, ease: ease.linear });
  tl.tween(cache, 1, { at: voice.on(6, 'caches') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(psram, 1, { at: voice.on(6, 'external') - 0.1, dur: 0.7, ease: ease.move });
  tl.tween(gate, 1, { at: voice.on(6, 'releases'), dur: 0.9, ease: ease.move });

  // 7. Only ota_0 remains, solid, streaming instructions.
  tl.tween(fadeAll, 1, { at: voice.at(7), dur: 0.8, ease: ease.move });
  tl.tween(moveOta, 1, { at: voice.at(7) + 0.4, dur: 1.4, ease: ease.move });
  tl.tween(solid, 1, { at: voice.on(7, 'running') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(finale, 1, { at: voice.on(7, 'trustworthy') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(ribbon, 1, { at: voice.on(7, 'stream') - 0.1, dur: 1.2, ease: ease.move });

  return {
    tl, cam, life, strip, program, rom, stamp, pulse, thread, lift, tray, bootName, waitCore, waitCache, toggles, flex,
    bright, ask, efLabel, efName, scan, scanOn, example, roles, pointer, pointerX, otaPulse, chosen, bootThis, open, copy, copyLbl,
    mmu, mmuLbl, sweep, check, trayW, bootOut, bss, cache, psram, gate, steps, fadeAll, moveOta, solid, ribbon, finale,
  };
}
const scene = buildScene();

function Slab({ x0, x1, y0, y1, depth, fill, top, rim, opacity = 1 }: { x0: number; x1: number; y0: number; y1: number; depth: number; fill: string; top: string; rim?: string; opacity?: number }) {
  if (opacity <= 0.001) return null;
  return (
    <g opacity={opacity}>
      <path d={`M${x0} ${y0} L${x1} ${y0} L${x1 + depth} ${y0 - depth} L${x0 + depth} ${y0 - depth} Z`} fill={top} />
      <path d={`M${x1} ${y0} L${x1 + depth} ${y0 - depth} L${x1 + depth} ${y1 - depth} L${x1} ${y1} Z`} fill="#000" opacity={0.35} />
      <rect x={x0} y={y0} width={x1 - x0} height={y1 - y0} rx={6} fill={fill} />
      {rim && <line x1={x0 + 4} y1={y0 + 1} x2={x1 - 4} y2={y0 + 1} stroke={rim} strokeWidth={2.5} strokeLinecap="round" />}
    </g>
  );
}

function Clock({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r={15} fill="none" stroke={GREY} strokeWidth={2.5} />
      <line x1={0} y1={0} x2={0} y2={-10} stroke={GREY} strokeWidth={2.5} strokeLinecap="round" />
      <line x1={0} y1={0} x2={7} y2={3} stroke={GREY} strokeWidth={2.5} strokeLinecap="round" />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const g = <T,>(c: { key: string }) => s.get(c as never) as T;
  const n = (c: { key: string }) => g<number>(c);
  const life = n(scene.life);
  const fadeAll = n(scene.fadeAll);
  const keep = 1 - fadeAll; // everything but ota_0
  const stripIn = n(scene.strip);
  const bright = n(scene.bright);
  const scanX = n(scene.scan);
  const chosen = n(scene.chosen);
  const open = n(scene.open);
  const copy = n(scene.copy);
  const moveOta = n(scene.moveOta);
  const solid = n(scene.solid);
  const ribbon = n(scene.ribbon);
  const rom = n(scene.rom);
  const lift = n(scene.lift);
  const trayIn = n(scene.tray) * keep;
  const trayW = n(scene.trayW);
  const bootOut = n(scene.bootOut);
  const sweep = n(scene.sweep);
  const otaPulse = n(scene.otaPulse);
  const toggles = n(scene.toggles);

  // The strip's light: dim until the bootloader makes it safe to read.
  const lit = lerp(0.42, 1, bright);
  const shimmerX = SX0 - 300 + ((life * 160) % (SX1 - SX0 + 600));

  // Block reveal, driven by the scan line.
  const fillOf = (p: (typeof PARTS)[number]) => clamp((scanX - p.x0) / (p.x1 - p.x0 - 1));
  const dimOthers = lerp(1, 0.38, chosen);

  // ota_0 travels to centre stage at the end.
  const END = { x: 80, y: 300, k: 1.4 };
  const otaK = lerp(1, END.k, moveOta);
  const otaT = `translate(${lerp(OTA0.x0, END.x, moveOta)} ${lerp(BY0, END.y, moveOta)}) scale(${otaK}) translate(${-OTA0.x0} ${-BY0})`;
  const endRight = END.x + (OTA0.x1 - OTA0.x0 - 3) * END.k;
  const endMid = END.y + ((BY1 - BY0) / 2) * END.k;

  const romPulse = n(scene.pulse) * keep;
  const ripple = (life % 2) / 2;

  const pointerOn = n(scene.pointer);
  const pX = n(scene.pointerX);
  const boot = { x: lerp(BOOT_SLOT.x0, BOOT_IN_TRAY.x0, lift), y: lerp(BY0, BOOT_IN_TRAY.y0, lift), w: lerp(BOOT_SLOT.x1 - BOOT_SLOT.x0, BOOT_IN_TRAY.w, lift), h: lerp(BY1 - BY0, BOOT_IN_TRAY.h, lift) };
  const liftArc = Math.sin(lift * Math.PI) * -40;
  const flexS = 1 + 0.06 * Math.sin(n(scene.flex) * Math.PI * 3) * (1 - n(scene.flex));

  return (
    <Camera {...g<CameraState>(scene.cam)}>
      <defs>
        <linearGradient id={`${ID}-front`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#273049" />
          <stop offset="1" stopColor="#111624" />
        </linearGradient>
        <linearGradient id={`${ID}-rom`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#d23a5e" />
          <stop offset="1" stopColor={CRIMSON_DEEP} />
        </linearGradient>
        <linearGradient id={`${ID}-shine`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="0.5" stopColor="#ffffff" stopOpacity="0.09" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${ID}-ribbon`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={CRIMSON} />
          <stop offset="0.85" stopColor={CRIMSON} stopOpacity="0.85" />
          <stop offset="1" stopColor={CRIMSON} stopOpacity="0" />
        </linearGradient>
        <radialGradient id={`${ID}-glow`}>
          <stop offset="0" stopColor={CRIMSON} stopOpacity="0.55" />
          <stop offset="1" stopColor={CRIMSON} stopOpacity="0" />
        </radialGradient>
        <pattern id={`${ID}-cells`} width="12" height="12" patternUnits="userSpaceOnUse">
          <circle cx="6" cy="6" r="1.6" fill="#9fb0d0" />
        </pattern>
        <pattern id={`${ID}-ram`} width="10" height="10" patternUnits="userSpaceOnUse">
          <rect x="4" y="4" width="2" height="2" fill="#9fb0d0" />
        </pattern>
      </defs>

      <QuestionTag opacity={stripIn} />

      {/* ---- The flash strip ---- */}
      <g opacity={stripIn * keep}>
        <Slab x0={SX0} x1={SX1} y0={FY0} y1={FY1} depth={SKEW} fill={`url(#${ID}-front)`} top="#2b3550" rim={CRIMSON_DEEP} />
        <rect x={SX0 + 4} y={FY0 + 4} width={SX1 - SX0 - 8} height={FY1 - FY0 - 8} rx={4} fill={`url(#${ID}-cells)`} opacity={0.16 + 0.22 * bright} />
        <rect x={shimmerX} y={FY0} width={300} height={FY1 - FY0} fill={`url(#${ID}-shine)`} opacity={0.4 + 0.6 * bright} />
        <rect x={SX0} y={FY0} width={SX1 - SX0} height={FY1 - FY0} rx={6} fill="#05070d" opacity={(1 - lit) * 0.75} />
        {/* the empty slot the bootloader leaves */}
        <rect x={BOOT_SLOT.x0} y={BY0} width={BOOT_SLOT.x1 - BOOT_SLOT.x0} height={BY1 - BY0} rx={6} fill="none" stroke={GREY} strokeOpacity={0.5 * lift} strokeDasharray="5 6" strokeWidth={2} />
      </g>
      <Label x={SX1} y={316} anchor="end" size={30} color={colors.MUTED} opacity={n(scene.efName) * clamp(1 - ramp(scanX, PX0 + 1, PX0 + 2)) * keep}>
        external flash
      </Label>
      <g opacity={n(scene.efLabel)}>
        <Label x={975} y={316} anchor="end" size={28} color={RIGHT}>
          ✓ safe to read
        </Label>
      </g>

      {/* your program: not reached yet */}
      {n(scene.program) > 0.001 && (
        <g opacity={n(scene.program)}>
          <rect x={900} y={FY0 + 6} width={276} height={FY1 - FY0 - 12} rx={8} fill="none" stroke={GREY} strokeWidth={2.5} strokeDasharray="10 8" />
          <Label x={1038} y={310} size={28} color={colors.MUTED}>
            your program: not yet
          </Label>
        </g>
      )}

      {/* ---- Partitions ---- */}
      {PARTS.map((p, i) => {
        const f = fillOf(p);
        if (f <= 0) return null;
        const isOta0 = i === 3;
        if (isOta0) return null; // drawn separately
        const isMeta = i === 1;
        const pulseA = isMeta ? Math.sin(otaPulse * Math.PI * 3) ** 2 * (otaPulse < 1 ? 1 : 0) : 0;
        const w = (p.x1 - p.x0 - 6) * f;
        return (
          <g key={p.name} opacity={keep * dimOthers}>
            <rect x={p.x0 + 3} y={BY0} width={w} height={BY1 - BY0} rx={7} fill={p.color} opacity={0.3 + 0.35 * pulseA} />
            <rect x={p.x0 + 3} y={BY0} width={w} height={BY1 - BY0} rx={7} fill="none" stroke={p.color} strokeWidth={2.5} />
            <rect x={p.x0 + 7} y={BY0 + 4} width={Math.max(0, w - 8)} height={16} rx={6} fill="#ffffff" opacity={0.1} />
            <Label x={p.cx} y={(BY0 + BY1) / 2} size={26} opacity={ramp(f, 0.55, 1)}>
              {p.name}
            </Label>
          </g>
        );
      })}

      {/* the roles, named as the voice reaches them */}
      {n(scene.roles) > 0.001 && (
        <g opacity={n(scene.roles)}>
          {PARTS.slice(0, 3).map((p) => (
            <Label key={p.name} x={p.cx} y={p.name === 'otadata' ? 288 : 316} size={22} color={p.color} opacity={ramp(fillOf(p), 0.3, 0.8)}>
              {p.role}
            </Label>
          ))}
          <g opacity={ramp(fillOf(OTA0), 0.2, 0.7)}>
            <path d={`M${OTA0.x0 + 6} 334 L${OTA0.x0 + 6} 326 L${OTA1.x1 - 6} 326 L${OTA1.x1 - 6} 334`} fill="none" stroke={colors.TEAL} strokeWidth={2} />
            <Label x={(OTA0.x0 + OTA1.x1) / 2} y={306} size={22} color={colors.TEAL}>
              update slots
            </Label>
          </g>
        </g>
      )}

      {/* scan line */}
      {n(scene.scanOn) > 0.001 && (
        <g opacity={n(scene.scanOn)}>
          <rect x={scanX - 30} y={FY0 - 20} width={60} height={FY1 - FY0 + 30} fill={`url(#${ID}-glow)`} />
          <line x1={scanX} y1={FY0 - 24} x2={scanX} y2={FY1 + 6} stroke="#ffffff" strokeWidth={3} strokeLinecap="round" />
        </g>
      )}

      <Label x={PX0} y={516} anchor="start" size={22} color={colors.MUTED} weight={500} opacity={n(scene.example) * keep}>
        an example layout
      </Label>
      {n(scene.example) * keep > 0.001 && <rect x={PX0 - 10} y={498} width={206} height={36} rx={8} fill="none" stroke={colors.MUTED} strokeDasharray="5 5" strokeWidth={1.5} opacity={n(scene.example) * keep} />}

      {solid > 0.001 && <circle cx={END.x + 150} cy={endMid} r={230} fill={`url(#${ID}-glow)`} opacity={solid * (0.5 + 0.2 * Math.sin(life * 2.5))} />}
      {/* ---- ota_0: chosen, opened, and finally the running program ---- */}
      {fillOf(OTA0) > 0 && (() => {
        const f = fillOf(OTA0);
        const w = (OTA0.x1 - OTA0.x0 - 6) * f;
        const c = chosen;
        const solidFill = solid;
        const tilesOn = open * (1 - solidFill);
        return (
          <g transform={otaT}>
            {c > 0 && <rect x={OTA0.x0 - 14} y={BY0 - 14} width={w + 34} height={BY1 - BY0 + 28} rx={16} fill={solidFill > 0 ? CRIMSON : colors.TEAL} opacity={0.12 * c} />}
            <rect x={OTA0.x0 + 3} y={BY0} width={w} height={BY1 - BY0} rx={7} fill={colors.TEAL} opacity={(0.3 + 0.3 * c) * (1 - open * 0.7) * (1 - solidFill)} />
            <rect x={OTA0.x0 + 3} y={BY0} width={w} height={BY1 - BY0} rx={7} fill={`url(#${ID}-rom)`} opacity={solidFill} />
            <rect x={OTA0.x0 + 3} y={BY0} width={w} height={BY1 - BY0} rx={7} fill="none" stroke={solidFill > 0.5 ? '#ff9bb1' : colors.TEAL} strokeWidth={2.5 + c} />
            <Label x={OTA0.cx} y={(BY0 + BY1) / 2} size={26} opacity={ramp(f, 0.55, 1) * (1 - open) + solidFill} color={colors.TEXT}>
              ota_0
            </Label>
            {/* the name moves above while it is open */}
            <Label x={OTA0.cx} y={BY0 - 40} size={26} color={colors.TEAL} opacity={open * (1 - solidFill) * keep}>
              ota_0
            </Label>
            {/* tiles */}
            {tilesOn > 0.001 &&
              [0, 1, 2, 3].map((i) => {
                const swept = clamp((sweep * 1.3 - (0.3 + i * 0.07)) * 6) * (1 - clamp((sweep - 0.95) * 20));
                const ok = n(scene.check);
                return (
                  <g key={`b${i}`} opacity={tilesOn}>
                    <rect x={tileX(i)} y={BOT_Y} width={TILE_W} height={TILE_H} rx={5} fill={colors.TEAL} opacity={0.55 + 0.45 * swept} />
                    <rect x={tileX(i)} y={BOT_Y} width={TILE_W} height={TILE_H} rx={5} fill="none" stroke={ok > 0.5 ? RIGHT : '#d7fffa'} strokeWidth={1.5 + ok} />
                    <rect x={tileX(i)} y={TOP_Y} width={TILE_W} height={TILE_H} rx={5} fill="none" stroke={colors.TEAL} strokeDasharray="4 4" strokeWidth={1.5} opacity={clamp(copy * 3) * 0.7} />
                  </g>
                );
              })}
            {/* MMU window around what stays in flash */}
            {n(scene.mmu) > 0.001 && (() => {
              const m = n(scene.mmu);
              const x0 = OTA0.x0 - 4;
              const y0 = BOT_Y - 8;
              const ww = OTA0.x1 - OTA0.x0 + 6;
              const hh = TILE_H + 16;
              const per = 2 * (ww + hh);
              return (
                <g>
                  <rect x={x0} y={y0} width={ww} height={hh} rx={8} fill="#ffffff" opacity={0.08 * m} />
                  <rect x={x0} y={y0} width={ww} height={hh} rx={8} fill="none" stroke="#e8fffb" strokeWidth={4} strokeDasharray={`${per * m} ${per}`} />
                </g>
              );
            })()}
          </g>
        );
      })()}

      {/* pointer: otadata → ota_0 */}
      {pointerOn > 0.001 && (
        <g opacity={pointerOn} transform={`translate(${pX} 0)`}>
          <path d={`M-16 296 L16 296 L0 322 Z`} fill={RIGHT} />
          <circle cx={0} cy={309} r={30} fill={RIGHT} opacity={0.12} />
          <Label x={26} y={306} anchor="start" size={26} color={RIGHT} opacity={1 - n(scene.bootThis)}>
            otadata says: ota_0
          </Label>
          <Label x={26} y={306} anchor="start" size={28} color={RIGHT} opacity={n(scene.bootThis)}>
            boot this one
          </Label>
        </g>
      )}

      {/* ---- mask ROM ---- */}
      {rom > 0.001 && (
        <g opacity={rom * keep} transform={`translate(0 ${(1 - Math.min(1, rom)) * -60})`}>
          {romPulse > 0 && (
            <>
              <circle cx={(ROM.x0 + ROM.x1) / 2} cy={(ROM.y0 + ROM.y1) / 2} r={70 + 60 * ripple} fill="none" stroke={CRIMSON} strokeWidth={3} opacity={romPulse * (1 - ripple) * 0.8} />
              <circle cx={(ROM.x0 + ROM.x1) / 2} cy={(ROM.y0 + ROM.y1) / 2} r={110} fill={`url(#${ID}-glow)`} opacity={romPulse * (0.6 + 0.4 * Math.sin(life * 3))} />
            </>
          )}
          <Slab x0={ROM.x0} x1={ROM.x1} y0={ROM.y0} y1={ROM.y1} depth={SKEW} fill={`url(#${ID}-rom)`} top="#e2587a" rim="#ffc2cf" />
          <Label x={(ROM.x0 + ROM.x1) / 2} y={300} size={32} opacity={1 - n(scene.example)}>
            mask ROM
          </Label>
          {n(scene.stamp) > 0.001 && (() => {
            const st = n(scene.stamp);
            const sc = lerp(1.6, 1, st);
            return (
              <g opacity={st} transform={`translate(${(ROM.x0 + ROM.x1) / 2} ${(ROM.y0 + ROM.y1) / 2 + 4}) rotate(-7) scale(${sc})`}>
                <rect x={-100} y={-20} width={200} height={40} rx={6} fill="#5a1527" stroke="#ffe4ea" strokeWidth={2.5} />
                <Label x={0} y={1} size={20} weight={700} color="#ffe4ea" halo={false}>
                  fixed at the factory
                </Label>
              </g>
            );
          })()}
        </g>
      )}

      {/* the thread that pulls the bootloader */}
      {n(scene.thread) > 0.001 && (
        <path
          d={`M${ROM.x1 - 20} ${ROM.y0 - 6} Q ${250} ${300} ${(BOOT_SLOT.x0 + BOOT_SLOT.x1) / 2} ${BY0 - 4}`}
          fill="none"
          stroke="#ffd1dc"
          strokeWidth={4}
          strokeLinecap="round"
          strokeDasharray={`${220 * n(scene.thread)} 400`}
          opacity={Math.min(1, n(scene.thread) * 2)}
        />
      )}

      {/* ---- RAM tray ---- */}
      {trayIn > 0.001 && (
        <g opacity={trayIn}>
          <rect x={TRAY.x0} y={TRAY.y0} width={trayW - TRAY.x0} height={TRAY.y1 - TRAY.y0} rx={14} fill={LANE} stroke="#3e4a68" strokeWidth={2} />
          <rect x={TRAY.x0 + 4} y={TRAY.y0 + 4} width={trayW - TRAY.x0 - 8} height={TRAY.y1 - TRAY.y0 - 8} rx={10} fill={`url(#${ID}-ram)`} opacity={0.18} />
          <Label x={TRAY.x0 + 6} y={TRAY.y0 - 24} anchor="start" size={26} color={colors.MUTED}>
            internal RAM
          </Label>
        </g>
      )}

      {/* the bootloader block */}
      {lift > 0.001 || n(scene.bootName) > 0 ? (
        <g opacity={keep * (1 - bootOut)} transform={`translate(${boot.x + boot.w / 2} ${boot.y + boot.h / 2 + liftArc}) scale(${flexS})`}>
          <rect x={-boot.w / 2 - 8} y={-boot.h / 2 - 8} width={boot.w + 16} height={boot.h + 16} rx={14} fill={CRIMSON} opacity={0.15} />
          <rect x={-boot.w / 2} y={-boot.h / 2} width={boot.w} height={boot.h} rx={10} fill="#5a1527" stroke={CRIMSON} strokeWidth={2.5} />
          <Label x={0} y={-12} size={24} opacity={n(scene.bootName)} halo={false}>
            bootloader
          </Label>
          <Label x={0} y={18} size={20} color="#ffc2cf" weight={500} opacity={n(scene.bootName) * (1 - n(scene.example))} halo={false}>
            2nd stage
          </Label>
        </g>
      ) : (
        <rect x={BOOT_SLOT.x0} y={BY0} width={BOOT_SLOT.x1 - BOOT_SLOT.x0} height={BY1 - BY0} rx={6} fill="#3a1220" opacity={stripIn * 0.8} stroke={CRIMSON_DEEP} strokeWidth={1.5} />
      )}

      {/* just enough hardware: three toggles */}
      {toggles > 0.001 && toggles < 2 && (
        <g opacity={toggles > 1 ? 2 - toggles : 1}>
          {[0, 1, 2].map((i) => {
            const on = clamp(Math.min(toggles, 1) * 3.2 - i * 1.0);
            const x = 450 + i * 74;
            return (
              <g key={i}>
                <rect x={x} y={140} width={56} height={30} rx={15} fill={on > 0.5 ? '#14532d' : '#2a3245'} stroke={on > 0.5 ? RIGHT : GREY} strokeWidth={2} />
                <circle cx={x + 15 + 26 * on} cy={155} r={11} fill={on > 0.5 ? RIGHT : '#c5cede'} />
              </g>
            );
          })}
          <Label x={546} y={200} size={24} color={RIGHT} opacity={clamp(Math.min(toggles, 1) * 3 - 0.6)}>
            just enough setup
          </Label>
        </g>
      )}

      {/* app core and flash cache, waiting */}
      {[
        { y: 150, text: 'app core: waiting', u: n(scene.waitCore), note: '' },
        { y: 230, text: 'flash cache: waiting', u: n(scene.waitCache), note: 'cache = recent reads, kept fast' },
      ].map((w) =>
        w.u > 0.001 ? (
          <g key={w.text} opacity={w.u} transform={`translate(${(1 - w.u) * 30} 0)`}>
            <rect x={830} y={w.y - 26} width={360} height={52} rx={12} fill="#141a28" stroke={GREY} strokeWidth={2} />
            <Clock x={862} y={w.y} />
            <Label x={892} y={w.y} anchor="start" size={26} color="#c9d2e3" halo={false}>
              {w.text}
            </Label>
            {w.note && (
              <Label x={1010} y={w.y + 50} size={22} color={colors.MUTED} weight={500}>
                {w.note}
              </Label>
            )}
          </g>
        ) : null,
      )}

      {/* what can run? */}
      {n(scene.ask) > 0.001 && (
        <g opacity={n(scene.ask)} transform={`translate(880 ${230 + Math.sin(life * 2) * 5}) scale(${lerp(0.6, 1, Math.min(1, n(scene.ask)))})`}>
          <text x={0} y={0} textAnchor="middle" dominantBaseline="central" fontSize={110} fontFamily={F.ui} fontWeight={800} fill={colors.WARM} opacity={0.9}>
            ?
          </text>
          <Label x={120} y={6} anchor="start" size={30}>
            what can run?
          </Label>
        </g>
      )}

      {/* copied segments, in internal RAM */}
      {copy > 0.001 &&
        [0, 1, 2, 3].map((i) => {
          const u = clamp(copy * 1.6 - i * 0.2);
          const e = u * u * (3 - 2 * u);
          const x0 = tileX(i);
          const y0 = TOP_Y;
          const x = lerp(x0, ramTileX(i), e);
          const y = lerp(y0, RAM_TILE_Y, e) - Math.sin(e * Math.PI) * 60;
          const swept = clamp((sweep * 1.3 - i * 0.07) * 6) * (1 - clamp((sweep - 0.95) * 20));
          const ok = n(scene.check);
          return (
            <g key={`t${i}`} opacity={keep * clamp(copy * 8 - i * 0.2) }>
              <rect x={x} y={y} width={TILE_W} height={TILE_H} rx={5} fill={colors.TEAL} opacity={0.7 + 0.3 * swept} />
              <rect x={x} y={y} width={TILE_W} height={TILE_H} rx={5} fill="none" stroke={ok > 0.5 ? RIGHT : '#d7fffa'} strokeWidth={1.5 + ok} />
            </g>
          );
        })}
      <Label x={ramTileX(0) + 100} y={TRAY.y0 - 24} size={24} color={colors.TEAL} opacity={n(scene.copyLbl)}>
        1 copy to internal RAM
      </Label>
      <g opacity={n(scene.mmu)}>
        <Label x={OTA0.cx + 60} y={284} size={24} color="#e8fffb" opacity={1 - n(scene.mmuLbl)}>
          2 map flash code + data
        </Label>
        <Label x={OTA0.cx + 60} y={284} size={24} color="#e8fffb" opacity={n(scene.mmuLbl)}>
          2 MMU: a window onto flash
        </Label>
      </g>
      {n(scene.check) > 0.001 && (
        <g opacity={Math.min(1, n(scene.check))}>
          <circle cx={1100} cy={172} r={34} fill={RIGHT} opacity={0.18} />
          <path d="M1082 172 L1095 186 L1120 156" fill="none" stroke={RIGHT} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" transform={`translate(1100 172) scale(${n(scene.check)}) translate(-1100 -172)`} />
          <Label x={1060} y={234} size={24} color={RIGHT}>
            3 check the whole image
          </Label>
        </g>
      )}
      {sweep > 0.001 && sweep < 1 && (
        <rect x={lerp(400, 1000, sweep) - 40} y={110} width={80} height={370} fill={`url(#${ID}-glow)`} opacity={0.7} />
      )}

      {/* ---- Application startup, along the tray ---- */}
      {n(scene.steps) * keep > 0.001 && (
        <g opacity={n(scene.steps) * keep}>
          {/* 1 BSS: leftover bits wiped clean */}
          <rect x={BSS.x0} y={STEP_Y0} width={BSS.x1 - BSS.x0} height={STEP_Y1 - STEP_Y0} rx={6} fill="#0b0f19" stroke="#4b587a" strokeWidth={1.5} />
          {NOISE.map((d, i) => (d.x > lerp(BSS.x0, BSS.x1, n(scene.bss)) ? <circle key={i} cx={d.x} cy={d.y} r={d.r} fill={colors.WARM} opacity={0.7} /> : null))}
          {n(scene.bss) > 0 && n(scene.bss) < 1 && <line x1={lerp(BSS.x0, BSS.x1, n(scene.bss))} y1={STEP_Y0 - 4} x2={lerp(BSS.x0, BSS.x1, n(scene.bss))} y2={STEP_Y1 + 4} stroke="#ffffff" strokeWidth={3} />}
          <Label x={(BSS.x0 + BSS.x1) / 2} y={258} size={22} color={colors.TEXT} opacity={ramp(n(scene.bss), 0, 0.3)}>
            clear memory
          </Label>
          {/* 2 cache */}
          {n(scene.cache) > 0.001 && <rect x={CACHE.x0} y={STEP_Y0} width={CACHE.x1 - CACHE.x0} height={STEP_Y1 - STEP_Y0} rx={6} fill="#0b0f19" stroke={colors.TEAL} strokeWidth={2} opacity={clamp(n(scene.cache) * 3)} />}
          {n(scene.cache) > 0.001 &&
            [0, 1, 2].map((i) => {
              const u = clamp(n(scene.cache) * 1.5 - i * 0.25);
              const x = lerp(tileX(i), CACHE.x0 + 10 + i * 40, u);
              const y = lerp(BOT_Y, STEP_Y0 + 11, u) - Math.sin(u * Math.PI) * 40;
              return <rect key={i} x={x} y={y} width={32} height={30} rx={5} fill={colors.TEAL} opacity={clamp(u * 4)} />;
            })}
          <Label x={(CACHE.x0 + CACHE.x1) / 2} y={258} size={22} opacity={ramp(n(scene.cache), 0, 0.4)}>
            cache + MMU on
          </Label>
          {/* 3 external RAM chip */}
          {n(scene.psram) > 0.001 && (
            <g opacity={n(scene.psram)} transform={`translate(${(1 - n(scene.psram)) * 260} 0)`}>
              <rect x={PSRAM.x0} y={STEP_Y0 - 4} width={PSRAM.x1 - PSRAM.x0} height={STEP_Y1 - STEP_Y0 + 8} rx={6} fill="#2b2f45" stroke={colors.SECONDARY} strokeWidth={2.5} />
              {Array.from({ length: 6 }, (_, i) => (
                <g key={i}>
                  <rect x={PSRAM.x0 + 12 + i * 21} y={STEP_Y0 - 12} width={8} height={8} fill={colors.SECONDARY} />
                </g>
              ))}
              <rect x={PSRAM.x0 + 10} y={STEP_Y0 + 8} width={PSRAM.x1 - PSRAM.x0 - 20} height={STEP_Y1 - STEP_Y0 - 16} rx={4} fill={colors.SECONDARY} opacity={0.25 + 0.15 * Math.sin(life * 4)} />
              <Label x={(PSRAM.x0 + PSRAM.x1) / 2} y={258} size={22}>
                extra RAM
              </Label>
            </g>
          )}
          {/* 4 gate to system init */}
          {(() => {
            const o = n(scene.gate);
            const leaf = (GATE.x1 - GATE.x0) / 2;
            if (o <= 0.001) return null;
            return (
              <g opacity={clamp(o * 4)}>
                {o > 0 && <rect x={GATE.x0} y={STEP_Y0} width={GATE.x1 - GATE.x0} height={STEP_Y1 - STEP_Y0} fill={RIGHT} opacity={0.25 * o} />}
                {o > 0 && <path d={`M${GATE.x1} ${STEP_Y0 + 6} L${GATE.x1 + 80 * o} ${(STEP_Y0 + STEP_Y1) / 2} L${GATE.x1} ${STEP_Y1 - 6} Z`} fill={RIGHT} opacity={0.5 * o} />}
                <rect x={GATE.x0} y={STEP_Y0} width={leaf * (1 - 0.85 * o)} height={STEP_Y1 - STEP_Y0} rx={3} fill="#3b4663" stroke={GREY} strokeWidth={1.5} />
                <rect x={GATE.x1 - leaf * (1 - 0.85 * o)} y={STEP_Y0} width={leaf * (1 - 0.85 * o)} height={STEP_Y1 - STEP_Y0} rx={3} fill="#3b4663" stroke={GREY} strokeWidth={1.5} />
                <Label x={(GATE.x0 + GATE.x1) / 2} y={258} size={22} color={RIGHT} opacity={ramp(o, 0, 0.4)}>
                  next: system init
                </Label>
              </g>
            );
          })()}
        </g>
      )}

      {/* ---- The running program ---- */}
      {ribbon > 0.001 && (() => {
        const x0 = endRight - 4;
        const y = endMid;
        const span = 1240 - x0;
        const len = span * ribbon;
        const marks = Array.from({ length: 40 }, (_, i) => {
          const row = i % 3;
          const x = x0 + ((i * 47 + life * 140 * (1 + row * 0.15)) % span);
          return x < x0 + len - 20 ? <rect key={i} x={x} y={y - 16 + row * 13} width={12 + ((i * 13) % 22)} height={6} rx={3} fill="#ffe4ea" opacity={0.75} /> : null;
        });
        return (
          <g>
            <rect x={x0} y={y - 46} width={len} height={92} fill={CRIMSON} opacity={0.1} />
            <rect x={x0} y={y - 26} width={len} height={52} rx={8} fill={`url(#${ID}-ribbon)`} />
            {marks}
          </g>
        );
      })()}
      <Label x={640} y={190} size={42} weight={700} opacity={n(scene.finale)}>
        Reset → a checked program, running
      </Label>
    </Camera>
  );
}
export const vizScene = () => scene;
