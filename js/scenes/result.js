import { G, W, H, go, mount, money, esc, clamp, toast, lerp } from '../game.js';
import { scene, caption, counter } from '../draw.js';
import { sparks } from '../fx.js';
import { sfx } from '../audio.js';
import { STAT_NAMES, SHOWCASE_SLOTS } from '../data.js';
import { computeStats, knifeValue, drawKnife, fitScale, knifeSummary, profile, drawBlade } from '../knife.js';
import { evaluate, refreshBoard } from '../orders.js';
import { likeName } from './hub.js';
import { persist } from '../save.js';

let t, rec, value, shown, cracked, order, ev, ppcm, d, panelUp, salvage;

function endDay() {
  const s = G.save;
  s.day++;
  let gain = 0;
  for (const r of s.showcase) if (r.stats.beauty >= 70) gain++;
  if (gain) {
    s.rep += gain;
    setTimeout(() => toast(`Your display wall earned ${gain} reputation`), 1400);
  }
  refreshBoard(s);
}

function makeRecord() {
  const j = G.job;
  const stats = computeStats(j.d, j.craft);
  const sl = j.test ? j.test.sliced : 0;
  value = Math.round(knifeValue(j.d, j.craft, stats) * (1 + sl * 0.01));
  const st = { ...stats };
  delete st.geo;
  const craft = JSON.parse(JSON.stringify(j.craft));
  return { id: G.save.nextId++, d: j.d, craft, stats: st, value, day: G.save.day };
}

function finishWith(msg) {
  if (msg) toast(msg);
  G.job = null;
  persist();
  setTimeout(() => go('hub'), 300);
}

function showPanel() {
  if (panelUp) return;
  panelUp = true;
  const s = G.save;
  const st = rec.stats;
  const bars = Object.keys(STAT_NAMES).map(k => `<div class="stat"><span>${STAT_NAMES[k]}</span><div class="bar"><i style="width:${st[k]}%"></i></div><b>${st[k]}</b></div>`).join('');
  let actions = '';
  if (order) {
    ev = evaluate(order, rec.d, st, value);
    const checks = ev.checks.map(c => `<div class="req ${c.ok ? 'ok' : 'no'}">${esc(c.label)}</div>`).join('');
    const likes = ev.likes.length ? `<div class="small good">Loves the ${ev.likes.map(l => esc(likeName(l).toLowerCase())).join(', ')}</div>` : '';
    actions = `<div class="card col" style="gap:4px"><b>${esc(order.name)} is ${ev.mood}</b>${checks}${likes}</div>
      <div class="row">
        <button class="grow" id="keep">Keep it</button>
        <button class="go grow" id="deliver">${ev.allOk ? 'Deliver' : 'Deliver anyway'} +${money(ev.pay)}</button>
      </div>`;
  } else {
    const slots = SHOWCASE_SLOTS[s.up.wall];
    actions = `<div class="row">
      <button class="grow" id="stock">To stock</button>
      <button class="grow" id="show" ${s.showcase.length >= slots ? 'disabled' : ''}>Display</button>
      <button class="go grow" id="sell">Sell ${money(value * 0.6)}</button>
    </div>`;
  }
  const p = mount(`<div class="panel bottom col" style="gap:10px;max-height:560px">
    <div class="row"><h2 class="grow" style="font-size:22px">${esc(rec.d.name)}</h2><span class="small">${Math.round(st.quality * 100)}% craft</span></div>
    <div class="small">${esc(knifeSummary(rec.d))}. ${st.weight} g. ${Math.round(rec.craft.hrc)} HRC.</div>
    <div class="col scroll-y" style="gap:5px;max-height:190px">${bars}
      ${rec.craft.flaws.length ? `<div class="small bad">Flaws: ${rec.craft.flaws.map(esc).join(', ')}</div>` : '<div class="small good">Flawless work</div>'}
      ${G.job.test ? `<div class="small">Sliced ${G.job.test.sliced} of ${G.job.test.total} fruits in the air.</div>` : ''}
    </div>
    ${actions}
  </div>`);
  const on = (id, fn) => { const b = p.querySelector('#' + id); if (b) b.onclick = fn; };
  on('deliver', () => {
    s.money += ev.pay;
    s.rep = Math.max(0, s.rep + ev.rep);
    s.stats.sold++;
    s.stats.earned += ev.pay;
    s.orders = s.orders.filter(o => o.id !== order.id);
    refreshBoard(s);
    sfx.coin();
    finishWith(`${order.name} paid ${money(ev.pay)}${ev.rep > 0 ? `, +${ev.rep} rep` : ''}`);
  });
  on('keep', () => {
    order.taken = false;
    s.stock.push(rec);
    finishWith('Added to your stock');
  });
  on('stock', () => {
    s.stock.push(rec);
    finishWith('Added to your stock');
  });
  on('show', () => {
    s.showcase.push(rec);
    sfx.good();
    finishWith('On the wall it goes');
  });
  on('sell', () => {
    const amt = Math.round(value * 0.6);
    s.money += amt;
    s.stats.sold++;
    s.stats.earned += amt;
    sfx.coin();
    finishWith(`Sold for ${money(amt)}`);
  });
}

