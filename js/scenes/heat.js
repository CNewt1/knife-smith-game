import { G, W, H, mount, clamp, lerp, toast, go, esc } from '../game.js';
import { wall, floor, caption, counter, heatColor, rgb, meter, hint, window_, roundRect } from '../draw.js';
import { sparks, shake, popText, smoke, flame, bubbles } from '../fx.js';
import { sfx, loop, loopParam } from '../audio.js';
import { drawStageBar, nextStage, addFlaw } from '../job.js';
import { STEELS } from '../data.js';
import { byId, drawBlade, profile, bladePath, geometry } from '../knife.js';

let phase, temp, holding, soak, over, peak, ui, medium, drop, airT, cracked, temperT, temperC, d, s, drift, ppcm;

const MEDIA = [
  { id: 'oil', name: 'Canola oil', hard: 0, risk: 1, note: 'Safe. Can catch fire.' },
  { id: 'water', name: 'Water', hard: 2, risk: 3.2, note: 'Harder steel, real crack risk.' },
  { id: 'brine', name: 'Brine', hard: 3, risk: 4.2, note: 'Hardest, riskiest.', lvl: 1 },
  { id: 'parks', name: 'Fast oil', hard: 2, risk: 0.8, note: 'Water hardness, oil safety.', lvl: 2 },
];

function window2() {
  return s.temp;
}

function maxTemp() {
  return [1000, 1150, 1200][G.save.up.forge];
}

function rate() {
  return [130, 180, 260][G.save.up.forge];
}

function setUI(html) {
  if (ui) ui.remove();
  ui = mount(html);
}

function toChoose() {
  phase = 'choose';
  loop('fire', false);
  const lv = G.save.up.quench;
  setUI(`<div class="bottom col" style="gap:8px">
    <div class="small">Pick your quench. The clock is ticking, the blade is cooling.</div>
    <div class="grid2">${MEDIA.map(m => `<button class="opt" data-m="${m.id}" ${(m.lvl || 0) > lv ? 'disabled' : ''}>${esc(m.name)}<span class="small">${esc((m.lvl || 0) > lv ? 'Needs better quench tank' : m.note)}</span></button>`).join('')}</div>
  </div>`);
  ui.querySelectorAll('[data-m]').forEach(b => b.onclick = () => {
    medium = MEDIA.find(m => m.id === b.dataset.m);
    phase = 'quench';
    drop = 0;
    sfx.click();
    setUI(`<div class="bottom"><div class="small" style="text-align:center">Hold anywhere to plunge it in. Fast and straight.</div></div>`);
  });
}

function rollCrack() {
  const g = geometry(d);
  const thin = clamp((4 - d.thick) / 3, 0, 1);
  const overK = 1 + over * 0.8;
  const air = Math.max(0, airT - 1.2) * 0.3;
  let p = 0.025 * s.crack * medium.risk * (1 + thin * 1.5) * overK * (1 + (g.hmax > 6 ? 0.4 : 0));
  p += air * 0.02;
  p *= [1, 0.7, 0.5][G.save.up.quench];
  if (G.job.craft.flaws.some(f => f.includes('crack'))) p *= 2.2;
  return Math.random() < p;
}

function quenched() {
  phase = 'quenched';
  temperT = 0;
  const j = G.job;
  cracked = rollCrack();
  loop('hiss', false);
  if (cracked) {
    sfx.crack();
    shake(18);
    popText(W / 2, 360, 'TINK...', '#ff5a4a', 40);
    j.cracked = true;
    G.save.stats.cracked++;
    setTimeout(() => go('result', { cracked: true }), 1800);
    return;
  }
  const lost = clamp((airT - 1.5) * 1.5, 0, 4);
  j.craft.hrc = s.hard + medium.hard - lost - over * 1.5;
  if (lost > 1.5) addFlaw('soft spots from a slow quench');
  const soakQ = clamp(soak / 3, 0, 1);
  j.craft.q.ht = clamp(soakQ * (1 - over * 0.25) * (1 - lost * 0.08), 0.1, 1);
  setTimeout(toTemper, 1200);
}

