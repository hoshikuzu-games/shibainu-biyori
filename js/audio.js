// 効果音・BGM・環境音(sounds/ のMP3を再生。読めない場合は合成音)
const SFX = { bark_puppy: .8, bark_adult: .75, bark_happy: .75, whine: .6, eat: .75, splash: .7, shake: .85, bowl: .8, pet: .55,
  throw: .6, bounce: .9, step: .3, dig: .9, jump: .55, tap: .45, coin: .6, levelup: .75, good: .5, bad: .45, shutter: 1 };
const LOOPS = { pant: .35, sleep: .55, bgm_day: .3, bgm_night: .3, amb_garden: .2, amb_beach: .3, amb_forest: .4, amb_night: .5 };

const Sound = {
  ac: null, buf: {}, pending: {}, loops: {}, last: {}, unlocked: false,
  ctx() { this.ac = this.ac || new (window.AudioContext || window.webkitAudioContext)(); if (!document.hidden) this.ac.resume(); return this.ac; },
  // 読み込み結果: AudioBuffer、file:// では 'element'、失敗は null
  load(name) {
    return this.pending[name] ||= (async () => {
      const url = `sounds/${name}.mp3`;
      if (location.protocol === 'file:') return this.buf[name] = 'element';
      try {
        const res = await fetch(url); if (!res.ok) throw new Error(res.status);
        const data = await res.arrayBuffer();
        return this.buf[name] = await new Promise((ok, ng) => this.ctx().decodeAudioData(data, ok, ng));
      } catch (e) { console.warn('音声を読み込めません', url); return this.buf[name] = null; }
    })();
  },
  // 最初の操作のあとで呼ぶ(ブラウザの自動再生制限のため)
  unlock() {
    try { this.ctx(); } catch (e) { return; }
    if (this.unlocked) return;
    this.unlocked = true; Object.keys(SFX).forEach(n => this.load(n));
  },
  play(name, rate = 1, gap = 0.08) {
    if (S.mute || !this.unlocked || document.hidden) return false;
    const now = performance.now()/1000; if (now - (this.last[name] || -9) < gap) return true;
    const b = this.buf[name];
    if (!b) { this.load(name); return false; }
    this.last[name] = now;
    try {
      if (b === 'element') { const a = new Audio(`sounds/${name}.mp3`); a.volume = SFX[name]; a.playbackRate = rate; a.play().catch(() => {}); }
      else { const s = this.ac.createBufferSource(), g = this.ac.createGain(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = SFX[name]; s.connect(g).connect(this.ac.destination); s.start(); }
    } catch (e) { return false; }
    return true;
  },
  loop(name, on) {
    const cur = this.loops[name];
    if (!on) {
      if (!cur) return; delete this.loops[name];
      if (cur.el) cur.el.pause();
      if (cur.src) { const t = this.ac.currentTime; cur.gain.gain.setTargetAtTime(0, t, 0.15); cur.src.stop(t+0.8); }
      return;
    }
    if (cur) return;
    const b = this.buf[name];
    if (!b) { this.load(name); return; }
    if (b === 'element') { const el = new Audio(`sounds/${name}.mp3`); el.loop = true; el.volume = LOOPS[name]; el.play().catch(() => delete this.loops[name]); this.loops[name] = { el }; return; }
    const src = this.ac.createBufferSource(), gain = this.ac.createGain(), t = this.ac.currentTime;
    src.buffer = b; src.loop = true; src.loopStart = 0.03; src.loopEnd = b.duration - 0.05;
    gain.gain.setValueAtTime(0, t); gain.gain.linearRampToValueAtTime(LOOPS[name], t+0.6);
    src.connect(gain).connect(this.ac.destination); src.start(); this.loops[name] = { src, gain };
  },
  // いまの状況に合わせて、流すループ音を切り替える
  sync(state) {
    if (!this.unlocked) return;
    const live = !S.mute && !document.hidden;
    const dark = state.night || S.asleep;
    const amb = dark ? 'amb_night' : { garden: 'amb_garden', sakura: 'amb_garden', beach: 'amb_beach', autumn: 'amb_forest', snow: 'amb_forest' }[S.place];
    const want = { [amb]: S.amb, [dark ? 'bgm_night' : 'bgm_day']: S.bgm, sleep: S.asleep, pant: state.pant && !S.asleep };
    for (const n in LOOPS) this.loop(n, live && !!want[n]);
  },
  tone(freq, at, dur, vol, type = 'sine') {
    const ac = this.ctx(), t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t+0.02); g.gain.exponentialRampToValueAtTime(0.0001, t+dur);
    o.connect(g).connect(ac.destination); o.start(t); o.stop(t+dur+0.05);
  },
  fx(name) {
    if (S.mute || this.play(name === 'win' ? 'good' : name)) return;
    const seq = { coin: [988,1319], good: [523,659,784], bad: [220,175], win: [523,659,784,1047], shutter: [1800,900], tap: [660] }[name];
    try { seq?.forEach((f,i) => this.tone(f, i*0.08, 0.18, 0.09, name === 'bad' ? 'square' : 'triangle')); } catch (e) {}
  },
};
