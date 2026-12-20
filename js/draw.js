import { W, H, G, clamp, lerp } from './game.js';

let brickCache = null;

function hash(i) {
  const x = Math.sin(i * 127.1) * 43758.5453;
  return x - Math.floor(x);
}

function buildBricks() {
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const x = c.getContext('2d');
  x.fillStyle = '#0c0706';
  x.fillRect(0, 0, W, H);
  const bw = 60, bh = 26;
  let n = 0;
  for (let r = 0; r * bh < H; r++) {
    const off = r % 2 ? bw / 2 : 0;
    for (let cx = -bw; cx < W + bw; cx += bw) {
      n++;
      const v = hash(n);
      const base = 30 + v * 12;
      const bx = cx + off + 1.5, by = r * bh + 1.5, ww = bw - 3, hh = bh - 3;
      const g = x.createLinearGradient(0, by, 0, by + hh);
      g.addColorStop(0, `rgb(${base + 14},${base - 2},${base - 10})`);
      g.addColorStop(1, `rgb(${base + 2},${base - 12},${base - 18})`);
      x.fillStyle = g;
      x.beginPath();
      x.roundRect(bx, by, ww, hh, 2);
      x.fill();
      x.fillStyle = 'rgba(255,220,200,0.05)';
      x.fillRect(bx + 2, by + 1, ww - 4, 1.5);
      x.fillStyle = 'rgba(0,0,0,0.25)';
      x.fillRect(bx + 2, by + hh - 2, ww - 4, 2);
      if (v > 0.86) {
        x.fillStyle = 'rgba(0,0,0,0.22)';
        x.beginPath();
        x.arc(bx + ww * hash(n + 3), by + hh * 0.5, 3 + 4 * hash(n + 7), 0, Math.PI * 2);
        x.fill();
      }
    }
  }
  return c;
}

export function light(ctx, x, y, r, col = [255, 120, 40], a = 0.5, sy = 1) {
  if (a <= 0.003) return;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.translate(x, y);
  ctx.scale(1, sy);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
  g.addColorStop(0, `rgba(${col[0]},${col[1]},${col[2]},${a})`);
  g.addColorStop(0.35, `rgba(${col[0]},${col[1]},${col[2]},${a * 0.45})`);
  g.addColorStop(1, `rgba(${col[0]},${col[1]},${col[2]},0)`);
  ctx.fillStyle = g;
  ctx.fillRect(-r, -r, r * 2, r * 2);
  ctx.restore();
}

