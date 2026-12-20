import { G, W, go, mount, money, esc, clamp, toast } from '../game.js';
import { sfx } from '../audio.js';
import { STEELS, PATTERNS, GRINDS, FINISHES, GUARD_STYLES, METALS, HANDLE_SHAPES, HANDLES, TEMPLATES, STAT_NAMES } from '../data.js';
import { newDesign, applyTemplate, defaultCraft, computeStats, knifeValue, materialCost, profile, drawKnife, byId, geometry, knifeClass } from '../knife.js';
import { evaluate, likeMatches } from '../orders.js';
import { likeName } from './hub.js';
import { startJob } from '../job.js';
import { roundRect } from '../draw.js';

let d, order, tab, panel, foot, history, drag, view, craft, lastDesign = null;
const TOP = 56, BOT = 372;

function available(item) {
  return !item.price || G.save.owned.includes(item.id);
}

function steelOk(s) {
  return available(s) && (!s.hot || G.save.up.forge >= 1);
}

function patternOk(p) {
  return available(p) && (!p.needsPress || G.save.up.press >= 2);
}

function computeView() {
  const g = geometry(d);
  let minY = -2, maxY = 2;
  const p = profile(d, 40);
  for (let i = 0; i < p.n; i++) { minY = Math.min(minY, p.bot[i]); maxY = Math.max(maxY, p.top[i]); }
  minY -= 2.2; maxY += 2.2;
  const total = d.L + d.hl + 3;
  const ppcm = Math.min((W - 40) / total, (BOT - TOP - 40) / (maxY - minY), 26);
  const X = (W - (d.L + d.hl) * ppcm) / 2 + d.hl * ppcm;
  const Y = TOP + 20 + maxY * ppcm + ((BOT - TOP - 40) - (maxY - minY) * ppcm) / 2;
  view = { ppcm, X, Y, g };
}

function handles() {
  const { ppcm, X, Y } = view;
  const out = [];
  for (let i = 0; i < 5; i++) {
    const x = X + i * 0.2 * d.L * ppcm;
    out.push({ k: 's', i, x, y: Y - d.spine[i] * ppcm });
    out.push({ k: 'e', i, x, y: Y - d.edge[i] * ppcm });
  }
  out.push({ k: 'tip', x: X + d.L * ppcm, y: Y - d.tip * ppcm });
  const p = profile(d, 4);
  const c0 = (p.top[0] + p.bot[0]) / 2;
  out.push({ k: 'hl', x: X - d.hl * ppcm, y: Y - c0 * ppcm });
  return out;
}

function snapshot() {
  history.push(JSON.stringify(d));
  if (history.length > 60) history.shift();
}

function changed(full = false) {
  craft = defaultCraft(d);
  if (full) renderTab();
  renderFoot();
}

function optBtn(id, label, sub, sel, ok = true, lockText = '') {
  return `<button class="opt ${sel ? 'sel' : ''}" data-id="${esc(id)}" ${ok ? '' : 'disabled'}>${esc(label)}${sub || !ok ? `<span class="small">${esc(ok ? sub : lockText)}</span>` : ''}</button>`;
}

function slider(id, label, min, max, step, val, unit) {
  return `<label class="col" style="gap:0"><span class="row"><span class="grow">${label}</span><b id="${id}-v">${val} ${unit}</b></span><input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${val}"></label>`;
}

