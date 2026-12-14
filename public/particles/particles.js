import { WebGLRenderer, Scene, PerspectiveCamera, BufferGeometry, BufferAttribute, Points, ShaderMaterial, AdditiveBlending, Group } from '/vendor/three/three.js';

const root = document.documentElement;
const scenes = [...document.querySelectorAll('.scene')];
const chapterLinks = [...document.querySelectorAll('.chapters a')];
const canvas = document.querySelector('#particles');
const motionButton = document.querySelector('#motion');
const motionLabel = document.querySelector('#motion-label');
const reducedQuery = matchMedia('(prefers-reduced-motion: reduce)');
const narrowQuery = matchMedia('(max-width: 900px)');
const last = scenes.length - 1;

let tops = [];
let target = 0;
let current = 0;
let activeIndex = -1;
let onScroll = () => {};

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
    const target = rng() * total;
    let low = 0;
    let high = cumulative.length - 1;
    while (low < high) {
      const mid = (low + high) >> 1;
      if (cumulative[mid] < target) low = mid + 1;
      else high = mid;
    }
    return items[low];
  };
}

const segmentLength = ([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
function onSegment(rng, [a, b], jitter = 0.012) {
  const t = rng();
  return [a[0] + (b[0] - a[0]) * t + gauss(rng) * jitter, a[1] + (b[1] - a[1]) * t + gauss(rng) * jitter, a[2] + (b[2] - a[2]) * t + gauss(rng) * jitter];
}

/* A point on the visible surface of a box. Faces are chosen by area; floors snap to horizontal lines when asked. */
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
    case 'z': return [cx + u * w, y, cz + d / 2];
    case '-z': return [cx + u * w, y, cz - d / 2];
    case 'x': return [cx + w / 2, y, cz + u * d];
    case '-x': return [cx - w / 2, y, cz + u * d];
    default: return [cx + u * w, cy + h / 2, cz + v * d];
  }
}

