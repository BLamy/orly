// Draws the shelf's plants. The models are made in Blender (tools/blender/plants); this
// pots them, lights them and moves their leaves.
//
// A page may hold only a handful of live WebGL contexts, so all plants share one. Each is
// drawn there and copied to a 2D canvas of its own, which keeps the last picture for as
// long as the plant is off screen.
import * as T from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import cactus from './models/cactus.glb?url';
import hearts from './models/hearts.glb?url';
import monstera from './models/monstera.glb?url';
import pothos from './models/pothos.glb?url';
import pots from './models/pots.glb?url';
import snake from './models/snake.glb?url';
import spider from './models/spider.glb?url';
import { BLEED, plantChoice, type PlantKind } from './plants';

const MODELS: Record<PlantKind, string> = { pothos, monstera, hearts, cactus, spider, snake };
/** The most of its spot a plant takes: its pot of the width, its top of the height. */
const FIT: Record<PlantKind, { pot: number; top: number }> = {
  pothos: { pot: 0.48, top: 0.69 },
  monstera: { pot: 0.4, top: 0.95 },
  hearts: { pot: 0.5, top: 0.61 },
  cactus: { pot: 0.6, top: 0.74 },
  spider: { pot: 0.45, top: 0.72 },
  snake: { pot: 0.52, top: 0.96 },
};
/** Every pot is this wide at the rim, in the models' own units. */
const POT_WIDTH = 0.6;
/** The board's top surface shows a little below the pot, so pots stand this far up. */
const STANDS_AT = 6;
/** Left alone, leaves drift by a pixel or two a second, so there's little to draw. A scroll
 *  stirs them, and the air settles this fast afterwards. */
const DRIFT_MS = 1000 / 15;
const GUST_MS = 1000 / 30;
const CALM_MS = 450;
/** Copying a boardful of plants takes a graphics card about a millisecond and a processor
 *  standing in for one a few hundred. After this many slow ones in a row the plants stand
 *  still, or they would hold up the whole page. */
const SLOW_MS = 15;
const TOO_MANY_SLOW = 4;

interface Clock {
  time: { value: number };
  wind: { value: number };
}

interface Plant {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  scene: T.Scene;
  camera: T.Camera;
  sun: T.DirectionalLight;
  clock: Clock;
  onScreen: boolean;
  drawn: boolean;
}

// ---------- the shared renderer ----------

interface Stage {
  renderer: T.WebGLRenderer;
  room: T.Texture;
}
/** Undefined until the first plant asks, null where there is no WebGL. */
let stage: Stage | null | undefined;
let lost = false;

/** What the glazes and leaves reflect. */
function lightRoom(renderer: T.WebGLRenderer): T.Texture {
  const reflections = new T.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const { texture } = reflections.fromScene(room, 0.04);
  room.dispose();
  reflections.dispose();
  return texture;
}

function openStage(): Stage | null {
  if (stage !== undefined) return stage;
  try {
    const renderer = new T.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setScissorTest(true);
    renderer.autoClear = false;
    // Keeps greens green: the filmic curves fade bright leaves toward grey.
    renderer.toneMapping = T.NeutralToneMapping;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFShadowMap;
    const opened: Stage = { renderer, room: lightRoom(renderer) };
    stage = opened;
    renderer.domElement.addEventListener('webglcontextlost', (e) => {
      e.preventDefault(); // or it never comes back
      lost = true;
    });
    renderer.domElement.addEventListener('webglcontextrestored', () => {
      lost = false;
      // what was drawn on the graphics card, rather than sent to it, went with it
      opened.room = lightRoom(renderer);
      for (const plant of plants) {
        plant.scene.environment = opened.room;
        plant.sun.shadow.needsUpdate = true;
        plant.drawn = false;
      }
      wake();
    });
  } catch {
    stage = null;
  }
  return stage;
}

// ---------- drawing ----------

const plants = new Set<Plant>();
const stillness = typeof matchMedia === 'undefined' ? null : matchMedia('(prefers-reduced-motion: reduce)');
let frame = 0;
let rest = 0;
let lastFrame = 0;
let slowFrames = 0;

