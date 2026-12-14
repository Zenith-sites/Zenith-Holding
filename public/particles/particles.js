import { initCursor, initMenu, interceptPageLinks, takeArrival } from '/shared/ui.js';
import { chooseLanguage, storedLanguage } from '/particles/language.js';
import { applyLocale } from '/particles/locale.js';
import { WebGLRenderer, Scene, PerspectiveCamera, BufferGeometry, BufferAttribute, Points, ShaderMaterial, AdditiveBlending, Group, Vector3 } from '/vendor/three/three.js';

const root = document.documentElement;
const scenes = [...document.querySelectorAll('.scene')];
const chapterLinks = [...document.querySelectorAll('.chapters a')];
const canvas = document.querySelector('#particles');
const motionButton = document.querySelector('#motion');
const motionLabel = document.querySelector('#motion-label');
const reducedQuery = matchMedia('(prefers-reduced-motion: reduce)');
const narrowQuery = matchMedia('(max-width: 900px)');
const last = scenes.length - 1;
const quiet = () => reducedQuery.matches;

/* Motion tuning. Chapter changes are deliberately slow so the form has time to dissolve and gather. */
const TRANSITION_MS = 2300; /* one guided chapter change */
const MORPH_RATE = 2.1; /* how strongly the particles ease toward the current chapter, per second */
const MORPH_SPEED = 0.5; /* the fastest the form changes, in chapters per second, however fast the visitor scrolls */
const POINTER_TILT = { x: 0.16, y: 0.16 }; /* radians of lean toward the pointer */
const POINTER_RATE = 4; /* pointer lean easing, per second */

let tops = [];
let target = 0; /* scroll position in chapters, used for the still view */
let goal = 0; /* the chapter the form is heading for */
let velocity = 0;
let current = 0; /* where the form is, in chapter units, for the stars and layout */
let shapeA = 0; /* the form it is leaving, or resting on */
let shapeB = 0; /* the form it is becoming */
let progress = 0; /* 0 to 1 from A to B */
let activeIndex = -1;
let onScroll = () => {};
let intro = 1; /* 1 = particles start fully dispersed, 0 = assembled */
let leave = 0; /* 0 to 1 while the page is being left for another page: the form dissolves into dust and fades */

/* ---------- Deterministic shape generation ---------- */

