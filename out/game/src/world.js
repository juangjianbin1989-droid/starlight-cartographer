(function () {
  window.SC = window.SC || {};
  // Hand-placed star map: 9 systems, lanes, depots, planets, derelict.
  // Planet types carry a palette + a flavour phrase used by the discovery log.
  SC.TYPE_INFO = {
    Verdant: { color: '#4caf6d', dark: '#1e5c38', light: '#9be8b6', flavor: 'lush biosphere' },
    Ember:   { color: '#ff7a3c', dark: '#7a2a08', light: '#ffc46b', flavor: 'crystal vents' },
    Frost:   { color: '#bfe8ff', dark: '#5a7fa0', light: '#ffffff', flavor: 'ice caverns' },
    Ocean:   { color: '#3d9bff', dark: '#0b3d7a', light: '#a8d8ff', flavor: 'abyssal trenches' },
    Ruin:    { color: '#b8b0a4', dark: '#4c463c', light: '#e8e0d0', flavor: 'ancient vaults' }
  };

  function planet(id, name, systemId, type, value, x, y, r) {
    return { id: id, name: name, systemId: systemId, type: type, value: value,
             x: x, y: y, r: r, scanned: false };
  }

  SC.buildWorld = function (seed) {
    const rng = SC.makeRng(seed);
    const systems = [
      { id: 'haven', name: 'Haven', x: 110, y: 610, depot: true, planets: [
        planet('haven-1', 'Haven Prime', 'haven', 'Verdant', 25, 178, 552, 16),
        planet('haven-2', 'Tiller', 'haven', 'Ocean', 20, 58, 542, 13) ] },
      { id: 'keth', name: 'Keth', x: 330, y: 480, depot: false, planets: [
        planet('keth-1', 'Keth-2', 'keth', 'Ember', 40, 398, 428, 18),
        planet('keth-2', 'Keth-3', 'keth', 'Frost', 30, 272, 542, 14) ] },
      { id: 'vey', name: 'Vey', x: 520, y: 590, depot: false, planets: [
        planet('vey-1', 'Vey-1', 'vey', 'Ocean', 35, 588, 538, 16),
        planet('vey-2', 'Vey-2', 'vey', 'Verdant', 30, 452, 642, 14) ] },
      { id: 'sable', name: 'Sable', x: 700, y: 420, depot: true, planets: [
        planet('sable-1', 'Sable-1', 'sable', 'Ruin', 45, 768, 362, 18),
        planet('sable-2', 'Sable-2', 'sable', 'Ember', 35, 638, 478, 15) ] },
      { id: 'ilya', name: 'Ilya', x: 880, y: 560, depot: false, planets: [
        planet('ilya-1', 'Ilya-1', 'ilya', 'Frost', 30, 948, 502, 14),
        planet('ilya-2', 'Ilya-2', 'ilya', 'Ocean', 25, 812, 618, 13),
        planet('ilya-3', 'Ilya-3', 'ilya', 'Verdant', 35, 942, 622, 15) ] },
      { id: 'corvin', name: 'Corvin', x: 1050, y: 380, depot: false, planets: [
        planet('corvin-1', 'Corvin-1', 'corvin', 'Ruin', 50, 1118, 322, 19),
        planet('corvin-2', 'Corvin-2', 'corvin', 'Ember', 40, 982, 438, 16) ] },
      { id: 'nadir', name: 'Nadir', x: 1130, y: 160, depot: true, planets: [
        planet('nadir-1', 'Nadir-1', 'nadir', 'Frost', 35, 1062, 108, 15),
        planet('nadir-2', 'Nadir-2', 'nadir', 'Ocean', 30, 1202, 218, 14) ] },
      { id: 'thale', name: 'Thale', x: 760, y: 150, depot: false, planets: [
        planet('thale-1', 'Thale-1', 'thale', 'Ember', 45, 828, 98, 17),
        planet('thale-2', 'Thale-2', 'thale', 'Ruin', 40, 692, 208, 15) ] },
      { id: 'ostran', name: 'Ostran', x: 430, y: 180, depot: false, planets: [
        planet('ostran-1', 'Ostran-1', 'ostran', 'Verdant', 30, 498, 128, 14),
        planet('ostran-2', 'Ostran-2', 'ostran', 'Ocean', 35, 362, 238, 15),
        planet('ostran-3', 'Ostran-3', 'ostran', 'Frost', 25, 502, 228, 13) ] }
    ];
    const lanes = [
      ['haven', 'keth'], ['keth', 'vey'], ['keth', 'ostran'], ['vey', 'sable'],
      ['sable', 'ilya'], ['sable', 'corvin'], ['ilya', 'corvin'],
      ['corvin', 'nadir'], ['nadir', 'thale'], ['thale', 'ostran']
    ];
    const byId = {};
    systems.forEach(function (s) { byId[s.id] = s; });
    const allPlanets = [];
    systems.forEach(function (s) { s.planets.forEach(function (p) { allPlanets.push(p); }); });

    // 2 random systems (never Haven) hide an Anomaly: the next survey
    // there pays double Data, then the anomaly is spent.
    const candidates = systems.filter(function (s) { return s.id !== 'haven'; });
    const anomalies = {};
    while (Object.keys(anomalies).length < 2 && candidates.length) {
      const i = SC.pickIndex(rng, candidates.length);
      anomalies[candidates.splice(i, 1)[0].id] = true;
    }

    // Farthest planet from Haven in a non-depot system: the "bad horizon"
    // target the end-shot autopilot chases until it strands.
    let endTarget = null, best = -1;
    allPlanets.forEach(function (p) {
      const sys = byId[p.systemId];
      if (sys.depot) return;
      const d = Math.hypot(p.x - 110, p.y - 610);
      if (d > best) { best = d; endTarget = p; }
    });

    return {
      seed: seed,
      systems: systems, byId: byId, lanes: lanes,
      planets: allPlanets,
      anomalies: anomalies,
      derelict: { x: 962, y: 252, name: 'Derelict Waystation', used: false },
      endTarget: endTarget
    };
  };
})();
