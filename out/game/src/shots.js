(function () {
  window.SC = window.SC || {};
  var C = SC.CONFIG;

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function dist(ax, ay, bx, by) { return Math.hypot(ax - bx, ay - by); }

  // Proportional steering: chase a point, braking as it gets close.
  function pdSteer(ship, tx, ty) {
    const dx = tx - ship.x, dy = ty - ship.y;
    const d = Math.hypot(dx, dy);
    const desired = d < 14 ? 0 : Math.min(C.MAX_SPEED, d * 1.5);
    const dvx = (d > 0 ? dx / d * desired : 0) - ship.vx;
    const dvy = (d > 0 ? dy / d * desired : 0) - ship.vy;
    return { tx: clamp(dvx / 140, -1, 1), ty: clamp(dvy / 140, -1, 1) };
  }

  function nearestUnscannedKnownPlanet(G) {
    const s = G.ship;
    let best = null, bd = Infinity;
    G.world.planets.forEach(function (p) {
      if (p.scanned || !G.known.has(p.systemId)) return;
      const dd = dist(s.x, s.y, p.x, p.y);
      if (dd < bd) { bd = dd; best = p; }
    });
    return best;
  }

  function nearestDepotStar(G) {
    const s = G.ship;
    let best = null, bd = Infinity;
    G.world.systems.forEach(function (sys) {
      if (!sys.depot) return;
      const dd = dist(s.x, s.y, sys.x, sys.y);
      if (dd < bd) { bd = dd; best = sys; }
    });
    return best;
  }

  // Deterministic autopilot used only by screenshot scenes. Same seed +
  // same step count always gives the same frame. 'play' and 'end' both
  // fly efficiently (refuel when low, chase the nearest unscanned planet);
  // 'end' simply runs the whole mission to the clock so the shot shows the
  // MISSION COMPLETE screen with real Data, charted systems and a score.
  SC.autopilot = function (G, mode) {
    const s = G.ship;
    // 'play': refuel when low, otherwise chase the nearest unscanned planet.
    // 'end' flies the same efficient route — only the run length differs.
    if (s.fuel < 40) {
      const depot = nearestDepotStar(G);
      if (s.fuel > 95) return pdSteer(s, s.x, s.y);
      return pdSteer(s, depot.x, depot.y);
    }
    const p = nearestUnscannedKnownPlanet(G);
    if (!p) return pdSteer(s, 110, 610); // everything charted: hold at Haven
    return pdSteer(s, p.x, p.y);
  };

  // Runs a shot scene forward from a fresh world with the fixed 1/60 step.
  SC.runShot = function (G, mode) {
    if (mode === 'start') {
      // Title screen over the map after ~5s of ambient starfield time.
      for (let i = 0; i < 300; i++) G.time += C.STEP;
      return;
    }
    G.state = 'play';
    if (mode === 'play') {
      for (let i = 0; i < 1560 && G.state === 'play'; i++) { // ~26s
        SC.stepGame(G, SC.autopilot(G, 'play'), C.STEP);
        SC.tryScan(G); // scan whenever a planet comes in range
      }
      return;
    }
    if (mode === 'end') {
      // Full mission on the efficient autopilot: scan, refuel, never
      // strand — runs until the 300s mission clock expires (18000 steps
      // at 1/60) so the shot shows MISSION COMPLETE with a real score.
      for (let i = 0; i < 18000 && G.state === 'play'; i++) {
        SC.stepGame(G, SC.autopilot(G, 'end'), C.STEP);
        SC.tryScan(G); // scan whenever a planet comes in range
      }
    }
  };
})();
