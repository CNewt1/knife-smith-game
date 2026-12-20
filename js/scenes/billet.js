import { G, W, H, mount, clamp, lerp, toast } from '../game.js';
import { scene, floor, caption, counter, heatColor, rgb, meter, hint, tongs, bevelBox, chrome, rivet, hotMetal, vignette } from '../draw.js';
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
    const curT = heating ? lerp(temp, 1180, heatT / heatTime()) : temp;
    const hc = heatColor(curT);
    const glowK = clamp((curT - 600) / 600, 0, 1);
    scene(ctx, { glow: 0.3 + glowK, lx: BX, ly: BY, col: hc.map(v => v | 0) });
    floor(ctx, 700, BX, 0.3 + glowK, hc.map(v => v | 0));
    const platY = lerp(BY - 220, BY - 52 + squash * 14, pressT > 0 ? Math.sin((1 - pressT / 0.45) * Math.PI) : 0);
    chrome(ctx, BX - 222, 200, 18, BY + 40 - 200, [90, 92, 98]);
    chrome(ctx, BX + 204, 200, 18, BY + 40 - 200, [90, 92, 98]);
    bevelBox(ctx, BX - 240, 172, 480, 44, [74, 76, 82], 5);
    for (let i = 0; i < 8; i++) rivet(ctx, BX - 220 + i * 63, 194, 3.5);
    chrome(ctx, BX - 26, 214, 52, platY - 264, [168, 122, 92]);
    chrome(ctx, BX - 34, 214, 68, 16, [120, 122, 128], false);
    bevelBox(ctx, BX - 200, platY - 52, 400, 40, [70, 72, 78], 4);
    bevelBox(ctx, BX - 186, platY - 14, 372, 14, [104, 106, 112], 2, { shadow: false });
    bevelBox(ctx, BX - 230, BY + 22, 460, 22, [104, 106, 112], 3);
    bevelBox(ctx, BX - 250, BY + 44, 500, 56, [56, 58, 64], 5);
    for (let i = 0; i < 6; i++) rivet(ctx, BX - 220 + i * 88, BY + 72, 4);
    bevelBox(ctx, BX - 236, BY + 100, 40, 100, [44, 46, 50], 3);
    bevelBox(ctx, BX + 196, BY + 100, 40, 100, [44, 46, 50], 3);

    const j = G.job;
    const L = j.craft.layers;
    const hb = 74 * (1 - squash * 0.35);
    const bw = BW * (1 + squash * 0.12);
    const off = heating ? -Math.sin(Math.min(1, heatT / heatTime()) * Math.PI) * 420 : 0;
    const x0 = BX - bw / 2 + off, y0 = BY + 22 - hb;
    tongs(ctx, x0 + 4, y0 + hb / 2, -1, 130);
    hotMetal(ctx, () => { ctx.beginPath(); ctx.roundRect(x0, y0, bw, hb, 6); }, curT, x0, y0, x0 + bw, y0 + hb, { layers: Math.min(L, 64), seed: folds });
    if (flash > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = `rgba(255,190,120,${flash * 0.22})`;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }
    vignette(ctx, 0.6);

    caption(ctx, folds === 0 ? 'Weld the stack' : 'Fold it, crush it', heating ? 'Reheating...' : temp < 860 ? 'Too cold to weld!' : `Fold ${folds}/${maxFolds}`, temp < 860 ? '#ff5a4a' : '#ffc163', 100);
    meter(ctx, 90, 250, 360, 20, 0.5 + 0.5 * Math.sin(needle), [
      { a: 0.5 - green() - 0.13, b: 0.5 + green() + 0.13, col: '#7a5a20' },
      { a: 0.5 - green(), b: 0.5 + green(), col: '#3f8a3a' },
    ], '#ffffff');
    ctx.font = '600 14px Archivo, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#cbb6a5';
    ctx.fillText('Weld pressure', W / 2, 294);
    meter(ctx, 508, 260, 16, 260, clamp((temp - 500) / 700, 0, 1), [{ a: (860 - 500) / 700, b: 1, col: '#6b3a14' }], rgb(hc), true);
    ctx.fillText(`${Math.round(temp)}\u00B0`, 512, 545);
    counter(ctx, L, 'Layers', 770);
    drawStageBar(ctx);
    if (!heating && pressT === 0 && folds < maxFolds) hint(ctx, 'Tap when the needle is in the green', 830);
  },
};