export function vignette(ctx, k = 0.75) {
  const g = ctx.createRadialGradient(W / 2, H * 0.48, H * 0.25, W / 2, H * 0.5, H * 0.75);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, `rgba(0,0,0,${k})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
}

export function wall(ctx, glow = 0.5, gx = W / 2, gy = H * 0.55, col = [255, 110, 30]) {
  if (!brickCache) brickCache = buildBricks();
  ctx.drawImage(brickCache, 0, 0);
  ctx.fillStyle = 'rgba(8,4,3,0.5)';
  ctx.fillRect(0, 0, W, H);
  light(ctx, gx, gy, 420, col, 0.24 * glow);
  light(ctx, gx, gy, 180, [255, 170, 80], 0.14 * glow);
}

export function floor(ctx, y, lx = W / 2, glow = 0.6, col = [255, 120, 40]) {
  const g = ctx.createLinearGradient(0, y, 0, H);
  g.addColorStop(0, '#2a1c17');
  g.addColorStop(0.25, '#1a110e');
  g.addColorStop(1, '#090504');
  ctx.fillStyle = g;
  ctx.fillRect(0, y, W, H - y);
  ctx.fillStyle = 'rgba(255,180,120,0.14)';
  ctx.fillRect(0, y, W, 2);
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.fillRect(0, y + 2, W, 3);
  if (glow > 0) {
    light(ctx, lx, y + 60, 360, col, 0.22 * glow, 0.32);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = `rgba(${col[0]},${col[1]},${col[2]},${0.05 * glow})`;
    ctx.lineWidth = 6;
    for (let i = 1; i <= 4; i++) {
      ctx.beginPath();
      ctx.ellipse(lx, y + 70, 70 * i, 22 * i, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }
}

export function scene(ctx, o = {}) {
  const glow = o.glow ?? 0.6;
  const lx = o.lx ?? W / 2;
  const ly = o.ly ?? H * 0.55;
  const col = o.col || [255, 110, 30];
  wall(ctx, glow, lx, ly, col);
  if (o.windowAt) nightWindow(ctx, ...o.windowAt);
  if (o.floorY) floor(ctx, o.floorY, lx, glow, col);
}

export function caption(ctx, line1, line2, col2 = '#ffc163', y = 92) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.lineJoin = 'round';
  const draw = (t, yy, col, size) => {
    let s = size;
    ctx.font = `${s}px "Archivo Black", sans-serif`;
    while (ctx.measureText(t).width > W - 40 && s > 14) {
      s -= 2;
      ctx.font = `${s}px "Archivo Black", sans-serif`;
    }
    ctx.shadowColor = 'rgba(0,0,0,0.9)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 3;
    ctx.lineWidth = 7;
    ctx.strokeStyle = 'rgba(10,5,3,0.95)';
    ctx.strokeText(t, W / 2, yy);
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    ctx.fillStyle = col;
    ctx.fillText(t, W / 2, yy);
  };
  if (line1) draw(line1.toUpperCase(), y, '#ffffff', 27);
  if (line2) draw(line2.toUpperCase(), y + 33, col2, 27);
  ctx.restore();
}

export function counter(ctx, value, label, y = 860, col = '#ffb347') {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = '50px "Archivo Black", sans-serif';
  const t = typeof value === 'number' ? Math.round(value).toLocaleString('en-US') : value;
  ctx.lineJoin = 'round';
  ctx.lineWidth = 9;
  ctx.strokeStyle = 'rgba(20,8,2,0.9)';
  ctx.strokeText(t, W / 2, y);
  ctx.shadowColor = col;
  ctx.shadowBlur = 26;
  const g = ctx.createLinearGradient(0, y - 42, 0, y);
  g.addColorStop(0, '#fff6dc');
  g.addColorStop(0.45, '#ffd27a');
  g.addColorStop(1, col);
  ctx.fillStyle = g;
  ctx.fillText(t, W / 2, y);
  ctx.shadowBlur = 0;
  if (label) {
    ctx.font = '17px "Archivo Black", sans-serif';
    ctx.fillStyle = '#d8c3b2';
    ctx.lineWidth = 4;
    ctx.strokeText(label.toUpperCase(), W / 2, y + 27);
    ctx.fillText(label.toUpperCase(), W / 2, y + 27);
  }
  ctx.restore();
}

export function heatColor(t) {
  const k = clamp((t - 450) / 850, 0, 1);
  const stops = [
    [0, [70, 62, 58]],
    [0.18, [120, 30, 18]],
    [0.35, [200, 45, 15]],
    [0.55, [255, 100, 20]],
    [0.75, [255, 170, 50]],
    [1, [255, 245, 200]],
  ];
  for (let i = 1; i < stops.length; i++) {
    if (k <= stops[i][0]) {
      const a = stops[i - 1], b = stops[i];
      const f = (k - a[0]) / (b[0] - a[0]);
      return [lerp(a[1][0], b[1][0], f), lerp(a[1][1], b[1][1], f), lerp(a[1][2], b[1][2], f)];
    }
  }
  return stops[stops.length - 1][1];
}

export function rgb(c, a = 1) {
  return `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
}

const shade = (c, k) => [clamp(c[0] * k, 0, 255), clamp(c[1] * k, 0, 255), clamp(c[2] * k, 0, 255)];
const tint = (c, k) => [lerp(c[0], 255, k), lerp(c[1], 255, k), lerp(c[2], 255, k)];

