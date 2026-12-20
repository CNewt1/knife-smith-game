export const W = 540;
export const H = 960;

export const G = {
  scenes: {},
  scene: null,
  sceneName: '',
  ctx: null,
  canvas: null,
  ui: null,
  time: 0,
  save: null,
  job: null,
  shake: 0,
};

export function register(name, scene) {
  G.scenes[name] = scene;
}

export function go(name, params = {}) {
  if (G.scene && G.scene.exit) G.scene.exit();
  G.ui.innerHTML = '';
  G.shake = 0;
  if (G.onSceneChange) G.onSceneChange();
  G.sceneName = name;
  G.scene = G.scenes[name];
  if (G.scene.enter) G.scene.enter(params);
}

export function toast(msg) {
  const box = document.getElementById('toast');
  const d = document.createElement('div');
  d.textContent = msg;
  box.appendChild(d);
  setTimeout(() => d.remove(), 2500);
}

export function el(html) {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.firstElementChild;
}

export function mount(html) {
  const node = el(html);
  G.ui.appendChild(node);
  return node;
}

export function esc(s) {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const rand = (a, b) => a + Math.random() * (b - a);
export const randi = (a, b) => Math.floor(rand(a, b + 1));
export const pick = arr => arr[Math.floor(Math.random() * arr.length)];
export const smooth = t => t * t * (3 - 2 * t);

export function money(n) {
  return '$' + Math.round(n).toLocaleString('en-US');
}

export function modal(html, onClose) {
  const m = mount(`<div class="modal"><div class="card">${html}</div></div>`);
  const close = () => { m.remove(); if (onClose) onClose(); };
  m.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', close));
  return { node: m, close };
}
