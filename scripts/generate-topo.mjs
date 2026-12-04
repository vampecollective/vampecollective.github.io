#!/usr/bin/env node
/**
 * Generates the contour-line SVGs used across the site.
 *
 * The terrain is a stylised map of the Bergamo area: high ridges at the top,
 * two valleys (west and east) running down and converging towards the plain
 * at the bottom, a small hill where the valleys open onto the plain.
 * It is built from seeded simplex noise, so every run gives the same result.
 *
 * Output (written to src/assets/topo/):
 *   hero.svg   full terrain, landscape frame, used with xMidYMid slice
 *   strip.svg  thin band across the foothills, for the footer and separators
 *
 * Usage: npm run topo
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { contours } from 'd3-contour';
import { createNoise2D } from 'simplex-noise';

const SEED = 1909;
const OUT_DIR = resolve(dirname(fileURLToPath(import.meta.url)), '../src/assets/topo');

/* ---------- seeded randomness ---------- */

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const noise = createNoise2D(mulberry32(SEED));
const noiseB = createNoise2D(mulberry32(SEED + 1));

const smoothstep = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

function fbm(x, y, octaves = 5, n = noise) {
  let sum = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < octaves; i++) {
    sum += amp * n(x * freq, y * freq);
    freq *= 2.03;
    amp *= 0.5;
  }
  return sum;
}

/** Ridged multifractal: sharp crests, the look of alpine relief. */
function ridged(x, y, octaves = 5) {
  let sum = 0;
  let amp = 0.5;
  let freq = 1;
  let prev = 1;
  for (let i = 0; i < octaves; i++) {
    let r = 1 - Math.abs(noise(x * freq, y * freq));
    r *= r;
    sum += r * amp * prev;
    prev = r;
    freq *= 2.1;
    amp *= 0.5;
  }
  return sum;
}

/* ---------- terrain ---------- */

// World space: u ∈ [0, WORLD_W], v ∈ [0, 1] (v = 0 is the top, north).
const WORLD_W = 1.6;
const CX = WORLD_W / 2;

// Valley axes: x as a function of v. They start apart in the north and
// converge towards the centre where they reach the plain.
const valleys = [
  // West valley
  { x: (v) => CX - 0.27 + 0.13 * smoothstep(0, 0.85, v) + 0.035 * Math.sin(v * 9 + 0.6), depth: 0.6 },
  // East valley
  { x: (v) => CX + 0.3 - 0.17 * smoothstep(0, 0.85, v) + 0.04 * Math.sin(v * 7.5 + 2.1), depth: 0.58 },
];

function elevation(u, v) {
  // Warp the domain a little so nothing looks too regular.
  const wu = u + 0.06 * fbm(u * 1.6, v * 1.6, 3, noiseB);
  const wv = v + 0.04 * fbm(u * 1.6 + 7.3, v * 1.6 - 3.1, 3, noiseB);

  // Mountains in the north, plain in the south, with an irregular front.
  const front = 0.72 + 0.07 * fbm(wu * 1.4 + 3.3, 0.5, 3, noiseB);
  const mountain = 1 - smoothstep(front - 0.22, front + 0.1, wv);
  const base = mountain * (0.5 + 0.75 * (1 - wv) ** 1.3);

  // Valleys carved into the relief: deep, wider downstream.
  let carve = 0;
  for (const valley of valleys) {
    const dx = wu - valley.x(wv);
    const width = 0.05 + 0.09 * wv;
    carve = Math.max(carve, valley.depth * Math.exp(-((dx / width) ** 2)) * (0.75 + 0.25 * wv));
  }

  const relief = (0.28 + 0.22 * (1 - wv)) * ridged(wu * 2.2, wv * 2.2, 4) * mountain;
  const texture = 0.02 * fbm(wu * 4, wv * 4, 2);

  // A small hill where the valleys open onto the plain.
  const hill = 0.13 * Math.exp(-(((wu - CX - 0.03) / 0.07) ** 2 + ((wv - 0.83) / 0.04) ** 2));

  // The plain: almost flat, gently tilted south.
  const plain = 0.16 * (1 - wv) + 0.02 * fbm(wu * 2, wv * 2, 2);

  const mountains = base + relief + texture - carve * (0.3 + 0.7 * mountain);
  return Math.max(plain, mountains) + hill;
}

/* ---------- contours → SVG ---------- */

/** Douglas–Peucker simplification on a closed or open ring. */
function simplify(points, tolerance) {
  if (points.length < 3) return points;
  const sqTol = tolerance * tolerance;
  const keep = new Uint8Array(points.length);
  keep[0] = keep[points.length - 1] = 1;
  const stack = [[0, points.length - 1]];
  while (stack.length) {
    const [first, last] = stack.pop();
    let maxSq = 0;
    let index = -1;
    const [ax, ay] = points[first];
    const [bx, by] = points[last];
    const dx = bx - ax;
    const dy = by - ay;
    const len = dx * dx + dy * dy || 1;
    for (let i = first + 1; i < last; i++) {
      const [px, py] = points[i];
      const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len));
      const ex = ax + t * dx - px;
      const ey = ay + t * dy - py;
      const sq = ex * ex + ey * ey;
      if (sq > maxSq) {
        maxSq = sq;
        index = i;
      }
    }
    if (maxSq > sqTol) {
      keep[index] = 1;
      stack.push([first, index], [index, last]);
    }
  }
  return points.filter((_, i) => keep[i]);
}

