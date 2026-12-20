import { STEELS, PATTERNS, GRINDS, FINISHES, METALS, HANDLES, TEMPLATES } from './data.js';
import { clamp, lerp } from './game.js';

export const byId = (arr, id) => arr.find(x => x.id === id) || arr[0];

export function newDesign(tplId = 'chef') {
  const t = byId(TEMPLATES, tplId);
  return {
    name: '',
    template: t.id,
    L: t.L,
    spine: t.spine.slice(),
    edge: t.edge.slice(),
    tip: t.tip,
    thick: t.thick,
    grind: t.grind,
    fuller: false,
    steel: '1084',
    pattern: 'random',
    guard: t.guard,
    guardMat: 'brass',
    handleShape: t.handle,
    handleMat: 'walnut',
    hl: t.hl,
    pommel: false,
    finish: 'satin',
  };
}

export function applyTemplate(d, tplId) {
  const t = byId(TEMPLATES, tplId);
  d.template = t.id;
  d.L = t.L;
  d.spine = t.spine.slice();
  d.edge = t.edge.slice();
  d.tip = t.tip;
  d.thick = t.thick;
  d.grind = t.grind;
  d.guard = t.guard;
  d.handleShape = t.handle;
  d.hl = t.hl;
}

export function defaultCraft(d) {
  const s = byId(STEELS, d.steel);
  return {
    layers: 256,
    pat: defaultPat(d),
    q: { weld: 0.75, forge: 0.75, ht: 0.75, grind: 0.75, fit: 0.75, sharpen: 0.75 },
    hrc: s.hard - 1,
    tough: s.tough,
    etch: d.finish === 'etched' ? 0.85 : 0.6,
    flaws: [],
    seed: 7,
  };
}

export function defaultPat(d) {
  return {
    ladder: [0.15, 0.3, 0.45, 0.6, 0.75, 0.9].map(x => x * d.L),
    drops: dropsGrid(d),
    twist: 4,
    tiles: [true, false, true, false, true, false, true, false],
    wave: true,
  };
}

function dropsGrid(d) {
  const out = [];
  for (let i = 1; i < 6; i++) out.push({ u: (i / 6) * d.L, v: 0 });
  return out;
}

function cr(p0, p1, p2, p3, t) {
  const t2 = t * t, t3 = t2 * t;
  return 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
}

function curve(ys, t) {
  const n = ys.length - 1;
  const f = t * n;
  const i = Math.min(n - 1, Math.floor(f));
  const lt = f - i;
  const g = k => (k < 0 ? ys[0] : k > n ? 2 * ys[n] - ys[n - 1] : ys[k]);
  return cr(g(i - 1), g(i), g(i + 1), g(i + 2), lt);
}

export function profile(d, n = 72) {
  const top = [d.spine[0], d.spine[1], d.spine[2], d.spine[3], d.spine[4], d.tip];
  const bot = [d.edge[0], d.edge[1], d.edge[2], d.edge[3], d.edge[4], d.tip];
  const xs = [], ts = [], bs = [];
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    let a = curve(top, t);
    let b = curve(bot, t);
    if (a < b) { const m = (a + b) / 2; a = m; b = m; }
    xs.push(t * d.L);
    ts.push(a);
    bs.push(b);
  }
  return { xs, top: ts, bot: bs, n };
}

export function morphProfile(d, m, n = 72) {
  const p = profile(d, n);
  const h0 = p.top[0] - p.bot[0];
  const c0 = (p.top[0] + p.bot[0]) / 2;
  let avgH = 0;
  for (let i = 0; i < n; i++) avgH += p.top[i] - p.bot[i];
  avgH /= n;
  const hb = Math.max(0.8, Math.min(h0, avgH * 0.85)) / 2;
  const Lb = d.L * 0.58;
  const mean = m.reduce((a, b) => a + b, 0) / m.length;
  const xs = [], ts = [], bs = [];
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const f = t * (m.length - 1);
    const k = Math.min(m.length - 2, Math.floor(f));
    const pr = clamp(lerp(m[k], m[k + 1], f - k), 0, 1);
    xs.push(lerp(t * Lb, p.xs[i], mean));
    ts.push(lerp(c0 + hb, p.top[i], pr));
    bs.push(lerp(c0 - hb, p.bot[i], pr));
  }
  return { xs, top: ts, bot: bs, n, len: lerp(Lb, d.L, mean) };
}

