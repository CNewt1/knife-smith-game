import { G, W, H, mount, clamp, lerp, toast, go, esc } from '../game.js';
import { scene, floor, caption, counter, heatColor, rgb, meter, hint, roundRect, hotMetal, tongs, furnace, glassTank, glassFront, flame as fireShape, light, vignette, bevelBox, chrome } from '../draw.js';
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

function drawVertical(ctx, cx, topY, look, tmp) {
  const p = profile(d, 72);
  ctx.save();
  ctx.translate(cx, topY);
  ctx.rotate(Math.PI / 2);
  const c0 = (p.top[0] + p.bot[0]) / 2;
  const th = Math.min((p.top[0] - p.bot[0]) * 0.55, 2);
  ctx.translate(0, c0 * ppcm);
  const tx = -d.hl * 0.9 * ppcm, ty = -(c0 + th / 2) * ppcm;
  if (look === 'hot') {
    let minY = Infinity, maxY = -Infinity;
    for (let i = 0; i < p.n; i++) { minY = Math.min(minY, -p.top[i] * ppcm); maxY = Math.max(maxY, -p.bot[i] * ppcm); }
    hotMetal(ctx, () => { bladePath(ctx, p, 0, 0, ppcm); ctx.rect(tx, ty, -tx, th * ppcm); }, tmp, tx, minY, d.L * ppcm, maxY, { layers: s.kind === 'dam' ? 16 : 0 });
  } else {
    chrome(ctx, tx, ty, -tx, th * ppcm, [80, 82, 88], false);
    drawBlade(ctx, d, G.job.craft, 0, 0, ppcm, 'raw');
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
      const fc = heatColor(Math.max(600, temp + 120)).map(v => v | 0);
      const gk = clamp((temp - 300) / 700, 0.2, 1);
      scene(ctx, { glow: gk, lx: W / 2, ly: 470, col: fc, windowAt: [404, 610, 76, 96] });
      floor(ctx, 790, W / 2, gk, fc);
      const lv = G.save.up.forge;
      furnace(ctx, 50, 380, 420, 180, temp, G.time, { flames: lv === 0 ? 'orange' : 'blue', power: holding ? 1 : 0.35 });
      const p = profile(d, 72);
      const X = W / 2 - d.L * ppcm / 2;
      const Y = phase === 'choose' ? 290 : 470;
      let minY = Infinity, maxY = -Infinity;
      for (let i = 0; i < p.n; i++) { minY = Math.min(minY, Y - p.top[i] * ppcm); maxY = Math.max(maxY, Y - p.bot[i] * ppcm); }
      const c0 = (p.top[0] + p.bot[0]) / 2;
      const th = Math.min((p.top[0] - p.bot[0]) * 0.55, 2);
      const tx = X - d.hl * 0.9 * ppcm;
      tongs(ctx, tx + 4, Y - c0 * ppcm, -1, 90);
      hotMetal(ctx, () => { bladePath(ctx, p, X, Y, ppcm); ctx.rect(tx, Y - (c0 + th / 2) * ppcm, d.hl * 0.9 * ppcm + 2, th * ppcm); }, temp, tx, minY, X + d.L * ppcm, maxY, { layers: s.kind === 'dam' ? 16 : 0 });
      vignette(ctx, 0.55);
      caption(ctx, phase === 'choose' ? 'Out of the fire' : 'Through the furnace', `Target ${lo} to ${hi}\u00B0C`, '#ffc163', 100);
      const k = v => clamp((v - 300) / (maxTemp() - 300 + 100), 0, 1);
      meter(ctx, 508, 210, 16, 300, k(temp), [{ a: k(lo), b: k(hi), col: '#3f8a3a' }, { a: k(hi + 25), b: 1, col: '#7a2a1a' }], '#ffffff', true);
      counter(ctx, `${Math.round(temp)}\u00B0C`, phase === 'furnace' ? `Soak ${Math.min(3, soak).toFixed(1)} of 3 s` : 'Cooling!', 690, temp >= lo && temp <= hi ? '#8be07a' : '#ffb347');
      if (phase === 'furnace' && soak < 0.1) hint(ctx, 'Hold to fire the forge, let go to cool', 210);
      ctx.fillStyle = '#120c0a';
      roundRect(ctx, 150, 740, 240, 12, 6);
      ctx.fill();
      ctx.save();
      ctx.shadowColor = '#8be07a';
      ctx.shadowBlur = 10;
      ctx.fillStyle = '#8be07a';
      roundRect(ctx, 150, 740, Math.max(12, 240 * clamp(soak / 3, 0, 1)), 12, 6);
      ctx.fill();
      ctx.restore();
    } else if (phase === 'quench' || phase === 'quenched') {
      const oil = !(medium.id === 'water' || medium.id === 'brine');
      const liq = oil ? [190, 120, 30] : [50, 110, 180];
      const hot = phase === 'quench';
      const hc = heatColor(hot ? temp : 500).map(v => v | 0);
      scene(ctx, { glow: hot ? 0.8 : 0.35, lx: W / 2, ly: 360, col: oil ? [255, 120, 40] : hc });
      floor(ctx, 860, W / 2, 0.4, [255, 120, 40]);
      const TX = W / 2 - 110, TY = 340, TW = 220, TH = 510;
      glassTank(ctx, TX, TY, TW, TH, 0.97, liq);
      const topY = lerp(70, 360, drop);
      if (cracked || !hot) drawVertical(ctx, W / 2, topY + 40, 'raw');
      else drawVertical(ctx, W / 2, topY, 'hot', temp);
      if (cracked) {
        ctx.save();
        ctx.strokeStyle = '#ff5a4a';
        ctx.shadowColor = '#ff5a4a';
        ctx.shadowBlur = 10;
        ctx.lineWidth = 3;
        ctx.beginPath();
        const cy = topY + 40 + (d.hl * 0.9 + d.L * 0.55) * ppcm;
        ctx.moveTo(W / 2 - 30, cy);
        ctx.lineTo(W / 2 - 8, cy + 8);
        ctx.lineTo(W / 2 + 6, cy - 6);
        ctx.lineTo(W / 2 + 30, cy + 4);
        ctx.stroke();
        ctx.restore();
      }
      ctx.save();
      ctx.globalAlpha = 0.45;
      ctx.fillStyle = rgb(liq);
      ctx.fillRect(TX + 4, TY + TH * 0.03, TW - 8, TH * 0.97 - 4);
      ctx.restore();
      glassFront(ctx, TX, TY, TW, TH, 0.97, liq);
      const fireK = oil ? (hot ? drop : clamp(1 - temperT, 0, 1)) : 0;
      if (fireK > 0.05) {
        for (let i = 0; i < 7; i++) fireShape(ctx, W / 2 - 75 + i * 25, TY + 18, 34, 70 + 40 * Math.sin(i * 1.7 + G.time * 3), G.time + i, fireK);
        light(ctx, W / 2, TY, 260, [255, 120, 40], 0.4 * fireK);
      }
      vignette(ctx, 0.55);
      caption(ctx, cracked ? 'It cracked' : !hot ? `Into ${medium.name.toLowerCase()}` : 'Quench it', cracked ? 'The steel could not take it' : !hot ? (oil ? 'It catches fire!' : 'Hardened') : 'Hold to plunge', cracked || (!hot && oil) ? '#ff5a4a' : '#ffc163', 100);
      if (hot) counter(ctx, `${airT.toFixed(1)} s`, 'Air time', 885, airT > 1.5 ? '#ff5a4a' : '#ffb347');
    } else {
      scene(ctx, { glow: 0.45, lx: W / 2, ly: 450, col: [255, 140, 60], windowAt: [400, 180, 90, 110] });
      floor(ctx, 700, W / 2, 0.4, [255, 140, 60]);
      bevelBox(ctx, 60, 300, 420, 340, [70, 72, 78], 14);
      bevelBox(ctx, 82, 322, 300, 230, [30, 31, 34], 10, { shadow: false });
      const prog = phase === 'tempering' ? clamp(temperT / 2, 0, 1) : 0;
      ctx.save();
      roundRect(ctx, 92, 332, 280, 210, 8);
      ctx.clip();
      const og = ctx.createLinearGradient(0, 332, 0, 542);
      og.addColorStop(0, `rgba(255,120,40,${0.15 + prog * 0.25})`);
      og.addColorStop(1, `rgba(255,80,20,${0.3 + prog * 0.35})`);
      ctx.fillStyle = og;
      ctx.fillRect(92, 332, 280, 210);
      ctx.strokeStyle = `rgba(255,140,60,${0.5 + prog * 0.5})`;
      ctx.lineWidth = 4;
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.moveTo(100, 500 + i * 8 - (i % 2) * 4);
        for (let x = 100; x <= 364; x += 22) ctx.lineTo(x, 500 + i * 8 + ((x / 22) % 2 ? -4 : 4));
        ctx.stroke();
      }
      const p = profile(d, 72);
      const scale = Math.min(ppcm, 260 / d.L);
      const X = 232 - d.L * scale / 2;
      drawBlade(ctx, d, G.job.craft, X, 430, scale, 'raw');
      const tc = temperColor(lerp(175, temperC, prog));
      bladePath(ctx, p, X, 430, scale);
      ctx.fillStyle = rgb(tc, phase === 'tempering' ? 0.55 * prog : 0.35);
      ctx.fill();
      const gl = ctx.createLinearGradient(92, 332, 372, 542);
      gl.addColorStop(0, 'rgba(255,255,255,0.12)');
      gl.addColorStop(0.3, 'rgba(255,255,255,0)');
      ctx.fillStyle = gl;
      ctx.fillRect(92, 332, 280, 210);
      ctx.restore();
      for (let i = 0; i < 3; i++) {
        const ky = 360 + i * 70;
        ctx.save();
        ctx.shadowColor = 'rgba(0,0,0,0.6)';
        ctx.shadowBlur = 8;
        const kg = ctx.createRadialGradient(430 - 6, ky - 6, 2, 430, ky, 22);
        kg.addColorStop(0, '#b8bcc4');
        kg.addColorStop(1, '#3a3c42');
        ctx.fillStyle = kg;
        ctx.beginPath();
        ctx.arc(430, ky, 22, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        ctx.strokeStyle = '#1a1a1c';
        ctx.lineWidth = 3;
        const ang = -Math.PI / 2 + (i === 0 ? (temperC - 175) / 155 * 4 : i);
        ctx.beginPath();
        ctx.moveTo(430, ky);
        ctx.lineTo(430 + Math.cos(ang) * 16, ky + Math.sin(ang) * 16);
        ctx.stroke();
      }
      ctx.fillStyle = prog > 0 ? '#ff5a3a' : '#5a2a20';
      ctx.shadowColor = '#ff5a3a';
      ctx.shadowBlur = prog > 0 ? 12 : 0;
      ctx.beginPath();
      ctx.arc(430, 590, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      vignette(ctx, 0.5);
      caption(ctx, 'Temper in the oven', 'Choose: hard or tough', '#6fd6e8', 100);
      const sw = temperColor(temperC);
      ctx.save();
      ctx.shadowColor = rgb(sw);
      ctx.shadowBlur = 16;
      ctx.fillStyle = rgb(sw);
      roundRect(ctx, W / 2 - 70, 666, 140, 26, 13);
      ctx.fill();
      ctx.restore();
      ctx.font = '700 15px Archivo, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#e9d6c4';
      ctx.fillText(`${temperName(temperC)} temper colour`, W / 2, 716);
    }
    drawStageBar(ctx);
  },
};