export function bevelBox(ctx, x, y, w, h, base, r = 4, o = {}) {
  ctx.save();
  if (o.shadow !== false) {
    ctx.shadowColor = 'rgba(0,0,0,0.55)';
    ctx.shadowBlur = o.shadowBlur ?? 14;
    ctx.shadowOffsetY = o.shadowY ?? 6;
  }
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, rgb(tint(base, 0.18)));
  g.addColorStop(0.12, rgb(base));
  g.addColorStop(1, rgb(shade(base, 0.55)));
  ctx.fillStyle = g;
  roundRect(ctx, x, y, w, h, r);
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.fillStyle = rgb(tint(base, 0.45), 0.9);
  ctx.fillRect(x + r * 0.6, y + 1, w - r * 1.2, Math.min(3, h * 0.2));
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(x + r * 0.6, y + h - 3, w - r * 1.2, 2);
  const sg = ctx.createLinearGradient(x, 0, x + w, 0);
  sg.addColorStop(0, 'rgba(255,255,255,0.08)');
  sg.addColorStop(0.08, 'rgba(255,255,255,0)');
  sg.addColorStop(0.92, 'rgba(0,0,0,0)');
  sg.addColorStop(1, 'rgba(0,0,0,0.25)');
  ctx.fillStyle = sg;
  roundRect(ctx, x, y, w, h, r);
  ctx.fill();
  ctx.restore();
}

export function chrome(ctx, x, y, w, h, base = [150, 154, 162], vertical = true) {
  const g = vertical ? ctx.createLinearGradient(x, 0, x + w, 0) : ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, rgb(shade(base, 0.35)));
  g.addColorStop(0.18, rgb(shade(base, 0.8)));
  g.addColorStop(0.32, rgb(tint(base, 0.55)));
  g.addColorStop(0.4, rgb(tint(base, 0.2)));
  g.addColorStop(0.62, rgb(shade(base, 0.6)));
  g.addColorStop(0.82, rgb(shade(base, 0.9)));
  g.addColorStop(1, rgb(shade(base, 0.3)));
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
}

export function rivet(ctx, x, y, r = 3) {
  const g = ctx.createRadialGradient(x - r * 0.4, y - r * 0.4, 0, x, y, r);
  g.addColorStop(0, '#d8dbe0');
  g.addColorStop(0.5, '#7a7e86');
  g.addColorStop(1, '#2a2c30');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

export function hotMetal(ctx, pathFn, temp, x0, y0, x1, y1, o = {}) {
  const c = heatColor(temp);
  const k = clamp((temp - 550) / 650, 0, 1);
  ctx.save();
  if (k > 0.05) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.shadowColor = rgb(c, 0.9);
    ctx.shadowBlur = 50 * k;
    pathFn();
    ctx.fillStyle = rgb(c, 0.35 * k);
    ctx.fill();
    ctx.restore();
  }
  pathFn();
  const vg = ctx.createLinearGradient(0, y0, 0, y1);
  const edge = shade(c, 0.72);
  const core = tint(c, 0.35 * k);
  vg.addColorStop(0, rgb(edge));
  vg.addColorStop(0.5, rgb(core));
  vg.addColorStop(1, rgb(edge));
  ctx.fillStyle = vg;
  ctx.fill();
  ctx.save();
  ctx.clip();
  if (o.layers) {
    const n = Math.min(o.layers, 26);
    const hh = (y1 - y0) / n;
    ctx.globalCompositeOperation = k > 0.1 ? 'lighter' : 'source-over';
    ctx.strokeStyle = k > 0.1 ? rgb(tint(c, 0.5), 0.22) : 'rgba(200,200,205,0.18)';
    ctx.lineWidth = Math.max(1, hh * 0.35);
    const seed = o.seed || 0;
    for (let i = 0; i <= n; i++) {
      ctx.beginPath();
      for (let x = x0 - 10; x <= x1 + 10; x += 8) {
        const yy = y0 + i * hh + Math.sin(x * 0.03 + i * 1.7 + seed) * hh * 0.6 + Math.sin(x * 0.011 + i) * hh;
        if (x === x0 - 10) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
      }
      ctx.stroke();
    }
  }
  if (k < 0.35) {
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = `rgba(40,36,34,${(0.35 - k) * 1.6})`;
    ctx.fillRect(x0 - 5, y0 - 5, x1 - x0 + 10, y1 - y0 + 10);
  }
  ctx.globalCompositeOperation = 'lighter';
  const hl = ctx.createLinearGradient(0, y0, 0, y0 + (y1 - y0) * 0.3);
  hl.addColorStop(0, `rgba(255,240,200,${0.25 * k + 0.05})`);
  hl.addColorStop(1, 'rgba(255,240,200,0)');
  ctx.fillStyle = hl;
  ctx.fillRect(x0 - 5, y0 - 5, x1 - x0 + 10, (y1 - y0) * 0.35);
  ctx.restore();
  pathFn();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = k > 0.2 ? rgb(tint(c, 0.6), 0.6) : 'rgba(0,0,0,0.5)';
  ctx.stroke();
  ctx.restore();
}

