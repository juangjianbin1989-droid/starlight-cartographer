(function () {
  window.SC = window.SC || {};
  // All tuning numbers and colours in one place.
  SC.CONFIG = {
    W: 1280, H: 720, STEP: 1 / 60,
    MISSION_TIME: 300,          // seconds on the mission clock
    FUEL_MAX: 100,
    THRUST: 170,                // px/s^2
    DRAG: 0.45,                 // exponential velocity damping /s
    MAX_SPEED: 300,             // px/s
    THRUST_DRAIN: 5.0,         // fuel per second while thrusting
    JUMP_FUEL: 3,               // fuel paid on first entry to a new system
    SCAN_RANGE: 95,             // px from a planet to start a scan
    SCAN_TIME: 0.9,             // seconds a scan ring takes
    SCAN_COOLDOWN: 0.4,
    DEPOT_RANGE: 100,           // px from a depot star to dock
    REFUEL_RATE: 55,            // fuel per second while docked
    DOCK_SPEED: 45,             // must be slower than this to dock/refuel
    CHART_BONUS: 25,            // score per charted system
    DERELICT_COST: 30,          // Data paid for a full tank at the derelict
    DERELICT_RANGE: 80,
    SYSTEM_RADIUS: 135,         // px from a star counts as "in the system"
    COLORS: {
      bg: '#050914',
      panel: 'rgba(8,18,38,0.82)',
      panelBorder: '#1e3a5f',
      text: '#d7e6f5',
      dim: '#8fb0cc',
      accent: '#ffd166',
      fuel: '#3ddc84',
      danger: '#ff5d5d',
      data: '#6fd3ff',
      lane: 'rgba(90,140,200,0.35)'
    }
  };
})();