function mulberry(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const TAU = Math.PI * 2;
const gauss = (rng) => (rng() + rng() + rng() + rng() - 2) / 2;

function weighted(items, weightOf) {
  const cumulative = [];
  let total = 0;
  for (const item of items) cumulative.push((total += weightOf(item)));
  return (rng) => {
    const goal = rng() * total;
    let low = 0;
    let high = cumulative.length - 1;
    while (low < high) {
      const mid = (low + high) >> 1;
      if (cumulative[mid] < goal) low = mid + 1;
      else high = mid;
    }
    return items[low];
  };
}

/* Every sample is [x, y, z, nx, ny, nz]. The normal's length is its exposure: 1 on the skin, less deeper inside,
   so the shader can light the form and let the interior glow through dimly. */

function unit(rng) {
  const u = rng() * 2 - 1;
  const a = rng() * TAU;
  const r = Math.sqrt(1 - u * u);
  return [Math.cos(a) * r, u, Math.sin(a) * r];
}

/* A soft tube of particles around a point on a curve. */
function fuzz(rng, p, radius) {
  const d = unit(rng);
  const k = 0.35 + 0.65 * Math.cbrt(rng());
  const ex = 0.45 + 0.55 * k;
  return [p[0] + d[0] * radius * k, p[1] + d[1] * radius * k, p[2] + d[2] * radius * k, d[0] * ex, d[1] * ex, d[2] * ex];
}

/* A point on a surface pushed a little below it, so surfaces read as thin shells with depth. */
function shell(rng, p, n, thick) {
  const depth = Math.min(thick * 3, -Math.log(1 - rng() * 0.97) * thick);
  const ex = Math.max(0.24, Math.exp(-depth / (thick * 1.6)));
  return [p[0] - n[0] * depth, p[1] - n[1] * depth, p[2] - n[2] * depth, n[0] * ex, n[1] * ex, n[2] * ex];
}

const segmentLength = ([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
function along(rng, [a, b]) {
  const t = rng();
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

/* A point and outward normal on the surface of a box. Faces are chosen by area. */
function onBox(rng, box, { lines = 0, top = 1, front = 1 } = {}) {
  const { cx, cy, cz, w, h, d } = box;
  const faces = [
    { area: w * h * front, kind: 'z' },
    { area: w * h * 0.6, kind: '-z' },
    { area: h * d, kind: 'x' },
    { area: h * d, kind: '-x' },
    { area: w * d * top, kind: 'y' },
  ];
  let total = 0;
  for (const face of faces) total += face.area;
  let pick = rng() * total;
  let kind = faces[0].kind;
  for (const face of faces) {
    if ((pick -= face.area) <= 0) { kind = face.kind; break; }
  }
  const u = rng() - 0.5;
  const v = rng() - 0.5;
  let y = cy + v * h;
  if (lines && kind !== 'y' && rng() < 0.6) y = cy - h / 2 + Math.round((y - (cy - h / 2)) / lines) * lines;
  switch (kind) {
    case 'z': return [[cx + u * w, y, cz + d / 2], [0, 0, 1]];
    case '-z': return [[cx + u * w, y, cz - d / 2], [0, 0, -1]];
    case 'x': return [[cx + w / 2, y, cz + u * d], [1, 0, 0]];
    case '-x': return [[cx - w / 2, y, cz + u * d], [-1, 0, 0]];
    default: return [[cx + u * w, cy + h / 2, cz + v * d], [0, 1, 0]];
  }
}

function build(count, seed, sampler) {
  const rng = mulberry(seed);
  const positions = new Float32Array(count * 3);
  const normals = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const s = sampler(rng, i);
    positions[i * 3] = s[0];
    positions[i * 3 + 1] = s[1];
    positions[i * 3 + 2] = s[2];
    normals[i * 3] = s[3];
    normals[i * 3 + 1] = s[4];
    normals[i * 3 + 2] = s[5];
  }
  return { positions, normals };
}

/* 01 Overview: a stepped tower that rises to a spire, standing on a faint ground halo. */
function tower(count) {
  const tiers = [{ w: 1.5, h: 1.3 }, { w: 1.2, h: 1.1 }, { w: 0.9, h: 0.9 }, { w: 0.6, h: 0.7 }];
  let y = -2.4;
  const boxes = tiers.map((tier) => {
    const box = { cx: 0, cy: y + tier.h / 2, cz: 0, w: tier.w, h: tier.h, d: tier.w };
    y += tier.h;
    return box;
  });
  const spireBase = y;
  const pickBox = weighted(boxes, (b) => b.w * b.h);
  return build(count, 11, (rng) => {
    const roll = rng();
    if (roll < 0.76) {
      const [p, n] = onBox(rng, pickBox(rng), { lines: 0.1, top: 0.7 });
      return shell(rng, p, n, 0.09);
    }
    if (roll < 0.86) {
      const b = pickBox(rng);
      const sx = rng() < 0.5 ? -1 : 1;
      const sz = rng() < 0.5 ? -1 : 1;
      return fuzz(rng, [b.cx + (sx * b.w) / 2, b.cy + (rng() - 0.5) * b.h, b.cz + (sz * b.w) / 2], 0.04);
    }
    if (roll < 0.92) return fuzz(rng, [0, spireBase + rng() * 0.85, 0], 0.022);
    const angle = rng() * TAU;
    const radius = 1.05 + Math.sqrt(rng()) * 1.5;
    return [Math.cos(angle) * radius, -2.4 + gauss(rng) * 0.01, Math.sin(angle) * radius, 0, 0.55, 0];
  });
}

/* 02 Construction Partnerships: a concrete frame under construction beside a tower crane. */
function frame(count) {
  const step = 0.85;
  const grid = [-1.5, -0.5, 0.5, 1.5].map((n) => n * step);
  const storey = 0.7;
  const base = -1.8;
  const level = (k) => base + k * storey;
  const shift = -0.95;
  const P = (x, y, z) => [x + shift, y, z];
  const segments = [];
  const add = (a, b, r) => segments.push([a, b, r]);
  grid.forEach((x, xi) => grid.forEach((z, zi) => {
    const storeys = 4 + ((xi * 3 + zi * 5) % 3 === 0 ? 1 : 0);
    add(P(x, level(0), z), P(x, level(storeys), z), 0.045);
  }));
  for (let k = 0; k <= 4; k++) {
    const limit = k === 4 ? 2 : 3;
    grid.forEach((x, xi) => {
      grid.forEach((z, zi) => {
        if (zi < 3 && (k < 4 || xi <= limit - 1)) add(P(x, level(k), z), P(x, level(k), grid[zi + 1]), 0.032);
        if (xi < 3 && (k < 4 || xi < limit)) add(P(x, level(k), z), P(grid[xi + 1], level(k), z), 0.032);
      });
    });
  }
  for (let k = 0; k < 3; k++) {
    for (let xi = 0; xi < 3; xi++) add(P(grid[xi], level(k), grid[0]), P(grid[xi + 1], level(k + 1), grid[0]), 0.02);
  }
  const mastX = 2.15;
  const mastZ = grid[0];
  const top = 2.5;
  add(P(mastX, base, mastZ), P(mastX, top, mastZ), 0.035);
  add(P(mastX + 0.16, base, mastZ), P(mastX + 0.16, top, mastZ), 0.035);
  for (let y = base; y < top - 0.2; y += 0.34) add(P(mastX, y, mastZ), P(mastX + 0.16, y + 0.34, mastZ), 0.016);
  add(P(-1.1, top, mastZ), P(2.7, top, mastZ), 0.04);
  add(P(-1.1, top + 0.14, mastZ), P(mastX + 0.08, top + 0.55, mastZ), 0.016);
  add(P(2.7, top, mastZ), P(mastX + 0.08, top + 0.55, mastZ), 0.016);
  add(P(0.3, top, mastZ), P(0.3, 1.5, mastZ), 0.012);
  const pickSegment = weighted(segments, segmentLength);
  const slabs = [0, 1, 2, 3].map((k) => ({ cx: shift, cy: level(k) + 0.02, cz: 0, w: grid[3] - grid[0], d: grid[3] - grid[0] }));
  const pickSlab = weighted(slabs, () => 1);
  return build(count, 23, (rng) => {
    if (rng() < 0.86) {
      const segment = pickSegment(rng);
      return fuzz(rng, along(rng, segment), segment[2]);
    }
    const s = pickSlab(rng);
    return [s.cx + (rng() - 0.5) * s.w, s.cy + gauss(rng) * 0.015, s.cz + (rng() - 0.5) * s.d, 0, rng() < 0.7 ? 0.7 : -0.5, 0];
  });
}

/* 03 Business Development: a sphere of connected nodes that grow outward from a few hubs. */
function network(count) {
  const rng0 = mulberry(37);
  const radius = 1.8;
  const nodes = [];
  const total = 38;
  for (let i = 0; i < total; i++) {
    const y = 1 - (i / (total - 1)) * 2;
    const ring = Math.sqrt(1 - y * y);
    const angle = i * Math.PI * (3 - Math.sqrt(5)) + rng0() * 0.5;
    const r = radius * (0.85 + rng0() * 0.3);
    nodes.push({ p: [Math.cos(angle) * ring * r, y * r, Math.sin(angle) * ring * r], hub: i % 7 === 0 });
  }
  const edges = [];
  const seen = new Set();
  nodes.forEach((node, i) => {
    nodes
      .map((other, j) => ({ j, d: Math.hypot(...node.p.map((v, k) => v - other.p[k])) }))
      .filter(({ j }) => j !== i)
      .sort((a, b) => a.d - b.d)
      .slice(0, node.hub ? 4 : 2)
      .forEach(({ j }) => {
        const key = i < j ? `${i}-${j}` : `${j}-${i}`;
        if (!seen.has(key)) { seen.add(key); edges.push([node.p, nodes[j].p]); }
      });
  });
  const pickEdge = weighted(edges, segmentLength);
  return build(count, 41, (rng) => {
    const roll = rng();
    if (roll < 0.46) {
      const [a, b] = pickEdge(rng);
      const t = rng();
      const lift = 1 + 0.1 * Math.sin(Math.PI * t);
      return fuzz(rng, [(a[0] + (b[0] - a[0]) * t) * lift, (a[1] + (b[1] - a[1]) * t) * lift, (a[2] + (b[2] - a[2]) * t) * lift], 0.03);
    }
    if (roll < 0.8) {
      const node = nodes[Math.floor(rng() * nodes.length)];
      const size = node.hub ? 0.2 : 0.1;
      const r = size * Math.cbrt(rng());
      const d = unit(rng);
      const ex = 0.4 + 0.6 * (r / size);
      return [node.p[0] + d[0] * r, node.p[1] + d[1] * r, node.p[2] + d[2] * r, d[0] * ex, d[1] * ex, d[2] * ex];
    }
    if (roll < 0.9) {
      const angle = rng() * TAU;
      return fuzz(rng, [Math.cos(angle) * radius * 1.22, Math.sin(angle) * radius * 0.35, Math.sin(angle) * radius * 1.22], 0.028);
    }
    const d = unit(rng);
    return [d[0] * radius, d[1] * radius, d[2] * radius, d[0] * 0.5, d[1] * 0.5, d[2] * 0.5];
  });
}

/* 04 Building Materials: a running-bond brick wall being laid, with a pallet of bricks beside it. */
function bricks(count) {
  const length = 0.62;
  const height = 0.2;
  const thick = 0.34;
  const gap = 0.025;
  const courses = 13;
  const list = [];
  const wallStart = -2.1;
  for (let row = 0; row < courses; row++) {
    const left = wallStart + row * 0.1;
    const right = 0.6 - Math.max(0, row - 8) * 0.3;
    const offset = row % 2 ? length / 2 : 0;
    for (let x = left - offset; x < right; x += length) {
      const x0 = Math.max(x, left);
      const x1 = Math.min(x + length - gap, right);
      if (x1 - x0 > 0.12) list.push({ cx: (x0 + x1) / 2, cy: -1.35 + row * height + height / 2, cz: 0, w: x1 - x0, h: height - gap, d: thick });
    }
  }
  for (let layer = 0; layer < 4; layer++) {
    for (let col = 0; col < 3; col++) {
      for (let depth = 0; depth < 2; depth++) list.push({ cx: 1.2 + col * (length / 1.5), cy: -1.35 + layer * height + height / 2, cz: 0.75 + depth * (thick + 0.03), w: length / 1.5 - gap, h: height - gap, d: thick });
    }
  }
  const pick = weighted(list, (b) => b.w * b.h + b.w * b.d * 0.4 + b.h * b.d * 0.3);
  return build(count, 59, (rng) => {
    if (rng() < 0.03) return [(rng() - 0.5) * 4.5, -1.5 + gauss(rng) * 0.01, (rng() - 0.3) * 1.9, 0, 0.5, 0];
    const box = pick(rng);
    if (rng() < 0.5) {
      const t = rng() - 0.5;
      const z = box.cz + box.d / 2;
      let p;
      switch (Math.floor(rng() * 4)) {
        case 0: p = [box.cx + t * box.w, box.cy - box.h / 2, z]; break;
        case 1: p = [box.cx + t * box.w, box.cy + box.h / 2, z]; break;
        case 2: p = [box.cx - box.w / 2, box.cy + t * box.h, z]; break;
        default: p = [box.cx + box.w / 2, box.cy + t * box.h, z];
      }
      return fuzz(rng, p, 0.022);
    }
    const [p, n] = onBox(rng, box, { front: 1.4, top: 0.7 });
    return shell(rng, p, n, 0.06);
  });
}

/* 05 Start: orbits around a rising axis that ends in one bright apex, the point of the zenith. */
function zenith(count) {
  const base = -1.7;
  const apex = 2.0;
  const radii = [0.7, 1.2, 1.7, 2.2];
  return build(count, 73, (rng) => {
    const roll = rng();
    if (roll < 0.38) {
      const r = radii[Math.floor(rng() * radii.length)];
      const angle = rng() * TAU;
      return fuzz(rng, [Math.cos(angle) * r, base, Math.sin(angle) * r], 0.026);
    }
    if (roll < 0.56) return fuzz(rng, [0, base + rng() * (apex - base), 0], 0.03);
    if (roll < 0.68) {
      const spoke = Math.floor(rng() * 12) * (TAU / 12);
      const r = radii[0] + rng() * (radii[3] - radii[0]);
      return fuzz(rng, [Math.cos(spoke) * r, base, Math.sin(spoke) * r], 0.014);
    }
    if (roll < 0.88) {
      const meridian = Math.floor(rng() * 8) * (TAU / 8);
      const t = rng();
      const r = radii[3] * (1 - t);
      return fuzz(rng, [Math.cos(meridian) * r, base + (apex - base) * (1 - Math.pow(1 - t, 1.8)), Math.sin(meridian) * r], 0.02);
    }
    if (roll < 0.97) {
      const d = unit(rng);
      const r = 0.16 * Math.cbrt(rng());
      return [d[0] * r, apex + d[1] * r, d[2] * r, d[0], d[1], d[2]];
    }
    const angle = rng() * TAU;
    const radius = 0.4 + Math.sqrt(rng()) * 1.9;
    return [Math.cos(angle) * radius, base + gauss(rng) * 0.01, Math.sin(angle) * radius, 0, 0.5, 0];
  });
}

const shapeBuilders = [tower, frame, network, bricks, zenith];

/* ---------- WebGL setup ---------- */

let renderer;
try {
  renderer = new WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: 'high-performance' });
} catch {
  root.classList.add('no-webgl');
}

const pointer = { x: 0, y: 0, sx: 0, sy: 0 };

function start() {
  const lowPower = narrowQuery.matches || (navigator.hardwareConcurrency ?? 8) <= 4;
  const count = narrowQuery.matches ? 5000 : lowPower ? 12000 : 36000;
  const starCount = narrowQuery.matches ? 400 : lowPower ? 700 : 1500;

  const scene = new Scene();
  const camera = new PerspectiveCamera(38, 1, 0.1, 60);
  const BASE_Z = 7.6;
  camera.position.set(0, 0.9, BASE_Z);
  camera.lookAt(0, 0, 0);
  const group = new Group();
  scene.add(group);

  const shapes = shapeBuilders.map((make) => make(count));
  const rand = new Float32Array(count * 4);
  const rng = mulberry(7);
  for (let i = 0; i < count * 4; i++) rand[i] = rng();

  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(shapes[0].positions, 3));
  geometry.setAttribute('normal', new BufferAttribute(shapes[0].normals, 3));
  for (let k = 1; k < shapes.length; k++) {
    geometry.setAttribute(`s${k}`, new BufferAttribute(shapes[k].positions, 3));
    geometry.setAttribute(`n${k}`, new BufferAttribute(shapes[k].normals, 3));
  }
  geometry.setAttribute('aRand', new BufferAttribute(rand, 4));

  const dpr = Math.min(devicePixelRatio || 1, lowPower ? 1.5 : 2);
  const uniforms = {
    uFrom: { value: 0 }, uTo: { value: 0 }, uF: { value: 0 }, uTime: { value: 0 }, uMotion: { value: 1 }, uSize: { value: 1.8 }, uDpr: { value: dpr }, uIntro: { value: 1 }, uLeave: { value: 0 },
    uCursor: { value: [0, 0] }, uPull: { value: 0 }, uRadius: { value: 1.5 }, uPush: { value: 0.2 },
    uWarm: { value: [0.96, 0.55, 0.09] }, uCool: { value: [0.25, 0.54, 0.87] }, uSand: { value: [1.0, 0.93, 0.8] },
  };
  const material = new ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    vertexShader: `
      attribute vec3 s1; attribute vec3 s2; attribute vec3 s3; attribute vec3 s4;
      attribute vec3 n1; attribute vec3 n2; attribute vec3 n3; attribute vec3 n4;
      attribute vec4 aRand;
      uniform float uFrom; uniform float uTo; uniform float uF; uniform float uTime; uniform float uMotion; uniform float uSize; uniform float uDpr; uniform float uIntro; uniform float uLeave;
      uniform vec3 uWarm; uniform vec3 uCool; uniform vec3 uSand;
      uniform vec2 uCursor; uniform float uPull; uniform float uRadius; uniform float uPush;
      varying vec3 vColor; varying float vAlpha;
      float sel(float k, float i) { return 1.0 - step(0.5, abs(k - i)); }
      vec3 pickP(float k) { return position * sel(k, 0.0) + s1 * sel(k, 1.0) + s2 * sel(k, 2.0) + s3 * sel(k, 3.0) + s4 * sel(k, 4.0); }
      vec3 pickN(float k) { return normal * sel(k, 0.0) + n1 * sel(k, 1.0) + n2 * sel(k, 2.0) + n3 * sel(k, 3.0) + n4 * sel(k, 4.0); }
      float hash(float x) { return fract(sin(x * 127.1) * 43758.5453); }
      float h3(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      float vnoise(vec3 x) {
        vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y),
                   mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z);
      }
      void main() {
        /* One direct change from one form to another, whatever their distance apart. */
        float i = uFrom;
        float f = uF;
        float j = uTo;
        float fp = smoothstep(aRand.x * 0.2, 0.8 + aRand.x * 0.2, f);
        vec3 p = mix(pickP(i), pickP(j), fp);
        vec3 nn = mix(pickN(i), pickN(j), fp);

        /* Between forms the cloud disperses across the screen, then gathers again. */
        float scatter = max(pow(sin(fp * 3.14159), 1.3) * uMotion, uLeave);
        vec3 dust = (vec3(hash(aRand.w * 91.3 + aRand.x * 17.0), hash(aRand.w * 53.7 + aRand.y * 29.0 + 1.3), hash(aRand.w * 37.1 + aRand.z * 41.0 + 2.1)) - 0.5) * vec3(15.0, 8.5, 6.0);
        dust += 0.45 * vec3(sin(uTime * 0.23 + aRand.w * 40.0), cos(uTime * 0.19 + aRand.w * 31.0), sin(uTime * 0.17 + aRand.w * 23.0));
        p = mix(p, dust, scatter);
        p.z += uLeave * 2.5;
        p += 0.012 * uMotion * vec3(sin(uTime * 0.7 + aRand.w * 6.28), cos(uTime * 0.6 + aRand.w * 17.0), sin(uTime * 0.5 + aRand.w * 9.0));

        /* Pointer reaction, as in the reference: within a radius of the cursor, particles are pushed out of the surface
           (toward the camera at the centre, outward at the rim) and swell in size. */
        vec4 wp = modelMatrix * vec4(p, 1.0);
        vec2 diff = wp.xy - uCursor;
        float near = (1.0 - smoothstep(0.0, uRadius, length(diff))) * uPull;
        wp.xyz += normalize(vec3(diff, uRadius * 0.25)) * near * uPush * (0.55 + 0.9 * aRand.z) * (1.0 + 2.0 * scatter);

        /* Colour comes from a slow noise field that drifts through the volume, from blue to orange, with a soft key light on top. */
        float pct = vnoise((wp.xyz + vec3(uTime * 0.3, uTime * 0.15, 0.0)) * 0.85) * 2.0 - 0.5;
        vec3 hue = clamp(mix(uCool, uWarm, pct), 0.0, 1.6);
        float exposure = clamp(length(nn), 0.0, 1.0);
        vec3 N = normalize(normalMatrix * (nn / max(exposure, 0.001)));
        float key = max(dot(N, normalize(vec3(-0.55, 0.65, 0.55))), 0.0);
        float rim = max(dot(N, normalize(vec3(0.75, -0.45, 0.25))), 0.0);
        float facing = smoothstep(-0.35, 0.45, N.z);
        vec3 col = hue * (0.5 + 0.75 * key + 0.35 * rim) + uSand * pow(key, 12.0) * 0.5;
        col *= 1.6 * (0.45 + 0.55 * facing) * exposure * (0.7 + 0.6 * aRand.z);

        vec4 mv = viewMatrix * wp;
        gl_Position = projectionMatrix * mv;
        col *= 1.0 + near * 0.2;
        float glow = clamp(length(col), 0.0, 1.5);
        gl_PointSize = (uSize * uDpr * (0.55 + aRand.y * 0.7 + glow * 0.45) + near * uDpr * 7.0) * (7.6 / -mv.z);
        float twinkle = 0.8 + 0.2 * sin(uTime * 1.7 + aRand.w * 60.0);
        vAlpha = clamp(0.38 + glow * 0.8, 0.0, 1.0) * (1.0 - 0.3 * scatter) * mix(1.0, twinkle, uMotion) * (1.0 - uIntro) * (1.0 - smoothstep(0.3, 1.0, uLeave));
        vColor = col;
      }`,
    fragmentShader: `
      varying vec3 vColor; varying float vAlpha;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        if (d > 0.5) discard;
        float soft = smoothstep(0.5, 0.0, d);
        gl_FragColor = vec4(vColor, soft * soft * 1.6 * vAlpha);
      }`,
  });
  group.add(new Points(geometry, material));

  /* Background stars: warm, cool, and white specks that twinkle and shift slightly with the pointer. */
  const starGeometry = new BufferGeometry();
  const stars = new Float32Array(starCount * 3);
  const starAttr = new Float32Array(starCount * 2);
  const starRng = mulberry(101);
  for (let i = 0; i < starCount; i++) {
    stars[i * 3] = (starRng() - 0.5) * 26;
    stars[i * 3 + 1] = (starRng() - 0.5) * 15;
    stars[i * 3 + 2] = -3 - starRng() * 11;
    starAttr[i * 2] = starRng();
    starAttr[i * 2 + 1] = starRng();
  }
  starGeometry.setAttribute('position', new BufferAttribute(stars, 3));
  starGeometry.setAttribute('aStar', new BufferAttribute(starAttr, 2));
  const starMaterial = new ShaderMaterial({
    uniforms: { uDpr: uniforms.uDpr, uTime: uniforms.uTime },
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    vertexShader: `
      attribute vec2 aStar; uniform float uDpr; uniform float uTime; varying vec3 vColor; varying float vAlpha;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = (1.0 + aStar.y * 1.6) * uDpr;
        vec3 tint = aStar.x < 0.14 ? vec3(1.0, 0.7, 0.3) : (aStar.x < 0.28 ? vec3(0.45, 0.7, 1.0) : vec3(0.9, 0.88, 0.82));
        vColor = tint;
        vAlpha = (0.25 + 0.4 * aStar.y) * (0.75 + 0.25 * sin(uTime * (0.8 + aStar.y * 2.0) + aStar.x * 90.0));
      }`,
    fragmentShader: 'varying vec3 vColor; varying float vAlpha; void main() { gl_FragColor = vec4(vColor, vAlpha); }',
  });
  const starPoints = new Points(starGeometry, starMaterial);
  scene.add(starPoints);

  /* ----- Layout: the form sits beside the copy on wide screens and above it on narrow ones. ----- */
  const placements = scenes.map((el) => (el.dataset.copy === 'left' ? 1 : -1)); /* flipped for right-to-left pages, where the copy sits on the other side */
  const view = { x: [], y: [], scale: [] };
  function layout() {
    const width = innerWidth;
    const height = innerHeight;
    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    const visibleHeight = 2 * Math.tan((camera.fov * Math.PI) / 360) * BASE_Z;
    const visibleWidth = visibleHeight * camera.aspect;
    scenes.forEach((el, k) => {
      if (narrowQuery.matches) {
        const top = 84;
        const bottom = Math.max(top + 210, el.querySelector('.copy').offsetTop - 34);
        view.x[k] = 0;
        view.y[k] = (0.5 - (top + bottom) / 2 / height) * visibleHeight;
        view.scale[k] = Math.max(0.3, Math.min(0.72, (visibleWidth * 0.9) / 5.6, (((bottom - top) / height) * visibleHeight) / 5.2));
      } else {
        view.x[k] = placements[k] * (root.dir === 'rtl' ? -1 : 1) * visibleWidth * 0.2;
        view.y[k] = 0;
        view.scale[k] = Math.min(1.0, (visibleWidth * 0.46) / 5.6, visibleHeight / 5.6);
      }
    });
    tops = scenes.map((el) => el.offsetTop);
    uniforms.uSize.value = (narrowQuery.matches ? 3.1 : lowPower ? 2.5 : 2.3) * Math.max(0.8, Math.min(1.3, height / 900));
  }

  /* ----- Pointer: the whole form leans slowly toward the cursor, and particles near the cursor are pulled toward it. ----- */
  let pullTarget = 0;
  const pullPoint = { x: 0, y: 0 };
  addEventListener('pointermove', (event) => {
    pointer.x = (event.clientX / innerWidth - 0.5) * 2;
    pointer.y = (event.clientY / innerHeight - 0.5) * 2;
    if (event.pointerType !== 'mouse') return;
    if (pullTarget === 0) { pullPoint.x = pointer.x; pullPoint.y = pointer.y; }
    pullTarget = 1;
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { pullTarget = 0; });
  addEventListener('blur', () => { pullTarget = 0; });
  const ray = new Vector3();

  /* ----- Render ----- */
  let paused = reducedQuery.matches;
  let time = 0;
  let previous = performance.now();
  let frame = 0;

  const smooth = (v) => v * v * (3 - 2 * v);
  const restAngle = [-0.5, -0.45, 0, -0.35, 0];
  function renderFrame(dt) {
    /* The form changes at its own pace and goes straight from the form it is on to the chosen one, even across several
       chapters, so a quick flick of the thumb or a jump to the top never makes it wander through the forms in between. */
    const settle = (k) => { shapeA = k; shapeB = k; progress = 0; velocity = 0; };
    if (paused) {
      settle(Math.round(target));
    } else {
      if (goal !== shapeB) {
        if (shapeA === shapeB) shapeB = goal;
        else if (goal === shapeA) { shapeA = shapeB; shapeB = goal; progress = 1 - progress; }
        else if (progress < 0.5) shapeB = goal;
        else { shapeA = shapeB; shapeB = goal; progress = 1 - progress; }
      }
      if (shapeA !== shapeB) {
        const cap = morphSeconds ? 0.93 / morphSeconds : MORPH_SPEED; /* during guided scrolling, take as long as the page does */
        const wanted = Math.min(cap, (1 - progress) * MORPH_RATE);
        velocity += (wanted - velocity) * (1 - Math.exp(-dt * 3));
        progress += velocity * dt;
        if (progress > 0.9995) settle(shapeB);
      }
    }
    if (!paused) time += dt;
    const index = shapeA;
    const next = shapeB;
    const f = smooth(progress);
    current = index + (next - index) * f;
    uniforms.uFrom.value = shapeA;
    uniforms.uTo.value = shapeB;
    uniforms.uF.value = progress;
    uniforms.uTime.value = time;
    uniforms.uMotion.value = paused ? 0 : 1;
    uniforms.uIntro.value = paused ? 0 : intro;
    uniforms.uLeave.value = leave;
    /* The reference eases its 3D cursor point at about 4 per second. The ray from the pointer meets the plane z = 0. */
    pullPoint.x += (pointer.x - pullPoint.x) * (1 - Math.exp(-dt * 4));
    pullPoint.y += (pointer.y - pullPoint.y) * (1 - Math.exp(-dt * 4));
    const wanted = paused || intro > 0.05 ? 0 : pullTarget;
    uniforms.uPull.value += (wanted - uniforms.uPull.value) * (1 - Math.exp(-dt * 4));
    camera.position.z = BASE_Z * (1 + (paused ? 0 : intro) * 3 - leave * 0.3);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
    ray.set(pullPoint.x, -pullPoint.y, 0.5).unproject(camera).sub(camera.position);
    const reach = -camera.position.z / ray.z;
    uniforms.uCursor.value[0] = camera.position.x + ray.x * reach;
    uniforms.uCursor.value[1] = camera.position.y + ray.y * reach;
    const visibleHeight = 2 * Math.tan((camera.fov * Math.PI) / 360) * BASE_Z;
    uniforms.uRadius.value = visibleHeight * (innerWidth < 700 ? 0.24 : 0.29);
    uniforms.uPush.value = visibleHeight * 0.036;
    const mixView = (list) => list[index] + (list[next] - list[index]) * f;
    group.position.set(mixView(view.x), mixView(view.y), 0);
    group.scale.setScalar(mixView(view.scale));
    pointer.sx += (pointer.x - pointer.sx) * (1 - Math.exp(-dt * POINTER_RATE));
    pointer.sy += (pointer.y - pointer.sy) * (1 - Math.exp(-dt * POINTER_RATE));
    const rest = restAngle[index] + (restAngle[next] - restAngle[index]) * f;
    group.rotation.y = paused ? rest : rest + Math.sin(time * 0.52) * 0.4 + Math.sin(time * 0.21) * 0.15 + pointer.sx * POINTER_TILT.y * 2;
    group.rotation.x = paused ? 0 : Math.sin(time * 0.37 + 1.2) * 0.08 + pointer.sy * POINTER_TILT.x * 2;
    group.rotation.z = paused ? 0 : Math.sin(time * 0.29) * 0.05;
    starPoints.position.set(paused ? 0 : -pointer.sx * 0.3, paused ? 0 : -pointer.sy * 0.2 + current * 0.35, 0);
    starPoints.rotation.y = paused ? 0 : time * 0.008;
    renderer.render(scene, camera);
  }

  function loop(now) {
    const dt = Math.min(0.05, (now - previous) / 1000);
    previous = now;
    renderFrame(dt);
    frame = paused || document.hidden ? 0 : requestAnimationFrame(loop);
  }
  function wake() {
    if (!frame) { previous = performance.now(); frame = requestAnimationFrame(loop); }
  }
  function setPaused(value) {
    paused = value;
    motionButton.setAttribute('aria-pressed', String(value));
    motionLabel.textContent = value ? (motionButton.dataset.labelPlay || 'Play motion') : (motionButton.dataset.labelPause || 'Pause motion');
    motionButton.title = motionLabel.textContent;
    if (value) { cancelAnimationFrame(frame); frame = 0; renderFrame(0); } else wake();
  }

  motionButton.hidden = false;
  motionButton.addEventListener('click', () => setPaused(!paused));
  reducedQuery.addEventListener('change', (event) => setPaused(event.matches));
  document.addEventListener('visibilitychange', () => { if (!document.hidden && !paused) wake(); });

  onScroll = () => { if (paused) renderFrame(0); else wake(); };
  addEventListener('resize', () => { layout(); updateTarget(); renderFrame(0); });
  layout();
  document.fonts?.ready.then(() => { layout(); updateTarget(); renderFrame(0); });
  updateTarget();
  goal = Math.round(target);
  shapeA = goal;
  shapeB = goal;
  progress = 0;
  current = goal;
  setPaused(paused);
  if (!paused) wake();
  root.classList.add('webgl');
}

