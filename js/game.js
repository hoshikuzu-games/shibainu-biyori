// ゲーム本体
const $ = s => document.querySelector(s);
const SAVE = 'shiba-sodate-v1';
const fresh = () => ({ name: 'こむぎ', food: 70, mood: 70, energy: 80, clean: 90, xp: 0, born: Date.now(), last: Date.now(), asleep: false, mute: false,
  amb: true, coins: 100, coat: 'red', inv: { chicken: 2 }, owned: {}, wear: { collar: 'c_red', hat: null, face: null, neck: null }, ball: 'blue', place: 'garden',
  count: {}, done: {}, daily: null, diary: [], bond: 0, best: { catch: 0 }, album: [], bgm: true, clock: 'auto', quality: 'auto' });
// 古いセーブや不正な値を補う
function restore(d) {
  const f = fresh(), o = { ...f, ...d };
  for (const k of ['inv','owned','wear','count','done','best']) o[k] = { ...f[k], ...(d[k] || {}) };
  if (!COATS[o.coat]) o.coat = 'red'; if (!PLACES[o.place]) o.place = 'garden'; if (!BALLS[o.ball]) o.ball = 'blue';
  for (const k in o.wear) if (o.wear[k] && !WEAR[o.wear[k]]) o.wear[k] = f.wear[k];
  if (!Array.isArray(o.diary)) o.diary = []; if (!Array.isArray(o.album)) o.album = [];
  o.album = o.album.filter(u => typeof u === 'string' && /^data:image\/jpeg;base64,[A-Za-z0-9+\/=]+$/.test(u));
  return o;
}
let S = fresh();
try { S = restore(JSON.parse(localStorage.getItem(SAVE) || '{}')); } catch (e) {}
const save = () => { S.last = Date.now(); try { localStorage.setItem(SAVE, JSON.stringify(S)); } catch (e) {} };

// 時間経過(1分あたりの変化量)
function pass(min) {
  S.food = clamp(S.food - min*(S.asleep ? 0.35 : 0.9), 0, 100);
  S.clean = clamp(S.clean - min*0.4, 0, 100);
  S.energy = clamp(S.energy + min*(S.asleep ? 14 : -0.5), 0, 100);
  const bad = (S.food < 25) + (S.clean < 25) + (S.energy < 15);
  if (!S.asleep) S.mood = clamp(S.mood - min*(0.5 + bad*0.9), 0, 100);
}
// 留守中の分は最大8時間、下がりすぎないように
{ const away = Math.min(480, (Date.now() - S.last)/60000);
  if (away > 1) { const b = { ...S }; pass(away*0.25); for (const k of ['food','mood','clean']) S[k] = Math.max(S[k], Math.min(b[k], 12)); } }

const level = () => 1 + Math.floor(Math.sqrt(S.xp/18));
const lvXp = l => 18*(l-1)**2;
const stage = () => level() >= 8 ? ['成犬', 1] : level() >= 4 ? ['若犬', 0.5] : ['子犬', 0];

let R, G, P = {};
const objs = {};
const dog = { x: 0, z: 0, yaw: 0.35, phase: 0, speed: 0 };
const pose = { y: 0.62, pitch: 0, roll: 0, hp: 0, hy: 0, hr: 0, fl: 0, fr: 0, rl: 0, rr: 0, flz: 0, eye: 1, tongue: 0, ear: 0, wag: 0.4, jump: 0 };
const cam = { yaw: 0, pitch: 0.22, dist: 3.5, target: [0,0.7,0], eye: [0,1.5,4], focus: [0,0.4,0] };
let whineWait = 4;
let action = null, time = 0, wet = 0, petting = 0, night = 0, blink = 3;
const ball = { p: [1.1,0.1,0.5], show: true, held: false };
const bubbles = [];

