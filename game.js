'use strict';
{
// ================= CONSTANTS & UTILS =================
const W = 2600, H = 1100, G = 520, DT = 1 / 120, WINDK = 11, CLIMB = 2, FUEL_PX = 100 / 170, TURN_TIME = 25, VIEW_H = 540, CHARGE = 52;
const PI = Math.PI, TAU = PI * 2;
const $ = s => document.querySelector(s);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
let rnd = mulberry(7);
const reseed = s => { rnd = mulberry(s >>> 0); };
const rr = (a, b) => a + (b - a) * rnd();
const fr = (a, b) => a + (b - a) * Math.random();
const gauss = () => { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * v); };
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

// ================= SAVE =================
const SAVE_KEY = 'realmbound_v1';
let save = { gold: 300, unlocked: 1, tier: 0, hero: 'X', up: { X: { w: 0, a: 0 }, W: { w: 0, a: 0 }, T: { w: 0, a: 0 }, K: { w: 0, a: 0 } }, mAtk: 0, mDef: 0, cleared: {}, tut: 0 };
try { const s = JSON.parse(localStorage.getItem(SAVE_KEY)); if (s && typeof s === 'object') save = Object.assign(save, s); } catch (e) { }
const persist = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { } };

// ================= DATA =================
const HEROES = {
  X: { name: 'Lin Xuan', cn: '林玄', role: 'Immortal Swordsman', mount: 'Jade Qilin', img: 'X', skills: ['x1', 'x2', 'x3', 'x4', 'xss'] },
  W: { name: 'Aria Starweaver', cn: '星咏', role: 'Archmage', mount: 'Arcane Lynx-Griffin', img: 'W', skills: ['w1', 'w2', 'w3', 'w4', 'wss'] },
  T: { name: 'Nova-7', cn: '诺瓦', role: 'Rift Trooper', mount: 'Quadra Walker Mech', img: 'T', skills: ['t1', 't2', 't3', 't4', 'tss'] },
  K: { name: 'Sgt. Rex', cn: '雷克斯', role: 'Armored Commander', mount: 'Bulldog Battle Tank', img: 'K', skills: ['k1', 'k2', 'k3', 'k4', 'kss'] },
};
const MINION = { X: { name: 'Jade Puppet', img: 'mX', sk: ['mx', 'mx2', 'mx3'] }, W: { name: 'Imp Mage', img: 'mW', sk: ['mw', 'mw2', 'mw3'] }, T: { name: 'Spider Drone', img: 'mT', sk: ['mt', 'mt2', 'mt3'] }, K: { name: 'Rifle Trooper', img: 'mK', sk: ['mk', 'mk2', 'mk3'] } };
const BOSSES = {
  golem: { name: 'Jade Guardian', img: 'golem', hp: 2600, h: 170, sk: ['bg1', 'bg2', 'x4', 'x3'] },
  lich: { name: 'Lich Archmage', img: 'lich', hp: 2800, h: 170, sk: ['w2', 'w3', 'w1', 'wss'] },
  titan: { name: 'Titan Walker', img: 'titan', hp: 3200, h: 160, sk: ['t1', 'k2', 't2', 'tss'] },
  dragon: { name: 'Abyss Dragon', img: 'dragon', hp: 3800, h: 160, sk: ['bd1', 'w2', 'wss', 'kss'] },
};
// skill table. dmg values are base; multiplied by owner atk at launch
const SK = {
  x1: { n: 'Sword Qi', cn: '剑气', d: 'Fires 2 flying swords back-to-back', vis: 'sword', dmg: 130, r: 38, shots: 2, delay: 100 },
  x2: { n: 'Myriad Swords', cn: '万剑归宗', d: 'Splits into 5 swords at the peak', vis: 'sword', dmg: 85, r: 34, split: { n: 5, sp: 95 }, delay: 140 },
  x3: { n: 'Heaven Beam', cn: '天罡剑芒', d: 'A golden pillar drills down from the sky', vis: 'sword', dmg: 240, r: 46, impact: 'pillar', delay: 160 },
  x4: { n: 'Colossal Sword', cn: '擎天巨剑', d: 'Giant 3D sword, massive crater', vis: 'bigsword', dmg: 320, r: 85, delay: 190 },
  xss: { n: 'Pagoda Seal', cn: '镇魔宝塔', d: 'A 3D pagoda slams down and seals foes a turn', vis: 'sword', dmg: 360, r: 105, impact: 'pagoda', ss: 1, delay: 230 },
  w1: { n: 'Frost Shards', cn: '冰棱', d: '3 shards; hit foes are frozen (no moving)', vis: 'ice', dmg: 85, r: 30, spread: [-4, 0, 4], freeze: 1, delay: 110 },
  w2: { n: 'Meteor', cn: '陨石', d: 'Big blast, burns 3 turns', vis: 'meteor', dmg: 250, r: 72, burn: [3, 35], delay: 170 },
  w3: { n: 'Chain Lightning', cn: '连锁闪电', d: 'Sky strike that chains to 2 more foes', vis: 'orb', col: '#8fe8ff', dmg: 190, r: 44, impact: 'chain', delay: 150 },
  w4: { n: 'Earth Spike', cn: '地刺', d: 'Rock spikes knock foes up and make cover', vis: 'rock', dmg: 210, r: 58, impact: 'spike', delay: 160 },
  wss: { n: 'Meteor Storm', cn: '流星火雨', d: '6 burning meteors rain on the area', vis: 'orb', col: '#ff9a3a', dmg: 160, r: 30, impact: 'storm', ss: 1, delay: 240 },
  t1: { n: 'Plasma Burst', cn: '等离子三连', d: 'Fires 3 times in a row', vis: 'plasma', dmg: 90, r: 32, shots: 3, delay: 120 },
  t2: { n: 'Rift Canister', cn: '次元裂隙', d: 'Dimensional crack hurts for 3 turns', vis: 'canister', dmg: 120, r: 50, impact: 'rift', delay: 160 },
  t3: { n: 'Laser Lance', cn: '激光长枪', d: 'Straight piercing beam, ignores wind', laser: 1, dmg: 190, r: 14, delay: 170 },
  t4: { n: 'Spider Mine', cn: '蜘蛛炸弹', d: 'Robot spider hunts the nearest foe', vis: 'canister', dmg: 280, r: 70, impact: 'spider', delay: 170 },
  tss: { n: 'Black Hole', cn: '黑洞', d: 'Pulls everyone in, erases ground, lingers', vis: 'canister', dmg: 300, r: 95, impact: 'blackhole', ss: 1, delay: 240 },
  k1: { n: 'Heavy Shell', cn: '重炮', d: 'Solid shell, deep crater', vis: 'shell', dmg: 230, r: 60, delay: 120 },
  k2: { n: 'Missile Salvo', cn: '导弹齐射', d: '4 missiles home in after the peak', vis: 'missile', dmg: 95, r: 38, spread: [-6, -2, 2, 6], homing: 1, delay: 160 },
  k3: { n: 'Cluster Bomb', cn: '集束炸弹', d: 'Bursts into 6 bouncing bomblets', vis: 'bomb', dmg: 90, r: 36, impact: 'cluster', delay: 160 },
  k4: { n: 'Drone Strike', cn: '无人机空袭', d: 'A drone flies over and drops 3 bombs', vis: 'marker', dmg: 115, r: 46, impact: 'drone', delay: 180 },
  kss: { n: 'Napalm Nuke', cn: '凝固汽油核弹', d: 'Huge blast, burning ground 3 turns', vis: 'nuke', dmg: 400, r: 120, impact: 'napalm', burn: [3, 45], ss: 1, delay: 250 },
  mx: { n: 'Jade Needle', vis: 'sword', dmg: 105, r: 34, delay: 110, small: 1 },
  mx2: { n: 'Twin Needles', vis: 'sword', dmg: 62, r: 28, shots: 2, delay: 110, small: 1 },
  mx3: { n: 'Jade Thorns', vis: 'rock', dmg: 85, r: 40, impact: 'spike', spikeN: 3, delay: 110 },
  mw2: { n: 'Frost Spark', vis: 'ice', dmg: 70, r: 30, freeze: 1, delay: 110 },
  mw3: { n: 'Hex Bolt', vis: 'orb', col: '#8fe8ff', dmg: 78, r: 32, impact: 'chain', chainN: 1, delay: 110 },
  mt2: { n: 'Triple Spit', vis: 'plasma', dmg: 40, r: 26, shots: 3, delay: 110 },
  mt3: { n: 'Mini Rift', vis: 'canister', dmg: 55, r: 34, impact: 'rift', riftR: 55, riftT: 2, riftD: 40, delay: 110 },
  mk2: { n: 'Grenade Volley', vis: 'bomb', dmg: 50, r: 30, impact: 'cluster', clusterN: 3, clusterD: 45, delay: 110 },
  mk3: { n: 'Homing Rocket', vis: 'missile', dmg: 100, r: 36, homing: 1, delay: 110 },
  mw: { n: 'Fire Bolt', vis: 'orb', col: '#ff7a2a', dmg: 95, r: 34, burn: [1, 25], delay: 110 },
  mt: { n: 'Plasma Spit', vis: 'plasma', dmg: 90, r: 32, delay: 110 },
  mk: { n: 'Bazooka', vis: 'missile', dmg: 115, r: 38, delay: 110 },
  bg1: { n: 'Mountain Fist', vis: 'rock', dmg: 260, r: 90, delay: 170, big: 1 },
  bg2: { n: 'Jade Sword Rain', vis: 'sword', dmg: 90, r: 36, split: { n: 4, sp: 110 }, delay: 150 },
  bd1: { n: 'Hellfire Barrage', vis: 'meteor', dmg: 120, r: 50, shots: 3, burn: [2, 30], delay: 170 },
};
const STAGES = [
  { n: 'Jade Peaks', th: 'jade', bg: 0, foes: ['X', 'X', 'X'] },
  { n: 'Cloud Pagoda', th: 'jade', bg: 0, foes: ['X', 'X'], boss: 'golem' },
  { n: 'Whisperwood', th: 'forest', bg: 3, foes: ['W', 'W', 'W', 'X'] },
  { n: 'Crystal Spire', th: 'forest', bg: 3, foes: ['W', 'W'], boss: 'lich' },
  { n: 'Neon Ruins', th: 'neon', bg: 1, foes: ['T', 'T', 'T', 'K'] },
  { n: 'Iron Bridge', th: 'neon', bg: 1, foes: ['T', 'K'], boss: 'titan' },
  { n: 'Ashen Gate', th: 'lava', bg: 2, foes: ['K', 'K', 'W', 'T', 'X'] },
  { n: 'Demon Throne', th: 'lava', bg: 2, foes: ['K', 'T', 'W'], boss: 'dragon' },
];
const THEMES = {
  jade: { body: ['#a08a5c', '#6b5232', '#3a2c1c'], top: '#7fcf5f', top2: '#e2ffab', bot: '#2a1d10', hz: 'mist', deb: 0x8a7048 },
  forest: { body: ['#6f5b80', '#43375a', '#231b33'], top: '#3fd1a8', top2: '#c4fff0', bot: '#140f20', hz: 'swamp', deb: 0x5b4a70 },
  neon: { body: ['#5c6479', '#363c4d', '#1b1f29'], top: '#36dcff', top2: '#d4f8ff', bot: '#0b0d14', hz: 'void', deb: 0x50586a },
  lava: { body: ['#5e3b33', '#3b2320', '#1d0f0e'], top: '#ff7a36', top2: '#ffd79a', bot: '#120707', hz: 'lava', deb: 0x4a2a24 },
};
const IMGSRC = { X: 'c0', W: 'c1', T: 'c2', K: 'c3', dragon: 'c5', golem: 'c10', lich: 'c11', titan: 'c12', mX: 'm0', mW: 'm1', mT: 'm2', mK: 'm3', bg0: 'bg0', bg1: 'bg1', bg2: 'bg2', bg3: 'bg3' };
const FACE = { dragon: -1, golem: -1, lich: -1, titan: -1 }; // sprites drawn facing left
const IMG = {};
const assetUrl = k => 'assets/' + IMGSRC[k] + '.webp';

// ================= CANVAS / VIEW =================
const cv = $('#cv'), cx0 = cv.getContext('2d'), cf = $('#cf'), cfx = cf.getContext('2d'); let cx = cx0;
const c3 = $('#c3');
let dpr = 1, zoom = 1, vw = 1000, vh = VIEW_H, viewH = VIEW_H;
const cam = { x: 0, y: 300, tx: 0, ty: 300, shake: 0, hold: 0 };
function resize() {
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  cv.width = cf.width = Math.round(innerWidth * dpr); cv.height = cf.height = Math.round(innerHeight * dpr);
  zoom = cv.height / viewH;
  if (cv.width / zoom > W) zoom = cv.width / W;
  vw = cv.width / zoom; vh = cv.height / zoom;
  if (T3) { T3.r.setPixelRatio(dpr); T3.r.setSize(innerWidth, innerHeight, false); }
}
addEventListener('resize', resize);

// ================= AUDIO =================
let AC = null;
function audioInit() { if (AC) return; try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { AC = null; } }
function sfx(type, k = 1) {
  if (!AC) return; const t = AC.currentTime;
  try {
    if (type === 'boom') {
      const len = 0.5 + k * 0.4, b = AC.createBuffer(1, AC.sampleRate * len, AC.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 2.2);
      const s = AC.createBufferSource(); s.buffer = b; const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 500 + 600 * k;
      const g = AC.createGain(); g.gain.value = 0.35 * Math.min(1.4, k); s.connect(f); f.connect(g); g.connect(AC.destination); s.start(t);
    } else {
      const o = AC.createOscillator(), g = AC.createGain(); o.connect(g); g.connect(AC.destination);
      if (type === 'shoot') { o.type = 'triangle'; o.frequency.setValueAtTime(420, t); o.frequency.exponentialRampToValueAtTime(90, t + 0.25); g.gain.setValueAtTime(0.18, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.28); }
      else if (type === 'zap') { o.type = 'sawtooth'; o.frequency.setValueAtTime(1400, t); o.frequency.exponentialRampToValueAtTime(200, t + 0.3); g.gain.setValueAtTime(0.1, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.32); }
      else if (type === 'tick') { o.type = 'square'; o.frequency.value = 880; g.gain.setValueAtTime(0.05, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.06); }
      else if (type === 'coin') { o.type = 'square'; o.frequency.setValueAtTime(988, t); o.frequency.setValueAtTime(1319, t + 0.08); g.gain.setValueAtTime(0.07, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.3); }
      o.start(t); o.stop(t + 0.4);
    }
  } catch (e) { }
}

// ================= 3D LAYER (three.js) =================
let T3 = null; const fx3 = [];
function init3D() {
  if (!window.THREE) return;
  try {
    const r = new THREE.WebGLRenderer({ canvas: c3, alpha: true, antialias: true });
    r.setClearColor(0x000000, 0);
    const scene = new THREE.Scene();
    const cam3 = new THREE.OrthographicCamera(0, 1, 0, -1, -4000, 4000); cam3.position.set(0, 0, 1000);
    scene.add(new THREE.AmbientLight(0xffffff, 0.42));
    const dl = new THREE.DirectionalLight(0xfff4e6, 0.78); dl.position.set(-0.6, 1, 1.4); scene.add(dl);
    const rim = new THREE.DirectionalLight(0x9fc4ff, 0.32); rim.position.set(1, 0.2, -0.6); scene.add(rim);
    T3 = { r, scene, cam: cam3, geo: {} };
  } catch (e) { T3 = null; }
}
function std(c, o = {}) { return new THREE.MeshStandardMaterial(Object.assign({ color: c, metalness: 0.35, roughness: 0.45 }, o)); }
function basic(c, o = {}) { return new THREE.MeshBasicMaterial(Object.assign({ color: c }, o)); }
function add3(o, upd) { if (!T3) return null; T3.scene.add(o); const e = { o, upd, dead: false }; fx3.push(e); return e; }
function kill3(e) { if (e) e.dead = true; }
function mkSword(s, col = 0xcff6ff, em = 0x2a9fd6) {
  const g = new THREE.Group();
  const blade = new THREE.Mesh(new THREE.BoxGeometry(44 * s, 5 * s, 1.6 * s), std(col, { emissive: em, emissiveIntensity: 0.7, metalness: 0.8, roughness: 0.2 }));
  blade.position.x = 8 * s; g.add(blade);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(2.6 * s, 10 * s, 4), blade.material); tip.rotation.z = -PI / 2; tip.position.x = 35 * s; g.add(tip);
  const guard = new THREE.Mesh(new THREE.BoxGeometry(4 * s, 16 * s, 6 * s), std(0xffcf4a, { metalness: 0.9, roughness: 0.25 })); guard.position.x = -14 * s; g.add(guard);
  const hilt = new THREE.Mesh(new THREE.CylinderGeometry(1.8 * s, 1.8 * s, 12 * s, 8), std(0x3a1d5a)); hilt.rotation.z = PI / 2; hilt.position.x = -22 * s; g.add(hilt);
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(3 * s), std(0x5fffc8, { emissive: 0x2aff9a, emissiveIntensity: 0.8 })); gem.position.x = -14 * s; gem.position.z = 3.5 * s; g.add(gem);
  return g;
}
function mkPagoda() {
  const g = new THREE.Group(); let y = 0;
  const wall = std(0xb3261e, { roughness: 0.6 }), roof = std(0x1f8f6a, { roughness: 0.4, metalness: 0.2 }), gold = std(0xffcf4a, { metalness: 0.9, roughness: 0.2, emissive: 0x553300 });
  for (let i = 0; i < 5; i++) {
    const rad = 34 - i * 5, hh = 22;
    const b = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, hh, 6), wall); b.position.y = y + hh / 2; g.add(b);
    const rf = new THREE.Mesh(new THREE.ConeGeometry(rad + 16, 14, 6), roof); rf.position.y = y + hh + 6; g.add(rf);
    const tr = new THREE.Mesh(new THREE.TorusGeometry(rad + 15, 1.6, 6, 6), gold); tr.rotation.x = PI / 2; tr.position.y = y + hh; g.add(tr);
    y += hh + 12;
  }
  const sp = new THREE.Mesh(new THREE.ConeGeometry(5, 34, 8), gold); sp.position.y = y + 14; g.add(sp);
  const orb = new THREE.Mesh(new THREE.SphereGeometry(6, 12, 10), std(0xfff2a0, { emissive: 0xffc94a, emissiveIntensity: 1 })); orb.position.y = y + 2; g.add(orb);
  g.rotation.x = 0.18;
  return g;
}
function mkProjMesh(vis, col) {
  if (!T3) return null;
  let m;
  switch (vis) {
    case 'sword': m = mkSword(0.9); break;
    case 'bigsword': m = mkSword(3, 0xffe9a8, 0xd48a1a); break;
    case 'meteor': m = new THREE.Mesh(new THREE.IcosahedronGeometry(17, 1), std(0x5a2f1c, { emissive: 0xff4a00, emissiveIntensity: 0.55, flatShading: true, roughness: 0.9 })); break;
    case 'rock': m = new THREE.Mesh(new THREE.DodecahedronGeometry(15, 0), std(0x8a6a44, { flatShading: true, roughness: 0.95 })); break;
    case 'ice': m = new THREE.Mesh(new THREE.OctahedronGeometry(9, 0), std(0xaef4ff, { emissive: 0x2fb8e0, emissiveIntensity: 0.6, transparent: true, opacity: 0.88, metalness: 0.1, roughness: 0.05 })); m.scale.set(2.4, 0.8, 0.8); break;
    case 'plasma': { m = new THREE.Group(); m.add(new THREE.Mesh(new THREE.SphereGeometry(7, 14, 10), basic(0xe8ffff))); const t = new THREE.Mesh(new THREE.TorusGeometry(11, 1.6, 6, 24), basic(0x3be3ff, { transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending })); t.name = 'ring'; m.add(t); break; }
    case 'canister': { m = new THREE.Group(); const b = new THREE.Mesh(new THREE.CylinderGeometry(6, 6, 24, 12), std(0xd9dde8, { metalness: 0.9, roughness: 0.25 })); b.rotation.z = PI / 2; m.add(b); for (const x of [-7, 7]) { const r = new THREE.Mesh(new THREE.TorusGeometry(6.4, 1.4, 6, 16), std(0xb04dff, { emissive: 0x9b30ff, emissiveIntensity: 1 })); r.rotation.y = PI / 2; r.position.x = x; m.add(r); } break; }
    case 'shell': { m = new THREE.Group(); const b = new THREE.Mesh(new THREE.CylinderGeometry(6, 6, 18, 12), std(0xc9a043, { metalness: 0.9, roughness: 0.3 })); b.rotation.z = PI / 2; m.add(b); const c = new THREE.Mesh(new THREE.ConeGeometry(6, 12, 12), std(0x6b6f78, { metalness: 0.8 })); c.rotation.z = -PI / 2; c.position.x = 15; m.add(c); break; }
    case 'missile': { m = new THREE.Group(); const b = new THREE.Mesh(new THREE.CylinderGeometry(4, 4, 24, 10), std(0xf2f2f2)); b.rotation.z = PI / 2; m.add(b); const c = new THREE.Mesh(new THREE.ConeGeometry(4, 10, 10), std(0xe0303a)); c.rotation.z = -PI / 2; c.position.x = 17; m.add(c); for (let i = 0; i < 4; i++) { const f = new THREE.Mesh(new THREE.BoxGeometry(7, 9, 0.8), std(0xe0303a)); f.position.x = -10; f.rotation.x = i * PI / 2; m.add(f); } break; }
    case 'bomb': { m = new THREE.Group(); m.add(new THREE.Mesh(new THREE.SphereGeometry(8, 14, 10), std(0x22242c, { metalness: 0.6, roughness: 0.35 }))); const f = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 6, 6), std(0xcaa24a)); f.position.y = 9; m.add(f); break; }
    case 'nuke': { m = new THREE.Group(); const b = new THREE.Mesh(new THREE.CylinderGeometry(10, 10, 34, 14), std(0xffd23a, { metalness: 0.5 })); b.rotation.z = PI / 2; m.add(b); for (let i = 0; i < 4; i++) { const f = new THREE.Mesh(new THREE.BoxGeometry(10, 14, 1.2), std(0x222222)); f.position.x = -18; f.rotation.x = i * PI / 2; m.add(f); } const s = new THREE.Mesh(new THREE.TorusGeometry(10.2, 1.5, 6, 20), std(0x222222)); s.rotation.y = PI / 2; m.add(s); break; }
    case 'marker': m = new THREE.Mesh(new THREE.OctahedronGeometry(8, 0), std(0xff3344, { emissive: 0xff0022, emissiveIntensity: 0.8 })); break;
    default: { m = new THREE.Group(); const c = new THREE.Color(col || '#ffb347'); m.add(new THREE.Mesh(new THREE.SphereGeometry(8, 14, 10), basic(0xffffff))); m.add(new THREE.Mesh(new THREE.SphereGeometry(13, 14, 10), basic(c, { transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending }))); }
  }
  T3.scene.add(m);
  return m;
}
function dispose3(o) { if (!o || !T3) return; T3.scene.remove(o); o.traverse(n => { if (n.geometry) n.geometry.dispose(); if (n.material) n.material.dispose(); }); }
function ring3(x, y, r, col, dur = 0.6, tilt = 1.25) {
  if (!T3) return;
  const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.07, 8, 48), basic(new THREE.Color(col), { transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending }));
  m.rotation.x = tilt; m.position.set(x, -y, 30); let t = 0;
  add3(m, dt => { t += dt; const k = t / dur; const s = r * (0.3 + 1.7 * Math.sqrt(k)); m.scale.set(s, s, s * 1.5); m.material.opacity = 0.9 * (1 - k); return k < 1; });
}
function debris3(x, y, n, col) {
  if (!T3) return;
  for (let i = 0; i < n; i++) {
    const s = fr(3, 8); const m = new THREE.Mesh(new THREE.BoxGeometry(s, s * fr(0.6, 1.4), s), std(col, { flatShading: true, roughness: 0.9 }));
    const p = { x, y, vx: fr(-260, 260), vy: fr(-480, -120), vz: fr(-150, 150), z: 0, rx: fr(-12, 12), ry: fr(-12, 12), t: 0 };
    m.position.set(x, -y, 0);
    add3(m, dt => { p.t += dt; p.vy += 900 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; m.position.set(p.x, -p.y, p.z); m.rotation.x += p.rx * dt; m.rotation.y += p.ry * dt; return p.t < 1.4 && !solid(p.x, p.y); });
  }
}