/* ---------- Scroll state: the form morphs continuously in the last viewport before each boundary. ---------- */

function updateTarget() {
  const y = scrollY;
  const h = innerHeight;
  let t = 0;
  for (let k = 0; k < last; k++) t += Math.min(1, Math.max(0, (y - (tops[k + 1] - h)) / h));
  if (y >= document.documentElement.scrollHeight - h - 2) t = last;
  target = t;
  if (!guided && Math.abs(t - goal) > 0.6) goal = Math.round(t); /* switch chapters once the scroll is well past the halfway point */
  let active = 0;
  tops.forEach((top, k) => { if (top <= y + h * 0.5) active = k; });
  setActive(active);
}

function setActive(index) {
  if (index === activeIndex) return;
  activeIndex = index;
  scenes.forEach((el, k) => { if (k === index) el.removeAttribute('data-inactive'); else el.setAttribute('data-inactive', ''); });
  chapterLinks.forEach((link, k) => { if (k === index) link.setAttribute('aria-current', 'location'); else link.removeAttribute('aria-current'); });
}

addEventListener('scroll', () => { updateTarget(); onScroll(); }, { passive: true });

/* ---------- Guided navigation: the first deliberate gesture moves to the adjacent chapter. ----------
   The text chapters stay aligned to the viewport. The particles head for the chosen chapter at their own limited speed. */