function say(text) {
  const el = $('#msg'); el.textContent = text; el.classList.add('on');
  clearTimeout(say.t); say.t = setTimeout(() => el.classList.remove('on'), 2400);
}
let ac;
function bark(n = 1, pitch = 1) {
  if (S.mute) return;
  const young = stage()[1] < 0.5;
  if (Sound.play(n > 1 ? 'bark_happy' : young ? 'bark_puppy' : 'bark_adult', (young && n > 1 ? 1.18 : 1) * lerp(1, pitch, 0.5), 0.35)) return;
  try {
    ac = ac || new AudioContext(); ac.resume();
    for (let i = 0; i < n; i++) {
      const t = ac.currentTime + i*0.2, o = ac.createOscillator(), g = ac.createGain(), f = ac.createBiquadFilter();
      const base = lerp(560, 340, stage()[1]) * pitch;
      o.type = 'sawtooth'; o.frequency.setValueAtTime(base, t); o.frequency.exponentialRampToValueAtTime(base*1.5, t+0.03); o.frequency.exponentialRampToValueAtTime(base*0.6, t+0.14);
      f.type = 'bandpass'; f.frequency.value = base*2.2; f.Q.value = 1.4;
      g.gain.setValueAtTime(0.001, t); g.gain.exponentialRampToValueAtTime(0.25, t+0.015); g.gain.exponentialRampToValueAtTime(0.001, t+0.16);
      o.connect(f).connect(g).connect(ac.destination); o.start(t); o.stop(t+0.18);
    }
  } catch (e) {}
}
function float(ch, p) {
  if (!R.vp) return;
  const q = M.point(R.vp, p); if (q[3] < 0) return;
  const el = document.createElement('span'); el.className = 'fx'; el.textContent = ch;
  el.style.left = ((q[0]+1)/2*innerWidth + (Math.random()-0.5)*50) + 'px';
  el.style.top = ((1-q[1])/2*innerHeight) + 'px';
  $('#fx').append(el); setTimeout(() => el.remove(), 1400);
}
const headPos = () => [dog.x + Math.sin(dog.yaw)*0.45, 1.25, dog.z + Math.cos(dog.yaw)*0.45];
function gain(xp) {
  const before = level(), st = stage()[0]; S.xp += xp;
  if (level() > before) {
    const t = TRICKS.find(t => t.lv === level());
    say(stage()[0] !== st ? `${S.name}は${stage()[0]}に成長した！` : t ? `レベル${level()}！「${t.label}」を覚えた` : `レベル${level()}になった！`);
    for (let i = 0; i < 7; i++) setTimeout(() => float('✨', headPos()), i*90);
    Sound.play('levelup'); earn(level()*20); diary(`レベル${level()}になった`); toast(`レベルアップ！+${level()*20}コイン`);
      }
  save(); ui();
}

// ---- 行動 ----
function start(type, extra = {}) {
  if (S.asleep && type !== 'sleep') return say(`${S.name}は眠っています`);
  if (action && type !== 'sleep') return;
  action = { type, t: 0, step: 0, ...extra };
}
const ACTIONS = {
  eat() {
    if (S.food > 95) return say('おなかいっぱいみたい');
    if (S.asleep || action || mode) return start('eat');
    const have = Object.keys(FOODS).filter(k => k === 'kibble' || S.inv[k] > 0);
    if (have.length === 1) return serve('kibble');
    $('#foods').innerHTML = have.map(k => `<button data-food="${k}"><b>${FOODS[k].icon}</b>${FOODS[k].name}${k === 'kibble' ? '' : ' ×' + S.inv[k]}</button>`).join('');
    $('#foods').hidden = !$('#foods').hidden;
  },
  play() { if (S.energy < 15) return say('つかれて遊べないみたい。寝かせてあげよう'); if (action || S.asleep) return start('play');
    const a = Math.random()*2 - 1; start('play', { from: [dog.x, 0.7, dog.z+1.2], to: [Math.sin(a*1.4)*1.5, 0.1, Math.cos(a*1.4)*0.9 - 0.4] }); },
  bath() { if (S.clean > 95) return say('もうピカピカだよ'); start('bath'); },
  sleep() {
    S.asleep = !S.asleep; action = null; bubbles.length = 0; ball.held = false;
    say(S.asleep ? 'おやすみ…' : 'おはよう！'); if (!S.asleep) bark(1); save(); ui();
  },
};
function serve(k) { $('#foods').hidden = true; if (S.asleep || action || mode) return; if (k !== 'kibble') { if (!(S.inv[k] > 0)) return; S.inv[k]--; } start('eat', { dish: k }); }
const TRICKS = [
  { id: 'sit', label: 'おすわり', lv: 1, dur: 2.6 },
  { id: 'paw', label: 'おて', lv: 2, dur: 2.8 },
  { id: 'spin', label: 'くるん', lv: 3, dur: 1.8 },
  { id: 'down', label: 'ふせ', lv: 4, dur: 2.8 },
  { id: 'jump', label: 'ジャンプ', lv: 5, dur: 1.6 },
  { id: 'roll', label: 'ごろん', lv: 6, dur: 2.8 },
  { id: 'dance', label: 'ダンス', lv: 8, dur: 4 },
];
function trick(t) {
  if (mode) return;
  if (level() < t.lv) return say(`レベル${t.lv}で覚えます`);
  if (S.energy < 8) return say('つかれているみたい');
  start('trick', { trick: t, yaw0: dog.yaw });
}

function walkTo(x, z, v, dt) {
  const dx = x - dog.x, dz = z - dog.z, d = Math.hypot(dx, dz);
  if (d < 0.04) return true;
  turn(Math.atan2(dx, dz), dt*9);
  const s = Math.min(d, v*dt); dog.x += dx/d*s; dog.z += dz/d*s; dog.speed = v;
  return false;
}
function turn(a, k) { dog.yaw += Math.atan2(Math.sin(a-dog.yaw), Math.cos(a-dog.yaw)) * Math.min(1, k); }

function sitPose(g) { Object.assign(g, { y: 0.46, pitch: -0.6, fl: 0.6, fr: 0.6, rl: -0.75, rr: -0.75, hp: 0.5 }); }