export function geometry(d) {
  const p = profile(d, 96);
  const dx = d.L / (p.n - 1);
  let area = 0, mx = 0, hmax = 0, wig = 0;
  for (let i = 0; i < p.n; i++) {
    const h = p.top[i] - p.bot[i];
    area += h * dx;
    mx += p.xs[i] * h * dx;
    hmax = Math.max(hmax, h);
    if (i > 1 && i < p.n - 1) {
      wig += Math.abs(p.top[i] - 2 * p.top[i - 1] + p.top[i - 2]) + Math.abs(p.bot[i] - 2 * p.bot[i - 1] + p.bot[i - 2]);
    }
  }
  const comX = area > 0 ? mx / area : d.L / 2;
  const at = i => p.top[i], ab = i => p.bot[i];
  const k = Math.floor(p.n * 0.93);
  const dxT = p.xs[p.n - 1] - p.xs[k];
  const sTop = Math.atan2(Math.abs(at(p.n - 1) - at(k)), dxT);
  const sBot = Math.atan2(Math.abs(ab(p.n - 1) - ab(k)), dxT);
  const tipAngle = (sTop + sBot) * 180 / Math.PI;
  const h0 = p.top[0] - p.bot[0];
  const c0 = (p.top[0] + p.bot[0]) / 2;
  const tipCenter = (d.tip - c0) / Math.max(0.5, h0 / 2);
  const i5 = Math.floor(p.n * 0.5), i9 = Math.floor(p.n * 0.9);
  const belly = clamp((p.bot[i9] - p.bot[i5]) / Math.max(0.5, h0 / 2), 0, 2);
  return { p, area, comX, hmax, h0, c0, tipAngle, tipCenter, belly, wig: wig / p.n * 100 };
}

export function materialCost(d) {
  const s = byId(STEELS, d.steel);
  const g = geometry(d);
  const size = clamp(g.area * d.thick / 10 / 10, 0.6, 3);
  let c = s.cost * size;
  if (s.kind === 'dam' && d.pattern !== 'random') c += 10;
  c += byId(HANDLES, d.handleMat).cost * clamp(d.hl / 12, 0.7, 1.5);
  if (d.guard !== 'none') c += byId(METALS, d.guardMat).cost;
  if (d.pommel) c += byId(METALS, d.guardMat).cost * 0.6;
  return Math.round(c);
}

export function weights(d, g = geometry(d)) {
  const blade = g.area * (d.thick / 10) * 7.85 * 0.72;
  const hm = byId(HANDLES, d.handleMat);
  const handle = d.hl * 2.6 * 1.8 * hm.weight + d.hl * 0.6 * (d.thick / 10) * 7.85 * 2;
  const guard = d.guard === 'none' ? 0 : d.guard === 'bolster' ? 22 : 30;
  const pommel = d.pommel ? 28 : 0;
  const total = blade + handle + guard + pommel;
  const bal = (blade * g.comX - handle * d.hl / 2 - pommel * d.hl) / total;
  return { blade, handle, total, bal };
}

