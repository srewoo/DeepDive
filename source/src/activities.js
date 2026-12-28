// ============================================================================
// activities: lighting the hamlet, finding lost things, photographing animals, keeping a whale company
// ============================================================================
// Runs after progress.js. The rules and lists are in deeds.js. deeds(dt) runs every frame of a dive, look() five times a
// second. Saved: abyssalLanterns, abyssalLost, abyssalAlbum (stars and a small picture each), abyssalWhale, abyssalHamlet.
let lanterns = okBits(readJ('abyssalLanterns', 0), NLAMP), whaleT = 0, whaleFriend = readJ('abyssalWhale', 0) === 1, metHamlet = readJ('abyssalHamlet', 0) === 1;
const lost = new Set(okLost(readJ('abyssalLost', []))), album = okAlbum(readJ('abyssalAlbum', {}));
const allLit = () => countBits(lanterns) === NLAMP, animals = () => Object.keys(album).length;
const hamDist = () => hypot(HAM.x - F[CX], HAM.z - F[CZ]);

// ---------------------------------------------------------------- the lanterns
// lamps 0-2 are the cottages (dark until every lantern burns, then one after another), 3-7 the lanterns
const glowAt = new Float64Array(3).fill(allLit() ? 0 : Infinity);
function lampGlow(dt) { // from frame(), behind the menu too
  const k = 1 - exp(-dt * 2.2), now = performance.now();
  for (let i = 0; i < HAM.lamps.length; i++) { const on = i < 3 ? now >= glowAt[i] : lanterns >> i - 3 & 1, o = 103 + i * 4; UB[o] += ((on ? HAM.lamps[i][3] : 0) - UB[o]) * k; }
}
for (let i = 0; i < HAM.lamps.length; i++) UB[103 + i * 4] = (i < 3 ? allLit() : lanterns >> i - 3 & 1) ? HAM.lamps[i][3] : 0;
function lightLantern(i) {
  lanterns |= 1 << i; keep('abyssalLanterns', lanterns); ding(); drawDeeds();
  const n = countBits(lanterns); if (n < NLAMP) { toast(`Lantern lit · ${n} / ${NLAMP}`, 1, 'lantern'); return; }
  const t = performance.now(); for (let h = 0; h < 3; h++) { glowAt[h] = t + 1800 + h * 900; setTimeout(ding, 1800 + h * 900); }
  LIGHT = 4; keep('abyssalLight', LIGHT);
  toast('Every lantern is lit, and somebody is home · G changes the light', 1, 'lantern');
  toast(`The keepers have lost ${LOST.length - lost.size} things to the sea · they are on your map now`, 1);
}
// ---------------------------------------------------------------- lost things
function takeLost(i) {
  lost.add(LOST[i][0]); keep('abyssalLost', JSON.stringify([...lost])); ding(); hideFind(i); drawDeeds();
  toast(`Found: ${LOST[i][0]} · ${lost.size} / ${LOST.length} lost things`, 1);
  if (lost.size === LOST.length) { setTimeout(ding, 700); toast('Everything is found · the keepers will never forget you', 1); }
}
const hideFind = (i) => { FIND.fx[i * 8 + 6] = 0; Q.writeBuffer(vbFindFx, 0, FIND.fx); FIND.gone[i] = 1; };
LOST.forEach((l, i) => { if (lost.has(l[0])) hideFind(i); });

