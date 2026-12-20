import { G, W, H, mount, clamp, rand, pick } from '../game.js';
import { scene, floor, caption, counter, hint } from '../draw.js';
import { chunk, popText, sparks } from '../fx.js';
import { sfx } from '../audio.js';
import { drawStageBar, nextStage } from '../job.js';
import { drawKnife, computeStats, fitScale } from '../knife.js';

const FRUITS = [
  { name: 'orange', out: '#f28a1c', inn: '#ffd27a', r: 30 },
  { name: 'lime', out: '#5fb43a', inn: '#cdf08a', r: 24 },
  { name: 'dragonfruit', out: '#e8407a', inn: '#f6f0f2', r: 32, seeds: true },
  { name: 'pomegranate', out: '#b0203a', inn: '#e8506a', r: 30, seeds: true },
  { name: 'kiwi', out: '#7a5a30', inn: '#8ccf3a', r: 26, seeds: true },
  { name: 'melon', out: '#3f8a3a', inn: '#ff5a5a', r: 40, seeds: true },
];

let fruits, trail, spawnT, spawned, total, sliced, missed, done, endT, stats, ppcm, kAngle, hits;

function spawn() {
  const f = pick(FRUITS);
  const x = rand(90, W - 90);
  fruits.push({
    ...f,
    x, y: H + 40,
    vx: (W / 2 - x) * rand(0.3, 0.8),
    vy: rand(-1250, -1060),
    rot: 0,
    vr: rand(-3, 3),
    hp: stats.sharpness < 40 ? 2 : 1,
  });
  spawned++;
  sfx.whoosh();
}

function halfDraw(f, top) {
  return (ctx, k) => {
    ctx.globalAlpha = Math.min(1, k * 2);
    ctx.fillStyle = f.out;
    ctx.beginPath();
    ctx.arc(0, 0, f.r, top ? Math.PI : 0, top ? Math.PI * 2 : Math.PI);
    ctx.fill();
    ctx.fillStyle = f.inn;
    ctx.beginPath();
    ctx.ellipse(0, 0, f.r * 0.88, f.r * 0.22, 0, 0, Math.PI * 2);
    ctx.fill();
    if (f.seeds) {
      ctx.fillStyle = f.name === 'dragonfruit' ? '#222' : '#3a1010';
      for (let i = -3; i <= 3; i++) ctx.fillRect(i * f.r * 0.22, -1, 2, 2);
    }
    ctx.globalAlpha = 1;
  };
}

function segHit(x1, y1, x2, y2, cx, cy, r) {
  const dx = x2 - x1, dy = y2 - y1;
  const l2 = dx * dx + dy * dy || 1;
  const t = clamp(((cx - x1) * dx + (cy - y1) * dy) / l2, 0, 1);
  const px = x1 + t * dx, py = y1 + t * dy;
  return Math.hypot(px - cx, py - cy) < r;
}

function finish() {
  if (done) return;
  done = true;
  G.job.test = { sliced, total };
  setTimeout(nextStage, 1400);
}