/** A plant nobody sees is not drawn, and one that may not move is drawn once. */
const needsDrawing = (plant: Plant) =>
  plant.onScreen && !(plant.drawn && (stillness?.matches || slowFrames >= TOO_MANY_SLOW));

/** Asks for the next picture. In between, the page gets to rest. */
function wake() {
  if (frame || rest || lost || document.hidden) return;
  const waiting = [...plants].filter(needsDrawing);
  if (!waiting.length) return;
  const now = performance.now();
  const due = lastFrame + (Math.abs(windAt(now)) > 0.02 ? GUST_MS : DRIFT_MS);
  if (now + 5 > due || waiting.some((plant) => !plant.drawn)) {
    frame = requestAnimationFrame(draw);
  } else {
    rest = window.setTimeout(() => {
      rest = 0;
      frame = requestAnimationFrame(draw);
    }, due - now - 5);
  }
}

function draw(now: number) {
  frame = 0;
  if (stage && !lost && !document.hidden) {
    const waiting = [...plants].filter(needsDrawing);
    const fresh = waiting.find((plant) => !plant.drawn);
    // The first picture is the slow one, so new plants take turns.
    if (fresh) drawOne(stage.renderer, fresh, now);
    else {
      lastFrame = now;
      const start = performance.now();
      for (const plant of waiting) drawOne(stage.renderer, plant, now);
      slowFrames = performance.now() - start > SLOW_MS ? slowFrames + 1 : 0;
    }
  }
  wake();
}

function drawOne(renderer: T.WebGLRenderer, plant: Plant, now: number) {
  const { canvas, ctx, clock } = plant;
  clock.time.value = stillness?.matches ? 0 : now / 1000;
  clock.wind.value = stillness?.matches ? 0 : windAt(now);
  // the bottom left corner of the shared canvas, which is as big as the biggest plant
  const top = renderer.domElement.height - canvas.height;
  renderer.setViewport(0, 0, canvas.width, canvas.height);
  renderer.setScissor(0, 0, canvas.width, canvas.height);
  renderer.clear();
  renderer.render(plant.scene, plant.camera);
  if (renderer.getContext().isContextLost()) return; // keep the last good picture
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(renderer.domElement, 0, top, canvas.width, canvas.height, 0, 0, canvas.width, canvas.height);
  canvas.style.opacity = '1';
  plant.drawn = true;
}

// ---------- the wind ----------

let gust = 0;
let gustAt = 0;
let scrolled = 0;
let scroller: EventTarget | null = null;

const windAt = (now: number) => gust * Math.exp((gustAt - now) / CALM_MS);

/** Scrolling stirs the air. Whatever part of the page scrolls counts. */
function onScroll(e: Event) {
  const y = e.target === document ? window.scrollY : (e.target as HTMLElement).scrollTop;
  if (e.target === scroller) {
    const now = performance.now();
    gust = T.MathUtils.clamp(windAt(now) + (y - scrolled) * 0.009, -1, 1);
    gustAt = now;
  }
  scroller = e.target;
  scrolled = y;
}

function listen(on: boolean) {
  const change = on ? 'addEventListener' : 'removeEventListener';
  document[change]('scroll', onScroll, { passive: true, capture: true } as AddEventListenerOptions);
  document[change]('visibilitychange', wake);
  stillness?.[change]('change', wake);
}

// ---------- potting ----------

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const loading = new Map<string, Promise<T.Group>>();

function load(url: string): Promise<T.Group> {
  let model = loading.get(url);
  if (!model) {
    model = loader.loadAsync(url).then((file) => file.scene);
    model.catch(() => loading.delete(url)); // the next plant may have better luck
    loading.set(url, model);
  }
  return model;
}

/** Leaves sway by the freedom and phase their second UV set carries, and show the underside
 *  colour their material carries. */