function toTemper() {
  phase = 'temper';
  temperC = 200;
  setUI(`<div class="bottom col" style="gap:10px">
    <div class="row"><span class="grow">Temper heat</span><b id="tv">200\u00B0C</b></div>
    <input type="range" id="tmp" min="175" max="330" step="5" value="200">
    <div class="small" id="tnote"></div>
    <button class="go" id="go">Temper it</button>
  </div>`);
  const r = ui.querySelector('#tmp');
  const upd = () => {
    temperC = Number(r.value);
    ui.querySelector('#tv').textContent = `${temperC}\u00B0C ${temperName(temperC)}`;
    const dh = (temperC - 175) / 155 * 7;
    ui.querySelector('#tnote').textContent = `Final about ${Math.round(G.job.craft.hrc - 1 - dh)} HRC. ${temperC < 210 ? 'Very hard and keen, more brittle.' : temperC < 260 ? 'Balanced, a good all-rounder.' : 'Springy and tough, softer edge.'}`;
  };
  r.oninput = upd;
  upd();
  ui.querySelector('#go').onclick = () => {
    const j = G.job;
    const dh = (temperC - 175) / 155 * 7;
    j.craft.hrc = j.craft.hrc - 1 - dh;
    j.craft.tough = clamp(s.tough + (temperC - 175) / 155 * 28 - 6, 10, 100);
    j.craft.temper = temperC;
    phase = 'tempering';
    temperT = 0;
    ui.remove();
    sfx.whoosh();
  };
}

function temperName(c) {
  if (c < 215) return 'straw';
  if (c < 245) return 'bronze';
  if (c < 285) return 'purple';
  return 'blue';
}

function temperColor(c) {
  const stops = [[175, [200, 200, 200]], [210, [220, 190, 110]], [240, [180, 110, 50]], [270, [130, 60, 130]], [300, [60, 80, 190]], [330, [90, 140, 200]]];
  for (let i = 1; i < stops.length; i++) {
    if (c <= stops[i][0]) {
      const f = (c - stops[i - 1][0]) / (stops[i][0] - stops[i - 1][0]);
      const a = stops[i - 1][1], b = stops[i][1];
      return [lerp(a[0], b[0], f), lerp(a[1], b[1], f), lerp(a[2], b[2], f)];
    }
  }
  return stops[stops.length - 1][1];
}

function drawVertical(ctx, cx, topY, look, tint, alpha = 1) {
  const p = profile(d, 72);
  ctx.save();
  ctx.translate(cx, topY);
  ctx.rotate(Math.PI / 2);
  const c0 = (p.top[0] + p.bot[0]) / 2;
  ctx.fillStyle = '#4a4c50';
  const th = Math.min((p.top[0] - p.bot[0]) * 0.55, 2);
  ctx.fillRect(-d.hl * 0.9 * ppcm, -(c0 + th / 2) * ppcm + c0 * ppcm, d.hl * 0.9 * ppcm, th * ppcm);
  ctx.translate(0, c0 * ppcm);
  if (look === 'hot') {
    bladePath(ctx, p, 0, 0, ppcm);
    ctx.fillStyle = rgb(tint);
    ctx.shadowColor = rgb(tint);
    ctx.shadowBlur = 30;
    ctx.fill();
  } else {
    drawBlade(ctx, d, G.job.craft, 0, 0, ppcm, 'raw');
    if (tint) {
      bladePath(ctx, p, 0, 0, ppcm);
      ctx.fillStyle = rgb(tint, alpha);
      ctx.fill();
    }
  }
  ctx.restore();
}