export function computeStats(d, craft = defaultCraft(d)) {
  const s = byId(STEELS, d.steel);
  const gr = byId(GRINDS, d.grind);
  const fin = byId(FINISHES, d.finish);
  const g = geometry(d);
  const w = weights(d, g);
  const q = craft.q;
  const quality = (q.weld + q.forge + q.ht + q.grind + q.fit + q.sharpen) / 6;
  const thin = clamp((7 - d.thick) / 5, 0, 1);
  const hn = clamp((craft.hrc - 52) / 16, 0, 1);
  const tn = clamp(craft.tough / 100, 0, 1);
  const flaws = craft.flaws.length;
  const lenN = clamp((d.L - 6) / 22, 0, 1);

  let sharpness = (0.36 * thin + 0.26 * hn + 0.38 * q.sharpen) * (gr.sharp / 0.92);
  let durability = 0.34 * (1 - thin) + 0.3 * tn + 0.12 * (gr.tough - 0.7) / 0.4 + 0.24 * q.forge;
  durability -= flaws * 0.07;
  if (g.tipAngle < 28) durability -= (28 - g.tipAngle) / 100;
  durability -= Math.max(0, d.L - 26) / 60 * (1 - (d.thick - 2) / 6);
  const slicing = 0.3 * lenN + 0.26 * thin + 0.16 * clamp(g.belly, 0, 1) + 0.28 * clamp(sharpness, 0, 1);
  const wN = clamp(w.blade / 420, 0, 1);
  const fwd = clamp(g.comX / Math.max(6, d.L) * 1.6 - 0.3, 0, 1);
  const chopping = 0.42 * wN + 0.18 * fwd + 0.15 * lenN + 0.25 * clamp(durability, 0, 1);
  const angN = clamp((75 - g.tipAngle) / 50, 0, 1);
  const cen = 1 - clamp(Math.abs(g.tipCenter) * 0.9, 0, 1);
  const piercing = 0.45 * angN + 0.28 * cen + 0.27 * clamp(sharpness, 0, 1);
  let balance = 1 - clamp(Math.abs(w.bal - 1.5) / 9, 0, 1);
  if (d.hl < 9) balance -= (9 - d.hl) * 0.08;
  if (d.hl < d.L * 0.35) balance -= 0.15;

  const dam = s.kind === 'dam';
  let patB = 0.3;
  if (dam) {
    const pb = byId(PATTERNS, d.pattern).beauty / 100;
    const lay = craft.layers;
    const layFit = d.pattern === 'mosaic' ? clamp(Math.log2(lay) / 14, 0.4, 1) : clamp(1 - Math.abs(Math.log2(lay) - 8) / 8, 0.35, 1);
    const show = d.finish === 'mirror' ? 0.35 : d.finish === 'etched' ? 1 : d.finish === 'black' ? 0.6 : 0.75;
    patB = pb * (0.35 + 0.65 * craft.etch) * layFit * show * (0.8 + 0.2 * s.prestige / 2);
  } else if (d.finish === 'mirror') {
    patB = 0.45;
  }
  const hm = byId(HANDLES, d.handleMat);
  let fitB = hm.beauty / 18;
  if (d.guard !== 'none') fitB = fitB * 0.7 + byId(METALS, d.guardMat).beauty / 15 * 0.3;
  if (d.pommel) fitB += 0.06;
  let beauty = 0.36 * patB + 0.22 * clamp(fitB, 0, 1) + 0.08 * fin.beauty / 10 + 0.34 * quality + 0.05 * (gr.beauty / 3);
  beauty -= clamp((g.wig - 1.2) / 20, 0, 0.25);
  beauty -= flaws * 0.04;
  if (d.fuller) beauty += 0.03;

  const out = {
    sharpness, durability, slicing, chopping, piercing, balance, beauty,
  };
  for (const k in out) out[k] = Math.round(clamp(out[k], 0, 1) * 100);
  out.quality = quality;
  out.weight = Math.round(w.total);
  out.balancePt = w.bal;
  out.geo = g;
  return out;
}

export function knifeValue(d, craft, stats = computeStats(d, craft)) {
  const s = byId(STEELS, d.steel);
  const cost = materialCost(d);
  const q = stats.quality;
  const avg = (stats.sharpness + stats.durability + stats.slicing + stats.chopping + stats.piercing + stats.balance) / 6;
  let patMul = 1;
  if (s.kind === 'dam') patMul = 1 + byId(PATTERNS, d.pattern).beauty / 200;
  const base = cost * 1.6 + 40;
  const mult = s.prestige * patMul * (0.35 + 1.6 * Math.pow(q, 1.5)) * (0.55 + stats.beauty / 100);
  let v = base * mult + avg * 1.4;
  v *= 1 - craft.flaws.length * 0.12;
  return Math.max(10, Math.round(v));
}

export function knifeClass(d) {
  const g = geometry(d);
  if (g.hmax > 6.5) return 'cleaver';
  if (Math.abs(g.tipCenter) < 0.18 && g.tipAngle < 55 && d.L > 9) return 'dagger';
  if (d.L < 9) return 'small knife';
  if (d.L > 30) return 'short sword';
  if (d.thick <= 3 && d.L >= 16 && g.h0 > 3.6) return "chef's knife";
  if (d.thick <= 2.6 && g.h0 < 2.6) return 'fillet knife';
  if (d.L >= 19 && d.thick >= 4.5) return 'bowie';
  if (d.L <= 14) return 'hunter';
  return 'utility knife';
}

