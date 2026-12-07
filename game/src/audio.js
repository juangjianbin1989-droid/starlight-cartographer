(function () {
  window.SC = window.SC || {};
  // Tiny WebAudio bleeps generated in code. No audio files.
  // Everything is guarded: with no user gesture yet (e.g. headless shots)
  // the context is never created and every call is a silent no-op.
  const audio = {
    muted: false,
    ctx: null,
    humNodes: null,
    enabled: false
  };
  SC.audio = audio;

  audio.ensure = function () {
    if (audio.ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      audio.ctx = new AC();
      audio.enabled = true;
      return true;
    } catch (e) { return false; }
  };

  function tone(freq, dur, type, vol, slideTo) {
    if (!audio.enabled || audio.muted || !audio.ctx) return;
    try {
      const t0 = audio.ctx.currentTime;
      const o = audio.ctx.createOscillator();
      const g = audio.ctx.createGain();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(freq, t0);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
      g.gain.setValueAtTime(vol || 0.12, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(audio.ctx.destination);
      o.start(t0); o.stop(t0 + dur + 0.02);
    } catch (e) { /* never let sound break the game */ }
  }

  audio.ping = function () { tone(880, 0.18, 'sine', 0.10, 1320); };          // scan start
  audio.chime = function () {                                                 // discovery
    tone(523, 0.16, 'triangle', 0.12);
    setTimeout(function () { tone(784, 0.22, 'triangle', 0.12); }, 110);
    setTimeout(function () { tone(1046, 0.3, 'triangle', 0.10); }, 220);
  };
  audio.alarm = function () { tone(220, 0.5, 'sawtooth', 0.10, 110); };       // stranded / time up
  audio.dock = function () { tone(392, 0.15, 'sine', 0.10, 587); };           // refuel complete
  audio.trade = function () { tone(660, 0.12, 'square', 0.06, 990); };        // derelict trade

  // Short thrust blip; called at most a few times a second by the loop.
  audio.thrustBlip = function () { tone(90, 0.08, 'sawtooth', 0.03, 70); };

  audio.setMuted = function (m) { audio.muted = !!m; };
})();
