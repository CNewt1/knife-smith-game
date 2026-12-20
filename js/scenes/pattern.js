import { G, W, mount, clamp, lerp, toast } from '../game.js';
import { scene, floor, caption, counter, heatColor, rgb, hint, roundRect, hotMetal, bevelBox, tongs, vignette } from '../draw.js';
import { sparks, shake, popText } from '../fx.js';
import { sfx } from '../audio.js';
import { drawStageBar, nextStage, addFlaw } from '../job.js';
import { drawBlade, profile, geometry } from '../knife.js';

const BX0 = 60, BX1 = 480, BCY = 400, BH = 96;
let kind, ui, temp, anim, twistAcc, lastAng, dragging, done, preview, h0, tileN, applied;

function pat() {
  return G.job.craft.pat;
}

function uOf(x) {
  return clamp((x - BX0) / (BX1 - BX0), 0, 1) * G.job.d.L;
}

function xOf(u) {
  return BX0 + u / G.job.d.L * (BX1 - BX0);
}

function vOf(y) {
  return -(y - BCY) / (BH / 2) * (h0 / 2);
}

function yOf(v) {
  return BCY - v / (h0 / 2) * (BH / 2);
}

function previewCraft() {
  const c = G.job.craft;
  return { ...c, etch: 0.95, layers: Math.max(64, c.layers) };
}

function buildUI() {
  const btn = { ladder: 'Press grooves', raindrop: 'Drill and flatten', twist: 'Done twisting', mosaic: 'Weld the mosaic' }[kind];
  ui = mount(`<div class="bottom col" style="gap:10px">
    ${kind === 'mosaic' ? `<div class="row"><span class="grow">Tiles</span><button id="minus" style="min-width:52px">-</button><b id="tn" style="min-width:34px;text-align:center">${tileN}</b><button id="plus" style="min-width:52px">+</button><button id="wave" class="${pat().wave ? 'sel' : ''}">Wave die</button></div>` : ''}
    <div class="row">
      ${kind === 'twist' ? '<button id="heat" class="grow">Back in the fire</button>' : '<button id="clear" class="grow">Clear</button>'}
      <button id="apply" class="go grow">${btn}</button>
    </div>
  </div>`);
  ui.querySelector('#apply').onclick = apply;
  const c = ui.querySelector('#clear');
  if (c) c.onclick = () => {
    if (kind === 'ladder') pat().ladder = [];
    if (kind === 'raindrop') pat().drops = [];
    if (kind === 'mosaic') pat().tiles = pat().tiles.map(() => false);
    sfx.click();
  };
  const h = ui.querySelector('#heat');
  if (h) h.onclick = () => { temp = 1150; sfx.fire(); };
  if (kind === 'mosaic') {
    const set = n => {
      tileN = clamp(n, 3, 12);
      const old = pat().tiles;
      pat().tiles = Array.from({ length: tileN }, (_, i) => old[i] ?? i % 2 === 0);
      ui.querySelector('#tn').textContent = tileN;
      sfx.click();
    };
    ui.querySelector('#minus').onclick = () => set(tileN - 1);
    ui.querySelector('#plus').onclick = () => set(tileN + 1);
    ui.querySelector('#wave').onclick = e => {
      pat().wave = !pat().wave;
      e.currentTarget.classList.toggle('sel', pat().wave);
      sfx.click();
    };
  }
}

function apply() {
  if (anim || done) return;
  const p = pat();
  if (kind === 'ladder' && p.ladder.length < 2) return toast('Tap the bar to mark at least 2 grooves');
  if (kind === 'raindrop' && p.drops.length < 2) return toast('Tap the bar to mark at least 2 drill spots');
  if (kind === 'twist' && twistAcc < Math.PI * 2) return toast('Drag in circles around the bar to twist it');
  if (kind === 'twist') {
    p.twist = Math.max(1, Math.round(twistAcc / (Math.PI * 2)));
    done = true;
    sfx.good();
    setTimeout(nextStage, 400);
    return;
  }
  const steps = kind === 'ladder' ? p.ladder.map(u => ({ u })) : kind === 'raindrop' ? p.drops.map(d => ({ u: d.u, v: d.v })) : [{ u: G.job.d.L / 2 }];
  anim = { steps, i: 0, t: 0 };
}