function ringLength(ring) {
  let len = 0;
  for (let i = 1; i < ring.length; i++) {
    len += Math.hypot(ring[i][0] - ring[i - 1][0], ring[i][1] - ring[i - 1][1]);
  }
  return len;
}

/** Ring → compact relative path data ("M12 34l3-2 4 1…"), integer units. */
function ringToPath(ring, closed) {
  const pts = ring.map(([x, y]) => [Math.round(x), Math.round(y)]);
  let d = `M${pts[0][0]} ${pts[0][1]}l`;
  let [px, py] = pts[0];
  const parts = [];
  for (let i = 1; i < pts.length; i++) {
    const dx = pts[i][0] - px;
    const dy = pts[i][1] - py;
    if (dx === 0 && dy === 0) continue;
    parts.push(`${dx}${dy < 0 ? '' : ' '}${dy}`);
    [px, py] = pts[i];
  }
  if (!parts.length) return '';
  d += parts.join(' ').replace(/ -/g, '-');
  return closed ? `${d}z` : d;
}

/**
 * Removes the segments of a ring that run along the grid border: contours
 * from d3 are closed polygons, but on a map the lines should simply leave
 * the frame. Returns open polylines.
 */
function cutAtBorder(ring, w, h) {
  const onEdge = ([x, y]) => x <= 0.01 || y <= 0.01 || x >= w - 0.01 || y >= h - 0.01;
  if (!ring.some(onEdge)) return [{ points: ring, closed: true }];
  const lines = [];
  let current = [];
  for (let i = 0; i < ring.length; i++) {
    const p = ring[i];
    const prevEdge = i > 0 && onEdge(ring[i - 1]);
    if (onEdge(p) && prevEdge) {
      if (current.length > 1) lines.push(current);
      current = [p];
    } else {
      current.push(p);
    }
  }
  if (current.length > 1) lines.push(current);
  return lines.map((points) => ({ points, closed: false }));
}

/**
 * Renders a window of the terrain as an SVG.
 * frame: world-space window { u0, v0, u1, v1 }
 */
function render({ frame, viewW, cols, levels, majorEvery, tolerance, minLength, className }) {
  const worldW = frame.u1 - frame.u0;
  const worldH = frame.v1 - frame.v0;
  const rows = Math.round((cols * worldH) / worldW);
  const viewH = Math.round((viewW * worldH) / worldW);
  const scale = viewW / (cols - 1);

  const values = new Float64Array(cols * rows);
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const u = frame.u0 + (i / (cols - 1)) * worldW;
      const v = frame.v0 + (j / (rows - 1)) * worldH;
      values[j * cols + i] = elevation(u, v);
    }
  }

  const generator = contours().size([cols, rows]).smooth(true);
  const minor = [];
  const major = [];

  levels.forEach((level, index) => {
    const geometry = generator.contour(values, level);
    const segments = [];
    for (const polygon of geometry.coordinates) {
      for (const ring of polygon) {
        // Grid coordinates run 0…cols with values at cell centres (i + 0.5).
        for (const line of cutAtBorder(ring, cols, rows)) {
          const scaled = line.points.map(([x, y]) => [(x - 0.5) * scale, (y - 0.5) * scale]);
          const simple = simplify(scaled, tolerance);
          if (simple.length < 3 || ringLength(simple) < minLength) continue;
          const d = ringToPath(simple, line.closed);
          if (d) segments.push(d);
        }
      }
    }
    if (!segments.length) return;
    const isMajor = (index + 1) % majorEvery === 0;
    // --i: level index, used to stagger the drawing animation from the plain up.
    (isMajor ? major : minor).push(`<path style="--i:${index}" pathLength="1" d="${segments.join('')}"/>`);
  });

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" class="${className}" viewBox="0 0 ${viewW} ${viewH}" preserveAspectRatio="xMidYMid slice" fill="none" stroke-width="1" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true" focusable="false">`,
    `<g class="topo-minor" stroke="#22222e">${minor.join('')}</g>`,
    `<g class="topo-major" stroke="#4a4ed8">${major.join('')}</g>`,
    `</svg>`,
  ].join('');
}

function levelsBetween(min, max, step) {
  const out = [];
  for (let l = min; l <= max + 1e-9; l += step) out.push(+l.toFixed(4));
  return out;
}

/* ---------- outputs ---------- */

const LEVELS = levelsBetween(0.03, 1.8, 0.03);

const outputs = [
  {
    file: 'hero.svg',
    frame: { u0: 0, v0: 0, u1: WORLD_W, v1: 1 },
    viewW: 1600,
    cols: 400,
    levels: LEVELS,
    majorEvery: 5,
    tolerance: 0.9,
    minLength: 60,
    className: 'topo topo--hero',
  },
  {
    file: 'strip.svg',
    frame: { u0: 0, v0: 0.42, u1: WORLD_W, v1: 0.62 },
    viewW: 1600,
    cols: 480,
    levels: LEVELS,
    majorEvery: 5,
    tolerance: 0.7,
    minLength: 40,
    className: 'topo topo--strip',
  },
];

mkdirSync(OUT_DIR, { recursive: true });
for (const { file, ...options } of outputs) {
  const svg = render(options);
  writeFileSync(resolve(OUT_DIR, file), `${svg}\n`);
  console.log(`topo: ${file}  ${(Buffer.byteLength(svg) / 1024).toFixed(1)} KB`);
}