function dress(material: T.MeshStandardMaterial, sways: boolean, clock: Clock) {
  const { back, backMix = 0 } = material.userData as { back?: [number, number, number]; backMix?: number };
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      plantTime: clock.time,
      plantWind: clock.wind,
      plantBack: { value: new T.Vector4(...(back ?? [0, 0, 0]), backMix) },
    });
    if (sways) {
      shader.vertexShader = `
        uniform float plantTime;
        uniform float plantWind;
        #ifndef USE_UV1
          attribute vec2 uv1;
        #endif
        ${shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
          float freedom = uv1.x * uv1.x;
          float phase = uv1.y * 6.2832;
          transformed.x += freedom * (sin(plantTime * 0.85 + phase) * 0.012 + plantWind * 0.045);
          transformed.z += freedom * cos(plantTime * 0.69 + phase) * 0.006;
        `)}`;
    }
    if (back) {
      shader.fragmentShader = `
        uniform vec4 plantBack;
        ${shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
          if (!gl_FrontFacing) diffuseColor.rgb = mix(diffuseColor.rgb, plantBack.rgb, plantBack.a);
        `)}`;
    }
  };
  material.customProgramCacheKey = () => `plant ${sways} ${!!back}`; // plants of a kind share a program
}

/** Leaves are pictures with a cut-out outline. Cut with a hard edge they look jagged, and with
 *  a soft one the page shows through wherever two overlap. So a hard-edged leaf is drawn
 *  first and its soft edge on top, over whatever is behind it by then. */
function softenEdge(leaf: T.Mesh, material: T.MeshStandardMaterial): T.MeshStandardMaterial {
  const soft = material.clone();
  soft.onBeforeCompile = material.onBeforeCompile;
  soft.customProgramCacheKey = material.customProgramCacheKey;
  soft.alphaTest = 0.02;
  soft.transparent = true;
  soft.depthWrite = false;
  const edge = new T.Mesh(leaf.geometry, soft);
  edge.receiveShadow = true;
  leaf.add(edge);
  return soft;
}

/** Shortens whatever hangs below the pot to fit `room`, in the model's units. */
function shorten(part: T.Object3D, longest: number, room: number, used: { dispose(): void }[]) {
  if (longest <= room) return;
  part.traverse((o) => {
    if (!(o instanceof T.Mesh)) return;
    const geometry = (o.geometry as T.BufferGeometry).clone();
    const at = geometry.attributes.position;
    for (let i = 0; i < at.count; i++) if (at.getY(i) < 0) at.setY(i, (at.getY(i) * room) / longest);
    o.geometry = geometry;
    used.push(geometry);
  });
}

/** A see-through surface that shows only the shadow falling on it, fading out at its edges. */
function shadowCatcher(width: number, height: number, opacity: number) {
  const material = new T.ShadowMaterial({ opacity });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = `varying vec2 onCatcher;\n${shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nonCatcher = uv;')}`;
    shader.fragmentShader = `varying vec2 onCatcher;\n${shader.fragmentShader.replace('#include <tonemapping_fragment>', `
      vec2 edge = smoothstep(vec2(0.0), vec2(0.15), onCatcher) * smoothstep(vec2(0.0), vec2(0.15), 1.0 - onCatcher);
      gl_FragColor.a *= edge.x * edge.y;
      #include <tonemapping_fragment>`)}`;
  };
  material.customProgramCacheKey = () => 'plant shadow';
  const catcher = new T.Mesh(new T.PlaneGeometry(width, height), material);
  catcher.receiveShadow = true;
  return catcher;
}

function sunlight(): T.DirectionalLight {
  // the lamp the bookcase is lit by: up, to the left and in front
  const sun = new T.DirectionalLight(0xfff0dc, 2.6);
  sun.position.set(-350, 600, 700);
  sun.castShadow = true;
  sun.shadow.mapSize.set(512, 512);
  Object.assign(sun.shadow.camera, { left: -400, right: 400, top: 500, bottom: -250, far: 1600 });
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.7;
  sun.shadow.radius = 4;
  // leaves move too little for their shadows to be worth drawing again every frame
  sun.shadow.autoUpdate = false;
  sun.shadow.needsUpdate = true;
  return sun;
}

export interface PlantSpot {
  kind: PlantKind;
  width: number;
  height: number;
  seed: number;
  trail: number;
}