export default {
  enter() {
    const j = G.job;
    kind = j.d.pattern;
    const pr = profile(j.d, 4);
    h0 = pr.top[0] - pr.bot[0];
    temp = 1120;
    anim = null;
    twistAcc = 0;
    lastAng = null;
    dragging = false;
    done = false;
    applied = false;
    tileN = pat().tiles.length;
    if (kind === 'ladder') pat().ladder = [];
    if (kind === 'raindrop') pat().drops = [];
    buildUI();
  },
  down(x, y) {
    if (anim || done) return;
    const p = pat();
    if (kind === 'twist') {
      dragging = true;
      lastAng = Math.atan2(y - BCY, x - W / 2);
      return;
    }
    if (x < BX0 - 10 || x > BX1 + 10 || Math.abs(y - BCY) > BH / 2 + 16) return;
    const u = uOf(x);
    if (kind === 'ladder') {
      const near = p.ladder.findIndex(q => Math.abs(xOf(q) - x) < 14);
      if (near >= 0) p.ladder.splice(near, 1);
      else if (p.ladder.length < 14) p.ladder.push(u);
      else toast('That is plenty of grooves');
      p.ladder.sort((a, b) => a - b);
      sfx.click();
    } else if (kind === 'raindrop') {
      const v = clamp(vOf(y), -h0 / 2, h0 / 2);
      const near = p.drops.findIndex(q => Math.hypot(xOf(q.u) - x, yOf(q.v) - y) < 16);
      if (near >= 0) p.drops.splice(near, 1);
      else if (p.drops.length < 20) p.drops.push({ u, v });
      else toast('That is plenty of drops');
      sfx.click();
    } else if (kind === 'mosaic') {
      const i = clamp(Math.floor((x - BX0) / ((BX1 - BX0) / p.tiles.length)), 0, p.tiles.length - 1);
      p.tiles[i] = !p.tiles[i];
      sfx.click();
    }
  },
  move(x, y) {
    if (kind !== 'twist' || !dragging || done) return;
    const a = Math.atan2(y - BCY, x - W / 2);
    let da = a - lastAng;
    if (da > Math.PI) da -= Math.PI * 2;
    if (da < -Math.PI) da += Math.PI * 2;
    lastAng = a;
    const before = Math.floor(twistAcc / (Math.PI / 2));
    twistAcc += Math.abs(da);
    temp -= Math.abs(da) * 6;
    if (Math.floor(twistAcc / (Math.PI / 2)) > before) {
      sfx.scrape();
      if (temp < 780) {
        sparks(W / 2, BCY, 8);
        if (Math.random() < 0.3) {
          addFlaw('twist shear crack');
          popText(W / 2, BCY - 80, 'Too cold! It tore.', '#ff5a4a');
          shake(8);
          sfx.crack();
        }
      }
    }
    if (twistAcc > Math.PI * 2 * 10) {
      twistAcc = Math.PI * 2 * 10;
    }
  },
  up() {
    dragging = false;
  },
  update(dt) {
    temp = Math.max(550, temp - dt * 18);
    if (anim) {
      anim.t += dt;
      if (anim.t > 0.28) {
        const s = anim.steps[anim.i];
        sfx.press();
        sfx.clang(0.6);
        shake(6);
        sparks(xOf(s.u), s.v != null ? yOf(s.v) : BCY, 16);
        anim.i++;
        anim.t = 0;
        if (anim.i >= anim.steps.length) {
          anim = null;
          applied = true;
          if (kind === 'mosaic') {
            G.job.craft.layers *= pat().tiles.length * (pat().wave ? 8 : 1);
            popText(W / 2, 300, 'The tiles start to flow!', '#6fd6e8');
          }
          done = true;
          sfx.good();
          setTimeout(nextStage, 900);
        }
      }
    }
  },
  draw(ctx) {
    const j = G.job;
    const p = pat();
    const hc = heatColor(temp);
    const hcol = hc.map(v => v | 0);
    const gk = clamp((temp - 600) / 600, 0, 1);
    scene(ctx, { glow: 0.3 + gk, lx: W / 2, ly: BCY, col: hcol });
    floor(ctx, 520, W / 2, 0.3 + gk, hcol);
    bevelBox(ctx, BX0 - 30, BCY + BH / 2 + 4, BX1 - BX0 + 60, 26, [96, 98, 104], 4);
    bevelBox(ctx, BX0 - 10, BCY + BH / 2 + 30, BX1 - BX0 + 20, 40, [56, 58, 64], 4, { shadow: false });
    tongs(ctx, BX0 + 4, BCY, -1, 70);
    hotMetal(ctx, () => { ctx.beginPath(); ctx.roundRect(BX0, BCY - BH / 2, BX1 - BX0, BH, 6); }, temp, BX0, BCY - BH / 2, BX1, BCY + BH / 2);
    ctx.save();
    roundRect(ctx, BX0, BCY - BH / 2, BX1 - BX0, BH, 6);
    ctx.clip();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.3;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    if (kind === 'twist') {
      const turns = twistAcc / (Math.PI * 2);
      const ang = Math.min(1.2, turns * 0.18);
      for (let i = -30; i < 60; i++) {
        const x = BX0 + i * 10;
        ctx.beginPath();
        ctx.moveTo(x, BCY - BH / 2);
        ctx.lineTo(x + Math.tan(ang) * BH + (turns ? 0 : 0), BCY + BH / 2);
        if (turns > 0.05) ctx.stroke();
      }
      if (turns < 0.05) {
        for (let i = 0; i < 12; i++) {
          ctx.beginPath();
          ctx.moveTo(BX0, BCY - BH / 2 + i * 8);
          ctx.lineTo(BX1, BCY - BH / 2 + i * 8);
          ctx.stroke();
        }
      }
    } else if (kind === 'mosaic') {
      const tw = (BX1 - BX0) / p.tiles.length;
      p.tiles.forEach((f, i) => {
        for (let r = 0; r < 2; r++) {
          const flip = f !== (r === 0);
          const x = BX0 + i * tw, y = BCY - BH / 2 + r * BH / 2;
          for (let s = 0; s < 6; s++) {
            ctx.beginPath();
            if (flip) { ctx.moveTo(x + (s + 0.5) * tw / 6, y); ctx.lineTo(x + (s + 0.5) * tw / 6, y + BH / 2); }
            else { ctx.moveTo(x, y + (s + 0.5) * BH / 12); ctx.lineTo(x + tw, y + (s + 0.5) * BH / 12); }
            ctx.stroke();
          }
        }
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = 0.8;
        ctx.strokeStyle = '#3a1a0b';
        ctx.strokeRect(BX0 + i * tw, BCY - BH / 2, tw, BH);
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.3;
        ctx.strokeStyle = '#ffffff';
      });
    } else {
      for (let i = 0; i < 12; i++) {
        ctx.beginPath();
        ctx.moveTo(BX0, BCY - BH / 2 + i * 8);
        ctx.lineTo(BX1, BCY - BH / 2 + i * 8);
        ctx.stroke();
      }
    }
    ctx.restore();
    ctx.globalAlpha = 1;
    if (kind === 'ladder') {
      p.ladder.forEach((u, i) => {
        const x = xOf(u);
        const pressed = applied || (anim && i < anim.i);
        ctx.fillStyle = pressed ? 'rgba(30,15,10,0.8)' : '#6fd6e8';
        ctx.fillRect(x - 3, BCY - BH / 2 - (pressed ? 0 : 14), 6, BH + (pressed ? 0 : 28));
      });
    }
    if (kind === 'raindrop') {
      p.drops.forEach((d, i) => {
        const pressed = applied || (anim && i < anim.i);
        ctx.fillStyle = pressed ? 'rgba(30,15,10,0.8)' : '#6fd6e8';
        ctx.beginPath();
        ctx.arc(xOf(d.u), yOf(d.v), pressed ? 6 : 9, 0, Math.PI * 2);
        ctx.fill();
      });
    }
    if (anim && anim.i < anim.steps.length) {
      const s = anim.steps[anim.i];
      const x = xOf(s.u);
      const dy = Math.sin(anim.t / 0.28 * Math.PI) * 50;
      ctx.fillStyle = '#4a4c52';
      if (kind === 'mosaic') ctx.fillRect(BX0 - 10, BCY - BH / 2 - 90 + dy, BX1 - BX0 + 20, 40);
      else ctx.fillRect(x - 14, BCY - BH / 2 - 110 + dy, 28, 60);
    }
    if (kind === 'twist') {
      ctx.strokeStyle = 'rgba(111,214,232,0.5)';
      ctx.lineWidth = 3;
      ctx.setLineDash([6, 8]);
      ctx.beginPath();
      ctx.arc(W / 2, BCY, 120, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      counter(ctx, `${(twistAcc / (Math.PI * 2)).toFixed(1)}`, 'Twists', 745);
    }

    vignette(ctx, 0.5);
    const pc = previewCraft();
    if (kind === 'twist') pc.pat = { ...p, twist: Math.max(1, Math.round(twistAcc / (Math.PI * 2))) };
    const pg = geometry(j.d);
    const ppcm = Math.min(460 / j.d.L, 120 / (pg.hmax + 0.5), 30);
    ctx.font = '600 14px Archivo, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#cbb6a5';
    ctx.fillText('Etched preview', W / 2, 548);
    const pr = profile(j.d, 4);
    drawBlade(ctx, j.d, pc, W / 2 - j.d.L * ppcm / 2, 610 + (pr.top[0] + pr.bot[0]) / 2 * ppcm, ppcm, 'final');

    const titles = {
      ladder: ['Ladder pattern', 'Tap to mark each groove'],
      raindrop: ['Raindrop pattern', 'Tap to mark each drill spot'],
      twist: ['Twist the bar', temp < 780 ? 'Too cold! Reheat' : 'Drag in circles'],
      mosaic: ['Cut tiles', 'Tap tiles to flip them'],
    };
    const tt = titles[kind];
    caption(ctx, tt[0], tt[1], kind === 'twist' && temp < 780 ? '#ff5a4a' : '#6fd6e8', 100);
    if (kind !== 'twist') counter(ctx, kind === 'mosaic' ? j.craft.layers * p.tiles.length * (p.wave ? 8 : 1) : j.craft.layers, 'Layers', 745);
    drawStageBar(ctx);
  },
};