export function flame(ctx, x, y, w, h, t, alpha = 1) {
  const sway = Math.sin(t * 9 + x) * w * 0.25;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = alpha;
  const layers = [[1, [255, 80, 20], 0.85], [0.7, [255, 150, 40], 0.9], [0.42, [255, 230, 140], 1]];
  for (const [s, c, a] of layers) {
    const ww = w * s, hh = h * s * (0.9 + 0.1 * Math.sin(t * 13 + x));
    ctx.fillStyle = rgb(c, a);
    ctx.beginPath();
    ctx.moveTo(x - ww / 2, y);
    ctx.bezierCurveTo(x - ww / 2, y - hh * 0.5, x + sway * 0.3, y - hh * 0.6, x + sway, y - hh);
    ctx.bezierCurveTo(x + sway * 0.2 + ww * 0.1, y - hh * 0.55, x + ww / 2, y - hh * 0.4, x + ww / 2, y);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

export function blueFlame(ctx, x, y, w, h, t) {
  const hh = h * (0.85 + 0.15 * Math.sin(t * 17 + x * 0.7));
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = 'rgba(60,110,255,0.85)';
  ctx.beginPath();
  ctx.moveTo(x - w / 2, y);
  ctx.quadraticCurveTo(x - w * 0.2, y - hh * 0.5, x, y - hh);
  ctx.quadraticCurveTo(x + w * 0.2, y - hh * 0.5, x + w / 2, y);
  ctx.fill();
  ctx.fillStyle = 'rgba(190,220,255,0.9)';
  ctx.beginPath();
  ctx.moveTo(x - w * 0.22, y);
  ctx.quadraticCurveTo(x, y - hh * 0.55, x + w * 0.22, y);
  ctx.fill();
  ctx.restore();
}

export function glassTank(ctx, x, y, w, h, level, liquid, o = {}) {
  ctx.save();
  ctx.fillStyle = 'rgba(160,190,200,0.07)';
  ctx.fillRect(x, y, w, h);
  const ly = y + h * (1 - level);
  const lg = ctx.createLinearGradient(0, ly, 0, y + h);
  lg.addColorStop(0, rgb(tint(liquid, 0.15), o.alpha ?? 0.75));
  lg.addColorStop(1, rgb(shade(liquid, 0.45), (o.alpha ?? 0.75) + 0.15));
  ctx.fillStyle = lg;
  ctx.fillRect(x + 4, ly, w - 8, y + h - ly - 4);
  ctx.restore();
}

export function glassFront(ctx, x, y, w, h, level, liquid) {
  ctx.save();
  const ly = y + h * (1 - level);
  ctx.strokeStyle = rgb(tint(liquid, 0.6), 0.9);
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let xx = x + 4; xx <= x + w - 4; xx += 6) {
    const yy = ly + Math.sin(xx * 0.08 + G.time * 3) * 1.5;
    if (xx === x + 4) ctx.moveTo(xx, yy); else ctx.lineTo(xx, yy);
  }
  ctx.stroke();
  ctx.globalCompositeOperation = 'lighter';
  const rg = ctx.createLinearGradient(x, 0, x + w, 0);
  rg.addColorStop(0, 'rgba(255,255,255,0.18)');
  rg.addColorStop(0.06, 'rgba(255,255,255,0.05)');
  rg.addColorStop(0.12, 'rgba(255,255,255,0)');
  rg.addColorStop(0.8, 'rgba(255,255,255,0)');
  rg.addColorStop(0.86, 'rgba(255,255,255,0.1)');
  rg.addColorStop(0.9, 'rgba(255,255,255,0)');
  ctx.fillStyle = rg;
  ctx.fillRect(x, y, w, h);
  ctx.globalCompositeOperation = 'source-over';
  ctx.strokeStyle = 'rgba(200,225,235,0.55)';
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, w, h);
  chrome(ctx, x - 6, y - 8, w + 12, 10, [130, 135, 142], false);
  chrome(ctx, x - 6, y + h - 2, w + 12, 12, [110, 114, 120], false);
  ctx.restore();
}

