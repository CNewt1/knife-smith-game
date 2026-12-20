import { G, W, H, mount, clamp, lerp, toast } from '../game.js';
import { scene, floor, caption, counter, rgb, hint, roundRect, chrome, rivet, bevelBox, tongs, light, vignette } from '../draw.js';
import { sparks, popText, bubbles, smoke } from '../fx.js';
import { sfx, loop, loopParam } from '../audio.js';
import { drawStageBar, nextStage, addFlaw } from '../job.js';
import { drawBlade, profile, bladePath, geometry } from '../knife.js';

const N = 14;
const BELT_X = 360, BY = 470;
let g, h, burned, bx, ppcm, holding, dragX, dragBX, dunk, ui, done, doneBtn, beltT, over;

function contactU() {
  return (BELT_X - bx) / ppcm;
}

function rates() {
  const lv = G.save.up.grinder;
  return { cut: [0.42, 0.65, 0.9][lv], heat: [0.6, 0.42, 0.28][lv] };
}

function finish() {
  if (done) return;
  const mean = g.reduce((a, b) => a + Math.min(1, b), 0) / N;
  if (mean < 0.75) return toast('Keep grinding, there is still scale on it');
  done = true;
  const cap = g.map(v => Math.min(1.2, v));
  const avg = cap.reduce((a, b) => a + b, 0) / N;
  const sd = Math.sqrt(cap.reduce((a, b) => a + (b - avg) ** 2, 0) / N);
  const burns = burned.filter(Boolean).length;
  const overs = g.filter(v => v > 1.3).length;
  if (overs > 2) addFlaw('wavy bevel');
  G.job.craft.q.grind = clamp(mean - sd * 0.9 - burns * 0.07 - overs * 0.03, 0.1, 1);
  loop('belt', false);
  sfx.good();
  setTimeout(nextStage, 300);
}

