import { W, H, G, clamp, lerp } from './game.js';

let brickCache = null;

function buildBricks() {
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const x = c.getContext('2d');
  x.fillStyle = '#1a0f0b';
  x.fillRect(0, 0, W, H);
  const bw = 72, bh = 32;
  for (let r = 0; r * bh < H; r++) {
    const off = r % 2 ? bw / 2 : 0;
    for (let cx = -bw; cx < W + bw; cx += bw) {
      const v = 30 + ((r * 7 + cx * 13) % 17);
      x.fillStyle = `rgb(${v + 14},${v - 6},${v - 14})`;
      x.fillRect(cx + off + 2, r * bh + 2, bw - 4, bh - 4);
      x.fillStyle = 'rgba(255,255,255,0.025)';
      x.fillRect(cx + off + 2, r * bh + 2, bw - 4, 3);
    }
  }
  return c;
}

export function wall(ctx, glow = 0.5, gx = W / 2, gy = H * 0.55) {
  if (!brickCache) brickCache = buildBricks();
  ctx.drawImage(brickCache, 0, 0);
  const g = ctx.createRadialGradient(gx, gy, 20, gx, gy, 520);
  g.addColorStop(0, `rgba(255,110,30,${0.35 * glow})`);
  g.addColorStop(0.5, `rgba(160,50,10,${0.15 * glow})`);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  const v = ctx.createLinearGradient(0, 0, 0, H);
  v.addColorStop(0, 'rgba(0,0,0,0.55)');
  v.addColorStop(0.3, 'rgba(0,0,0,0)');
  v.addColorStop(0.8, 'rgba(0,0,0,0)');
  v.addColorStop(1, 'rgba(0,0,0,0.6)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, W, H);
}

export function floor(ctx, y) {
  const g = ctx.createLinearGradient(0, y, 0, H);
  g.addColorStop(0, '#2a1d17');
  g.addColorStop(1, '#0d0806');
  ctx.fillStyle = g;
  ctx.fillRect(0, y, W, H - y);
  ctx.fillStyle = 'rgba(255,160,90,0.12)';
  ctx.fillRect(0, y, W, 2);
}

export function caption(ctx, line1, line2, col2 = '#ffc163', y = 92) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.lineJoin = 'round';
  const draw = (t, yy, col, size) => {
    ctx.font = `${size}px "Archivo Black", sans-serif`;
    let s = size;
    while (ctx.measureText(t).width > W - 40 && s > 14) {
      s -= 2;
      ctx.font = `${s}px "Archivo Black", sans-serif`;
    }
    ctx.lineWidth = 7;
    ctx.strokeStyle = 'rgba(0,0,0,0.85)';
    ctx.strokeText(t, W / 2, yy);
    ctx.fillStyle = col;
    ctx.fillText(t, W / 2, yy);
  };
  if (line1) draw(line1.toUpperCase(), y, '#ffffff', 26);
  if (line2) draw(line2.toUpperCase(), y + 32, col2, 26);
}

