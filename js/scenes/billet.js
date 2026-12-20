import { G, W, H, mount, clamp, lerp, toast } from '../game.js';
import { wall, floor, caption, counter, heatColor, rgb, meter, hint, tongs } from '../draw.js';
import { sparks, shake, popText, smoke } from '../fx.js';
import { sfx } from '../audio.js';
import { drawStageBar, nextStage, addFlaw } from '../job.js';

let temp, folds, maxFolds, results, needle, pressT, heating, heatT, ui, squash, flash, msg, done;
const BX = W / 2, BY = 600, BW = 280;

function green() {
  return [0.1, 0.14, 0.19][G.save.up.press];
}

function heatTime() {
  return [1.6, 1.0, 0.5][G.save.up.forge];
}

function press() {
  if (pressT > 0 || heating || done) return;
  if (folds >= maxFolds) { toast('Your press cannot fold any more. Upgrade for more layers.'); return; }
  pressT = 0.45;
  const v = 0.5 + 0.5 * Math.sin(needle);
  const off = Math.abs(v - 0.5);
  const g = green();
  let q, label, col;
  if (temp < 860) {
    q = 0.4; label = 'Too cold, cold shut!'; col = '#ff5a4a';
    addFlaw('cold shut in the weld');
    sfx.bad();
  } else if (off < g) {
    q = 1; label = 'Perfect weld'; col = '#8be07a';
    sfx.good();
  } else if (off < g + 0.13) {
    q = 0.78; label = 'Okay weld'; col = '#ffc163';
  } else {
    q = 0.5; label = 'Weak weld'; col = '#ff8a2a';
    if (Math.random() < 0.5) addFlaw('delamination');
  }
  results.push(q);
  folds++;
  G.job.craft.layers *= 2;
  temp -= 60;
  squash = 1;
  flash = 1;
  msg = { text: label, col, t: 1.2 };
  sfx.press();
  setTimeout(() => sfx.clang(0.8), 120);
  shake(10);
  sparks(BX, BY - 10, 40, { spread: Math.PI, max: 600 });
  popText(BX, BY - 100, label, col, 24);
}

function reheat() {
  if (heating || done) return;
  heating = true;
  heatT = 0;
  sfx.whoosh();
}

function finish() {
  if (done) return;
  done = true;
  const j = G.job;
  const avg = results.length ? results.reduce((a, b) => a + b, 0) / results.length : 0.85;
  j.craft.q.weld = avg;
  if (folds < 2) toast('Few folds means bold, chunky layers');
  setTimeout(nextStage, 300);
}

function buildUI() {
  ui = mount(`<div class="bottom row" style="gap:10px">
    <button id="heat" class="grow">Back in the fire</button>
    <button id="press" class="go grow">Press</button>
    <button id="done" class="grow">Done folding</button>
  </div>`);
  ui.querySelector('#heat').onclick = reheat;
  ui.querySelector('#press').onclick = press;
  ui.querySelector('#done').onclick = finish;
}

