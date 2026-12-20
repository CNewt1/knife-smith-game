import { G, W, clamp, lerp } from '../game.js';
import { scene, floor, caption, counter, hint, roundRect, bevelBox, woodPlank, vignette } from '../draw.js';
import { sparks, popText } from '../fx.js';
import { sfx } from '../audio.js';
import { drawStageBar, nextStage } from '../job.js';
import { drawBlade, drawTang, profile, geometry } from '../knife.js';

const SY = 640, LANE_Y = 330, HIT_X = 110, SPEED = 320, LEAD = 2;
const ROUNDS = [
  { label: 'Raise a burr', sub: 'Side one', bpm: 88, bars: 3 },
  { label: 'Flip it over', sub: 'Side two', bpm: 100, bars: 3 },
  { label: 'Finishing strokes', sub: 'Light and quick', bpm: 116, bars: 2 },
];
const BARS = [[1, 1, 1, 1], [1, 0, 1, 1], [1, 1, 0, 1], [1, 1, 1, 0.5], [1, 0.5, 1, 1]];

let notes, sections, t, score, combo, best, scratches, ppcm, d, sweep, side, done, endAt;

function windows() {
  const k = [1, 1.2, 1.45][G.save.up.stones];
  return { perfect: 0.06 * k, good: 0.13 * k };
}

function buildChart() {
  notes = [];
  sections = [];
  let time = LEAD;
  ROUNDS.forEach((r, ri) => {
    const beat = 60 / r.bpm;
    sections.push({ at: time - 1.2, ri });
    for (let b = 0; b < r.bars; b++) {
      const bar = b === 0 ? [1, 1, 1, 1] : BARS[(b * 3 + ri * 2) % BARS.length];
      bar.forEach((v, i) => {
        const at = time + i * beat;
        if (v === 1) notes.push({ at, ri });
        if (v === 0.5) { notes.push({ at, ri }); notes.push({ at: at + beat / 2, ri }); }
      });
      time += beat * 4;
    }
    time += 2;
  });
  endAt = time - 1;
}

function currentRound() {
  let ri = 0;
  for (const s of sections) if (t >= s.at) ri = s.ri;
  return ri;
}

function hit() {
  if (done) return;
  const w = windows();
  let bestN = null, bd = Infinity;
  for (const n of notes) {
    if (n.res) continue;
    const dt = Math.abs(n.at - t);
    if (dt < bd) { bd = dt; bestN = n; }
  }
  if (!bestN || bd > w.good * 1.6) {
    scratches++;
    combo = 0;
    sfx.thud(0.3);
    popText(W / 2, SY - 90, 'Scratch', '#ff8a2a', 20);
    return;
  }
  if (bd <= w.perfect) {
    bestN.res = 'perfect';
    score += 1;
    combo++;
    popText(HIT_X, LANE_Y - 40, combo > 4 ? `Perfect x${combo}` : 'Perfect', '#8be07a', 22);
    sparks(W / 2, SY - 6, 10, { col: 'rgba(210,235,255,0.95)', max: 260, life: 0.45, g: 300 });
  } else if (bd <= w.good) {
    bestN.res = 'good';
    score += 0.6;
    combo++;
    popText(HIT_X, LANE_Y - 40, 'Good', '#ffc163', 20);
    sparks(W / 2, SY - 6, 4, { col: 'rgba(210,235,255,0.8)', max: 180, life: 0.35, g: 300 });
  } else {
    bestN.res = 'miss';
    combo = 0;
    popText(HIT_X, LANE_Y - 40, 'Late', '#ff5a4a', 20);
    return;
  }
  best = Math.max(best, combo);
  sweep = { t: 0, dir: sweep ? -sweep.dir : 1 };
  sfx.scrape();
  sfx.scrape();
}

function finish() {
  done = true;
  const acc = clamp((score - scratches * 0.25) / notes.length, 0, 1);
  const cap = [0.88, 0.95, 1][G.save.up.stones];
  G.job.craft.q.sharpen = clamp(acc * cap + 0.05, 0.1, 1);
  sfx.good();
  popText(W / 2, 260, acc > 0.85 ? 'Hair-popping sharp' : acc > 0.6 ? 'Nice and keen' : 'Sharp enough', '#8be07a', 28);
  setTimeout(nextStage, 1200);
}

