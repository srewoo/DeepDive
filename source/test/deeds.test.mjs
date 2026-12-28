// Tests for src/deeds.js (rules of the activities) and src/finds.js (the lost things' models and places).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const read = (f) => readFileSync(new URL(`../src/${f}.js`, import.meta.url), 'utf8');
const D = vm.runInNewContext(`${read('deeds')}\n;({ NLAMP, LOST, ANIMALS, photoStars, FOLLOW_R, FOLLOW_T, followStep, okBits, okLost, okAlbum, countBits })`);
const plain = (x) => JSON.parse(JSON.stringify(x));

test('photoStars: nothing for a speck or the edge, three for close and centred', () => {
  assert.equal(D.photoStars(0.04, 0), 0); assert.equal(D.photoStars(0.5, 0.9), 0); assert.equal(D.photoStars(NaN, 0), 0);
  assert.equal(D.photoStars(0.06, 0), 1, 'far but in the frame'); assert.equal(D.photoStars(0.3, 0.6), 2, 'close, off centre');
  assert.equal(D.photoStars(0.12, 0.1), 2, 'centred, not close'); assert.equal(D.photoStars(0.3, 0.1), 3);
});

test('following a whale takes a minute beside it; falling behind costs time slowly and never goes below zero', () => {
  let t = 0; for (let i = 0; i < 599; i++) t = D.followStep(t, 20, 0.1); assert.ok(t < D.FOLLOW_T);
  for (let i = 0; i < 5; i++) t = D.followStep(t, 20, 0.1); assert.equal(t, D.FOLLOW_T);
  assert.equal(D.followStep(10, D.FOLLOW_R + 1, 2), 9); assert.equal(D.followStep(0.5, 999, 5), 0);
});

test('damaged saves are cleaned, good ones kept', () => {
  for (const v of ['7', null, -1, 1.5, {}]) assert.equal(D.okBits(v, 5), 0);
  assert.equal(D.okBits(0b1100101, 5), 0b101, 'bits past the last lantern are dropped');
  assert.deepEqual(plain(D.okLost(['Spyglass', 'Sword', 3, 'Spyglass'])), ['Spyglass']); assert.deepEqual(plain(D.okLost('Spyglass')), []);
  const img = 'data:image/jpeg;base64,/9j/4AAQ==';
  assert.deepEqual(plain(D.okAlbum({ whale: { s: 2, img }, shark: { s: 9, img }, ray: { s: 1, img: 'https://example.com/x.jpg' }, kraken: { s: 3, img } })), { whale: { s: 2, img }, ray: { s: 1, img: '' } });
  assert.deepEqual(plain(D.okAlbum(null)), {}); assert.equal(D.countBits(0b10110), 3);
});

test('the lists are whole: names once each, the animals in the order of the creature kinds', () => {
  assert.equal(new Set(D.LOST.map((l) => l[0])).size, 12);
  assert.deepEqual(plain(D.ANIMALS.map((a) => a[0])), ['whale', 'shark', 'ray', 'turtle', 'seahorse', 'jelly', 'manta']);
});

test('the lost things: a sound model each, laid on allowed ground in the right region', () => {
  const G = vm.runInNewContext(`${['quality', 'deeds', 'math', 'world', 'wonders', 'landmarks', 'hamlet', 'finds', 'creatures'].map(read).join('\n')}\n;({ FIND, REGC, REGIONS, LOST, HAM, meshFinds, placeFinds })`, {
    matchMedia: () => ({ matches: false }), navigator: { deviceMemory: 8 }, localStorage: {}, location: { search: '' }, URLSearchParams, console });
  const M = G.meshFinds(); assert.equal(M.length, G.LOST.length);
  for (const m of M) { const f = new Float32Array(m.vb); assert.ok(m.nv > 50 && m.ib.every((i) => i < m.nv)); for (let i = 0; i < m.nv * 4; i += 4) assert.ok([f[i], f[i + 1], f[i + 2]].every((v) => Math.abs(v) < 1.2)); }
  G.placeFinds((x, z) => (Math.floor(x) % 2 ? null : [-46, 1])); // half the seabed is not allowed
  assert.equal(G.FIND.at.length, 12); assert.equal(G.FIND.inst.length, 144); assert.equal(G.FIND.fx.length, 96);
  G.FIND.at.forEach(([x, , z], i) => { assert.equal(Math.floor(x) % 2 === 0, true); if (i > 3) { assert.equal(G.LOST[i][1], G.REGIONS[i - 4][0]); assert.ok(Math.hypot(x - G.REGC[i - 4][0], z - G.REGC[i - 4][1]) < 300); } });
  assert.ok(Math.hypot(G.FIND.at[0][0] - G.HAM.x, G.FIND.at[0][2] - G.HAM.z) < 40, 'the first is by the hamlet');
});