export default {
  enter() {
    const j = G.job;
    d = j.d;
    s = byId(STEELS, d.steel);
    phase = 'furnace';
    temp = 300;
    holding = false;
    soak = 0;
    over = 0;
    peak = 0;
    airT = 0;
    drop = 0;
    drift = 0;
    cracked = false;
    medium = null;
    const g = geometry(d);
    ppcm = Math.min(360 / (d.L + d.hl * 0.9), 120 / (g.hmax + 1), 18);
    if (s.temp[0] > maxTemp()) toast('This steel needs a hotter forge');
    setUI(`<div class="bottom row" style="gap:10px">
      <button id="pull" class="go grow" disabled>Pull it out</button>
    </div>`);
    ui.querySelector('#pull').onclick = () => {
      if (soak < 0.5) return toast('Let it soak in the target zone first');
      airT = 0;
      toChoose();
    };
  },
  exit() {
    loop('fire', false);
    loop('hiss', false);
  },
  down(x, y) {
    if (phase === 'furnace' && y < 860) { holding = true; loop('fire', true, { type: 'lowpass', freq: 500, vol: 0.25 }); }
    if (phase === 'quench') holding = true;
  },
  up() {
    holding = false;
    if (phase === 'furnace') loopParam('fire', 300, 0.08);
  },
  key(e) {
    if (e.code === 'Space') { e.preventDefault(); this.down(0, 0); }
  },
  keyup(e) {
    if (e.code === 'Space') this.up();
  },
  update(dt) {
    const [lo, hi] = window2();
    if (phase === 'furnace') {
      drift += dt;
      const noise = [1, 0.5, 0.15][G.save.up.forge] * Math.sin(drift * 2.1) * 25;
      const lv = G.save.up.forge;
      const target = holding ? maxTemp() : 400;
      const near = temp > lo - 100 ? [1, 0.6, 0.4][lv] : 1;
      temp += (target - temp) * dt * (holding ? rate() / 600 * near : [0.25, 0.15, 0.1][lv]) + noise * dt;
      temp = Math.min(temp, maxTemp());
      if (temp >= lo && temp <= hi) soak += dt;
      if (temp > hi + 25) over += dt * 0.25;
      if (temp > hi + 80 && !G.job.craft.flaws.includes('coarse grain from overheating')) {
        if (over > 0.6) { addFlaw('coarse grain from overheating'); popText(W / 2, 300, 'Overheated!', '#ff5a4a'); sfx.bad(); }
      }
      peak = Math.max(peak, temp);
      if (holding && Math.random() < dt * 8) flame(W / 2, 560, 200, 1);
      const btn = ui && ui.querySelector('#pull');
      if (btn) btn.disabled = soak < 0.5;
    } else if (phase === 'choose') {
      airT += dt;
      temp -= dt * 60;
    } else if (phase === 'quench') {
      if (drop < 1) {
        airT += dt;
        temp -= dt * 60;
      }
      if (holding) {
        const before = drop;
        drop = Math.min(1, drop + dt * 1.6);
        if (before === 0 && drop > 0) { loop('hiss', true, { type: 'highpass', freq: 2500, vol: 0.25 }); }
        if (medium.id === 'oil' && Math.random() < dt * 20) flame(W / 2, 330, 160, 2);
        if (Math.random() < dt * 30) bubbles(W / 2, 420 + drop * 300, 60, 2);
        if (Math.random() < dt * 8) sfx.bubble();
        if (drop >= 1) {
          if (medium.id === 'oil' || medium.id === 'parks') { sfx.fire(); popText(W / 2, 260, 'It catches fire!', '#ff5a4a', 30); }
          else sfx.hiss(1.5);
          quenched();
        }
      }
    } else if (phase === 'quenched') {
      temperT += dt;
      if (medium && (medium.id === 'oil' || medium.id === 'parks') && temperT < 1) flame(W / 2, 330, 160, 2);
      if (Math.random() < dt * 20) bubbles(W / 2, 700, 100, 1);
    } else if (phase === 'tempering') {
      temperT += dt;
      if (temperT > 2.2) {
        phase = 'done';
        sfx.good();
        setTimeout(nextStage, 600);
      }
    }
  },
  draw(ctx) {
    const [lo, hi] = window2();
    if (phase === 'furnace' || phase === 'choose') {
      wall(ctx, 0.4 + temp / 1600, W / 2, 500);
      floor(ctx, 720);
      window_(ctx, 30, 330, 80, 110);
      ctx.fillStyle = '#2d2622';
      roundRect(ctx, 60, 380, 420, 260, 18);
      ctx.fill();
      const ig = ctx.createRadialGradient(W / 2, 520, 10, W / 2, 520, 200);
      const fc = heatColor(Math.max(500, temp + 100));
      ig.addColorStop(0, rgb(fc));
      ig.addColorStop(1, rgb(fc.map(v => v * 0.3)));
      ctx.fillStyle = ig;
      roundRect(ctx, 90, 420, 360, 180, 12);
      ctx.fill();
      const p = profile(d, 72);
      const X = phase === 'choose' ? W / 2 - d.L * ppcm / 2 : W / 2 - d.L * ppcm / 2;
      const Y = phase === 'choose' ? 300 : 520;
      const hc = heatColor(temp);
      ctx.save();
      bladePath(ctx, p, X, Y, ppcm);
      ctx.fillStyle = rgb(hc);
      ctx.shadowColor = rgb(hc);
      ctx.shadowBlur = 25;
      ctx.fill();
      ctx.restore();
      caption(ctx, phase === 'choose' ? 'Out of the fire' : 'Through the furnace', `Target ${lo} to ${hi}\u00B0C`, '#ffc163', 100);
      const k = v => clamp((v - 300) / (maxTemp() - 300 + 100), 0, 1);
      meter(ctx, 492, 300, 18, 300, k(temp), [{ a: k(lo), b: k(hi), col: '#3f8a3a' }, { a: k(hi + 25), b: 1, col: '#7a2a1a' }], '#ffffff', true);
      counter(ctx, `${Math.round(temp)}\u00B0C`, phase === 'furnace' ? `Soak ${Math.min(3, soak).toFixed(1)} of 3 s` : 'Cooling!', 790, temp >= lo && temp <= hi ? '#8be07a' : '#ffc163');
      if (phase === 'furnace' && soak < 0.1) hint(ctx, 'Hold to fire the forge, let go to cool', 190);
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillRect(60, 690, 420, 10);
      ctx.fillStyle = '#8be07a';
      ctx.fillRect(60, 690, 420 * clamp(soak / 3, 0, 1), 10);
    } else if (phase === 'quench' || phase === 'quenched') {
      wall(ctx, 0.5, W / 2, 500);
      floor(ctx, 800);
      const tank = medium.id === 'water' || medium.id === 'brine' ? [60, 110, 150] : [150, 100, 30];
      ctx.fillStyle = 'rgba(20,15,12,0.8)';
      ctx.fillRect(W / 2 - 110, 330, 220, 470);
      ctx.fillStyle = rgb(tank, 0.55);
      ctx.fillRect(W / 2 - 104, 340, 208, 456);
      const p = profile(d, 72);
      const len = (d.L + d.hl * 0.9) * ppcm;
      const topY = lerp(80, 360, drop) - (phase === 'quenched' ? 0 : 0);
      const hc = heatColor(phase === 'quenched' ? 500 : temp);
      if (cracked) {
        drawVertical(ctx, W / 2, topY + 40, 'raw');
        ctx.strokeStyle = '#ff5a4a';
        ctx.lineWidth = 3;
        ctx.beginPath();
        const cy = topY + 40 + (d.hl * 0.9 + d.L * 0.55) * ppcm;
        ctx.moveTo(W / 2 - 30, cy);
        ctx.lineTo(W / 2 - 8, cy + 8);
        ctx.lineTo(W / 2 + 6, cy - 6);
        ctx.lineTo(W / 2 + 30, cy + 4);
        ctx.stroke();
      } else if (phase === 'quenched') drawVertical(ctx, W / 2, topY + 40, 'raw');
      else drawVertical(ctx, W / 2, topY, 'hot', hc);
      ctx.strokeStyle = rgb(tank.map(v => Math.min(255, v + 80)));
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(W / 2 - 104, 340);
      ctx.lineTo(W / 2 + 104, 340);
      ctx.stroke();
      caption(ctx, cracked ? 'It cracked' : phase === 'quenched' ? `Into ${medium.name.toLowerCase()}` : 'Quench it', cracked ? 'The steel could not take it' : phase === 'quenched' ? 'Hardened' : 'Hold to plunge', cracked ? '#ff5a4a' : '#ffc163', 100);
      if (phase === 'quench') counter(ctx, `${airT.toFixed(1)} s`, 'Air time', 880, airT > 1.5 ? '#ff5a4a' : '#ffc163');
    } else {
      wall(ctx, 0.35, W / 2, 500);
      floor(ctx, 760);
      ctx.fillStyle = '#2b2b2e';
      roundRect(ctx, 70, 300, 400, 320, 16);
      ctx.fill();
      ctx.fillStyle = '#121214';
      roundRect(ctx, 95, 330, 350, 240, 10);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,120,40,0.4)';
      ctx.fillRect(110, 545, 320, 6);
      const p = profile(d, 72);
      const X = W / 2 - d.L * ppcm / 2;
      drawBlade(ctx, d, G.job.craft, X, 450, ppcm, 'raw');
      const prog = phase === 'tempering' ? clamp(temperT / 2, 0, 1) : 0;
      const tc = temperColor(lerp(175, temperC, prog));
      ctx.save();
      bladePath(ctx, p, X, 450, ppcm);
      ctx.fillStyle = rgb(tc, 0.55 * (phase === 'tempering' ? prog : 0.6));
      ctx.fill();
      ctx.restore();
      caption(ctx, 'Temper in the oven', `Choose: hard or tough`, '#6fd6e8', 100);
      const sw = temperColor(temperC);
      ctx.fillStyle = rgb(sw);
      ctx.fillRect(W / 2 - 60, 650, 120, 28);
      ctx.font = '600 14px Archivo, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#cbb6a5';
      ctx.fillText(`${temperName(temperC)} temper colour`, W / 2, 700);
    }
    drawStageBar(ctx);
  },
};
