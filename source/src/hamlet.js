// ============================================================================
// hamlet: three stone cottages by a brine river and its fall (load-time, except DUSK)
// ============================================================================
// Dense brine runs over the seabed like a river does on land, and pours off ledges like a waterfall. The cottages are
// built piece by piece: every wall stone, slate, plank and window bar is its own part, no two alike.
// Local frame: a to the right, b towards the visitor (the dive-in spot); hx / hz turn it into world x / z.
const HAM = { x: 80, z: 62, yaw: atan2(-0.786, -0.618), r: 20, mesh: null, flow: null, fx: null, lamps: [] };
const tan = Math.tan;
let DUSK = 0; // 0 day .. 1 sundown, eased by frame() towards what the chosen light asks for
const hcs = cos(HAM.yaw), hsn = sin(HAM.yaw);
const hx = (a, b) => HAM.x + a * hcs + b * hsn, hz = (a, b) => HAM.z - a * hsn + b * hcs;
// a, b, yaw, width, depth, wall height, seed
const COTTAGES = [[-8.5, -1.5, 0.12, 7.4, 5.2, 2.9, 1], [13.5, 2.5, -0.55, 6.2, 4.8, 2.6, 2], [-14.5, 11.5, 0.75, 5.4, 4.4, 2.4, 3]];
// the river's course below the foot of the fall, and the bridge over it (a, b, yaw across the stream)
const RIVER = [[4.5, -5], [2, 0], [2.5, 6], [6, 12], [4.5, 18], [-1, 22]], BRIDGE = [2.4, 5.2, 0.05];
const LANTERNS = [[-3.2, 3.6], [7.4, 6.8], [-9.5, 7.6], [9.3, -1.4], [0.6, 13.5]];
const FALL_A = 5;

// the terrain it needs (before main.js builds the density): level ground, a cliff behind, the river's bed
CLEARS.push([hx(-6, 4), hz(-6, 4), hx(6, 4), hz(6, 4), 22, 9, 1]);
MESAS.push([hx(-9, -21), hz(-9, -21), hx(10, -21), hz(10, -21), 6.5, -27, 1, 0]);
for (let i = 0; i < RIVER.length - 1; i++) { const p = RIVER[i], q = RIVER[i + 1]; HOLES.push([hx(...p), -45.0, hz(...p), 2.3, hx(...q), -45.0, hz(...q)]); }