// ---------------------------------------------------------------- animals: where they are (as in effects W_CRE / vsManta), what is in the frame
const AP = new Float64Array(3), SHOT = { k: -1, s: 0, d: 0 };
function creAt(o) {
  const D = Wd.cre.data, w = D[o + 7], ph = D[o + 8], t = F[TIME], p = D[o + 11];
  if (p > 1.5) { AP[0] = D[o]; AP[1] = D[o + 1]; AP[2] = D[o + 2]; } else if (p > 0.5) { const th = w * t + ph, r = D[o + 4] + D[o + 6] * sin(0.37 * w * t + ph); AP[0] = cos(th) * r; AP[1] = D[o + 1] + D[o + 5] * sin(0.5 * w * t + ph); AP[2] = sin(th) * r; } else { AP[0] = D[o] + D[o + 4] * sin(w * t + ph); AP[1] = D[o + 1] + D[o + 5] * sin(1.7 * w * t + 2 * ph); AP[2] = D[o + 2] + D[o + 6] * sin(0.83 * w * t + 3 * ph); }
}
function mantaAt(o) { const D = Wd.mantas, ta = F[TIME] * D[o + 5] + D[o + 4], R = D[o + 3]; AP[0] = D[o] + R * cos(ta); AP[1] = D[o + 1] + 2.5 * sin(2 * ta + D[o + 7]); AP[2] = D[o + 2] + R * 0.75 * sin(ta); }
const inRock = (x, y, z) => { if (monSD(x, y, z, 1) > 0) return true; if (max(abs(x), abs(z)) > 186) return ohAt(x, z) > y; const i = (x - OX) / VS - CO | 0, j = (y - OY) / VS | 0, k = (z - OZ) / VS - CO | 0; return j > 3 && j < NY - 8 && cv(i, j, k) > 0; };
function clearTo(d) { for (let s = 2; s < d - 1.5; s += 1.5) { const k = s / d; if (inRock(F[CX] + (AP[0] - F[CX]) * k, F[CY] + (AP[1] - F[CY]) * k, F[CZ] + (AP[2] - F[CZ]) * k)) return false; } return true; }
// the animal at AP as a picture: keeps the best one in SHOT
function judge(k, scale) {
  const dx = AP[0] - F[CX], dy = AP[1] - F[CY], dz = AP[2] - F[CZ], z = dx * F[FX] + dy * F[FY] + dz * F[FZ], d = hypot(dx, dy, dz);
  if (z < 0.5 || d > ANIMALS[k][3]) return;
  const x = (dx * F[RX] + dz * F[RZ]) / (z * TANH * W / H), y = (dx * F[UX] + dy * F[UY] + dz * F[UZ]) / (z * TANH), s = photoStars(ANIMALS[k][2] * scale / (d * 2 * TANH), max(abs(x), abs(y)));
  const fresh = album[ANIMALS[k][0]] ? 0 : 4; // a kind not in the album yet comes first
  if (s && s + fresh > SHOT.s + (SHOT.k >= 0 && !album[ANIMALS[SHOT.k][0]] ? 4 : 0) && clearTo(d)) { SHOT.k = k; SHOT.s = s; SHOT.d = d; }
}
function frameAnimals() {
  SHOT.k = -1; SHOT.s = 0;
  const D = Wd.cre.data; for (let k = 0; k < NKIND; k++) { const [a, n] = Wd.cre.ranges[k]; for (let i = a; i < a + n; i++) { const o = i * 12; if (D[o + 11] > 2.5) continue; creAt(o); judge(k, D[o + 3]); } }
  for (let o = 0; o < Wd.mantas.length; o += 8) { mantaAt(o); judge(6, Wd.mantas[o + 6]); }
  return SHOT.k;
}
let wantShot = false;
const film = document.createElement('canvas'); film.width = 256; film.height = 144;
const calm = matchMedia('(prefers-reduced-motion: reduce)');
function snap() { if (!menu && !dead && !AMB) wantShot = true; }
// right after render(), while the canvas still holds the frame
function develop() {
  wantShot = false; shutter(); if (!calm.matches) canvas.animate([{ filter: 'brightness(2.4)' }, { filter: 'none' }], 260);
  if (frameAnimals() < 0) { toast('No animal in the picture · get closer and look straight at one'); return; }
  const [key, name, , , fact] = ANIMALS[SHOT.k], s = SHOT.s, had = album[key], stars = '★'.repeat(s) + '☆'.repeat(3 - s);
  if (had && had.s >= s) { toast(`${name} ${stars} · your best is ${'★'.repeat(had.s)}`); return; }
  const g = film.getContext('2d'), ar = 16 / 9, w = min(W, H * ar), h = w / ar; g.drawImage(canvas, (W - w) / 2, (H - h) / 2, w, h, 0, 0, 256, 144);
  album[key] = { s, img: film.toDataURL('image/jpeg', 0.72) }; keep('abyssalAlbum', JSON.stringify(album)); drawDeeds(); ding();
  toast(had ? `A better picture: ${name} ${stars}` : `Photographed: ${name} ${stars} · ${animals()} / ${ANIMALS.length} animals`, 1);
  if (!had) toast(fact, 1);
  if (!had && animals() === ANIMALS.length) toast('Your album is complete · every animal in this sea', 1);
}

// ---------------------------------------------------------------- whales
const WHALE = new Float64Array(3); let whaleD = 1e9; // the nearest one
function nearestWhale() { whaleD = 1e9; const [a, n] = Wd.cre.ranges[0]; for (let i = a; i < a + n; i++) { creAt(i * 12); const d = hypot(AP[0] - F[CX], AP[1] - F[CY], AP[2] - F[CZ]); if (d < whaleD) { whaleD = d; WHALE.set(AP); } } }