function renderTab() {
  const body = panel.querySelector('#body');
  const top = body.scrollTop;
  panel.querySelectorAll('[data-tab]').forEach(b => b.classList.toggle('sel', b.dataset.tab === tab));
  let h = '';
  if (tab === 'shape') {
    h = `<p class="small" style="margin:0 0 8px">Drag the orange spine dots, blue edge dots and white tip on the drawing. Drag the tip sideways for length, and the handle end for grip length.</p>
      <div class="grid4" id="tpl">${TEMPLATES.map(t => optBtn(t.id, t.name, '', d.template === t.id)).join('')}</div>
      <div class="col" style="margin-top:10px;gap:4px">
        ${slider('len', 'Blade length', 6, 36, 0.5, d.L, 'cm')}
        ${slider('thk', 'Spine thickness', 1.5, 8, 0.5, d.thick, 'mm')}
        ${slider('hlen', 'Handle length', 8, 16, 0.5, d.hl, 'cm')}
      </div>
      <div class="small" style="margin:8px 0 4px">Grind</div>
      <div class="grid3" id="grind">${GRINDS.map(g => optBtn(g.id, g.name, g.note, d.grind === g.id)).join('')}</div>
      <div class="row" style="margin-top:10px"><button id="fuller" class="grow ${d.fuller ? 'sel' : ''}">Fuller groove: ${d.fuller ? 'Yes' : 'No'}</button></div>`;
  } else if (tab === 'steel') {
    const s = byId(STEELS, d.steel);
    h = `<div class="small" style="margin:0 0 6px">Blade steel</div>
      <div class="grid2" id="steel">${STEELS.map(x => optBtn(x.id, x.name, `${x.note} $${x.cost}/bar`, d.steel === x.id, steelOk(x), !available(x) ? 'Buy in the shop' : 'Needs a gas forge')).join('')}</div>
      ${s.kind === 'dam' ? `<div class="small" style="margin:12px 0 6px">Damascus pattern</div>
      <div class="grid2" id="pattern">${PATTERNS.map(p => optBtn(p.id, p.name, p.note, d.pattern === p.id, patternOk(p), !available(p) ? 'Buy in the shop' : 'Needs hydraulic press')).join('')}</div>` : ''}
      <div class="small" style="margin-top:10px">Hardness ${s.hard} HRC, toughness ${s.tough}, edge holding ${s.edge}. Hardens at ${s.temp[0]} to ${s.temp[1]}\u00B0C.</div>`;
  } else if (tab === 'fit') {
    h = `<div class="small" style="margin:0 0 6px">Guard</div>
      <div class="grid3" id="guard">${GUARD_STYLES.map(g => optBtn(g.id, g.name, '', d.guard === g.id)).join('')}</div>
      <div class="small" style="margin:10px 0 6px">Guard and pommel metal</div>
      <div class="grid3" id="gmat">${METALS.map(m => optBtn(m.id, m.name, '', d.guardMat === m.id, available(m), 'Shop')).join('')}</div>
      <div class="row" style="margin-top:8px"><button id="pommel" class="grow ${d.pommel ? 'sel' : ''}">Pommel cap: ${d.pommel ? 'Yes' : 'No'}</button></div>
      <div class="small" style="margin:10px 0 6px">Handle shape</div>
      <div class="grid3" id="hshape">${HANDLE_SHAPES.map(x => optBtn(x.id, x.name, '', d.handleShape === x.id)).join('')}</div>
      <div class="small" style="margin:10px 0 6px">Handle material</div>
      <div class="grid3" id="hmat">${HANDLES.map(x => `<button class="opt ${d.handleMat === x.id ? 'sel' : ''}" data-id="${x.id}" ${available(x) ? '' : 'disabled'}><span class="swatch" style="background:rgb(${x.base.join(',')})"></span>${esc(x.name)}${available(x) ? '' : '<span class="small">Shop</span>'}</button>`).join('')}</div>`;
  } else if (tab === 'finish') {
    h = `<div class="small" style="margin:0 0 6px">Blade finish</div>
      <div class="grid2" id="finish">${FINISHES.map(f => optBtn(f.id, f.name, f.note, d.finish === f.id, available(f), 'Buy in the shop')).join('')}</div>
      <label class="col" style="margin-top:12px;gap:6px"><span class="small">Name your knife</span><input type="text" id="kname" maxlength="28" placeholder="e.g. Night Heron" value="${esc(d.name)}"></label>`;
  } else {
    const st = computeStats(d, craft);
    const bars = Object.keys(STAT_NAMES).map(k => `<div class="stat"><span>${STAT_NAMES[k]}</span><div class="bar"><i style="width:${st[k]}%"></i></div><b>${st[k]}</b></div>`).join('');
    let ord = '';
    if (order) {
      const ev = evaluate(order, d, st, 0);
      const likes = likeMatches(order, d);
      ord = `<div class="card col" style="gap:4px;margin-top:10px"><b>${esc(order.name)} needs</b>${ev.checks.map(c => `<div class="req ${c.ok ? 'ok' : 'no'}">${esc(c.label)}</div>`).join('')}
        <div class="small" style="margin-top:4px">Would love: ${order.likes.map(l => `<span class="${likes.includes(l) ? 'good' : ''}">${esc(likeName(l))}</span>`).join(', ')}</div></div>`;
    }
    h = `<p class="small" style="margin:0 0 8px">Estimated at average craftsmanship. How well you forge it changes everything.</p>
      <div class="col" style="gap:6px">${bars}</div>
      <div class="small" style="margin-top:8px">Looks like a <b class="hot">${esc(knifeClass(d))}</b>. ${st.weight} g, balances ${st.balancePt >= 0 ? st.balancePt.toFixed(1) + ' cm ahead of' : Math.abs(st.balancePt).toFixed(1) + ' cm behind'} the guard. Tip angle ${Math.round(view.g.tipAngle)}\u00B0.</div>
      ${ord}`;
  }
  body.innerHTML = h;
  body.scrollTop = top;
  bind(body);
}