const segDist = (x, z, ax, az, bx, bz) => { const ux = bx - ax, uz = bz - az, h = clamp(((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz), 0, 1); return hypot(x - ax - ux * h, z - az - uz * h); };
// keeps the generators off it: big things (pad 4 and up) off the whole green, small ones off the houses and the water
const nearHamlet = (x, z, pad) => {
  const d = hypot(x - HAM.x, z - HAM.z); if (d > 34) return false;
  if (pad >= 4 && d < HAM.r) return true;
  for (const c of COTTAGES) if (hypot(x - hx(c[0], c[1]), z - hz(c[0], c[1])) < c[3] * 0.68 + min(pad, 1)) return true;
  if (segDist(x, z, hx(FALL_A, -17), hz(FALL_A, -17), hx(FALL_A, -6), hz(FALL_A, -6)) < 4.2) return true;
  for (let i = 0; i < RIVER.length - 1; i++) if (segDist(x, z, hx(...RIVER[i]), hz(...RIVER[i]), hx(...RIVER[i + 1]), hz(...RIVER[i + 1])) < 3 + min(pad, 1)) return true;
  return false;
};

// ---------------------------------------------------------------- parts
// aux carries the material and a per-part shade: slot k (0..7) + shade v (0..1). See mat 7 in shaders.js
const HK = { stone: 0, mortar: 1, timber: 2, slate: 3, glass: 4, iron: 5, thatch: 6, paint: 7 };
const hAux = (k, v = rnd()) => (k + 0.12 + 0.76 * clamp(v, 0, 1)) / 8;
// one field stone: a box whose faces are split, pillowed and pushed about by noise
function hStone(m, x, y, z, sx, sy, sz, q, k = HK.stone) {
  const n = LV > 1 ? 1 : 2, a = hAux(k), sd = rnd() * 90;
  for (const f of BOXF) {
    const id = [];
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
      const s = i / n * 2 - 1, t = j / n * 2 - 1, u = f[0] + f[3] * s + f[6] * t, v = f[1] + f[4] * s + f[7] * t, w = f[2] + f[5] * s + f[8] * t;
      const l = hypot(u, v, w), r = mix(1, 1.18 / l, 0.42) * (1 + (vnoise(u * 1.3 + sd, v * 1.3, w * 1.3) - 0.5) * 0.24), p = qv(q, u * r * sx, v * r * sy, w * r * sz);
      id.push(m.v(x + p[0], y + p[1], z + p[2], a));
    }
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const o = i + j * (n + 1); m.quad(id[o], id[o + 1], id[o + n + 2], id[o + n + 1]); }
  }
}
// what is left of [lo, hi] once the openings [from, to, bottom, top] that cross the course y0..y1 are taken out
function wallRuns(lo, hi, y0, y1, open) {
  let runs = [[lo, hi]];
  for (const o of open) if (y1 > o[2] + 0.04 && y0 < o[3] - 0.04) runs = runs.flatMap(([a, b]) => (o[1] <= a || o[0] >= b ? [[a, b]] : [[a, o[0]], [o[1], b]])).filter(([a, b]) => b - a > 0.08);
  return runs;
}
// a dry-stone wall from y0 up to y1 (or up a gable: half width shrinks above `eave`), on the line from the origin along yaw
function hWall(m, cx, cz, yaw, half, y0, y1, open, eave = 1e9, slope = 1) {
  const c = cos(yaw), s = sin(yaw);
  for (let y = y0; y < y1 - 0.05;) {
    const h = min(rr(0.24, 0.38), y1 - y), top = y + h, w = top > eave ? half - (top - eave) / slope : half;
    if (w < 0.15) break;
    for (const [a, b] of wallRuns(-w, w, y, top, open)) for (let u = a; u < b - 0.02;) {
      let l = min(rr(0.34, 0.85), b - u); if (b - u - l < 0.22) l = b - u;
      hStone(m, cx + (u + l / 2) * c, y + h / 2, cz - (u + l / 2) * s, l / 2 * 0.98, h / 2 * 0.98, rr(0.17, 0.24), qAxis(0, 1, 0, yaw + rr(-0.03, 0.03)));
      u += l;
    }
    y = top;
  }
}
const hBeam = (m, x, y, z, hx_, hy, hz_, q = null, k = HK.timber) => mBox(m, x, y, z, hx_, hy, hz_, q, hAux(k));
// a window on the wall facing +z at depth z: glowing panes, bars, frame, sill and shutters
function hWindow(m, x, y, z, w, h, turn) {
  const P = (px, py, pz, a, b, c, k, dq = null) => { const p = qv(turn, px, py, pz), q = dq ? qMul(turn, dq) : turn; mBox(m, p[0], p[1], p[2], a, b, c, q, hAux(k)); };
  mBox(m, ...qv(turn, x, y, z - 0.04), w, h, 0.03, turn, hAux(HK.glass, 0.5));
  P(x, y, z + 0.02, 0.028, h, 0.03, HK.timber); P(x, y + h * 0.2, z + 0.02, w, 0.028, 0.03, HK.timber);
  for (const s of [-1, 1]) { P(x + s * w, y, z + 0.06, 0.06, h + 0.05, 0.12, HK.timber); P(x + s * (w * 1.62 + 0.07), y, z + 0.19, w * 0.5, h, 0.03, HK.paint, qAxis(0, 1, 0, s * rr(-0.1, -0.35))); }
  P(x, y + h + 0.07, z + 0.08, w + 0.22, 0.09, 0.15, HK.timber); P(x, y - h - 0.06, z + 0.14, w + 0.16, 0.06, 0.2, HK.stone);
}
// one cottage, front +z, floor at y 0, its stones going on down to -1.4 to meet uneven ground
function buildCottage(W, D, H, seed) {
  rseed(600 + seed);
  const m = new Mesh(), hw = W / 2, hd = D / 2, rise = D * 0.52, pitch = atan2(rise, hd), door = seed & 1 ? -W * 0.12 : W * 0.14, I = [0, 0, 0, 1];
  const wx = [door - W * 0.29, door + W * 0.31].map((x) => clamp(x, -hw + 0.95, hw - 0.95)), wy = 1.35, ww = 0.42, wh = 0.48;
  const front = [[door - 0.56, door + 0.56, -0.05, 2.08], ...wx.map((x) => [x - ww, x + ww, wy - wh, wy + wh])];
  // mortar core behind the stones, with gable triangles
  mBox(m, 0, H / 2 - 0.7, 0, hw - 0.1, H / 2 + 0.7, hd - 0.1, null, hAux(HK.mortar, 0.4));
  for (const s of [-1, 1]) { const x = s * (hw - 0.1), a = hAux(HK.mortar, 0.4), v = [m.v(x, H, hd - 0.1, a), m.v(x, H, 0.1 - hd, a), m.v(x, H + rise - 0.15, 0, a)]; if (s > 0) m.tri(...v); else m.tri(v[1], v[0], v[2]); }
  hWall(m, 0, hd, 0, hw + 0.1, -1.4, H, front);
  hWall(m, 0, -hd, PI, hw + 0.1, -1.4, H, [[-0.5, 0.5, wy - wh, wy + wh]]);
  for (const s of [-1, 1]) hWall(m, s * hw, 0, s * PI / 2, hd - 0.1, -1.4, H + rise - 0.2, s > 0 ? [[-0.4, 0.4, H - 0.15, H + 0.65]] : [], H, rise / hd);
  for (const x of wx) hWindow(m, x, wy, hd, ww, wh, I);
  hWindow(m, 0, wy, hd, 0.5, wh, qAxis(0, 1, 0, PI));
  hWindow(m, 0, H + 0.25, hw, 0.36, 0.36, qAxis(0, 1, 0, PI / 2));
  // door: planks, hinges, a lit pane, posts, a heavy lintel and two worn steps
  for (let i = 0; i < 5; i++) mBox(m, door - 0.4 + i * 0.2, 1.0, hd - 0.02 + rr(-0.012, 0.012), 0.096, 1.02, 0.04, null, hAux(HK.paint, 0.35 + rnd() * 0.3));
  mBox(m, door, 1.55, hd + 0.03, 0.17, 0.17, 0.02, null, hAux(HK.glass, 0.4));
  for (const y of [0.45, 1.25]) mBox(m, door - 0.1, y, hd + 0.03, 0.32, 0.035, 0.015, null, hAux(HK.iron));
  for (const s of [-1, 1]) hBeam(m, door + s * 0.53, 1.0, hd + 0.08, 0.07, 1.08, 0.14);
  hBeam(m, door, 2.16, hd + 0.1, 0.85, 0.12, 0.17);
  hStone(m, door, -0.1, hd + 0.5, 0.75, 0.13, 0.36, I); hStone(m, door + 0.05, -0.32, hd + 0.95, 0.95, 0.14, 0.4, I);
  // roof: boarding, then courses of slates from the eaves up, sagging a little in the middle
  const over = 0.42, len = (hd + over) / cos(pitch), sag = (x) => 0.07 * cos(x / hw * 1.4);
  for (const s of [-1, 1]) {
    const q = qAxis(1, 0, 0, s * pitch), cy = H + rise - (hd + over) / 2 * tan(pitch), cz = s * (hd + over) / 2;
    mBox(m, 0, cy - 0.17, cz, hw + 0.24, 0.05, len / 2, q, hAux(HK.timber, 0.2));
    const rows = Math.ceil(len / 0.33);
    for (let r = 0; r < rows; r++) {
      const d = len - (r + 0.35) * len / rows, zz = s * d * cos(pitch), yy = H + rise - d * sin(pitch) + 0.05 + r * 0.002;
      for (let x = -hw - 0.3 + (r & 1 ? 0.12 : 0); x < hw + 0.26;) {
        const w = rr(0.26, 0.46); if (rnd() > 0.015) mBox(m, x + w / 2, yy - sag(x) + rr(-0.012, 0.02), zz, w / 2 * 0.95, rr(0.018, 0.034), rr(0.25, 0.3), qMul(qMul(q, qAxis(1, 0, 0, -s * 0.09)), qAxis(0, 1, 0, rr(-0.06, 0.06))), hAux(HK.slate));
        x += w;
      }
    }
    for (let x = -hw; x <= hw + 0.01; x += W / 8) hBeam(m, x, H + rise - (hd + over - 0.08) * tan(pitch) - 0.2, s * (hd + over - 0.08), 0.05, 0.07, 0.2, q);
  }
  for (let x = -hw - 0.2; x < hw + 0.1; x += 0.46) hStone(m, x + 0.2, H + rise + 0.09 - sag(x), 0, 0.25, 0.1, 0.17, I, HK.slate);
  for (const e of [-1, 1]) for (const s of [-1, 1]) hBeam(m, e * (hw + 0.3), H + rise - (hd + over) / 2 * tan(pitch) - 0.02, s * (hd + over) / 2, 0.04, 0.12, len / 2, qAxis(1, 0, 0, s * pitch));
  // chimney on the gable, four stones to a course, with a cap and a pot
  const cx = (seed & 1 ? 1 : -1) * (hw - 0.45), ct = H + rise + 1.15;
  mBox(m, cx, (H + ct) / 2, 0, 0.34, (ct - H) / 2, 0.34, null, hAux(HK.mortar, 0.3));
  for (let y = H + rise * 0.55, r = 0; y < ct; y += 0.27, r++) for (let k = 0; k < 4; k++) { const a = k * PI / 2, o = r & 1 ? 0.1 : -0.1; hStone(m, cx + sin(a) * 0.34 + cos(a) * o, y + 0.13, cos(a) * 0.34 - sin(a) * o, 0.33, 0.135, 0.13, qAxis(0, 1, 0, a)); }
  hStone(m, cx, ct + 0.07, 0, 0.6, 0.09, 0.6, I);
  mLathe(m, [[0.2, 0], [0.16, 0.4], [0.2, 0.44], [0.2, 0.5], [0.12, 0.5], [0.11, 0.3]].map((p) => [...p, hAux(HK.thatch, 0.1)]), 12, cx, ct + 0.14, 0);
  return { mesh: m, smoke: [cx, ct + 0.7, 0], lamp: [door, 1.75, hd + 1.1], top: H + rise, rise };
}
// a lantern on a crooked post; the glass hangs at `lamp`
function buildLantern(seed) {
  rseed(640 + seed);
  const m = new Mesh(), a = hAux(HK.timber), k0 = m.aux.length;
  m.tube([[0, -0.8, 0], [rr(-0.04, 0.04), 0.9, 0], [rr(-0.06, 0.06), 2.3, 0.02]], (k) => 0.085 - k * 0.014, 7, true, () => a);
  hBeam(m, 0.24, 2.18, 0, 0.32, 0.04, 0.04); hBeam(m, 0.15, 2.0, 0, 0.17, 0.025, 0.025, qAxis(0, 0, 1, 0.8));
  const ir = hAux(HK.iron, 0.3), lx = 0.48, ly = 1.82;
  m.tube([[lx, 2.15, 0], [lx, ly + 0.24, 0]], 0.012, 4, true, () => ir);
  mLathe(m, [[0.19, 0.15, ir], [0.12, 0.22, ir], [0.03, 0.29, ir], [0, 0.3, ir]], 6, lx, ly, 0, 0, true); mLathe(m, [[0, -0.2, ir], [0.15, -0.19, ir], [0.15, -0.15, ir], [0, -0.14, ir]], 6, lx, ly, 0, 0, true);
  mLathe(m, [[0.115, -0.15], [0.13, 0], [0.115, 0.15]].map((p) => [...p, hAux(HK.glass, 0.95)]), 12, lx, ly, 0);
  for (let i = 0; i < 6; i++) { const t = i / 6 * TAU; mBox(m, lx + cos(t) * 0.145, ly, sin(t) * 0.145, 0.012, 0.16, 0.012, null, ir); }
  for (let i = 0; i < 4; i++) { const t = i / 4 * TAU + rnd(); hStone(m, cos(t) * 0.2, 0, sin(t) * 0.2, 0.16, 0.13, 0.14, qAxis(0, 1, 0, t)); }
  return { mesh: m, lamp: [lx, ly, 0], k0 };
}
// a packhorse bridge along x: an arch ring, paving over it and low parapets
function buildBridge() {
  rseed(660);
  const m = new Mesh(), S = 4.1, y = (x) => 1.25 * cos(x / S * PI / 2) - 0.25, n = 22;
  for (let i = 0; i < n; i++) {
    const x = mix(-S, S, (i + 0.5) / n), t = atan2(y(x + 0.05) - y(x - 0.05), 0.1), q = qAxis(0, 0, 1, t);
    for (let k = -1; k <= 1; k++) hStone(m, x, y(x), k * 0.52, 0.2, 0.17, 0.27, q);
    for (const s of [-1, 1]) { hStone(m, x, y(x) - 0.28, s * 0.68, 0.2, 0.18, 0.16, q); hStone(m, x, y(x) + 0.3, s * 0.78, 0.19, rr(0.14, 0.2), 0.12, q); }
  }
  for (const s of [-1, 1]) for (let i = 0; i < 10; i++) hStone(m, s * rr(S - 0.7, S + 0.2), rr(-1.1, -0.35), rr(-0.8, 0.8), rr(0.25, 0.4), rr(0.18, 0.28), rr(0.25, 0.35), qAxis(0, 1, 0, rnd() * TAU));
  return m;
}
// add part p to m, turned by yaw and moved
function hAppend(m, p, x, y, z, yaw) {
  const o = m.aux.length, c = cos(yaw), s = sin(yaw);
  for (let i = 0; i < p.p.length; i += 3) { const a = p.p[i], b = p.p[i + 2]; m.p.push(x + a * c + b * s, y + p.p[i + 1], z - a * s + b * c); }
  for (const a of p.aux) m.aux.push(a);
  for (const i of p.i) m.i.push(i + o);
}

