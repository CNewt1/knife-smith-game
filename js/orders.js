import { CUSTOMERS, FINISHES, GRINDS, GUARD_STYLES, HANDLES, HANDLE_SHAPES, METALS, PATTERNS, STAT_NAMES, STEELS } from './data.js';
import { clamp, lerp, pick, rand, randi } from './game.js';
import { byId } from './knife.js';

export function makeOrder(save) {
  const tier = clamp(save.rep / 45, 0, 1);
  const pool = CUSTOMERS.filter(c => c.id !== 'collector' || save.rep >= 6).filter(c => c.id !== 'reenact' || save.rep >= 3);
  const c = pick(pool);
  const req = [];
  const w = c.want;
  if (w.len) {
    const span = w.len[1] - w.len[0];
    const a = Math.round(w.len[0] + rand(0, span * 0.3));
    const b = Math.round(w.len[1] - rand(0, span * 0.3));
    req.push({ type: 'len', min: a, max: Math.max(a + 4, b) });
  }
  const stats = Object.entries(w.stats || {});
  for (const [k, r] of stats) {
    const v = Math.round(lerp(r[0], r[1], tier * rand(0.7, 1)) / 5) * 5;
    req.push({ type: 'stat', stat: k, min: v });
  }
  if (w.maxThick) req.push({ type: 'maxThick', v: w.maxThick });
  if (w.minThick) req.push({ type: 'minThick', v: w.minThick });
  if (w.dam) req.push({ type: 'dam' });
  if (w.guard) req.push({ type: 'guard' });
  const likes = pickLikes(c.likes.slice().sort(() => Math.random() - 0.5));
  const budget = Math.round(lerp(c.budget[0], c.budget[1], clamp(tier + rand(-0.15, 0.25), 0, 1)) / 10) * 10;
  return {
    id: save.nextId++,
    cust: c.id,
    title: c.title,
    name: pick(c.names),
    line: pick(c.lines),
    req,
    likes,
    budget,
    expires: save.day + randi(3, 5),
  };
}

const LIKE_GROUPS = [STEELS, PATTERNS, GRINDS, FINISHES, GUARD_STYLES, METALS, HANDLE_SHAPES, HANDLES];

function likeGroup(id) {
  return LIKE_GROUPS.findIndex(g => g.some(x => x.id === id));
}

function pickLikes(list) {
  const out = [];
  const used = new Set();
  for (const l of list) {
    const g = likeGroup(l);
    if (used.has(g)) continue;
    used.add(g);
    out.push(l);
    if (out.length === 3) break;
  }
  return out;
}

export function refreshBoard(save) {
  for (const o of save.orders) o.likes = pickLikes(o.likes);
  save.orders = save.orders.filter(o => o.expires >= save.day || o.taken);
  while (save.orders.length < 3) save.orders.push(makeOrder(save));
}

export function reqLabel(r) {
  switch (r.type) {
    case 'len': return `Blade ${r.min} to ${r.max} cm`;
    case 'stat': return `${STAT_NAMES[r.stat]} at least ${r.min}`;
    case 'maxThick': return `Spine no thicker than ${r.v} mm`;
    case 'minThick': return `Spine at least ${r.v} mm`;
    case 'dam': return 'Pattern-welded Damascus';
    case 'guard': return 'Has a guard';
  }
  return '';
}

export function checkReq(r, d, stats) {
  switch (r.type) {
    case 'len': return d.L >= r.min && d.L <= r.max;
    case 'stat': return stats[r.stat] >= r.min;
    case 'maxThick': return d.thick <= r.v + 0.001;
    case 'minThick': return d.thick >= r.v - 0.001;
    case 'dam': return byId(STEELS, d.steel).kind === 'dam';
    case 'guard': return d.guard !== 'none' && d.guard !== 'bolster';
  }
  return true;
}

export function designTags(d) {
  const tags = [d.steel, d.handleMat, d.handleShape, d.grind, d.finish];
  if (byId(STEELS, d.steel).kind === 'dam') tags.push(d.pattern);
  if (d.guard !== 'none') tags.push(d.guard, d.guardMat);
  return tags;
}

export function likeMatches(order, d) {
  const tags = designTags(d);
  return order.likes.filter(l => tags.includes(l));
}

export function evaluate(order, d, stats, value) {
  const checks = order.req.map(r => ({ label: reqLabel(r), ok: checkReq(r, d, stats) }));
  const allOk = checks.every(c => c.ok);
  const likes = likeMatches(order, d);
  const q = stats.quality;
  let pay, rep, mood;
  if (allOk) {
    pay = order.budget * (0.7 + 0.45 * q + 0.08 * likes.length);
    if (value > order.budget) pay += (value - order.budget) * 0.3;
    rep = 1 + likes.length * 0.5 + q * 2.5;
    mood = q > 0.8 ? 'thrilled' : q > 0.6 ? 'happy' : 'satisfied';
  } else {
    const miss = checks.filter(c => !c.ok).length;
    pay = order.budget * Math.max(0.15, 0.5 - miss * 0.12);
    rep = -1;
    mood = 'disappointed';
  }
  return { checks, allOk, likes, pay: Math.round(pay), rep: Math.round(rep * 10) / 10, mood };
}
