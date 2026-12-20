import { G, W, H, mount, clamp, lerp, toast } from '../game.js';
import { scene, floor, caption, counter, rgb, hint, roundRect, glassTank, glassFront, chrome, light, vignette } from '../draw.js';
import { bubbles, popText, sparks } from '../fx.js';
import { sfx } from '../audio.js';
import { drawStageBar, nextStage, addFlaw } from '../job.js';
import { drawBlade, profile, geometry } from '../knife.js';
import { STEELS } from '../data.js';
import { byId } from '../knife.js';

const TX = W / 2, TOP = 300, BOT = 860;
let mins, inAcid, depth, ppcm, ui, done, cfg, btn, shown, dips;

function contrast(t) {
  const c = cfg.max * (1 - Math.exp(-t / cfg.tau));
  const pit = Math.max(0, t - cfg.peak) / cfg.pitRate;
  return { c, pit, val: clamp(c * (1 - Math.min(0.6, pit * 0.5)), 0.08, 1) };
}

function finish() {
  if (done) return;
  if (mins < 1) return toast('Give it at least a minute in the acid');
  done = true;
  const r = contrast(mins);
  G.job.craft.etch = r.val;
  if (r.pit > 0.4) addFlaw('pitted from over-etching');
  sfx.reveal();
  popText(W / 2, 250, r.pit > 0.4 ? 'Over-etched' : r.c > cfg.max * 0.85 ? 'Beautiful contrast' : 'A little faint', r.pit > 0.4 ? '#ff5a4a' : '#6fd6e8', 28);
  setTimeout(nextStage, 1100);
}

export default {
  enter() {
    const d = G.job.d;
    const geo = geometry(d);
    ppcm = Math.min(420 / (d.L + d.hl * 0.9), 150 / (geo.hmax + 1), 16);
    mins = 0;
    inAcid = false;
    depth = 0;
    done = false;
    dips = 0;
    const lv = G.save.up.acid;
    cfg = [
      { max: 0.6, tau: 9, peak: 26, pitRate: 10, speed: 1.6 },
      { max: 0.86, tau: 4, peak: 13, pitRate: 6, speed: 1.2 },
      { max: 1, tau: 3.5, peak: 12, pitRate: 6, speed: 1.2 },
    ][lv];
    shown = byId(STEELS, d.steel).kind === 'dam';
    ui = mount(`<div class="bottom row" style="gap:10px">
      <button id="dip" class="grow">Dip it</button>
      <button id="done" class="go grow">Neutralise</button>
    </div>`);
    btn = ui.querySelector('#dip');
    btn.onclick = () => {
      inAcid = !inAcid;
      if (inAcid) dips++;
      btn.textContent = inAcid ? 'Pull it out' : 'Dip it';
      sfx.whoosh();
    };
    ui.querySelector('#done').onclick = finish;
  },
  key(e) {
    if (e.code === 'Space') { e.preventDefault(); btn.click(); }
  },
  update(dt) {
    depth = clamp(depth + (inAcid ? dt * 2.5 : -dt * 2.5), 0, 1);
    if (depth > 0.95 && !done) {
      mins += dt * cfg.speed;
      if (Math.random() < dt * 25) bubbles(TX, BOT - 40, 120, 1, 'rgba(180,255,200,0.6)');
      if (Math.random() < dt * 4) sfx.bubble();
    }
  },
  draw(ctx) {
    const d = G.job.d;
    const r = contrast(mins);
    const acid = [60, 200, 90];
    scene(ctx, { glow: 0.35 + depth * 0.25, lx: TX, ly: 600, col: [80, 255, 140], windowAt: [32, 470, 80, 104] });
    floor(ctx, 880, TX, 0.3, [80, 255, 140]);
    glassTank(ctx, TX - 115, TOP, 230, BOT - TOP, 0.98, acid, { alpha: 0.55 });
    const p = profile(d, 8);
    const c0 = (p.top[0] + p.bot[0]) / 2;
    const topY = lerp(130, TOP + 20, depth);
    chrome(ctx, TX - 2, 0, 4, topY - d.hl * 0.9 * ppcm, [120, 122, 128]);
    ctx.save();
    ctx.translate(TX, topY);
    ctx.rotate(Math.PI / 2);
    ctx.translate(0, c0 * ppcm);
    const th = Math.min((p.top[0] - p.bot[0]) * 0.55, 2);
    chrome(ctx, -d.hl * 0.9 * ppcm, -(c0 + th / 2) * ppcm, d.hl * 0.9 * ppcm, th * ppcm, [80, 82, 88], false);
    drawBlade(ctx, d, { ...G.job.craft, etch: Math.round(r.val * 20) / 20 }, 0, 0, ppcm, 'final');
    ctx.restore();
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const lg = ctx.createLinearGradient(0, TOP, 0, BOT);
    lg.addColorStop(0, `rgba(60,220,110,${0.12 + 0.06 * depth})`);
    lg.addColorStop(1, 'rgba(20,120,50,0.18)');
    ctx.fillStyle = lg;
    ctx.fillRect(TX - 111, TOP + 10, 222, BOT - TOP - 14);
    ctx.restore();
    ctx.fillStyle = 'rgba(10,60,25,0.35)';
    ctx.fillRect(TX - 111, TOP + 10, 222, BOT - TOP - 14);
    glassFront(ctx, TX - 115, TOP, 230, BOT - TOP, 0.98, acid);
    if (depth > 0.5) light(ctx, TX, TOP + 200, 260, [80, 255, 140], 0.12 + 0.05 * Math.sin(G.time * 6));
    vignette(ctx, 0.55);
    caption(ctx, 'Acid bath', shown ? 'Watch the pattern appear...' : 'Frost the surface', '#6fd6e8', 100);
    const cx = 440, cy = 360, rr = 42;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.6)';
    ctx.shadowBlur = 14;
    chrome(ctx, cx - 7, cy - rr - 14, 14, 10, [170, 174, 182]);
    const ring = ctx.createRadialGradient(cx - 10, cy - 10, 4, cx, cy, rr + 6);
    ring.addColorStop(0, '#ff7a6a');
    ring.addColorStop(1, '#8a1a12');
    ctx.fillStyle = ring;
    ctx.beginPath();
    ctx.arc(cx, cy, rr + 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#f6efe6';
    ctx.beginPath();
    ctx.arc(cx, cy, rr - 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = r.pit > 0.2 ? 'rgba(255,90,74,0.85)' : 'rgba(216,58,42,0.85)';
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, rr - 6, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ((mins % 15) / 15));
    ctx.fill();
    ctx.fillStyle = '#f6efe6';
    ctx.beginPath();
    ctx.arc(cx, cy, rr - 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1a0f0b';
    ctx.font = '22px "Archivo Black", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(Math.floor(mins), cx, cy + 6);
    ctx.font = '700 10px Archivo, sans-serif';
    ctx.fillText('MIN', cx, cy + 18);
    ctx.font = '600 14px Archivo, sans-serif';
    ctx.fillStyle = '#cbb6a5';
    ctx.textAlign = 'left';
    ctx.fillText('Contrast', 24, 340);
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(24, 350, 90, 10);
    ctx.fillStyle = r.pit > 0.3 ? '#ff5a4a' : '#6fd6e8';
    ctx.fillRect(24, 350, 90 * r.val, 10);
    if (r.pit > 0.05) {
      ctx.fillStyle = '#ff5a4a';
      ctx.fillText('Pitting!', 24, 380);
    }
    if (mins === 0 && !inAcid) hint(ctx, 'Dip it, then pull it out to check', 250);
    drawStageBar(ctx);
  },
};