function update(dt) {
  time += dt; pass(dt/60); dog.speed = 0;
  const g = { y: 0.62, pitch: 0, roll: 0, hp: Math.sin(time*0.8)*0.03, hy: Math.sin(time*0.37)*0.22, hr: Math.sin(time*0.23)*0.08,
    fl: 0, fr: 0, rl: 0, rr: 0, flz: 0, eye: 1, tongue: 0, ear: S.mood < 30 ? 1 : 0, wag: S.mood/100, jump: 0 };
  if (S.mood < 25) { g.hp = 0.35; g.hy *= 0.4; }
  const camAng = Math.atan2(cam.eye[0]-dog.x, cam.eye[2]-dog.z);
  const home = () => walkTo(0, 0, 1.2, dt);
  const a = action;
  if (mode) mode.update(dt, g);
  else if (S.asleep) {
    Object.assign(g, { y: 0.27, pitch: 0, roll: 0.06, hp: 0.5, hy: 0.35, hr: 0.2, fl: -1.42, fr: -1.42, rl: -1.4, rr: -1.4, eye: 0.05, tongue: 0, ear: 0.7, wag: 0 });
    if (Math.floor(time/1.6) !== Math.floor((time-dt)/1.6)) float('💤', headPos().map((v,i) => i === 1 ? 0.8 : v));
    if (S.energy >= 100) ACTIONS.sleep();
  } else if (!a) {
    if (Math.hypot(dog.x, dog.z) > 0.05) home(); else turn(camAng + 0.35, dt*2);
    if (petting > 0) { sitPose(g); Object.assign(g, { eye: 0.12, hr: Math.sin(time*3)*0.18, hp: 0.35, wag: 1, tongue: 1 }); }
  } else {
    a.t += dt;
    if (a.type === 'eat') {
      if (a.step === 0) { if (!a.poured) { a.poured = true; Sound.play('bowl'); } turn(0.9, dt*5); if (home()) { turn(0.9, 1); if (a.t > 0.6) { a.step = 1; a.t = 0; Sound.play('eat'); } } }
      else {
        const chew = Math.sin(a.t*11);
        Object.assign(g, { y: 0.5, pitch: 0.45, fl: -1.42, fr: -1.42, rl: -0.45, rr: -0.45, hp: 0.98 + chew*0.07, flz: 0.42, hy: 0, hr: 0, wag: 1, tongue: chew > 0 ? 0.6 : 0, eye: 0.6 });
        if (a.t > 3.8) { const f = FOODS[a.dish || 'kibble']; S.food = clamp(S.food+f.food,0,100); S.mood = clamp(S.mood+f.mood,0,100); action = null; say('ごちそうさま！'); float(f.icon, headPos()); earn(5); track('eat'); gain(f.xp); }
      }
    } else if (a.type === 'play') {
      g.tongue = 1; g.wag = 1;
      if (a.step === 0) {
        if (!a.thrown) { a.thrown = true; Sound.play('throw'); }
        const k = Math.min(1, a.t/0.8);
        ball.p = mix3(a.from, a.to, k); ball.p[1] += Math.sin(k*Math.PI)*0.9;
        turn(Math.atan2(a.to[0]-dog.x, a.to[2]-dog.z), dt*7);
        if (k >= 1) { a.step = 1; Sound.play('bounce'); bark(1, 1.1); }
      } else if (a.step === 1) {
        const dx = a.to[0]-dog.x, dz = a.to[2]-dog.z, d = Math.hypot(dx,dz) || 1;
        if (walkTo(a.to[0]-dx/d*0.55, a.to[2]-dz/d*0.55, 2.0, dt) || d < 0.6) { a.step = 2; a.t = 0; }
      } else if (a.step === 2) {
        g.hp = 0.9; g.pitch = 0.25; g.y = 0.56; g.fl = g.fr = -0.7; if (a.t > 0.45) { ball.held = true; a.step = 3; }
      } else if (home()) {
        ball.held = false; ball.p = [dog.x + Math.sin(dog.yaw)*0.85, 0.1, dog.z + Math.cos(dog.yaw)*0.85]; action = null;
        S.mood = clamp(S.mood+18,0,100); S.energy = clamp(S.energy-11,0,100); S.food = clamp(S.food-5,0,100); S.clean = clamp(S.clean-9,0,100);
        say('ボールを持ってきた！'); float('❤️', headPos()); earn(12); track('play'); gain(11);
      }
    } else if (a.type === 'bath') {
      if (home()) turn(camAng + 0.5, dt*3);
      sitPose(g); g.eye = 0.12; g.ear = 0.8; g.tongue = 0;
      if (a.t < 3.2) {
        if (!a.washing) { a.washing = true; Sound.play('splash'); }
        wet = Math.min(1, wet + dt);
        if (bubbles.length < 55) bubbles.push({ p: [dog.x+(Math.random()-0.5)*0.8, 0.2+Math.random()*0.9, dog.z+(Math.random()-0.5)*0.9], r: 0.025+Math.random()*0.065, v: 0.02+Math.random()*0.12 });
      } else {
        if (!a.shaken) { a.shaken = true; Sound.play('shake'); }
        g.roll = Math.sin(a.t*34)*0.22; g.hr = -Math.sin(a.t*34 + 0.8)*0.35;
        S.clean = 100;
        if (a.t > 4.6) { action = null; bubbles.length = 0; S.mood = clamp(S.mood+4,0,100); say('さっぱりした！'); float('✨', headPos()); earn(8); track('bath'); gain(8); }
      }
    } else if (a.type === 'trick') {
      const t = a.trick, k = a.t / t.dur;
      g.hy = 0; g.wag = 1; g.tongue = 1;
      if (t.id === 'sit' || t.id === 'paw') { turn(camAng + 0.3, dt*5); sitPose(g); }
      if (t.id === 'paw' && a.t > 0.8) { g.fr = -0.75 + Math.sin(a.t*7)*0.08; g.hr = 0.15; }
      if (t.id === 'spin') { dog.yaw = a.yaw0 + smooth(0,1,k)*Math.PI*2; dog.speed = 1.3; }
      if (t.id === 'jump') {
        if (k >= 0.8 && !a.landed) { a.landed = true; Sound.play('jump'); }
        if (k < 0.25) { g.y = 0.50; g.fl = g.fr = -0.5; g.rl = g.rr = 0.5; }
        else if (k < 0.8) { const j = (k-0.25)/0.55; g.jump = Math.sin(j*Math.PI)*0.65; g.fl = g.fr = -1.0; g.rl = g.rr = 0.9; g.pitch = lerp(-0.35,0.3,j); }
      }
      if (t.id === 'down') { turn(camAng + 0.3, dt*5); Object.assign(g, { y: 0.28, fl: -1.42, fr: -1.42, rl: -1.4, rr: -1.4, hp: -0.1 }); }
      if (t.id === 'roll') { turn(camAng + 0.2, dt*5); Object.assign(g, { y: 0.34, fl: -1.0, fr: -1.2, rl: -1.1, rr: -0.9 }); g.roll = k < 0.15 ? 0 : smooth(0.15,0.85,k)*Math.PI*2; if (k > 0.97) pose.roll = 0, g.roll = 0; }
      if (t.id === 'dance') { turn(camAng + Math.sin(a.t*3)*0.6, dt*8); Object.assign(g, { y: 0.61, pitch: -0.6, rl: 0.8 + Math.sin(a.t*10)*0.25, rr: 0.8 - Math.sin(a.t*10)*0.25, fl: -0.5 + Math.sin(a.t*10)*0.45, fr: -0.5 - Math.sin(a.t*10)*0.45, hp: 0.7, hr: Math.sin(a.t*5)*0.25, jump: Math.abs(Math.sin(a.t*5))*0.06 }); if (Math.floor(a.t*2) !== Math.floor((a.t-dt)*2)) float('🎵', headPos()); }
      if (k >= 1) { if (t.id === 'roll') pose.roll = 0; earn(4); track('trick'); action = null; S.mood = clamp(S.mood+5,0,100); S.energy = clamp(S.energy-6,0,100); float('⭐', headPos()); bark(1); gain(6); }
    }
  }
  if (dog.speed > 0) {
    const before = Math.floor(dog.phase/Math.PI);
    dog.phase += dt*(5 + dog.speed*5);
    if (Math.floor(dog.phase/Math.PI) !== before) Sound.play('step', 0.92 + Math.random()*0.18, 0.16);
    const s = Math.sin(dog.phase)*(0.3 + dog.speed*0.2);
    g.fl = s; g.rr = s; g.fr = -s; g.rl = -s; g.y = 0.62 + Math.abs(Math.cos(dog.phase))*0.035*dog.speed;
  }
  const k = 1 - Math.exp(-dt*11);
  for (const key in pose) pose[key] = lerp(pose[key], g[key], key === 'jump' || key === 'roll' || dog.speed > 0 ? Math.min(1,k*2) : k);
  if (!S.asleep && !action && !mode && (S.mood < 30 || S.food < 25) && (whineWait -= dt) <= 0) { whineWait = 18; Sound.play('whine'); }
  petting -= dt; blink -= dt; if (blink < -0.14) blink = 2 + Math.random()*4;
  if (!a || a.type !== 'bath' || a.t > 3.2) wet = Math.max(0, wet - dt*0.7);
  for (const b of bubbles) b.p[1] += b.v*dt;
  night = lerp(night, S.asleep ? 1 : 0, 1 - Math.exp(-dt*2));
}

