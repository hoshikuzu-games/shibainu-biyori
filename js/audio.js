// 効果音とBGM(すべてその場で合成)
const Sound = {
  ac: null, timer: null, step: 0,
  ctx() { this.ac = this.ac || new (window.AudioContext || window.webkitAudioContext)(); this.ac.resume(); return this.ac; },
  tone(freq, at, dur, vol, type = 'sine') {
    const ac = this.ctx(), t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t+0.02); g.gain.exponentialRampToValueAtTime(0.0001, t+dur);
    o.connect(g).connect(ac.destination); o.start(t); o.stop(t+dur+0.05);
  },
  fx(name) {
    if (S.mute) return;
    const seq = { coin: [988,1319], good: [523,659,784], bad: [220,175], win: [523,659,784,1047], shutter: [1800,900], tap: [660] }[name];
    try { seq.forEach((f,i) => this.tone(f, i*0.08, 0.18, 0.09, name === 'bad' ? 'square' : 'triangle')); } catch (e) {}
  },
  bgm() {
    clearInterval(this.timer); this.timer = null;
    if (!S.bgm || S.mute) return;
    const chords = [[262,330,392],[220,262,330],[175,220,262],[196,247,294]];
    const melody = [4,2,0,1, 2,1,0,-1, 1,2,4,2, 0,-1,1,0];
    this.timer = setInterval(() => {
      if (document.hidden || S.mute) return;
      try {
        const i = this.step++, c = chords[Math.floor(i/4) % 4];
        if (i % 4 === 0) c.forEach(f => this.tone(f/2, 0, 2.1, 0.022));
        const m = melody[i % 16]; if (m >= 0 && !S.asleep) this.tone([c[0],c[1],c[2],c[0]*2,c[1]*2][m]*2, 0, 0.55, 0.028, 'triangle');
        else if (S.asleep && i % 2 === 0) this.tone(c[i%3]*2, 0, 1.2, 0.012);
      } catch (e) {}
    }, 520);
  },
};
