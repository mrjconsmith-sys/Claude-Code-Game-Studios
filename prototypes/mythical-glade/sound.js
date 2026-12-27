'use strict';
// Wind, waves and small chimes, made on the spot. Off until the player turns it on.
{
  let ac, amb, master;
  function audio() {
    if (!G.save.sound) {
      if (master) master.gain.setTargetAtTime(0, ac.currentTime, 0.2);
      return;
    }
    if (!ac) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ac = new AC();
      master = ac.createGain();
      master.gain.value = 0;
      master.connect(ac.destination);
      const b = ac.createBuffer(1, ac.sampleRate * 4, ac.sampleRate),
        d = b.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const s = ac.createBufferSource();
      s.buffer = b;
      s.loop = true;
      const f = ac.createBiquadFilter();
      f.type = 'lowpass';
      const g = ac.createGain(),
        l = ac.createOscillator(),
        lg = ac.createGain();
      s.connect(f).connect(g).connect(master);
      l.connect(lg).connect(g.gain);
      s.start();
      l.start();
      amb = { f, g, l, lg };
    }
    ac.resume();
    master.gain.setTargetAtTime(0.9, ac.currentTime, 0.4);
    const s = G.cur.sound;
    amb.f.frequency.value = s.low;
    amb.f.Q.value = s.q;
    amb.g.gain.value = s.vol;
    amb.l.frequency.value = s.waves ? 0.0875 : 0.13;
    amb.lg.gain.value = s.vol * (s.waves ? 0.8 : 0.45);
  }
  function chime(n = 0, soft = 1) {
    if (!G.save.sound || !ac) return;
    const f = G.cur.sound.note * [1, 1.125, 1.25, 1.5, 1.667, 2][n % 6],
      t = ac.currentTime;
    for (const [m, v] of [
      [1, 0.16],
      [2.01, 0.05],
      [3.98, 0.02],
    ]) {
      const o = ac.createOscillator(),
        g = ac.createGain();
      o.frequency.value = f * m;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(v * soft, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.5 / m);
      o.connect(g).connect(master);
      o.start(t);
      o.stop(t + 1.6);
    }
  }
  window.Sound = { audio, chime };
}