// ================= TERRAIN =================
let TC = null, TG = null, SOL = null, THEME = THEMES.jade, BGIMG = null, MINI_T = 0;
function solid(x, y) { x |= 0; y |= 0; if (x < 0 || x >= W || y < 0 || y >= H) return 0; return SOL[y * W + x]; }
function refreshSol(x0, y0, w, h) {
  x0 = Math.max(0, Math.floor(x0)); y0 = Math.max(0, Math.floor(y0));
  w = Math.min(W - x0, Math.ceil(w)); h = Math.min(H - y0, Math.ceil(h)); if (w <= 0 || h <= 0) return;
  const d = TG.getImageData(x0, y0, w, h).data;
  for (let j = 0; j < h; j++) { const o = (y0 + j) * W + x0; let k = j * w * 4 + 3; for (let i = 0; i < w; i++, k += 4) SOL[o + i] = d[k] > 110 ? 1 : 0; }
  MINI_T = 0;
}
function bandFrom(mask, col, dy) {
  const b = mk(W, H), g = b.getContext('2d');
  g.fillStyle = col; g.fillRect(0, 0, W, H);
  g.globalCompositeOperation = 'destination-in'; g.drawImage(mask, 0, 0);
  g.globalCompositeOperation = 'destination-out'; g.drawImage(mask, 0, dy);
  return b;
}
function genTerrain(th, seed) {
  reseed(seed); THEME = THEMES[th];
  const m = mk(W, H), g = m.getContext('2d'); g.fillStyle = '#fff';
  const p = [rr(0, 6), rr(0, 6), rr(0, 6), rr(-60, 150)];
  const base = H * 0.6;
  const hf = x => base + Math.sin(x * 0.0021 + p[0]) * 95 + Math.sin(x * 0.0057 + p[1]) * 45 + Math.sin(x * 0.013 + p[2]) * 14 - Math.exp(-(((x - W / 2) / 280) ** 2)) * p[3];
  g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 8) g.lineTo(x, hf(x)); g.lineTo(W, H); g.closePath(); g.fill();
  // buildings / structures (cannot be jumped onto — only reached from above)
  const blds = []; const nb = 4 + (rnd() * 3 | 0);
  for (let i = 0; i < nb; i++) {
    const w = rr(90, 170), x = 220 + (W - 440 - w) * (i + rr(0.15, 0.85)) / nb, hh = rr(110, 240);
    const top = Math.min(hf(x), hf(x + w), hf(x + w / 2)) - hh;
    g.fillRect(x, top, w, H - top);
    if (th === 'jade') { g.beginPath(); g.moveTo(x - 26, top + 2); g.lineTo(x + w + 26, top + 2); g.lineTo(x + w * 0.78, top - 26); g.lineTo(x + w * 0.22, top - 26); g.closePath(); g.fill(); }
    if (th === 'lava') { g.beginPath(); g.moveTo(x, top); g.lineTo(x + w / 2, top - 46); g.lineTo(x + w, top); g.fill(); }
    if (th === 'forest') { g.beginPath(); g.ellipse(x + w / 2, top, w * 0.75, 26, 0, PI, TAU); g.fill(); }
    blds.push({ x, top, w, gy: Math.max(hf(x), hf(x + w)) + 14 });
  }
  // floating islands
  const ni = 2 + (rnd() * 2 | 0);
  for (let i = 0; i < ni; i++) {
    const ix = rr(450, W - 450), iy = rr(H * 0.22, H * 0.4), rx = rr(90, 160), ry = rr(18, 28);
    g.beginPath(); g.ellipse(ix, iy, rx, ry, 0, 0, TAU); g.fill();
    g.beginPath(); g.moveTo(ix - rx * 0.8, iy); g.lineTo(ix - rx * 0.2, iy + ry * 3.4); g.lineTo(ix + rx * 0.3, iy + ry * 2.4); g.lineTo(ix + rx * 0.8, iy); g.fill();
  }
  // caves & a chasm
  g.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 4; i++) { const x = rr(300, W - 300); g.beginPath(); g.ellipse(x, hf(x) + rr(90, 200), rr(40, 90), rr(22, 40), rr(-0.4, 0.4), 0, TAU); g.fill(); }
  if (rnd() < 0.6) { const x = rr(W * 0.42, W * 0.58); g.beginPath(); g.moveTo(x - 45, 0); g.lineTo(x + 45, 0); g.lineTo(x + 25, H); g.lineTo(x - 25, H); g.fill(); }
  g.globalCompositeOperation = 'source-over';
  // ---- texture
  TC = mk(W, H); TG = TC.getContext('2d', { willReadFrequently: true });
  const gr = TG.createLinearGradient(0, H * 0.3, 0, H); gr.addColorStop(0, THEME.body[0]); gr.addColorStop(0.45, THEME.body[1]); gr.addColorStop(1, THEME.body[2]);
  TG.fillStyle = gr; TG.fillRect(0, 0, W, H);
  for (let i = 0; i < 3200; i++) { TG.fillStyle = rnd() < 0.5 ? 'rgba(0,0,0,.13)' : 'rgba(255,255,255,.07)'; const s = rr(2, 9); TG.beginPath(); TG.ellipse(rr(0, W), rr(0, H), s, s * rr(0.4, 0.9), rr(0, 3), 0, TAU); TG.fill(); }
  TG.strokeStyle = 'rgba(0,0,0,.14)'; TG.lineWidth = 3;
  for (let y = H * 0.4; y < H; y += rr(26, 50)) { TG.beginPath(); for (let x = 0; x <= W; x += 40) TG.lineTo(x, y + Math.sin(x * 0.01 + y) * 8); TG.stroke(); }
  drawBuildings(TG, blds, th);
  TG.globalCompositeOperation = 'destination-in'; TG.drawImage(m, 0, 0);
  TG.globalCompositeOperation = 'source-over';
  TG.drawImage(bandFrom(m, THEME.top, 12), 0, 0);
  TG.drawImage(bandFrom(m, THEME.top2, 3), 0, 0);
  // underside shading
  const ub = mk(W, H), ug = ub.getContext('2d'); ug.fillStyle = 'rgba(0,0,0,.45)'; ug.fillRect(0, 0, W, H); ug.globalCompositeOperation = 'destination-in'; ug.drawImage(m, 0, 0); ug.globalCompositeOperation = 'destination-out'; ug.drawImage(m, 0, -10);
  TG.drawImage(ub, 0, 0);
  SOL = new Uint8Array(W * H); refreshSol(0, 0, W, H);
}
function drawBuildings(g, blds, th) {
  for (const b of blds) {
    const { x, top, w } = b, hgt = b.gy - top;
    g.save();
    if (th === 'jade') {
      const wg = g.createLinearGradient(x, 0, x + w, 0); wg.addColorStop(0, '#c9bd9c'); wg.addColorStop(0.5, '#efe6cc'); wg.addColorStop(1, '#b8ab88');
      g.fillStyle = wg; g.fillRect(x, top, w, hgt);
      g.fillStyle = '#a3211b'; g.fillRect(x + 4, top + 6, 12, hgt); g.fillRect(x + w - 16, top + 6, 12, hgt);
      g.fillStyle = '#ffcf4a'; g.fillRect(x, top + 4, w, 6); g.fillRect(x, top + hgt * 0.5, w, 4);
      g.strokeStyle = '#7a3b1a'; g.lineWidth = 2; for (const wx of [x + w * 0.22, x + w * 0.62]) if (w > 110) { g.strokeRect(wx, top + 24, w * 0.16, 26); g.beginPath(); g.moveTo(wx + w * 0.08, top + 24); g.lineTo(wx + w * 0.08, top + 50); g.moveTo(wx, top + 37); g.lineTo(wx + w * 0.16, top + 37); g.stroke(); }
      g.fillStyle = '#1f8f6a'; g.beginPath(); g.moveTo(x - 26, top + 2); g.lineTo(x + w + 26, top + 2); g.lineTo(x + w * 0.78, top - 26); g.lineTo(x + w * 0.22, top - 26); g.fill();
      g.fillStyle = '#3a1a10'; g.fillRect(x + w / 2 - 14, top + 40, 28, 40);
    } else if (th === 'neon') {
      g.fillStyle = '#262c3d'; g.fillRect(x, top, w, hgt);
      for (let y = top + 12; y < top + hgt - 14; y += 22) for (let xx = x + 10; xx < x + w - 14; xx += 20) { g.fillStyle = rnd() < 0.4 ? (rnd() < 0.5 ? '#3be3ff' : '#ff4fd8') : '#11141d'; g.fillRect(xx, y, 11, 12); }
      g.fillStyle = '#3be3ff'; g.fillRect(x, top, w, 4);
    } else if (th === 'forest') {
      g.fillStyle = '#5a3d2a'; g.fillRect(x, top, w, hgt);
      g.strokeStyle = '#3a2618'; g.lineWidth = 4; for (let xx = x + 10; xx < x + w; xx += 18) { g.beginPath(); g.moveTo(xx, top); g.bezierCurveTo(xx + 8, top + 80, xx - 8, top + 160, xx + 4, top + 300); g.stroke(); }
      g.fillStyle = '#7d4fd1'; g.beginPath(); g.ellipse(x + w / 2, top, w * 0.75, 26, 0, PI, TAU); g.fill();
      g.fillStyle = '#8ffff0'; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(x + rr(10, w - 10), top + rr(20, 140), 4, 0, TAU); g.fill(); }
    } else {
      g.fillStyle = '#2a1715'; g.fillRect(x, top, w, hgt);
      g.strokeStyle = '#15090a'; g.lineWidth = 3; for (let y = top; y < top + hgt; y += 18) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y); g.stroke(); }
      g.strokeStyle = '#ff6a1a'; g.lineWidth = 2; for (let i = 0; i < 4; i++) { let xx = x + rr(10, w - 10), y = top + rr(10, 60); g.beginPath(); g.moveTo(xx, y); for (let k = 0; k < 6; k++) { xx += rr(-12, 12); y += rr(14, 30); g.lineTo(xx, y); } g.stroke(); }
      g.fillStyle = '#3a1d18'; g.beginPath(); g.moveTo(x, top); g.lineTo(x + w / 2, top - 46); g.lineTo(x + w, top); g.fill();
    }
    g.restore();
  }
}
function carve(x, y, r) {
  if (r <= 0) return;
  TG.save(); TG.globalCompositeOperation = 'destination-out'; TG.globalAlpha = 1; TG.fillStyle = '#000'; TG.beginPath(); TG.arc(x, y, r, 0, TAU); TG.fill();
  TG.globalCompositeOperation = 'source-atop'; const gr = TG.createRadialGradient(x, y, r * 0.98, x, y, r * 1.32);
  gr.addColorStop(0, 'rgba(18,8,4,.95)'); gr.addColorStop(0.35, 'rgba(35,18,8,.7)'); gr.addColorStop(1, 'rgba(25,12,6,0)'); TG.fillStyle = gr; TG.beginPath(); TG.arc(x, y, r * 1.35, 0, TAU); TG.fill();
  TG.strokeStyle = 'rgba(255,170,80,.55)'; TG.lineWidth = 2.5; TG.beginPath(); TG.arc(x, y, r + 1.5, 0, TAU); TG.stroke(); TG.restore();
  refreshSol(x - r - 2, y - r - 2, r * 2 + 4, r * 2 + 4);
  if (B) B.ops.push([Math.round(x), Math.round(y), Math.round(r)]);
}
function addRock(pts) {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  TG.save(); TG.beginPath(); pts.forEach(([x, y], i) => { i ? TG.lineTo(x, y) : TG.moveTo(x, y); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }); TG.closePath();
  const gr = TG.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, '#d8c39a'); gr.addColorStop(1, THEME.body[1]); TG.fillStyle = gr; TG.fill();
  TG.strokeStyle = 'rgba(0,0,0,.35)'; TG.lineWidth = 2; TG.stroke(); TG.restore();
  refreshSol(x0 - 2, y0 - 2, x1 - x0 + 4, y1 - y0 + 4);
}
function surfaceAt(x, y0 = 0) { for (let y = Math.max(0, y0 | 0); y < H; y++) if (solid(x, y)) return y; return H + 100; }

// ================= PARTICLES (2D) =================
const P = []; const glowC = {};
function glowSpr(col) {
  if (glowC[col]) return glowC[col];
  const c = mk(64, 64), g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, '#fff'); gr.addColorStop(0.2, col); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  return (glowC[col] = c);
}
function part(o) { if (P.length > 1100) P.shift(); o.l = o.ml = o.l || 0.6; P.push(Object.assign({ vx: 0, vy: 0, g: 0, drag: 0, s: 10, s2: 10, k: 'g', c: '#fff' }, o, { l: o.l, ml: o.l })); }
function txt(x, y, s, c = '#fff', size = 22) { part({ k: 't', x, y, vy: -60, l: 1.2, s: size, c, str: String(s) }); }
function fxBoom(x, y, r, col = '#ffb347') {
  part({ x, y, k: 'g', c: col, s: r * 1.2, s2: r * 2.6, l: 0.35 });
  part({ x, y, k: 'g', c: '#ffffff', s: r * 0.8, s2: r * 0.2, l: 0.2 });
  const n = 14 + r / 3;
  for (let i = 0; i < n; i++) { const a = fr(0, TAU), sp = fr(120, 420) * (0.6 + r / 120); part({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 120, g: 500, drag: 1.5, k: 'g', c: col, s: fr(4, 9), s2: 1, l: fr(0.4, 0.9) }); }
  for (let i = 0; i < 6 + r / 12; i++) part({ x: x + fr(-r, r) * 0.5, y: y + fr(-r, r) * 0.4, vx: fr(-50, 50), vy: fr(-90, -30), k: 'm', c: 'rgba(40,32,30,', s: r * 0.35, s2: r * 0.9, l: fr(0.9, 1.6) });
  ring3(x, y, r, col); debris3(x, y, Math.min(14, 4 + r / 10 | 0), THEME.deb); blast3(x, y, r, col);
  cam.shake = Math.max(cam.shake, r / 9);
  sfx('boom', r / 80);
}
function trail(p) {
  const v = p.vis;
  if (v === 'meteor' || v === 'nuke') { part({ x: p.x, y: p.y, vx: fr(-20, 20), vy: fr(-20, 20), k: 'g', c: '#ff6a1a', s: 14, s2: 2, l: 0.45 }); if (Math.random() < 0.5) part({ x: p.x, y: p.y, k: 'm', c: 'rgba(60,50,48,', s: 8, s2: 22, l: 0.9 }); }
  else if (v === 'sword' || v === 'bigsword') part({ x: p.x, y: p.y, k: 'g', c: v === 'bigsword' ? '#ffcf4a' : '#7fe8ff', s: v === 'bigsword' ? 18 : 9, s2: 1, l: 0.35 });
  else if (v === 'ice') part({ x: p.x + fr(-4, 4), y: p.y + fr(-4, 4), k: 'g', c: '#aef4ff', s: 5, s2: 1, l: 0.5, vy: 30 });
  else if (v === 'plasma') part({ x: p.x, y: p.y, k: 'g', c: '#3be3ff', s: 10, s2: 1, l: 0.3 });
  else if (v === 'missile') { part({ x: p.x, y: p.y, k: 'g', c: '#ffae3a', s: 7, s2: 1, l: 0.2 }); if (Math.random() < 0.6) part({ x: p.x, y: p.y, k: 'm', c: 'rgba(220,220,220,', s: 4, s2: 12, l: 0.8 }); }
  else if (v === 'canister') part({ x: p.x, y: p.y, k: 'g', c: '#b04dff', s: 7, s2: 1, l: 0.3 });
  else if (v === 'shell' || v === 'rock') { if (Math.random() < 0.5) part({ x: p.x, y: p.y, k: 'm', c: 'rgba(120,110,100,', s: 4, s2: 10, l: 0.6 }); }
  else if (v === 'bomb') part({ x: p.x, y: p.y - 8, k: 'g', c: '#ffd24a', s: 4, s2: 1, l: 0.2 });
  else if (v === 'marker') part({ x: p.x, y: p.y, k: 'g', c: '#ff3344', s: 8, s2: 1, l: 0.3 });
  else part({ x: p.x, y: p.y, k: 'g', c: p.col || '#ffb347', s: 10, s2: 1, l: 0.35 });
}
function bolt(x1, y1, x2, y2, col = '#bff4ff', w = 3) {
  const pts = []; const n = 12; for (let i = 0; i <= n; i++) { const t = i / n; pts.push([x1 + (x2 - x1) * t + (i && i < n ? fr(-18, 18) : 0), y1 + (y2 - y1) * t + (i && i < n ? fr(-8, 8) : 0)]); }
  part({ k: 'b', pts, c: col, w, l: 0.35, x: x1, y: y1 }); sfx('zap');
}

// ================= UNITS =================
let U = [], uidc = 0;
function mkUnit(o) { return Object.assign({ id: uidc++, x: 0, y: -100, vy: 0, hp: 100, max: 100, team: 0, kind: 'hero', face: 1, ang: 45, fuel: 100, delay: 0, burn: 0, burnD: 0, frozen: 0, sealed: 0, ss: 0, dead: false, atk: 1, def: 0, ctrl: 'ai', r: 28, h: 90, tilt: 0, hit: 0, bob: Math.random() * 6, angMin: -10, angMax: 90, lastPow: -1, lastAng: null, sk: 0, walk: 0, air: true }, o); }
function heroUnit(key, team, lv, ctrl) {
  const a = clamp(lv?.a | 0, 0, 10), w = clamp(lv?.w | 0, 0, 10), hp = Math.round(1000 * (1 + 0.09 * a));
  return mkUnit({ kind: 'hero', key, img: key, name: HEROES[key].name, team, hp, max: hp, atk: 1 + 0.09 * w, def: Math.min(0.32, 0.03 * a), h: 104, r: 32, skills: HEROES[key].skills.slice(), ctrl });
}
function minionUnit(f, team, ctrl, hpMul, atk, def) {
  const hp = Math.round(450 * hpMul);
  return mkUnit({ kind: 'minion', key: f, img: MINION[f].img, name: MINION[f].name, team, hp, max: hp, atk, def, h: 68, r: 22, skills: MINION[f].sk.slice(), ctrl, angMin: 5, angMax: 85 });
}
function bossUnit(b, team, hpMul, atk) {
  const D = BOSSES[b], hp = Math.round(D.hp * hpMul);
  return mkUnit({ kind: 'boss', key: b, img: D.img, name: D.name, team, hp, max: hp, atk, def: 0.12, h: D.h, r: D.h * 0.32, skills: D.sk.slice(), ctrl: 'ai', angMin: 5, angMax: 88 });
}
const ucy = u => u.y - u.h * 0.45;
function muzzle(u, face, ang) { const a = ang * PI / 180, d = u.r + 14; return { x: u.x + face * Math.cos(a) * d, y: ucy(u) - Math.sin(a) * d }; }
const speedOf = p => 150 + p * 10;
const isLocal = u => u.ctrl !== 'remote';
function dmgUnit(u, d, src, label) {
  if (u.dead) return 0;
  d = Math.max(1, Math.round(d * (1 - u.def)));
  u.hp -= d; u.hit = 0.35;
  if (B && B.phase === 'fire' && src && src.owner) { if (src.owner.team !== u.team) B.turnDmg = (B.turnDmg || 0) + d; else B.turnFF = (B.turnFF || 0) + d; }
  txt(u.x + fr(-10, 10), ucy(u) - u.h * 0.4, label ? label + ' ' + d : d, u.team === 0 ? '#ff8fa0' : '#ffe27a', d > 250 ? 30 : 22);
  if (src && src.owner && src.owner.team !== u.team && !src.owner.dead) src.owner.ss = Math.min(100, src.owner.ss + d / 7);
  if (B) B.dmgLog[src && src.owner ? src.owner.team : 2] += d;
  if (u.hp <= 0) killUnit(u, src);
  return d;
}
function killUnit(u, src) {
  if (u.dead) return; u.dead = true; u.hp = 0;
  if (B && B.phase === 'fire' && (!B.active || u.team !== B.active.team)) B.turnKO = (B.turnKO || 0) + 1;
  fxBoom(u.x, ucy(u), u.kind === 'boss' ? 110 : 60, '#ff8a3a');
  txt(u.x, ucy(u) - 60, 'K.O.', '#fff', 30);
  if (B && B.mode === 'camp' && u.team === 1) { const g = u.kind === 'boss' ? 150 : 25; B.goldEarned += g; txt(u.x, ucy(u) - 90, '+' + g + ' G', '#ffc94a', 22); sfx('coin'); }
}
function stepUnits(dt) {
  for (const u of U) {
    if (u.dead) continue;
    u.hit = Math.max(0, u.hit - dt);
    // embedded? push up
    let k = 0; while (solid(u.x, u.y - 1) && k < 140) { u.y--; k++; }
    const grounded = solid(u.x, u.y) || solid(u.x - 7, u.y) || solid(u.x + 7, u.y);
    if (!grounded) { u.vy += G * 1.4 * dt; let dy = u.vy * dt; while (dy > 0) { if (solid(u.x, u.y + 1)) { u.y += 1; u.vy = 0; break; } u.y += Math.min(1, dy); dy -= 1; } if (u.vy < 0) u.y += u.vy * dt; u.air = true; }
    else { if (u.vy > 0) u.vy = 0; if (u.vy < 0) u.y += u.vy * dt, u.vy += G * dt; u.air = false; }
    if (u.y > H + 30) { killUnit(u); txt(u.x, H - 80, 'Fell!', '#fff', 26); }
    // tilt from ground
    if (!u.air) { const a = surfaceAt(u.x - 14, u.y - 30), b = surfaceAt(u.x + 14, u.y - 30); const t = clamp(Math.atan2(b - a, 28), -0.45, 0.45); u.tilt += (t - u.tilt) * Math.min(1, dt * 10); }
    if (u.burn > 0 && Math.random() < 0.25) part({ x: u.x + fr(-15, 15), y: ucy(u) + fr(-10, 20), vy: -70, k: 'g', c: '#ff7a2a', s: 8, s2: 1, l: 0.5 });
  }
}
function tryStep(u, dir) {
  const nx = u.x + dir; if (nx < 12 || nx > W - 12) return false;
  let ny = u.y, k = 0; while (solid(nx, ny - 1) && k <= CLIMB) { ny--; k++; }
  if (k > CLIMB) return false;
  if (solid(nx, ny - u.h * 0.55)) return false;
  u.x = nx; u.y = ny; return true;
}
function walk(u, dir, dt) {
  if (u.dead || u.air) return false;
  u.face = dir;
  if (u.fuel <= 0) return false;
  let moved = 0; const px = 62 * dt * (u.kind === 'boss' ? 0.7 : 1);
  u.walkAcc = (u.walkAcc || 0) + px;
  while (u.walkAcc >= 1) { u.walkAcc -= 1; if (!tryStep(u, dir)) { u.walkAcc = 0; break; } moved++; u.fuel = Math.max(0, u.fuel - FUEL_PX); if (u.fuel <= 0) break; }
  if (moved) { u.walk = 0.2; if (Math.random() < 0.3) part({ x: u.x - dir * 18, y: u.y - 4, vx: -dir * 30, vy: -20, k: 'm', c: 'rgba(150,130,110,', s: 4, s2: 10, l: 0.5 }); netMove(u); }
  return moved > 0;
}