export function counter(ctx, value, label, y = 860, col = '#ffc163') {
  ctx.textAlign = 'center';
  ctx.font = '46px "Archivo Black", sans-serif';
  ctx.lineWidth = 8;
  ctx.strokeStyle = 'rgba(0,0,0,0.8)';
  const t = typeof value === 'number' ? Math.round(value).toLocaleString('en-US') : value;
  ctx.strokeText(t, W / 2, y);
  const g = ctx.createLinearGradient(0, y - 40, 0, y);
  g.addColorStop(0, '#fff3d6');
  g.addColorStop(1, col);
  ctx.fillStyle = g;
  ctx.fillText(t, W / 2, y);
  if (label) {
    ctx.font = '16px "Archivo Black", sans-serif';
    ctx.fillStyle = '#cbb6a5';
    ctx.fillText(label.toUpperCase(), W / 2, y + 26);
  }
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

export function anvil(ctx, cx, top, w = 380) {
  const h = 70;
  ctx.save();
  const g = ctx.createLinearGradient(0, top, 0, top + h);
  g.addColorStop(0, '#8a8f96');
  g.addColorStop(0.15, '#5d6168');
  g.addColorStop(1, '#2b2d31');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(cx - w / 2, top);
  ctx.lineTo(cx + w / 2 - 20, top);
  ctx.quadraticCurveTo(cx + w / 2 + 50, top + 4, cx + w / 2 + 70, top + 10);
  ctx.quadraticCurveTo(cx + w / 2 + 10, top + 34, cx + w / 2 - 30, top + h);
  ctx.lineTo(cx - w / 2 + 10, top + h);
  ctx.lineTo(cx - w / 2, top + h - 20);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#3a3c41';
  ctx.beginPath();
  ctx.moveTo(cx - 70, top + h);
  ctx.lineTo(cx + 70, top + h);
  ctx.lineTo(cx + 50, top + h + 70);
  ctx.lineTo(cx + 110, top + h + 110);
  ctx.lineTo(cx - 110, top + h + 110);
  ctx.lineTo(cx - 50, top + h + 70);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(cx - w / 2, top, w - 20, 3);
  ctx.restore();
}

export function tongs(ctx, x, y, dir = -1, len = 150) {
  ctx.save();
  ctx.strokeStyle = '#3b3d42';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y - 6);
  ctx.lineTo(x + dir * len, y - 22);
  ctx.moveTo(x, y + 6);
  ctx.lineTo(x + dir * len, y + 22);
  ctx.stroke();
  ctx.strokeStyle = '#6a6e75';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, y - 7);
  ctx.lineTo(x + dir * len, y - 23);
  ctx.stroke();
  ctx.restore();
}

export function meter(ctx, x, y, w, h, value, zones = [], col = '#ffc163', vertical = false) {
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRect(ctx, x - 3, y - 3, w + 6, h + 6, 8);
  ctx.fill();
  ctx.fillStyle = '#24170f';
  roundRect(ctx, x, y, w, h, 6);
  ctx.fill();
  for (const z of zones) {
    ctx.fillStyle = z.col;
    if (vertical) ctx.fillRect(x, y + h - z.b * h, w, (z.b - z.a) * h);
    else ctx.fillRect(x + z.a * w, y, (z.b - z.a) * w, h);
  }
  const v = clamp(value, 0, 1);
  ctx.fillStyle = col;
  if (vertical) ctx.fillRect(x - 6, y + h - v * h - 2, w + 12, 4);
  else ctx.fillRect(x + v * w - 2, y - 6, 4, h + 12);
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
  ctx.textAlign = 'center';
  ctx.font = '600 17px Archivo, sans-serif';
  const pulse = 0.65 + 0.35 * Math.sin(G.time * 4);
  ctx.fillStyle = `rgba(255,235,210,${pulse})`;
  ctx.fillText(text, W / 2, y);
}

export function window_(ctx, x, y, w, h, t = 0) {
  ctx.save();
  ctx.fillStyle = '#0d1630';
  ctx.fillRect(x, y, w, h);
  const g = ctx.createRadialGradient(x + w * 0.7, y + h * 0.3, 4, x + w * 0.7, y + h * 0.3, w);
  g.addColorStop(0, 'rgba(170,200,255,0.9)');
  g.addColorStop(0.15, 'rgba(90,130,220,0.6)');
  g.addColorStop(1, 'rgba(20,30,70,0)');
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#3b2a22';
  ctx.lineWidth = 6;
  ctx.strokeRect(x, y, w, h);
  ctx.beginPath();
  ctx.moveTo(x + w / 2, y);
  ctx.lineTo(x + w / 2, y + h);
  ctx.moveTo(x, y + h / 2);
  ctx.lineTo(x + w, y + h / 2);
  ctx.stroke();
  ctx.restore();
}