function hash(x, y) {
  let h = x * 374761393 + y * 668265263;
  h = (h ^ (h >>> 13)) * 1274126177;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function vnoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), e = hash(xi + 1, yi + 1);
  return lerp(lerp(a, b, u), lerp(c, e, u), v);
}

export function fbm(x, y) {
  return vnoise(x, y) * 0.55 + vnoise(x * 2.1, y * 2.1) * 0.3 + vnoise(x * 4.3, y * 4.3) * 0.15;
}

function patternPhase(d, craft, u, v, h0, c0) {
  const f = clamp(0.95 * Math.log2(Math.max(2, craft.layers)), 1.6, 11);
  const pat = craft.pat;
  const sd = craft.seed || 0;
  const vv = v - c0;
  switch (d.pattern) {
    case 'ladder': {
      let ph = vv * f + 1.4 * fbm(u * 0.3 + sd, vv * 0.7);
      for (const p of pat.ladder) {
        const k = (u - p) / 0.5;
        ph += 3.2 * Math.exp(-k * k);
      }
      return ph;
    }
    case 'raindrop': {
      let best = 99;
      for (const dr of pat.drops) {
        const r = Math.hypot(u - dr.u, (vv - dr.v) * 1.2);
        if (r < best) best = r;
      }
      const R = Math.max(1.3, h0 * 0.5);
      const w = clamp(1 - best / R, 0, 1);
      return lerp(vv * f + fbm(u * 0.3 + sd, vv) * 1.2, best * f * 1.25, w * w * (3 - 2 * w));
    }
    case 'twist': {
      const per = d.L / Math.max(1, pat.twist * 2);
      const s = (((u / per) % 1) + 1) % 1 - 0.5;
      const r = Math.hypot(vv * 1.0, s * per * 0.9);
      return r * f * 1.1 + 0.6 * fbm(u * 0.5 + sd, vv * 0.5);
    }
    case 'mosaic': {
      const n = pat.tiles.length;
      let uu = u, vw = vv;
      if (pat.wave) { vw = vv + 0.45 * Math.sin(u * 1.4); uu = u + 0.3 * Math.sin(vv * 2.2); }
      const tw = d.L / n;
      const i = clamp(Math.floor(uu / tw), 0, n - 1);
      const row = vw > 0 ? 1 : 0;
      const flip = pat.tiles[i] !== (row === 1);
      const lu = uu - i * tw, lv = vw;
      const f2 = f * 0.85;
      const base = flip ? lu * f2 + Math.sin(lv * 3) * 0.6 : lv * f2 + Math.sin(lu * 3) * 0.6;
      return base + 0.5 * Math.sin(lu * f2 * 0.8) * Math.sin(lv * f2 * 0.8);
    }
    default:
      return vv * f + 2.2 * fbm(u * 0.22 + sd, vv * 0.55 + sd) + 0.8 * fbm(u * 0.6, vv * 1.5);
  }
}

const texCache = new Map();

function cacheKey(d, craft, ppcm, look) {
  return JSON.stringify([d.L, d.spine, d.edge, d.tip, d.steel, d.pattern, d.finish, d.grind, d.fuller, craft.layers, craft.pat, Math.round(craft.etch * 20), ppcm, look, craft.seed, craft.burns]);
}

