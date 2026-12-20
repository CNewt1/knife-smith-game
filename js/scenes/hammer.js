import { G, W, H, mount, clamp, lerp, toast } from '../game.js';
import { scene, floor, caption, counter, heatColor, rgb, meter, hint, anvil, tongs, hotMetal, light, chrome, roundRect, vignette } from '../draw.js';
import { sparks, shake, popText, smoke } from '../fx.js';
import { sfx } from '../audio.js';
import { drawStageBar, nextStage, addFlaw } from '../job.js';
import { morphProfile, profile, bladePath, geometry } from '../knife.js';

const N = 10;
const AY = 600;
let m, temp, cd, hx, swing, heating, heatT, cold, strikes, ui, done, ppcm, X, Y, doneBtn, crackRolled;

function heatTime() {
  return [1.4, 0.9, 0.45][G.save.up.forge];
}

function power() {
  return [0.17, 0.23, 0.32][G.save.up.hammer];
}

function mean() {
  return m.reduce((a, b) => a + Math.min(1, b), 0) / N;
}

function strike(x) {
  if (cd > 0 || heating || done) return;
  const d = G.job.d;
  const mp = morphProfile(d, m, 40);
  const t = (x - X) / (mp.len * ppcm);
  if (t < -0.05 || t > 1.08) return;
  cd = 0.15;
  swing = 0.15;
  hx = x;
  strikes++;
  let tf = temp > 820 ? 1 : temp > 650 ? lerp(0.35, 1, (temp - 650) / 170) : 0.15;
  const pw = power() * tf;
  for (let k = 0; k < N; k++) {
    const tk = k / (N - 1);
    const f = Math.exp(-(((t - tk) * N / 1.5) ** 2));
    m[k] = Math.min(1.35, m[k] + pw * f);
  }
  temp -= 7;
  const y = Y + 10;
  if (temp < 700) {
    cold++;
    sfx.thud(0.8);
    popText(x, y - 90, 'Too cold!', '#ff5a4a', 22);
    if (temp < 630 && !crackRolled && Math.random() < 0.3) {
      crackRolled = true;
      addFlaw('stress crack from cold forging');
      sfx.crack();
      popText(x, y - 120, 'A crack formed', '#ff5a4a', 24);
    }
  } else {
    sfx.clang(0.5 + tf * 0.5);
  }
  sparks(x, y - 20, temp > 900 ? 26 : 10, { spread: Math.PI * 1.2, max: 480 });
  shake(5 + tf * 4);
  if (!done && m.every(v => v >= 0.97)) {
    popText(W / 2, 300, 'Shape complete!', '#8be07a', 30);
    sfx.good();
  }
}

function reheat() {
  if (heating || done) return;
  heating = true;
  heatT = 0;
  sfx.whoosh();
}

function finish() {
  if (done) return;
  const mn = mean();
  if (mn < 0.75) return toast('Keep hammering, it is not knife shaped yet');
  done = true;
  const over = m.reduce((a, b) => a + Math.max(0, b - 1.12), 0);
  let q = mn * mn * 1.02 - cold * 0.03 - over * 0.12;
  if (over > 0.8) addFlaw('thin spots from over-forging');
  G.job.craft.q.forge = clamp(q, 0.1, 1);
  sfx.good();
  setTimeout(nextStage, 300);
}