export default {
  enter() {
    fruits = [];
    trail = [];
    spawnT = 0.8;
    spawned = 0;
    total = 8;
    sliced = 0;
    missed = 0;
    done = false;
    endT = 0;
    hits = 0;
    kAngle = 0;
    stats = computeStats(G.job.d, G.job.craft);
    ppcm = fitScale(G.job.d, 200);
  },
  down(x, y) {
    trail = [{ x, y, t: G.time }];
  },
  move(x, y) {
    if (!G.pointer.down) return;
    const last = trail[trail.length - 1];
    trail.push({ x, y, t: G.time });
    if (trail.length > 12) trail.shift();
    if (!last) return;
    const sp = Math.hypot(x - last.x, y - last.y);
    if (sp > 2) kAngle = Math.atan2(y - last.y, x - last.x);
    if (sp < 6) return;
    for (const f of fruits) {
      if (f.dead) continue;
      if (segHit(last.x, last.y, x, y, f.x, f.y, f.r)) {
        f.hp--;
        if (f.hp <= 0) {
          f.dead = true;
          sliced++;
          sfx.slice();
          chunk(f.x, f.y, -120 + f.vx * 0.3, f.vy * 0.3 - 80, halfDraw(f, true));
          chunk(f.x, f.y, 120 + f.vx * 0.3, f.vy * 0.3 + 40, halfDraw(f, false));
          sparks(f.x, f.y, 14, { col: f.inn, max: 260, life: 0.5 });
          popText(f.x, f.y - 30, `${sliced}`, '#ffffff', 28);
        } else if (!f.bruised) {
          f.bruised = true;
          sfx.thud(0.5);
          popText(f.x, f.y - 30, 'Bounced!', '#ff8a2a', 20);
          f.vx *= -0.5;
        }
      }
    }
  },
  up() {
    trail = [];
  },
  update(dt) {
    if (!done) {
      spawnT -= dt;
      if (spawnT <= 0 && spawned < total) {
        spawn();
        if (spawned < total && Math.random() < 0.4) spawn();
        spawnT = rand(0.7, 1.2);
      }
    }
    for (const f of fruits) {
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.vy += 1150 * dt;
      f.rot += f.vr * dt;
      if (!f.dead && !f.gone && f.y > H + 60 && f.vy > 0) { f.gone = true; missed++; }
    }
    fruits = fruits.filter(f => !(f.dead || f.gone));
    if (!done && spawned >= total && fruits.length === 0) finish();
    trail = trail.filter(p => G.time - p.t < 0.15);
  },
  draw(ctx) {
    scene(ctx, { glow: 0.5, lx: W / 2, ly: 500, col: [255, 170, 100], windowAt: [40, 220, 86, 116] });
    floor(ctx, 860, W / 2, 0.4, [255, 170, 100]);
    for (const f of fruits) {
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.rotate(f.rot);
      ctx.shadowColor = 'rgba(0,0,0,0.5)';
      ctx.shadowBlur = 12;
      ctx.shadowOffsetY = 6;
      const fg = ctx.createRadialGradient(-f.r * 0.35, -f.r * 0.4, f.r * 0.1, 0, 0, f.r);
      fg.addColorStop(0, '#ffffff');
      fg.addColorStop(0.12, f.out);
      fg.addColorStop(1, 'rgba(0,0,0,0.85)');
      ctx.fillStyle = f.out;
      ctx.beginPath();
      ctx.arc(0, 0, f.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.globalAlpha = 0.55;
      ctx.fillStyle = fg;
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.beginPath();
      ctx.ellipse(-f.r * 0.38, -f.r * 0.42, f.r * 0.22, f.r * 0.12, -0.6, 0, Math.PI * 2);
      ctx.fill();
      if (f.name !== 'dragonfruit') {
        ctx.fillStyle = '#5a8a2a';
        ctx.beginPath();
        ctx.ellipse(f.r * 0.25, -f.r * 0.95, f.r * 0.32, f.r * 0.12, -0.5, 0, Math.PI * 2);
        ctx.fill();
      }
      if (f.name === 'dragonfruit') {
        ctx.fillStyle = '#7ad04a';
        for (let i = 0; i < 5; i++) {
          ctx.save();
          ctx.rotate(i * 1.25);
          ctx.beginPath();
          ctx.moveTo(f.r * 0.6, -5);
          ctx.lineTo(f.r * 1.25, 0);
          ctx.lineTo(f.r * 0.6, 5);
          ctx.fill();
          ctx.restore();
        }
      }
      ctx.restore();
    }
    if (trail.length > 1) {
      ctx.strokeStyle = 'rgba(255,255,255,0.8)';
      ctx.lineCap = 'round';
      for (let i = 1; i < trail.length; i++) {
        ctx.lineWidth = i * 0.9;
        ctx.beginPath();
        ctx.moveTo(trail[i - 1].x, trail[i - 1].y);
        ctx.lineTo(trail[i].x, trail[i].y);
        ctx.stroke();
      }
    }
    const pt = G.pointer;
    ctx.save();
    ctx.translate(pt.x, pt.y);
    ctx.rotate(kAngle);
    drawKnife(ctx, G.job.d, G.job.craft, -G.job.d.L * ppcm * 0.3, 0, ppcm * 0.6);
    ctx.restore();
    caption(ctx, `${sliced} fruits`, 'Sliced in mid-air!', '#ffc163', 100);
    if (spawned === 0) hint(ctx, 'Swipe to slice the fruit', 480);
    drawStageBar(ctx);
  },
};
