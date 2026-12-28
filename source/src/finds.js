// ============================================================================
// finds: the keepers' lost things, modelled and laid out on the seabed (load-time only)
// ============================================================================
// Small brass, copper, clay and wood pieces in the hamlet's materials (mat 7), a little larger than life so they can be
// seen. Each has a golden glint over it (effects.js, kind 3). FIND.at: x, y, z per thing, in the order of LOST (deeds.js)
const FIND = { at: [], inst: null, fx: null };
const FMESH = () => HMESH() + 1; // first mesh id
const BRASS = 0.99; // the shade of slot 5 that is polished metal instead of iron
function meshFinds() {
  rseed(720);
  const br = hAux(HK.iron, BRASS), ir = hAux(HK.iron, 0.3), clay = hAux(HK.thatch, 0.3), wood = hAux(HK.timber, 0.6), blue = hAux(HK.paint, 0.7), glow = hAux(HK.glass, 0.1), cork = hAux(HK.timber, 0.95);
  const make = (f) => { const m = new Mesh(); f(m, (p, a, x = 0, y = 0, z = 0, n = 18) => mLathe(m, p.map((q) => [...q, a]), n, x, y, z), (p, r, a, n = 7) => m.tube(p, r, n, true, () => a), (x, y, z, hx_, hy, hz_, a, q = null) => mBox(m, x, y, z, hx_, hy, hz_, q, a)); return m.build(); };
  const ring = (x, y, r, n = 14, a0 = 0, a1 = TAU) => Array.from({ length: n + 1 }, (_, i) => { const t = mix(a0, a1, i / n); return [x + cos(t) * r, y + sin(t) * r, 0]; });
  return [
    make((m, L, T) => { L([[0, 0], [0.13, 0.01], [0.14, 0.05], [0.14, 0.34], [0.1, 0.44], [0.045, 0.5], [0.045, 0.62], [0.06, 0.63], [0.06, 0.66], [0, 0.66]], blue); L([[0.035, 0.66], [0.04, 0.73], [0, 0.735]], cork); T([[0.143, 0.12, 0], [0.143, 0.2, 0.01], [0.143, 0.28, 0]], 0.02, cork); }),
    make((m, L, T, X) => { L([[0.36, 0.02], [0.33, 0.06], [0.25, 0.2], [0.21, 0.4], [0.17, 0.5], [0, 0.55]], br, 0, 0, 0, 24); L([[0.3, 0.05], [0, 0.3]], ir); T([[0, 0.3, 0], [0.03, 0.04, 0]], 0.025, ir); T(ring(0, 0.6, 0.08), 0.02, br); }),
    make((m, L, T, X) => { L([[0, 0], [0.27, 0], [0.28, 0.02], [0.28, 0.12], [0.25, 0.13], [0.25, 0.09], [0, 0.09]], br, 0, 0, 0, 28); X(0, 0.1, 0, 0.19, 0.006, 0.02, ir, qAxis(0, 1, 0, 0.6)); X(0, 0.11, 0, 0.02, 0.012, 0.02, br); T(ring(0.36, 0.06, 0.07).map(([x, , ], i) => { const t = i / 14 * TAU; return [0.35 + cos(t) * 0.07, 0.06, sin(t) * 0.07]; }), 0.014, br); }),
    make((m, L, T) => { const r = [0.075, 0.09, 0.105]; for (let i = 0; i < 3; i++) { const x = -0.42 + i * 0.28; T([[x, 0.1, 0], [x + 0.29, 0.1, 0]], r[i], i & 1 ? wood : br, 14); T([[x + 0.26, 0.1, 0], [x + 0.3, 0.1, 0]], r[i] + 0.014, br, 14); } }),
    make((m, L, T) => { L([[0.12, 0], [0.13, 0.03], [0.06, 0.07], [0.2, 0.13], [0.22, 0.19], [0.13, 0.25], [0.05, 0.27], [0.06, 0.31], [0, 0.34]], br); T([[0.18, 0.17, 0], [0.33, 0.2, 0], [0.44, 0.27, 0]], (k) => 0.06 - k * 0.012, br); T(ring(-0.27, 0.2, 0.09), 0.018, br); L([[0.03, 0], [0.02, 0.05], [0, 0.09]], glow, 0.44, 0.27, 0, 8); }),
    make((m, L, T) => { L([[0, 0], [0.08, 0], [0.1, 0.05], [0.23, 0.32], [0.24, 0.46], [0.16, 0.62], [0.08, 0.7], [0.075, 0.86], [0.12, 0.9], [0.12, 0.93], [0.06, 0.93], [0.05, 0.8]], clay, 0, 0, 0, 22); for (const s of [-1, 1]) T([[s * 0.08, 0.84, 0], [s * 0.2, 0.84, 0], [s * 0.23, 0.72, 0], [s * 0.19, 0.58, 0]], 0.022, clay); }),
    make((m, L, T, X) => { L([[0, 0], [0.2, 0], [0.24, 0.03], [0.24, 0.07], [0.2, 0.1], [0.2, 0.08], [0, 0.08]], br, 0, 0, 0, 28); X(0.05, 0.09, 0, 0.07, 0.005, 0.01, ir); X(0, 0.095, 0.06, 0.01, 0.005, 0.09, ir); T(Array.from({ length: 13 }, (_, i) => [0.26 + i * 0.035, 0.03, sin(i * 0.9) * 0.07]), 0.013, br, 5); }),
    make((m, L, T) => { L([[0, 0], [0.2, 0], [0.25, 0.06], [0.25, 0.18], [0.15, 0.3], [0.1, 0.32], [0.1, 0.34], [0, 0.36]], br, 0, 0, 0, 24); L([[0.03, 0.35], [0.045, 0.39], [0, 0.42]], wood, 0, 0, 0, 10); T([[0.2, 0.1, 0], [0.33, 0.17, 0], [0.38, 0.3, 0]], (k) => 0.045 - k * 0.009, br); T(ring(0, 0.3, 0.22, 12, 0.3, PI - 0.3), 0.018, ir); }),
    make((m, L) => { L([[0, 0], [0.1, 0], [0.1, 0.04], [0.2, 0.08], [0.31, 0.2], [0.34, 0.28], [0.315, 0.28], [0.28, 0.2], [0.17, 0.1], [0, 0.08]], br, 0, 0, 0, 30); }),
    make((m, L, T) => { L([[0, 0], [0.11, 0], [0.12, 0.03], [0.2, 0.12], [0.2, 0.2], [0.12, 0.29], [0.09, 0.3], [0, 0.34]], blue, 0, 0, 0, 24); L([[0.02, 0.33], [0.035, 0.37], [0, 0.4]], br, 0, 0, 0, 10); T([[0.17, 0.13, 0], [0.28, 0.17, 0], [0.33, 0.28, 0]], (k) => 0.04 - k * 0.009, blue); T(ring(-0.2, 0.17, 0.09), 0.018, br); }),
    make((m, L, T, X) => { L([[0.34, 0], [0.36, 0.05], [0.3, 0.09], [0.22, 0.12], [0.22, 0.16], [0.28, 0.22], [0.31, 0.36], [0.27, 0.5], [0.16, 0.6], [0, 0.63]], br, 0, 0, 0, 28); for (const a of [0, 1.35, -1.35]) { const s = sin(a), c = cos(a), q = qAxis(0, 1, 0, a); m.tube([[s * 0.26, 0.36, c * 0.26], [s * 0.35, 0.36, c * 0.35]], 0.115, 14, false, () => br); X(s * 0.33, 0.36, c * 0.33, 0.085, 0.085, 0.004, hAux(HK.iron, 0.05), q); for (const o of [-0.035, 0.035]) X(s * 0.35 + c * o, 0.36, c * 0.35 - s * o, 0.008, 0.1, 0.008, br, q); } }),
    make((m, L, T, X) => { X(0, 0.15, 0, 0.32, 0.15, 0.2, wood); for (let i = 0; i < 7; i++) { const t0 = i / 7 * PI, t = t0 + PI / 14; X(0, 0.31 + sin(t) * 0.16, cos(t) * 0.19, 0.32, 0.015, 0.045, wood, qAxis(1, 0, 0, PI / 2 - t)); } for (const x of [-0.24, 0, 0.24]) { X(x, 0.15, 0, 0.025, 0.155, 0.206, br); for (let i = 0; i < 7; i++) { const t = (i + 0.5) / 7 * PI; X(x, 0.31 + sin(t) * 0.172, cos(t) * 0.202, 0.025, 0.012, 0.046, br, qAxis(1, 0, 0, PI / 2 - t)); } } X(0, 0.29, 0.21, 0.05, 0.06, 0.02, br); }),
  ];
}
// near(x, z): the seabed there as [height, how level it is 0..1], or null where nothing should lie
function placeFinds(near) {
  rseed(721);
  const HUB = [[hx(-5, 27), hz(-5, 27), 6], [47, 22, 9], [-11, 2, 7], [4, 72, 9]];
  const inst = [], fx = [];
  LOST.forEach((_, i) => {
    const h = HUB[i], c = h || REGC[i - HUB.length], r = h ? h[2] : 130; let best = null;
    for (let t = 0; t < 500 && !(best && best[3] > 0.93); t++) {
      const a = rnd() * TAU, d = sqrt(rnd()) * r * (1 + t / 400), x = c[0] + cos(a) * d, z = c[1] + sin(a) * d, g = near(x, z);
      if (g && (!best || g[1] > best[3])) best = [x, g[0], z, g[1]];
    }
    const [x, y, z] = best || [c[0], -44, c[1], 0], q = qMul(qAxis(0, 1, 0, rnd() * TAU), qAxis(rr(-1, 1), 0, rr(-1, 1), 0.16));
    FIND.at.push([x, y, z]);
    inst.push(x, y + 0.02, z, 1.7, ...q, 7, 0.21, 1, 0); fx.push(x, y + 0.85, z, 0, rnd(), 0.5, 0.5, 3);
  });
  FIND.inst = new Float32Array(inst); FIND.fx = new Float32Array(fx);
}
