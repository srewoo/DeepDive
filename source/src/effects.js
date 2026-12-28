// ============================================================================
// WGSL for the moving things of the hamlet and the hub: brine water, smoke, spray, fireflies
// ============================================================================

// ---------------------------------------------------------------- the brine river and its fall (geometry from hamlet.js)
const W_FLOW = S_B + /*wgsl*/`
struct VO { @builtin(position) cp: vec4f, @location(0) wp: vec3f, @location(1) u: f32, @location(2) d: vec3f, @location(3) s: f32, @location(4) k: vec4f };
@vertex fn vs(@location(0) a: vec4f, @location(1) b: vec4f, @location(2) c: vec4f) -> VO {
  var o: VO; var p = a.xyz; let t = g.cam.w;
  // the sheet billows a little; the river's surface heaves
  if (c.y > .5) { p += vec3f(g.lc.x - p.x, 0., g.lc.z - p.z) * .004 * sin(b.w * 1.3 - t * 5. + a.w * 2. + c.w * 9.) * ss(1., 6., b.w); }
  else { p.y += .025 * sin(b.w * 1.9 - t * 2.4 + a.w * 2.) + .015 * sin(b.w * 3.7 - t * 3.1 - a.w * 5.); }
  o.cp = g.vp * vec4f(p, 1.); o.wp = p; o.u = a.w; o.d = b.xyz; o.s = b.w; o.k = c;
  return o;
}
@fragment fn fs(i: VO) -> @location(0) vec4f {
  let t = g.cam.w; let fall = i.k.y; let sp = i.k.z; let wd = mix(3.4, 2.1, fall); let x = i.u * wd;
  // two copies of the ripples, each carried along with the flow for a while and then swapped, so they never smear
  let p0 = fract(t * .35); let p1 = fract(t * .35 + .5); let w = abs(p0 * 2. - 1.);
  let fl = sp * (1. - .45 * i.u * i.u) * 2.86;
  let q = vec2f(x, i.s) * .23 + i.k.w;
  let r0 = textureSample(tW, sR, q - vec2f(0., fl * p0 * .23)); let r1 = textureSample(tW, sR, q + vec2f(.37, .11) - vec2f(0., fl * p1 * .23));
  let f0 = textureSample(tD, sR, (vec2f(x * 1.5, i.s) - vec2f(0., fl * p0)) * .17); let f1 = textureSample(tD, sR, (vec2f(x * 1.5, i.s) - vec2f(0., fl * p1)) * .17 + .5);
  // the fall: long threads, stretched by their speed
  let s1 = textureSample(tD, sR, vec2f(x * .31 + i.k.w, i.s * .035 - t * sp * .03)).b; let s2 = textureSample(tD, sR, vec2f(x * .83 + .4, i.s * .075 - t * sp * .062)).a; let s3 = textureSample(tD, sR, vec2f(x * 1.9, i.s * .16 - t * sp * .13)).b;
  let sl = mix(r0.ba, r1.ba, w); let fo = mix(f0.b, f1.b, w) * .6 + mix(f0.a, f1.a, w) * .4;
  let V = normalize(g.cam.xyz - i.wp); let L = g.sun.xyz; let z = zone(i.wp); let vv = vol(i.wp + vec3f(0., 1.5, 0.));
  let D = normalize(i.d); let S = normalize(cross(D, vec3f(0., 1., 0.)) + vec3f(1e-4, 0., 0.)); var N = normalize(cross(S, D)); if (N.y < 0.) { N = -N; }
  N = normalize(N + (S * sl.x + D * sl.y) * 2.2 + (S * (s2 - .5) + N * 0.) * fall);
  let E = sunE(i.wp.y, z) * shadow4(i.wp + vec3f(0., .3, 0.)); let A = amb(i.wp, vec3f(0., 1., 0.), vv.g, z);
  let ndv = abs(dot(N, V)); let F = .04 + .96 * pow(1. - ndv, 5.);
  let dep = i.k.x;
  let foam = sat(ss(.60, .80, fo + .34 * ss(.45, .02, dep) + .30 * ss(7., .5, i.s) + .1 * (r0.r + r1.r)));
  let th = ss(.30, .66, s1 * .5 + s2 * .3 + s3 * .3 + .10 * ss(8., 18., i.s));
  let body = mix(vec3f(.08, .34, .36), vec3f(.008, .075, .13), sat(dep * .75));
  var c = body * (E * .55 + A * 1.5);
  c = mix(c, vec3f(.80, .93, .95) * (E * .55 + A * 1.15), max(foam * .8 * (1. - fall), fall * (.45 + .55 * th)) );
  c *= 1. + fall * (.25 + .5 * th);
  let H = normalize(V + L); let rf = reflect(-V, N);
  c += (amb(i.wp, rf, vv.g, z) + side(i.wp, rf, 1., z)) * F * 1.6 * (1. - fall * .7);
  c += E * (pow(sat(dot(N, H)), 160.) * 5. + pow(sat(dot(N, H)), 24.) * .3) * (1. - .8 * fall);
  c += lamps(i.wp, N, V, mix(body, vec3f(.45), max(foam * .6, fall * th)), .24, .1) * .6;
  let edge = mix(ss(1., .72, abs(i.u) + (fo - .5) * .5) * ss(.2, 2.2, i.s + (fo - .5) * 2.), ss(1., .55, abs(i.u) + (s1 - .5) * 1.1 + (s2 - .5) * .5), fall);
  let ar = mix(.42, .93, sat(dep * 1.1)) * ss(-.02, .10, dep);
  let al = mix(max(ar, foam * .85 * ss(-.05, .06, dep)) * edge, edge * (.42 + .56 * th) * ss(0., 1.6, i.s + (s2 - .5) * 2.), fall);
  return vec4f(fin(fog(c, i.wp, z)).rgb * al, al * ss(230., 185., length(i.wp - g.cam.xyz)));
}
`;

