// メニュー、ショップ、ミニゲーム、おさんぽ、記録、写真
let mode = null;
const today = () => { const d = new Date(); return `${d.getFullYear()}/${d.getMonth()+1}/${d.getDate()}`; };
const bondName = () => ['出会ったばかり','顔見知り','なかよし','親友','家族'][Math.min(4, Math.floor(Math.sqrt(S.bond/25)))];
function diary(text) { S.diary.unshift([today(), text]); S.diary.length = Math.min(S.diary.length, 60); }
function earn(n) { S.coins = Math.max(0, S.coins + n); }
function daily() {
  if (S.daily?.date === today()) return S.daily;
  const seed = [...today()].reduce((a,c) => a*31 + c.charCodeAt(0) >>> 0, 7);
  const picks = [0,1,2].map(i => (seed + i*3) % MISSIONS.length);
  return S.daily = { date: today(), list: picks, prog: {}, claimed: {} };
}
// 行動を記録して、ミッションと実績を進める
function track(key, n = 1) {
  S.count[key] = (S.count[key] || 0) + n; S.bond += n * (key === 'pet' ? 0.3 : 1);
  const d = daily(); d.prog[key] = (d.prog[key] || 0) + n;
  for (const i of d.list) { const [k, goal, text, reward] = MISSIONS[i];
    if (k === key && d.prog[k] >= goal && !d.claimed[i]) { d.claimed[i] = true; earn(reward); toast(`ミッション達成「${text}」+${reward}コイン`); Sound.fx('win'); } }
  for (const a of ACHIEVEMENTS) if (a.key === key && !S.done[a.id] && S.count[key] >= a.goal) {
    S.done[a.id] = today(); earn(a.reward); toast(`${a.icon} 実績「${a.title}」+${a.reward}コイン`); diary(`実績「${a.title}」を達成した`); Sound.fx('win');
  }
}
const queue = []; let toasting = false;
function toast(text) {
  queue.push(text); if (toasting) return; toasting = true;
  const next = () => { const t = queue.shift(); if (!t) return toasting = false; const el = $('#toast'); el.textContent = t; el.classList.add('on');
    setTimeout(() => { el.classList.remove('on'); setTimeout(next, 350); }, 2200); };
  next();
}

// ---- ミニゲームとおさんぽ ----
function begin(m) {
  if (S.asleep) return say(`${S.name}は眠っています`);
  if (action || mode) return say('いまは手がはなせないみたい');
  if (S.energy < 15) return say('つかれているみたい。寝かせてあげよう');
  closeMenu(); mode = m; document.body.classList.add('playing'); $('#hud').hidden = false; ball.show = false; m.init();
}
function finish(result, coins, xp) {
  mode = null; document.body.classList.remove('playing'); $('#hud').hidden = true; ball.show = true;
  earn(coins); S.energy = clamp(S.energy-10,0,100); S.mood = clamp(S.mood+14,0,100); S.food = clamp(S.food-6,0,100);
  say(`${result} +${coins}コイン`); Sound.fx('win'); gain(xp);
}
const hud = text => $('#hudtext').textContent = text;

