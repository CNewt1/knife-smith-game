import { G, W, go, mount, money, esc, toast, modal } from '../game.js';
import { wall, floor, anvil, window_ } from '../draw.js';
import { sparks, smoke } from '../fx.js';
import { sfx } from '../audio.js';
import { STEELS, PATTERNS, HANDLES, METALS, FINISHES, UPGRADES, SHOWCASE_SLOTS, STAT_NAMES, CUSTOMERS } from '../data.js';
import { reqLabel } from '../orders.js';
import { drawKnife, fitScale, byId, knifeSummary } from '../knife.js';
import { persist } from '../save.js';
import { isMuted, setMuted } from '../audio.js';

let tab = 'orders';
let panel;
let t = 0;

export function thumb(rec, w, h) {
  const c = document.createElement('canvas');
  const dpr = 2;
  c.width = w * dpr;
  c.height = h * dpr;
  c.style.width = w + 'px';
  c.style.height = h + 'px';
  const x = c.getContext('2d');
  x.scale(dpr, dpr);
  const d = rec.d;
  const ppcm = fitScale(d, w - 12, h - 8);
  const kw = (d.L + d.hl) * ppcm;
  drawKnife(x, d, rec.craft, (w - kw) / 2 + d.hl * ppcm, h / 2, ppcm);
  return c;
}

function owned(id, price) {
  return !price || G.save.owned.includes(id);
}

function hud() {
  const s = G.save;
  return `<div class="hud">
    <span class="chip hot">${money(s.money)}</span>
    <span class="chip">Rep ${Math.floor(s.rep)}</span>
    <span class="chip">Day ${s.day}</span>
    <span class="grow"></span>
  </div>`;
}

function render() {
  G.ui.innerHTML = '';
  mount(hud());
  const snd = mount(`<button class="ghost" style="position:absolute;right:12px;top:8px;min-height:40px;padding:4px 12px;font-size:14px">${isMuted() ? 'Sound off' : 'Sound on'}</button>`);
  snd.onclick = () => { setMuted(!isMuted()); snd.textContent = isMuted() ? 'Sound off' : 'Sound on'; };
  panel = mount(`<div class="panel" style="position:absolute;left:0;right:0;top:330px;bottom:0;display:flex;flex-direction:column">
    <div class="tabs" style="padding:12px 14px 8px">
      <button data-t="orders" class="${tab === 'orders' ? 'sel' : ''}">Orders</button>
      <button data-t="shop" class="${tab === 'shop' ? 'sel' : ''}">Shop</button>
      <button data-t="gallery" class="${tab === 'gallery' ? 'sel' : ''}">Knives</button>
    </div>
    <div id="body" class="scroll-y" style="flex:1;padding:4px 14px 18px"></div>
  </div>`);
  panel.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { tab = b.dataset.t; sfx.click(); render(); });
  const body = panel.querySelector('#body');
  if (tab === 'orders') renderOrders(body);
  else if (tab === 'shop') renderShop(body);
  else renderGallery(body);
}

function renderOrders(body) {
  const s = G.save;
  const cards = s.orders.map(o => {
    const reqs = o.req.map(r => `<div class="req">${esc(reqLabel(r))}</div>`).join('');
    return `<div class="card col" style="gap:8px;margin-bottom:10px">
      <div class="row"><b class="grow">${esc(o.name)} <span class="small">${esc(o.title)}</span></b><span class="hot" style="font-weight:800">${money(o.budget)}</span></div>
      <div style="font-style:italic;color:#e9d6c4">"${esc(o.line)}"</div>
      <div>${reqs}</div>
      <div class="small">Would love: ${o.likes.map(l => esc(likeName(l))).join(', ')}</div>
      <div class="row"><span class="small grow">Needed by day ${o.expires}</span><button class="go" data-o="${o.id}">Design it</button></div>
    </div>`;
  }).join('');
  body.innerHTML = `${cards}
    <div class="card row" style="gap:12px">
      <div class="grow"><b>Free build</b><div class="small">No customer. Make whatever you want, then sell it or put it on display.</div></div>
      <button data-o="free">Design</button>
    </div>`;
  body.querySelectorAll('[data-o]').forEach(b => b.onclick = () => {
    sfx.click();
    const id = b.dataset.o;
    go('designer', { orderId: id === 'free' ? null : Number(id) });
  });
}

export function likeName(id) {
  const all = [...STEELS, ...PATTERNS, ...HANDLES, ...METALS, ...FINISHES];
  const f = all.find(x => x.id === id);
  if (f) return f.name;
  const extra = { wa: 'Octagon wa handle', coke: 'Coke bottle handle', hook: 'Hook pommel', coffin: 'Coffin handle', straight: 'Straight bar guard or handle', scurve: 'S-curve guard', finger: 'Finger guard', bolster: 'Bolster', flat: 'Flat grind', hollow: 'Hollow grind', convex: 'Convex grind', scandi: 'Scandi grind', chisel: 'Chisel grind' };
  return extra[id] || id;
}

