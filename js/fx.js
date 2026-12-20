import { G, rand } from './game.js';

const parts = [];
const pops = [];

export function sparks(x, y, n = 20, opts = {}) {
  const spread = opts.spread ?? Math.PI * 2;
  const dir = opts.dir ?? -Math.PI / 2;
  for (let i = 0; i < n; i++) {
    const a = dir + rand(-spread / 2, spread / 2);
    const sp = rand(opts.min ?? 120, opts.max ?? 520);
    parts.push({
      kind: 'spark',
      x, y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp,
      life: rand(0.3, opts.life ?? 0.9),
      t: 0,
      g: opts.g ?? 900,
      col: opts.col,
    });
  }
}

export function bubbles(x, y, w, n = 3, col = 'rgba(255,255,255,0.6)') {
  for (let i = 0; i < n; i++) {
    parts.push({ kind: 'bubble', x: x + rand(-w / 2, w / 2), y, vx: rand(-10, 10), vy: rand(-140, -60), life: rand(0.6, 1.6), t: 0, r: rand(2, 6), col });
  }
}

export function smoke(x, y, n = 2, col = '80,70,65') {
  for (let i = 0; i < n; i++) {
    parts.push({ kind: 'smoke', x: x + rand(-10, 10), y, vx: rand(-15, 15), vy: rand(-80, -30), life: rand(1, 2.2), t: 0, r: rand(10, 22), col });
  }
}

export function flame(x, y, w, n = 4) {
  for (let i = 0; i < n; i++) {
    parts.push({ kind: 'flame', x: x + rand(-w / 2, w / 2), y, vx: rand(-20, 20), vy: rand(-220, -90), life: rand(0.3, 0.8), t: 0, r: rand(8, 18) });
  }
}

export function chunk(x, y, vx, vy, draw, life = 2) {
  parts.push({ kind: 'chunk', x, y, vx, vy, life, t: 0, rot: 0, vr: rand(-6, 6), draw, g: 900 });
}

export function popText(x, y, text, col = '#ffc163', size = 26) {
  pops.push({ x, y, text, col, size, t: 0, life: 1.2 });
}

export function clearFx() {
  parts.length = 0;
  pops.length = 0;
}

export function updateFx(dt) {
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i];
    p.t += dt;
    if (p.t >= p.life) { parts.splice(i, 1); continue; }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.g) p.vy += p.g * dt;
    if (p.vr) p.rot += p.vr * dt;
    if (p.kind === 'smoke') { p.r += 20 * dt; p.vx *= 0.98; }
  }
  for (let i = pops.length - 1; i >= 0; i--) {
    const p = pops[i];
    p.t += dt;
    p.y -= 40 * dt;
    if (p.t >= p.life) pops.splice(i, 1);
  }
}

export function drawFx(ctx) {
  for (const p of parts) {
    const k = 1 - p.t / p.life;
    if (p.kind === 'spark') {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const col = p.col || `rgba(255,${170 + 70 * k | 0},${60 + 80 * k | 0},${k})`;
      ctx.strokeStyle = col;
      ctx.lineCap = 'round';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - p.vx * 0.03, p.y - p.vy * 0.03);
      ctx.stroke();
      ctx.fillStyle = p.col || `rgba(255,200,120,${0.35 * k})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (p.kind === 'bubble') {
      ctx.strokeStyle = p.col;
      ctx.globalAlpha = k;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    } else if (p.kind === 'smoke') {
      ctx.fillStyle = `rgba(${p.col},${0.25 * k})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'flame') {
      ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
      g.addColorStop(0, `rgba(255,230,140,${k})`);
      g.addColorStop(0.5, `rgba(255,120,30,${0.7 * k})`);
      g.addColorStop(1, 'rgba(255,60,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
    } else if (p.kind === 'chunk') {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      p.draw(ctx, k);
      ctx.restore();
    }
  }
  for (const p of pops) {
    const k = 1 - p.t / p.life;
    ctx.globalAlpha = Math.min(1, k * 2);
    ctx.font = `${p.size}px "Archivo Black", sans-serif`;
    ctx.textAlign = 'center';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 6;
    ctx.strokeStyle = 'rgba(10,5,3,0.9)';
    ctx.strokeText(p.text, p.x, p.y);
    ctx.shadowColor = p.col;
    ctx.shadowBlur = 14;
    ctx.fillStyle = p.col;
    ctx.fillText(p.text, p.x, p.y);
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;
  }
}

export function shake(amount) {
  G.shake = Math.max(G.shake, amount);
}