const catchGame = () => ({
  cam: { yaw: 0, pitch: 0.2, dist: 4.9, target: [0,0.75,0] },
  init() { this.t = 30; this.score = 0; this.items = []; this.next = 0.5; this.x = 0; dog.x = dog.z = 0; say('左右にドラッグして、おやつをキャッチ！'); },
  point(e) { this.x = clamp((e.clientX/innerWidth - 0.5)*2.5, -1.1, 1.1); },
  update(dt, g) {
    this.t -= dt; this.next -= dt;
    if (this.next <= 0 && this.t > 1.5) { const bad = Math.random() < 0.22, gold = !bad && Math.random() < 0.1;
      this.items.push({ x: (Math.random()-0.5)*2.1, y: 2.3, v: 0.75 + (30-this.t)*0.018 + Math.random()*0.2, kind: bad ? 'chili' : gold ? 'coin' : 'meat' }); this.next = 0.85 - (30-this.t)*0.012; }
    if (Math.abs(this.x - dog.x) > 0.05) walkTo(this.x, 0, 2.4, dt); else turn(0, dt*10);
    g.hp = -0.35; g.hy = 0; g.tongue = 1; g.wag = 1;
    for (const it of this.items) {
      it.y -= it.v*dt;
      const hx = dog.x + Math.sin(dog.yaw)*0.45;
      if (!it.hit && it.y < 1.3 && it.y > 0.75 && Math.abs(it.x - hx) < 0.32) {
        it.hit = true; const p = it.kind === 'chili' ? -3 : it.kind === 'coin' ? 5 : 1;
        this.score = Math.max(0, this.score+p); float(p > 0 ? `+${p}` : '💦', [it.x,1.3,0]); Sound.fx(p > 0 ? 'coin' : 'bad');
      }
    }
    this.items = this.items.filter(i => !i.hit && i.y > 0.05);
    hud(`残り ${Math.ceil(this.t)}秒　${this.score}点　最高 ${S.best.catch}点`);
    if (this.t <= 0) { const best = this.score > S.best.catch; if (best) S.best.catch = this.score; track('game'); finish(`${this.score}点！${best ? '最高記録！' : ''}`, this.score*4, 8 + this.score); }
  },
  scene(list) {
    for (const i of this.items) {
      const m = M.chain(M.t(i.x,i.y,0), M.ry(time*3));
      if (i.kind === 'chili') { list.push({ mesh: World.bits.chili, m: M.chain(m, M.rx(3.14), M.s(0.07,0.22,0.07)), gloss: 0.6 }, { mesh: World.bits.stem, m: M.chain(m, M.s(0.018,0.07,0.018)) }); }
      else if (i.kind === 'coin') list.push({ mesh: World.bits.coin, m: M.mul(m, M.s(0.1,0.1,0.025)), gloss: 1.4 });
      else list.push({ mesh: World.bits.meat, m: M.mul(m, M.s(0.12,0.085,0.07)), gloss: 0.3 });
    }
  },
});

const digGame = () => ({
  cam: { yaw: 0, pitch: 0.66, dist: 5.8, target: [0,0.25,0.15] },
  init() {
    this.spots = []; for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) this.spots.push({ x: (i-1.5)*0.5, z: (j-1)*0.75 + 0.25, dug: false });
    this.goal = Math.floor(Math.random()*12); this.tries = 5; this.pick = null; this.t = 0; this.hint = '土の山をタップして宝物を探そう'; dog.x = 0; dog.z = -0.9;
  },
  tap(e) {
    if (this.pick !== null || this.done) return;
    let best = null, bd = 48;
    this.spots.forEach((s,i) => { const q = M.point(R.vp, [s.x,0.08,s.z]), d = Math.hypot((q[0]+1)/2*innerWidth - e.clientX, (1-q[1])/2*innerHeight - e.clientY); if (!s.dug && d < bd) { bd = d; best = i; } });
    if (best !== null) { this.pick = best; this.t = 0; Sound.fx('tap'); }
  },
  update(dt, g) {
    g.hy = 0; g.wag = 0.9;
    if (this.pick !== null) {
      const s = this.spots[this.pick], dx = s.x - dog.x, dz = s.z - dog.z, d = Math.hypot(dx,dz) || 1;
      if (!this.t && d > 0.62) walkTo(s.x - dx/d*0.55, s.z - dz/d*0.55, 1.8, dt);
      else {
        if (!this.t) Sound.play('dig');
        this.t += dt; turn(Math.atan2(dx,dz), dt*12);
        Object.assign(g, { y: 0.53, pitch: 0.34, hp: 0.75, fl: -0.7 + Math.sin(this.t*22)*0.5, fr: -0.7 - Math.sin(this.t*22)*0.5 });
        if (this.t > 1.2) {
          s.dug = true; this.tries--;
          const found = this.pick === this.goal, a = this.spots[this.pick], b = this.spots[this.goal], far = Math.hypot(a.x-b.x, a.z-b.z);
          this.pick = null; this.t = 0;
          if (found) { this.done = { win: true, wait: 2 }; this.hint = '宝物を見つけた！'; track('dig'); bark(2,1.2); }
          else if (!this.tries) { this.done = { wait: 2 }; this.hint = 'ざんねん、ここにありました'; this.spots[this.goal].dug = true; Sound.fx('bad'); }
          else this.hint = far < 0.8 ? 'すぐ近くのにおいがする！' : far < 1.45 ? 'すこしにおう…' : 'ぜんぜんにおわない';
        }
      }
    } else { g.hp = 0.25 + Math.sin(time*9)*0.04; }
    hud(`${this.hint}　あと${this.tries}回`);
    if (this.done && (this.done.wait -= dt) <= 0) { const win = this.done.win; track('game'); finish(win ? '大当たり！' : 'また挑戦しよう', win ? 50 + this.tries*25 : 10, win ? 18 : 5); }
  },
  scene(list) {
    this.spots.forEach((s,i) => {
      list.push({ mesh: s.dug ? World.bits.hole : World.bits.mound, m: M.chain(M.t(s.x,0,s.z), M.s(0.19, s.dug ? 0.012 : 0.11, 0.17)) });
      if (s.dug && i === this.goal) { const m = M.chain(M.t(s.x,0.25 + Math.sin(time*5)*0.03,s.z), M.ry(time*2));
        list.push({ mesh: World.bits.bone, m: M.mul(m, M.s(0.13,0.036,0.036)), gloss: 0.5 });
        for (const a of [1,-1]) for (const b of [1,-1]) list.push({ mesh: World.bits.bone, m: M.chain(m, M.t(a*0.13,0,b*0.033), M.s(0.045)), gloss: 0.5 }); }
    });
  },
});