function renderShop(body) {
  const s = G.save;
  const up = UPGRADES.map(u => {
    const lv = s.up[u.id];
    const cur = u.levels[lv];
    const next = u.levels[lv + 1];
    return `<div class="card col" style="gap:6px;margin-bottom:8px">
      <div class="row"><b class="grow">${esc(cur.name)}</b><span class="small">${u.name} ${lv + 1}/${u.levels.length}</span></div>
      ${next ? `<div class="row"><div class="grow small">Next: <span class="hot">${esc(next.name)}</span>. ${esc(next.note)}</div><button data-up="${u.id}" ${s.money < next.price ? 'disabled' : ''}>${money(next.price)}</button></div>` : '<div class="small good">Fully upgraded</div>'}
    </div>`;
  }).join('');
  const mats = [
    ['Steels', STEELS],
    ['Patterns', PATTERNS],
    ['Handle materials', HANDLES],
    ['Fitting metals', METALS],
    ['Finishes', FINISHES],
  ].map(([title, list]) => {
    const items = list.filter(m => m.price).map(m => {
      const have = s.owned.includes(m.id);
      const locked = s.rep < (m.rep || 0);
      return `<div class="row" style="padding:8px 0;border-top:1px solid var(--line)">
        <div class="grow"><b>${esc(m.name)}</b>${m.note ? `<div class="small">${esc(m.note)}</div>` : ''}</div>
        ${have ? '<span class="small good">Owned</span>' : locked ? `<span class="small">Rep ${m.rep}</span>` : `<button data-buy="${m.id}" ${s.money < m.price ? 'disabled' : ''}>${money(m.price)}</button>`}
      </div>`;
    }).join('');
    return `<div class="card" style="margin-bottom:8px"><b>${title}</b>${items}</div>`;
  }).join('');
  body.innerHTML = `<h3 style="margin:6px 0 8px">Tools</h3>${up}<h3 style="margin:14px 0 8px">Supplies</h3>${mats}`;
  body.querySelectorAll('[data-up]').forEach(b => b.onclick = () => {
    const u = UPGRADES.find(x => x.id === b.dataset.up);
    const next = u.levels[s.up[u.id] + 1];
    if (!next || s.money < next.price) return;
    s.money -= next.price;
    s.up[u.id]++;
    sfx.coin();
    toast(`${next.name} installed`);
    persist();
    const top = body.scrollTop;
    render();
    panel.querySelector('#body').scrollTop = top;
  });
  body.querySelectorAll('[data-buy]').forEach(b => b.onclick = () => {
    const all = [...STEELS, ...PATTERNS, ...HANDLES, ...METALS, ...FINISHES];
    const m = all.find(x => x.id === b.dataset.buy);
    if (s.money < m.price) return;
    s.money -= m.price;
    s.owned.push(m.id);
    sfx.coin();
    toast(`${m.name} unlocked`);
    persist();
    const top = body.scrollTop;
    render();
    panel.querySelector('#body').scrollTop = top;
  });
}

function renderGallery(body) {
  const s = G.save;
  const slots = SHOWCASE_SLOTS[s.up.wall];
  const row = (rec, where) => `<div class="card col" style="gap:6px;margin-bottom:8px" data-rec="${rec.id}">
      <div class="thumb" data-id="${rec.id}" style="height:84px;display:grid;place-items:center"></div>
      <div class="row"><b class="grow">${esc(rec.d.name || 'Unnamed')}</b><span class="hot" style="font-weight:800">${money(rec.value)}</span></div>
      <div class="small">${esc(knifeSummary(rec.d))}. Quality ${Math.round(rec.stats.quality * 100)}%. Beauty ${rec.stats.beauty}.</div>
      <div class="row">
        <button class="grow" data-view="${rec.id}">Inspect</button>
        ${where === 'stock' ? `<button class="grow" data-show="${rec.id}" ${s.showcase.length >= slots ? 'disabled' : ''}>Display</button><button class="go grow" data-sell="${rec.id}">Sell ${money(rec.value * 0.6)}</button>` : `<button class="grow" data-unshow="${rec.id}">Take down</button>`}
      </div>
    </div>`;
  body.innerHTML = `<h3 style="margin:6px 0 4px">On display ${s.showcase.length}/${slots}</h3>
    <p class="small" style="margin:0 0 8px">Knives on display with beauty 70 or more earn 1 reputation each day.</p>
    ${s.showcase.map(r => row(r, 'show')).join('') || '<p class="small">Nothing on the wall yet.</p>'}
    <h3 style="margin:14px 0 4px">In stock</h3>
    <p class="small" style="margin:0 0 8px">Market buyers pay 60% of a knife's value. Customers pay better.</p>
    ${s.stock.map(r => row(r, 'stock')).join('') || '<p class="small">No unsold knives.</p>'}`;
  body.querySelectorAll('.thumb').forEach(el => {
    const id = Number(el.dataset.id);
    const rec = [...s.showcase, ...s.stock].find(r => r.id === id);
    if (rec) el.appendChild(thumb(rec, 420, 84));
  });
  const find = id => [...s.showcase, ...s.stock].find(r => r.id === Number(id));
  body.querySelectorAll('[data-sell]').forEach(b => b.onclick = () => {
    const rec = find(b.dataset.sell);
    const amt = Math.round(rec.value * 0.6);
    s.money += amt;
    s.stats.sold++;
    s.stats.earned += amt;
    s.stock = s.stock.filter(r => r !== rec);
    sfx.coin();
    toast(`Sold for ${money(amt)}`);
    persist();
    render();
  });
  body.querySelectorAll('[data-show]').forEach(b => b.onclick = () => {
    const rec = find(b.dataset.show);
    s.stock = s.stock.filter(r => r !== rec);
    s.showcase.push(rec);
    sfx.good();
    persist();
    render();
  });
  body.querySelectorAll('[data-unshow]').forEach(b => b.onclick = () => {
    const rec = find(b.dataset.unshow);
    s.showcase = s.showcase.filter(r => r !== rec);
    s.stock.push(rec);
    persist();
    render();
  });
  body.querySelectorAll('[data-view]').forEach(b => b.onclick = () => inspect(find(b.dataset.view)));
}