export default {
  enter(params = {}) {
    t = 0;
    panelUp = false;
    cracked = !!params.cracked;
    const j = G.job;
    d = j.d;
    order = j.orderId ? G.save.orders.find(o => o.id === j.orderId) : null;
    ppcm = fitScale(d, 460, 170);
    if (cracked) {
      salvage = Math.round(j.cost * 0.25);
      G.save.money += salvage;
      if (order) order.taken = false;
      endDay();
      persist();
      const ui = mount(`<div class="panel bottom col" style="gap:10px">
        <h2 style="font-size:22px">The blade cracked in the quench</h2>
        <p class="small" style="margin:0">It happens to every smith. You salvaged ${money(salvage)} of scrap and fittings. Thicker blades, oil and a better quench tank all lower the risk.</p>
        <button class="go" id="back">Back to the workshop</button>
      </div>`);
      ui.querySelector('#back').onclick = () => { G.job = null; go('hub'); };
      return;
    }
    rec = makeRecord();
    G.save.stats.made++;
    G.save.stats.best = Math.max(G.save.stats.best, value);
    endDay();
    persist();
    sfx.reveal();
  },
  update(dt) {
    t += dt;
    if (!cracked && t > 2.6) showPanel();
    if (!cracked && t < 2.4 && Math.random() < dt * 10) sparks(W / 2 + (Math.random() - 0.5) * 300, 330, 3, { col: 'rgba(255,230,160,0.9)', g: 100, max: 200 });
  },
  draw(ctx) {
    scene(ctx, { glow: cracked ? 0.2 : 0.7, lx: W / 2, ly: 330, col: [255, 190, 110] });
    const cx = W / 2, cy = 330;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(t * 0.15);
    for (let i = 0; i < 16; i++) {
      ctx.rotate(Math.PI / 8);
      ctx.fillStyle = `rgba(255,190,110,${cracked ? 0.02 : 0.07})`;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(500, -40);
      ctx.lineTo(500, 40);
      ctx.fill();
    }
    ctx.restore();
    const kw = (d.L + d.hl) * ppcm;
    const X = cx - kw / 2 + d.hl * ppcm;
    if (cracked) {
      const p = profile(d, 8);
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, X + d.L * ppcm * 0.55, H);
      ctx.clip();
      drawBlade(ctx, d, G.job.craft, X, cy, ppcm, 'raw');
      ctx.restore();
      ctx.save();
      ctx.translate(30, 40);
      ctx.rotate(0.12);
      ctx.beginPath();
      ctx.rect(X + d.L * ppcm * 0.55, 0, W, H);
      ctx.clip();
      drawBlade(ctx, d, G.job.craft, X, cy, ppcm, 'raw');
      ctx.restore();
      caption(ctx, 'Cracked', 'Back to the drawing board', '#ff5a4a', 120);
      return;
    }
    const rise = clamp(t / 0.8, 0, 1);
    drawKnife(ctx, d, rec.craft, X, cy + (1 - rise) * 40, ppcm);
    const sx = X + ((t * 0.35) % 1.4 - 0.2) * d.L * ppcm;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const sh = ctx.createLinearGradient(sx - 50, 0, sx + 50, 0);
    sh.addColorStop(0, 'rgba(255,255,255,0)');
    sh.addColorStop(0.5, 'rgba(255,255,255,0.2)');
    sh.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sh;
    ctx.fillRect(X, cy - 100, d.L * ppcm, 200);
    ctx.restore();
    caption(ctx, 'How much', 'is it worth?', '#ffc163', 110);
    const k = clamp((t - 0.4) / 1.8, 0, 1);
    counter(ctx, money(lerp(0, value, 1 - (1 - k) ** 3)), '', 210, '#8be07a');
  },
};