// ================= BATTLE STATE =================
let B = null;
function newBattle(cfg) {
  clearWorld();
  B = Object.assign({ projs: [], tasks: [], zones: [], walkers: [], ops: [], t: 0, turnNo: 0, phase: 'intro', phaseT: 0, active: null, wind: 0, quiet: 0, charging: false, pow: 0, timer: TURN_TIME, turnT: 0, usedDelay: 100, goldEarned: 0, dmgLog: [0, 0, 0], ai: null, pendingSnap: null, over: false }, cfg);
  return B;
}
function clearWorld() {
  if (aura) { dispose3(aura.m); aura = null; }
  for (const u of U) disposeChar(u);
  P.length = 0; U = []; uidc = 0;
  for (const e of fx3) dispose3(e.o); fx3.length = 0;
  if (B) for (const p of B.projs) dispose3(p.mesh);
}
function later(t, fn) { B.tasks.push({ t: B.t + t, fn }); }
function spawnLine(units, x0, x1) {
  const n = units.length;
  units.forEach((u, i) => {
    let x = n === 1 ? (x0 + x1) / 2 : x0 + (x1 - x0) * (i / (n - 1)); x += rr(-30, 30);
    for (let tries = 0; tries < 30; tries++) { const s = surfaceAt(x); if (s < H - 40) break; x += 37; }
    u.x = clamp(x, 40, W - 40); u.y = -80 - i * 40; u.vy = 0;
  });
}
function startCampaign(si) {
  const st = STAGES[si]; const diff = si + 1 + save.tier * 3;
  const seed = (Math.random() * 1e9) | 0;
  newBattle({ mode: 'camp', si, st, diff, seed, queue: [], round: 0 });
  genTerrain(st.th, seed); BGIMG = IMG['bg' + st.bg];
  const hk = save.hero;
  const hero = heroUnit(hk, 0, save.up[hk], 'me');
  const aAtk = 0.7 * (1 + 0.1 * save.mAtk), aDef = Math.min(0.3, 0.03 * save.mDef);
  const allies = [minionUnit(hk, 0, 'ai', 1 + 0.08 * save.mDef, aAtk, aDef), minionUnit(hk, 0, 'ai', 1 + 0.08 * save.mDef, aAtk, aDef)];
  const hpMul = 1 + 0.16 * (diff - 1), dm = 0.62 * (1 + 0.11 * (diff - 1));
  const foes = st.foes.map(f => minionUnit(f, 1, 'ai', hpMul, dm, Math.min(0.25, 0.02 * diff)));
  if (st.boss) foes.push(bossUnit(st.boss, 1, 1 + 0.15 * save.tier, 0.75 * (1 + 0.08 * (diff - 1))));
  reseed(seed + 1);
  spawnLine([allies[0], hero, allies[1]], 160, 640);
  spawnLine(foes, 1880, W - 160);
  U.push(hero, ...allies, ...foes);
  U.forEach(u => { u.face = u.team === 0 ? 1 : -1; u.delay = (u.kind === 'hero' ? 0 : rr(20, 90)) | 0; u.ang = u.kind === 'hero' ? 45 : 50; });
  B.hero = hero; B.wind = rndWind(); B.me = 0;
  enterBattle(`Stage ${si + 1}${save.tier ? ' · Ascension ' + save.tier : ''}`, st.n);
}
function rndWind() { const m = B && B.mode === 'camp' ? Math.min(14, 6 + B.diff) : 12; return Math.round(fr(-m, m)); }
function enterBattle(t1, t2) {
  scr.style.backgroundImage = ''; showScreen(''); $('#hud').hidden = false; resize();
  const me = U.find(u => u.ctrl === 'me') || U[0];
  cam.x = cam.tx = clamp(me.x - vw / 2, 0, Math.max(0, W - vw)); cam.y = cam.ty = H * 0.55 - vh / 2;
  B.phase = 'intro'; B.phaseT = 0; banner(t2, t1, 2.2);
  buildSkillBar(); updateOrder();
  if (B.mode === 'camp' && !save.tut) { tip('◀ ▶ move (uses fuel) · ▲ ▼ aim · hold FIRE and release to shoot · watch the wind', 7); save.tut = 1; persist(); }
}

// ================= TURNS =================
function nextTurn() {
  if (checkEnd()) return;
  let u = null;
  for (let guard = 0; guard < 3 && !u; guard++) {
    if (!B.queue || !B.queue.length) buildRound();
    while (B.queue.length) { const c = U[B.queue.shift()]; if (c && !c.dead) { u = c; break; } }
  }
  if (!u) return;
  B.active = u;
  B.turnNo++; B.ops = []; B.focus = null; B.turnT = 0; B.timer = TURN_TIME; B.charging = false; B.pow = 0; B.usedDelay = 100; B.fired = false; B.ai = null; B.pendingFire = null;
  u.fuel = 100;
  if (u.kind !== 'minion') u.ss = Math.min(100, u.ss + 18);
  if (u.sealed) { u.sealed = 0; txt(u.x, ucy(u) - 70, 'SEALED · TURN LOST', '#ffcf4a', 22); updateOrder(); B.phase = 'skip'; B.phaseT = 0; return; }
  if (u.frozen) { u.frozen = 0; u.fuel = 0; txt(u.x, ucy(u) - 70, 'FROZEN', '#aef4ff', 22); }
  if (u.burn > 0) { u.burn--; dmgUnit(u, u.burnD, null, 'Burn'); }
  if (!u.sk || !u.skills[u.sk] || (SK[u.skills[u.sk]].ss && u.ss < 100)) u.sk = 0;
  updateOrder(); buildSkillBar();
  if (u.dead) { B.phase = 'skip'; B.phaseT = 0; return; }
  const mine = u.ctrl === 'me';
  banner(mine ? 'YOUR TURN' : u.name, mine ? HEROES[u.key]?.cn || '' : (u.team === (B.myTeam ?? 0) ? 'Ally' : 'Enemy'), 1.1);
  cam.hold = 0;
  B.phase = u.ctrl === 'remote' ? 'remote' : 'aim'; B.phaseT = 0;
  if (u.ctrl === 'ai') B.ai = { u, st: 0, t: 0 };
}
function checkEnd() {
  if (B.over) return true;
  const myTeam = B.myTeam ?? 0;
  const alive = t => U.some(u => u.team === t && !u.dead);
  const heroDead = t => U.some(u => u.team === t && u.kind === 'hero' && u.dead);
  let res = null;
  if (B.mode === 'camp') { if (B.hero.dead) res = 'lose'; else if (!alive(1)) res = 'win'; }
  else { const a = !alive(0) || heroDead(0), b = !alive(1) || heroDead(1); if (a || b) res = (a && b) ? 'draw' : ((myTeam === 0 ? b : a) ? 'win' : 'lose'); }
  if (!res) return false;
  B.over = true; B.phase = 'over';
  setTimeout(() => endBattle(res), 1600);
  return true;
}
function endTurn() {
  const u = B.active;
  // zone ticks
  for (const z of B.zones) {
    for (const v of U) if (!v.dead && Math.hypot(v.x - z.x, ucy(v) - z.y) < z.r + v.r) { dmgUnit(v, z.dmg, { owner: z.owner }, z.type === 'fire' ? 'Fire' : z.type === 'rift' ? 'Rift' : 'Void'); if (z.type === 'fire') { v.burn = Math.max(v.burn, 1); v.burnD = Math.max(v.burnD, 25); } }
    if (z.type === 'rift') { carve(z.x + rr(-z.r, z.r) * 0.6, z.y + rr(-z.r, z.r) * 0.4, 16); fxBoom(z.x, z.y, 30, '#b04dff'); }
    z.turns--;
  }
  B.zones = B.zones.filter(z => z.turns > 0);
  if (u && !u.dead) u.delay += B.usedDelay + Math.round(B.turnT * 6);
  const mn = Math.min(...U.filter(v => !v.dead).map(v => v.delay)); U.forEach(v => v.delay -= isFinite(mn) ? mn : 0);
  if (B.mode === 'online') {
    if (u && isLocal(u)) { B.wind = rndWind(); netSnap(); nextTurn(); }
    else { if (B.pendingSnap && B.pendingSnap.n === B.turnNo) { applySnap(B.pendingSnap); nextTurn(); } else { B.phase = 'waitsnap'; B.phaseT = 0; } }
  } else { B.wind = rndWind(); nextTurn(); }
}