// ---------------------------------------------------------------- every frame of a dive
function deeds(dt) {
  if (hamDist() < 60) for (let i = 0; i < NLAMP; i++) { const l = HAM.lamps[i + 3]; if (!(lanterns >> i & 1) && hypot(l[0] - F[CX], l[2] - F[CZ]) < 3.2 && abs(l[1] - F[CY]) < 4) lightLantern(i); }
  for (let i = 0; i < FIND.at.length; i++) { const p = FIND.at[i]; if (!FIND.gone[i] && hypot(p[0] - F[CX], p[2] - F[CZ]) < 3 && abs(p[1] - F[CY]) < 4) takeLost(i); }
  nearestWhale();
  if (!whaleFriend) {
    whaleT = followStep(whaleT, whaleD, dt);
    if (whaleT >= FOLLOW_T) { whaleFriend = true; keep('abyssalWhale', 1); sing(); setTimeout(ding, 1200); drawDeeds(); toast('The whale sings to you · your map always shows the nearest one now', 1); }
  }
}
// ---------------------------------------------------------------- five times a second: the line at the foot of the screen, meeting the hamlet
const pr = $('pr');
function look() {
  const on = !menu && !tour && !AMB && !dead; let t = '';
  if (on) {
    if (!metHamlet && hamDist() < 45) { metHamlet = true; keep('abyssalHamlet', 1); if (!allLit()) toast('The lantern hamlet · it has gone dark. Swim up to its five lanterns', 1); }
    if (!whaleFriend && whaleT > 1) t = `${whaleD <= FOLLOW_R ? 'Swimming with the whale' : 'Stay with the whale'} · ${floor(whaleT)} / ${FOLLOW_T} s`;
    if (frameAnimals() >= 0) { const a = ANIMALS[SHOT.k], h = album[a[0]]; if (!h || SHOT.s > h.s) t += `${t ? '  |  ' : ''}${mob ? 'Tap' : 'F'} · photograph the ${a[1].toLowerCase()} ${'★'.repeat(SHOT.s)}`; }
  }
  if (pr.textContent !== t) pr.textContent = t; pr.hidden = !t;
}
setInterval(look, 200); pr.onclick = snap;

// ---------------------------------------------------------------- for the radar (play.js): where to go first, and what to mark
// a new diver, or anyone at the hamlet, is led to the lanterns that are still dark: [x, z, name] or null
function guide() {
  if (allLit() || (nSeen() && hamDist() > 60)) return null;
  if (hamDist() > 40) return [HAM.x, HAM.z, 'Lantern hamlet'];
  let b = null, bd = 1e9; for (let i = 0; i < NLAMP; i++) { const l = HAM.lamps[i + 3], d = hypot(l[0] - F[CX], l[2] - F[CZ]); if (!(lanterns >> i & 1) && d < bd) { bd = d; b = [l[0], l[2], 'Dark lantern']; } }
  return b;
}
function marks(put, range) { // put(x, z, colour, shape, keep on the rim)
  put(HAM.x, HAM.z, '#ffb057', 1);
  FIND.at.forEach((p, i) => { if (!FIND.gone[i] && (allLit() || hypot(p[0] - F[CX], p[2] - F[CZ]) < 60)) put(p[0], p[2], '#ff9fc4', 2); });
  if (whaleD < 1e8) put(WHALE[0], WHALE[2], '#a9d4ff', 3, whaleFriend);
}

// ---------------------------------------------------------------- menu and dive log
function drawDeeds() {
  $('vh').textContent = `${countBits(lanterns)} / ${NLAMP}`;
  const el2 = (t, txt, c) => Object.assign(document.createElement(t), { textContent: txt ?? '', className: c ?? '' });
  const card = (name, n, of, text, done) => { const li = el2('li', null, n >= of ? 'on' : ''), bar = el2('i'); bar.style.setProperty('--k', (n / of).toFixed(3)); li.append(el2('b', name), el2('span', n >= of ? done : text), bar); return li; };
  const left = LOST.filter((l) => !lost.has(l[0]));
  $('lga').replaceChildren(
    card('Lantern hamlet', countBits(lanterns), NLAMP, `${countBits(lanterns)} / ${NLAMP} lanterns lit · 90 m from the start, by the river`, 'Every lantern burns. Key 7 takes you there.'),
    card('Lost things', lost.size, LOST.length, `${lost.size} / ${LOST.length} found · ${allLit() ? `next: ${left[0]?.[0]}, ${left[0]?.[1]}` : 'light the hamlet to see them on your map'}`, 'All of the keepers’ things are found.'),
    card('Swim with a whale', whaleFriend ? 1 : 0, 1, `Stay within ${FOLLOW_R} m of one for a minute · they cross the open water 500 m out`, 'The whales know you.'),
    card('Animal album', animals(), ANIMALS.length, `${animals()} / ${ANIMALS.length} photographed · ${mob ? 'tap the prompt' : 'press F'} when one is in view`, 'Every animal is in your album.'),
  );
  $('lgp').replaceChildren(...ANIMALS.map(([k, name]) => {
    const p = album[k], f = el2('figure', null, p ? 'on' : ''); if (p?.img) f.append(Object.assign(new Image(), { src: p.img, alt: `Your picture: ${name}` })); else f.append(el2('span', '?'));
    f.append(el2('figcaption', p ? `${name} ${'★'.repeat(p.s)}` : name)); return f;
  }));
}
drawDeeds();
