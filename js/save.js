import { G } from './game.js';

const KEY = 'ember-edge-save-v1';
let db = null;
let docRef = null;
let writing = false;
let pending = false;
let timer = null;

export function freshSave() {
  return {
    v: 1,
    money: 260,
    rep: 0,
    day: 1,
    up: { forge: 0, press: 0, hammer: 0, grinder: 0, quench: 0, stones: 0, acid: 0, wall: 0 },
    owned: [],
    orders: [],
    stock: [],
    showcase: [],
    stats: { made: 0, sold: 0, cracked: 0, earned: 0, best: 0 },
    seen: {},
    nextId: 1,
    savedAt: 0,
  };
}

function migrate(s) {
  const f = freshSave();
  const out = Object.assign(f, s);
  out.up = Object.assign(freshSave().up, s.up || {});
  out.stats = Object.assign(freshSave().stats, s.stats || {});
  return out;
}

export function loadLocal() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return migrate(JSON.parse(raw));
  } catch (e) {}
  return freshSave();
}

export function persist() {
  G.save.savedAt = Date.now();
  try { localStorage.setItem(KEY, JSON.stringify(G.save)); } catch (e) {}
  if (docRef) {
    clearTimeout(timer);
    timer = setTimeout(pushRemote, 800);
  }
}

async function pushRemote() {
  if (!docRef) return;
  if (writing) { pending = true; return; }
  writing = true;
  try {
    await docRef.set(JSON.parse(JSON.stringify(G.save)));
  } catch (e) {}
  writing = false;
  if (pending) { pending = false; pushRemote(); }
}

export async function connectRemote(onNewer) {
  try {
    if (!window.claude || !window.claude.use) return;
    const [dbNs, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
    if (!dbNs || !user) return;
    const id = await user.id();
    if (!id) return;
    db = dbNs;
    const ref = db.doc(`data/users/${id}/save`);
    const snap = await ref.get();
    if (snap.metadata && snap.metadata.fromCache && !snap.exists) {
      docRef = ref;
      return;
    }
    docRef = ref;
    if (snap.exists) {
      const remote = snap.data();
      if ((remote.savedAt || 0) > (G.save.savedAt || 0)) {
        G.save = migrate(JSON.parse(JSON.stringify(remote)));
        try { localStorage.setItem(KEY, JSON.stringify(G.save)); } catch (e) {}
        if (onNewer) onNewer();
        return;
      }
    }
    if (G.save.savedAt) pushRemote();
  } catch (e) {
    docRef = null;
  }
}

export function resetSave() {
  G.save = freshSave();
  persist();
}
