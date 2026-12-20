import { G, W, H, mount, clamp, lerp } from '../game.js';
import { wall, floor, caption, counter, hint, roundRect, rgb } from '../draw.js';
import { sparks, popText } from '../fx.js';
import { sfx } from '../audio.js';
import { drawStageBar, nextStage } from '../job.js';
import { drawKnife, drawBlade, drawTang, profile, geometry } from '../knife.js';

const SY = 620;
let side, prog, inBand, total, angle, drift, holding, lastX, lastY, offY, bx, ppcm, target, band, flipT, done, d, strokeDir;

function finish() {
  done = true;
  const acc = total > 0 ? inBand / total : 0.5;
  const cap = [0.86, 0.94, 1][G.save.up.stones];
  G.job.craft.q.sharpen = clamp(acc * cap, 0.1, 1);
  sfx.good();
  popText(W / 2, 280, acc > 0.85 ? 'Hair-popping sharp' : acc > 0.6 ? 'Nice and keen' : 'Sharp enough', '#8be07a', 28);
  setTimeout(nextStage, 1000);
}

export default {
  enter() {
    d = G.job.d;
    const geo = geometry(d);
    ppcm = Math.min(300 / d.L, 120 / (geo.hmax + 1), 16);
    side = 0;
    prog = 0;
    inBand = 0;
    total = 0;
    drift = 0;
    angle = 0;
    holding = false;
    offY = 0;
    flipT = 0;
    done = false;
    bx = W / 2 - d.L * ppcm / 2;
    target = { flat: 17, hollow: 15, convex: 21, scandi: 12, chisel: 20 }[d.grind] || 17;
    band = [3, 4.5, 7][G.save.up.stones];
  },
  down(x, y) {
    if (done || flipT > 0) return;
    holding = true;
    lastX = x;
    lastY = y;
  },
  move(x, y) {
    if (!holding || done || flipT > 0) return;
    const dx = x - lastX;
    offY += (y - lastY);
    offY = clamp(offY, -200, 200);
    lastX = x;
    lastY = y;
    bx = clamp(bx + dx, 40 - d.L * ppcm * 0.6, W - 40 - d.L * ppcm * 0.4);
    const ad = Math.abs(dx);
    total += ad;
    const err = angle - target;
    if (Math.abs(err) <= band) {
      inBand += ad;
      prog += ad / 2200;
      if (ad > 3 && Math.random() < 0.25) sfx.scrape();
      if (ad > 6 && Math.random() < 0.3) sparks(W / 2 + (Math.random() - 0.5) * 140, SY - 6, 2, { col: 'rgba(200,230,255,0.9)', max: 140, life: 0.4, g: 200 });
    } else if (err > 0) {
      prog = Math.max(0, prog - ad / 9000);
    }
    if (prog >= 1) {
      prog = 0;
      if (side === 0) {
        side = 1;
        flipT = 0.7;
        holding = false;
        sfx.whoosh();
        popText(W / 2, 280, 'Flip it over', '#6fd6e8', 26);
      } else {
        prog = 1;
        holding = false;
        finish();
      }
    }
  },
  up() {
    holding = false;
  },
  update(dt) {
    drift += dt;
    const amp = [7, 4.5, 1.5][G.save.up.stones];
    const wob = Math.sin(drift * 1.3) * amp * 0.6 + Math.sin(drift * 3.1 + 1) * amp * 0.4;
    angle = clamp(target + wob - offY * 0.09, 0, 45);
    if (flipT > 0) flipT = Math.max(0, flipT - dt);
  },
  draw(ctx) {
    wall(ctx, 0.25, W / 2, 500);
    floor(ctx, 700);
    ctx.fillStyle = '#4a3020';
    roundRect(ctx, W / 2 - 200, SY + 10, 400, 40, 6);
    ctx.fill();
    const sg = ctx.createLinearGradient(0, SY - 10, 0, SY + 14);
    sg.addColorStop(0, side ? '#c8c2b8' : '#b65a3a');
    sg.addColorStop(1, side ? '#8e877c' : '#7a3a24');
    ctx.fillStyle = sg;
    roundRect(ctx, W / 2 - 170, SY - 10, 340, 26, 4);
    ctx.fill();
    const p = profile(d, 8);
    const by = SY - 10 + p.bot[Math.floor(p.n / 2)] * ppcm;
    ctx.save();
    if (flipT > 0) {
      ctx.translate(0, by);
      ctx.scale(1, Math.cos((1 - flipT / 0.7) * Math.PI));
      ctx.translate(0, -by);
    }
    drawTang(ctx, d, bx, by, ppcm, '#5a5c60');
    drawBlade(ctx, d, G.job.craft, bx, by, ppcm, 'final');
    ctx.restore();
    const sharpK = (side + prog) / 2;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 12 * sharpK; i++) {
      const t = (i * 0.618 + G.time * 0.2) % 1;
      const fi = Math.floor(t * (p.n - 1));
      const x = bx + p.xs[fi] * ppcm, y = by - p.bot[fi] * ppcm;
      const a = 0.5 + 0.5 * Math.sin(G.time * 8 + i);
      ctx.fillStyle = `rgba(255,255,255,${a * 0.8})`;
      ctx.fillRect(x - 1, y - 4, 2, 8);
      ctx.fillRect(x - 4, y - 1, 8, 2);
    }
    ctx.restore();

    const gx = W / 2, gy = 330, R = 110;
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.arc(gx, gy, R + 10, Math.PI, Math.PI * 1.5);
    ctx.closePath();
    ctx.fill();
    const toA = a => Math.PI + (a / 45) * (Math.PI / 2);
    ctx.fillStyle = 'rgba(80,180,80,0.55)';
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.arc(gx, gy, R, toA(target - band), toA(target + band));
    ctx.closePath();
    ctx.fill();
    const a = toA(angle);
    const ok = Math.abs(angle - target) <= band;
    ctx.strokeStyle = ok ? '#8be07a' : '#ff8a2a';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.lineTo(gx + Math.cos(a) * R, gy + Math.sin(a) * R);
    ctx.stroke();
    ctx.fillStyle = '#c8c2b8';
    ctx.fillRect(gx - R - 10, gy, R + 40, 8);
    ctx.font = '600 14px Archivo, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#e9d6c4';
    ctx.fillText(`${Math.round(angle)}\u00B0`, gx + 14, gy - 8);
    ctx.fillStyle = '#cbb6a5';
    ctx.fillText(`target ${target}\u00B0`, gx + 14, gy + 26);

    caption(ctx, side ? 'Second side' : 'Sharpen the edge', 'Hold the angle steady', '#6fd6e8', 100);
    counter(ctx, `${Math.round(sharpK * 100)}%`, side ? 'Side 2' : 'Side 1', 820);
    if (total < 50) hint(ctx, 'Stroke side to side. Move up or down to fix the angle.', 740);
    drawStageBar(ctx);
  },
};