function scene() {
  const list = [], s = stage()[1], size = lerp(0.84, 1.03, s), headS = lerp(1.04, 0.89, s), legS = lerp(0.99, 1.13, s);
  const add = (mesh, m, o = {}) => list.push({ mesh, m, hair: o.fur ? objs.hair.get(mesh) : null, ...o });
  const P2 = pose, breathe = Math.sin(time*(S.asleep ? 1.7 : 3))*0.012;
  const root = M.chain(M.t(dog.x, P2.jump, dog.z), M.ry(dog.yaw), M.s(size));
  const lift = (legS-1)*0.52 * clamp((P2.y-0.27)/0.35);
  const body = M.chain(root, M.t(0, P2.y + lift, 0), M.rz(P2.roll), M.rx(P2.pitch));
  add(objs.body, M.mul(body, M.s(1+breathe, 1+breathe, 1)), { fur: true });
  const head = M.chain(body, M.t(0,0.33,0.43), M.ry(P2.hy), M.rx(P2.hp), M.rz(P2.hr), M.s(headS));
  add(objs.head, head, { fur: true });
  const twitch = Math.max(0, Math.sin(time*1.7)*8 - 7.4);
  for (const [mesh, side] of [[objs.earL,1],[objs.earR,-1]])
    add(mesh, M.chain(head, M.t(side*0.152,0.365,0.030), M.rz(-side*(0.16 + P2.ear*0.55 + (side>0?twitch*0.25:0))), M.rx(-P2.ear*0.45), M.ry(side*0.22)), { fur: true });
  const open = clamp(P2.eye * (blink < 0 ? 0.08 : 1), 0.08, 1);
  for (const side of [1,-1]) {
    const e = M.chain(head, M.t(side*0.108, 0.178, G.eyeZ - 0.022), M.ry(side*0.30), M.rz(side*0.13));
    if (open > 0.25) {
      add(objs.eye, M.mul(e, M.s(0.031, 0.029, 0.026)), { gloss: 1.1 });
      add(objs.lid, M.chain(e, M.t(0,0,0.019), M.s(0.0295, 0.0205*open, 0.028)), { gloss: 0.12 });
      add(objs.shine, M.chain(e, M.t(-0.008, 0.007*open, 0.0258), M.s(0.0042, 0.0038*open, 0.0016)), { gloss: 3 });
    } else { // 閉じたまぶた
      for (let i = -6; i <= 6; i++) add(objs.dark, M.chain(e, M.t(i*0.0046, -0.004 + i*i*0.00016, 0.024 - i*i*0.0002), M.s(0.0042,0.0028,0.004)));
    }
  }
  add(objs.nose, M.chain(head, M.t(0,0.113,G.noseZ - 0.006)), { gloss: 0.45 });
  // 口
  for (let i = -14; i <= 14; i++) {
    const x = i*0.0033, u = Math.abs(i)/14, y = 0.059 - Math.sin(u*Math.PI)*0.006 + u*u*u*0.004;
    let z = 0.55; while (G.headF([x,y,z]) > 0.006 && z > 0) z -= 0.003;
    (G.mouth ||= {})[i] ??= [x,y,z];
    add(objs.dark, M.chain(head, M.t(...G.mouth[i]), M.s(0.0034,0.0023*(1-u*0.45),0.004)));
  }
  for (let i = 0; i < 3; i++) add(objs.dark, M.chain(head, M.t(0, 0.084 - i*0.009, G.noseZ - 0.004 - i*0.004), M.s(0.0045,0.009,0.005)));
  if (P2.tongue > 0.05 && !ball.held)
    add(objs.tongue, M.chain(head, M.t(0, 0.049 - P2.tongue*0.005 + Math.sin(time*9)*0.001, G.mouth[0][2] - 0.022), M.rx(0.5), M.s(0.019, 0.007, 0.024*P2.tongue)), { gloss: 0.25 });
  for (const [mesh, x, y, z, key] of [[objs.front,0.155,-0.08,0.26,'fl'],[objs.front,-0.155,-0.08,0.26,'fr'],[objs.rear,0.17,-0.06,-0.30,'rl'],[objs.rear,-0.17,-0.06,-0.30,'rr']])
    add(mesh, M.chain(body, M.t(x*0.94,y,z), M.rz((x > 0 ? 1 : -1) * (0.025 + (key[0] === 'f' ? P2.flz : 0))), M.rx(P2[key]), M.s(1, legS, 1)), { fur: true });
  const wag = Math.sin(time*(5 + P2.wag*9))*P2.wag*0.42;
  add(objs.tail, M.chain(body, M.t(0,0.13,-0.47), M.rz(wag), M.ry(wag*0.4)), { fur: true });
  // 首輪
  const collar = M.chain(body, M.t(0,0.245,0.378), M.rx(0.52));
  add(objs.collars[S.wear.collar], collar, { gloss: S.wear.collar === 'c_gold' ? 1.3 : 0.15 });
  add(objs.tag, M.chain(collar, M.t(0,-0.034,0.2), M.s(0.025)), { gloss: 0.9 });

  for (const slot of ['hat','face','neck']) for (const o of World.wear[S.wear[slot]] || []) list.push({ ...o, m: M.mul(slot === 'neck' ? body : head, o.m) });
  if (mode) mode.scene(list);
  World.scene(list, S.place, time);

  const bp = ball.held ? M.point(head, [0,0.015,0.43]).slice(0,3) : ball.p;
  if (ball.show) add(objs.balls[S.ball], M.chain(M.t(...bp), M.ry(time*(action?.step === 0 ? 8 : 0)), M.rz(0.4), M.s(0.1)), { gloss: 0.35 });
  const eating = action?.type === 'eat';
  const bx = eating ? Math.sin(0.9)*0.7*size : -0.95, bz = eating ? Math.cos(0.9)*0.7*size : 0.35;
  if (!mode) add(objs.bowl, M.t(bx,0,bz), { gloss: 0.5, double: true });
  const left = eating && action.step === 1 ? 1 - action.t/4.2 : 1;
  for (let i = 0; i < 16 && !mode; i++) { const a = i*2.4, r = Math.sqrt(i/16)*0.12;
    add(objs.dish[action?.dish || 'kibble'], M.chain(M.t(bx+Math.sin(a)*r, 0.045+(0.04-r*0.2)*left, bz+Math.cos(a)*r), M.ry(a), M.s(0.034,0.024*left+0.004,0.03))); }
  if (S.place === 'garden' && !mode) add(objs.cushion, M.t(1.35,0,-0.75));
  if (S.place === 'garden' || S.place === 'sakura') for (const f of objs.flowers) { add(objs.petal[f.c], M.chain(M.t(f.x,f.h,f.z), M.s(0.045,0.016,0.045))); add(objs.center, M.chain(M.t(f.x,f.h+0.017,f.z), M.s(0.016))); }
  add(objs.ground, M.id(), { ground: true, double: true });
  for (const b of bubbles) add(objs.bubble, M.chain(M.t(...b.p), M.s(b.r)), { alpha: 0.75 });
  return list;
}

