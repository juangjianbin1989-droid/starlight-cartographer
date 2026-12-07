(function () {
  window.SC = window.SC || {};
  var C = SC.CONFIG;

  function createGame(seed) {
    const world = SC.buildWorld(seed);
    return {
      seed: seed,
      world: world,
      ctx: document.getElementById('game').getContext('2d'),
      state: 'title',           // title | play | pause | over
      ship: SC.createShip(),
      scan: SC.createScan(),
      time: 0,                  // elapsed sim time (twinkle, flicker)
      timeLeft: C.MISSION_TIME,
      data: 0,
      charted: new Set(),
      visited: new Set(['haven']),
      known: new Set(['haven', 'keth']), // Haven + its lane neighbour to start
      logEntries: [],
      flashes: [],
      target: null,
      overReason: null,
      score: 0,
      refuelLogged: false,
      audioTick: 0
    };
  }
  SC.createGame = createGame;

  function log(G, msg) {
    G.logEntries.push(msg);
    const box = document.getElementById('log');
    const el = document.createElement('div');
    el.className = 'log-line';
    el.textContent = msg;
    box.appendChild(el);
    while (box.children.length > 40) box.removeChild(box.firstChild);
    box.scrollTop = box.scrollHeight;
  }
  SC.log = log;

  function gameOver(G, reason) {
    if (G.state !== 'play') return;
    G.state = 'over';
    G.overReason = reason;
    G.score = G.data + G.charted.size * C.CHART_BONUS;
    const title = document.getElementById('over-title');
    const sub = document.getElementById('over-sub');
    if (reason === 'stranded') {
      title.textContent = 'STRANDED';
      sub.textContent = 'Fuel ran out far from any depot. The Lantern drifts dark.';
    } else {
      title.textContent = 'MISSION COMPLETE';
      sub.textContent = 'The survey window closed. The cartographers thank you.';
    }
    document.getElementById('over-data').textContent = G.data + ' Data';
    document.getElementById('over-charted').textContent =
      G.charted.size + ' / 9 systems charted';
    document.getElementById('over-score').textContent = 'Final score: ' + G.score;
    document.getElementById('over-screen').classList.remove('hidden');
    SC.audio.alarm();
  }
  SC.gameOver = gameOver;

  // One fixed 1/60 step of the real rules. Used by the live loop and by shots.
  function stepGame(G, ctrl, dt) {
    if (G.state !== 'play') return;
    G.time += dt;
    G.timeLeft -= dt;
    SC.updateShip(G, ctrl, dt);
    if (G.state !== 'play') return; // stranded during the ship step
    SC.updateScan(G, dt);
    G.flashes.forEach(function (f) { f.t += dt; });
    G.flashes = G.flashes.filter(function (f) { return f.t < 1; });
    if (G.timeLeft <= 0) {
      G.timeLeft = 0;
      gameOver(G, 'time');
    }
  }
  SC.stepGame = stepGame;

  function show(el, on) { el.classList.toggle('hidden', !on); }

  function startGame(G) {
    const debug = G.debug; // keep the playtest handle across restarts
    const fresh = createGame(G.seed);
    // Swap the live game object in place so closures keep working.
    Object.keys(G).forEach(function (k) { delete G[k]; });
    Object.keys(fresh).forEach(function (k) { G[k] = fresh[k]; });
    G.debug = debug;
    document.getElementById('log').innerHTML = '';
    log(G, 'Survey launched from Haven Station. 300s on the clock — chart the map.');
    log(G, 'Tip: slow down near a FUEL DEPOT to dock and refuel.');
    show(document.getElementById('title-screen'), false);
    show(document.getElementById('over-screen'), false);
    show(document.getElementById('pause-screen'), false);
    G.state = 'play';
  }

  function boot() {
    const params = new URLSearchParams(location.search);
    const seed = parseInt(params.get('seed') || '7', 10) || 7;
    const G = createGame(seed);
    SC.game = G; // debug / playtest handle
    G.debug = {
      teleport: function (x, y) { G.ship.x = x; G.ship.y = y; G.ship.vx = 0; G.ship.vy = 0; },
      setFuel: function (v) { G.ship.fuel = v; },
      state: function () {
        return { state: G.state, fuel: G.ship.fuel, data: G.data,
                 charted: G.charted.size, timeLeft: G.timeLeft,
                 logLines: G.logEntries.length, overReason: G.overReason,
                 score: G.score };
      }
    };

    SC.bindCanvasClick(document.getElementById('game'));
    SC.inputHandlers.onCanvasClick = function (x, y) {
      if (G.state !== 'play') return;
      let best = null, bd = 48;
      G.world.planets.forEach(function (p) {
        if (!G.known.has(p.systemId)) return;
        const d = Math.hypot(x - p.x, y - p.y);
        if (d < bd) { bd = d; best = p; }
      });
      if (best) {
        G.target = best;
        log(G, 'Target set: ' + best.name + ' (' + best.type + ')');
      }
    };
    SC.inputHandlers.onKey = function (code) {
      if (code === 'KeyM') {
        SC.audio.setMuted(!SC.audio.muted);
        log(G, SC.audio.muted ? 'Sound muted (M).' : 'Sound on (M).');
        return;
      }
      if (code === 'KeyE') { SC.audio.ensure(); SC.tryScan(G); return; }
      if (code === 'KeyP') {
        if (G.state === 'play') {
          G.state = 'pause';
          show(document.getElementById('pause-screen'), true);
        } else if (G.state === 'pause') {
          G.state = 'play';
          show(document.getElementById('pause-screen'), false);
        }
        return;
      }
      if (code === 'KeyR' && G.state === 'over') { startGame(G); return; }
      if (code === 'Enter' && G.state === 'title') { SC.audio.ensure(); startGame(G); }
    };
    document.getElementById('begin-btn').addEventListener('click', function () {
      SC.audio.ensure();
      startGame(G);
    });
    document.getElementById('scan-btn').addEventListener('click', function () {
      SC.audio.ensure();
      SC.tryScan(G);
    });
    document.getElementById('restart-btn').addEventListener('click', function () {
      startGame(G);
    });
    document.getElementById('resume-btn').addEventListener('click', function () {
      G.state = 'play';
      show(document.getElementById('pause-screen'), false);
    });

    log(G, 'Welcome, Cartographer. The Lantern is fuelled and waiting at Haven Station.');
    SC.updateHUD(G);
    SC.render(G);

    const shot = params.get('shot');
    if (shot) {
      // Screenshot scene: run the real rules forward synchronously, render
      // once, and stop. No rAF loop, no audio, no randomness beyond the seed.
      // Play/end scenes are mid-/post-game, so the title screen must go.
      if (shot !== 'start') show(document.getElementById('title-screen'), false);
      try {
        SC.runShot(G, shot);
      } catch (e) {
        document.title = 'SHOT ERROR: ' + e.message;
        throw e;
      }
      SC.render(G);
      SC.updateHUD(G);
      return;
    }

    // Live loop: fixed 1/60 simulation steps, render every frame.
    let last = performance.now();
    let acc = 0;
    function frame(now) {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      if (G.state === 'play') {
        acc += dt;
        while (acc >= C.STEP) {
          stepGame(G, SC.ctrlFromKeys(), C.STEP);
          acc -= C.STEP;
          if (G.state !== 'play') { acc = 0; break; }
        }
      } else if (G.state === 'title') {
        G.time += dt; // ambient starfield twinkle behind the title
      }
      SC.render(G);
      SC.updateHUD(G);
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
