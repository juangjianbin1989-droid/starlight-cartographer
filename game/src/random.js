(function () {
  window.SC = window.SC || {};
  // Small deterministic RNG (mulberry32) so a seed always replays the same map.
  SC.makeRng = function (seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  SC.pickIndex = function (rng, n) { return Math.floor(rng() * n); };
})();
