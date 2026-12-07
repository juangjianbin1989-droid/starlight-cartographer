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
  // same step count always gives the same frame. No hazards kill the pilot
  // on purpose in 'play'; 'end' deliberately never brakes or refuels.
  SC.autopilot = function (G, mode) {
    const s = G.ship;
    if (mode === 'end') {
      const p = G.world.endTarget;
      const d = Math.max(1, dist(s.x, s.y, p.x, p.y));
      return { tx: (p.x - s.x) / d, ty: (p.y - s.y) / d }; // full thrust, no braking
    }
    // 'play': refuel when low, otherwise chase the nearest unscanned planet.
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
      // Bad horizon: full thrust at the farthest world, never brake, never
      // dock, never scan — fuel runs out and the skiff strands.
      for (let i = 0; i < 7200 && G.state === 'play'; i++) { // up to 120s
        SC.stepGame(G, SC.autopilot(G, 'end'), C.STEP);
      }
    }
  };
})();
