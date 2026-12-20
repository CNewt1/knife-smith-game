import { G, W, H, go, mount, money } from '../game.js';
import { scene, floor, vignette } from '../draw.js';
import { sparks } from '../fx.js';
import { newDesign, defaultCraft, drawKnife, fitScale } from '../knife.js';
import { resetSave } from '../save.js';
import { refreshBoard } from '../orders.js';

let d, craft, ppcm, t;

export default {
  enter() {
    d = newDesign('bowie');
    d.steel = 'd1';
    d.pattern = 'mosaic';
    d.finish = 'etched';
    d.handleMat = 'turq';
    d.guardMat = 'brass';
    d.pommel = true;
    craft = defaultCraft(d);
    craft.layers = 4096;
    craft.etch = 1;
    ppcm = fitScale(d, 440);
    t = 0;
    const s = G.save;
    const returning = s.stats.made > 0 || s.money !== 260;
    const ui = mount(`<div class="bottom col" style="gap:12px">
      <button class="go" id="play" style="min-height:62px;font-size:22px">${returning ? 'Back to the forge' : 'Light the forge'}</button>
      ${returning ? `<div class="row"><span class="small grow">Day ${s.day} &middot; ${money(s.money)} &middot; ${s.stats.made} knives made</span><button class="ghost" id="reset" style="min-height:40px;font-size:14px">New game</button></div>` : '<p class="small" style="text-align:center;margin:0">Design your own blades. Forge them by hand. Build a name.</p>'}
    </div>`);
    ui.querySelector('#play').onclick = () => go('hub');
    const r = ui.querySelector('#reset');
    if (r) r.onclick = () => {
      if (r.dataset.armed) {
        resetSave();
        refreshBoard(G.save);
        go('title');
      } else {
        r.dataset.armed = '1';
        r.textContent = 'Tap again to wipe';
        r.style.borderColor = '#ff5a4a';
      }
    };
  },
  update(dt) {
    t += dt;
    if (Math.random() < dt * 3) sparks(W / 2 + (Math.random() - 0.5) * 300, 620, 6, { max: 300 });
  },
  draw(ctx) {
    scene(ctx, { glow: 0.9 + 0.1 * Math.sin(t * 3), lx: W / 2, ly: 470, col: [255, 130, 50] });
    floor(ctx, 690, W / 2, 0.9, [255, 130, 50]);
    ctx.textAlign = 'center';
    ctx.font = '64px "Archivo Black", sans-serif';
    ctx.lineWidth = 10;
    ctx.strokeStyle = 'rgba(0,0,0,0.8)';
    ctx.strokeText('EMBER', W / 2, 190);
    ctx.strokeText('& EDGE', W / 2, 256);
    const g = ctx.createLinearGradient(0, 140, 0, 260);
    g.addColorStop(0, '#fff2d0');
    g.addColorStop(0.5, '#ffb04a');
    g.addColorStop(1, '#e2541a');
    ctx.fillStyle = g;
    ctx.shadowColor = 'rgba(255,120,30,0.8)';
    ctx.shadowBlur = 30;
    ctx.fillText('EMBER', W / 2, 190);
    ctx.fillText('& EDGE', W / 2, 256);
    ctx.shadowBlur = 0;
    ctx.font = '600 17px Archivo, sans-serif';
    ctx.fillStyle = '#d9c4b0';
    ctx.fillText('A bladesmithing game', W / 2, 292);

    const kw = (d.L + d.hl) * ppcm;
    const X = W / 2 - kw / 2 + d.hl * ppcm;
    const Y = 470 + Math.sin(t * 1.4) * 6;
    const lg = ctx.createRadialGradient(W / 2, Y, 10, W / 2, Y, 300);
    lg.addColorStop(0, 'rgba(255,190,110,0.28)');
    lg.addColorStop(1, 'rgba(255,190,110,0)');
    ctx.fillStyle = lg;
    ctx.fillRect(0, Y - 300, W, 600);
    drawKnife(ctx, d, craft, X, Y, ppcm);
    const sx = X + ((t * 0.4) % 1.4 - 0.2) * d.L * ppcm;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const sh = ctx.createLinearGradient(sx - 40, 0, sx + 40, 0);
    sh.addColorStop(0, 'rgba(255,255,255,0)');
    sh.addColorStop(0.5, 'rgba(255,255,255,0.18)');
    sh.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sh;
    ctx.fillRect(X, Y - 60, d.L * ppcm, 120);
    ctx.restore();
    vignette(ctx, 0.5);
  },
};
