import { G, go, W } from './game.js';
import { STEELS } from './data.js';
import { byId, defaultPat, materialCost } from './knife.js';
import { persist } from './save.js';

const LABELS = {
  billet: 'Billet',
  pattern: 'Pattern',
  hammer: 'Forge',
  heat: 'Harden',
  grind: 'Grind',
  etch: 'Etch',
  assemble: 'Fit',
  sharpen: 'Sharpen',
  test: 'Test',
};

export function stagesFor(d) {
  const dam = byId(STEELS, d.steel).kind === 'dam';
  const out = [];
  if (dam) out.push('billet');
  if (dam && d.pattern !== 'random') out.push('pattern');
  out.push('hammer', 'heat', 'grind');
  if (dam || d.finish === 'etched') out.push('etch');
  out.push('assemble', 'sharpen', 'test');
  return out;
}

export function startJob(order, d) {
  const cost = materialCost(d);
  G.save.money -= cost;
  const s = byId(STEELS, d.steel);
  G.job = {
    orderId: order ? order.id : null,
    d: JSON.parse(JSON.stringify(d)),
    cost,
    stages: stagesFor(d),
    i: 0,
    craft: {
      layers: s.kind === 'dam' ? 8 : 1,
      pat: defaultPat(d),
      q: { weld: 1, forge: 0.7, ht: 0.7, grind: 0.7, fit: 0.7, sharpen: 0.7 },
      hrc: s.hard,
      tough: s.tough,
      etch: 0.1,
      flaws: [],
      burns: [],
      seed: Math.floor(Math.random() * 1000),
    },
  };
  if (order) order.taken = true;
  persist();
  go(G.job.stages[0]);
}

export function nextStage() {
  const j = G.job;
  j.i++;
  if (j.i >= j.stages.length) go('result');
  else go(j.stages[j.i]);
}

export function addFlaw(text) {
  const f = G.job.craft.flaws;
  if (!f.includes(text)) f.push(text);
}

export function drawStageBar(ctx) {
  const j = G.job;
  if (!j) return;
  const n = j.stages.length;
  const gap = 6;
  const w = (W - 32 - gap * (n - 1)) / n;
  for (let k = 0; k < n; k++) {
    const x = 16 + k * (w + gap);
    ctx.fillStyle = k < j.i ? '#ff8a2a' : k === j.i ? '#ffc163' : 'rgba(255,255,255,0.12)';
    ctx.fillRect(x, 14, w, 5);
  }
  ctx.font = '600 13px Archivo, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(255,230,200,0.7)';
  ctx.fillText(`${j.i + 1}/${n}  ${LABELS[j.stages[j.i]] || ''}`, 16, 38);
}