export default {
  enter() {
    m = new Array(N).fill(0);
    temp = 1150;
    cd = 0;
    swing = 0;
    heating = false;
    heatT = 0;
    cold = 0;
    strikes = 0;
    done = false;
    crackRolled = false;
    const d = G.job.d;
    const g = geometry(d);
    ppcm = Math.min(380 / d.L, 150 / (g.hmax + 1), 24);
    X = 110;
    const p = profile(d, 6);
    Y = AY - 8 + p.bot[0] * ppcm;
    hx = X + d.L * ppcm * 0.3;
    ui = mount(`<div class="bottom row" style="gap:10px">
      <button id="heat" class="grow">Back in the fire</button>
      <button id="done" class="go grow">Shape done</button>
    </div>`);
    ui.querySelector('#heat').onclick = reheat;
    doneBtn = ui.querySelector('#done');
    doneBtn.onclick = finish;
  },
  key(e) {
    if (e.code === 'Space') { e.preventDefault(); strike(G.pointer.x); }
  },
  down(x, y) {
    if (y < 860) strike(x);
  },
  move(x) {
    if (!swing) hx = x;
  },
  update(dt) {
    cd = Math.max(0, cd - dt);
    swing = Math.max(0, swing - dt);
    if (heating) {
      heatT += dt;
      if (heatT > heatTime()) { heating = false; temp = 1150; sfx.fire(); }
    } else temp = Math.max(450, temp - dt * 26);
    if (temp > 950 && Math.random() < dt * 3) smoke(X + 100, Y - 40, 1, '120,90,70');
    doneBtn.disabled = mean() < 0.75;
  },
  draw(ctx) {
    const d = G.job.d;
    const curT = heating ? lerp(temp, 1150, heatT / heatTime()) : temp;
    const hc = heatColor(curT);
    const gk = clamp((curT - 600) / 600, 0, 1);
    const hcol = hc.map(v => v | 0);
    scene(ctx, { glow: 0.25 + gk, lx: X + d.L * ppcm * 0.4, ly: Y, col: hcol, windowAt: [40, 200, 86, 120] });
    floor(ctx, 800, 270, 0.25 + gk, hcol);
    anvil(ctx, 270, AY, 380);
    const off = heating ? -Math.sin(Math.min(1, heatT / heatTime()) * Math.PI) * 500 : 0;
    const tgt = profile(d, 72);
    ctx.save();
    ctx.setLineDash([7, 6]);
    ctx.strokeStyle = 'rgba(120,225,245,0.7)';
    ctx.lineWidth = 2.5;
    bladePath(ctx, tgt, X, Y, ppcm);
    ctx.stroke();
    ctx.restore();
    const mp = morphProfile(d, m, 72);
    ctx.save();
    ctx.translate(off, 0);
    const p0 = profile(d, 4);
    const c0 = (p0.top[0] + p0.bot[0]) / 2;
    const th = Math.min((p0.top[0] - p0.bot[0]) * 0.55, 2);
    const tx = X - d.hl * 0.9 * ppcm, ty = Y - (c0 + th / 2) * ppcm;
    tongs(ctx, tx + 4, Y - c0 * ppcm, -1, 100);
    let minY = Infinity, maxY = -Infinity;
    for (let i = 0; i < mp.n; i++) { minY = Math.min(minY, Y - mp.top[i] * ppcm); maxY = Math.max(maxY, Y - mp.bot[i] * ppcm); }
    hotMetal(ctx, () => {
      bladePath(ctx, mp, X, Y, ppcm);
      ctx.rect(tx, ty, d.hl * 0.9 * ppcm + 2, th * ppcm);
    }, curT, tx, minY, X + mp.len * ppcm, maxY, { layers: G.job.craft.layers > 1 ? 18 : 0, seed: 3 });
    ctx.restore();
    light(ctx, X + mp.len * ppcm * 0.5, AY, 260, hcol, 0.18 * gk, 0.4);

    const hy = swing > 0 ? Y - 60 - (1 - Math.sin((1 - swing / 0.15) * Math.PI)) * 120 : Y - 190;
    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate(swing > 0 ? 0 : -0.08);
    const hg = ctx.createLinearGradient(-8, 0, 8, 0);
    hg.addColorStop(0, '#4a2e1c');
    hg.addColorStop(0.4, '#9a6a44');
    hg.addColorStop(1, '#3a2414');
    ctx.fillStyle = hg;
    roundRect(ctx, -8, -170, 16, 175, 7);
    ctx.fill();
    ctx.strokeStyle = 'rgba(40,20,10,0.5)';
    ctx.beginPath();
    ctx.moveTo(-2, -160); ctx.lineTo(-1, -20);
    ctx.moveTo(3, -150); ctx.lineTo(2, -40);
    ctx.stroke();
    ctx.shadowColor = 'rgba(0,0,0,0.6)';
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 6;
    chrome(ctx, -38, -14, 76, 52, [130, 134, 142]);
    ctx.shadowColor = 'transparent';
    chrome(ctx, -40, 30, 80, 10, [170, 174, 182], false);
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(-38, -14, 76, 2);
    ctx.restore();
    vignette(ctx, 0.55);

    caption(ctx, 'Hammer it to shape', heating ? 'Reheating...' : temp < 700 ? 'Too cold, reheat!' : 'Strike where it needs work', temp < 700 ? '#ff5a4a' : '#ffc163', 100);
    meter(ctx, 508, 220, 16, 260, clamp((temp - 450) / 750, 0, 1), [{ a: (820 - 450) / 750, b: 1, col: '#6b3a14' }], rgb(hc), true);
    ctx.font = '600 14px Archivo, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#cbb6a5';
    ctx.fillText(`${Math.round(temp)}\u00B0`, 512, 505);
    counter(ctx, `${Math.round(mean() * 100)}%`, 'Shaped', 820);
    drawStageBar(ctx);
    if (strikes < 4) hint(ctx, 'Tap along the blade to hammer it to the outline', 190);
  },
};
