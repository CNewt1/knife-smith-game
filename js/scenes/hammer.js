import { G, W, H, mount, clamp, lerp, toast } from '../game.js';
import { wall, floor, caption, counter, heatColor, rgb, meter, hint, anvil, tongs } from '../draw.js';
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
    wall(ctx, 0.5 + (temp - 600) / 1100, W / 2, AY);
    floor(ctx, 720);
    anvil(ctx, 270, AY, 380);
    const off = heating ? -Math.sin(Math.min(1, heatT / heatTime()) * Math.PI) * 500 : 0;
    const tgt = profile(d, 72);
    ctx.save();
    ctx.setLineDash([6, 6]);
    ctx.strokeStyle = 'rgba(111,214,232,0.55)';
    ctx.lineWidth = 2;
    bladePath(ctx, tgt, X, Y, ppcm);
    ctx.stroke();
    ctx.restore();
    const mp = morphProfile(d, m, 72);
    const hc = heatColor(heating ? lerp(temp, 1150, heatT / heatTime()) : temp);
    ctx.save();
    ctx.translate(off, 0);
    const p0 = profile(d, 4);
    const c0 = (p0.top[0] + p0.bot[0]) / 2;
    const th = Math.min((p0.top[0] - p0.bot[0]) * 0.55, 2);
    ctx.fillStyle = rgb(hc.map(v => v * 0.8));
    ctx.fillRect(X - d.hl * 0.9 * ppcm, Y - (c0 + th / 2) * ppcm, d.hl * 0.9 * ppcm + 2, th * ppcm);
    bladePath(ctx, mp, X, Y, ppcm);
    ctx.shadowColor = rgb(hc);
    ctx.shadowBlur = clamp((temp - 700) / 10, 0, 30);
    ctx.fillStyle = rgb(hc);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(0,0,0,0.3)';
    ctx.stroke();
    tongs(ctx, X - d.hl * 0.9 * ppcm, Y - c0 * ppcm, -1, 90);
    ctx.restore();

    const hy = swing > 0 ? Y - 60 - (1 - Math.sin((1 - swing / 0.15) * Math.PI)) * 120 : Y - 190;
    ctx.save();
    ctx.translate(hx, hy);
    ctx.fillStyle = '#6b4a30';
    ctx.fillRect(-6, -150, 12, 150);
    const hg = ctx.createLinearGradient(-34, 0, 34, 0);
    hg.addColorStop(0, '#4b4d52');
    hg.addColorStop(0.5, '#9a9da4');
    hg.addColorStop(1, '#3a3c40');
    ctx.fillStyle = hg;
    ctx.fillRect(-30, -10, 60, 50);
    ctx.restore();

    caption(ctx, 'Hammer it to shape', heating ? 'Reheating...' : temp < 700 ? 'Too cold, reheat!' : 'Strike where it needs work', temp < 700 ? '#ff5a4a' : '#ffc163', 100);
    meter(ctx, 492, 200, 18, 260, clamp((temp - 450) / 750, 0, 1), [{ a: (820 - 450) / 750, b: 1, col: '#6b3a14' }], rgb(hc), true);
    ctx.font = '600 14px Archivo, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#cbb6a5';
    ctx.fillText(`${Math.round(temp)}\u00B0`, 500, 485);
    counter(ctx, `${Math.round(mean() * 100)}%`, 'Shaped', 820);
    drawStageBar(ctx);
    if (strikes < 4) hint(ctx, 'Tap along the blade to hammer it toward the dashed outline', 180);
  },
};