export function anvil(ctx, cx, top, w = 380) {
  const h = 66;
  const l = cx - w / 2, r = cx + w / 2;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 20;
  ctx.shadowOffsetY = 10;
  const body = ctx.createLinearGradient(0, top, 0, top + h + 140);
  body.addColorStop(0, '#5e626a');
  body.addColorStop(0.3, '#3c3f45');
  body.addColorStop(1, '#1d1e22');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(l, top);
  ctx.lineTo(r - 30, top);
  ctx.bezierCurveTo(r + 20, top, r + 70, top + 4, r + 90, top + 12);
  ctx.bezierCurveTo(r + 40, top + 22, r + 10, top + 40, r - 40, top + h);
  ctx.bezierCurveTo(cx + 70, top + h + 6, cx + 56, top + h + 30, cx + 60, top + h + 70);
  ctx.lineTo(cx + 130, top + h + 120);
  ctx.lineTo(cx + 130, top + h + 140);
  ctx.lineTo(cx - 130, top + h + 140);
  ctx.lineTo(cx - 130, top + h + 120);
  ctx.lineTo(cx - 60, top + h + 70);
  ctx.bezierCurveTo(cx - 56, top + h + 30, cx - 70, top + h + 6, l + 30, top + h);
  ctx.lineTo(l + 10, top + h);
  ctx.lineTo(l, top + h - 24);
  ctx.closePath();
  ctx.fill();
  ctx.shadowColor = 'transparent';
  const face = ctx.createLinearGradient(0, top, 0, top + 14);
  face.addColorStop(0, '#b8bcc4');
  face.addColorStop(1, '#6e727a');
  ctx.fillStyle = face;
  ctx.beginPath();
  ctx.moveTo(l, top);
  ctx.lineTo(r - 30, top);
  ctx.bezierCurveTo(r + 20, top, r + 70, top + 4, r + 90, top + 12);
  ctx.lineTo(r + 60, top + 14);
  ctx.lineTo(l + 2, top + 14);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.fillRect(l + 4, top, w - 40, 2);
  ctx.strokeStyle = 'rgba(255,170,90,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx + 60, top + h + 70);
  ctx.lineTo(cx + 130, top + h + 120);
  ctx.moveTo(r - 40, top + h);
  ctx.bezierCurveTo(cx + 70, top + h + 6, cx + 56, top + h + 30, cx + 60, top + h + 70);
  ctx.stroke();
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(l + 40, top + 24, 18, 12);
  ctx.beginPath();
  ctx.arc(l + 80, top + 30, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function tongs(ctx, x, y, dir = -1, len = 150) {
  ctx.save();
  ctx.lineCap = 'round';
  for (const [w, c] of [[8, '#18191c'], [5, '#3e4046'], [1.6, '#8a8e96']]) {
    ctx.strokeStyle = c;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(x + dir * 4, y - 7);
    ctx.lineTo(x + dir * 30, y - 9);
    ctx.lineTo(x + dir * len, y - 26);
    ctx.moveTo(x + dir * 4, y + 7);
    ctx.lineTo(x + dir * 30, y + 9);
    ctx.lineTo(x + dir * len, y + 26);
    ctx.stroke();
  }
  rivet(ctx, x + dir * 30, y, 4.5);
  ctx.restore();
}

export function meter(ctx, x, y, w, h, value, zones = [], col = '#ffc163', vertical = false) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 10;
  ctx.fillStyle = '#121010';
  roundRect(ctx, x - 4, y - 4, w + 8, h + 8, Math.min(w, h) / 2 + 4);
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.save();
  roundRect(ctx, x, y, w, h, Math.min(w, h) / 2);
  ctx.clip();
  const bg = vertical ? ctx.createLinearGradient(x, 0, x + w, 0) : ctx.createLinearGradient(0, y, 0, y + h);
  bg.addColorStop(0, '#1e1512');
  bg.addColorStop(1, '#3a2a22');
  ctx.fillStyle = bg;
  ctx.fillRect(x, y, w, h);
  for (const z of zones) {
    ctx.fillStyle = z.col;
    if (vertical) ctx.fillRect(x, y + h - z.b * h, w, (z.b - z.a) * h);
    else ctx.fillRect(x + z.a * w, y, (z.b - z.a) * w, h);
  }
  const gl = vertical ? ctx.createLinearGradient(x, 0, x + w, 0) : ctx.createLinearGradient(0, y, 0, y + h);
  gl.addColorStop(0, 'rgba(255,255,255,0.18)');
  gl.addColorStop(0.45, 'rgba(255,255,255,0.02)');
  gl.addColorStop(1, 'rgba(0,0,0,0.25)');
  ctx.fillStyle = gl;
  ctx.fillRect(x, y, w, h);
  ctx.restore();
  const v = clamp(value, 0, 1);
  ctx.fillStyle = col;
  ctx.shadowColor = col;
  ctx.shadowBlur = 12;
  ctx.beginPath();
  if (vertical) {
    const yy = y + h - v * h;
    ctx.moveTo(x - 10, yy - 7); ctx.lineTo(x - 2, yy); ctx.lineTo(x - 10, yy + 7);
    ctx.moveTo(x + w + 10, yy - 7); ctx.lineTo(x + w + 2, yy); ctx.lineTo(x + w + 10, yy + 7);
    ctx.fill();
    ctx.fillRect(x, yy - 2, w, 4);
  } else {
    const xx = x + v * w;
    ctx.moveTo(xx - 8, y - 12); ctx.lineTo(xx, y - 2); ctx.lineTo(xx + 8, y - 12);
    ctx.fill();
    ctx.fillRect(xx - 2, y, 4, h);
  }
  ctx.restore();
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function hint(ctx, text, y = 780) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = '700 17px Archivo, sans-serif';
  const pulse = 0.65 + 0.35 * Math.sin(G.time * 4);
  const tw = ctx.measureText(text).width + 32;
  ctx.fillStyle = `rgba(10,5,3,${0.55 * pulse + 0.2})`;
  roundRect(ctx, W / 2 - tw / 2, y - 22, tw, 32, 16);
  ctx.fill();
  ctx.fillStyle = `rgba(255,236,214,${pulse})`;
  ctx.fillText(text, W / 2, y);
  ctx.restore();
}

export function nightWindow(ctx, x, y, w, h) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 12;
  ctx.fillStyle = '#2a1d18';
  ctx.fillRect(x - 8, y - 8, w + 16, h + 16);
  ctx.shadowColor = 'transparent';
  const sky = ctx.createLinearGradient(0, y, 0, y + h);
  sky.addColorStop(0, '#1a3a8a');
  sky.addColorStop(0.6, '#3a6ad0');
  sky.addColorStop(1, '#5a8ae8');
  ctx.fillStyle = sky;
  ctx.fillRect(x, y, w, h);
  const mx = x + w * 0.68, my = y + h * 0.25;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  const mg = ctx.createRadialGradient(mx, my, 0, mx, my, w * 0.6);
  mg.addColorStop(0, 'rgba(255,255,255,1)');
  mg.addColorStop(0.12, 'rgba(230,240,255,0.95)');
  mg.addColorStop(0.2, 'rgba(160,200,255,0.5)');
  mg.addColorStop(1, 'rgba(120,170,255,0)');
  ctx.fillStyle = mg;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#0e1a3a';
  ctx.beginPath();
  ctx.moveTo(x, y + h);
  const b = [0.86, 0.72, 0.72, 0.8, 0.62, 0.62, 0.78, 0.7, 0.84, 0.76, 0.76, 0.9];
  b.forEach((v, i) => {
    const bx = x + i * w / (b.length - 1);
    ctx.lineTo(bx, y + h * v);
    ctx.lineTo(bx + w / (b.length - 1), y + h * v);
  });
  ctx.lineTo(x + w, y + h);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,220,140,0.7)';
  for (let i = 0; i < 6; i++) ctx.fillRect(x + w * hash(i + 4), y + h * (0.82 + 0.1 * hash(i + 9)), 2, 3);
  ctx.restore();
  ctx.strokeStyle = '#2a1d18';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(x + w / 2, y);
  ctx.lineTo(x + w / 2, y + h);
  ctx.moveTo(x, y + h / 2);
  ctx.lineTo(x + w, y + h / 2);
  ctx.stroke();
  bevelBox(ctx, x - 14, y + h + 6, w + 28, 10, [90, 64, 50], 2, { shadowBlur: 6, shadowY: 3 });
  ctx.restore();
  light(ctx, x + w / 2, y + h / 2, w * 1.3, [90, 140, 255], 0.12);
}