export default {
  enter() {
    const d = G.job.d;
    const geo = geometry(d);
    ppcm = Math.min(340 / d.L, 140 / (geo.hmax + 1), 22);
    g = new Array(N).fill(0);
    h = new Array(N).fill(0);
    burned = new Array(N).fill(false);
    bx = BELT_X - d.L * ppcm - 30;
    holding = false;
    dunk = 0;
    done = false;
    beltT = 0;
    over = 0;
    G.job.craft.burns = [];
    ui = mount(`<div class="bottom row" style="gap:10px">
      <button id="dunk" class="grow">Dunk in water</button>
      <button id="done" class="go grow">Bevels done</button>
    </div>`);
    ui.querySelector('#dunk').onclick = () => {
      if (dunk > 0) return;
      dunk = 0.8;
      sfx.hiss(0.6);
    };
    doneBtn = ui.querySelector('#done');
    doneBtn.onclick = finish;
  },
  exit() {
    loop('belt', false);
  },
  down(x, y) {
    if (y > 860 || dunk > 0) return;
    holding = true;
    dragX = x;
    dragBX = bx;
  },
  move(x) {
    if (!holding) return;
    const d = G.job.d;
    bx = clamp(dragBX + (x - dragX), BELT_X - d.L * ppcm - 40, BELT_X + 10);
  },
  up() {
    holding = false;
  },
  update(dt) {
    const d = G.job.d;
    beltT += dt * 600;
    const r = rates();
    if (dunk > 0) {
      dunk -= dt;
      for (let i = 0; i < N; i++) h[i] = Math.max(0, h[i] - dt * 3);
      if (Math.random() < dt * 30) bubbles(110, 760, 80, 1);
    }
    const u = contactU();
    const touching = holding && dunk <= 0 && u > -0.3 && u < d.L + 0.3;
    loop('belt', true, { type: 'bandpass', freq: 900, vol: 0.06 });
    loopParam('belt', touching ? 2600 : 900, touching ? 0.2 : 0.06);
    for (let i = 0; i < N; i++) {
      const uc = (i + 0.5) / N * d.L;
      const f = touching ? Math.exp(-(((u - uc) / Math.max(0.9, 30 / ppcm)) ** 2)) : 0;
      if (f > 0.02) {
        g[i] += r.cut * f * dt;
        h[i] += r.heat * f * dt;
      }
      h[i] = Math.max(0, h[i] - dt * 0.12);
      if (h[i] >= 1 && !burned[i]) {
        burned[i] = true;
        G.job.craft.burns.push({ u: uc, k: 1 });
        G.job.craft.hrc -= 0.8;
        addFlaw('burnt temper on the grinder');
        popText(bx + uc * ppcm, BY - 80, 'Burnt!', '#6fa0ff', 26);
        sfx.bad();
        h[i] = 0.7;
      }
    }
    if (touching) {
      const p = profile(d, 72);
      const fi = clamp(u / d.L, 0, 1) * (p.n - 1);
      const ey = BY - p.bot[Math.round(fi)] * ppcm;
      if (Math.random() < dt * 40) sparks(BELT_X, ey - 4, 4, { dir: Math.PI * 0.65, spread: 0.8, max: 420, g: 600 });
      if (Math.random() < dt * 8) sfx.scrape();
    }
    doneBtn.disabled = g.reduce((a, b) => a + Math.min(1, b), 0) / N < 0.75;
  },
  draw(ctx) {
    const d = G.job.d;
    const sparkK = holding && dunk <= 0 ? 1 : 0;
    scene(ctx, { glow: 0.35 + sparkK * 0.4, lx: BELT_X, ly: BY, col: [255, 140, 60] });
    floor(ctx, 760, 300, 0.35, [255, 140, 60]);
    chrome(ctx, BELT_X + 50, 196, 14, 540, [90, 92, 98]);
    chrome(ctx, BELT_X + 10, 196, 54, 12, [120, 122, 128], false);
    for (const [wy, wr] of [[216, 24], [716, 28]]) {
      const wg = ctx.createRadialGradient(BELT_X + 12 - 6, wy - 6, 2, BELT_X + 12, wy, wr);
      wg.addColorStop(0, '#c8ccd4');
      wg.addColorStop(0.6, '#6a6e76');
      wg.addColorStop(1, '#2a2c30');
      ctx.fillStyle = wg;
      ctx.beginPath();
      ctx.arc(BELT_X + 12, wy, wr, 0, Math.PI * 2);
      ctx.fill();
      rivet(ctx, BELT_X + 12, wy, 5);
    }
    const bg = ctx.createLinearGradient(BELT_X - 8, 0, BELT_X + 32, 0);
    bg.addColorStop(0, '#5a140e');
    bg.addColorStop(0.3, '#c43a26');
    bg.addColorStop(0.55, '#e0503a');
    bg.addColorStop(1, '#6a1a12');
    ctx.fillStyle = bg;
    ctx.fillRect(BELT_X - 8, 206, 40, 516);
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    for (let y = 0; y < 516; y += 26) {
      const yy = 206 + ((y + beltT) % 516 + 516) % 516;
      ctx.fillRect(BELT_X - 8, yy, 40, 2);
    }
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.fillRect(BELT_X - 8, 230 + ((beltT * 0.5) % 470), 40, 3);
    const mox = BELT_X + 40, moy = 640;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.6)';
    ctx.shadowBlur = 16;
    ctx.shadowOffsetY = 6;
    chrome(ctx, mox, moy, 120, 76, [40, 96, 140], false);
    ctx.restore();
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    for (let i = 0; i < 12; i++) ctx.fillRect(mox + 6 + i * 9.5, moy + 4, 3, 68);
    chrome(ctx, mox - 8, moy - 4, 12, 84, [150, 154, 162]);
    chrome(ctx, mox + 116, moy - 4, 12, 84, [150, 154, 162]);
    bevelBox(ctx, BELT_X - 60, 742, 240, 16, [70, 72, 78], 3);
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.6)';
    ctx.shadowBlur = 12;
    const kx = 60, ky = 760;
    const bk = ctx.createLinearGradient(kx, 0, kx + 130, 0);
    bk.addColorStop(0, '#3a3e44');
    bk.addColorStop(0.3, '#9a9ea6');
    bk.addColorStop(0.5, '#6a6e76');
    bk.addColorStop(1, '#2a2c30');
    ctx.fillStyle = bk;
    ctx.beginPath();
    ctx.moveTo(kx, ky);
    ctx.lineTo(kx + 130, ky);
    ctx.lineTo(kx + 118, ky + 90);
    ctx.lineTo(kx + 12, ky + 90);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#3a7ab0';
    ctx.beginPath();
    ctx.ellipse(kx + 65, ky + 4, 63, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(200,230,255,0.4)';
    ctx.beginPath();
    ctx.ellipse(kx + 50, ky + 2, 30, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#2a2c30';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(kx + 65, ky, 66, 10, 0, 0, Math.PI * 2);
    ctx.stroke();

    const by = dunk > 0 ? BY + Math.sin((1 - dunk / 0.8) * Math.PI) * 260 : BY;
    const bxx = dunk > 0 ? lerp(bx, 120 - d.L * ppcm / 2, Math.sin((1 - dunk / 0.8) * Math.PI)) : bx;
    const p = profile(d, 72);
    const c0 = (p.top[0] + p.bot[0]) / 2;
    const th = Math.min((p.top[0] - p.bot[0]) * 0.55, 2);
    tongs(ctx, bxx - d.hl * 0.9 * ppcm + 4, by - c0 * ppcm, -1, 110);
    chrome(ctx, bxx - d.hl * 0.9 * ppcm, by - (c0 + th / 2) * ppcm, d.hl * 0.9 * ppcm, th * ppcm, [80, 82, 88], false);
    drawBlade(ctx, d, { ...G.job.craft, etch: 0.15 }, bxx, by, ppcm, 'final');
    ctx.save();
    bladePath(ctx, p, bxx, by, ppcm);
    ctx.clip();
    const segW = d.L / N * ppcm;
    for (let i = 0; i < N; i++) {
      const x = bxx + i * segW;
      const a = clamp(1 - g[i], 0, 1) * 0.9;
      if (a > 0.01) {
        ctx.fillStyle = `rgba(45,42,40,${a})`;
        ctx.fillRect(x, by - 12 * ppcm, segW + 1, 24 * ppcm);
      }
      if (h[i] > 0.15) {
        const k = clamp(h[i], 0, 1);
        const c = k < 0.6 ? [220, 180, 90] : k < 0.85 ? [170, 80, 130] : [60, 90, 220];
        ctx.fillStyle = rgb(c, 0.15 + k * 0.45);
        ctx.fillRect(x, by - 12 * ppcm, segW + 1, 24 * ppcm);
      }
    }
    ctx.restore();

    if (sparkK) light(ctx, BELT_X, BY, 200, [255, 170, 80], 0.3);
    vignette(ctx, 0.5);
    caption(ctx, 'Belt grinder', 'Scale off, shine on!', '#ffc163', 100);
    const mean = g.reduce((a, b) => a + Math.min(1, b), 0) / N;
    counter(ctx, `${Math.round(mean * 100)}%`, 'Bevel ground', 830);
    const mx = 40, mw = 270, my = 200;
    for (let i = 0; i < N; i++) {
      const x = mx + i * (mw / N);
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillRect(x, my, mw / N - 3, 40);
      ctx.fillStyle = g[i] > 1.3 ? '#ff5a4a' : '#8be07a';
      const gh = clamp(g[i], 0, 1.4) / 1.4 * 40;
      ctx.fillRect(x, my + 40 - gh, mw / N - 3, gh);
      const k = clamp(h[i], 0, 1);
      ctx.fillStyle = burned[i] ? '#3a5cff' : `rgba(255,${200 - k * 160 | 0},60,${0.3 + k * 0.7})`;
      ctx.fillRect(x, my + 46, mw / N - 3, 6);
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    ctx.beginPath();
    ctx.moveTo(mx, my + 40 - 40 / 1.4);
    ctx.lineTo(mx + mw, my + 40 - 40 / 1.4);
    ctx.stroke();
    ctx.font = '600 13px Archivo, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#cbb6a5';
    ctx.fillText('Bevel along the blade, and heat', mx, my + 70);
    if (mean < 0.05) hint(ctx, 'Hold and slide the blade across the belt', 650);
    drawStageBar(ctx);
  },
};
