(function () {
  window.SC = window.SC || {};
  var C = SC.CONFIG;

  function dist(ax, ay, bx, by) { return Math.hypot(ax - bx, ay - by); }

  SC.createScan = function () {
    return { active: false, t: 0, planet: null, cooldown: 0 };
  };

  // E key / Scan button / autopilot all funnel through here.
  SC.tryScan = function (G) {
    if (G.state !== 'play') return;
    if (G.scan.active || G.scan.cooldown > 0) return;
    const s = G.ship;

    // Derelict trade takes priority when docked next to it.
    const d = G.world.derelict;
    if (!d.used && dist(s.x, s.y, d.x, d.y) < C.DERELICT_RANGE) {
      if (G.data >= C.DERELICT_COST) {
        d.used = true;
        G.data -= C.DERELICT_COST;
        s.fuel = C.FUEL_MAX;
        SC.log(G, 'Derelict Waystation: traded ' + C.DERELICT_COST +
          ' Data for a full tank — the old reactor still hums');
        SC.audio.trade();
      } else {
        SC.log(G, 'Derelict Waystation wants ' + C.DERELICT_COST +
          ' Data for fuel — you only have ' + G.data);
      }
      G.scan.cooldown = C.SCAN_COOLDOWN;
      return;
    }

    // Nearest unscanned planet in range.
    let best = null, bd = Infinity;
    G.world.planets.forEach(function (p) {
      if (p.scanned) return;
      const dd = dist(s.x, s.y, p.x, p.y);
      if (dd < C.SCAN_RANGE && dd < bd) { bd = dd; best = p; }
    });
    if (!best) return;
    G.scan.active = true;
    G.scan.t = 0;
    G.scan.planet = best;
    SC.audio.ping();
  };

  SC.updateScan = function (G, dt) {
    if (G.scan.cooldown > 0) G.scan.cooldown -= dt;
    if (!G.scan.active) return;
    G.scan.t += dt;
    if (G.scan.t < C.SCAN_TIME) return;
    const p = G.scan.planet;
    G.scan.active = false;
    G.scan.planet = null;
    G.scan.cooldown = C.SCAN_COOLDOWN;
    if (!p || p.scanned) return;
    p.scanned = true;
    let value = p.value;
    let bonus = '';
    if (G.world.anomalies[p.systemId]) {
      delete G.world.anomalies[p.systemId];
      value *= 2;
      bonus = ' (Anomaly! survey doubled)';
    }
    G.data += value;
    const info = SC.TYPE_INFO[p.type];
    SC.log(G, 'Found: ' + p.type + ' world ' + p.name + ' — ' + info.flavor +
      ', +' + value + ' Data' + bonus);
    G.flashes.push({ x: p.x, y: p.y, t: 0 });
    SC.audio.chime();
    // A system is charted once every planet in it is surveyed.
    const sys = G.world.byId[p.systemId];
    if (sys.planets.every(function (q) { return q.scanned; }) &&
        !G.charted.has(sys.id)) {
      G.charted.add(sys.id);
      SC.log(G, 'System charted: ' + sys.name + ' (' + G.charted.size +
        '/9) — +' + C.CHART_BONUS + ' score bonus at mission end');
    }
  };
})();