const walk = () => ({
  panting: true,
  cam: { yaw: 0, pitch: 0.24, dist: 5.6, target: [0,0.6,-0.5] },
  init() { this.t = 0; this.next = 4; this.found = 0; this.coins = 10; this.a = 0; this.pause = 0; this.seen = new Set(); say('おさんぽに出発！'); bark(2,1.1); },
  update(dt, g) {
    this.t += dt; g.tongue = 1; g.wag = 1;
    if (this.pause > 0) { this.pause -= dt; sitPose(g); g.hy = Math.sin(time*2)*0.25; }
    else { this.a += dt*0.62; walkTo(Math.sin(this.a)*0.75, Math.cos(this.a)*0.8 - 0.8, 1.25, dt); g.hy = Math.sin(time*1.4)*0.35; }
    if (this.t > this.next && this.found < 5) {
      let i; do i = Math.floor(Math.random()*WALK_EVENTS.length); while (this.seen.has(i)); this.seen.add(i);
      const [text, r] = WALK_EVENTS[i]; this.found++; this.next += 5.2; this.pause = 1.7; say(text); diary(`おさんぽ中、${text}`);
      if (r.coins) { this.coins += r.coins; float('🪙', headPos()); Sound.fx('coin'); } else float(r.item ? FOODS[r.item].icon : '❗', headPos());
      for (const k of ['mood','clean','energy']) if (r[k]) S[k] = clamp(S[k]+r[k],0,100);
      if (r.item) S.inv[r.item] = (S.inv[r.item] || 0) + 1;
      if (r.xp) S.xp += r.xp; if (r.dig) track('dig');
    }
    hud(`${PLACES[S.place].name}をおさんぽ中　${Math.min(this.found,5)}/5`);
    if (this.t > 31) { track('walk'); finish('おさんぽ楽しかったね', this.coins, 15); }
  },
  scene() {},
});

// ---- 写真 ----
function takePhoto() {
  closeMenu(); Sound.fx('shutter');
  R.render(scene(), cam, environment(), time);
  const src = $('#view'), c = document.createElement('canvas');
  c.width = 480; c.height = Math.round(480*src.height/src.width); c.getContext('2d').drawImage(src, 0, 0, c.width, c.height);
  const url = c.toDataURL('image/jpeg', 0.82);
  S.album.unshift(url); S.album.length = Math.min(S.album.length, 8);
  track('photo'); save(); showPhoto(url);
}
function showPhoto(url) { $('#photo img').src = url; $('#photo').hidden = false; }