let tween = 0;
let goalTimer = 0;
let morphSeconds = 0; /* while the page is being guided to a chapter: how long the form should take to change */
let guided = false;
let lastWheel = 0;
let releasedAt = 0;
const easeInOut = (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);

function stopTween() {
  cancelAnimationFrame(tween);
  tween = 0;
  root.style.removeProperty('scroll-snap-type');
  guided = false;
  releasedAt = performance.now();
}

function scrollToY(y, duration) {
  cancelAnimationFrame(tween);
  const from = scrollY;
  if (quiet() || Math.abs(y - from) < 2) {
    window.scrollTo({ top: y, behavior: 'instant' });
    return;
  }
  root.style.setProperty('scroll-snap-type', 'none');
  const t0 = performance.now();
  guided = true;
  const step = (now) => {
    const p = Math.min(1, (now - t0) / duration);
    window.scrollTo({ top: from + (y - from) * easeInOut(p), behavior: 'instant' });
    if (p < 1) tween = requestAnimationFrame(step);
    else stopTween();
  };
  tween = requestAnimationFrame(step);
}

function nextChapter(down) {
  const el = scenes[activeIndex];
  if (!el) return null;
  const { top, bottom, height } = el.getBoundingClientRect();
  if (height > innerHeight + 2 && (down ? bottom > innerHeight + 2 : top < -2)) return null; /* keep normal scrolling inside tall chapters */
  return scenes[activeIndex + (down ? 1 : -1)] ?? null;
}