export function bladeTexture(d, craft, ppcm, look = 'final') {
  const key = cacheKey(d, craft, ppcm, look);
  if (texCache.has(key)) return texCache.get(key);
  const p = profile(d, 96);
  let minY = Infinity, maxY = -Infinity;
  for (let i = 0; i < p.n; i++) { minY = Math.min(minY, p.bot[i]); maxY = Math.max(maxY, p.top[i]); }
  const pad = 0.2;
  minY -= pad; maxY += pad;
  const w = Math.ceil((d.L + pad * 2) * ppcm);
  const h = Math.ceil((maxY - minY) * ppcm);
  const c = document.createElement('canvas');
  c.width = Math.max(1, w);
  c.height = Math.max(1, h);
  const x = c.getContext('2d');
  const img = x.createImageData(c.width, c.height);
  const s = byId(STEELS, d.steel);
  const dam = s.kind === 'dam';
  const h0 = p.top[0] - p.bot[0];
  const c0 = (p.top[0] + p.bot[0]) / 2;
  const gr = d.grind;
  const gh = { flat: 0.55, hollow: 0.5, convex: 0.62, scandi: 0.3, chisel: 0.42 }[gr] || 0.5;
  const finish = d.finish;
  let con = dam ? clamp(craft.etch, 0.08, 1) : 0;
  if (look === 'raw') con = dam ? 0.12 : 0;
  if (dam && look === 'final') {
    if (finish === 'mirror') con *= 0.3;
    else if (finish === 'satin') con *= 0.8;
    else if (finish === 'stonewash') con *= 0.7;
  }
  const tint = s.tint;
  const burns = craft.burns || [];
  for (let py = 0; py < c.height; py++) {
    const v = maxY - py / ppcm;
    for (let px = 0; px < c.width; px++) {
      const u = px / ppcm - pad;
      const fi = clamp(u / d.L, 0, 1) * (p.n - 1);
      const i0 = Math.floor(fi);
      const i1 = Math.min(p.n - 1, i0 + 1);
      const ft = fi - i0;
      const top = lerp(p.top[i0], p.top[i1], ft);
      const bot = lerp(p.bot[i0], p.bot[i1], ft);
      const hh = Math.max(0.01, top - bot);
      const rel = (v - bot) / hh;
      let r = tint[0], g = tint[1], b = tint[2];
      if (dam) {
        const ph = patternPhase(d, craft, u, v, h0, c0);
        const sv = 0.5 + 0.5 * Math.sin(ph * Math.PI * 2);
        const k = sv < 0.42 ? 0 : sv > 0.58 ? 1 : (sv - 0.42) / 0.16;
        const lr = lerp(48, 222, k), lg = lerp(50, 226, k), lb = lerp(56, 232, k);
        r = lerp(r, lr, con); g = lerp(g, lg, con); b = lerp(b, lb, con);
      }
      if (look === 'raw') {
        const n = fbm(u * 2, v * 2);
        r = lerp(r, 58 + n * 20, 0.7); g = lerp(g, 56 + n * 18, 0.7); b = lerp(b, 54 + n * 16, 0.7);
      } else {
        const bevel = rel < gh;
        let light = 1;
        if (bevel) {
          const bt = rel / gh;
          if (gr === 'hollow') light = 1.12 - 0.22 * Math.sin(bt * Math.PI);
          else if (gr === 'convex') light = 1.08 - 0.1 * bt;
          else light = 1.1 - 0.06 * bt;
          if (bt < 0.06) light += 0.18;
        } else {
          light = 0.96 - 0.1 * (rel - gh);
          if (finish === 'black' && look === 'final') {
            const n = fbm(u * 1.5, v * 1.5);
            r = lerp(r, 34 + n * 22, 0.88); g = lerp(g, 32 + n * 20, 0.88); b = lerp(b, 32 + n * 18, 0.88);
          }
        }
        if (finish === 'satin') light *= 0.97 + 0.06 * vnoise(u * 0.4, v * 40);
        if (finish === 'stonewash') {
          const n = vnoise(u * 9, v * 9);
          light *= 0.92 + 0.12 * n;
        }
        if (finish === 'mirror' && look === 'final') {
          const band = Math.sin((u * 0.18 - rel * 0.9) * Math.PI * 2);
          light *= 1.08 + 0.2 * band;
        }
        if (d.fuller && u > 0.6 && u < d.L * 0.62) {
          const fc = gh + (1 - gh) * 0.45;
          const df = Math.abs(rel - fc) / 0.09;
          if (df < 1) light *= 0.75 + 0.35 * df;
        }
        const sheen = Math.exp(-(((u / d.L) - 0.35 - rel * 0.25) ** 2) / 0.01);
        light += sheen * 0.1;
        r *= light; g *= light; b *= light;
        for (const bn of burns) {
          const dd = Math.abs(u - bn.u);
          if (dd < 1.6 && rel < gh + 0.1) {
            const k = (1 - dd / 1.6) * bn.k;
            r = lerp(r, 70, k * 0.6); g = lerp(g, 80, k * 0.5); b = lerp(b, 170, k * 0.6);
          }
        }
      }
      const o = (py * c.width + px) * 4;
      img.data[o] = clamp(r, 0, 255);
      img.data[o + 1] = clamp(g, 0, 255);
      img.data[o + 2] = clamp(b, 0, 255);
      img.data[o + 3] = 255;
    }
  }
  x.putImageData(img, 0, 0);
  const res = { canvas: c, minY, maxY, pad };
  texCache.set(key, res);
  if (texCache.size > 40) texCache.delete(texCache.keys().next().value);
  return res;
}

