(function () {
  window.SC = window.SC || {};
  var C = SC.CONFIG;

  SC.createShip = function () {
    return { x: 110, y: 610, vx: 0, vy: 0, angle: -Math.PI / 2,
             fuel: C.FUEL_MAX, trail: [], thrusting: false };
  };

  function dist(ax, ay, bx, by) { return Math.hypot(ax - bx, ay - by); }

  // ctrl: {tx, ty} thrust direction, each in [-1, 1]. Fixed-step update.
  SC.updateShip = function (G, ctrl, dt) {
    const s = G.ship;
    const mag = Math.hypot(ctrl.tx, ctrl.ty);
    s.thrusting = mag > 0.05;
    if (s.thrusting) {
      const nx = ctrl.tx / mag, ny = ctrl.ty / mag;
      const power = Math.min(1, mag);
      s.vx += nx * C.THRUST * power * dt;
      s.vy += ny * C.THRUST * power * dt;
      s.fuel -= C.THRUST_DRAIN * power * dt;
      // Steer the nose toward the thrust direction.
      const want = Math.atan2(ny, nx);
      let d = want - s.angle;
      while (d > Math.PI) d -= 2 * Math.PI;
      while (d < -Math.PI) d += 2 * Math.PI;
      s.angle += d * Math.min(1, 10 * dt);
      s.trail.unshift({ x: s.x, y: s.y });
      if (s.trail.length > 36) s.trail.pop();
      if (G.audioTick === undefined) G.audioTick = 0;
      G.audioTick += dt;
      if (G.audioTick > 0.25) { G.audioTick = 0; SC.audio.thrustBlip(); }
    }
    // Drag + speed clamp (drift and inertia: the ship never stops dead).
    const damp = Math.exp(-C.DRAG * dt);
    s.vx *= damp; s.vy *= damp;
    const sp = Math.hypot(s.vx, s.vy);
    if (sp > C.MAX_SPEED) { s.vx *= C.MAX_SPEED / sp; s.vy *= C.MAX_SPEED / sp; }
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    // Soft bounce off the map edge.
    if (s.x < 16) { s.x = 16; s.vx = Math.abs(s.vx) * 0.4; }
    if (s.x > C.W - 16) { s.x = C.W - 16; s.vx = -Math.abs(s.vx) * 0.4; }
    if (s.y < 16) { s.y = 16; s.vy = Math.abs(s.vy) * 0.4; }
    if (s.y > C.H - 16) { s.y = C.H - 16; s.vy = -Math.abs(s.vy) * 0.4; }

    // Entering a new system costs a jump fee and reveals it + its neighbours.
    const sys = nearestSystem(G, s.x, s.y);
    if (sys && !G.visited.has(sys.id)) {
      G.visited.add(sys.id);
      G.known.add(sys.id);
      G.world.lanes.forEach(function (lane) {
        if (lane[0] === sys.id) G.known.add(lane[1]);
        if (lane[1] === sys.id) G.known.add(lane[0]);
      });
      s.fuel -= C.JUMP_FUEL;
      SC.log(G, 'Jumped into ' + sys.name + ' system — ' + C.JUMP_FUEL + ' fuel');
    }

    // Docking: slow + close to a depot star refuels. Fast fly-bys do not.
    const depot = nearestDepot(G, s.x, s.y);
    const speed = Math.hypot(s.vx, s.vy);
    if (depot && speed < C.DOCK_SPEED) {
      const before = s.fuel;
      s.fuel = Math.min(C.FUEL_MAX, s.fuel + C.REFUEL_RATE * dt);
      if (before < C.FUEL_MAX && s.fuel >= C.FUEL_MAX && !G.refuelLogged) {
        G.refuelLogged = true;
        SC.log(G, 'Refuelled at ' + depot.name + ' — tank full');
        SC.audio.dock();
      }
      if (s.fuel < C.FUEL_MAX) G.refuelLogged = false;
    }

    // Stranded: out of fuel away from a dock. (Docked at 0 fuel trickles back.)
    if (s.fuel <= 0) {
      s.fuel = 0;
      if (depot && speed < C.DOCK_SPEED) { s.fuel = 2; }
      else { SC.gameOver(G, 'stranded'); }
    }
  };

  function nearestSystem(G, x, y) {
    let best = null, bd = Infinity;
    G.world.systems.forEach(function (s) {
      const d = dist(x, y, s.x, s.y);
      if (d < C.SYSTEM_RADIUS && d < bd) { bd = d; best = s; }
    });
    return best;
  }
  function nearestDepot(G, x, y) {
    let best = null, bd = Infinity;
    G.world.systems.forEach(function (s) {
      if (!s.depot) return;
      const d = dist(x, y, s.x, s.y);
      if (d < C.DEPOT_RANGE && d < bd) { bd = d; best = s; }
    });
    return best;
  }
  SC.nearestDepot = nearestDepot;
})();