// ---------------------------------------------------------------- water: ribbons of 12-float vertices
// position, u (-1..1 across) | direction of flow, s (metres along) | depth, kind (0 river, 1 fall), speed, seed
const flowGrid = (out, rows, cols, at) => {
  const o = out.v.length / 12;
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) out.v.push(...at(j, i));
  for (let j = 0; j < rows - 1; j++) for (let i = 0; i < cols - 1; i++) { const a = o + i + j * cols; out.i.push(a, a + 1, a + cols, a + 1, a + cols + 1, a + cols); }
};
// points `step` apart on a smooth curve through P (Catmull-Rom), as [x, z, dx, dz, s]
function courseOf(P, step) {
  const at = (t) => { const i = min(floor(t), P.length - 2), u = t - i, a = P[max(i - 1, 0)], b = P[i], c = P[i + 1], d = P[min(i + 2, P.length - 1)]; return [0, 1].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * u + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * u * u + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * u * u * u)); };
  const out = []; let last = at(0), s = 0, next = 0;
  for (let t = 0; t <= P.length - 1 + 1e-9; t += 0.01) {
    const p = at(min(t, P.length - 1)); s += hypot(p[0] - last[0], p[1] - last[1]); last = p;
    if (s >= next) { const q = at(min(t + 0.02, P.length - 1)), r = at(max(t - 0.02, 0)), l = hypot(q[0] - r[0], q[1] - r[1]) || 1; out.push([p[0], p[1], (q[0] - r[0]) / l, (q[1] - r[1]) / l, s]); next += step; }
  }
  return out;
}
// water level along the course: a hand below the lower bank, never rising downstream
function riverLevels(banks, beds) {
  const L = banks.map((b, i) => max(b - 0.12, beds[i] + 0.3));
  for (let i = 1; i < L.length; i++) L[i] = min(L[i], L[i - 1]);
  for (let k = 0; k < 6; k++) for (let i = 1; i < L.length - 1; i++) L[i] = (L[i - 1] + 2 * L[i] + L[i + 1]) / 4;
  return L;
}