// ================= FIRING =================
function doFire(u, sid, ang, pow) {
  B.fired = true; B.charging = false; B.phase = 'fire'; B.quiet = 0; B.turnDmg = 0; B.turnKO = 0; B.turnFF = 0; B.focus = null; B.lastSid = sid;
  if (!sid) { B.usedDelay = 100; txt(u.x, ucy(u) - 60, 'PASS', '#fff', 22); return; }
  const sk = SK[sid]; B.usedDelay = sk.delay;
  u.lastPow = pow; u.lastAng = ang;
  if (sk.ss) u.ss = 0;
  const lead = sk.ss ? 1.0 : 0;
  if (sk.ss) { cutIn(u, sk); castCircle(u, 1.8, 2.2); part({ x: u.x, y: ucy(u), k: 'g', c: '#e07bff', s: 40, s2: 160, l: 0.5 }); ring3(u.x, ucy(u), 70, '#e07bff', 0.7, 1.3); cam.shake = Math.max(cam.shake, 4); }
  else { castCircle(u, 1, 1.0); txt(u.x, ucy(u) - u.h * 0.75, sk.n, '#ffffff', 16); }
  const shots = sk.shots || 1;
  for (let i = 0; i < shots; i++) later(lead + i * 0.42, () => launch(u, sk, ang, pow));
}
function launch(u, sk, ang, pow) {
  if (u.dead) return;
  u.kickT = time;
  sfx('shoot');
  if (sk.laser) { const m = muzzle(u, u.face, ang); chargeOrb(m.x, m.y, '#ff3b6b', 0.35); later(0.35, () => { if (!u.dead) laser(u, sk, ang); }); return; }
  muzzleFX(u, ang, sk);
  const spreads = sk.spread || [0];
  for (const s of spreads) {
    const a = (ang + s) * PI / 180, sp = speedOf(pow), m = muzzle(u, u.face, ang + s);
    addProj({ x: m.x, y: m.y, vx: Math.cos(a) * sp * u.face, vy: -Math.sin(a) * sp, owner: u, team: u.team, sk, vis: sk.vis, col: sk.col, dmg: sk.dmg * u.atk, r: sk.r * (sk.small ? 0.9 : 1), impact: sk.impact, burn: sk.burn, freeze: sk.freeze, split: sk.split, homing: sk.homing });
  }
  part({ x: muzzle(u, u.face, ang).x, y: muzzle(u, u.face, ang).y, k: 'g', c: '#fff2c0', s: 26, s2: 4, l: 0.18 });
}
function addProj(o) {
  const p = Object.assign({ t: 0, gK: 1, wK: 1, alive: true }, o);
  p.mesh = mkProjMesh(p.vis, p.col);
  if (p.mesh && p.vis === 'bigsword') p.mesh.scale.multiplyScalar(1);
  B.projs.push(p); return p;
}
function nearestFoe(x, y, team, maxD = 1e9, skip) {
  let best = null, bd = maxD;
  for (const u of U) if (!u.dead && u.team !== team && (!skip || !skip.has(u))) { const d = Math.hypot(u.x - x, ucy(u) - y); if (d < bd) { bd = d; best = u; } }
  return best;
}
function stepProj(p, dt) {
  p.t += dt;
  if (p.homing && p.vy > 0) {
    const tg = nearestFoe(p.x, p.y, p.team, 520);
    if (tg) { const a = Math.atan2(ucy(tg) - p.y, tg.x - p.x), sp = Math.hypot(p.vx, p.vy) + G * dt * 0.4, cur = Math.atan2(p.vy, p.vx); let d = a - cur; while (d > PI) d -= TAU; while (d < -PI) d += TAU; const na = cur + clamp(d, -2.4 * dt, 2.4 * dt); p.vx = Math.cos(na) * sp; p.vy = Math.sin(na) * sp; }
    else { p.vx += B.wind * WINDK * p.wK * dt; p.vy += G * p.gK * dt; }
  } else { p.vx += B.wind * WINDK * p.wK * dt; p.vy += G * p.gK * dt; }
  p.x += p.vx * dt; p.y += p.vy * dt;
  if (p.split && p.vy > 0) {
    p.alive = false;
    for (let i = 0; i < p.split.n; i++) addProj({ x: p.x, y: p.y, vx: p.vx + (i - (p.split.n - 1) / 2) * p.split.sp, vy: p.vy * 0.3 + rr(-20, 20), owner: p.owner, team: p.team, sk: p.sk, vis: p.vis, dmg: p.dmg, r: p.r, burn: p.burn, t: 0.5 });
    part({ x: p.x, y: p.y, k: 'g', c: '#bff4ff', s: 20, s2: 60, l: 0.3 });
    return;
  }
  if (p.x < -300 || p.x > W + 300 || p.y > H + 60) { p.alive = false; return; }
  if (p.y > 0) {
    if (p.t > 0.12) for (const u of U) { if (u.dead || (u === p.owner && p.t < 0.45)) continue; const dx = p.x - u.x, dy = p.y - ucy(u); if (dx * dx + dy * dy < u.r * u.r) { p.hitU = u; impact(p); return; } }
    if (solid(p.x, p.y)) { impact(p); return; }
  }
  trail(p);
}
function impact(p) {
  p.alive = false; const x = p.x, y = p.y; B.focus = { x, y, t: 1.4 };
  switch (p.impact) {
    case 'pillar': explode(x, y, p.r * 0.6, p.dmg * 0.35, p); later(0.25, () => pillar(x, y, p)); break;
    case 'pagoda': pagoda(x, y, p); break;
    case 'chain': chain(x, y, p); break;
    case 'spike': spikes(x, y, p); break;
    case 'storm': storm(x, y, p); break;
    case 'rift': explode(x, y, p.r, p.dmg, p, { col: '#b04dff' }); B.zones.push({ x, y, r: p.sk.riftR || 78, turns: p.sk.riftT || 3, dmg: (p.sk.riftD || 80) * p.owner.atk, type: 'rift', owner: p.owner, pts: crackPts(x, y) }); break;
    case 'spider': explode(x, y, 22, 30, p, { col: '#b04dff' }); B.walkers.push({ type: 'spider', x, y: surfaceAt(x, y - 30), owner: p.owner, team: p.team, dmg: p.dmg, r: p.r, t: 0, dist: 0 }); break;
    case 'blackhole': blackhole(x, y, p); break;
    case 'cluster': explode(x, y, p.r, p.dmg, p); for (let i = 0; i < (p.sk.clusterN || 6); i++) addProj({ x, y: y - 14, vx: rr(-240, 240), vy: rr(-420, -220), owner: p.owner, team: p.team, sk: p.sk, vis: 'bomb', dmg: (p.sk.clusterD || 70) * p.owner.atk, r: 30, t: 0.5 }); break;
    case 'drone': fxBoom(x, y, 18, '#ff3344'); drone(x, y, p); break;
    case 'napalm': explode(x, y, p.r, p.dmg, p, { burn: p.burn, col: '#ffb02e' }); mushroom(x, y); B.zones.push({ x, y: y - 10, r: 140, turns: 3, dmg: 45 * p.owner.atk, type: 'fire', owner: p.owner }); break;
    default: explode(x, y, p.r, p.dmg, p, { burn: p.burn, freeze: p.freeze, col: p.vis === 'ice' ? '#aef4ff' : p.vis === 'plasma' ? '#3be3ff' : p.vis === 'sword' ? '#9ff0ff' : p.col });
  }
}
function explode(x, y, r, dmg, src, o = {}) {
  const hu = src && src.hitU;
  const cr = Math.min(r * 1.5, r + 50) * (o.dig ?? 1);
  if (hu) { carve(hu.x, hu.y + cr * 0.25, cr); dmg *= 1.15; txt(x, y - 70, 'DIRECT HIT', '#fff27a', 20); }
  else carve(x, y + cr * 0.15, cr);
  for (const u of U) {
    if (u.dead) continue; const d = Math.hypot(u.x - x, ucy(u) - y), R = r + u.r;
    if (d < R) {
      dmgUnit(u, dmg * (1 - 0.55 * d / R), src);
      if (!u.dead && o.burn) { u.burn = Math.max(u.burn, o.burn[0]); u.burnD = Math.max(u.burnD, Math.round(o.burn[1] * (src.owner?.atk || 1))); txt(u.x, ucy(u) - 90, 'BURN', '#ff9a3a', 18); }
      if (!u.dead && o.freeze) { u.frozen = 1; txt(u.x, ucy(u) - 90, 'FREEZE', '#aef4ff', 18); }
      if (!u.dead && o.seal) { u.sealed = 1; txt(u.x, ucy(u) - 90, 'SEALED', '#ffcf4a', 20); }
      if (o.knock) u.vy = -o.knock;
      if (!u.dead && r >= 55 && !o.knock) { const dir = Math.sign(u.x - x) || 1; for (let k = 0; k < Math.round(16 * (1 - d / R)); k++) if (!tryStepFree(u, dir)) break; }
    }
  }
  fxBoom(x, y, r, o.col || '#ffb347');
  const vis = src && src.vis;
  const el3 = o.freeze || vis === 'ice' ? 'ice' : (o.burn || vis === 'meteor' || vis === 'nuke' || (src && src.col === '#ff7a2a')) ? 'fire' : vis === 'plasma' || vis === 'canister' ? 'plasma' : vis === 'sword' || vis === 'bigsword' ? 'sword' : vis === 'rock' ? 'rock' : null;
  if (el3) element3(el3, x, y, r);
}
function pillar(x, y, p) {
  giantSword(x, surfaceAt(x));
  part({ k: 'P', x, y: surfaceAt(x) , w: 70, c: '#ffd86b', l: 0.9 });
  ring3(x, y, 60, '#ffd86b', 0.8, 1.45);
  const top = surfaceAt(x);
  for (let k = 0; k < 7; k++) carve(x + rr(-6, 6), top + k * 20, 30);
  for (const u of U) if (!u.dead && Math.abs(u.x - x) < 50 + u.r * 0.5) dmgUnit(u, p.dmg, p);
  cam.shake = 10; sfx('zap'); sfx('boom', 1);
}
function pagoda(x, y, p) {
  const gy = y; let e = null;
  if (T3) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), basic(0xffffff, { map: circleTex('#ffcf4a', 'X'), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); m.rotation.x = -1.22; m.position.set(x, -(gy - 3), 15); let t = 0; add3(m, dt => { t += dt; const s = 260 * Math.min(1, t / 0.3); m.scale.set(s, s, s); m.rotation.z += dt * 2; m.material.opacity = t > 1.6 ? Math.max(0, 1 - (t - 1.6) / 0.5) : 1; return t < 2.1; }); }
  if (T3) { const m = mkPagoda(); m.position.set(x, -(gy - 700), 40); m.scale.setScalar(1.3); let t = 0, landed = false; e = add3(m, dt => { t += dt; if (t < 0.55) { const k = t / 0.55; m.position.y = -(gy - 700 + 700 * k * k); m.rotation.y += dt * 6; } else { if (!landed) landed = true; m.rotation.y += dt * 0.8; if (t > 2.2) { m.position.y -= dt * 160; m.traverse(n => { if (n.material) { n.material.transparent = true; n.material.opacity = Math.max(0, 1 - (t - 2.2)); } }); } } return t < 3.2; }); }
  else part({ k: 'g', x, y: gy - 120, c: '#ffcf4a', s: 30, s2: 120, l: 0.6 });
  later(0.55, () => { explode(x, gy, p.r, p.dmg, p, { seal: 1, col: '#ffcf4a' }); ring3(x, gy, 140, '#ffe9a0', 0.9, 1.4); for (let i = 0; i < 10; i++) part({ x: x + fr(-80, 80), y: gy, vy: fr(-260, -120), k: 'g', c: '#ffe08a', s: 10, s2: 2, l: 1 }); });
}
function chain(x, y, p) {
  thunderCloud(x, y);
  bolt(x, y - 700, x, y, '#dff8ff', 5); part({ k: 'g', x, y, c: '#8fe8ff', s: 30, s2: 90, l: 0.3 });
  explode(x, y, p.r, p.dmg, p, { col: '#8fe8ff' });
  const hit = new Set(U.filter(u => u.dead || Math.hypot(u.x - x, ucy(u) - y) < p.r + u.r)); let px = x, py = y;
  for (let i = 0; i < (p.sk.chainN || 2); i++) {
    later(0.22 * (i + 1), () => { const t = nearestFoe(px, py, p.team, 450, hit); if (!t) return; hit.add(t); bolt(px, py, t.x, ucy(t), '#bff4ff', 3); dmgUnit(t, p.dmg * 0.6, p, 'Chain'); px = t.x; py = ucy(t); part({ k: 'g', x: px, y: py, c: '#8fe8ff', s: 20, s2: 60, l: 0.3 }); });
  }
}
function spikes(x, y, p) {
  explode(x, y, p.r * 0.7, p.dmg, p, { knock: 430, col: '#d8c39a' });
  rockCones(x, surfaceAt(x, y - 120), p.sk.spikeN || 5);
  later(0.08, () => {
    const sn = p.sk.spikeN || 5, half = (sn - 1) / 2;
    for (let i = -half; i <= half; i++) {
      const sx = x + i * 30, gy = surfaceAt(sx, y - 120); if (gy > H) continue;
      const h = rr(60, 115) * (1 - Math.abs(i) * 0.12);
      addRock([[sx - 16, gy + 12], [sx - 3, gy - h], [sx + 4, gy - h + 8], [sx + 16, gy + 12]]);
      for (let k = 0; k < 5; k++) part({ x: sx, y: gy - h * fr(0, 1), vx: fr(-80, 80), vy: fr(-200, -60), g: 600, k: 'm', c: 'rgba(170,140,100,', s: 5, s2: 14, l: 0.8 });
    }
    debris3(x, y, 12, 0xb59a6a);
  });
}
function storm(x, y, p) {
  skyCircle(x, y, '#ff5a2a');
  for (let i = 0; i < 6; i++) later(0.2 + i * 0.22, () => { const tx = x + rr(-210, 210); addProj({ x: tx - B.wind * 18, y: -260, vx: rr(-40, 40), vy: 320, owner: p.owner, team: p.team, sk: p.sk, vis: 'meteor', dmg: p.dmg, r: 58, burn: [2, 30], wK: 0.3, t: 0.5 }); });
}
function crackPts(x, y) { const pts = []; for (let k = 0; k < 4; k++) { let px = x, py = y; const a = rr(0, TAU); const l = []; for (let i = 0; i < 6; i++) { px += Math.cos(a + rr(-0.6, 0.6)) * 14; py += Math.sin(a + rr(-0.6, 0.6)) * 14; l.push([px, py]); } pts.push(l); } return pts; }
function blackhole(x, y, p) {
  carve(x, y, 95); let e = null;
  if (T3) {
    const g = new THREE.Group(); g.position.set(x, -y, 60);
    g.add(new THREE.Mesh(new THREE.SphereGeometry(24, 24, 16), basic(0x000000)));
    const d1 = new THREE.Mesh(new THREE.RingGeometry(30, 72, 64), basic(0xff8a2a, { transparent: true, opacity: 0.85, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
    const d2 = new THREE.Mesh(new THREE.RingGeometry(26, 48, 64), basic(0xb04dff, { transparent: true, opacity: 0.9, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
    d1.rotation.x = 1.25; d2.rotation.x = 1.15; d2.rotation.y = 0.3; g.add(d1, d2);
    const halo = new THREE.Mesh(new THREE.TorusGeometry(26, 2.4, 8, 48), basic(0xffe2b0, { blending: THREE.AdditiveBlending, transparent: true })); g.add(halo);
    let t = 0; g.scale.setScalar(0.01);
    e = add3(g, dt => { t += dt; const s = t < 0.3 ? t / 0.3 : t > 2.1 ? Math.max(0.01, 1 - (t - 2.1) / 0.3) : 1; g.scale.setScalar(s * 1.3); d1.rotation.z += dt * 4; d2.rotation.z -= dt * 6; return t < 2.4; });
  }
  B.walkers.push({ type: 'hole', x, y, t: 0, owner: p.owner, team: p.team, dmg: p.dmg, p });
}
function drone(x, y, p) {
  const o = p.owner; const alt = Math.min(surfaceAt(x) - 300, 260);
  const w = { type: 'drone', x: o.x - o.face * 200, y: alt, tx: x, dir: Math.sign(x - o.x) || 1, drops: 0, t: 0, owner: o, team: o.team, dmg: p.dmg, r: p.r, mesh: null };
  if (T3) {
    const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.BoxGeometry(34, 8, 18), std(0x5b6470, { metalness: 0.8 })));
    const eye = new THREE.Mesh(new THREE.SphereGeometry(3.5, 8, 6), basic(0xff2244)); eye.position.set(14, -3, 6); g.add(eye);
    w.rot = []; for (const [rx, rz] of [[-14, -11], [14, -11], [-14, 11], [14, 11]]) { const arm = new THREE.Mesh(new THREE.CylinderGeometry(9, 9, 1, 16), basic(0xcde6ff, { transparent: true, opacity: 0.5 })); arm.position.set(rx, 6, rz); g.add(arm); w.rot.push(arm); }
    g.rotation.x = 0.35; w.mesh = g; T3.scene.add(g);
  }
  B.walkers.push(w);
}
function mushroom(x, y) {
  mushroom3(x, y);
  for (let i = 0; i < 26; i++) part({ x: x + fr(-30, 30), y: y - i * 9, vx: fr(-20, 20), vy: fr(-140, -60), k: 'm', c: 'rgba(80,60,50,', s: 24, s2: 70, l: 1.8 });
  for (let i = 0; i < 18; i++) { const a = fr(0, TAU); part({ x: x + Math.cos(a) * 30, y: y - 200 + Math.sin(a) * 18, vx: Math.cos(a) * 90, vy: Math.sin(a) * 30, k: 'g', c: '#ff8a2a', s: 30, s2: 8, l: 1.1 }); }
  ring3(x, y, 160, '#ffd27a', 1, 1.4); ring3(x, y - 200, 90, '#ff8a2a', 1.2, 1.3);
}
function laser(u, sk, ang) {
  const a = ang * PI / 180, dx = Math.cos(a) * u.face, dy = -Math.sin(a); const m = muzzle(u, u.face, ang);
  let x = m.x, y = m.y, ex = x, ey = y; const hit = new Set();
  for (let d = 0; d < 1500; d += 6) {
    x = m.x + dx * d; y = m.y + dy * d; if (x < 0 || x > W || y > H || y < -400) break; ex = x; ey = y;
    if (d % 18 === 0 && solid(x, y)) carve(x, y, 15);
    for (const v of U) if (!v.dead && v !== u && !hit.has(v) && Math.hypot(v.x - x, ucy(v) - y) < v.r + 10) { hit.add(v); dmgUnit(v, sk.dmg * u.atk, { owner: u }); part({ k: 'g', x: v.x, y: ucy(v), c: '#ff3b6b', s: 30, s2: 80, l: 0.3 }); }
  }
  part({ k: 'L', x: m.x, y: m.y, x2: ex, y2: ey, w: 16, c: '#ff3b6b', l: 0.7 });
  part({ k: 'L', x: m.x, y: m.y, x2: ex, y2: ey, w: 5, c: '#ffffff', l: 0.7 });
  fxBoom(ex, ey, 30, '#ff3b6b'); cam.shake = 8; sfx('zap'); B.focus = { x: ex, y: ey, t: 1.4 };
}
function stepWalkers(dt) {
  for (const w of B.walkers) {
    w.t += dt;
    if (w.type === 'spider') {
      const tg = nearestFoe(w.x, w.y, w.team, 600); const dir = tg ? Math.sign(tg.x - w.x) || 1 : 1;
      w.face = dir; w.y = Math.min(w.y, surfaceAt(w.x, w.y - 40));
      if (!solid(w.x, w.y)) w.y += 200 * dt;
      let acc = 95 * dt; while (acc >= 1) { acc--; const nx = w.x + dir; let ny = w.y, k = 0; while (solid(nx, ny - 1) && k <= 5) { ny--; k++; } if (k > 5) break; w.x = nx; w.y = ny; w.dist++; }
      if (Math.random() < 0.3) part({ x: w.x, y: w.y - 6, k: 'g', c: '#ff3344', s: 5, s2: 1, l: 0.2 });
      const close = tg && Math.hypot(tg.x - w.x, ucy(tg) - w.y) < tg.r + 22;
      if (close || w.dist > 320 || w.t > 4.5 || w.y > H) { w.done = true; explode(w.x, w.y - 8, w.r, w.dmg, { owner: w.owner }, { col: '#ff3344' }); }
    } else if (w.type === 'hole') {
      if (w.t < 2.0) {
        for (const u of U) { if (u.dead) continue; const d = u.x - w.x; if (Math.abs(d) < 320 && Math.abs(u.y - w.y) < 260 && Math.abs(d) > 6) { const s = Math.sign(-d); let acc = 70 * dt * (1 - Math.abs(d) / 400) * 2; while (acc >= 1) { acc--; if (!tryStepFree(u, s)) break; } } }
        if (Math.random() < 0.8) { const a = fr(0, TAU), r = fr(90, 200); part({ x: w.x + Math.cos(a) * r, y: w.y + Math.sin(a) * r * 0.6, vx: -Math.cos(a) * r * 2, vy: -Math.sin(a) * r * 1.2, k: 'g', c: Math.random() < 0.5 ? '#b04dff' : '#ff8a2a', s: 6, s2: 1, l: 0.5 }); }
      } else {
        w.done = true;
        for (const u of U) if (!u.dead) { const d = Math.hypot(u.x - w.x, ucy(u) - w.y); if (d < 200) dmgUnit(u, w.dmg * (1 - d / 260), { owner: w.owner }); }
        carve(w.x, w.y, 60); fxBoom(w.x, w.y, 70, '#b04dff');
        B.zones.push({ x: w.x, y: w.y, r: 90, turns: 2, dmg: 60 * w.owner.atk, type: 'hole', owner: w.owner });
      }
    } else if (w.type === 'drone') {
      w.x += w.dir * 380 * dt;
      if (w.mesh) { w.mesh.position.set(w.x, -w.y + Math.sin(w.t * 8) * 4, 80); w.mesh.rotation.z = -w.dir * 0.15; w.mesh.scale.x = w.dir; for (const r of w.rot) r.rotation.y += dt * 40; }
      const off = [-55, 0, 55]; while (w.drops < 3 && (w.x - (w.tx + off[w.drops] * w.dir)) * w.dir >= 0) { addProj({ x: w.x, y: w.y + 10, vx: w.dir * 60, vy: 40, owner: w.owner, team: w.team, vis: 'bomb', dmg: w.dmg * w.owner.atk, r: w.r, t: 0.5, wK: 0.2 }); w.drops++; }
      if (w.drops >= 3 && (w.x < -200 || w.x > W + 200 || Math.abs(w.x - w.tx) > 700)) { w.done = true; dispose3(w.mesh); }
      if (Math.random() < 0.4) part({ x: w.x, y: w.y + 6, k: 'g', c: '#ff3344', s: 6, s2: 1, l: 0.2 });
      if (w.drops < 3) { const gy = surfaceAt(w.x, w.y + 20); part({ k: 'L', x: w.x, y: w.y + 8, x2: w.x, y2: gy, w: 2, c: '#ff3344', l: 0.05 }); part({ x: w.x, y: gy, k: 'g', c: '#ff3344', s: 10, s2: 4, l: 0.08 }); }
    }
  }
  B.walkers = B.walkers.filter(w => !w.done);
}
function tryStepFree(u, dir) { const nx = u.x + dir; if (nx < 5 || nx > W - 5) return false; let ny = u.y, k = 0; while (solid(nx, ny - 1) && k <= 8) { ny--; k++; } if (k > 8) return false; u.x = nx; u.y = ny; return true; }

// ================= SKILL ANIMATIONS (visual only — never touch game state) =================
const FCOL = { X: '#7fe8ff', W: '#c77dff', T: '#3be3ff', K: '#ffb347', D: '#ff5a2a' };
const factionOf = u => u.kind === 'boss' ? ({ golem: 'X', lich: 'W', titan: 'T', dragon: 'D' })[u.key] : u.key;
const circTex = {};
function circleTex(col, style) {
  const key = col + style; if (circTex[key]) return circTex[key];
  const c = mk(256, 256), g = c.getContext('2d'); g.translate(128, 128); g.strokeStyle = col; g.fillStyle = col; g.shadowColor = col; g.shadowBlur = 10;
  const ring = (r, w) => { g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); };
  ring(120, 4); ring(104, 2); ring(60, 3);
  if (style === 'X') { for (let i = 0; i < 8; i++) { g.save(); g.rotate(i * TAU / 8); g.lineWidth = 3; g.beginPath(); g.moveTo(0, -60); g.lineTo(0, -102); g.stroke(); g.beginPath(); g.moveTo(-6, -92); g.lineTo(0, -104); g.lineTo(6, -92); g.fill(); g.restore(); } g.lineWidth = 2; for (let i = 0; i < 8; i++) { g.save(); g.rotate(i * TAU / 8 + 0.4); g.strokeRect(-7, -88, 14, 14); g.restore(); } }
  else if (style === 'W') { g.lineWidth = 2.5; g.beginPath(); for (let i = 0; i <= 5; i++) { const a = -PI / 2 + i * 2 * TAU / 5; i ? g.lineTo(Math.cos(a) * 104, Math.sin(a) * 104) : g.moveTo(Math.cos(a) * 104, Math.sin(a) * 104); } g.stroke(); g.font = '18px serif'; g.textAlign = 'center'; const r = 'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃ'; for (let i = 0; i < 12; i++) { g.save(); g.rotate(i * TAU / 12); g.fillText(r[i], 0, -108); g.restore(); } }
  else if (style === 'T') { g.lineWidth = 2; for (let k = 0; k < 2; k++) { g.beginPath(); for (let i = 0; i <= 6; i++) { const a = i * TAU / 6 + k * PI / 6, rr_ = k ? 84 : 98; i ? g.lineTo(Math.cos(a) * rr_, Math.sin(a) * rr_) : g.moveTo(Math.cos(a) * rr_, Math.sin(a) * rr_); } g.stroke(); } for (let i = 0; i < 24; i++) { g.save(); g.rotate(i * TAU / 24); g.fillRect(-1.5, -118, 3, i % 3 ? 6 : 14); g.restore(); } }
  else { g.lineWidth = 3; for (let i = 0; i < 4; i++) { g.save(); g.rotate(i * PI / 2); g.beginPath(); g.moveTo(0, -60); g.lineTo(0, -120); g.stroke(); g.restore(); } ring(84, 2); g.setLineDash([6, 8]); ring(112, 3); }
  const t = new THREE.CanvasTexture(c); circTex[key] = t; return t;
}
function castCircle(u, scale = 1, dur = 1.1, col) {
  if (!T3) return null; const f = factionOf(u); col = col || FCOL[f] || '#fff';
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), basic(0xffffff, { map: circleTex(col, f === 'D' ? 'K' : f), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  m.rotation.x = -1.22; m.position.set(u.x, -(u.y - 3), 20); const R = u.h * 1.25 * scale; let t = 0;
  return add3(m, dt => { t += dt; const k = t / dur, sc = R * (k < 0.15 ? k / 0.15 : 1); m.scale.set(sc, sc, sc); m.rotation.z += dt * 1.6; m.material.opacity = k < 0.7 ? 1 : Math.max(0, 1 - (k - 0.7) / 0.3); m.position.set(u.x, -(u.y - 3), 20); return k < 1; });
}
let aura = null;
function auraFrame(dt) {
  if (!B || !T3) return;
  const a = B.active, on = a && !a.dead && B.charging && B.phase === 'aim';
  if (on && !aura) {
    const f = factionOf(a), col = FCOL[f] || '#fff';
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), basic(0xffffff, { map: circleTex(col, f === 'D' ? 'K' : f), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    m.rotation.x = -1.22; aura = { m, u: a, col, fade: 1 }; T3.scene.add(m);
  }
  if (aura) {
    const u = aura.u, p = B.charging ? B.pow / 100 : 0;
    if (!on) { aura.fade -= dt * 3; if (aura.fade <= 0) { dispose3(aura.m); aura = null; return; } }
    const sc = u.h * (0.8 + 0.7 * p); aura.m.scale.set(sc, sc, sc); aura.m.rotation.z += dt * (2 + p * 6);
    aura.m.position.set(u.x, -(u.y - 3), 20); aura.m.material.opacity = aura.fade * (0.6 + 0.4 * p);
    if (on && Math.random() < 0.5 + p) part({ x: u.x + fr(-u.h * 0.4, u.h * 0.4), y: u.y - fr(0, 10), vy: -fr(60, 160) * (0.6 + p), k: 'g', c: aura.col, s: 6 + p * 6, s2: 1, l: 0.7 });
    if (on && p > 0.85 && Math.random() < 0.3) part({ x: u.x, y: ucy(u), k: 'g', c: '#ffffff', s: u.h * 0.5, s2: u.h * 0.9, l: 0.2 });
  }
}
function muzzleFX(u, ang, sk) {
  const m = muzzle(u, u.face, ang), a = ang * PI / 180, dx = Math.cos(a) * u.face, dy = -Math.sin(a);
  const f = factionOf(u), col = FCOL[f] || '#ffcf6b';
  for (let i = 0; i < 8; i++) part({ x: m.x, y: m.y, vx: dx * fr(150, 420) + fr(-60, 60), vy: dy * fr(150, 420) + fr(-60, 60), drag: 3, k: 'g', c: i % 2 ? '#fff6d0' : col, s: fr(4, 9), s2: 1, l: fr(0.2, 0.4) });
  if (!T3) return;
  const cone = new THREE.Mesh(new THREE.ConeGeometry(9, 34, 12, 1, true), basic(new THREE.Color(f === 'K' || f === 'D' ? '#ffcf6b' : col), { transparent: true, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false }));
  cone.position.set(m.x + dx * 16, -(m.y + dy * 16), 60); cone.rotation.z = Math.atan2(-dy, dx) - PI / 2; let t = 0;
  add3(cone, dt => { t += dt; const k = t / 0.14; cone.scale.set(1 + k, 1 + k * 1.5, 1 + k); cone.material.opacity = 1 - k; return k < 1; });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(10, 2.2, 6, 24), basic(0xdddddd, { transparent: true, opacity: 0.6, depthWrite: false }));
  ring.position.set(m.x, -m.y, 55); ring.rotation.y = PI / 2; ring.rotation.z = Math.atan2(-dy, dx); let t2 = 0;
  add3(ring, dt => { t2 += dt; ring.position.x += dx * 60 * dt; ring.position.y -= dy * 60 * dt; const s = 1 + t2 * 3; ring.scale.set(s, s, s); ring.material.opacity = 0.6 * (1 - t2 / 0.6); return t2 < 0.6; });
  if (f === 'K' && (sk.vis === 'shell' || sk.vis === 'nuke' || sk.vis === 'bomb')) { // spent shell casing
    const c = new THREE.Mesh(new THREE.CylinderGeometry(3, 3, 10, 8), std(0xd9a640, { metalness: 0.9, roughness: 0.25 })); const p = { x: u.x - u.face * 10, y: ucy(u) - 10, vx: -u.face * fr(80, 160), vy: -fr(180, 260), t: 0 };
    add3(c, dt => { p.t += dt; p.vy += 900 * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (solid(p.x, p.y)) { p.vy *= -0.35; p.vx *= 0.5; p.y -= 2; } c.position.set(p.x, -p.y, 50); c.rotation.z += dt * 14; c.rotation.x += dt * 9; return p.t < 1.6; });
  }
}
function cutIn(u, sk) {
  const el_ = $('#cutin'); if (!el_) return; const col = FCOL[factionOf(u)] || '#fff';
  el_.innerHTML = `<div class="ci-band" style="--c:${col}"><img alt="" src="${assetUrl(u.img)}"><div><b class="t">${esc(sk.n)}</b><span>${esc(sk.cn || '')}</span></div></div>`;
  el_.classList.remove('on'); void el_.offsetWidth; el_.classList.add('on');
  setTimeout(() => el_.classList.remove('on'), 1250);
}
// fireball core + smoke column for every blast (3D)
function blast3(x, y, r, col) {
  if (!T3) return;
  const core = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 12), basic(new THREE.Color(col), { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  const hot = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), basic(0xfff6e0, { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  core.position.set(x, -y, 40); hot.position.copy(core.position); let t = 0;
  add3(core, dt => { t += dt; const k = t / 0.38; const s = r * (0.35 + 0.95 * Math.sqrt(k)); core.scale.set(s, s, s); core.material.opacity = 0.85 * (1 - k); return k < 1; });
  add3(hot, dt => { const k = t / 0.2; const s = r * 0.55 * (1 - k * 0.5); hot.scale.set(s, s, s); hot.material.opacity = Math.max(0, 1 - k); return k < 1; });
  const n = Math.min(7, 2 + (r / 20 | 0));
  for (let i = 0; i < n; i++) {
    const sm = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), std(0x3a3236, { transparent: true, opacity: 0.75, roughness: 1, metalness: 0, flatShading: true, depthWrite: false }));
    const q = { x: x + fr(-r, r) * 0.4, y: y - fr(0, r * 0.3), vy: -fr(40, 110), s: r * fr(0.25, 0.45), t: -i * 0.04 };
    add3(sm, dt => { q.t += dt; if (q.t < 0) { sm.visible = false; return true; } sm.visible = true; q.y += q.vy * dt; const s = q.s * (0.6 + q.t * 1.4); sm.scale.set(s, s, s); sm.position.set(q.x, -q.y, 30 + i); sm.rotation.y += dt; sm.material.opacity = 0.75 * Math.max(0, 1 - q.t / 1.6); return q.t < 1.6; });
  }
}
function element3(kind, x, y, r) {
  if (!T3) return;
  if (kind === 'ice') {
    for (let i = 0; i < 7; i++) {
      const m = new THREE.Mesh(new THREE.ConeGeometry(5, 1, 5), std(0xbff6ff, { emissive: 0x2aa6d6, emissiveIntensity: 0.6, transparent: true, opacity: 0.9, roughness: 0.05, metalness: 0.1 }));
      const a = -PI / 2 + fr(-1.1, 1.1), L = fr(26, 52) * (r / 40); m.position.set(x, -y, 35 + fr(-15, 15)); m.rotation.z = -a - PI / 2 + PI; let t = 0;
      m.rotation.z = Math.atan2(-Math.sin(a), Math.cos(a)) - PI / 2;
      add3(m, dt => { t += dt; const g = t < 0.12 ? t / 0.12 : 1; const sh = t > 0.9 ? Math.max(0, 1 - (t - 0.9) / 0.35) : 1; m.scale.set(1, L * g * sh, 1); m.position.set(x + Math.cos(a) * L * g * sh / 2, -(y + Math.sin(a) * L * g * sh / 2), m.position.z); return t < 1.25; });
    }
  } else if (kind === 'fire') {
    for (let i = 0; i < 5; i++) {
      const m = new THREE.Mesh(new THREE.ConeGeometry(1, 1, 8, 1, true), basic(i % 2 ? 0xff7a1a : 0xffc04a, { transparent: true, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false }));
      const ox = fr(-r, r) * 0.6, h = fr(40, 90) * r / 50; let t = -i * 0.05;
      add3(m, dt => { t += dt; if (t < 0) { m.visible = false; return true; } m.visible = true; const k = t / 0.9; const w = r * 0.22 * (1 - k * 0.6); m.scale.set(w, h * Math.sin(Math.min(1, k * 2) * PI / 2) * (1 - k * 0.5), w); m.position.set(x + ox, -(y - m.scale.y / 2 + 6), 45); m.material.opacity = 1 - k; return k < 1; });
    }
    for (let i = 0; i < 14; i++) part({ x: x + fr(-r, r) * 0.6, y: y - fr(0, 20), vx: fr(-40, 40), vy: -fr(60, 200), g: -40, k: 'g', c: '#ffb02e', s: 3, s2: 0.5, l: fr(0.8, 1.6) });
  } else if (kind === 'plasma') {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.8, 1, 6), basic(0x3be3ff, { transparent: true, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false }));
    m.position.set(x, -y, 45); m.rotation.x = -1.1; let t = 0;
    add3(m, dt => { t += dt; const k = t / 0.5, s = r * (0.4 + 1.6 * k); m.scale.set(s, s, s); m.rotation.z += dt * 3; m.material.opacity = 1 - k; return k < 1; });
  } else if (kind === 'sword') {
    for (let i = 0; i < 3; i++) {
      const sw = mkSword(0.8 + Math.random() * 0.4); const ox = fr(-r, r) * 0.7, tilt = fr(-0.35, 0.35); let t = 0;
      sw.rotation.z = -PI / 2 + tilt; sw.position.set(x + ox, -(y - 60), 40 + i * 6); T3.scene.add(sw);
      add3(sw, dt => { t += dt; const k = Math.min(1, t / 0.12); sw.position.y = -(y - 60 + 46 * k) ; if (t > 1.1) sw.position.y -= (t - 1.1) * 60; sw.traverse(n => { if (n.material) { n.material.transparent = true; n.material.opacity = t > 1.1 ? Math.max(0, 1 - (t - 1.1) / 0.4) : 1; } }); return t < 1.5; });
    }
  } else if (kind === 'rock') debris3(x, y, 16, 0x9a7a52);
}
function thunderCloud(x, y) {
  if (!T3) return; const g = new THREE.Group();
  for (let i = 0; i < 7; i++) { const s = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), std(0x2b2d3c, { flatShading: true, roughness: 1, metalness: 0, emissive: 0x1a2a55, emissiveIntensity: 0.4, transparent: true })); s.position.set(fr(-60, 60), fr(-8, 14), fr(-20, 20)); const sc = fr(22, 40); s.scale.set(sc, sc * 0.7, sc); g.add(s); }
  g.position.set(x, -(y - 330), 30); let t = 0;
  add3(g, dt => { t += dt; const k = Math.min(1, t / 0.25), f = t > 1.1 ? Math.max(0, 1 - (t - 1.1) / 0.4) : 1; g.scale.setScalar(k); g.traverse(n => { if (n.material) { n.material.opacity = f; n.material.emissiveIntensity = 0.4 + (Math.random() < 0.1 ? 1.5 : 0); } }); return t < 1.5; });
}
function giantSword(x, gy) {
  if (!T3) return; const sw = mkSword(4.2, 0xffe9a8, 0xd48a1a); sw.rotation.z = -PI / 2; T3.scene.add(sw); let t = 0;
  add3(sw, dt => { t += dt; const k = Math.min(1, t / 0.22); sw.position.set(x, -(gy - 520 + 470 * k * k), 70); if (t > 1.0) sw.traverse(n => { if (n.material) { n.material.transparent = true; n.material.opacity = Math.max(0, 1 - (t - 1.0) / 0.5); } }); return t < 1.5; });
}
function rockCones(x, gy, n) {
  if (!T3) return;
  for (let i = 0; i < n + 2; i++) {
    const m = new THREE.Mesh(new THREE.ConeGeometry(1, 1, 6), std(0xb59a6a, { flatShading: true, roughness: 0.95, metalness: 0 }));
    const ox = (i - (n + 1) / 2) * 24 + fr(-6, 6), h = fr(50, 100), w = fr(10, 16), tz = fr(-30, 30), lean = fr(-0.25, 0.25); let t = -i * 0.03;
    add3(m, dt => { t += dt; if (t < 0) { m.visible = false; return true; } m.visible = true; const k = Math.min(1, t / 0.14), s = t > 1.3 ? Math.max(0.01, 1 - (t - 1.3) / 0.4) : 1; m.scale.set(w * s, h * k * s, w * s); m.rotation.z = lean; m.position.set(x + ox, -(gy - h * k * s / 2 + 8), tz); return t < 1.7; });
  }
}
function mushroom3(x, y) {
  if (!T3) return; const g = new THREE.Group();
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 1, 1, 14), basic(0xff8a2a, { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  const cap = new THREE.Group(); for (let i = 0; i < 9; i++) { const s = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), std(0x5a3a2a, { emissive: 0xff5a10, emissiveIntensity: 1, flatShading: true, transparent: true })); const a = i * TAU / 9; s.position.set(Math.cos(a) * 0.9, fr(-0.2, 0.3), Math.sin(a) * 0.6); s.scale.setScalar(fr(0.5, 0.8)); cap.add(s); }
  g.add(stem, cap); g.position.set(x, -y, 40); let t = 0;
  add3(g, dt => { t += dt; const k = Math.min(1, t / 1.0), H_ = 220 * Math.sqrt(k); stem.scale.set(26 + 10 * k, H_, 26 + 10 * k); stem.position.y = H_ / 2; cap.position.y = H_; cap.scale.setScalar(40 + 70 * k); cap.rotation.y += dt * 0.6; const f = t > 1.6 ? Math.max(0, 1 - (t - 1.6) / 0.8) : 1; stem.material.opacity = 0.8 * f; cap.traverse(n => { if (n.material) { n.material.opacity = f; n.material.emissiveIntensity = Math.max(0, 1 - t * 0.6); } }); return t < 2.4; });
}
function skyCircle(x, y, col) {
  if (!T3) return; const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), basic(0xffffff, { map: circleTex(col, 'K'), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  m.position.set(x, -(y - 380), 10); m.rotation.x = -0.35; let t = 0;
  add3(m, dt => { t += dt; const s = 380 * Math.min(1, t / 0.3); m.scale.set(s, s, s); m.rotation.z += dt * 0.9; m.material.opacity = t > 1.5 ? Math.max(0, 1 - (t - 1.5) / 0.5) : 1; return t < 2; });
}
function chargeOrb(x, y, col, dur) {
  if (!T3) return; const m = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), basic(new THREE.Color(col), { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); m.position.set(x, -y, 70); let t = 0;
  add3(m, dt => { t += dt; const k = t / dur, s = 4 + 22 * k + Math.sin(t * 60) * 2; m.scale.set(s, s, s); return k < 1; });
  for (let i = 0; i < 16; i++) { const a = fr(0, TAU), d = fr(60, 110); part({ x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, vx: -Math.cos(a) * d / dur, vy: -Math.sin(a) * d / dur, k: 'g', c: col, s: 4, s2: 2, l: dur }); }
}
function riftShards(z) {
  if (!T3 || z.mesh) return; const g = new THREE.Group();
  for (let i = 0; i < 6; i++) { const s = new THREE.Mesh(new THREE.OctahedronGeometry(1, 0), std(0xc77dff, { emissive: 0x7b2aff, emissiveIntensity: 0.8, transparent: true, opacity: 0.85 })); s.scale.set(5, 12, 5); s.userData.a = i * TAU / 6; g.add(s); }
  g.position.set(z.x, -z.y, 50); T3.scene.add(g); z.mesh = g;
}
function zonesFrame(dt) {
  if (!B || !T3) return;
  for (const z of B.zones) if (z.type === 'rift') { riftShards(z); z.mesh.children.forEach(s => { s.userData.a += dt * 1.4; const r = z.r * 0.75; s.position.set(Math.cos(s.userData.a) * r, Math.sin(s.userData.a * 2) * 10 + 10, Math.sin(s.userData.a) * r * 0.6); s.rotation.y += dt * 3; }); }
  for (const g of T3.scene.children.filter(o => o.userData.zone)) { }
  // remove shard groups whose zone expired
  if (B._riftMeshes) for (const m of B._riftMeshes) if (!B.zones.some(z => z.mesh === m)) dispose3(m);
  B._riftMeshes = B.zones.filter(z => z.mesh).map(z => z.mesh);
}

// ================= AI =================
function accFor(u) {
  if (B.mode === 'camp') {
    if (u.team === 1) { const s = B.diff, k = u.kind === 'boss' ? 0.8 : 1; return { p: Math.max(0.5, 3.6 - s * 0.38) * k, a: Math.max(0.25, 1.8 - s * 0.19) * k, w: Math.min(1, 0.78 + s * 0.03) }; }
    const l = save.mAtk; return { p: Math.max(0.7, 3.2 - l * 0.24), a: Math.max(0.3, 1.4 - l * 0.1), w: Math.min(1, 0.88 + l * 0.012) };
  }
  return { p: 1.6, a: 0.8, w: 0.95 };
}
function aiSolve(u, tgt, sid, acc) {
  const sk = SK[sid], tx = tgt.x, ty = ucy(tgt), face = tx < u.x ? -1 : 1;
  if (sk.laser) { const a = Math.atan2(-(ty - ucy(u)), Math.abs(tx - u.x)) * 180 / PI; return { face, ang: clamp(a + gauss() * acc.a, u.angMin, u.angMax), pow: 60 }; }
  const w = B.wind * WINDK * acc.w, dt = DT;
  const sim = (a, pw) => {
    const m = muzzle(u, face, a), r = a * PI / 180, sp = speedOf(pw); let x = m.x, y = m.y, vx = Math.cos(r) * sp * face, vy = -Math.sin(r) * sp;
    for (let i = 0; i < 1040; i++) { vx += w * dt; vy += G * dt; x += vx * dt; y += vy * dt; if (x < -150 || x > W + 150 || y > H) return 1e9; if (i > 14 && (x - tx) ** 2 + (y - ty) ** 2 < (tgt.r * 0.8) ** 2) return 0; if (y > 0 && solid(x, y)) return Math.hypot(x - tx, y - ty) + (i < 16 ? 500 : 0); }
    return 1e9;
  };
  let best = { d: 1e9, a: 45, p: 60 };
  const a0 = Math.max(u.angMin, 8);
  for (let a = a0; a <= u.angMax; a += 5) for (let pw = 18; pw <= 100; pw += 3) { const d = sim(a, pw); if (d < best.d) best = { d, a, p: pw }; }
  const c = best;
  for (let a = c.a - 4; a <= c.a + 4; a += 1) for (let pw = c.p - 3; pw <= c.p + 3; pw += 0.5) { if (a < u.angMin || a > u.angMax || pw < 5 || pw > 100) continue; const d = sim(a, pw); if (d < best.d) best = { d, a, p: pw }; }
  return { face, ang: clamp(Math.round(best.a + gauss() * acc.a), u.angMin, u.angMax), pow: clamp(best.p + gauss() * acc.p, 5, 100), d: best.d, ba: best.a, bp: best.p };
}
function aiStep(dt) {
  const A = B.ai, u = A.u; A.t += dt;
  if (A.st === 0 && A.t > 1.5) {
    const foes = U.filter(v => !v.dead && v.team !== u.team);
    if (!foes.length) { doFire(u, null); return; }
    foes.sort((a, b) => (u.kind === 'boss' ? a.hp - b.hp : Math.abs(a.x - u.x) - Math.abs(b.x - u.x)));
    A.tgt = Math.random() < 0.75 ? foes[0] : foes[Math.random() * foes.length | 0];
    // skill choice
    let s = 0; const ssIdx = u.skills.findIndex(k => SK[k].ss);
    if (ssIdx >= 0 && u.ss >= 100) s = ssIdx; else if (u.skills.length > 1) { const opts = u.skills.map((k, i) => i).filter(i => !SK[u.skills[i]].ss); s = opts[Math.random() * opts.length | 0]; }
    A.sid = u.skills[s]; u.sk = s;
    A.walkDir = Math.random() < 0.5 ? -1 : 1; A.walkRem = Math.random() < 0.45 ? fr(15, 70) : 0; A.st = 1;
  } else if (A.st === 1) {
    if (A.walkRem > 0 && u.fuel > 0) { const x0 = u.x; walk(u, A.walkDir, dt); A.walkRem -= Math.abs(u.x - x0) || 1; if (u.x === x0 && Math.random() < 0.05) A.walkRem = 0; }
    else { A.st = 2; }
  } else if (A.st === 2) {
    if (u.air) return;
    A.sol = aiSolve(u, A.tgt, A.sid, accFor(u)); u.face = A.sol.face; A.st = 3; netMove(u, true);
  } else if (A.st === 3) {
    const d = A.sol.ang - u.ang; if (Math.abs(d) <= 1) { u.ang = A.sol.ang; A.st = 4; B.charging = true; B.pow = 0; } else u.ang += Math.sign(d) * Math.min(Math.abs(d), 70 * dt);
  } else if (A.st === 4) {
    B.pow = Math.min(100, B.pow + CHARGE * dt);
    if (B.pow >= A.sol.pow) { B.pow = A.sol.pow; fireLocal(u, A.sid, Math.round(u.ang), A.sol.pow); }
  }
}

// ================= 3D CHARACTERS (rigged GLB models, procedural animation) =================
const RIG = {
  X: { type: 'mount', yaw: 0.42, stride: 64, legA: 0.55, kneeA: 0.8, bob: 0.014, arm: 'sword', sc: 1 },
  W: { type: 'mount', yaw: 0.42, stride: 64, legA: 0.5, kneeA: 0.75, bob: 0.014, arm: 'staff', wings: 1, sc: 1 },
  T: { type: 'mech', yaw: 0.45, stride: 56, legA: 0.38, kneeA: 0.55, bob: 0.01, guns: ['cannon'], sc: 1 },
  titan: { type: 'mech', yaw: 0.6, stride: 70, legA: 0.3, kneeA: 0.45, bob: 0.012, guns: ['canL', 'canR'], heavy: 1, sc: 1 },
  dragon: { type: 'beast', yaw: 0.45, stride: 62, legA: 0.5, kneeA: 0.65, bob: 0.016, sc: 0.78 },
  K: { type: 'tank', yaw: 0.4, sc: 0.98 },
  golem: { type: 'humanoid', yaw: 0.95, stride: 58, heavy: 1, atk: 'slam', sc: 1 },
  lich: { type: 'humanoid', yaw: 0.85, stride: 58, atk: 'staff', glide: 1, sc: 1 },
  mX: { type: 'mini', yaw: 0.95, stride: 30, atk: 'stab', sc: 1 },
  mW: { type: 'mini', yaw: 0.95, stride: 30, atk: 'staff', sc: 1 },
  mK: { type: 'mini', yaw: 0.85, stride: 30, atk: 'bazooka', sc: 1 },
  mT: { type: 'spider', yaw: 0.75, stride: 26, sc: 0.9 },
};
const MODELS = {}; let GLTF = null, GRAD = null, OUTLINE = null;
function modelLib() {
  if (GLTF || !T3 || !THREE.GLTFLoader || !THREE.SkeletonUtils) return !!GLTF;
  GLTF = new THREE.GLTFLoader();
  const g = new Uint8Array([105, 105, 105, 255, 165, 165, 165, 255, 210, 210, 210, 255, 236, 236, 236, 255]);
  GRAD = new THREE.DataTexture(g, 4, 1, THREE.RGBAFormat); GRAD.minFilter = GRAD.magFilter = THREE.NearestFilter; GRAD.needsUpdate = true;
  OUTLINE = new THREE.MeshBasicMaterial({ color: 0x141826, side: THREE.BackSide, skinning: true });
  OUTLINE.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed += normal * 0.011;'); };
  return true;
}
function loadModel(k) {
  if (MODELS[k]) return MODELS[k];
  MODELS[k] = { ready: false, scene: null };
  if (!modelLib()) return MODELS[k];
  const BLOB = { X: '24a0af6015b4c0bf200f59796822fe5a', W: '94dc3acd01b34d79367133da133707e1', T: '0cd8e8b7300d1e19be1313be78de5c55', K: '608ecb47c50c0defd1356632170592c1', golem: 'b1707737fb0897a06ff9b7623d28605c', lich: 'b12d546b48e68717588d4dbaab62a220', titan: 'c0e2c5a8912bbd874ea302b68fa0d92f', dragon: 'e58461350fcadfb6f81990043a23883d', mX: '2a2f6cd56217c97f8ff27d6df2f338d3', mW: '6578b8b3b7904cfc7316bebb893ed39c', mT: '36cfe8c4288ba07af390c3a8d83ff35b', mK: '0f48c6f9535aaa975d4a25e39427c8bd' };
  const urls = [BLOB[k] ? '/_blob/' + BLOB[k] : null, 'models/' + k + '.glb'].filter(Boolean);
  const tryLoad = i => GLTF.load(urls[i], g => {
    g.scene.traverse(o => { if (o.isSkinnedMesh) { const m = o.material; o.material = new THREE.MeshToonMaterial({ map: m.map, gradientMap: GRAD, skinning: true, side: THREE.DoubleSide }); if (m.map) m.map.encoding = THREE.LinearEncoding; } });
    MODELS[k].scene = g.scene; MODELS[k].ready = true;
  }, undefined, () => { if (i + 1 < urls.length) tryLoad(i + 1); else MODELS[k].failed = true; });
  tryLoad(0);
  return MODELS[k];
}
function makeChar(u) {
  const M = MODELS[u.img]; if (!M || !M.ready) return null;
  const obj = THREE.SkeletonUtils.clone(M.scene); const cfg = RIG[u.img];
  const ch = { cfg, obj, g: new THREE.Group(), b: {}, rest: {}, s: {}, mats: [], ph: 0, lastX: u.x, mv: 0, yaw: u.face > 0 ? -cfg.yaw : -Math.PI + cfg.yaw, dieT: 0, aimAmt: 0, feet: {} };
  obj.traverse(o => {
    if (o.isBone) { ch.b[o.name] = o; ch.rest[o.name] = { p: o.position.clone() }; }
    if (o.isSkinnedMesh && !o.userData.outline) {
      o.material = o.material.clone(); ch.mats.push(o.material); o.frustumCulled = false;
      const ol = new THREE.SkinnedMesh(o.geometry, OUTLINE); ol.userData.outline = 1; ol.frustumCulled = false;
      ol.bind(o.skeleton, o.bindMatrix); ol.position.copy(o.position); ol.quaternion.copy(o.quaternion); ol.scale.copy(o.scale);
      o.parent.add(ol); ch.outline = ol;
    }
  });
  ch.g.add(obj); ch.g.rotation.order = 'ZYX';
  const sc = u.h * 0.95 * cfg.sc; obj.scale.setScalar(sc);
  T3.scene.add(ch.g);
  return ch;
}
function disposeChar(u) { if (u.ch && T3) { T3.scene.remove(u.ch.g); } u.ch = null; }
// critically-damped-ish spring per channel: gives follow-through and settle
function sp(ch, k, target, stiff, dt) { let o = ch.s[k]; if (!o) o = ch.s[k] = { v: target, d: 0 }; const c = 2 * Math.sqrt(stiff) * 0.72; const n = Math.ceil(dt / (1 / 120)), h = dt / n; for (let i = 0; i < n; i++) { o.d += (stiff * (target - o.v) - c * o.d) * h; o.v += o.d * h; } return o.v; }
function R(ch, n, x, y, z) { const b = ch.b[n]; if (b) b.rotation.set(x, y, z); }
function Pos(ch, n, dx, dy) { const b = ch.b[n], r = ch.rest[n]; if (b) b.position.set(r.p.x + (dx || 0), r.p.y + (dy || 0), r.p.z); }
function updateChars(dt) {
  if (!B || !T3) return;
  dt = Math.min(dt, 1 / 20);
  for (const u of U) {
    if (!u.ch) { const M = loadModel(u.img); if (M.ready) u.ch = makeChar(u); if (!u.ch) continue; }
    const ch = u.ch, cfg = ch.cfg;
    // ---- inputs
    const dx = u.x - ch.lastX; ch.lastX = u.x;
    if (!u.air && Math.abs(dx) < 8) ch.ph += Math.abs(dx) / cfg.stride * TAU * (cfg.type === 'mini' || cfg.type === 'spider' ? 1 : 1);
    ch.mv = sp(ch, 'mv', Math.abs(dx) > 0.05 && !u.air ? 1 : 0, 60, dt);
    const mine = B.active === u, aiming = mine && (B.phase === 'aim' || B.phase === 'remote') && !u.dead;
    ch.aimAmt = sp(ch, 'aimAmt', aiming ? 1 : 0.25, 40, dt);
    const S = {
      t: time + u.bob, ph: ch.ph, mv: Math.max(0, ch.mv), a: clamp(u.ang, -10, 90) * PI / 180, aimAmt: ch.aimAmt,
      chg: mine && B.charging ? B.pow / 100 : 0,
      kick: u.kickT ? Math.exp(-(time - u.kickT) * 5) * Math.min(1, (time - u.kickT) / 0.06) : 0,
      hurt: sp(ch, 'hurt', u.hit > 0.15 ? 1 : 0, 140, dt), air: sp(ch, 'air', u.air && Math.abs(u.vy) > 60 ? 1 : 0, 50, dt), dt
    };
    S.chg = sp(ch, 'chg', S.chg, 90, dt);
    // ---- whole-body placement
    const ty = u.face > 0 ? -cfg.yaw : -PI + cfg.yaw;
    ch.yaw = sp(ch, 'yaw', ty, 45, dt);
    let fall = 0, sink = 0;
    if (u.dead) { ch.dieT += dt; fall = Math.min(1, ch.dieT * 1.6); sink = Math.max(0, ch.dieT - 0.9) * 40; }
    ch.g.position.set(u.x, -(u.y - 2) - sink, 0);
    ch.g.rotation.set(0, ch.yaw, -u.tilt + fall * 1.35 * (u.face > 0 ? 1 : -1) * (cfg.type === 'tank' ? 0.25 : 1));
    ch.g.visible = !(u.dead && ch.dieT > 2.2);
    // ---- materials: hit flash, frozen tint, seal glow, fade
    for (const m of ch.mats) {
      const h = Math.min(1, u.hit * 3) * 0.35;
      m.emissive.setRGB(h + (u.sealed ? 0.25 + 0.15 * Math.sin(time * 6) : 0), h * 0.75 + (u.sealed ? 0.18 : 0), h * 0.7);
      m.color.setRGB(u.frozen ? 0.65 : 1, u.frozen ? 0.9 : 1, 1);
      const op = u.dead ? Math.max(0, 1 - Math.max(0, ch.dieT - 1.2)) : 1; m.transparent = op < 1; m.opacity = op;
    }
    if (ch.outline) ch.outline.visible = !u.dead || ch.dieT < 1.2;
    if (u.dead) S.mv = 0, S.aimAmt = 0, S.hurt = Math.max(S.hurt, 1 - fall * 0.5);
    POSE[cfg.type](ch, cfg, S, u);
  }
}
const POSE = {};
// four-legged walk cycle shared by mounts, beasts and mechs; trot = diagonal pairs, stride-locked to ground speed
function quadLegs(ch, cfg, S, stiff) {
  const legs = [['flUL', 'flDL', 0, 1], ['flUR', 'flDR', PI, 1], ['hlUL', 'hlDL', PI, 0], ['hlUR', 'hlDR', 0, 0]];
  for (const [up, dn, off, front] of legs) {
    const p = S.ph + off, s = Math.sin(p), lift = Math.max(0, Math.cos(p));
    const idle = (1 - S.mv) * 0.025 * Math.sin(S.t * 0.7 + off);
    let uz = S.mv * cfg.legA * s + idle + S.air * (front ? 0.55 : -0.5) - S.hurt * 0.12;
    let dz = -S.mv * cfg.kneeA * lift + S.air * (front ? -0.9 : 0.7);
    if (front) uz += S.chg * 0.25 - S.kick * 0.2;
    R(ch, up, 0, 0, sp(ch, up, uz, stiff, S.dt)); R(ch, dn, 0, 0, sp(ch, dn, dz, stiff * 1.3, S.dt));
    // footfall: dust + heavy stomp
    const down = Math.cos(p) < 0; const key = up;
    if (S.mv > 0.5 && down && !ch.feet[key]) { const u = ch.u; if (u) { part({ x: u.x + fr(-20, 20), y: u.y - 2, vx: fr(-30, 30), vy: -25, k: 'm', c: 'rgba(160,140,120,', s: 4, s2: 12, l: 0.6 }); if (cfg.heavy) { cam.shake = Math.max(cam.shake, 2.2); } } }
    ch.feet[key] = down;
  }
}
function bodyMotion(ch, cfg, S, name) {
  const bob = -Math.abs(Math.cos(S.ph)) * cfg.bob * S.mv + Math.sin(S.t * 2.1) * 0.003 + S.air * 0.01;
  Pos(ch, name, -S.kick * 0.025, bob - S.chg * 0.008);
  const pitch = S.mv * 0.035 * Math.sin(S.ph * 2) - S.kick * 0.09 + S.chg * 0.06 + S.hurt * 0.14 + S.air * 0.12;
  R(ch, name, 0, 0, sp(ch, name, pitch, 120, S.dt));
  return pitch;
}
POSE.mount = (ch, cfg, S, u) => {
  ch.u = u; quadLegs(ch, cfg, S, 160);
  const pitch = bodyMotion(ch, cfg, S, 'body');
  const look = (1 - S.mv) * 0.18 * Math.sin(S.t * 0.33);
  R(ch, 'neck', 0, sp(ch, 'neckY', look, 25, S.dt), sp(ch, 'neck', -pitch * 0.7 + S.mv * 0.05 * Math.sin(S.ph * 2 + 0.6) + S.aimAmt * S.a * 0.12 + S.chg * 0.15 - S.hurt * 0.2, 70, S.dt));
  R(ch, 'head', 0, 0, sp(ch, 'head', Math.sin(S.t * 1.2) * 0.04 + S.mv * 0.07 * Math.sin(S.ph * 2 + 1.2) + S.kick * 0.25, 60, S.dt));
  const t1y = Math.sin(S.t * 1.7) * 0.28 + S.mv * 0.25 * Math.sin(S.ph), t1z = 0.08 * Math.sin(S.t * 1.1) + S.mv * 0.12 + S.air * 0.3;
  R(ch, 'tail1', 0, sp(ch, 't1y', t1y, 30, S.dt), sp(ch, 't1z', t1z, 30, S.dt));
  R(ch, 'tail2', 0, sp(ch, 't2y', t1y * 0.9, 14, S.dt), sp(ch, 't2z', t1z * 0.8, 14, S.dt));
  R(ch, 'tail', 0, sp(ch, 't1y', t1y, 30, S.dt), sp(ch, 't1z', t1z, 30, S.dt));
  if (cfg.wings) { const fl = S.air * 0.7 + S.chg * 0.55 + S.kick * 0.6 + 0.04 * Math.sin(S.t * 1.4) + S.mv * 0.06 * Math.sin(S.ph * 2); const w = sp(ch, 'wing', fl, 45, S.dt); R(ch, 'wingL', -w, 0, w * 0.3); R(ch, 'wingR', w, 0, w * 0.3); }
  // rider: stabilises against the mount, leans into the shot
  const sp_ = -pitch * 0.55 - S.mv * 0.06 + S.chg * 0.2 - S.kick * 0.3 + S.hurt * 0.35;
  R(ch, 'rSpine', 0, sp(ch, 'rsy', (1 - S.mv) * 0.1 * Math.sin(S.t * 0.5), 20, S.dt), sp(ch, 'rSpine', sp_, 55, S.dt));
  R(ch, 'rHead', 0, sp(ch, 'rhy', look * 1.4, 18, S.dt), sp(ch, 'rHead', S.aimAmt * S.a * 0.32 - sp_ * 0.5 + Math.sin(S.t * 0.9) * 0.03, 45, S.dt));
  R(ch, 'rLegL', 0, 0, sp(ch, 'rll', -pitch * 0.8 + S.mv * 0.08 * Math.sin(S.ph * 2), 40, S.dt)); R(ch, 'rLegR', 0, 0, sp(ch, 'rlr', -pitch * 0.8 - S.mv * 0.08 * Math.sin(S.ph * 2), 40, S.dt));
  if (cfg.arm === 'sword') {
    const aimZ = S.aimAmt * (S.a + 0.93) * 0.75 + S.chg * 1.5 - S.kick * 1.9;
    R(ch, 'rArmR', 0, 0, sp(ch, 'armR', aimZ, 90, S.dt));
    R(ch, 'rArmL', 0, 0, sp(ch, 'armL', S.mv * 0.08 * Math.sin(S.ph * 2) + S.chg * 0.3, 60, S.dt));
  } else {
    const aimZ = S.aimAmt * (S.a + 0.24) * 0.85 + S.chg * 0.7 - S.kick * 0.9 + 0.04 * Math.sin(S.t * 1.3);
    R(ch, 'rArmR', 0, 0, sp(ch, 'armR', aimZ, 80, S.dt));
    R(ch, 'rArmL', 0, 0, sp(ch, 'armL', S.chg * 0.5 + S.aimAmt * 0.25 + S.mv * 0.08 * Math.sin(S.ph * 2), 60, S.dt));
  }
};
POSE.beast = (ch, cfg, S, u) => {
  ch.u = u; quadLegs(ch, cfg, S, 150);
  const pitch = bodyMotion(ch, cfg, S, 'body');
  R(ch, 'neck', 0, sp(ch, 'neckY', (1 - S.mv) * 0.15 * Math.sin(S.t * 0.4), 20, S.dt), sp(ch, 'neck', -pitch * 0.6 + S.aimAmt * S.a * 0.35 + S.chg * 0.25 - S.kick * 0.15 - S.hurt * 0.25, 60, S.dt));
  R(ch, 'head', 0, 0, sp(ch, 'head', S.mv * 0.06 * Math.sin(S.ph * 2 + 1) + Math.sin(S.t * 0.8) * 0.03 + S.kick * 0.2, 55, S.dt));
  R(ch, 'jaw', 0, 0, sp(ch, 'jaw', -(S.chg * 0.45 + S.kick * 0.7 + S.hurt * 0.3 + Math.max(0, Math.sin(S.t * 0.6)) * 0.06), 110, S.dt));
  const t1y = Math.sin(S.t * 1.3) * 0.3 + S.mv * 0.3 * Math.sin(S.ph), t1z = 0.06 * Math.sin(S.t) + S.chg * 0.2;
  R(ch, 'tail1', 0, sp(ch, 't1y', t1y, 25, S.dt), sp(ch, 't1z', t1z, 25, S.dt));
  R(ch, 'tail2', 0, sp(ch, 't2y', t1y * 1.1, 11, S.dt), sp(ch, 't2z', t1z, 11, S.dt));
};
POSE.mech = (ch, cfg, S, u) => {
  ch.u = u; quadLegs(ch, cfg, S, 260);
  const pitch = bodyMotion(ch, cfg, S, 'body');
  for (const gn of cfg.guns) { R(ch, gn, 0, 0, sp(ch, gn, S.aimAmt * S.a * 0.95 - pitch, 70, S.dt)); Pos(ch, gn, -S.kick * 0.06, 0); }
  R(ch, 'rSpine', 0, 0, sp(ch, 'rSpine', -pitch * 0.5 + S.chg * 0.12 - S.kick * 0.2 + S.hurt * 0.3, 60, S.dt));
  R(ch, 'rHead', 0, sp(ch, 'rhy', (1 - S.mv) * 0.2 * Math.sin(S.t * 0.35), 18, S.dt), sp(ch, 'rHead', S.aimAmt * S.a * 0.3, 40, S.dt));
};
POSE.tank = (ch, cfg, S, u) => {
  const vib = S.mv * (Math.sin(S.t * 47) * 0.0025 + Math.sin(S.t * 13) * 0.002);
  Pos(ch, 'hull', -S.kick * 0.02, vib + Math.sin(S.t * 2) * 0.0015);
  const rock = sp(ch, 'hull', S.kick * 0.07 - S.mv * 0.015 + S.hurt * 0.06 + S.air * 0.1, 70, S.dt);
  R(ch, 'hull', 0, 0, rock);
  R(ch, 'turret', 0, sp(ch, 'tury', (1 - S.aimAmt) * 0.06 * Math.sin(S.t * 0.4), 20, S.dt), 0);
  R(ch, 'barrel', 0, 0, sp(ch, 'barrel', clamp(S.aimAmt * S.a, -0.15, 1.25) - rock * 0.5, 60, S.dt)); Pos(ch, 'barrel', -S.kick * 0.07, 0);
  R(ch, 'hatch', 0, 0, sp(ch, 'hatch', S.mv * 0.12 * Math.sin(S.t * 9) + S.kick * 0.4 + S.hurt * 0.3, 35, S.dt));
  R(ch, 'sSpine', 0, sp(ch, 'ssy', (1 - S.mv) * 0.15 * Math.sin(S.t * 0.45), 18, S.dt), sp(ch, 'sSpine', S.aimAmt * S.a * 0.15 - S.kick * 0.25 + S.chg * 0.12 - rock, 50, S.dt));
  Pos(ch, 'sSpine', 0, -S.hurt * 0.06 - S.chg * 0.015);
  R(ch, 'sHead', 0, 0, sp(ch, 'sHead', S.aimAmt * S.a * 0.3 + Math.sin(S.t * 0.8) * 0.03, 40, S.dt));
};
POSE.humanoid = (ch, cfg, S, u) => {
  ch.u = u;
  const s = Math.sin(S.ph), c = Math.cos(S.ph), mv = S.mv * (cfg.glide ? 0.35 : 1);
  const bob = -Math.abs(c) * (cfg.heavy ? 0.018 : 0.012) * mv + Math.sin(S.t * 1.8) * (cfg.glide ? 0.012 : 0.004);
  Pos(ch, 'hips', 0, bob - S.chg * 0.01);
  R(ch, 'hips', 0, sp(ch, 'hipy', mv * 0.08 * s, 60, S.dt), 0);
  for (const [sd, sg] of [['L', 1], ['R', -1]]) {
    R(ch, 'leg' + sd, 0, 0, sp(ch, 'leg' + sd, mv * 0.5 * s * sg + S.air * 0.4 - S.chg * 0.08, 120, S.dt));
    R(ch, 'shin' + sd, 0, 0, sp(ch, 'shin' + sd, -mv * 0.75 * Math.max(0, c * sg) - S.air * 0.6 - S.chg * 0.12, 120, S.dt));
    if (mv > 0.5 && (c * sg < 0) && !ch.feet[sd]) { if (cfg.heavy) cam.shake = Math.max(cam.shake, 2.5); part({ x: u.x + fr(-15, 15), y: u.y - 2, vx: fr(-30, 30), vy: -20, k: 'm', c: 'rgba(160,140,120,', s: 5, s2: 14, l: 0.6 }); }
    ch.feet[sd] = c * sg < 0;
  }
  const lean = S.chg * 0.22 - S.kick * 0.45 + S.hurt * 0.35 - mv * 0.05;
  R(ch, 'spine', 0, sp(ch, 'spy', -mv * 0.1 * s + (1 - mv) * 0.08 * Math.sin(S.t * 0.4), 40, S.dt), sp(ch, 'spine', lean * 0.5, 60, S.dt));
  R(ch, 'chest', 0, 0, sp(ch, 'chest', lean * 0.5 + Math.sin(S.t * 1.8) * 0.015, 60, S.dt));
  R(ch, 'head', 0, sp(ch, 'hdy', (1 - mv) * 0.25 * Math.sin(S.t * 0.3), 15, S.dt), sp(ch, 'head', S.aimAmt * S.a * 0.28 - lean * 0.4 + S.hurt * 0.2, 40, S.dt));
  if (cfg.atk === 'slam') {
    const up = S.chg * 2.5 + S.aimAmt * 0.25, slam = -S.kick * 0.8;
    for (const sd of ['L', 'R']) { R(ch, 'arm' + sd, 0, 0, sp(ch, 'arm' + sd, up + slam - mv * 0.35 * s * (sd === 'L' ? 1 : -1), 75, S.dt)); R(ch, 'fore' + sd, 0, 0, sp(ch, 'fore' + sd, S.chg * 0.6 + 0.12 + S.hurt * 0.2, 75, S.dt)); }
  } else {
    R(ch, 'armL', 0, 0, sp(ch, 'armL', S.aimAmt * 0.12 + S.chg * 0.55 - S.kick * 0.35 + 0.03 * Math.sin(S.t), 70, S.dt));
    R(ch, 'foreL', 0, 0, sp(ch, 'foreL', S.chg * 0.25 + S.kick * 0.2, 70, S.dt));
    R(ch, 'armR', 0, 0, sp(ch, 'armR', S.aimAmt * S.a * 0.35 + S.kick * 0.6 + 0.05 * Math.sin(S.t * 1.1), 60, S.dt));
    R(ch, 'foreR', 0, 0, sp(ch, 'foreR', S.kick * 0.3, 60, S.dt));
  }
  R(ch, 'robe', 0, sp(ch, 'roby', Math.sin(S.t * 1.3) * 0.06, 20, S.dt), sp(ch, 'robe', -bob * 3 + mv * 0.1 * s + S.kick * 0.1 + Math.sin(S.t * 1.6) * 0.04, 22, S.dt));
};
POSE.mini = (ch, cfg, S, u) => {
  const s = Math.sin(S.ph), c = Math.cos(S.ph);
  const hop = S.mv * Math.abs(s) * 0.05;
  Pos(ch, 'hips', 0, hop + Math.sin(S.t * 2.4) * 0.006 - S.chg * 0.02);
  for (const [sd, sg] of [['L', 1], ['R', -1]]) R(ch, 'leg' + sd, 0, 0, sp(ch, 'leg' + sd, S.mv * 0.6 * s * sg + S.air * 0.5, 150, S.dt));
  const lean = S.chg * 0.2 - S.kick * 0.35 + S.hurt * 0.4 - S.mv * 0.12;
  R(ch, 'spine', 0, sp(ch, 'spy', -S.mv * 0.15 * s, 60, S.dt), sp(ch, 'spine', lean, 70, S.dt));
  R(ch, 'head', 0, sp(ch, 'hdy', (1 - S.mv) * 0.3 * Math.sin(S.t * 0.45), 18, S.dt), sp(ch, 'head', S.aimAmt * S.a * 0.25 - lean * 0.5 + S.mv * 0.05 * Math.sin(S.ph * 2), 40, S.dt));
  let wz;
  if (cfg.atk === 'bazooka') { wz = S.aimAmt * S.a * 0.9 - S.kick * 0.25; Pos(ch, 'armL', -S.kick * 0.05, 0); }
  else if (cfg.atk === 'stab') wz = S.aimAmt * (S.a + 0.6) * 0.6 + S.chg * 1.3 - S.kick * 1.6 - S.mv * 0.3 * s;
  else wz = S.aimAmt * 0.3 + S.chg * 1.5 - S.kick * 0.9 - S.mv * 0.3 * s;
  R(ch, 'armL', 0, 0, sp(ch, 'armL', wz, 90, S.dt));
  R(ch, 'armR', 0, 0, sp(ch, 'armR', S.mv * 0.45 * s + S.chg * 0.3 + S.hurt * 0.4, 80, S.dt));
};
POSE.spider = (ch, cfg, S, u) => {
  ch.u = u;
  const offs = [0, PI, PI, 0];
  for (let i = 0; i < 4; i++) {
    const p = S.ph + offs[i], lift = Math.max(0, Math.cos(p)), zs = (i === 0 || i === 2) ? 1 : -1;
    const tap = (1 - S.mv) * 0.05 * Math.max(0, Math.sin(S.t * 3 + i * 1.7));
    R(ch, 'leg' + i, sp(ch, 'lx' + i, (S.mv * 0.35 * lift + tap + S.air * 0.4) * zs, 140, S.dt), 0, sp(ch, 'lz' + i, S.mv * 0.35 * Math.sin(p) - S.chg * 0.1 * (i < 2 ? -1 : 1), 140, S.dt));
  }
  Pos(ch, 'body', -S.kick * 0.05, -Math.abs(Math.cos(S.ph)) * 0.03 * S.mv + Math.sin(S.t * 3) * 0.008 - S.chg * 0.04);
  R(ch, 'body', 0, sp(ch, 'by', (1 - S.mv) * 0.2 * Math.sin(S.t * 0.5), 20, S.dt), sp(ch, 'body', S.aimAmt * S.a * 0.55 - S.kick * 0.35 + S.hurt * 0.35, 70, S.dt));
};

// ================= SIM LOOP =================
let last = performance.now(), acc = 0, time = 0;
function frame(now) {
  requestAnimationFrame(frame);
  let dt = Math.min(0.1, (now - last) / 1000); last = now; time += dt;
  if (B && !B.paused) { acc += dt; let n = 0; while (acc >= DT && n < 24) { simStep(DT); acc -= DT; n++; } if (n >= 24) acc = 0; }
  updateParticles(dt);
  for (let i = fx3.length - 1; i >= 0; i--) { const e = fx3[i]; if (e.dead || !e.upd(dt)) { dispose3(e.o); fx3.splice(i, 1); } }
  if (B && B.projs) for (const p of B.projs) if (p.mesh) { p.mesh.position.set(p.x, -p.y, 50); p.mesh.rotation.z = Math.atan2(-p.vy, p.vx); if (p.vis === 'meteor' || p.vis === 'rock') { p.mesh.rotation.x += dt * 6; p.mesh.rotation.y += dt * 4; } else if (p.vis === 'missile' || p.vis === 'shell') p.mesh.rotation.x += dt * 10; else if (p.vis === 'plasma') { const r = p.mesh.getObjectByName('ring'); if (r) r.rotation.y += dt * 12; } else if (p.vis === 'ice') p.mesh.rotation.x += dt * 8; }
  updateCamera(dt);
  updateChars(dt);
  auraFrame(dt); zonesFrame(dt);
  render();
  if (B) updateHUD(dt);
}
function simStep(dt) {
  B.t += dt; B.phaseT += dt;
  for (let i = 0; i < B.tasks.length; i++) { const k = B.tasks[i]; if (k.t <= B.t) { B.tasks.splice(i--, 1); k.fn(); } }
  for (const p of B.projs) if (p.alive) stepProj(p, dt);
  for (const p of B.projs) if (!p.alive && p.mesh) { dispose3(p.mesh); p.mesh = null; }
  B.projs = B.projs.filter(p => p.alive);
  stepWalkers(dt);
  stepUnits(dt);
  const u = B.active;
  switch (B.phase) {
    case 'intro': if (B.phaseT > 2.2 && U.every(v => !v.air || v.dead)) { if (B.mode === 'online') B.phase = 'ready'; else nextTurn(); } if (B.phaseT > 6 && B.mode !== 'online') nextTurn(); break;
    case 'ready': if (B.phaseT > 0.3) nextTurn(); break;
    case 'skip': if (B.phaseT > 0.9) { B.usedDelay = 0; endTurnAfterQuiet(); } break;
    case 'aim':
      B.turnT += dt; B.timer -= dt;
      if (u.ctrl === 'ai') aiStep(dt);
      else {
        if (input.l) walk(u, -1, dt); else if (input.r) walk(u, 1, dt);
        if (input.up || input.dn) { input.rep -= dt; if (input.rep <= 0) { u.ang = clamp(u.ang + (input.up ? 1 : -1), u.angMin, u.angMax); input.rep = input.first ? 0.25 : 0.05; input.first = false; netMove(u); } }
        if (B.charging) { B.pow += CHARGE * dt; if (B.pow >= 100) { B.pow = 100; fireLocal(u, u.skills[u.sk], u.ang, 100); } }
      }
      if (B.phase === 'aim' && B.timer <= 0) { if (B.charging) fireLocal(u, u.skills[u.sk], u.ang, B.pow); else fireLocal(u, null, u.ang, 0); }
      break;
    case 'remote': B.turnT += dt; B.timer = Math.max(0, B.timer - dt); if (B.phaseT > TURN_TIME + 20) netLost(); break;
    case 'fire':
      if (!B.projs.length && !B.tasks.length && !B.walkers.length && U.every(v => v.dead || !v.air)) { B.quiet += dt; if (B.quiet > 0.45) showResult(); } else B.quiet = 0;
      if (B.phase === 'fire' && B.phaseT > 14) showResult();
      break;
    case 'result': if (B.phaseT > (B.lastSid ? 1.8 : 0.5)) endTurnAfterQuiet(); break;
    case 'waitsnap': if (B.pendingSnap && B.pendingSnap.n === B.turnNo) { applySnap(B.pendingSnap); nextTurn(); } else if (B.phaseT > 15) netLost(); break;
  }
}
function showResult() {
  B.phase = 'result'; B.phaseT = 0;
  if (!B.lastSid) return;
  const me = B.myTeam ?? 0, mine = B.active && B.active.team === me;
  if (B.turnDmg > 0) { banner(B.turnKO ? (B.turnKO > 1 ? B.turnKO + '× K.O.!' : 'K.O.!') : 'HIT!', B.turnDmg + ' damage', 1.7); el.banner.style.color = mine ? '#ffe27a' : '#ff8fa0'; }
  else if (B.turnFF > 0) { banner('FRIENDLY FIRE', B.turnFF + ' damage to own side', 1.7); el.banner.style.color = '#ffb36b'; }
  else { banner('MISS', '', 1.2); el.banner.style.color = '#cfd6ea'; }
}
function endTurnAfterQuiet() { el.banner.style.color = ''; B.phase = 'ending'; endTurn(); }

// ================= RENDER =================
function updateCamera(dt) {
  if (!B) return;
  cam.hold = Math.max(0, cam.hold - dt);
  if (cam.hold <= 0) {
    let fx = null, fy = null;
    const pr = B.projs.find(p => p.alive);
    if (pr) { fx = pr.x; fy = Math.max(pr.y, 150); }
    else if (B.walkers.length) { fx = B.walkers[0].x; fy = B.walkers[0].y; }
    else if (B.focus && (B.phase === 'result' || B.focus.t > 0)) { if (B.phase !== 'result') B.focus.t -= dt; fx = B.focus.x; fy = B.focus.y; }
    else if (B.active && !B.active.dead) { fx = B.active.x + B.active.face * vw * 0.12; fy = ucy(B.active); }
    if (fx !== null) { cam.tx = fx - vw / 2; cam.ty = fy - vh * (pr ? 0.45 : 0.47); }
  }
  cam.tx = clamp(cam.tx, 0, Math.max(0, W - vw)); cam.ty = clamp(cam.ty, -260, H - vh + 20);
  const k = Math.min(1, dt * 4); cam.x += (cam.tx - cam.x) * k; cam.y += (cam.ty - cam.y) * k;
  cam.shake = Math.max(0, cam.shake - dt * 30);
}
function render() {
  const cw = cv.width, ch = cv.height;
  cx = cx0; cx.setTransform(1, 0, 0, 1, 0, 0);
  cfx.setTransform(1, 0, 0, 1, 0, 0); cfx.clearRect(0, 0, cw, ch);
  if (!B || !TC) { cx.fillStyle = '#05070f'; cx.fillRect(0, 0, cw, ch); if (T3) { T3.r.clear(); } return; }
  const sx = cam.shake ? fr(-cam.shake, cam.shake) : 0, sy = cam.shake ? fr(-cam.shake, cam.shake) : 0;
  const ox = cam.x + sx, oy = cam.y + sy;
  // background parallax
  if (BGIMG) {
    const needW = cw + (W - vw) * 0.25 * zoom + 40, needH = ch * 1.18;
    const s = Math.max(needW / BGIMG.width, needH / BGIMG.height), bw = BGIMG.width * s, bh = BGIMG.height * s;
    const bx = -ox * 0.25 * zoom - 20, by = -(oy + 260) / (H - vh + 280) * (bh - ch);
    cx.drawImage(BGIMG, bx, Math.min(0, by), bw, bh);
  } else { cx.fillStyle = '#223'; cx.fillRect(0, 0, cw, ch); }
  const fog = cx.createLinearGradient(0, 0, 0, ch); fog.addColorStop(0, 'rgba(0,0,0,0)'); fog.addColorStop(1, 'rgba(0,0,10,.35)'); cx.fillStyle = fog; cx.fillRect(0, 0, cw, ch);
  cx.setTransform(zoom, 0, 0, zoom, -ox * zoom, -oy * zoom);
  // zones under terrain glow
  for (const z of B.zones) drawZone(z);
  cx.drawImage(TC, 0, 0);
  drawHazard();
  // units
  for (const u of U) drawUnit(u);
  for (const w of B.walkers) if (w.type === 'spider') { const im = IMG.mT; const h = 34, ww = h * im.width / im.height; cx.save(); cx.translate(w.x, w.y); cx.scale(w.face || 1, 1); cx.drawImage(im, -ww / 2, -h + Math.sin(B.t * 30) * 1.5, ww, h); cx.restore(); }
  else if (w.type === 'drone' && !w.mesh) { cx.fillStyle = '#ccc'; cx.fillRect(w.x - 16, w.y - 4, 32, 8); }
  // overlay layer (above the 3D characters): aim, glows, particles, bars
  cx = cfx; cx.setTransform(zoom, 0, 0, zoom, -ox * zoom, -oy * zoom);
  // aim guide
  const a = B.active;
  if (a && !a.dead && (B.phase === 'aim' || B.phase === 'remote')) drawAim(a);
  // projectiles glow (under 3D)
  cx.globalCompositeOperation = 'lighter';
  for (const p of B.projs) { const c = p.vis === 'meteor' || p.vis === 'nuke' ? '#ff6a1a' : p.vis === 'ice' || p.vis === 'sword' ? '#7fe8ff' : p.vis === 'bigsword' ? '#ffcf4a' : p.vis === 'plasma' ? '#3be3ff' : p.vis === 'canister' ? '#b04dff' : p.col || '#ffb347'; const s = (p.vis === 'bigsword' || p.vis === 'nuke') ? 70 : 34; cx.drawImage(glowSpr(c), p.x - s / 2, p.y - s / 2, s, s); if (!T3) { cx.fillStyle = '#fff'; cx.beginPath(); cx.arc(p.x, p.y, 5, 0, TAU); cx.fill(); } }
  cx.globalCompositeOperation = 'source-over';
  drawParticles();
  for (const u of U) drawUnitUI(u);
  cx = cx0;
  // 3D layer
  if (T3) {
    const c = T3.cam; c.left = ox; c.right = ox + vw; c.top = -oy; c.bottom = -(oy + vh); c.updateProjectionMatrix();
    T3.r.render(T3.scene, c);
  }
}
function drawHazard() {
  const y = H - 28, t = time;
  if (THEME.hz === 'lava') { const g = cx.createLinearGradient(0, y - 20, 0, H); g.addColorStop(0, 'rgba(255,120,30,0)'); g.addColorStop(0.4, '#ff6a1a'); g.addColorStop(1, '#a01800'); cx.fillStyle = g; }
  else if (THEME.hz === 'swamp') { const g = cx.createLinearGradient(0, y - 20, 0, H); g.addColorStop(0, 'rgba(60,220,180,0)'); g.addColorStop(0.5, 'rgba(40,160,140,.8)'); g.addColorStop(1, '#0b3a35'); cx.fillStyle = g; }
  else if (THEME.hz === 'void') { const g = cx.createLinearGradient(0, y - 30, 0, H); g.addColorStop(0, 'rgba(120,80,255,0)'); g.addColorStop(1, 'rgba(90,40,200,.85)'); cx.fillStyle = g; }
  else { const g = cx.createLinearGradient(0, y - 30, 0, H); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(230,240,255,.85)'); cx.fillStyle = g; }
  cx.beginPath(); cx.moveTo(0, H + 10); for (let x = 0; x <= W; x += 40) cx.lineTo(x, y + Math.sin(x * 0.02 + t * 2) * 5); cx.lineTo(W, H + 10); cx.fill();
}
function drawZone(z) {
  cx.save(); cx.globalCompositeOperation = 'lighter';
  if (z.type === 'rift') { cx.strokeStyle = `rgba(190,90,255,${0.6 + 0.3 * Math.sin(time * 9)})`; cx.lineWidth = 4; for (const l of z.pts) { cx.beginPath(); cx.moveTo(z.x, z.y); for (const [a, b] of l) cx.lineTo(a, b); cx.stroke(); } cx.drawImage(glowSpr('#b04dff'), z.x - 70, z.y - 70, 140, 140); if (Math.random() < 0.3) part({ x: z.x + fr(-50, 50), y: z.y + fr(-20, 20), vy: -50, k: 'g', c: '#c77dff', s: 6, s2: 1, l: 0.8 }); }
  else if (z.type === 'fire') { if (Math.random() < 0.7) { const x = z.x + fr(-z.r, z.r); part({ x, y: surfaceAt(x, z.y - 80) - 4, vy: fr(-90, -40), k: 'g', c: Math.random() < 0.5 ? '#ff6a1a' : '#ffb02e', s: 14, s2: 2, l: 0.7 }); } }
  else { cx.drawImage(glowSpr('#6a2aff'), z.x - 60, z.y - 60, 120, 120); }
  cx.restore();
}
function drawUnit(u) {
  if (u.dead && u.ch && u.ch.dieT < 2.2) return;
  if (u.dead) { cx.fillStyle = '#6b6b78'; cx.beginPath(); cx.roundRect ? cx.roundRect(u.x - 9, u.y - 24, 18, 24, [8, 8, 0, 0]) : cx.rect(u.x - 9, u.y - 24, 18, 24); cx.fill(); cx.fillStyle = '#3a3a44'; cx.fillRect(u.x - 1.5, u.y - 20, 3, 12); cx.fillRect(u.x - 5, u.y - 16, 10, 3); return; }
  const im = IMG[u.img]; if (!im) return;
  const h = u.h, w = h * im.width / im.height;
  if (u.ch) { cx.fillStyle = 'rgba(0,0,0,.33)'; cx.beginPath(); cx.ellipse(u.x, u.y, w * 0.34, 6, 0, 0, TAU); cx.fill(); return; }
  cx.save(); cx.translate(u.x, u.y);
  cx.fillStyle = 'rgba(0,0,0,.33)'; cx.beginPath(); cx.ellipse(0, 0, w * 0.36, 6, 0, 0, TAU); cx.fill();
  cx.rotate(u.tilt);
  const flip = u.face * (FACE[u.img] || 1);
  const bob = u.walk > 0 ? Math.abs(Math.sin(time * 16)) * -4 : Math.sin(time * 2.4 + u.bob) * 1.4;
  u.walk = Math.max(0, u.walk - 1 / 60);
  cx.scale(flip, 1);
  if (B.active === u && B.phase !== 'over') { cx.globalCompositeOperation = 'lighter'; cx.drawImage(glowSpr(u.team === (B.myTeam ?? 0) ? '#3b7bff' : '#ff3b5c'), -w * 0.6, -h * 0.9, w * 1.2, h * 1.1); cx.globalCompositeOperation = 'source-over'; }
  cx.drawImage(im, -w / 2, -h + 6 + bob, w, h);
  if (u.hit > 0) { cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = Math.min(1, u.hit * 3); cx.drawImage(im, -w / 2, -h + 6 + bob, w, h); cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over'; }
  if (u.frozen) { cx.fillStyle = 'rgba(170,240,255,.35)'; cx.strokeStyle = 'rgba(220,250,255,.8)'; cx.lineWidth = 2; cx.beginPath(); cx.rect(-w * 0.45, -h * 0.95, w * 0.9, h * 0.95); cx.fill(); cx.stroke(); }
  cx.restore();
  if (u.sealed) { cx.save(); cx.strokeStyle = '#ffcf4a'; cx.lineWidth = 3; cx.globalAlpha = 0.6 + 0.3 * Math.sin(time * 6); cx.beginPath(); cx.ellipse(u.x, u.y - 4, w * 0.5, 12, 0, 0, TAU); cx.stroke(); cx.restore(); }
}
function drawUnitUI(u) {
  if (u.dead) return;
  const y = u.y - u.h - 14, bw = u.kind === 'boss' ? 110 : u.kind === 'hero' ? 70 : 52;
  cx.fillStyle = 'rgba(0,0,0,.6)'; cx.fillRect(u.x - bw / 2 - 2, y - 2, bw + 4, 10);
  const mine = u.team === (B.myTeam ?? 0);
  cx.fillStyle = mine ? '#4fa3ff' : '#ff4d6d'; cx.fillRect(u.x - bw / 2, y, bw * Math.max(0, u.hp / u.max), 6);
  if (u.kind !== 'minion') { cx.fillStyle = '#d07bff'; cx.fillRect(u.x - bw / 2, y + 6, bw * u.ss / 100, 2); }
  cx.font = '800 11px Nunito,sans-serif'; cx.textAlign = 'center'; cx.lineWidth = 3; cx.strokeStyle = 'rgba(0,0,0,.8)'; cx.fillStyle = '#fff';
  const nm = u.kind === 'hero' && B.mode === 'online' ? (u.ctrl === 'remote' ? 'Friend' : 'You') : u.name;
  cx.strokeText(nm, u.x, y - 5); cx.fillText(nm, u.x, y - 5);
  if (u.burn > 0 || u.frozen || u.sealed) { const s = (u.burn > 0 ? 'Burn ' : '') + (u.frozen ? 'Frozen ' : '') + (u.sealed ? 'Sealed' : ''); cx.fillStyle = '#ffd08a'; cx.strokeText(s, u.x, y - 18); cx.fillText(s, u.x, y - 18); }
  if (B.active === u && B.phase !== 'over') { const by = y - 30 + Math.sin(time * 6) * 4; cx.fillStyle = '#ffc94a'; cx.beginPath(); cx.moveTo(u.x - 8, by - 10); cx.lineTo(u.x + 8, by - 10); cx.lineTo(u.x, by); cx.fill(); }
}
function drawAim(u) {
  const m = { x: u.x, y: ucy(u) };
  cx.save();
  // protractor arc
  cx.globalAlpha = 0.5; cx.strokeStyle = '#ffffff'; cx.lineWidth = 2; cx.setLineDash([4, 6]);
  const a0 = -u.angMax * PI / 180, a1 = -u.angMin * PI / 180;
  cx.beginPath(); if (u.face > 0) cx.arc(m.x, m.y, 64, a0, a1); else cx.arc(m.x, m.y, 64, PI - a1, PI - a0); cx.stroke(); cx.setLineDash([]);
  if (u.lastAng != null) { const la = u.lastAng * PI / 180; cx.globalAlpha = 0.35; cx.strokeStyle = '#ffc94a'; cx.beginPath(); cx.moveTo(m.x, m.y); cx.lineTo(m.x + Math.cos(la) * 90 * u.face, m.y - Math.sin(la) * 90); cx.stroke(); }
  const a = u.ang * PI / 180, L = 110;
  cx.globalAlpha = 1; const g = cx.createLinearGradient(m.x, m.y, m.x + Math.cos(a) * L * u.face, m.y - Math.sin(a) * L);
  g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, u.ctrl === 'me' ? '#ffe27a' : '#ff8a9a'); cx.strokeStyle = g; cx.lineWidth = 4;
  cx.beginPath(); cx.moveTo(m.x, m.y); cx.lineTo(m.x + Math.cos(a) * L * u.face, m.y - Math.sin(a) * L); cx.stroke();
  cx.fillStyle = cx.strokeStyle; cx.beginPath(); cx.arc(m.x + Math.cos(a) * L * u.face, m.y - Math.sin(a) * L, 5, 0, TAU); cx.fillStyle = '#fff'; cx.fill();
  cx.restore();
}
function updateParticles(dt) {
  for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; p.l -= dt; if (p.l <= 0) { P.splice(i, 1); continue; } p.vy += p.g * dt; if (p.drag) { p.vx *= 1 - p.drag * dt; p.vy *= 1 - p.drag * dt; } p.x += p.vx * dt; p.y += p.vy * dt; }
}
function drawParticles() {
  for (const p of P) if (p.k === 'm') { const k = 1 - p.l / p.ml, s = p.s + (p.s2 - p.s) * k; cx.fillStyle = p.c + (0.55 * (1 - k)).toFixed(3) + ')'; cx.beginPath(); cx.arc(p.x, p.y, s, 0, TAU); cx.fill(); }
  cx.globalCompositeOperation = 'lighter';
  for (const p of P) {
    const k = 1 - p.l / p.ml;
    if (p.k === 'g') { const s = p.s + (p.s2 - p.s) * k; cx.globalAlpha = Math.min(1, p.l / p.ml * 1.6); cx.drawImage(glowSpr(p.c), p.x - s, p.y - s, s * 2, s * 2); }
    else if (p.k === 'b') { cx.globalAlpha = p.l / p.ml; cx.strokeStyle = p.c; cx.lineWidth = p.w * 2.5; cx.shadowColor = p.c; cx.beginPath(); p.pts.forEach(([x, y], i) => i ? cx.lineTo(x, y) : cx.moveTo(x, y)); cx.stroke(); cx.strokeStyle = '#fff'; cx.lineWidth = p.w * 0.8; cx.stroke(); }
    else if (p.k === 'L') { cx.globalAlpha = p.l / p.ml; cx.strokeStyle = p.c; cx.lineCap = 'round'; cx.lineWidth = p.w * (0.6 + 0.4 * Math.sin(time * 40)); cx.beginPath(); cx.moveTo(p.x, p.y); cx.lineTo(p.x2, p.y2); cx.stroke(); }
    else if (p.k === 'P') { cx.globalAlpha = Math.min(1, p.l / p.ml * 1.5); const w = p.w * (1 - k * 0.5); const g = cx.createLinearGradient(p.x - w, 0, p.x + w, 0); g.addColorStop(0, 'rgba(255,200,80,0)'); g.addColorStop(0.5, '#fff6cc'); g.addColorStop(1, 'rgba(255,200,80,0)'); cx.fillStyle = g; cx.fillRect(p.x - w, p.y - 1400, w * 2, 1400 + 140); }
  }
  cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over';
  cx.textAlign = 'center';
  for (const p of P) if (p.k === 't') { cx.globalAlpha = Math.min(1, p.l * 2); cx.font = `400 ${p.s}px "Lilita One",sans-serif`; cx.lineWidth = 4; cx.strokeStyle = '#000'; cx.strokeText(p.str, p.x, p.y); cx.fillStyle = p.c; cx.fillText(p.str, p.x, p.y); }
  cx.globalAlpha = 1;
}

// ================= HUD =================
const el = { hud: $('#hud'), wind: $('#windArrow i'), windV: $('#windVal'), timer: $('#timer'), fuel: $('#fuelBar'), pow: $('#powBar'), powT: $('#powTxt'), last: $('#lastMark'), ang: $('#angTxt'), dial: $('#dialCv'), skills: $('#skills'), order: $('#order'), banner: $('#banner'), tip: $('#tip'), panel: $('#panel'), fire: $('#fire'), gold: $('#goldTag'), mini: $('#mini') };
let bannerT = 0, tipT = 0, lastHud = '';
function banner(a, b, t = 1.4) { el.banner.innerHTML = esc(a) + (b ? '<small>' + esc(b) + '</small>' : ''); el.banner.classList.add('on'); bannerT = t; }
function tip(s, t = 4) { el.tip.textContent = s; el.tip.classList.add('on'); tipT = t; }
function viewUnit() { const a = B.active; if (a && a.ctrl === 'me') return a; return U.find(u => u.ctrl === 'me' && !u.dead) || a; }
function updateHUD(dt) {
  bannerT -= dt; if (bannerT <= 0) el.banner.classList.remove('on');
  tipT -= dt; if (tipT <= 0) el.tip.classList.remove('on');
  const w = B.wind; const wl = Math.min(1, Math.abs(w) / 14) * 34;
  el.wind.style.width = wl * 2 + 'px'; el.wind.style.left = (35 - (w < 0 ? wl * 2 : 0) + (w < 0 ? 0 : 0)) + 'px';
  el.wind.style.left = (w >= 0 ? 35 : 35 - wl * 2) + 'px';
  el.wind.dataset.d = w >= 0 ? 'r' : 'l';
  el.windV.textContent = (w > 0 ? '→ ' : w < 0 ? '← ' : '') + Math.abs(w);
  const a = B.active, mine = a && a.ctrl === 'me' && B.phase === 'aim';
  el.timer.textContent = Math.max(0, Math.ceil(B.timer)); el.timer.classList.toggle('low', B.timer < 6 && (B.phase === 'aim' || B.phase === 'remote'));
  el.panel.classList.toggle('off', !mine);
  const vu = mine ? a : (a && (B.phase === 'aim' || B.phase === 'remote' || B.phase === 'fire') ? a : viewUnit());
  if (vu) {
    el.fuel.style.transform = `scaleX(${vu.fuel / 100})`;
    el.ang.textContent = Math.round(vu.ang) + '°';
    const showPow = (B.phase === 'aim' && (B.charging || mine)) ? B.pow : (B.phase === 'fire' ? (vu.lastPow > 0 ? vu.lastPow : 0) : 0);
    el.pow.style.width = showPow + '%'; el.powT.textContent = Math.round(showPow);
    if (vu.lastPow >= 0) { el.last.style.left = `calc(${vu.lastPow}% - 1px)`; el.last.style.opacity = 1; } else el.last.style.opacity = 0;
    drawDial(vu);
  }
  el.fire.classList.toggle('chg', !!(B.charging && mine));
  if (a && a.ctrl === 'me') { const bs = el.skills.children; for (let i = 0; i < bs.length; i++) { const sid = a.skills[i]; bs[i].classList.toggle('on', i === a.sk); if (SK[sid].ss) { bs[i].disabled = a.ss < 100; const bar = bs[i].querySelector('.ssb'); if (bar) bar.style.width = a.ss + '%'; } } }
  el.gold.textContent = (B.mode === 'camp' ? (save.gold + B.goldEarned) : 'VS') + (B.mode === 'camp' ? ' G' : '');
  drawMini(dt);
}
function drawDial(u) {
  const c = el.dial, g = c.getContext('2d'), s = c.width, r = s * 0.42;
  g.clearRect(0, 0, s, s); g.save(); g.translate(s / 2, s * 0.6);
  g.strokeStyle = 'rgba(255,255,255,.25)'; g.lineWidth = 6; g.beginPath(); g.arc(0, 0, r, PI, TAU); g.stroke();
  g.strokeStyle = '#ffc94a'; g.lineWidth = 6; const a0 = -u.angMax * PI / 180, a1 = -u.angMin * PI / 180;
  g.beginPath(); if (u.face > 0) g.arc(0, 0, r, a0, Math.min(a1, 0.2)); else g.arc(0, 0, r, PI - Math.min(a1, 0.2), PI - a0); g.stroke();
  const a = u.ang * PI / 180; g.strokeStyle = '#fff'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * r * u.face, -Math.sin(a) * r); g.stroke();
  g.restore();
}
let miniBase = null;
function drawMini(dt) {
  const c = el.mini, g = c.getContext('2d'), cw = c.width, ch = c.height, sx = cw / W, sy = ch / H;
  MINI_T -= dt;
  if (!miniBase || MINI_T <= 0) { miniBase = miniBase || mk(cw, ch); const m = miniBase.getContext('2d'); m.clearRect(0, 0, cw, ch); m.drawImage(TC, 0, 0, cw, ch); MINI_T = 0.6; }
  g.clearRect(0, 0, cw, ch); g.fillStyle = 'rgba(10,16,40,.7)'; g.fillRect(0, 0, cw, ch); g.drawImage(miniBase, 0, 0);
  for (const u of U) { if (u.dead) continue; g.fillStyle = u.team === (B.myTeam ?? 0) ? '#5ab0ff' : '#ff5a72'; const r = u === B.active ? 6 : 4; g.beginPath(); g.arc(u.x * sx, ucy(u) * sy, r, 0, TAU); g.fill(); if (u === B.active) { g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke(); } }
  for (const p of B.projs) { g.fillStyle = '#fff'; g.fillRect(p.x * sx - 2, p.y * sy - 2, 4, 4); }
  g.strokeStyle = '#ffc94a'; g.lineWidth = 2; g.strokeRect(cam.x * sx, cam.y * sy, vw * sx, vh * sy);
}
// every unit acts exactly once per round; sides alternate, heroes and bosses lead their side
function roundOrder(start) {
  const side = t => U.filter(u => !u.dead && u.team === t).sort((a, b) => (a.kind === 'minion') - (b.kind === 'minion') || a.id - b.id);
  const a = side(start), b = side(1 - start), q = [];
  for (let i = 0; i < Math.max(a.length, b.length); i++) { if (a[i]) q.push(a[i].id); if (b[i]) q.push(b[i].id); }
  return q;
}
function buildRound() { B.round = (B.round || 0) + 1; B.queue = roundOrder((B.round + 1) % 2); }
function updateOrder() {
  if (!B) return;
  const ids = [...(B.active && !B.active.dead ? [B.active.id] : []), ...(B.queue || []).filter(id => U[id] && !U[id].dead), ...roundOrder(B.round % 2)];
  const list = ids.slice(0, 7).map(id => U[id]);
  const my = B.myTeam ?? 0;
  el.order.innerHTML = list.map((u, i) => `<div class="ch ${u.team === my ? 'a' : 'e'} ${u === B.active && i === 0 ? 'now' : ''}"><img alt="" src="${assetUrl(u.img)}" style="transform:scaleX(${(FACE[u.img] || 1) * (u.team === my ? 1 : -1)})"><b>${i === 0 && u === B.active ? 'NOW' : i}</b></div>`).join('');
}
function buildSkillBar() {
  const a = B && B.active && B.active.ctrl === 'me' ? B.active : (B ? U.find(u => u.ctrl === 'me') : null);
  if (!a) { el.skills.innerHTML = ''; return; }
  el.skills.innerHTML = a.skills.map((sid, i) => { const s = SK[sid]; return `<button class="sk ${s.ss ? 'ss' : ''} ${i === a.sk ? 'on' : ''}" data-i="${i}" title="${esc(s.d || '')}"><b class="t">${s.ss ? 'SS ' : ''}${esc(s.n)}</b><small>${esc(s.cn || '')}</small>${s.ss ? '<i class="ssb"></i>' : ''}</button>`; }).join('');
}
el.skills.addEventListener('click', e => { const b = e.target.closest('.sk'); if (!b || !B) return; const a = B.active; if (!a || a.ctrl !== 'me' || B.phase !== 'aim' || B.charging) return; const i = +b.dataset.i; if (SK[a.skills[i]].ss && a.ss < 100) return; a.sk = i; tip(SK[a.skills[i]].n + ' — ' + (SK[a.skills[i]].d || ''), 2.2); });