function bind(body) {
  const grp = (id, fn) => {
    const g = body.querySelector('#' + id);
    if (g) g.querySelectorAll('[data-id]').forEach(b => b.onclick = () => { snapshot(); fn(b.dataset.id); sfx.click(); computeView(); changed(true); });
  };
  grp('tpl', id => applyTemplate(d, id));
  grp('grind', id => { d.grind = id; });
  grp('steel', id => {
    d.steel = id;
    const s = byId(STEELS, id);
    if (s.kind === 'dam' && d.finish === 'satin') d.finish = 'etched';
  });
  grp('pattern', id => { d.pattern = id; });
  grp('guard', id => { d.guard = id; });
  grp('gmat', id => { d.guardMat = id; });
  grp('hshape', id => { d.handleShape = id; });
  grp('hmat', id => { d.handleMat = id; });
  grp('finish', id => { d.finish = id; });
  const sl = (id, key, unit) => {
    const e = body.querySelector('#' + id);
    if (!e) return;
    e.onpointerdown = () => snapshot();
    e.oninput = () => {
      d[key] = Number(e.value);
      body.querySelector('#' + id + '-v').textContent = `${d[key]} ${unit}`;
      computeView();
      changed();
    };
  };
  sl('len', 'L', 'cm');
  sl('thk', 'thick', 'mm');
  sl('hlen', 'hl', 'cm');
  const tog = (id, key) => {
    const e = body.querySelector('#' + id);
    if (e) e.onclick = () => { snapshot(); d[key] = !d[key]; sfx.click(); changed(true); };
  };
  tog('fuller', 'fuller');
  tog('pommel', 'pommel');
  const nm = body.querySelector('#kname');
  if (nm) nm.oninput = () => { d.name = nm.value.slice(0, 28); };
}

function renderFoot() {
  const cost = materialCost(d);
  const st = computeStats(d, craft);
  let need = '';
  if (order) {
    const ev = evaluate(order, d, st, 0);
    const ok = ev.checks.filter(c => c.ok).length;
    need = `<span class="${ok === ev.checks.length ? 'good' : 'bad'}">${ok}/${ev.checks.length} needs met</span>`;
  } else {
    need = `<span class="muted">Est. value ${money(knifeValue(d, craft, st))}</span>`;
  }
  const afford = G.save.money >= cost;
  foot.innerHTML = `<div class="col grow" style="gap:0"><b>Materials ${money(cost)}</b><span class="small">${need}</span></div>
    <button class="go" id="forge" style="min-width:150px" ${afford ? '' : 'disabled'}>${afford ? 'Forge it' : 'Not enough cash'}</button>`;
  foot.querySelector('#forge').onclick = () => {
    if (!d.name.trim()) d.name = autoName();
    lastDesign = JSON.parse(JSON.stringify(d));
    sfx.good();
    startJob(order, d);
  };
}

function autoName() {
  const a = ['Ember', 'Iron', 'Night', 'River', 'Storm', 'Copper', 'Ash', 'Frost', 'Wolf', 'Raven', 'Salt', 'Cinder'];
  const b = ['Fang', 'Heron', 'Tide', 'Song', 'Bite', 'Whisper', 'Crown', 'Thorn', 'Wake', 'Moth', 'Spur', 'Line'];
  return a[Math.random() * a.length | 0] + ' ' + b[Math.random() * b.length | 0];
}