function navigate(section, focus = false) {
  if (focus) section.querySelector('h1, h2')?.focus({ preventScroll: true });
  const index = scenes.indexOf(section);
  const steps = Math.abs(index - activeIndex) || 1;
  const duration = Math.min(4200, TRANSITION_MS + (steps - 1) * 900);
  clearTimeout(goalTimer);
  if (index >= 0) {
    /* The form starts dispersing the moment the page starts to move and gathers again as the page arrives, so the particles
       and the titles travel together; a long jump still changes shape only once. */
    goal = index;
    morphSeconds = quiet() ? 0 : duration / 1000;
    goalTimer = setTimeout(() => { morphSeconds = 0; }, duration + 400);
  }
  scrollToY(section.offsetTop, duration);
}

addEventListener('wheel', (event) => {
  if (!event.cancelable || event.ctrlKey || event.shiftKey || !event.deltaY || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
  const now = performance.now();
  const rapid = now - lastWheel < 160;
  lastWheel = now;
  if (guided || now - releasedAt < 450) { event.preventDefault(); return; } /* swallow the rest of the gesture and its inertia */
  if (rapid) return;
  const section = nextChapter(event.deltaY > 0);
  if (!section) return;
  event.preventDefault();
  navigate(section);
}, { passive: false });

/* A swipe moves between chapters at the same unhurried pace as the links and the wheel, instead of the browser's quick native
   snap. The first move of a vertical swipe is claimed so the browser does not start scrolling; the swipe then triggers one
   guided change. Inside a tall chapter, or on the first and last chapter, the swipe scrolls normally. */
/* When every chapter fits the screen, the browser is told not to pan at all (pinch-zoom stays), so the page can only move
   through the guided change. Otherwise a phone's own scroll starts alongside ours and the page jumps back and forth. */
function touchMode() {
  const fits = !quiet() && scenes.every((scene) => scene.offsetHeight <= innerHeight + 2);
  document.documentElement.style.touchAction = fits ? 'pinch-zoom' : '';
}
touchMode();
addEventListener('resize', touchMode);
let swipe = null;
addEventListener('touchstart', (event) => {
  swipe = event.touches.length === 1 ? { x: event.touches[0].clientX, y: event.touches[0].clientY, claimed: false, done: false } : null;
}, { passive: true });
addEventListener('touchmove', (event) => {
  if (guided) { if (event.cancelable) event.preventDefault(); return; } /* ignore swipes while a change is under way */
  if (!swipe || quiet() || event.touches.length !== 1) return;
  const dx = event.touches[0].clientX - swipe.x;
  const dy = event.touches[0].clientY - swipe.y;
  if (!swipe.claimed) {
    if (Math.abs(dy) < 4 && Math.abs(dx) < 4) return;
    if (Math.abs(dx) > Math.abs(dy) || !nextChapter(dy < 0)) { swipe = null; return; }
    swipe.claimed = true;
  }
  if (event.cancelable) event.preventDefault();
  if (!swipe.done && Math.abs(dy) > 28) {
    swipe.done = true;
    const section = nextChapter(dy < 0);
    if (section) navigate(section);
  }
}, { passive: false });
addEventListener('touchend', () => { swipe = null; }, { passive: true });
addEventListener('touchcancel', () => { swipe = null; }, { passive: true });

addEventListener('keydown', (event) => {
  if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.target.closest?.('input, select, textarea, [contenteditable]')) return;
  if (event.key !== 'PageDown' && event.key !== 'PageUp') return;
  if (guided) { event.preventDefault(); return; }
  const section = nextChapter(event.key === 'PageDown');
  if (!section) return;
  event.preventDefault();
  navigate(section, true);
});