export default {
  enter() {
    d = G.job.d;
    const geo = geometry(d);
    ppcm = Math.min(300 / d.L, 110 / (geo.hmax + 1), 16);
    t = 0;
    score = 0;
    combo = 0;
    best = 0;
    scratches = 0;
    sweep = null;
    side = 0;
    done = false;
    buildChart();
  },
  down(x, y) {
    if (y < 880) hit();
  },
  key(e) {
    if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) hit(); }
  },
  update(dt) {
    if (done) return;
    const prev = t;
    t += dt;
    const w = windows();
    for (const n of notes) {
      if (!n.res && t - n.at > w.good) {
        n.res = 'miss';
        combo = 0;
        popText(HIT_X, LANE_Y - 40, 'Miss', '#ff5a4a', 20);
      }
      if (prev < n.at && t >= n.at) sfx.click();
    }
    const ri = currentRound();
    if (ri !== side) side = ri;
    if (sweep) {
      sweep.t += dt * 4;
      if (sweep.t >= 1) sweep.t = 1;
    }
    if (t >= endAt) finish();
  },
  draw(ctx) {
    scene(ctx, { glow: 0.4, lx: W / 2, ly: SY - 60, col: [255, 180, 110] });
    floor(ctx, 720, W / 2, 0.4, [255, 180, 110]);
    const ri = currentRound();
    const r = ROUNDS[ri];
    woodPlank(ctx, W / 2 - 210, SY + 12, 420, 46, [110, 70, 44]);
    const fine = ri === 2;
    const sc = fine ? [214, 208, 198] : ri === 1 ? [70, 110, 160] : [190, 92, 58];
    bevelBox(ctx, W / 2 - 175, SY - 12, 350, 28, sc, 4);
    ctx.save();
    roundRect(ctx, W / 2 - 175, SY - 12, 350, 28, 4);
    ctx.clip();
    for (let i = 0; i < 90; i++) {
      const sx = W / 2 - 175 + ((i * 97) % 350), sy = SY - 10 + ((i * 53) % 24);
      ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.15)';
      ctx.fillRect(sx, sy, 2, 2);
    }
    ctx.fillStyle = 'rgba(140,200,255,0.18)';
    ctx.fillRect(W / 2 - 175, SY - 12, 350, 5);
    ctx.restore();
    const p = profile(d, 8);
    const by = SY - 10 + p.bot[Math.floor(p.n / 2)] * ppcm;
    const span = 120;
    let off = 0;
    if (sweep) {
      const e = sweep.t < 1 ? Math.sin(sweep.t * Math.PI / 2) : 1;
      off = lerp(-span, span, sweep.dir > 0 ? e : 1 - e);
    }
    const bx = W / 2 - d.L * ppcm / 2 + off;
    ctx.save();
    const flipping = sections.find(s => s.ri > 0 && t > s.at && t < s.at + 0.6);
    if (flipping) {
      const k = (t - flipping.at) / 0.6;
      ctx.translate(0, by);
      ctx.scale(1, Math.cos(k * Math.PI));
      ctx.translate(0, -by);
    }
    drawTang(ctx, d, bx, by, ppcm, '#5a5c60');
    drawBlade(ctx, d, G.job.craft, bx, by, ppcm, 'final');
    ctx.restore();

    const done_ = notes.filter(n => n.res === 'perfect' || n.res === 'good').length;
    const sharpK = done_ / notes.length;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 14 * sharpK; i++) {
      const tt = (i * 0.618 + G.time * 0.2) % 1;
      const fi = Math.floor(tt * (p.n - 1));
      const x = bx + p.xs[fi] * ppcm, y = by - p.bot[fi] * ppcm;
      const a = 0.5 + 0.5 * Math.sin(G.time * 8 + i);
      ctx.fillStyle = `rgba(255,255,255,${a * 0.8})`;
      ctx.fillRect(x - 1, y - 4, 2, 8);
      ctx.fillRect(x - 4, y - 1, 8, 2);
    }
    ctx.restore();

    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    roundRect(ctx, 20, LANE_Y - 34, W - 40, 68, 34);
    ctx.fill();
    const w = windows();
    ctx.fillStyle = 'rgba(139,224,122,0.18)';
    ctx.fillRect(HIT_X - w.good * SPEED, LANE_Y - 30, w.good * SPEED * 2, 60);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(HIT_X, LANE_Y, 24, 0, Math.PI * 2);
    ctx.stroke();
    const beat = 60 / r.bpm;
    const pulse = 1 - ((t - LEAD) / beat % 1 + 1) % 1;
    ctx.strokeStyle = `rgba(255,193,99,${pulse * 0.6})`;
    ctx.beginPath();
    ctx.arc(HIT_X, LANE_Y, 24 + pulse * 8, 0, Math.PI * 2);
    ctx.stroke();
    for (const n of notes) {
      const x = HIT_X + (n.at - t) * SPEED;
      if (x < 20 || x > W - 20) continue;
      if (n.res === 'perfect' || n.res === 'good') continue;
      ctx.fillStyle = n.res === 'miss' ? 'rgba(255,90,74,0.5)' : n.ri === 2 ? '#e9f4ff' : n.ri === 1 ? '#6fd6e8' : '#ffc163';
      ctx.beginPath();
      ctx.arc(x, LANE_Y, n.ri === 2 ? 13 : 17, 0, Math.PI * 2);
      ctx.fill();
    }

    vignette(ctx, 0.5);
    caption(ctx, r.label, r.sub, ri === 0 ? '#ffc163' : ri === 1 ? '#6fd6e8' : '#e9f4ff', 100);
    counter(ctx, combo > 1 ? `x${combo}` : `${Math.round(sharpK * 100)}%`, combo > 1 ? 'Combo' : 'Edge honed', 830);
    if (t < LEAD + 1.5) hint(ctx, 'Tap as each note hits the circle', 420);
    drawStageBar(ctx);
  },
};