export default {
  enter() {
    temp = 1180;
    folds = 0;
    maxFolds = [3, 5, 8][G.save.up.press];
    results = [];
    needle = 0;
    pressT = 0;
    heating = false;
    heatT = 0;
    squash = 0;
    flash = 0;
    msg = null;
    done = false;
    buildUI();
  },
  key(e) {
    if (e.code === 'Space') { e.preventDefault(); press(); }
  },
  down(x, y) {
    if (y < 820) press();
  },
  update(dt) {
    needle += dt * (2.4 + folds * 0.45);
    if (pressT > 0) pressT = Math.max(0, pressT - dt);
    squash = Math.max(0, squash - dt * 2.5);
    flash = Math.max(0, flash - dt * 2);
    if (msg) { msg.t -= dt; if (msg.t <= 0) msg = null; }
    if (heating) {
      heatT += dt;
      if (heatT > heatTime()) {
        heating = false;
        temp = 1180;
        sfx.fire();
      }
    } else {
      temp = Math.max(500, temp - dt * 34);
    }
    if (temp > 900 && Math.random() < dt * 4) smoke(BX + (Math.random() - 0.5) * BW, BY - 40, 1, '120,90,70');
  },
  draw(ctx) {
    wall(ctx, 0.6 + (temp - 600) / 1200, BX, BY);
    floor(ctx, 690);
    const top = 160;
    const platY = lerp(BY - 260, BY - 52 + squash * 14, pressT > 0 ? Math.sin((1 - pressT / 0.45) * Math.PI) : 0);
    ctx.fillStyle = '#8a7a70';
    ctx.fillRect(BX - 14, 0, 28, platY - 50);
    const pg = ctx.createLinearGradient(0, platY - 50, 0, platY);
    pg.addColorStop(0, '#4a4c52');
    pg.addColorStop(1, '#2a2b2f');
    ctx.fillStyle = pg;
    ctx.fillRect(BX - 190, platY - 50, 380, 50);
    ctx.fillStyle = '#7a7d84';
    ctx.fillRect(BX - 190, platY - 50, 380, 4);
    ctx.fillStyle = '#3b3d42';
    ctx.fillRect(BX - 210, BY + 20, 420, 40);
    ctx.fillStyle = '#26272b';
    ctx.fillRect(BX - 230, BY + 60, 460, 30);
    ctx.fillRect(BX - 200, top, 16, BY + 20 - top);
    ctx.fillRect(BX + 184, top, 16, BY + 20 - top);

    const j = G.job;
    const L = j.craft.layers;
    const hb = 74 * (1 - squash * 0.35);
    const bw = BW * (1 + squash * 0.12);
    const x0 = BX - bw / 2, y0 = BY + 20 - hb;
    const hc = heatColor(heating ? lerp(temp, 1180, heatT / heatTime()) : temp);
    const vis = Math.min(L, 60);
    const sh = hb / vis;
    const off = heating ? -Math.sin(Math.min(1, heatT / heatTime()) * Math.PI) * 420 : 0;
    for (let i = 0; i < vis; i++) {
      const bright = i % 2 === 0;
      const base = bright ? [215, 215, 220] : [70, 70, 74];
      const k = clamp((temp - 500) / 500, 0, 1);
      const c = [lerp(base[0], hc[0], k * 0.85), lerp(base[1], hc[1], k * 0.85), lerp(base[2], hc[2], k * 0.85)];
      ctx.fillStyle = rgb(c);
      ctx.fillRect(x0 + off, y0 + i * sh, bw, Math.ceil(sh));
    }
    if (temp > 700) {
      ctx.save();
      ctx.shadowColor = rgb(hc);
      ctx.shadowBlur = 30 * clamp((temp - 700) / 400, 0, 1);
      ctx.strokeStyle = rgb(hc, 0.6);
      ctx.strokeRect(x0 + off, y0, bw, hb);
      ctx.restore();
    }
    tongs(ctx, x0 + off, y0 + hb / 2, -1, 120);
    if (flash > 0) {
      ctx.fillStyle = `rgba(255,220,160,${flash * 0.25})`;
      ctx.fillRect(0, 0, W, H);
    }

    caption(ctx, folds === 0 ? 'Weld the stack' : 'Fold it, crush it', heating ? 'Reheating...' : temp < 860 ? 'Too cold to weld!' : `Fold ${folds}/${maxFolds}`, temp < 860 ? '#ff5a4a' : '#ffc163', 100);
    meter(ctx, 70, 200, 400, 20, 0.5 + 0.5 * Math.sin(needle), [
      { a: 0.5 - green() - 0.13, b: 0.5 + green() + 0.13, col: '#7a5a20' },
      { a: 0.5 - green(), b: 0.5 + green(), col: '#3f8a3a' },
    ], '#ffffff');
    ctx.font = '600 14px Archivo, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#cbb6a5';
    ctx.fillText('Weld pressure', W / 2, 244);
    meter(ctx, 492, 260, 18, 260, clamp((temp - 500) / 700, 0, 1), [{ a: (860 - 500) / 700, b: 1, col: '#6b3a14' }], rgb(hc), true);
    ctx.fillText(`${Math.round(temp)}\u00B0`, 500, 545);
    counter(ctx, L, 'Layers', 770);
    drawStageBar(ctx);
    if (!heating && pressT === 0 && folds < maxFolds) hint(ctx, 'Tap when the needle is in the green', 830);
  },
};