/* In-page links move focus to the chapter heading so keyboard and screen reader users land with the content. */
document.querySelectorAll('a[href^="#"]:not([data-draft])').forEach((link) => link.addEventListener('click', (event) => {
  const section = document.getElementById(link.hash.slice(1))?.closest('.scene');
  if (!section) return;
  event.preventDefault();
  navigate(section, true);
  try { history.replaceState(null, '', link.getAttribute('href')); } catch { /* the preview frame may refuse */ }
}));

initCursor();
initMenu();

/* ---------- Preloader: a small letter-spaced counter whose characters drop away, then the camera pulls in. ---------- */

const loader = document.querySelector('#loader');
const language = document.querySelector('#language');
const inertTargets = [...document.querySelectorAll('.header, .chapters, main, .skip, .motion')];

function setInert(value) {
  inertTargets.forEach((el) => el.toggleAttribute('inert', value));
}

/* Opening sequence, timed after the reference (seconds after the counter finishes):
   0.0  letters of the counter dip and drop away one after another (back-in easing, 0.8 s each, 0.5 s stagger)
   0.5  the camera starts pulling in and the particles fade up (3 s, quartic ease-out)
   1.75 headline words rise out of their masks, 2.0 the rest of the hero copy, 1.75 the header */

const OUT_QUART = 'cubic-bezier(0.165, 0.84, 0.44, 1)';
const IN_BACK = 'cubic-bezier(0.6, -0.28, 0.735, 0.045)';