export function bladePath(ctx, prof, X, Y, ppcm) {
  ctx.beginPath();
  for (let i = 0; i < prof.n; i++) {
    const px = X + prof.xs[i] * ppcm, py = Y - prof.top[i] * ppcm;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  for (let i = prof.n - 1; i >= 0; i--) ctx.lineTo(X + prof.xs[i] * ppcm, Y - prof.bot[i] * ppcm);
  ctx.closePath();
}

export function drawBlade(ctx, d, craft, X, Y, ppcm, look = 'final') {
  const p = profile(d, 96);
  const tex = bladeTexture(d, craft, ppcm, look);
  ctx.save();
  bladePath(ctx, p, X, Y, ppcm);
  ctx.save();
  ctx.clip();
  ctx.drawImage(tex.canvas, X - tex.pad * ppcm, Y - tex.maxY * ppcm);
  ctx.restore();
  ctx.lineWidth = 1;
  ctx.strokeStyle = 'rgba(0,0,0,0.5)';
  ctx.stroke();
  ctx.beginPath();
  for (let i = 0; i < p.n; i++) {
    const px = X + p.xs[i] * ppcm, py = Y - p.bot[i] * ppcm;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.strokeStyle = look === 'raw' ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.55)';
  ctx.stroke();
  ctx.restore();
}

export function drawTang(ctx, d, X, Y, ppcm, fill = '#55575c') {
  const p = profile(d, 8);
  const c0 = (p.top[0] + p.bot[0]) / 2;
  const h = Math.min((p.top[0] - p.bot[0]) * 0.55, 2.0);
  ctx.fillStyle = fill;
  ctx.fillRect(X - d.hl * 0.9 * ppcm, Y - (c0 + h / 2) * ppcm, d.hl * 0.9 * ppcm + 1, h * ppcm);
}

function handleHalf(shape, t) {
  switch (shape) {
    case 'coke': return 1.1 + 0.28 * Math.sin(Math.PI * Math.min(1, t * 1.05)) * (t > 0.15 ? 1 : t / 0.15) + (t > 0.85 ? (t - 0.85) * 1.2 : 0);
    case 'hook': return 1.15 + 0.08 * t;
    case 'wa': return 1.05 + 0.3 * t;
    case 'coffin': return t < 0.85 ? 1.05 + 0.4 * t : 1.39 - (t - 0.85) * 2.2;
    default: return 1.2;
  }
}

export function handleOutline(d) {
  const p = profile(d, 8);
  const c0 = (p.top[0] + p.bot[0]) / 2;
  const n = 30;
  const top = [], bot = [];
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const hh = handleHalf(d.handleShape, t);
    let tt = c0 + hh, bb = c0 - hh;
    if (d.handleShape === 'hook' && t > 0.72) bb -= ((t - 0.72) / 0.28) ** 2 * 1.4;
    if (d.handleShape === 'coke' && t > 0.9) bb -= (t - 0.9) * 4;
    if (t > 0.94 && d.handleShape !== 'wa' && d.handleShape !== 'coffin') {
      const r = (t - 0.94) / 0.06;
      const k = 1 - Math.sqrt(Math.max(0, 1 - r * r)) * 0.0 - r * r * 0.35;
      tt = c0 + (tt - c0) * k;
      bb = c0 + (bb - c0) * k;
    }
    top.push([-t * d.hl, tt]);
    bot.push([-t * d.hl, bb]);
  }
  return { top, bot, c0 };
}

const hTexCache = new Map();