// ================= INPUT =================
const input = { l: 0, r: 0, up: 0, dn: 0, rep: 0, first: true };
function hold(id, key) {
  const b = $(id);
  const on = e => { e.preventDefault(); audioInit(); input[key] = 1; input.rep = 0; input.first = true; };
  const off = () => { input[key] = 0; };
  b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointerleave', off); b.addEventListener('pointercancel', off);
}
hold('#bL', 'l'); hold('#bR', 'r'); hold('#bU', 'up'); hold('#bD', 'dn');
let fireDownAt = 0;
function myTurn() { return B && B.phase === 'aim' && B.active && B.active.ctrl === 'me'; }
function fireDown() { audioInit(); if (!myTurn()) return; if (B.charging) { fireLocal(B.active, B.active.skills[B.active.sk], B.active.ang, B.pow); return; } B.charging = true; B.pow = 0; fireDownAt = performance.now(); sfx('tick'); }
function fireUp() { if (!myTurn() || !B.charging) return; if (performance.now() - fireDownAt > 220) fireLocal(B.active, B.active.skills[B.active.sk], B.active.ang, B.pow); }
el.fire.addEventListener('pointerdown', e => { e.preventDefault(); fireDown(); });
el.fire.addEventListener('pointerup', e => { e.preventDefault(); fireUp(); });
addEventListener('keydown', e => {
  if (!B || e.repeat && e.code === 'Space') return;
  if (e.code === 'ArrowLeft') input.l = 1; else if (e.code === 'ArrowRight') input.r = 1;
  else if (e.code === 'ArrowUp') { input.up = 1; input.rep = 0; input.first = true; } else if (e.code === 'ArrowDown') { input.dn = 1; input.rep = 0; input.first = true; }
  else if (e.code === 'Space') { e.preventDefault(); fireDown(); }
  else if (/^Digit[1-5]$/.test(e.code) && myTurn() && !B.charging) { const i = +e.code.slice(5) - 1, a = B.active; if (a.skills[i] && !(SK[a.skills[i]].ss && a.ss < 100)) { a.sk = i; buildSkillBar(); } }
});
addEventListener('keyup', e => { if (e.code === 'ArrowLeft') input.l = 0; else if (e.code === 'ArrowRight') input.r = 0; else if (e.code === 'ArrowUp') input.up = 0; else if (e.code === 'ArrowDown') input.dn = 0; else if (e.code === 'Space') fireUp(); });
// drag to pan
let drag = null;
cv.addEventListener('pointerdown', e => { audioInit(); drag = { x: e.clientX, y: e.clientY, cx: cam.x, cy: cam.y }; });
addEventListener('pointermove', e => { if (!drag || !B) return; const dx = (e.clientX - drag.x) * dpr / zoom, dy = (e.clientY - drag.y) * dpr / zoom; if (Math.abs(dx) + Math.abs(dy) > 6) { cam.tx = drag.cx - dx; cam.ty = drag.cy - dy; cam.x = cam.tx; cam.y = cam.ty; cam.hold = 2.5; } });
addEventListener('pointerup', () => { drag = null; });
el.mini.addEventListener('pointerdown', e => { if (!B) return; const r = el.mini.getBoundingClientRect(); cam.tx = (e.clientX - r.left) / r.width * W - vw / 2; cam.ty = (e.clientY - r.top) / r.height * H - vh / 2; cam.hold = 3; });
$('#pauseBtn').addEventListener('click', () => pauseMenu());
function fireLocal(u, sid, ang, pow) {
  if (B.phase !== 'aim' || B.fired) return;
  const seed = (Math.random() * 2 ** 31) | 0;
  if (B.mode === 'online') netFire(u, sid, ang, pow, seed);
  reseed(seed); doFire(u, sid, ang, pow);
}