function build(count, seed, sampler) {
  const rng = mulberry(seed);
  const data = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const p = sampler(rng, i);
    data[i * 3] = p[0];
    data[i * 3 + 1] = p[1];
    data[i * 3 + 2] = p[2];
  }
  return data;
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
    if (roll < 0.7) return onBox(rng, pickBox(rng), { lines: 0.1, top: 0.7 });
    if (roll < 0.8) {
      const b = pickBox(rng);
      const sx = rng() < 0.5 ? -1 : 1;
      const sz = rng() < 0.5 ? -1 : 1;
      return [b.cx + (sx * b.w) / 2, b.cy + (rng() - 0.5) * b.h, b.cz + (sz * b.w) / 2];
    }
    if (roll < 0.88) return [gauss(rng) * 0.012, spireBase + rng() * 0.85, gauss(rng) * 0.012];
    const angle = rng() * TAU;
    const radius = 1.05 + Math.sqrt(rng()) * 1.5;
    return [Math.cos(angle) * radius, -2.4 + gauss(rng) * 0.01, Math.sin(angle) * radius];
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
  grid.forEach((x, xi) => grid.forEach((z, zi) => {
    const storeys = 4 + ((xi * 3 + zi * 5) % 3 === 0 ? 1 : 0);
    segments.push([P(x, level(0), z), P(x, level(storeys), z)]);
  }));
  for (let k = 0; k <= 4; k++) {
    const limit = k === 4 ? 2 : 3;
    grid.forEach((x, xi) => {
      grid.forEach((z, zi) => {
        if (zi < 3 && (k < 4 || xi <= limit - 1)) segments.push([P(x, level(k), z), P(x, level(k), grid[zi + 1])]);
        if (xi < 3 && (k < 4 || xi < limit)) segments.push([P(x, level(k), z), P(grid[xi + 1], level(k), z)]);
      });
    });
  }
  for (let k = 0; k < 3; k++) {
    for (let xi = 0; xi < 3; xi++) segments.push([P(grid[xi], level(k), grid[0]), P(grid[xi + 1], level(k + 1), grid[0])]);
  }
  const mastX = 2.15;
  const mastZ = grid[0];
  const top = 2.5;
  segments.push([P(mastX, base, mastZ), P(mastX, top, mastZ)], [P(mastX + 0.16, base, mastZ), P(mastX + 0.16, top, mastZ)]);
  for (let y = base; y < top - 0.2; y += 0.34) segments.push([P(mastX, y, mastZ), P(mastX + 0.16, y + 0.34, mastZ)]);
  segments.push([P(-1.1, top, mastZ), P(2.7, top, mastZ)], [P(-1.1, top + 0.14, mastZ), P(mastX + 0.08, top + 0.55, mastZ)], [P(2.7, top, mastZ), P(mastX + 0.08, top + 0.55, mastZ)], [P(0.3, top, mastZ), P(0.3, 1.5, mastZ)]);
  const pickSegment = weighted(segments, segmentLength);
  const slabs = [0, 1, 2, 3].map((k) => ({ cx: shift, cy: level(k) + 0.02, cz: 0, w: grid[3] - grid[0], h: 0.04, d: grid[3] - grid[0] }));
  const pickSlab = weighted(slabs, () => 1);
  return build(count, 23, (rng) => {
    if (rng() < 0.84) return onSegment(rng, pickSegment(rng), 0.014);
    const s = pickSlab(rng);
    return [s.cx + (rng() - 0.5) * s.w, s.cy, s.cz + (rng() - 0.5) * s.d];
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
    if (roll < 0.52) {
      const [a, b] = pickEdge(rng);
      const t = rng();
      const p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
      const lift = 1 + 0.1 * Math.sin(Math.PI * t);
      return [p[0] * lift + gauss(rng) * 0.01, p[1] * lift + gauss(rng) * 0.01, p[2] * lift + gauss(rng) * 0.01];
    }
    if (roll < 0.82) {
      const node = nodes[Math.floor(rng() * nodes.length)];
      const spread = node.hub ? 0.15 : 0.075;
      return [node.p[0] + gauss(rng) * spread, node.p[1] + gauss(rng) * spread, node.p[2] + gauss(rng) * spread];
    }
    if (roll < 0.92) {
      const angle = rng() * TAU;
      return [Math.cos(angle) * radius * 1.22, Math.sin(angle) * radius * 0.35 + gauss(rng) * 0.01, Math.sin(angle) * radius * 1.22];
    }
    const u = rng() * 2 - 1;
    const angle = rng() * TAU;
    const ring = Math.sqrt(1 - u * u);
    return [Math.cos(angle) * ring * radius, u * radius, Math.sin(angle) * ring * radius];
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
  list.push({ cx: 0.05, cy: -1.5, cz: 0.2, w: 4.5, h: 0.03, d: 1.9 });
  const pick = weighted(list, (b) => b.w * b.h + b.w * b.d * 0.4 + b.h * b.d * 0.3);
  return build(count, 59, (rng) => {
    const box = pick(rng);
    if (box.h < 0.05) return [box.cx + (rng() - 0.5) * box.w, box.cy, box.cz + (rng() - 0.5) * box.d];
    if (rng() < 0.55) {
      const t = rng() - 0.5;
      const z = box.cz + box.d / 2;
      switch (Math.floor(rng() * 4)) {
        case 0: return [box.cx + t * box.w, box.cy - box.h / 2, z];
        case 1: return [box.cx + t * box.w, box.cy + box.h / 2, z];
        case 2: return [box.cx - box.w / 2, box.cy + t * box.h, z];
        default: return [box.cx + box.w / 2, box.cy + t * box.h, z];
      }
    }
    return onBox(rng, box, { front: 1.4, top: 0.7 });
  });
}

/* 05 Start: orbits around a rising axis that ends in a bright apex, the point of the zenith. */
function zenith(count) {
  const base = -1.7;
  const apex = 2.0;
  const radii = [0.7, 1.2, 1.7, 2.2];
  return build(count, 73, (rng) => {
    const roll = rng();
    if (roll < 0.4) {
      const r = radii[Math.floor(rng() * radii.length)];
      const angle = rng() * TAU;
      return [Math.cos(angle) * r, base + gauss(rng) * 0.012, Math.sin(angle) * r];
    }
    if (roll < 0.58) return [gauss(rng) * 0.012, base + rng() * (apex - base), gauss(rng) * 0.012];
    if (roll < 0.72) {
      const spoke = Math.floor(rng() * 12) * (TAU / 12);
      const r = radii[0] + rng() * (radii[3] - radii[0]);
      return [Math.cos(spoke) * r + gauss(rng) * 0.008, base, Math.sin(spoke) * r + gauss(rng) * 0.008];
    }
    if (roll < 0.9) {
      const meridian = Math.floor(rng() * 8) * (TAU / 8);
      const t = rng();
      const r = radii[3] * (1 - t);
      return [Math.cos(meridian) * r, base + (apex - base) * (1 - Math.pow(1 - t, 1.8)), Math.sin(meridian) * r];
    }
    return [gauss(rng) * 0.1, apex + gauss(rng) * 0.1, gauss(rng) * 0.1];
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

function start() {
  const lowPower = narrowQuery.matches || (navigator.hardwareConcurrency ?? 8) <= 4;
  const count = lowPower ? 11000 : 26000;
  const dustCount = lowPower ? 220 : 520;

  const scene = new Scene();
  const camera = new PerspectiveCamera(38, 1, 0.1, 60);
  camera.position.set(0, 0.9, 7.6);
  camera.lookAt(0, 0, 0);
  const group = new Group();
  scene.add(group);

  const shapes = shapeBuilders.map((make) => make(count));
  const rand = new Float32Array(count * 4);
  const rng = mulberry(7);
  for (let i = 0; i < count * 4; i++) rand[i] = rng();

  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(shapes[0], 3));
  for (let k = 1; k < shapes.length; k++) geometry.setAttribute(`s${k}`, new BufferAttribute(shapes[k], 3));
  geometry.setAttribute('aRand', new BufferAttribute(rand, 4));

  const dpr = Math.min(devicePixelRatio || 1, lowPower ? 1.5 : 2);
  const uniforms = {
    uT: { value: 0 }, uTime: { value: 0 }, uMotion: { value: 1 }, uSize: { value: lowPower ? 2.3 : 1.9 }, uDpr: { value: dpr },
    uSand: { value: [0.94, 0.9, 0.82] }, uCopper: { value: [0.89, 0.58, 0.38] }, uSteel: { value: [0.5, 0.66, 0.76] },
  };
  const material = new ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    vertexShader: `
      attribute vec3 s1; attribute vec3 s2; attribute vec3 s3; attribute vec3 s4; attribute vec4 aRand;
      uniform float uT; uniform float uTime; uniform float uMotion; uniform float uSize; uniform float uDpr;
      uniform vec3 uSand; uniform vec3 uCopper; uniform vec3 uSteel;
      varying float vAlpha; varying vec3 vColor;
      vec3 pick(float k) {
        return position * (1.0 - step(0.5, abs(k)))
          + s1 * (1.0 - step(0.5, abs(k - 1.0)))
          + s2 * (1.0 - step(0.5, abs(k - 2.0)))
          + s3 * (1.0 - step(0.5, abs(k - 3.0)))
          + s4 * (1.0 - step(0.5, abs(k - 4.0)));
      }
      void main() {
        float i = min(floor(uT + 0.0001), 4.0);
        float f = clamp(uT - i, 0.0, 1.0);
        float fp = smoothstep(aRand.x * 0.35, 0.65 + aRand.x * 0.35, f);
        vec3 p = mix(pick(i), pick(min(i + 1.0, 4.0)), fp);
        vec3 dir = normalize(vec3(sin(aRand.w * 91.7), cos(aRand.w * 53.3), sin(aRand.w * 37.1)) + 0.0001);
        p += dir * sin(fp * 3.14159) * uMotion * (0.5 + aRand.y * 1.2);
        p += 0.014 * uMotion * vec3(sin(uTime * 0.7 + aRand.w * 6.28), cos(uTime * 0.6 + aRand.w * 17.0), sin(uTime * 0.5 + aRand.w * 9.0));
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = uSize * uDpr * (0.55 + aRand.y * 0.9) * (7.6 / -mv.z);
        vColor = aRand.z < 0.54 ? uSand : (aRand.z < 0.87 ? uCopper : uSteel);
        vAlpha = 0.45 + aRand.y * 0.5;
      }`,
    fragmentShader: `
      varying float vAlpha; varying vec3 vColor;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        if (d > 0.5) discard;
        gl_FragColor = vec4(vColor, smoothstep(0.5, 0.05, d) * vAlpha);
      }`,
  });
  group.add(new Points(geometry, material));

  /* Background dust adds depth and slow parallax. */
  const dustGeometry = new BufferGeometry();
  const dust = new Float32Array(dustCount * 3);
  const dustRng = mulberry(101);
  for (let i = 0; i < dustCount; i++) {
    dust[i * 3] = (dustRng() - 0.5) * 24;
    dust[i * 3 + 1] = (dustRng() - 0.5) * 14;
    dust[i * 3 + 2] = -3 - dustRng() * 10;
  }
  dustGeometry.setAttribute('position', new BufferAttribute(dust, 3));
  const dustMaterial = new ShaderMaterial({
    uniforms: { uDpr: uniforms.uDpr },
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    vertexShader: 'uniform float uDpr; void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = 1.4 * uDpr; }',
    fragmentShader: 'void main() { gl_FragColor = vec4(0.85, 0.8, 0.72, 0.28); }',
  });
  const dustPoints = new Points(dustGeometry, dustMaterial);
  scene.add(dustPoints);

  /* ----- Layout: the form sits beside the copy on wide screens and above it on narrow ones. ----- */
  const placements = scenes.map((el) => (el.dataset.copy === 'left' ? 1 : -1));
  const view = { x: [], y: [], scale: [] };
  function layout() {
    const width = innerWidth;
    const height = innerHeight;
    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    const visibleHeight = 2 * Math.tan((camera.fov * Math.PI) / 360) * camera.position.z;
    const visibleWidth = visibleHeight * camera.aspect;
    scenes.forEach((el, k) => {
      if (narrowQuery.matches) {
        /* Fit the form into the space above this chapter's copy. */
        const top = 84;
        const bottom = Math.max(top + 210, el.querySelector('.copy').offsetTop - 34);
        view.x[k] = 0;
        view.y[k] = (0.5 - (top + bottom) / 2 / height) * visibleHeight;
        view.scale[k] = Math.max(0.3, Math.min(0.72, (visibleWidth * 0.9) / 5.6, (((bottom - top) / height) * visibleHeight) / 5.2));
      } else {
        view.x[k] = placements[k] * visibleWidth * 0.2;
        view.y[k] = 0;
        view.scale[k] = Math.min(0.8, (visibleWidth * 0.44) / 5.6, visibleHeight / 6.4);
      }
    });
    tops = scenes.map((el) => el.offsetTop);
    uniforms.uSize.value = (narrowQuery.matches || lowPower ? 2.3 : 1.9) * Math.max(0.8, Math.min(1.3, height / 900));
  }

  /* ----- Pointer parallax ----- */
  const pointer = { x: 0, y: 0, sx: 0, sy: 0 };
  addEventListener('pointermove', (event) => {
    pointer.x = (event.clientX / innerWidth - 0.5) * 2;
    pointer.y = (event.clientY / innerHeight - 0.5) * 2;
  }, { passive: true });

  /* ----- Render ----- */
  let paused = reducedQuery.matches;
  let time = 0;
  let previous = performance.now();
  let frame = 0;

  const smooth = (v) => v * v * (3 - 2 * v);
  const restAngle = [-0.5, -0.45, 0, -0.35, 0];
  function renderFrame(dt) {
    const effective = paused ? Math.round(target) : target;
    current = paused ? effective : current + (effective - current) * (1 - Math.exp(-dt * 7));
    if (Math.abs(current - effective) < 0.0005) current = effective;
    if (!paused) time += dt;
    const index = Math.min(Math.floor(current + 0.0001), last);
    const next = Math.min(index + 1, last);
    const f = smooth(Math.min(1, Math.max(0, current - index)));
    uniforms.uT.value = current;
    uniforms.uTime.value = time;
    uniforms.uMotion.value = paused ? 0 : 1;
    const mixView = (list) => list[index] + (list[next] - list[index]) * f;
    group.position.set(mixView(view.x), mixView(view.y), 0);
    group.scale.setScalar(mixView(view.scale));
    const rest = restAngle[index] + (restAngle[next] - restAngle[index]) * f;
    group.rotation.y = paused ? rest : rest + Math.sin(time * 0.35) * 0.28 + Math.sin(Math.PI * f) * 0.9;
    group.rotation.x = 0;
    pointer.sx += (pointer.x - pointer.sx) * 0.05;
    pointer.sy += (pointer.y - pointer.sy) * 0.05;
    camera.position.x = paused ? 0 : pointer.sx * 0.35;
    camera.position.y = 0.9 + (paused ? 0 : -pointer.sy * 0.2);
    camera.lookAt(0, 0, 0);
    dustPoints.position.y = (paused ? 0 : 1) * current * 0.35;
    dustPoints.rotation.y = paused ? 0 : time * 0.01;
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
    motionLabel.textContent = value ? 'Play motion' : 'Pause motion';
    if (value) { cancelAnimationFrame(frame); frame = 0; renderFrame(0); } else wake();
  }

  motionButton.hidden = false;
  motionButton.addEventListener('click', () => setPaused(!paused));
  reducedQuery.addEventListener('change', (event) => setPaused(event.matches));
  document.addEventListener('visibilitychange', () => { if (!document.hidden && !paused) wake(); });

  /* Scroll input feeds the shared state, then wakes the loop. */
  onScroll = () => { if (paused) { renderFrame(0); } else wake(); };
  addEventListener('resize', () => { layout(); updateTarget(); renderFrame(0); });
  layout();
  document.fonts?.ready.then(() => { layout(); updateTarget(); renderFrame(0); });
  updateTarget();
  current = paused ? Math.round(target) : target;
  setPaused(paused);
  if (!paused) wake();
  root.classList.add('webgl');
}

/* ---------- Scroll state: the form morphs in the last viewport before each boundary. ---------- */

function updateTarget() {
  const y = scrollY;
  const h = innerHeight;
  let t = 0;
  for (let k = 0; k < last; k++) t += Math.min(1, Math.max(0, (y - (tops[k + 1] - h)) / h));
  if (y >= document.documentElement.scrollHeight - h - 2) t = last;
  target = t;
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

/* ---------- Guided navigation: the first deliberate gesture moves to the adjacent chapter. ---------- */

const quiet = () => reducedQuery.matches;
let guided = false;
let lastWheel = 0;
let releaseTimer = 0;

function nextChapter(down) {
  const el = scenes[activeIndex];
  if (!el) return null;
  const { top, bottom, height } = el.getBoundingClientRect();
  if (height > innerHeight + 2 && (down ? bottom > innerHeight + 2 : top < -2)) return null; /* keep normal scrolling inside tall chapters */
  return scenes[activeIndex + (down ? 1 : -1)] ?? null;
}

function navigate(section, focus = false) {
  if (focus) section.querySelector('h1, h2')?.focus({ preventScroll: true });
  section.scrollIntoView({ behavior: quiet() ? 'instant' : 'smooth', block: 'start' });
}

function endGesture() {
  clearTimeout(releaseTimer);
  guided = false;
}

addEventListener('scrollend', endGesture);
addEventListener('wheel', (event) => {
  if (!event.cancelable || event.ctrlKey || event.shiftKey || !event.deltaY || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
  const now = performance.now();
  const rapid = now - lastWheel < 150;
  lastWheel = now;
  if (guided) { event.preventDefault(); return; }
  if (rapid) return;
  const section = nextChapter(event.deltaY > 0);
  if (!section) return;
  event.preventDefault();
  guided = true;
  releaseTimer = setTimeout(endGesture, 950);
  navigate(section);
}, { passive: false });

addEventListener('keydown', (event) => {
  if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.target.closest?.('input, select, textarea, [contenteditable]')) return;
  if (event.key !== 'PageDown' && event.key !== 'PageUp') return;
  const section = nextChapter(event.key === 'PageDown');
  if (!section) return;
  event.preventDefault();
  navigate(section, true);
});

/* In-page links move focus to the chapter heading so keyboard and screen reader users land with the content. */
document.querySelectorAll('a[href^="#"]').forEach((link) => link.addEventListener('click', (event) => {
  const section = document.querySelector(link.getAttribute('href'));
  if (!section) return;
  event.preventDefault();
  navigate(section, true);
  history.replaceState(null, '', link.getAttribute('href'));
}));

/* Section state and links work with or without WebGL. */
tops = scenes.map((scene) => scene.offsetTop);
addEventListener('resize', () => { tops = scenes.map((scene) => scene.offsetTop); updateTarget(); });
if (renderer) start();
else updateTarget();
if (location.hash && document.querySelector(location.hash)?.matches('.scene')) document.querySelector(location.hash).scrollIntoView({ behavior: 'instant', block: 'start' });