function handleTexture(mat, wpx, hpx, seed = 1) {
  const key = mat.id + wpx + 'x' + hpx;
  if (hTexCache.has(key)) return hTexCache.get(key);
  const c = document.createElement('canvas');
  c.width = wpx; c.height = hpx;
  const x = c.getContext('2d');
  const img = x.createImageData(wpx, hpx);
  for (let py = 0; py < hpx; py++) {
    for (let px = 0; px < wpx; px++) {
      const u = px / 12, v = py / 12;
      let k = 0;
      switch (mat.kind) {
        case 'wood': k = 0.5 + 0.5 * Math.sin(v * 3.2 + fbm(u * 0.3, v * 0.6 + seed) * 6); k = k ** 3; break;
        case 'curl': k = (0.5 + 0.5 * Math.sin(u * 3 + fbm(u, v) * 3)) * (0.6 + 0.4 * Math.sin(v * 2 + fbm(u * 0.5, v) * 4)); k = k ** 2; break;
        case 'burl': { const n = fbm(u * 0.9, v * 0.9); k = 0.5 + 0.5 * Math.sin(n * 22); k = k ** 4; if (vnoise(u * 3, v * 3) > 0.82) k = 1; break; }
        case 'bone': k = vnoise(u * 5, v * 1.4) > 0.7 ? 0.55 : fbm(u * 2, v * 6) * 0.35; break;
        case 'wrap': { const s = ((u + v * 0.9) % 1.2) / 1.2; k = s < 0.15 ? 0.9 : 0.2 * fbm(u * 4, v * 4); break; }
        default: k = fbm(u * 3, v * 3) * 0.3;
      }
      const r = lerp(mat.base[0], mat.vein[0], k), g = lerp(mat.base[1], mat.vein[1], k), b = lerp(mat.base[2], mat.vein[2], k);
      const sh = 1.15 - 0.4 * Math.abs(py / hpx - 0.38);
      const o = (py * wpx + px) * 4;
      img.data[o] = clamp(r * sh, 0, 255);
      img.data[o + 1] = clamp(g * sh, 0, 255);
      img.data[o + 2] = clamp(b * sh, 0, 255);
      img.data[o + 3] = 255;
    }
  }
  x.putImageData(img, 0, 0);
  hTexCache.set(key, c);
  if (hTexCache.size > 30) hTexCache.delete(hTexCache.keys().next().value);
  return c;
}

export function metalFill(ctx, mat, y0, y1) {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  const c = mat.col;
  g.addColorStop(0, `rgb(${Math.min(255, c[0] + 60)},${Math.min(255, c[1] + 60)},${Math.min(255, c[2] + 60)})`);
  g.addColorStop(0.4, `rgb(${c[0]},${c[1]},${c[2]})`);
  g.addColorStop(1, `rgb(${c[0] * 0.55 | 0},${c[1] * 0.55 | 0},${c[2] * 0.55 | 0})`);
  return g;
}