function sanitize() {
  for (const k of ['steel', 'pattern', 'handleMat', 'guardMat', 'finish']) {
    const list = { steel: STEELS, pattern: PATTERNS, handleMat: HANDLES, guardMat: METALS, finish: FINISHES }[k];
    const item = byId(list, d[k]);
    const ok = k === 'steel' ? steelOk(item) : k === 'pattern' ? patternOk(item) : available(item);
    if (!ok) d[k] = list[0].id;
  }
}

export default {
  enter(params) {
    order = params.orderId ? G.save.orders.find(o => o.id === params.orderId) : null;
    const preset = order ? { chef: 'chef', hunter: 'hunter', camper: 'bowie', collector: 'bowie', butcher: 'cleaver', fisher: 'fillet', reenact: 'dagger' }[order.cust] : null;
    if (preset || !lastDesign) {
      d = newDesign(preset || 'chef');
      if (lastDesign) for (const k of ['steel', 'pattern', 'guardMat', 'handleMat', 'finish', 'pommel']) d[k] = lastDesign[k];
    } else {
      d = JSON.parse(JSON.stringify(lastDesign));
      d.name = '';
    }
    if (order && order.req.some(r => r.type === 'dam') && byId(STEELS, d.steel).kind !== 'dam') {
      d.steel = 'd1';
      if (d.finish === 'satin') d.finish = 'etched';
    }
    sanitize();
    history = [];
    tab = 'shape';
    drag = null;
    computeView();
    craft = defaultCraft(d);
    const top = mount(`<div class="row" style="position:absolute;left:12px;right:12px;top:10px">
      <button class="ghost" id="back" style="min-height:40px;font-size:14px">Back</button>
      <div class="grow small" style="text-align:center">${order ? `For ${esc(order.name)}, ${money(order.budget)} budget` : 'Free build'}</div>
      <button class="ghost" id="undo" style="min-height:40px;font-size:14px">Undo</button>
    </div>`);
    top.querySelector('#back').onclick = () => go('hub');
    top.querySelector('#undo').onclick = () => {
      if (!history.length) return toast('Nothing to undo');
      d = JSON.parse(history.pop());
      sfx.click();
      computeView();
      changed(true);
    };
    panel = mount(`<div class="panel" style="position:absolute;left:0;right:0;top:${BOT}px;bottom:72px;display:flex;flex-direction:column">
      <div class="tabs" style="padding:10px 12px 6px">
        <button data-tab="shape">Shape</button><button data-tab="steel">Steel</button><button data-tab="fit">Fittings</button><button data-tab="finish">Finish</button><button data-tab="stats">Stats</button>
      </div>
      <div id="body" class="scroll-y" style="flex:1;padding:6px 14px 14px"></div>
    </div>`);
    panel.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { tab = b.dataset.tab; sfx.click(); renderTab(); });
    foot = mount(`<div class="panel row" style="position:absolute;left:0;right:0;bottom:0;height:72px;padding:10px 14px"></div>`);
    renderTab();
    renderFoot();
  },
  down(x, y) {
    if (y > BOT) return;
    let best = null, bd = 30;
    for (const h of handles()) {
      const dd = Math.hypot(h.x - x, h.y - y);
      if (dd < bd) { bd = dd; best = h; }
    }
    if (best) {
      snapshot();
      drag = best;
      sfx.click();
    }
  },
  move(x, y) {
    if (!drag) return;
    const { ppcm, X, Y } = view;
    const cy = (Y - y) / ppcm;
    const r1 = v => Math.round(v * 10) / 10;
    if (drag.k === 's') d.spine[drag.i] = r1(clamp(cy, d.edge[drag.i] + 0.5, 7));
    else if (drag.k === 'e') d.edge[drag.i] = r1(clamp(cy, -7, d.spine[drag.i] - 0.5));
    else if (drag.k === 'tip') {
      d.tip = r1(clamp(cy, -7, 7));
      d.L = Math.round(clamp((x - X) / ppcm, 6, 36) * 2) / 2;
    } else if (drag.k === 'hl') {
      d.hl = Math.round(clamp((X - x) / ppcm, 8, 16) * 2) / 2;
    }
    d.template = 'custom';
    view.g = geometry(d);
    craft = defaultCraft(d);
  },
  up() {
    if (!drag) return;
    drag = null;
    computeView();
    changed(true);
  },
  draw(ctx) {
    ctx.fillStyle = '#2a1a12';
    ctx.fillRect(0, 0, W, BOT + 10);
    ctx.fillStyle = '#d9c7a6';
    roundRect(ctx, 10, TOP - 4, W - 20, BOT - TOP - 2, 8);
    ctx.fill();
    const { ppcm, X, Y } = view;
    ctx.save();
    roundRect(ctx, 10, TOP - 4, W - 20, BOT - TOP - 2, 8);
    ctx.clip();
    ctx.lineWidth = 1;
    for (let cm = -40; cm < 60; cm++) {
      const gx = X + cm * ppcm;
      if (gx < 0 || gx > W) continue;
      ctx.strokeStyle = cm % 5 === 0 ? 'rgba(80,110,150,0.35)' : 'rgba(80,110,150,0.13)';
      ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, BOT); ctx.stroke();
    }
    for (let cm = -20; cm < 20; cm++) {
      const gy = Y - cm * ppcm;
      if (gy < TOP || gy > BOT) continue;
      ctx.strokeStyle = cm % 5 === 0 ? 'rgba(80,110,150,0.35)' : 'rgba(80,110,150,0.13)';
      ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(W, gy); ctx.stroke();
    }
    ctx.restore();
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.35)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 6;
    drawKnife(ctx, d, craft, X, Y, ppcm);
    ctx.restore();
    drawKnife(ctx, d, craft, X, Y, ppcm);
    const hs = handles();
    ctx.strokeStyle = 'rgba(255,140,40,0.55)';
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    hs.filter(h => h.k === 's').forEach((h, i) => i ? ctx.lineTo(h.x, h.y) : ctx.moveTo(h.x, h.y));
    const tip = hs.find(h => h.k === 'tip');
    ctx.lineTo(tip.x, tip.y);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(40,150,220,0.55)';
    ctx.beginPath();
    hs.filter(h => h.k === 'e').forEach((h, i) => i ? ctx.lineTo(h.x, h.y) : ctx.moveTo(h.x, h.y));
    ctx.lineTo(tip.x, tip.y);
    ctx.stroke();
    ctx.setLineDash([]);
    for (const h of hs) {
      const active = drag && drag.k === h.k && drag.i === h.i;
      ctx.fillStyle = h.k === 's' ? '#ff8a2a' : h.k === 'e' ? '#2aa0e8' : h.k === 'tip' ? '#ffffff' : '#ffc163';
      ctx.strokeStyle = '#1a0f0b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      if (h.k === 'hl') ctx.rect(h.x - 8, h.y - 8, 16, 16);
      else ctx.arc(h.x, h.y, active ? 11 : 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = '#3b2a20';
    ctx.font = '700 13px Archivo, sans-serif';
    ctx.textAlign = 'center';
    const ry = BOT - 18;
    ctx.strokeStyle = '#3b2a20';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(X, ry); ctx.lineTo(X + d.L * ppcm, ry);
    ctx.moveTo(X, ry - 5); ctx.lineTo(X, ry + 5);
    ctx.moveTo(X + d.L * ppcm, ry - 5); ctx.lineTo(X + d.L * ppcm, ry + 5);
    ctx.stroke();
    ctx.fillStyle = '#d9c7a6';
    const lbl = `${d.L} cm blade`;
    const tw = ctx.measureText(lbl).width + 10;
    ctx.fillRect(X + d.L * ppcm / 2 - tw / 2, ry - 9, tw, 18);
    ctx.fillStyle = '#3b2a20';
    ctx.fillText(lbl, X + d.L * ppcm / 2, ry + 5);
    ctx.textAlign = 'left';
    ctx.fillText(`${d.thick} mm \u00B7 ${Math.round(computeStatsCached().weight)} g`, 22, TOP + 16);
    ctx.textAlign = 'right';
    ctx.fillText(knifeClass(d), W - 22, TOP + 16);
  },
};

let statCache = { key: '', v: null };
function computeStatsCached() {
  const key = JSON.stringify(d);
  if (statCache.key !== key) statCache = { key, v: computeStats(d, craft) };
  return statCache.v;
}