const SKIES = {
  morning: { sun: [-0.7,0.5,0.5], sunCol: [1.85,1.55,1.30], sky: [0.40,0.52,0.78], fog: [1.12,0.98,0.94], night: 0 },
  day:     { sun: [-0.45,0.78,0.55], sunCol: [2.0,1.82,1.55], sky: [0.34,0.54,0.86], fog: [1,1,1], night: 0 },
  evening: { sun: [0.75,0.36,0.45], sunCol: [2.1,1.10,0.56], sky: [0.40,0.30,0.50], fog: [1.18,0.72,0.55], night: 0 },
  night:   { sun: [-0.45,0.78,0.55], sunCol: [0.55,0.68,1.0], sky: [0.07,0.10,0.22], fog: [0.14,0.18,0.30], night: 0.7 },
};
const hourSky = () => { const h = new Date().getHours(); return h >= 5 && h < 10 ? 'morning' : h >= 10 && h < 16 ? 'day' : h >= 16 && h < 19 ? 'evening' : 'night'; };
function environment() {
  const n = night, p = PLACES[S.place], k = SKIES[S.clock === 'auto' ? hourSky() : S.clock];
  const times = (a, b) => a.map((v,i) => v*b[i]);
  return {
    place: p, night: Math.max(n, k.night), wet, dirt: clamp((55 - S.clean)/50),
    sun: norm(k.sun),
    sunCol: mix3(k.sunCol, [0.28,0.38,0.62], n),
    sky: mix3(times(k.sky, p.sky), [0.035,0.05,0.12], n),
    fog: mix3(times(p.fog, k.fog), [0.035,0.05,0.09], n),
  };
}
function updateCamera(dt) {
  const k = 1 - Math.exp(-dt*3);
  if (mode?.cam) {
    const c = mode.cam; cam.target = mix3(cam.target, c.target, k); cam.focus = [cam.target[0], 0.4, cam.target[2]];
    cam.eye = mix3(cam.eye, [c.target[0] + Math.sin(c.yaw)*Math.cos(c.pitch)*c.dist, c.target[1] + Math.sin(c.pitch)*c.dist, c.target[2] + Math.cos(c.yaw)*Math.cos(c.pitch)*c.dist], k);
    return;
  }
  cam.focus = mix3(cam.focus, [dog.x*0.6, 0.4, dog.z*0.6], k);
  cam.target = [cam.focus[0], 0.62, cam.focus[2]];
  const d = cam.dist;
  cam.eye = [cam.target[0] + Math.sin(cam.yaw)*Math.cos(cam.pitch)*d, cam.target[1] + Math.sin(cam.pitch)*d, cam.target[2] + Math.cos(cam.yaw)*Math.cos(cam.pitch)*d];
}