function splitWords(heading) {
  const words = [];
  [...heading.childNodes].forEach((node) => {
    if (node.nodeType === 3) {
      node.textContent.split(/(\s+)/).forEach((part) => {
        if (!part) return;
        if (/^\s+$/.test(part)) { node.parentNode.insertBefore(document.createTextNode(' '), node); return; }
        const mask = document.createElement('span');
        const word = document.createElement('span');
        mask.className = 'mask';
        word.className = 'word';
        word.textContent = part;
        mask.append(word);
        node.parentNode.insertBefore(mask, node);
        words.push(word);
      });
      node.remove();
    } else if (node.nodeType === 1) {
      const mask = document.createElement('span');
      mask.className = 'mask';
      node.parentNode.insertBefore(mask, node);
      mask.append(node);
      node.classList.add('word');
      words.push(node);
    }
  });
  return words;
}

function play(el, frames, options) {
  const animation = el.animate(frames, options);
  animation.finished.then(() => animation.cancel()).catch(() => {});
  return animation;
}

/* Entry timings in ms. A first visit gets the counter and a full opening; coming back within a session, or arriving from
   another page, skips the counter and uses the short one. */
const OPENING = {
  full: { dolly: 2300, words: 450, copy: 750, header: 450 },
  short: { dolly: 1500, words: 120, copy: 380, header: 120 },
};

