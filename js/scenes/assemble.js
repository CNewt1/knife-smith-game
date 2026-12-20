import { G, W, H, mount, clamp, lerp } from '../game.js';
import { scene, floor, caption, counter, hint, roundRect, bevelBox, rivet, light, vignette } from '../draw.js';
import { sparks, popText, shake, smoke } from '../fx.js';
import { sfx } from '../audio.js';
import { drawStageBar, nextStage } from '../job.js';
import { drawBlade, drawHandle, drawGuard, drawTang, profile, geometry, byId, metalFill } from '../knife.js';
import { METALS, HANDLES } from '../data.js';

const CX = W / 2, GY = 400;
let steps, si, t, fall, placed, scores, ppcm, sand, lastX, rubbing, done, d;

function look() {
  return { ...G.job.craft };
}

function swingX() {
  const amp = 150;
  const sp = 2.2 + si * 0.5;
  return CX + Math.sin(t * sp) * amp;
}

function drop() {
  if (fall || done || steps[si] === 'sand') return;
  fall = { x: swingX(), t: 0 };
  sfx.whoosh();
}

export default {
  enter() {
    d = G.job.d;
    const geo = geometry(d);
    ppcm = Math.min(440 / (d.L + d.hl + 1), 160 / (geo.hmax + 3), 16);
    steps = [];
    if (d.guard !== 'none') steps.push('guard');
    steps.push('handle');
    if (d.pommel) steps.push('pommel');
    steps.push('sand');
    si = 0;
    t = 0;
    fall = null;
    placed = {};
    scores = [];
    sand = 0;
    rubbing = false;
    done = false;
  },
  key(e) {
    if (e.code === 'Space') { e.preventDefault(); drop(); }
  },
  down(x, y) {
    if (steps[si] === 'sand') {
      rubbing = true;
      lastX = x;
      return;
    }
    if (y < 880) drop();
  },
  move(x) {
    if (!rubbing || steps[si] !== 'sand' || done) return;
    const dx = Math.abs(x - lastX);
    lastX = x;
    sand = Math.min(1, sand + dx / 2400);
    if (dx > 4 && Math.random() < 0.3) {
      sfx.scrape();
      smoke(CX + (Math.random() - 0.5) * 40, GY - d.hl * ppcm * 0.5, 1, '200,170,130');
    }
    if (sand >= 1) {
      done = true;
      const q = scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : 0.8;
      G.job.craft.q.fit = clamp(q, 0.1, 1);
      sfx.good();
      popText(CX, 250, 'Fitted and shaped', '#8be07a', 28);
      setTimeout(nextStage, 900);
    }
  },
  up() {
    rubbing = false;
  },
  update(dt) {
    t += dt;
    if (fall) {
      fall.t += dt * 2.6;
      if (fall.t >= 1) {
        const err = Math.abs(fall.x - CX) / 150;
        const q = clamp(1 - err * 1.6, 0, 1);
        scores.push(q);
        placed[steps[si]] = { off: fall.x - CX };
        const lbl = q > 0.85 ? 'Perfect fit' : q > 0.55 ? 'Good fit' : q > 0.25 ? 'Loose fit' : 'Crooked!';
        popText(CX, 260, lbl, q > 0.55 ? '#8be07a' : '#ff8a2a', 26);
        sfx.clang(0.4);
        shake(4);
        sparks(CX, GY, 8, { max: 200 });
        fall = null;
        si++;
        t = 0;
      }
    }
  },
  draw(ctx) {
    scene(ctx, { glow: 0.45, lx: CX, ly: 420, col: [255, 170, 90], windowAt: [40, 220, 86, 116] });
    floor(ctx, 820, CX, 0.45, [255, 170, 90]);
    light(ctx, CX, 300, 280, [255, 220, 160], 0.12);
    const vy = Math.min(700, GY + d.L * ppcm - 40);
    bevelBox(ctx, CX - 120, vy + 100, 240, 120, [92, 58, 38], 6);
    bevelBox(ctx, CX - 100, vy, 200, 70, [88, 92, 100], 6);
    bevelBox(ctx, CX - 110, vy + 70, 220, 34, [60, 62, 68], 4, { shadow: false });
    ctx.fillStyle = '#121214';
    ctx.fillRect(CX - 6, vy, 12, 70);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(CX - 70, vy + 58);
    ctx.lineTo(CX + 60, vy + 14);
    ctx.stroke();
    ctx.restore();
    rivet(ctx, CX - 80, vy + 87, 4);
    rivet(ctx, CX + 80, vy + 87, 4);
    const cur = steps[si];
    const handleOn = placed.handle;
    const dd = { ...d, pommel: !!placed.pommel };
    ctx.save();
    ctx.translate(CX, GY);
    ctx.rotate(Math.PI / 2);
    const p = profile(d, 4);
    const c0 = (p.top[0] + p.bot[0]) / 2;
    ctx.translate(0, c0 * ppcm);
    const crooked = o => (o ? o.off / 300 : 0);
    if (handleOn) {
      ctx.save();
      ctx.rotate(crooked(placed.handle) * 0.15);
      drawHandle(ctx, dd, 0, 0, ppcm);
      if (cur === 'sand' || sand < 1) {
        const a = 1 - sand;
        if (a > 0) {
          ctx.fillStyle = `rgba(120,90,60,${a * 0.85})`;
          ctx.fillRect(-d.hl * ppcm - 4, -(c0 + 1.8) * ppcm, d.hl * ppcm + 4, 3.6 * ppcm);
        }
      }
      ctx.restore();
    } else drawTang(ctx, d, 0, 0, ppcm);
    drawBlade(ctx, d, look(), 0, 0, ppcm, 'final');
    if (placed.guard) drawGuard(ctx, d, 0, 0, ppcm);
    ctx.restore();

    if (cur && cur !== 'sand') {
      const x = fall ? fall.x : swingX();
      const y = fall ? lerp(170, GY, fall.t * fall.t) : 170;
      ctx.save();
      ctx.translate(x, y);
      if (cur === 'guard') {
        ctx.rotate(Math.PI / 2);
        ctx.translate(0, c0 * ppcm);
        drawGuard(ctx, d, 0, 0, ppcm);
      } else if (cur === 'handle') {
        ctx.rotate(Math.PI / 2);
        ctx.translate(0, c0 * ppcm);
        drawHandle(ctx, { ...d, pommel: false }, 0, 0, ppcm);
      } else {
        const m = byId(METALS, d.guardMat);
        ctx.fillStyle = metalFill(ctx, m, -14, 14);
        ctx.beginPath();
        ctx.ellipse(0, 0, 1.6 * ppcm, 0.9 * ppcm, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      ctx.strokeStyle = 'rgba(111,214,232,0.5)';
      ctx.setLineDash([5, 6]);
      ctx.beginPath();
      ctx.moveTo(CX, 200);
      ctx.lineTo(CX, GY - 10);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    vignette(ctx, 0.5);
    const names = { guard: `${byId(METALS, d.guardMat).name} guard`, handle: `${byId(HANDLES, d.handleMat).name} handle`, pommel: 'Pommel cap', sand: 'Shape the handle' };
    caption(ctx, cur === 'sand' ? 'Shape the handle' : `Fit the ${cur || ''}`, names[cur] || '', '#6fd6e8', 100);
    if (cur === 'sand') {
      counter(ctx, `${Math.round(sand * 100)}%`, 'Shaped', 880);
      if (sand < 0.05) hint(ctx, 'Rub back and forth to sand it smooth', 640);
    } else if (cur) {
      hint(ctx, 'Tap when it lines up with the tang', 880);
    }
    drawStageBar(ctx);
  },
};