// ================= ONLINE (room capability) =================
const NET = { room: null, sub: null, code: '', role: '', started: false, timers: [], unsubs: [], gotStart: false, gotAck: false, seenFire: -1, lastMv: 0, peers: 0 };
(async () => { try { if (window.claude && claude.use) NET.room = await claude.use('room'); } catch (e) { NET.room = null; } })();
function netClear() { NET.timers.forEach(clearInterval); NET.timers = []; NET.unsubs.forEach(f => { try { f(); } catch (e) { } }); NET.unsubs = []; if (NET.sub) { try { NET.sub.leave(); } catch (e) { } } NET.sub = null; NET.started = false; NET.gotStart = false; NET.gotAck = false; }
function emit(t, d) { if (NET.sub) NET.sub.emit(t, d).catch(() => { }); }
function onT(t, fn) { NET.unsubs.push(NET.sub.on(t, m => { if (m.sameTab) return; fn(m.data || {}, m); })); }
const okHero = k => (typeof k === 'string' && HEROES[k]) ? k : 'X';
const okLv = l => ({ w: clamp((l && l.w) | 0, 0, 10), a: clamp((l && l.a) | 0, 0, 10) });
async function netHost(statusEl) {
  netClear(); NET.role = 'host';
  const abc = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; NET.code = Array.from({ length: 4 }, () => abc[Math.random() * abc.length | 0]).join('');
  try { NET.sub = await NET.room.join('rb-' + NET.code.toLowerCase()); } catch (e) { statusEl.textContent = 'Could not open a room (' + (e && e.code || 'error') + ').'; return null; }
  hookPeers();
  onT('hello', d => {
    if (NET.started) { emit('start', NET.startMsg); return; }
    const seed = (Math.random() * 1e9) | 0, map = Math.random() * 4 | 0;
    NET.startMsg = { seed, map, h: { k: save.hero, lv: save.up[save.hero] }, g: { k: okHero(d.k), lv: okLv(d.lv) }, w: Math.round(fr(-8, 8)) };
    emit('start', NET.startMsg); NET.started = true;
    let n = 0; const iv = setInterval(() => { if (NET.gotAck || ++n > 8) { clearInterval(iv); return; } emit('start', NET.startMsg); }, 900); NET.timers.push(iv);
    startOnline(NET.startMsg, 'host');
  });
  onT('ack', () => { NET.gotAck = true; });
  hookGame();
  return NET.code;
}
async function netJoin(code, statusEl) {
  netClear(); NET.role = 'guest'; NET.code = code.toUpperCase();
  try { NET.sub = await NET.room.join('rb-' + NET.code.toLowerCase()); } catch (e) { statusEl.textContent = 'Could not join (' + (e && e.code || 'error') + ').'; return; }
  hookPeers();
  onT('start', d => { emit('ack', {}); if (NET.gotStart) return; NET.gotStart = true; startOnline({ seed: d.seed | 0, map: clamp(d.map | 0, 0, 3), h: { k: okHero(d.h && d.h.k), lv: okLv(d.h && d.h.lv) }, g: { k: okHero(d.g && d.g.k), lv: okLv(d.g && d.g.lv) }, w: clamp(d.w | 0, -14, 14) }, 'guest'); });
  hookGame();
  const hello = () => { if (!NET.gotStart) emit('hello', { k: save.hero, lv: save.up[save.hero] }); };
  hello(); const iv = setInterval(() => { if (NET.gotStart) { clearInterval(iv); return; } hello(); }, 1200); NET.timers.push(iv);
  statusEl.textContent = 'Looking for room ' + NET.code + '…';
}
function hookPeers() {
  NET.unsubs.push(NET.sub.onPeers(ch => {
    NET.peers = ch.peers.filter(p => p.kind === 'viewer').length;
    const s = $('#netPeers'); if (s) s.textContent = NET.peers > 1 ? 'Friend connected' : 'Waiting for your friend…';
    if (B && B.mode === 'online' && !B.over && ch.left.length && NET.peers < 2) { tip('Your friend left the match', 5); setTimeout(() => { if (B && B.mode === 'online' && !B.over && NET.peers < 2) { B.over = true; endBattle('win', 'Friend left'); } }, 6000); }
  }));
}
function hookGame() {
  onT('mv', d => { if (!B || B.mode !== 'online') return; const u = U[d.u | 0]; if (!u || isLocal(u) || u.dead) return; u.x = clamp(+d.x || u.x, 0, W); u.y = clamp(+d.y || u.y, -200, H + 40); u.face = d.f < 0 ? -1 : 1; u.ang = clamp(+d.a || 0, -10, 90); u.fuel = clamp(+d.fu || 0, 0, 100); if (d.s != null && u.skills[d.s | 0]) u.sk = d.s | 0; u.walk = 0.2; });
  onT('fire', d => { if (!B || B.mode !== 'online') return; if ((d.n | 0) !== B.turnNo || NET.seenFire === B.turnNo) return; const u = U[d.u | 0]; if (!u || u !== B.active || isLocal(u)) return; NET.seenFire = B.turnNo; u.x = clamp(+d.x, 0, W); u.y = clamp(+d.y, -200, H + 40); u.face = d.f < 0 ? -1 : 1; u.ang = clamp(+d.a || 0, -10, 90); const sid = d.s && u.skills.includes(d.s) ? d.s : null; if (sid && SK[sid].ss) u.ss = 100; B.phase = 'aim'; B.timer = Math.max(B.timer, 1); B.fired = false; reseed(d.seed | 0); B.pow = clamp(+d.p || 0, 0, 100); doFire(u, sid, u.ang, B.pow); });
  onT('snap', d => { if (!B || B.mode !== 'online' || !Array.isArray(d.us)) return; if ((d.n | 0) !== B.turnNo) return; B.pendingSnap = d; if (B.phase === 'remote') { // missed the fire: jump straight to the result
      if (Array.isArray(d.ops)) for (const o of d.ops.slice(0, 80)) carve(+o[0], +o[1], clamp(+o[2], 0, 160)); applySnap(d); nextTurn(); } });
}
function netMove(u, force) { if (!B || B.mode !== 'online' || !isLocal(u)) return; const now = performance.now(); if (!force && now - NET.lastMv < 110) return; NET.lastMv = now; emit('mv', { u: u.id, x: Math.round(u.x), y: Math.round(u.y), f: u.face, a: Math.round(u.ang), fu: Math.round(u.fuel), s: u.sk }); }
function netFire(u, sid, ang, pow, seed) { const d = { n: B.turnNo, u: u.id, s: sid, a: ang, p: pow, f: u.face, x: u.x, y: u.y, seed }; emit('fire', d); setTimeout(() => emit('fire', d), 300); }
function netSnap() { const d = { n: B.turnNo, w: B.wind, ops: B.ops.slice(-80), us: U.map(u => [Math.round(u.x), Math.round(u.y), Math.max(0, Math.round(u.hp)), u.dead ? 1 : 0, Math.round(u.delay), u.burn, u.burnD, u.frozen, Math.round(u.ss), u.sealed]) }; emit('snap', d); setTimeout(() => emit('snap', d), 400); setTimeout(() => emit('snap', d), 1200); }
function applySnap(d) {
  B.wind = clamp(d.w | 0, -14, 14);
  d.us.forEach((s, i) => { const u = U[i]; if (!u || !Array.isArray(s)) return; u.x = clamp(+s[0], 0, W); u.y = clamp(+s[1], -200, H + 60); const hp = clamp(+s[2], 0, u.max); if (hp < u.hp - 0.5 && !u.dead) txt(u.x, ucy(u) - 40, Math.round(u.hp - hp), '#ffe27a'); u.hp = hp; if (s[3] && !u.dead) killUnit(u); u.delay = +s[4] || 0; u.burn = s[5] | 0; u.burnD = s[6] | 0; u.frozen = s[7] | 0; u.ss = clamp(+s[8], 0, 100); u.sealed = s[9] | 0; });
  B.pendingSnap = null;
}
function netLost() { if (!B || B.over) return; tip('Connection hiccup — waiting for your friend', 4); B.phaseT = 0; if (NET.peers < 2) { B.over = true; endBattle('win', 'Friend disconnected'); } }
function startOnline(d, role) {
  const th = ['jade', 'forest', 'neon', 'lava'][d.map], bg = [0, 3, 1, 2][d.map];
  newBattle({ mode: 'online', seed: d.seed, diff: 5, queue: [], round: 0 });
  genTerrain(th, d.seed); BGIMG = IMG['bg' + bg];
  const me = role === 'host' ? 0 : 1;
  const c = t => t === me ? 'me' : 'remote', ca = t => t === me ? 'ai' : 'remote';
  const h0 = heroUnit(d.h.k, 0, d.h.lv, c(0)), m0 = minionUnit(d.h.k, 0, ca(0), 1.1, 0.75, 0.05);
  const h1 = heroUnit(d.g.k, 1, d.g.lv, c(1)), m1 = minionUnit(d.g.k, 1, ca(1), 1.1, 0.75, 0.05);
  reseed(d.seed + 3);
  spawnLine([h0, m0], 260, 560); spawnLine([m1, h1], W - 560, W - 260);
  U.push(h0, m0, h1, m1);
  U.forEach(u => { u.face = u.team === 0 ? 1 : -1; u.delay = (u.kind === 'hero' ? rr(0, 30) : rr(40, 90)) | 0; });
  B.myTeam = me; B.wind = d.w; B.hero = me ? h1 : h0;
  enterBattle('Online Versus', role === 'host' ? 'You are on the left' : 'You are on the right');
}