// ---------------------------------------------------------------- placement (called from makeWorld)
// ground(x, z): the seabed's height; rock(x, y, z): is it inside rock; solid: adds an instance of a mesh
function placeHamlet(ground, rock, solid) {
  const m = new Mesh(), Y0 = -46, fx = [], sh = [], lamps = [], out = { v: [], i: [] };
  const loc = (a, b, yaw, x, z) => { const c = cos(yaw), s = sin(yaw); return [a + x * c + z * s, b - x * s + z * c]; };
  const S = (t, a, b, y, yaw, ...p) => { const g = HAM.yaw + yaw; sh.push(t, hx(a, b), y, hz(a, b), cos(g), sin(g), ...p); while (sh.length % 12) sh.push(0); };
  const G = (a, b) => ground(hx(a, b), hz(a, b));
  HAM.houses = [];
  for (const [a, b, yaw, W, D, H, seed] of COTTAGES) {
    const c = buildCottage(W, D, H, seed); let g = 0; for (const [u, v] of [[0, 0], [1, 1], [1, -1], [-1, 1], [-1, -1], [0, 1.3]]) g += G(...loc(a, b, yaw, u * W / 2, v * D / 2)) / 6;
    const y = g + 0.25; hAppend(m, c.mesh, a, y - Y0, b, yaw);
    S(0, a, b, y + H / 2 - 0.5, yaw, W / 2 + 0.2, H / 2 + 0.5, D / 2 + 0.2); S(0, a, b, y + H + c.rise * 0.35, yaw, W / 2 + 0.2, c.rise * 0.35, D * 0.32);
    const s = loc(a, b, yaw, c.smoke[0], c.smoke[2]), l = loc(a, b, yaw, c.lamp[0], c.lamp[2]);
    lamps.push([hx(...l), y + c.lamp[1], hz(...l), 1.5]); HAM.houses.push([a, b, yaw, W, D, H, y, c.rise]);
    for (let i = 0; i < 46 >> LV; i++) fx.push(hx(...s), y + c.smoke[1], hz(...s), 0.12, (i + rnd()) / (46 >> LV), rnd(), rr(0.7, 1.25), 1);
  }
  LANTERNS.forEach(([a, b], i) => { const l = buildLantern(i), yaw = i * 2.1, y = G(a, b), p = loc(a, b, yaw, l.lamp[0], l.lamp[2]); hAppend(m, l.mesh, a, y - Y0, b, yaw); lamps.push([hx(...p), y + l.lamp[1], hz(...p), 1]); });

  // the fall: over the lip of the cliff, then down its face. Each column of the sheet keeps clear of the rock
  const top = -27, cols = 9, lipOf = (a) => { let b = -21; while (b < -8 && G(a, b) > -34) b += 0.25; return b; };
  const lip = lipOf(FALL_A), lipY = max(G(FALL_A, lip - 2), top - 5), foot = G(FALL_A, lip + 3) + 0.6, N = 40, face = [];
  for (let i = 0; i < cols; i++) {
    const a = FALL_A + mix(-2.1, 2.1, i / (cols - 1)), col = [[lip - 3, max(G(a, lip - 3), lipY - 1) + 0.12], [lip - 1.4, max(G(a, lip - 1.4), lipY - 1) + 0.14]]; let far = lip - 0.6;
    for (let j = 0; j <= N; j++) {
      const y = mix(lipY + 0.1, foot - 0.7, j / N), t = sqrt(max(lipY - y, 0) / 3.2); let b = lip - 0.6 + t * 0.85;
      while (b < lip + 7 && rock(hx(a, b), y, hz(a, b))) b += 0.2;
      far = max(far, b + 0.1); col.push([far, y]);
    }
    face.push(col);
  }
  for (let k = 0; k < 6; k++) for (let j = 2; j < N + 3; j++) for (let i = 1; i < cols - 1; i++) face[i][j][0] = max(face[i][j][0], (face[i - 1][j][0] + face[i + 1][j][0]) / 2); // no creases
  for (const lay of [0, 1]) flowGrid(out, N + 3, cols, (j, i) => { const u = i / (cols - 1) * 2 - 1, w = (1.35 + 0.75 * sstep(0, 14, j)) / 2.1, a = FALL_A + u * (2.1 + lay * 0.3) * w + 0.22 * sin(j * 0.31 + lay * 2), p = face[i][j], q = face[i][min(j + 1, N + 2)], b = p[0] + lay * 0.32 * min(j / 8, 1), l = hypot(q[0] - p[0], q[1] - p[1]) || 1; return [hx(a, b), p[1], hz(a, b), u, hsn * (q[0] - p[0]) / l, (q[1] - p[1]) / l, hcs * (q[0] - p[0]) / l, j * (lipY - foot) / N, 1, 1, 5.5 + lay * 1.5, lay * 0.37]; });
  const footB = face[cols >> 1][N + 2][0];

  // the river, from the foot of the fall to the pool where it spreads and sinks into the sand
  const C = courseOf([[FALL_A, footB - 0.8], ...RIVER.filter((p) => p[1] > footB + 1.5)], 0.5), hw = (i) => 3.4 + 1.6 * sstep(C.length - 14, C.length, i);
  const side = (c, d) => [c[0] - c[3] * d, c[1] + c[2] * d], L = riverLevels(C.map((c, i) => min(G(...side(c, hw(i) + 0.4)), G(...side(c, -hw(i) - 0.4)))), C.map((c) => G(c[0], c[1])));
  flowGrid(out, C.length, 15, (j, i) => { const c = C[j], u = i / 7 - 1, [a, b] = side(c, -u * hw(j)), x = hx(a, b), z = hz(a, b); return [x, L[j], z, u, c[2] * hcs + c[3] * hsn, 0, c[3] * hcs - c[2] * hsn, c[4], (L[j] - ground(x, z)) * sstep(C.length - 1, C.length - 9, j), 0, 1.5, 0.13]; });
  HAM.course = C.map((c, i) => [hx(c[0], c[1]), hz(c[0], c[1]), L[i]]);
  { const i = C.reduce((n, c, k) => (hypot(c[0] - BRIDGE[0], c[1] - BRIDGE[1]) < hypot(C[n][0] - BRIDGE[0], C[n][1] - BRIDGE[1]) ? k : n), 0), c = C[i], yaw = atan2(c[2], c[3]), y = max(L[i] + 0.35, (G(...side(c, 4)) + G(...side(c, -4))) / 2 + 0.2); hAppend(m, buildBridge(), c[0], y - Y0, c[1], yaw); S(0, c[0], c[1], y + 0.55, yaw, 2.6, 0.45, 0.9); }

  // spray where it lands; fireflies over the green, the banks and the kelp groves of the hub
  rseed(680);
  const lx = hx(FALL_A, footB), lz = hz(FALL_A, footB);
  for (let i = 0; i < 240 >> LV; i++) { const u = rr(-2, 2); fx.push(lx + u * hcs, L[0] + 0.05, lz - u * hsn, rr(0.5, 2.4), rnd(), rnd(), rr(0.5, 1.5), 2); }
  const fly = (x, y, z) => fx.push(x, y, z, rr(0.8, 2.6), rnd(), rnd(), rr(0.022, 0.045), 0);
  for (let i = 0; i < 640 >> LV; i++) { const a = rnd() * TAU, r = sqrt(rnd()) * 27, x = HAM.x + cos(a) * r, z = HAM.z + sin(a) * r, y = ground(x, z); if (y < -32) fly(x, y + 0.4 + 5 * rnd() * rnd(), z); }
  for (const [gx, gz, gr] of [[0, 4, 26], [2, -84, 30], [6, 82, 24], [-58, -4, 22], [44, 26, 22]]) for (let i = 0; i < 220 >> LV; i++) { const a = rnd() * TAU, r = sqrt(rnd()) * gr, x = gx + cos(a) * r, z = gz + sin(a) * r; fly(x, ground(x, z) + 0.4 + 7 * rnd() * rnd(), z); }

  HAM.mesh = m.build(); HAM.lamps = lamps; HAM.fx = new Float32Array(fx); HAM.flow = { vb: new Float32Array(out.v), ib: new Uint32Array(out.i) };
  solid(HMESH(), HAM.x, Y0, HAM.z, 1, qAxis(0, 1, 0, HAM.yaw), 7, 0.21, 1, 0);
  // collision, on the end of the wonders' shapes
  const s0 = SH.length, A = new Float32Array(s0 + sh.length); A.set(SH); A.set(sh, s0); SH = A;
  const B = new Float32Array(MB.length + 7); B.set(MB); B.set([HAM.x, HAM.z, 24, s0, A.length, -36, -48], MB.length); MB = B;
}
// gardens: ivy up the walls, tufts on the roofs, beds under the windows, reeds on the banks
function growHamlet(ground, leaf, big, small) {
  rseed(690);
  for (const [a, b, yaw, W, D, H, y, rise] of HAM.houses) {
    const at = (x, z) => { const c = cos(yaw), s = sin(yaw), u = a + x * c + z * s, v = b - x * s + z * c; return [hx(u, v), hz(u, v)]; }, wy = PI / 2 - HAM.yaw - yaw;
    for (const [px, side] of [[-W * 0.45, 1], [W * 0.46, 1], [W * 0.2, -1], [-W * 0.3, -1]]) for (let i = 0; i < 260; i++) { // ivy: a widening, thinning climb
      const h = pow(rnd(), 1.4) * (H + 0.3), x = clamp(px + rr(-1, 1) * (0.75 - 0.4 * h / H) + 0.25 * sin(h * 2.3 + px), -W / 2, W / 2), p = at(x, side * (D / 2 + 0.24));
      leaf(small, p[0], y + h, p[1], rr(0.14, 0.32), wy + (side < 0 ? PI : 0) + rr(-0.9, 0.9), rr(0.7, 1.9), rr(0.08, 0.15), 0, rnd() < 0.85 ? 7 : 0, rnd(), rnd(), rr(0.3, 0.8));
    }
    for (let i = 0; i < 420; i++) { const s = rnd() < 0.5 ? 1 : -1, d = pow(rnd(), 0.6), x = rr(-0.5, 0.5) * W; if (vnoise(x * 0.9 + a, d * 3, s * 4) < 0.55) continue; const p = at(x, s * d * (D / 2 + 0.3)); leaf(small, p[0], y + H + rise * (1 - d) - d * 0.2, p[1], rr(0.1, 0.3), rnd() * TAU, rr(0.1, 0.8), rr(0.03, 0.07), 0, 7, rnd(), rnd(), rr(0.3, 0.8)); }
    for (let i = 0; i < 300; i++) { const e = rnd() < 0.6, x = e ? rr(-0.55, 0.55) * W : (rnd() < 0.5 ? -1 : 1) * (W / 2 + rr(0.3, 0.9)), z = e ? D / 2 + rr(0.35, 0.95) : rr(-0.5, 0.5) * D; if (e && abs(x) < 1.5 && rnd() < 0.8) continue; const p = at(x, z), g = ground(p[0], p[1]); leaf(small, p[0], g - 0.03, p[1], rr(0.2, 0.75), rnd() * TAU, rr(0.05, 0.6), rr(0.05, 0.11), 0, [5, 5, 7, 6, 2][rnd() * 5 | 0], rnd(), rnd(), rr(0.3, 0.8)); }
  }
  for (const [x0, z0] of HAM.course) for (let i = 0; i < 16; i++) { // reeds and grasses on the banks
    const t = rnd() * TAU, r = rr(2.6, 5.2), x = x0 + cos(t) * r, z = z0 + sin(t) * r; let d = 1e9; for (const c of HAM.course) d = min(d, hypot(x - c[0], z - c[1])); if (d < 2.4) continue;
    const g = ground(x, z); if (rnd() < 0.3) for (let j = 0; j < 4; j++) leaf(big, x + rr(-0.2, 0.2), g - 0.1, z + rr(-0.2, 0.2), rr(0.6, 1.7), rnd() * TAU, rr(0.03, 0.35), rr(0.05, 0.1), 0.8, 2, rnd(), rnd(), rr(0.3, 0.6));
    else for (let j = 0; j < 3; j++) leaf(small, x + rr(-0.15, 0.15), g - 0.04, z + rr(-0.15, 0.15), rr(0.15, 0.5), rnd() * TAU, rr(0.1, 0.8), rr(0.04, 0.08), 0, rnd() < 0.8 ? 7 : 5, rnd(), rnd(), rr(0.3, 0.8));
  }
}
const HMESH = () => CM() + 8; // mesh id: after the creatures