export function inspect(rec) {
  const st = rec.stats;
  const bars = Object.keys(STAT_NAMES).map(k => `<div class="stat"><span>${STAT_NAMES[k]}</span><div class="bar"><i style="width:${st[k]}%"></i></div><b>${st[k]}</b></div>`).join('');
  const m = modal(`<div class="row"><h2 class="grow" style="font-size:24px">${esc(rec.d.name || 'Unnamed')}</h2><button class="ghost" data-close>Close</button></div>
    <div id="big" style="display:grid;place-items:center"></div>
    <div class="small">${esc(knifeSummary(rec.d))}. ${rec.d.thick} mm spine, ${st.weight} g. Made on day ${rec.day}.</div>
    <div class="col" style="gap:6px">${bars}</div>
    ${rec.craft.flaws.length ? `<div class="small bad">Flaws: ${rec.craft.flaws.map(esc).join(', ')}</div>` : '<div class="small good">No flaws</div>'}
    <div class="row"><span class="grow">Value</span><b class="hot" style="font-size:22px">${money(rec.value)}</b></div>`);
  m.node.querySelector('#big').appendChild(thumb(rec, 440, 150));
}

export default {
  enter() {
    t = 0;
    const s = G.save;
    if (!s.seen.intro) {
      s.seen.intro = true;
      persist();
      setTimeout(() => {
        modal(`<h2 style="font-size:26px">Your forge is lit</h2>
          <p style="margin:0">You have a coal forge, a hand hammer, a bench sander and ${money(s.money)} to your name.</p>
          <p style="margin:0">Pick a customer order, then <b class="hot">design the knife your way</b>. Any shape works as long as it meets their needs. Then make it by hand, step by step.</p>
          <p style="margin:0" class="small">Earn money and reputation to buy better tools and rarer materials.</p>
          <button class="go" data-close>Let's work</button>`);
      }, 200);
    }
    render();
  },
  update(dt) {
    t += dt;
    if (Math.random() < dt * 2) sparks(110 + Math.random() * 30, 240, 3, { max: 160, life: 0.6 });
    if (Math.random() < dt * 1.5) smoke(120, 150, 1);
  },
  draw(ctx) {
    const s = G.save;
    wall(ctx, 0.8 + 0.15 * Math.sin(t * 2.3) + 0.05 * Math.sin(t * 7), 120, 230);
    floor(ctx, 290);
    ctx.fillStyle = '#2a2220';
    ctx.fillRect(50, 150, 140, 110);
    const fg = ctx.createRadialGradient(120, 225, 5, 120, 225, 70);
    fg.addColorStop(0, `rgba(255,${200 + 40 * Math.sin(t * 5) | 0},120,1)`);
    fg.addColorStop(0.5, 'rgba(255,110,20,0.9)');
    fg.addColorStop(1, 'rgba(120,30,0,0)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.ellipse(120, 228, 56, 28, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3a302c';
    ctx.fillRect(40, 140, 160, 14);
    ctx.fillRect(100, 60, 40, 80);
    window_(ctx, 420, 70, 90, 110);
    anvil(ctx, 300, 255, 130);

    const slots = SHOWCASE_SLOTS[s.up.wall];
    const shown = Math.min(slots, 6);
    const bw = 170, bh = 26;
    ctx.fillStyle = '#3a2418';
    for (let i = 0; i < Math.min(3, Math.ceil(shown / 2)); i++) {
      ctx.fillRect(225, 60 + i * 56 + bh, bw, 5);
    }
    s.showcase.slice(0, shown).forEach((rec, i) => {
      const col = i % 2, row = Math.floor(i / 2);
      const d = rec.d;
      const ppcm = fitScale(d, 80, 26);
      const kw = (d.L + d.hl) * ppcm;
      drawKnife(ctx, d, rec.craft, 230 + col * 86 + (80 - kw) / 2 + d.hl * ppcm, 60 + row * 56 + 14, ppcm);
    });
    if (!s.showcase.length) {
      ctx.font = '600 13px Archivo, sans-serif';
      ctx.fillStyle = 'rgba(255,220,190,0.4)';
      ctx.textAlign = 'center';
      ctx.fillText('Display wall', 310, 96);
    }
  },
};
