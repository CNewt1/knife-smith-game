import { G, W, H, go } from './game.js';
import { unlockAudio } from './audio.js';
import { updateFx, drawFx, clearFx } from './fx.js';
import { loadLocal, connectRemote } from './save.js';
import { refreshBoard } from './orders.js';
import title from './scenes/title.js';
import hub from './scenes/hub.js';
import designer from './scenes/designer.js';
import billet from './scenes/billet.js';
import pattern from './scenes/pattern.js';
import hammer from './scenes/hammer.js';
import heat from './scenes/heat.js';
import grind from './scenes/grind.js';
import etch from './scenes/etch.js';
import assemble from './scenes/assemble.js';
import sharpen from './scenes/sharpen.js';
import test from './scenes/test.js';
import result from './scenes/result.js';

const scenes = { title, hub, designer, billet, pattern, hammer, heat, grind, etch, assemble, sharpen, test, result };
for (const k in scenes) G.scenes[k] = scenes[k];

const stage = document.getElementById('stage');
const cv = document.getElementById('cv');
G.canvas = cv;
G.ctx = cv.getContext('2d');
G.ui = document.getElementById('ui');
let scale = 1;
let dpr = 1;

function fit() {
  scale = Math.min(innerWidth / W, innerHeight / H);
  dpr = Math.min(2, window.devicePixelRatio || 1);
  stage.style.transform = `translate(${-W * scale / 2}px, ${-H * scale / 2}px) scale(${scale})`;
  cv.width = Math.round(W * scale * dpr);
  cv.height = Math.round(H * scale * dpr);
}
addEventListener('resize', fit);
fit();

function pos(e) {
  const r = cv.getBoundingClientRect();
  return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H];
}

let downId = null;
cv.addEventListener('pointerdown', e => {
  unlockAudio();
  downId = e.pointerId;
  try { cv.setPointerCapture(e.pointerId); } catch (err) {}
  const [x, y] = pos(e);
  G.pointer = { x, y, down: true };
  if (G.scene && G.scene.down) G.scene.down(x, y, e);
});
cv.addEventListener('pointermove', e => {
  const [x, y] = pos(e);
  G.pointer = { x, y, down: downId !== null };
  if (G.scene && G.scene.move) G.scene.move(x, y, e);
});
const up = e => {
  if (downId === null) return;
  downId = null;
  const [x, y] = pos(e);
  G.pointer = { x, y, down: false };
  if (G.scene && G.scene.up) G.scene.up(x, y, e);
};
cv.addEventListener('pointerup', up);
cv.addEventListener('pointercancel', up);
G.ui.addEventListener('pointerdown', unlockAudio);
addEventListener('keydown', e => {
  if (e.target && e.target.tagName === 'INPUT') return;
  if (G.scene && G.scene.key) G.scene.key(e);
});
addEventListener('keyup', e => {
  if (e.target && e.target.tagName === 'INPUT') return;
  if (G.scene && G.scene.keyup) G.scene.keyup(e);
});

G.pointer = { x: W / 2, y: H / 2, down: false };
G.onSceneChange = clearFx;

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  G.time += dt;
  const ctx = G.ctx;
  ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
  if (G.scene && G.scene.update) G.scene.update(dt);
  updateFx(dt);
  ctx.save();
  if (G.shake > 0) {
    ctx.translate((Math.random() - 0.5) * G.shake, (Math.random() - 0.5) * G.shake);
    G.shake = Math.max(0, G.shake - dt * 60);
  }
  if (G.scene && G.scene.draw) G.scene.draw(ctx);
  drawFx(ctx);
  ctx.restore();
  if (G.scene && G.scene.overlay) G.scene.overlay(ctx);
  requestAnimationFrame(frame);
}

G.save = loadLocal();
refreshBoard(G.save);
go('title');
requestAnimationFrame(frame);

connectRemote(() => {
  refreshBoard(G.save);
  if (G.sceneName === 'hub' || G.sceneName === 'title') go(G.sceneName);
});