// ---- UI ----
const STATS = [['food','おなか'],['mood','きげん'],['energy','げんき'],['clean','きれい']];
function ui() {
  $('#name').textContent = S.name;
  $('#coins').textContent = `🪙 ${Math.floor(S.coins)}`;
  const l = level();
  $('#lv').textContent = `Lv.${l} ${stage()[0]}・${Math.floor((Date.now()-S.born)/864e5)+1}日目`;
  $('#xp').style.width = (S.xp - lvXp(l)) / (lvXp(l+1) - lvXp(l)) * 100 + '%';
  for (const [k] of STATS) { const el = $('#s-'+k); el.style.width = S[k] + '%'; el.className = S[k] < 25 ? 'low' : ''; }
  $('#b-sleep span').textContent = S.asleep ? 'おこす' : 'ねる';
  $('#b-sleep b').textContent = S.asleep ? '☀️' : '🌙';
  $('#mute').textContent = S.mute ? '🔇' : '🔊';
  for (const t of TRICKS) { const b = $('#t-'+t.id), lock = level() < t.lv; b.textContent = lock ? `🔒 Lv.${t.lv}` : t.label; b.classList.toggle('lock', lock); }
}
function bind() {
  $('#stats').innerHTML = STATS.map(([k,n]) => `<div class="stat"><label>${n}</label><div class="bar"><i id="s-${k}"></i></div></div>`).join('');
  $('#tricks').innerHTML = TRICKS.map(t => `<button id="t-${t.id}"></button>`).join('');
  for (const t of TRICKS) $('#t-'+t.id).onclick = () => trick(t);
  for (const k in ACTIONS) $('#b-'+k).onclick = () => ACTIONS[k]();
  $('#mute').onclick = () => { S.mute = !S.mute; Sound.unlock(); syncSound(); save(); ui(); };
  $('#foods').onclick = e => { const b = e.target.closest('[data-food]'); if (b) serve(b.dataset.food); };
  $('#coins').onclick = () => openMenu('shop');
  for (const type of ['pointerdown','pointerup','keydown']) addEventListener(type, () => Sound.unlock(), true);
  addEventListener('click', e => { const b = e.target.closest('button'); if (b && !['coins','mute'].includes(b.id) && !b.dataset.do?.match(/^(food|ball|wear|coat|go)/)) Sound.play('tap'); }, true);
  bindMenu();
  $('#name').onclick = () => { $('#dlg').hidden = false; $('#input').value = S.name; };
  $('#ok').onclick = () => { S.name = $('#input').value.trim().slice(0,10) || S.name; $('#dlg').hidden = true; save(); ui(); };
  const c = $('#view'), pts = new Map(); let onDog = false, moved = 0, pinch = 0, stroke = 0;
  const hit = e => [[0,0.65,0,0.42],[0,1.1,0.52,0.38]].some(([x,y,z,r]) => {
    const w = [dog.x + Math.sin(dog.yaw)*z, y*(pose.y/0.62), dog.z + Math.cos(dog.yaw)*z];
    const q = M.point(R.vp, w), px = (q[0]+1)/2*innerWidth, py = (1-q[1])/2*innerHeight;
    const edge = M.point(R.vp, [w[0], w[1]+r, w[2]]);
    return Math.hypot(e.clientX-px, e.clientY-py) < Math.abs((edge[1]-q[1])/2*innerHeight);
  });
  c.onpointerdown = e => { $('#foods').hidden = true; if (mode) { c.setPointerCapture(e.pointerId); mode.point?.(e); mode.tap?.(e); return; } c.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX,e.clientY]); onDog = hit(e); moved = 0; pinch = 0; };
  c.onpointermove = e => {
    if (mode) { if (e.buttons || e.pointerType === 'mouse') mode.point?.(e); return; }
    const p = pts.get(e.pointerId); if (!p) return;
    const dx = e.clientX-p[0], dy = e.clientY-p[1]; pts.set(e.pointerId, [e.clientX,e.clientY]); moved += Math.abs(dx)+Math.abs(dy);
    if (pts.size === 2) { const [a,b] = [...pts.values()], d = Math.hypot(a[0]-b[0],a[1]-b[1]); if (pinch) cam.dist = clamp(cam.dist*pinch/d, 2.2, 5.5); pinch = d; }
    else if (onDog && !S.asleep && !action) { stroke += Math.abs(dx)+Math.abs(dy); petting = 0.7; if (stroke > 120) { stroke = 0; pet(); } }
    else if (!onDog) { cam.yaw -= dx*0.007; cam.pitch = clamp(cam.pitch + dy*0.005, 0.04, 0.9); }
  };
  c.onpointerup = c.onpointercancel = e => { pts.delete(e.pointerId); if (onDog && moved < 8 && !S.asleep && !action && !mode) { petting = 1.6; pet(); bark(1); } };
  c.onwheel = e => { cam.dist = clamp(cam.dist + e.deltaY*0.003, 2.2, 5.5); };
}
let lastPet = 0;
function pet() {
  Sound.play('pet', 0.9 + Math.random()*0.2, 0.45); float('❤️', headPos()); S.mood = clamp(S.mood+3, 0, 100);
  track('pet');
  if (time - lastPet > 3) { lastPet = time; earn(1); gain(2); } else ui();
}