export function drawHandle(ctx, d, X, Y, ppcm) {
  const o = handleOutline(d);
  const mat = byId(HANDLES, d.handleMat);
  let minY = Infinity, maxY = -Infinity;
  for (const pt of o.bot) minY = Math.min(minY, pt[1]);
  for (const pt of o.top) maxY = Math.max(maxY, pt[1]);
  const tex = handleTexture(mat, Math.ceil(d.hl * ppcm) + 2, Math.ceil((maxY - minY) * ppcm) + 2);
  ctx.save();
  ctx.beginPath();
  o.top.forEach((pt, i) => { const px = X + pt[0] * ppcm, py = Y - pt[1] * ppcm; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); });
  for (let i = o.bot.length - 1; i >= 0; i--) ctx.lineTo(X + o.bot[i][0] * ppcm, Y - o.bot[i][1] * ppcm);
  ctx.closePath();
  ctx.save();
  ctx.clip();
  ctx.drawImage(tex, X - d.hl * ppcm - 1, Y - maxY * ppcm - 1);
  if (d.handleShape === 'wa') {
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(X, Y - (o.c0 + 0.35) * ppcm);
    ctx.lineTo(X - d.hl * ppcm, Y - (o.c0 + 0.5) * ppcm);
    ctx.stroke();
  }
  if (mat.kind !== 'wrap' && d.handleShape !== 'wa') {
    ctx.fillStyle = '#c9a24c';
    for (const t of [0.3, 0.7]) {
      ctx.beginPath();
      ctx.arc(X - t * d.hl * ppcm, Y - o.c0 * ppcm, Math.max(2, 0.28 * ppcm), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
  ctx.strokeStyle = 'rgba(0,0,0,0.55)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.restore();
  if (d.pommel) {
    const m = byId(METALS, d.guardMat);
    const end = o.top[o.top.length - 1], endB = o.bot[o.bot.length - 1];
    const x0 = X + end[0] * ppcm;
    ctx.fillStyle = metalFill(ctx, m, Y - end[1] * ppcm, Y - endB[1] * ppcm);
    ctx.beginPath();
    ctx.ellipse(x0 - 0.5 * ppcm, Y - (end[1] + endB[1]) / 2 * ppcm, 0.9 * ppcm, (end[1] - endB[1]) / 2 * ppcm + 0.2 * ppcm, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.4)';
    ctx.stroke();
  }
}

export function drawGuard(ctx, d, X, Y, ppcm) {
  if (d.guard === 'none') return;
  const p = profile(d, 8);
  const top = p.top[0], bot = p.bot[0];
  const m = byId(METALS, d.guardMat);
  const t = ppcm;
  ctx.save();
  ctx.fillStyle = metalFill(ctx, m, Y - (top + 2) * t, Y - (bot - 2) * t);
  ctx.beginPath();
  switch (d.guard) {
    case 'straight':
      ctx.roundRect(X - 0.35 * t, Y - (top + 1.5) * t, 0.7 * t, (top - bot + 3) * t, 0.3 * t);
      break;
    case 'scurve':
      ctx.moveTo(X - 0.3 * t, Y - (top + 0.2) * t);
      ctx.quadraticCurveTo(X - 0.3 * t, Y - (top + 1.6) * t, X + 0.9 * t, Y - (top + 2.0) * t);
      ctx.lineTo(X + 0.9 * t, Y - (top + 1.5) * t);
      ctx.quadraticCurveTo(X + 0.35 * t, Y - (top + 1.3) * t, X + 0.35 * t, Y - top * t);
      ctx.lineTo(X + 0.35 * t, Y - bot * t);
      ctx.quadraticCurveTo(X + 0.35 * t, Y - (bot - 1.6) * t, X - 0.9 * t, Y - (bot - 2.0) * t);
      ctx.lineTo(X - 0.9 * t, Y - (bot - 1.5) * t);
      ctx.quadraticCurveTo(X - 0.3 * t, Y - (bot - 1.3) * t, X - 0.3 * t, Y - bot * t);
      ctx.closePath();
      break;
    case 'finger':
      ctx.moveTo(X - 0.35 * t, Y - (top + 0.25) * t);
      ctx.lineTo(X + 0.35 * t, Y - (top + 0.25) * t);
      ctx.lineTo(X + 0.35 * t, Y - (bot - 0.3) * t);
      ctx.quadraticCurveTo(X + 0.3 * t, Y - (bot - 1.6) * t, X - 0.2 * t, Y - (bot - 1.9) * t);
      ctx.lineTo(X - 0.6 * t, Y - (bot - 1.6) * t);
      ctx.quadraticCurveTo(X - 0.35 * t, Y - (bot - 1.0) * t, X - 0.35 * t, Y - bot * t);
      ctx.closePath();
      break;
    case 'bolster': {
      const ho = handleOutline(d);
      const ht = Math.max(top + 0.1, ho.top[0][1] + 0.1), hb = Math.min(bot - 0.1, ho.bot[0][1] - 0.1);
      ctx.moveTo(X - 0.9 * t, Y - ht * t);
      ctx.lineTo(X + 0.25 * t, Y - (top + 0.05) * t);
      ctx.quadraticCurveTo(X + 0.9 * t, Y - (top + bot) / 2 * t, X + 0.25 * t, Y - (bot - 0.05) * t);
      ctx.lineTo(X - 0.9 * t, Y - hb * t);
      ctx.closePath();
      break;
    }
  }
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.5)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();
}

export function drawKnife(ctx, d, craft, X, Y, ppcm, look = 'final', parts = { handle: true, guard: true }) {
  if (parts.handle) drawHandle(ctx, d, X, Y, ppcm);
  else drawTang(ctx, d, X, Y, ppcm);
  drawBlade(ctx, d, craft, X, Y, ppcm, look);
  if (parts.guard) drawGuard(ctx, d, X, Y, ppcm);
}

export function fitScale(d, maxW, maxH = 999) {
  const g = geometry(d);
  const total = d.L + d.hl + (d.pommel ? 1.5 : 0.5);
  const height = g.hmax + 5;
  return Math.min(maxW / total, maxH / height);
}

export function knifeSummary(d) {
  const s = byId(STEELS, d.steel);
  const pat = s.kind === 'dam' ? byId(PATTERNS, d.pattern).name + ' ' : '';
  return `${pat}${s.name}, ${d.L} cm ${knifeClass(d)}`;
}
