// Tests for src/hamlet.js: the cottages, the river's levels, what is kept clear, and the buffers the GPU gets.
// The sources are plain scripts, concatenated by build.mjs, so they run in a vm context with the few browser globals
// quality.js reads stubbed; the ground is a stub too (flat, with the cliff behind).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const read = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');
const load = (level = 0) => vm.runInNewContext(`${['quality', 'math', 'world', 'wonders', 'landmarks', 'hamlet', 'creatures'].map((f) => read(`${f}.js`)).join('\n')}
;({ HAM, COTTAGES, RIVER, LANTERNS, hx, hz, wallRuns, riverLevels, courseOf, nearHamlet, buildCottage, placeHamlet, HMESH, MB: () => MB, SH: () => SH })`, {
  matchMedia: () => ({ matches: false }), navigator: { deviceMemory: 8 }, localStorage: { abyssal: String(level) }, location: { search: '' }, URLSearchParams, console,
});
const plain = (x) => JSON.parse(JSON.stringify(x)); // arrays made in the vm have another prototype
const place = (H) => {
  const added = [], b = (x, z) => (x - H.HAM.x) * Math.sin(H.HAM.yaw) + (z - H.HAM.z) * Math.cos(H.HAM.yaw), g = (x, z) => (b(x, z) < -14 ? -27 : -46);
  H.placeHamlet(g, (x, y, z) => y < g(x, z), (...a) => added.push(a)); return added;
};

test('wallRuns cuts openings out of the courses that cross them, and only those', () => {
  const H = load(), door = [[-0.5, 0.5, 0, 2]];
  assert.deepEqual(plain(H.wallRuns(-3, 3, 0.5, 0.8, door)), [[-3, -0.5], [0.5, 3]]);
  assert.deepEqual(plain(H.wallRuns(-3, 3, 2.1, 2.4, door)), [[-3, 3]]);
  assert.deepEqual(plain(H.wallRuns(-0.4, 0.4, 0.5, 0.8, door)), [], 'a course inside the opening is gone');
});

test('the river never runs uphill, whatever the banks do', () => {
  const H = load(), banks = Array.from({ length: 60 }, (_, i) => -46 + Math.sin(i * 0.7) * 0.8), L = H.riverLevels(banks, banks.map((b) => b - 2));
  for (let i = 1; i < L.length; i++) assert.ok(L[i] <= L[i - 1] + 1e-9, `rises at ${i}`);
});

test('the course passes through its ends, evenly stepped', () => {
  const H = load(), C = H.courseOf(H.RIVER, 0.5), end = H.RIVER.at(-1);
  assert.ok(Math.hypot(C.at(-1)[0] - end[0], C.at(-1)[1] - end[1]) < 0.6);
  for (let i = 1; i < C.length; i++) assert.ok(Math.abs(C[i][4] - C[i - 1][4] - 0.5) < 0.15);
});

test('no two cottages are the same, and every part names a real material', () => {
  const H = load(), M = H.COTTAGES.map((c) => H.buildCottage(...c.slice(3)).mesh);
  assert.equal(new Set(M.map((m) => m.p.length)).size, 3);
  for (const m of M) {
    assert.ok(m.i.length / 3 > 5000, 'built of many parts');
    assert.ok(m.p.every(Number.isFinite) && m.i.every((i) => i < m.aux.length));
    assert.ok(m.aux.every((a) => a > 0 && a < 1));
    assert.equal(new Set(m.aux.map((a) => Math.floor(a * 8))).size, 8, 'uses all eight materials');
  }
});

for (const level of [0, 1, 2]) test(`placement at detail ${level}: finite buffers in the shaders' layouts, one mesh, eight lamps`, () => {
  const H = load(level), added = place(H), { flow, fx, lamps, mesh } = H.HAM;
  assert.equal(added.length, 1); assert.equal(added[0][0], H.HMESH());
  assert.equal(lamps.length, 8, 'as many as struct G has room for');
  assert.equal(flow.vb.length % 12, 0); assert.equal(fx.length % 8, 0); assert.equal(H.SH().length % 12, 0); assert.equal(H.MB().length % 7, 0);
  assert.ok(flow.vb.every(Number.isFinite) && fx.every(Number.isFinite) && new Float32Array(mesh.vb).length > 0);
  const nv = flow.vb.length / 12; assert.ok(flow.ib.every((i) => i < nv));
  const kinds = new Set(); for (let i = 7; i < fx.length; i += 8) kinds.add(fx[i]); assert.deepEqual([...kinds].sort(), [0, 1, 2], 'fireflies, smoke and spray');
});

test('kept clear: houses, water and the fall; not the open plain', () => {
  const H = load();
  for (const c of H.COTTAGES) assert.ok(H.nearHamlet(H.hx(c[0], c[1]), H.hz(c[0], c[1]), 0));
  for (const p of H.RIVER) assert.ok(H.nearHamlet(H.hx(...p), H.hz(...p), 0));
  assert.ok(H.nearHamlet(H.HAM.x, H.HAM.z, 9)); assert.equal(H.nearHamlet(10, 7, 9), false);
});