/** Grows a plant in `canvas` and keeps it moving. Returns what clears it away again. Where
 *  WebGL or a model is missing the canvas stays empty. By the time the models are here the
 *  spot may have gone, or hold another plant: `wanted` says whether this one still counts. */
export async function growPlant(
  canvas: HTMLCanvasElement,
  { kind, width, height, seed, trail }: PlantSpot,
  wanted: () => boolean,
): Promise<() => void> {
  const none = () => {};
  const open = openStage();
  const ctx = canvas.getContext('2d');
  if (!open || !ctx) return none;
  let models: T.Group[];
  try {
    models = await Promise.all([load(MODELS[kind]), load(pots)]);
  } catch {
    return none;
  }
  if (!wanted()) return none;

  const choice = plantChoice(seed, kind);
  const clock: Clock = { time: { value: 0 }, wind: { value: 0 } };
  const used: { dispose(): void }[] = [];
  const foliage = models[0].getObjectByName(`Foliage${choice.variant}`)!.clone();
  const pot = models[1].getObjectByName(`Pot${choice.pot}`)!.clone();
  const plant = new T.Group().add(foliage, pot);
  foliage.rotation.y = choice.turn;
  foliage.scale.x = choice.mirror;

  const size = new T.Box3().setFromObject(plant);
  const scale = Math.min((width * FIT[kind].pot) / POT_WIDTH, (width * 0.98) / (size.max.x - size.min.x), (height * FIT[kind].top) / size.max.y);
  plant.scale.setScalar(scale);
  plant.position.y = STANDS_AT;
  shorten(foliage, -size.min.y, Math.max(0, trail - 8) / scale, used);

  const meshes: T.Mesh[] = [];
  plant.traverse((o) => { if (o instanceof T.Mesh) meshes.push(o); });
  for (const mesh of meshes) {
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    const material = (mesh.material as T.MeshStandardMaterial).clone();
    material.side = T.DoubleSide;
    if (material.name.startsWith('Foliage')) material.color.setScalar(choice.tint);
    dress(material, mesh.parent === foliage && kind !== 'cactus', clock);
    mesh.material = material;
    used.push(material);
    if (material.alphaTest) used.push(softenEdge(mesh, material));
  }

  const scene = new T.Scene();
  scene.environment = open.room;
  scene.environmentIntensity = 0.45;
  const sun = sunlight();
  const panel = shadowCatcher(width + 2 * BLEED - 30, height - STANDS_AT, 0.2);
  panel.position.set(0, (height + STANDS_AT) / 2, -45);
  const board = shadowCatcher(scale * POT_WIDTH * 1.4, 74, 0.4);
  board.rotation.x = -Math.PI / 2;
  board.position.y = STANDS_AT / 2;
  scene.add(plant, panel, board, sun, new T.HemisphereLight(0xfff4e2, 0x6b5642, 0.9));

  const across = width + 2 * BLEED;
  const down = height + trail + 2 * BLEED;
  const camera = new T.OrthographicCamera(-across / 2, across / 2, height + BLEED, -trail - BLEED, 0.1, 3000);
  camera.position.set(0, 150, 1000); // looking slightly down, as at a shelf
  camera.lookAt(0, 0, 0);

  const sharpness = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.ceil(across * sharpness);
  canvas.height = Math.ceil(down * sharpness);
  const shared = open.renderer.domElement;
  if (canvas.width > shared.width || canvas.height > shared.height) {
    open.renderer.setSize(Math.max(canvas.width, shared.width), Math.max(canvas.height, shared.height), false);
  }

  const grown: Plant = { canvas, ctx, scene, camera, sun, clock, onScreen: false, drawn: false };
  if (!plants.size) listen(true);
  plants.add(grown);
  const watch = new IntersectionObserver((entries) => {
    grown.onScreen = entries[entries.length - 1].isIntersecting;
    wake();
  });
  watch.observe(canvas);

  return () => {
    watch.disconnect();
    plants.delete(grown);
    if (!plants.size) listen(false);
    for (const thing of used) thing.dispose();
    for (const catcher of [panel, board]) {
      catcher.geometry.dispose();
      catcher.material.dispose();
    }
    sun.dispose(); // and its shadow map
  };
}