// ---------------------------------------------------------------- particles: fireflies (0), chimney smoke (1), spray (2)
// a: home, spread | b: seed, hue, size, kind. Premultiplied, so fireflies add light and smoke covers.
const W_FX = S_B + /*wgsl*/`
struct VO { @builtin(position) cp: vec4f, @location(0) uv: vec2f, @location(1) @interpolate(flat) c: vec4f, @location(2) @interpolate(flat) k: vec4f, @location(3) wp: vec3f };
@vertex fn vs(@builtin(vertex_index) vi: u32, @location(0) a: vec4f, @location(1) b: vec4f) -> VO {
  var o: VO; let q = vec2f(f32(vi & 1u), f32(vi >> 1u)) * 2. - 1.; let t = g.cam.w; let sd = b.x * 97.; let kind = i32(b.w + .5);
  var p = a.xyz; var sz = b.z; var c = vec4f(0.); var rot = 0.; let d0 = distance(p, g.cam.xyz);
  if (d0 > select(140., 75., kind == 0)) { o.cp = vec4f(0., 0., 2., 1.); return o; }
  let z = zone(p); let d = SIG * d0;
  if (kind == 0) {
    // a wandering path, and a slow flash with a long dark pause, as sea fireflies do
    p += a.w * vec3f(sin(t * .31 + sd) + .4 * sin(t * .83 + sd * 3.), .35 * sin(t * .47 + sd * 2.) + .12 * sin(t * 1.9 + sd), cos(t * .27 + sd * 1.7) + .4 * cos(t * .71 + sd * 5.));
    let f = fract(t * (.11 + .1 * hs(sd)) + b.y * 7.3); let fl = ss(0., .10, f) * ss(.62, .16, f);
    let e = distance(p, g.cam.xyz); let s2 = max(sz, e * .0017);
    c = vec4f(mix(vec3f(.62, 1., .16), vec3f(.12, .75, 1.), step(.72, b.y)) * (.05 + fl) * (.5 + 7. * g.fx.z) * 5. * (sz / s2) * (sz / s2) * exp(-SIG * e) * ss(.5, 1.6, e), 0.);
    sz = s2 * 3.;
  } else if (kind == 1) {
    let l = fract(t * .055 + b.x); let h = l * 10.;
    p += vec3f(sin(h * .5 + t * .16 + sd * .05) * .13 * h + h * .16, h, cos(h * .43 + t * .13) * .12 * h) + (hs(sd) - .5) * vec3f(.5, 0., .4) * h * .25;
    sz *= .22 + 1.5 * l; rot = sd + t * .15;
    let al = ss(0., .06, l) * pow(1. - l, 1.5) * .46;
    c = vec4f(vec3f(.62, .66, .68) * (sunE(p.y, z) * .35 * shadow1(p) + amb(p, vec3f(0., 1., 0.), 1., z) * 1.1) + LAMP * g.fx.z * .5 * ss(.35, 0., l), al);
  } else if (kind == 3) {
    // over a lost thing: a golden star that swells and turns, brighter the further off it is seen
    let pu = .6 + .4 * sin(t * 2.1 + sd); p.y += .08 * sin(t * 1.1 + sd); rot = t * .25 + sd;
    c = vec4f(vec3f(1., .72, .28) * pu * (1.1 + 1.2 * g.fx.z) * exp(-SIG * d0 * .5), 0.); sz = sz * (.8 + .3 * pu) * max(1., d0 / 22.);
  } else {
    let l = fract(t * (.42 + .3 * hs(sd)) + b.x); let an = b.y * TAU;
    p += vec3f(cos(an) * a.w * l * 1.1, (2.6 * l - 2.4 * l * l) * a.w * .75, sin(an) * a.w * l * 1.1);
    sz *= .16 + 1.05 * l; rot = sd;
    c = vec4f(vec3f(.85, .96, 1.) * (sunE(p.y, z) * .5 * shadow1(p) + amb(p, vec3f(0., 1., 0.), 1., z) * 1.2), ss(0., .08, l) * (1. - l) * .62);
  }
  let r = vec2f(q.x * cos(rot) - q.y * sin(rot), q.x * sin(rot) + q.y * cos(rot));
  let w = p + (g.right.xyz * r.x + g.up.xyz * r.y) * sz;
  o.cp = g.vp * vec4f(w, 1.); o.uv = q; o.c = c; o.k = vec4f(b.x, z, f32(kind), 0.); o.wp = w;
  o.c.a *= ss(.6, 3., distance(p, g.cam.xyz));
  return o;
}
@fragment fn fs(i: VO) -> @location(0) vec4f {
  let r = dot(i.uv, i.uv); let n = textureSample(tD, sR, i.uv * .11 + i.k.x * 7.); let edge = 1. - ss(.75, 1., r);
  if (i.k.z > 2.5) { let a = abs(i.uv); return vec4f(min(i.c.rgb * (exp(-r * 30.) * 2.5 + .30 * exp(-r * 5.) + .9 * exp(-min(a.x, a.y) * 38.) * exp(-max(a.x, a.y) * 4.)) * edge, vec3f(16.)), 0.); }
  if (i.k.z < .5) { return vec4f(min(i.c.rgb * (exp(-r * 26.) + .10 * exp(-r * 4.)) * edge, vec3f(16.)), 0.); }
  let al = i.c.a * ss(1., .05, r + (n.b - .5) * 1.5) * edge;
  return vec4f(fin(fog(i.c.rgb * (.75 + .5 * n.a), i.wp, i.k.y)).rgb * al, al);
}
`;