// ================= SCREENS =================
const scr = $('#screen');
function showScreen(html, dim = true) { scr.innerHTML = html; scr.classList.toggle('dim', !!html && dim); }
function heroCards(sel) {
  return Object.entries(HEROES).map(([k, h]) => { const lv = save.up[k]; return `<button class="hc ${k === sel ? 'on' : ''}" data-h="${k}"><img alt="${esc(h.name)} riding ${esc(h.mount)}" src="${assetUrl(k)}"><h3 class="t">${esc(h.name)} <span style="opacity:.7;font-size:15px">${h.cn}</span></h3><div class="m">${esc(h.role)} · rides ${esc(h.mount)}</div><div class="muted">Weapon Lv ${lv.w} · Mount Lv ${lv.a}</div><ul>${h.skills.map(s => `<li><b>${SK[s].ss ? 'SS ' : ''}${esc(SK[s].n)}</b> <span>${esc(SK[s].d)}</span></li>`).join('')}</ul></button>`; }).join('');
}
function titleScreen() {
  $('#hud').hidden = true; B = null; netClear();
  showScreen(`<div class="scr"><div class="logo t">REALMBOUND<small>界战 · ARTILLERY LEGENDS</small></div>
  <div class="title-art"><img alt="" src="${assetUrl('W')}" style="left:6%"><img alt="" src="${assetUrl('X')}" style="left:27%;height:88%"><img alt="" src="${assetUrl('T')}" style="left:50%;height:88%"><img alt="" src="${assetUrl('K')}" style="left:72%"></div>
  <div class="row" style="margin-top:6px"><button class="btn t" data-go="camp">Campaign</button><button class="btn b2 t" data-go="online">Online Versus</button><button class="btn b2 t" data-go="armory">Armory</button><button class="btn b2 sm t" data-go="how">How to play</button></div>
  <div class="goldbig t" style="margin-top:6px">${save.gold} G${save.tier ? ' · Ascension ' + save.tier : ''}</div></div>`);
  scr.style.backgroundImage = `linear-gradient(#05070f55,#05070fcc),url(${assetUrl('bg0')})`; scr.style.backgroundSize = 'cover';
}
function heroSelect(next) {
  showScreen(`<div class="scr"><h2 class="t">Choose your hero</h2><div class="heroes">${heroCards(save.hero)}</div><div class="row act"><button class="btn b2 sm t" data-go="title">Back</button><button class="btn t" data-go="${next}">Continue with ${esc(HEROES[save.hero].name)}</button></div></div>`);
}
function stageSelect() {
  showScreen(`<div class="scr"><h2 class="t">Campaign${save.tier ? ' · Ascension ' + save.tier : ''}</h2><p class="muted">Each stage makes the enemy sharper: better aim, more wind reading, more HP. Clear Stage 8 to ascend.</p>
  <div class="stages">${STAGES.map((s, i) => { const lock = i + 1 > save.unlocked; return `<button class="st ${lock ? 'lock' : ''} ${s.boss ? 'boss' : ''}" data-st="${i}" ${lock ? 'disabled' : ''} style="background-image:url(${assetUrl('bg' + s.bg)})"><i>${s.boss ? 'BOSS' : 'Stage'} ${i + 1}${save.cleared[i] ? ' · cleared' : ''}</i><b class="t">${esc(s.n)}</b><small>${s.boss ? esc(BOSSES[s.boss].name) + ' + ' : ''}${s.foes.length} minions</small></button>`; }).join('')}</div>
  <div class="row act"><button class="btn b2 sm t" data-go="hero-camp">Change hero</button><button class="btn b2 sm t" data-go="title">Back</button></div></div>`);
}
const upCost = l => Math.round(120 * Math.pow(1.45, l));
function pips(l) { return '<div class="pips">' + Array.from({ length: 10 }, (_, i) => `<i class="${i < l ? 'on' : ''}"></i>`).join('') + '</div>'; }
function armory() {
  const k = save.hero, h = HEROES[k], lv = save.up[k];
  const row = (id, name, sub, l) => `<div class="up"><div><b>${name}</b><small>${sub}</small>${pips(l)}</div><button class="btn sm t" data-buy="${id}" ${l >= 10 || save.gold < upCost(l) ? 'disabled' : ''}>${l >= 10 ? 'MAX' : upCost(l) + ' G'}</button></div>`;
  showScreen(`<div class="scr" style="max-width:640px"><h2 class="t">Armory</h2><div class="goldbig t">${save.gold} G</div>
  <div class="row" style="margin:6px 0">${Object.keys(HEROES).map(x => `<button class="btn sm ${x === k ? '' : 'b2'} t" data-pick="${x}">${esc(HEROES[x].name)}</button>`).join('')}</div>
  <div class="card"><div style="display:flex;gap:10px;align-items:center"><img alt="" src="${assetUrl(k)}" style="width:96px;height:80px;object-fit:contain"><div><b class="t" style="font-size:20px">${esc(h.name)}</b><div class="muted">${esc(h.mount)}</div></div></div>
  ${row('w', 'Weapon power', '+9% damage on every skill', lv.w)}
  ${row('a', esc(h.mount) + ' armor', '+9% HP and +3% damage reduction', lv.a)}
  ${row('ma', 'Allied minions: attack', '+10% damage and sharper aim', save.mAtk)}
  ${row('md', 'Allied minions: defence', '+8% HP and +3% damage reduction', save.mDef)}</div>
  <div class="row act"><button class="btn b2 sm t" data-go="title">Back</button></div></div>`);
}
function onlineScreen() {
  const ok = !!NET.room;
  showScreen(`<div class="scr" style="max-width:720px"><h2 class="t">Online Versus</h2>
  <div class="heroes" style="justify-content:center">${heroCards(save.hero)}</div>
  ${ok ? `<div class="card" style="text-align:center"><div class="row"><button class="btn t" id="mkRoom">Create match</button><span class="muted">or</span><input class="in" id="codeIn" maxlength="4" placeholder="CODE" aria-label="Room code"><button class="btn b2 t" id="joinRoom">Join</button></div><div id="netStatus" class="muted" style="margin-top:8px">Pick a hero, then create a match and send the 4-letter code to your friend.</div><div id="netPeers" class="muted"></div></div>`
      : `<div class="card"><b>Online play needs the shared page on claude.ai.</b><p class="muted">Open this game from its claude.ai link (not a downloaded copy), share it with your friend as a Contributor or Editor, and both of you open it at the same time.</p></div>`}
  <div class="row act"><button class="btn b2 sm t" data-go="title">Back</button></div></div>`);
  if (ok) {
    $('#mkRoom').onclick = async () => { const st = $('#netStatus'); st.textContent = 'Opening room…'; const code = await netHost(st); if (code) st.innerHTML = 'Room code <div class="code t">' + esc(code) + '</div>Waiting for your friend to join…'; };
    $('#joinRoom').onclick = () => { const v = ($('#codeIn').value || '').trim().toUpperCase(); if (!/^[A-Z0-9]{4}$/.test(v)) { $('#netStatus').textContent = 'Enter the 4-letter code.'; return; } netJoin(v, $('#netStatus')); };
  }
}
function howTo() {
  showScreen(`<div class="scr" style="max-width:680px"><h2 class="t">How to play</h2><div class="card">
  <p><b>Turns.</b> Everyone acts in order of <b>delay</b> (top-left). Strong skills and slow turns add more delay, so you wait longer for your next shot.</p>
  <p><b>Move.</b> ◀ ▶ drive your mount. Every step burns <b>fuel</b>; when it's empty you're parked for the turn. You can roll down off ledges but can't climb walls or buildings.</p>
  <p><b>Aim.</b> ▲ ▼ set the angle. The white marker on the power bar shows your last shot's power.</p>
  <p><b>Shoot.</b> Hold FIRE and let go (or tap once to start, tap again to stop). Early = short shot, late = long shot. At full power it fires by itself.</p>
  <p><b>Wind</b> (top centre) pushes every arcing shot — lasers ignore it. <b>SS</b> skills charge as you deal damage.</p>
  <p><b>Gold</b> from kills and clears buys weapon, mount armor and minion upgrades in the Armory.</p>
  <p class="muted">Keyboard: arrows move/aim, Space to shoot, 1–5 skills. Drag the battlefield to look around; tap the minimap to jump.</p></div>
  <div class="row act"><button class="btn b2 sm t" data-go="title">Back</button></div></div>`);
}
function pauseMenu() {
  if (!B || B.over) return; if (B.mode === 'camp') B.paused = true;
  showScreen(`<div class="scr"><h2 class="t">${B.mode === 'camp' ? 'Paused' : 'Menu'}</h2><div class="row"><button class="btn t" data-go="resume">Resume</button><button class="btn b2 t" data-go="quit">${B.mode === 'camp' ? 'Retreat' : 'Leave match'}</button></div></div>`);
}
function endBattle(res, why) {
  if (!B) return;
  let html = '';
  if (B.mode === 'camp') {
    const win = res === 'win'; let g = B.goldEarned;
    if (win) { const bonus = 80 + 30 * B.diff + (save.cleared[B.si] ? 0 : 120); g += bonus; save.cleared[B.si] = 1; if (B.si + 2 > save.unlocked) save.unlocked = Math.min(8, B.si + 2); if (B.si === 7) save.tier = Math.min(9, save.tier + 1); }
    else g = Math.round(g * 0.5) + 20;
    save.gold += g; persist(); sfx('coin');
    html = `<div class="scr"><div class="logo t" style="font-size:clamp(40px,8vw,80px)">${win ? 'VICTORY' : 'DEFEAT'}</div><div class="goldbig t">+${g} G</div><p class="muted">${win ? (B.si === 7 ? 'The Abyss Dragon falls. Ascension ' + save.tier + ' unlocked — every stage is now tougher.' : 'Next stage unlocked.') : 'Upgrade in the Armory and try again.'}</p>
    <div class="row">${win && B.si < 7 ? `<button class="btn t" data-st="${B.si + 1}">Next stage</button>` : ''}<button class="btn b2 t" data-st="${B.si}">${win ? 'Replay' : 'Retry'}</button><button class="btn b2 t" data-go="armory">Armory</button><button class="btn b2 sm t" data-go="title">Menu</button></div></div>`;
  } else {
    html = `<div class="scr"><div class="logo t" style="font-size:clamp(40px,8vw,80px)">${res === 'win' ? 'YOU WIN' : res === 'draw' ? 'DRAW' : 'YOU LOSE'}</div>${why ? `<p class="muted">${esc(why)}</p>` : ''}<div class="row"><button class="btn t" data-go="online">Play again</button><button class="btn b2 sm t" data-go="title">Menu</button></div></div>`;
  }
  $('#hud').hidden = true; showScreen(html);
}
scr.addEventListener('click', e => {
  audioInit();
  const h = e.target.closest('[data-h]'); if (h) { save.hero = h.dataset.h; persist(); scr.querySelectorAll('.hc').forEach(c => c.classList.toggle('on', c.dataset.h === save.hero)); const cb = scr.querySelector('.act [data-go="stages"]'); if (cb) cb.textContent = 'Continue with ' + HEROES[save.hero].name; return; }
  const pk = e.target.closest('[data-pick]'); if (pk) { save.hero = pk.dataset.pick; persist(); armory(); return; }
  const by = e.target.closest('[data-buy]'); if (by) { const k = save.hero, id = by.dataset.buy; const l = id === 'w' ? save.up[k].w : id === 'a' ? save.up[k].a : id === 'ma' ? save.mAtk : save.mDef; const c = upCost(l); if (l < 10 && save.gold >= c) { save.gold -= c; if (id === 'w') save.up[k].w++; else if (id === 'a') save.up[k].a++; else if (id === 'ma') save.mAtk++; else save.mDef++; persist(); sfx('coin'); } armory(); return; }
  const st = e.target.closest('[data-st]'); if (st && !st.disabled) { scr.style.backgroundImage = ''; startCampaign(+st.dataset.st); return; }
  const g = e.target.closest('[data-go]'); if (!g) return;
  const go = g.dataset.go;
  if (go !== 'title') scr.style.backgroundImage = scr.style.backgroundImage;
  if (go === 'title') { titleScreen(); }
  else if (go === 'camp') { heroSelect('stages'); }
  else if (go === 'hero-camp') heroSelect('stages');
  else if (go === 'stages') stageSelect();
  else if (go === 'online') { if (B) { B = null; } $('#hud').hidden = true; netClear(); onlineScreen(); }
  else if (go === 'armory') { $('#hud').hidden = true; B = null; armory(); }
  else if (go === 'how') howTo();
  else if (go === 'resume') { if (B) B.paused = false; showScreen(''); }
  else if (go === 'quit') { if (B && B.mode === 'online') netClear(); titleScreen(); }
});

// ================= BOOT =================
function boot() {
  resize(); init3D(); resize();
  const keys = Object.keys(IMGSRC); let done = 0;
  return Promise.all(keys.map(k => new Promise(res => { const im = new Image(); im.onload = im.onerror = () => { done++; $('#loadBar').style.width = (done / keys.length * 100) + '%'; res(); }; im.src = assetUrl(k); IMG[k] = im; }))).then(() => {
    $('#load').remove(); titleScreen(); requestAnimationFrame(frame);
    if (modelLib()) for (const k of Object.keys(RIG)) loadModel(k);
  });
}
if (/test/.test(location.search)) window.__rb = { get B() { return B; }, get U() { return U; }, SK, fireLocal, aiSolve, accFor, solid, cam, get zoom() { return zoom; }, setView(h) { viewH = h; resize(); }, get time() { return time; } };
boot();
}