function playOpening(t) {
  const hero = document.querySelector('#overview .copy');
  const heading = hero?.querySelector('h1');
  const header = document.querySelector('.header');
  const rise = (el, from, delay, duration) => play(el,
    [{ opacity: 0, transform: from }, { opacity: 1, transform: 'none' }],
    { duration, delay, easing: OUT_QUART, fill: 'both' },
  );
  if (heading) {
    splitWords(heading).forEach((word, i) => {
      play(word,
        [{ transform: 'translateY(110%) rotate(12deg)' }, { transform: 'none' }],
        { duration: 800, delay: t.words + i * 70, easing: OUT_QUART, fill: 'both' },
      );
    });
  }
  if (hero) [...hero.children].filter((el) => el !== heading).forEach((el, i) => rise(el, 'translateY(32px)', t.copy + i * 80, 650));
  if (header) rise(header, 'translateY(-40px)', t.header, 800);
}

let afterEntry = null; /* what to do once the page can be used, for keyboard visitors who just picked a language */
function finishLoading(t = OPENING.full) {
  root.classList.remove('loading');
  setInert(false);
  afterEntry?.();
  afterEntry = null;
  if (quiet() || !renderer) { intro = 0; return; }
  playOpening(t);
  const t0 = performance.now();
  const run = (now) => {
    if (guided || goal !== 0) { intro = 0; onScroll(); return; } /* the entrance gives way as soon as the visitor moves on */
    const p = Math.min(1, (now - t0) / t.dolly);
    intro = Math.pow(1 - p, 4);
    onScroll();
    if (p < 1) requestAnimationFrame(run);
    else intro = 0;
  };
  requestAnimationFrame(run);
}

function runLoader(note = '') {
  const word = loader.querySelector('.loader-word');
  const number = loader.querySelector('.loader-num');
  const minimum = 1500;
  const noteEl = document.querySelector('#loader-note');
  if (noteEl) noteEl.textContent = note;
  const t0 = performance.now();
  setInert(true);
  const fontsReady = Promise.race([document.fonts?.ready ?? Promise.resolve(), new Promise((resolve) => setTimeout(resolve, 2500))]);
  const tick = (now) => {
    const p = Math.min(1, (now - t0) / minimum);
    number.textContent = `${Math.round(100 * (1 - Math.pow(1 - p, 2.2)))}%`;
    if (p < 1) { requestAnimationFrame(tick); return; }
    fontsReady.then(() => setTimeout(() => {
      /* Each character becomes its own piece, then they leave in order. */
      const chars = [];
      [word, number].forEach((part) => {
        const text = part.textContent;
        part.textContent = '';
        [...text].forEach((char) => {
          const span = document.createElement('span');
          span.className = 'loader-char';
          span.textContent = char;
          part.append(span);
          chars.push(span);
        });
      });
      chars.forEach((char, i) => char.animate(
        [{ transform: 'translateY(0)', opacity: 1 }, { transform: 'translateY(200px)', opacity: 0 }],
        { duration: 600, delay: (i * 260) / (chars.length - 1), easing: IN_BACK, fill: 'forwards' },
      ));
      loader.classList.add('done');
      if (noteEl) noteEl.style.opacity = '0';
      setTimeout(finishLoading, 320);
    }, 100));
  };
  requestAnimationFrame(tick);
}

/* Leaving for another page: the form dissolves into dust, the camera rushes forward, and the copy fades. */
function startLeave(duration) {
  if (!renderer) return;
  const t0 = performance.now();
  const run = (now) => {
    const p = Math.min(1, (now - t0) / duration);
    leave = p * p * (3 - 2 * p);
    onScroll();
    if (p < 1) requestAnimationFrame(run);
  };
  requestAnimationFrame(run);
}
/* The menu's Language item reopens the picker in place, with no page load. This listener has to come before the page-link
   one below, which leaves links that are already handled alone. */
const languageToast = document.querySelector('#lang-toast');
let toastTimer = 0;
let reopening = false;
const languageNote = (chosen) => (chosen.code === 'en' ? '' : `Homepage in ${chosen.english}. Other pages are in English for now.`);
async function reopenLanguage() {
  if (reopening || !language) return;
  reopening = true;
  setInert(true);
  const chosen = await chooseLanguage(language, { still: quiet(), onPick: (picked) => applyLocale(picked.code) });
  setInert(false);
  reopening = false;
  if (chosen.viaKeyboard) document.querySelector('.menu-toggle')?.focus({ preventScroll: true }); /* back to a visible control */
  if (languageToast) {
    languageToast.textContent = languageNote(chosen) || `${chosen.name} selected.`;
    languageToast.dataset.show = '';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { delete languageToast.dataset.show; }, 3200);
  }
}
document.addEventListener('click', (event) => {
  const link = event.target.closest?.('a[href="/?language"]');
  if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  reopenLanguage();
});
interceptPageLinks('home', startLeave);
const arrivedFromPage = takeArrival() !== null;

/* Section state and links work with or without WebGL. */
tops = scenes.map((scene) => scene.offsetTop);
addEventListener('resize', () => { tops = scenes.map((scene) => scene.offsetTop); updateTarget(); });
if (renderer) start();
else updateTarget();
const destination = document.getElementById(location.hash.slice(1));
const toChapter = Boolean(destination?.matches('.scene'));
if (toChapter) destination.scrollIntoView({ behavior: 'instant', block: 'start' });

/* Entry: the language screen first (once, or when asked for), then the counter, then the opening. Arriving from another page
   of the site, or from a link to a chapter, goes straight to the short opening. */
const wantsLanguage = Boolean(language) && (new URLSearchParams(location.search).has('language') || !storedLanguage());

function hideLoader() {
  if (loader) loader.hidden = true;
  root.classList.remove('loading');
}

async function enter() {
  let note = '';
  let viaKeyboard = false;
  if (wantsLanguage) {
    setInert(true);
    const chosen = await chooseLanguage(language, { still: quiet(), onPick: (picked) => applyLocale(picked.code) });
    if (location.search) history.replaceState(null, '', location.pathname + location.hash);
    note = languageNote(chosen);
    viaKeyboard = chosen.viaKeyboard;
  } else {
    await applyLocale(storedLanguage()?.code ?? 'en'); /* before anything shows, so the English never flashes */
  }
  if (viaKeyboard) afterEntry = () => document.querySelector('#overview-title')?.focus({ preventScroll: true });
  if (!loader || quiet() || !renderer) {
    hideLoader();
    setInert(false);
    afterEntry?.();
    afterEntry = null;
    intro = 0;
  } else if (!wantsLanguage && (arrivedFromPage || toChapter)) {
    hideLoader();
    finishLoading(OPENING.short);
  } else {
    runLoader(note);
  }
}
enter();