export const window_ = nightWindow;

export function woodPlank(ctx, x, y, w, h, base = [92, 58, 38]) {
  bevelBox(ctx, x, y, w, h, base, 3);
  ctx.save();
  roundRect(ctx, x, y, w, h, 3);
  ctx.clip();
  ctx.strokeStyle = rgb(shade(base, 0.7), 0.5);
  ctx.lineWidth = 1;
  for (let i = 0; i < h / 4; i++) {
    ctx.beginPath();
    const yy = y + 3 + i * 4;
    ctx.moveTo(x, yy);
    for (let xx = x; xx <= x + w; xx += 20) ctx.lineTo(xx, yy + Math.sin(xx * 0.05 + i) * 1.2);
    ctx.stroke();
  }
  ctx.restore();
}

export function furnace(ctx, x, y, w, h, temp, t, o = {}) {
  const fc = heatColor(clamp(temp + 100, 750, 1010));
  ctx.save();
  ctx.fillStyle = '#2a2420';
  ctx.fillRect(x + w * 0.78, y - 120, 36, 120);
  chrome(ctx, x + w * 0.78 - 4, y - 124, 44, 10, [110, 112, 118], false);
  bevelBox(ctx, x - 10, y - 14, w + 20, 18, [96, 98, 104], 3);
  bevelBox(ctx, x - 10, y + h - 4, w + 20, 18, [96, 98, 104], 3);
  for (let i = 0; i < 10; i++) {
    rivet(ctx, x + 6 + i * (w - 12) / 9, y - 5, 3);
    rivet(ctx, x + 6 + i * (w - 12) / 9, y + h + 5, 3);
  }
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y + 4, w, h - 8);
  ctx.clip();
  const ig = ctx.createLinearGradient(0, y, 0, y + h);
  ig.addColorStop(0, rgb(shade(fc, 0.7)));
  ig.addColorStop(0.6, rgb(fc));
  ig.addColorStop(1, rgb(tint(fc, 0.3)));
  ctx.fillStyle = ig;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = rgb(shade(fc, 0.55), 0.7);
  ctx.lineWidth = 2;
  const bh = 18, bw = 40;
  for (let r = 0; r * bh < h; r++) {
    ctx.beginPath();
    ctx.moveTo(x, y + 4 + r * bh);
    ctx.lineTo(x + w, y + 4 + r * bh);
    ctx.stroke();
    for (let c = (r % 2 ? bw / 2 : 0); c < w; c += bw) {
      ctx.beginPath();
      ctx.moveTo(x + c, y + 4 + r * bh);
      ctx.lineTo(x + c, y + 4 + (r + 1) * bh);
      ctx.stroke();
    }
  }
  if (o.flames) {
    const pw = o.power ?? 1;
    for (let i = 0; i < 14; i++) {
      const fx = x + 12 + i * (w - 24) / 13, fh = (18 + 10 * Math.sin(i * 2.1)) * (0.6 + pw * 0.6);
      if (o.flames === 'blue') blueFlame(ctx, fx, y + h - 6, 16, fh, t);
      else flame(ctx, fx, y + h - 4, 22, fh * 1.4, t + i, 0.8);
    }
  }
  ctx.restore();
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = rgb(tint(fc, 0.3), 0.8);
  ctx.shadowColor = rgb(fc);
  ctx.shadowBlur = 24;
  ctx.lineWidth = 3;
  ctx.strokeRect(x + 2, y + 6, w - 4, h - 12);
  ctx.restore();
  for (let i = 0; i < 8; i++) {
    const lx = x + 20 + i * (w - 40) / 7;
    ctx.fillStyle = rgb(tint(fc, 0.6));
    ctx.beginPath();
    ctx.arc(lx, y + 14, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  light(ctx, x + w / 2, y + h / 2, w * 0.9, fc, 0.3 * clamp((temp - 300) / 700, 0.3, 1));
}

export function stand(ctx, x, y, w, h) {
  chrome(ctx, x, y, 10, h, [80, 82, 88]);
  chrome(ctx, x + w - 10, y, 10, h, [80, 82, 88]);
}