const applyQuality = () => { const q = S.quality; R.density = q === 'low' ? 0.5 : 1; R.shells = q === 'low' ? 4 : 7; R.dpr = Math.min(devicePixelRatio || 1, q === 'low' ? 1.2 : 2); };
function loadDog() {
  if (objs.hair) { for (const [m, h] of objs.hair) { R.free(m); R.free(h); } for (const k of ['eye','nose','lid','shine','tongue','dark']) R.free(objs[k]); }
  G = buildDog(COATS[S.coat]);
  for (const k in G) if (G[k] && G[k].data) objs[k] = R.mesh(G[k]);
  objs.hair = new Map(Object.keys(G.fur).map(k => [objs[k], R.hairMesh(G.fur[k])]));
  delete G.fur;
}
function init() {
  R = new Renderer($('#view'));
  loadDog(); applyQuality(); World.build(R);
  const torus = (R0, r, col) => R.mesh(surface(64, 16, (u,v) => { const a = u*6.2832, b = -v*6.2832, n = [Math.cos(b)*Math.sin(a), Math.sin(b), Math.cos(b)*Math.cos(a)];
    return { p: [R0*Math.sin(a)+r*n[0], r*n[1], R0*Math.cos(a)+r*n[2]], n, c: col }; }));
  objs.collars = Object.fromEntries(Object.entries(WEAR).filter(([,w]) => w.slot === 'collar').map(([k,w]) => [k, torus(0.19, 0.017, w.color)]));
  objs.tag = R.mesh(sphere([0.95,0.74,0.22]));
  objs.balls = Object.fromEntries(Object.entries(BALLS).map(([k,b]) => [k, R.mesh(sphere(p => Math.abs(p[1]) < 0.2 ? b.b : b.a, 64))]));
  objs.bowl = R.mesh(lathe([[0,0.025],[0.13,0.028],[0.16,0.05],[0.185,0.105],[0.198,0.118],[0.212,0.11],[0.24,0.02],[0.235,0.002]].reverse(), [0.80,0.24,0.2]));
  objs.dish = Object.fromEntries(Object.entries(FOODS).map(([k,f]) => [k, R.mesh(sphere(f.color, 12))]));
  const cush = []; for (let i = 0; i <= 20; i++) { const a = -Math.PI/2 + i/20*Math.PI; cush.push([0.42 + Math.cos(a)*0.11, 0.11 + Math.sin(a)*0.11]); }
  cush.push([0.30,0.12],[0.15,0.10],[0.001,0.095]); cush.unshift([0.001,0]);
  objs.cushion = R.mesh(lathe(cush, [0.42,0.55,0.74]));
  objs.petal = [R.mesh(sphere([0.98,0.97,0.94],12)), R.mesh(sphere([0.97,0.62,0.72],12)), R.mesh(sphere([0.68,0.62,0.95],12))];
  objs.center = R.mesh(sphere([0.98,0.78,0.15],10));
  objs.flowers = Array.from({ length: 42 }, (_, i) => { const a = i*2.39996, r = 2.1 + (i*0.618 % 1)*3.6; return { x: Math.sin(a)*r, z: Math.cos(a)*r, h: 0.09 + (i*0.37 % 1)*0.08, c: i%3 }; });
  objs.ground = R.mesh(surface(64, 8, (u,v) => { const a = u*6.2832, r = v*40; return { p: [Math.sin(a)*r, -0.004, Math.cos(a)*r], n: [0,1,0], c: [0.2,0.4,0.1] }; }));
  objs.bubble = R.mesh(sphere([1,1,1], 20));
  bind(); ui();
  $('#loading').hidden = true;
  let prev = performance.now(), tick = 0, slow = 0, frames = 0;
  const loop = now => {
    const raw = (now-prev)/1000, dt = Math.min(0.05, raw); prev = now;
    update(dt); syncSound(); updateCamera(dt); R.render(scene(), cam, environment(), time);
    if ((tick += dt) > 0.5) { tick = 0; daily(); ui(); save(); }
    // 重い端末では毛の層を減らす
    if (S.quality === 'auto' && frames++ > 30 && raw < 0.5) { slow = lerp(slow, raw, 0.03); if (slow > 0.034 && R.density > 0.45) { R.density -= 0.15; R.dpr = Math.max(1, R.dpr - 0.3); R.shells = Math.max(4, R.shells - 1); slow = 0; frames = 0; } }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  say(S.asleep ? `${S.name}はすやすや眠っています` : `${S.name}をなでたり、お世話してあげよう`);
}
const syncSound = () => Sound.sync({ night: (S.clock === 'auto' ? hourSky() : S.clock) === 'night', pant: action?.type === 'play' && action.step > 0 || !!mode?.panting });
addEventListener('visibilitychange', () => {
  if (document.hidden) { save(); syncSound(); Sound.ac?.suspend(); } else Sound.ac?.resume();
});
setTimeout(() => { try { init(); } catch (e) { console.error(e); $('#loading').textContent = '起動できませんでした: ' + e.message; } }, 60);