// ---- メニュー ----
const TABS = [['shop','🛒','お店'],['dress','👒','きせかえ'],['out','🗺️','おでかけ'],['record','📖','きろく'],['set','⚙️','せってい']];
let tab = null;
const row = (icon, title, sub, btn, data, off) => `<div class="item"><b>${icon}</b><div><strong>${title}</strong><small>${sub}</small></div>${btn ? `<button data-do="${data}" ${off ? 'class="off"' : ''}>${btn}</button>` : ''}</div>`;
const CREDITS = `<h3>音のクレジット</h3>
<p>"Puppy Barking" / "Dog Panting Fast" by Daniel Simon (<a href="https://soundbible.com/" target="_blank" rel="noopener">SoundBible.com</a>), <a href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noopener">CC BY 3.0</a></p>
<p>"Leaves in the wind" by Gravity Sound, <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a></p>
<p><small>上記は切り出し・音量調整・ループ加工をしています。ほかの音を含む一覧は <a href="sounds/CREDITS.md" target="_blank">sounds/CREDITS.md</a></small></p>`;
const PAGES = {
  shop: () => '<h3>ごはん</h3>' + Object.entries(FOODS).map(([k,f]) => row(f.icon, f.name, `おなか+${f.food} きげん+${f.mood}${k === 'kibble' ? '' : `　持っている数 ${S.inv[k] || 0}`}`, f.price ? `🪙${f.price}` : '', 'food:'+k, S.coins < f.price)).join('')
    + '<h3>ボール</h3>' + Object.entries(BALLS).map(([k,b]) => { const own = !b.price || S.owned[k]; return row('⚽', b.name, own ? '持っている' : '', S.ball === k ? '使用中' : own ? '使う' : `🪙${b.price}`, 'ball:'+k, !own && S.coins < b.price); }).join(''),
  dress: () => '<h3>アクセサリー</h3>' + Object.entries(WEAR).map(([k,w]) => { const own = !w.price || S.owned[k], on = S.wear[w.slot] === k; return row(w.icon, w.name, own ? '持っている' : '', on ? (w.slot === 'collar' ? '使用中' : 'はずす') : own ? 'つける' : `🪙${w.price}`, 'wear:'+k, !own && S.coins < w.price); }).join('')
    + '<h3>毛色</h3>' + Object.entries(COATS).map(([k,c]) => { const own = !c.price || S.owned['coat_'+k]; return row('🐕', c.name, own ? '選べます' : '', S.coat === k ? '選択中' : own ? '変える' : `🪙${c.price}`, 'coat:'+k, !own && S.coins < c.price); }).join(''),
  out: () => '<h3>あそび</h3>' + row('🐾','おさんぽ','いろいろな出来事がおこる','出発','go:walk') + row('🍗','おやつキャッチ',`30秒勝負　最高 ${S.best.catch}点`,'遊ぶ','go:catch') + row('🦴','宝さがし','においのヒントで掘り当てる','遊ぶ','go:dig') + row('📷','写真を撮る','アルバムに8枚まで保存','撮る','go:photo')
    + '<h3>場所</h3>' + Object.entries(PLACES).map(([k,p]) => row(p.icon, p.name, level() < p.lv ? `レベル${p.lv}で行けます` : '', S.place === k ? '滞在中' : level() < p.lv ? '🔒' : '行く', 'place:'+k, level() < p.lv)).join(''),
  record: () => { const d = daily(); return '<h3>今日のミッション</h3>' + d.list.map(i => { const [k,goal,text,r] = MISSIONS[i]; return row(d.claimed[i] ? '✅' : '⬜', text, `${Math.min(goal, d.prog[k] || 0)}/${goal}　ごほうび🪙${r}`); }).join('')
    + `<h3>なつき度</h3>${row('💞', bondName(), `ポイント ${Math.floor(S.bond)}`)}`
    + '<h3>アルバム</h3><div class="album">' + (S.album.map((u,i) => `<img src="${u}" data-do="album:${i}" alt="写真">`).join('') || '<small>まだ写真がありません</small>') + '</div>'
    + `<h3>実績 ${Object.keys(S.done).length}/${ACHIEVEMENTS.length}</h3>` + ACHIEVEMENTS.map(a => row(S.done[a.id] ? a.icon : '🔒', a.title, `${STAT_NAMES[a.key]} ${Math.min(a.goal, S.count[a.key] || 0)}/${a.goal}　🪙${a.reward}`)).join('')
    + '<h3>日記</h3>' + (S.diary.map(([day,t]) => `<p><small>${day}</small> ${t.replace(/[<>&]/g,'')}</p>`).join('') || '<small>これから書かれます</small>'); },
  set: () => row('🎵','BGM','昼と夜で曲が変わります', S.bgm ? 'ON' : 'OFF','opt:bgm') + row('🐦','環境音','鳥、波、風、虫の声', S.amb ? 'ON' : 'OFF','opt:amb') + row('🔊','音全体','すべての音', S.mute ? 'OFF' : 'ON','opt:mute')
    + row('🕒','時間帯','「自動」は実際の時刻に合わせます', { auto: '自動', morning: '朝', day: '昼', evening: '夕方', night: '夜' }[S.clock],'opt:clock')
    + row('✨','画質','重いときは「軽量」', { auto: '自動', high: '高画質', low: '軽量' }[S.quality],'opt:quality')
    + row('✏️','なまえ', '', '変える','opt:name')
    + '<h3>データの引っ越し</h3><textarea id="code" rows="3" placeholder="引っ越しコード"></textarea><div class="row">' + '<button data-do="opt:export">コードを出す</button><button data-do="opt:import">コードを読み込む</button></div><h3></h3><button data-do="opt:reset" class="danger">最初からやり直す</button>' + CREDITS,
};
function openMenu(t) { if (mode) return; tab = t; $('#sheet').hidden = false; renderMenu(); $('#page').scrollTop = 0; }
function closeMenu() { tab = null; $('#sheet').hidden = true; }
function renderMenu() {
  $('#title').textContent = TABS.find(t => t[0] === tab)[2]; $('#wallet').textContent = `🪙 ${Math.floor(S.coins)}`;
  const y = $('#page').scrollTop; $('#page').innerHTML = PAGES[tab](); $('#page').scrollTop = y;
}
function buy(key, price) { if (!price || S.owned[key]) return true; if (S.coins < price) { toast('コインが足りません'); Sound.fx('bad'); return false; } earn(-price); S.owned[key] = true; Sound.fx('coin'); return true; }
const DO = {
  food(k) { const f = FOODS[k]; if (S.coins < f.price) return toast('コインが足りません'); earn(-f.price); S.inv[k] = (S.inv[k] || 0)+1; Sound.fx('coin'); toast(`${f.name}を買いました`); },
  ball(k) { if (buy(k, BALLS[k].price)) S.ball = k; },
  wear(k) { const w = WEAR[k]; if (!buy(k, w.price)) return; S.wear[w.slot] = S.wear[w.slot] === k && w.slot !== 'collar' ? null : k; },
  coat(k) { if (S.coat === k || !buy('coat_'+k, COATS[k].price)) return; S.coat = k; closeMenu(); $('#loading').hidden = false; $('#loading').textContent = '毛色を変えています…'; setTimeout(() => { loadDog(); $('#loading').hidden = true; }, 60); },
  place(k) { if (level() < PLACES[k].lv || S.place === k) return; if (action) return toast('いまは手がはなせないみたい'); S.place = k; closeMenu(); say(`${PLACES[k].name}にやってきた`); diary(`${PLACES[k].name}に行った`); bark(1); },
  go(k) { if (k === 'photo') return takePhoto(); begin({ walk, catch: catchGame, dig: digGame }[k]()); },
  album(i) { showPhoto(S.album[i]); },
  opt(k) {
    const cycle = (key, list) => S[key] = list[(list.indexOf(S[key])+1) % list.length];
    if (k === 'bgm') S.bgm = !S.bgm;
    if (k === 'amb') S.amb = !S.amb;
    if (k === 'mute') S.mute = !S.mute;
    if (['bgm','amb','mute'].includes(k)) syncSound();
    if (k === 'clock') cycle('clock', ['auto','morning','day','evening','night']);
    if (k === 'quality') { cycle('quality', ['auto','high','low']); applyQuality(); }
    if (k === 'name') { closeMenu(); $('#dlg').hidden = false; $('#input').value = S.name; }
    if (k === 'export') { const { album, ...rest } = S; $('#code').value = btoa(unescape(encodeURIComponent(JSON.stringify(rest)))); $('#code').select(); return false; }
    if (k === 'import') { try { const d = JSON.parse(decodeURIComponent(escape(atob($('#code').value.trim())))); if (typeof d.xp !== 'number') throw 0; const album = S.album; S = restore(d); S.album = album; save(); loadDog(); toast('読み込みました'); } catch (e) { toast('コードが正しくありません'); return false; } }
    if (k === 'reset') { const b = $('.danger'); if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'もう一度押すと全部消えます'; return false; } S = fresh(); save(); applyQuality(); loadDog(); syncSound(); closeMenu(); }
  },
};
function bindMenu() {
  $('#tabs').innerHTML = TABS.map(([k,i,n]) => `<button data-tab="${k}"><b>${i}</b>${n}</button>`).join('');
  $('#tabs').onclick = e => { const b = e.target.closest('[data-tab]'); if (b) openMenu(b.dataset.tab); };
  $('#close').onclick = closeMenu;
  $('#sheet').onclick = e => {
    if (e.target.id === 'sheet') return closeMenu();
    const el = e.target.closest('[data-do]'); if (!el) return;
    const [kind, arg] = el.dataset.do.split(':'), keep = DO[kind](arg);
    save(); ui(); if (tab && keep !== false) renderMenu();
  };
  $('#quit').onclick = () => { mode = null; document.body.classList.remove('playing'); $('#hud').hidden = true; ball.show = true; dog.x = dog.z = 0; say('中断しました'); };
  $('#photo button').onclick = () => $('#photo').hidden = true;
}
