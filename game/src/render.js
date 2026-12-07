(function () {
  window.SC = window.SC || {};
  var C = SC.CONFIG;

  // Two parallax star layers, generated once from a fixed seed.
  var stars1 = [], stars2 = [];
  (function () {
    const rng = SC.makeRng(1234);
    for (let i = 0; i < 150; i++) {
      stars1.push({ x: rng() * C.W, y: rng() * C.H, r: 0.6 + rng() * 0.9,
                    a: 0.25 + rng() * 0.4, ph: rng() * 6.28, sp: 0.4 + rng() * 1.2 });
    }
    for (let i = 0; i < 90; i++) {
      stars2.push({ x: rng() * C.W, y: rng() * C.H, r: 1.0 + rng() * 1.3,
                    a: 0.5 + rng() * 0.5, ph: rng() * 6.28, sp: 0.4 + rng() * 1.2 });
    }
  })();

  function drawStarfield(ctx, G) {
    const g = ctx.createLinearGradient(0, 0, 0, C.H);
    g.addColorStop(0, '#070d1f'); g.addColorStop(0.6, '#050914'); g.addColorStop(1, '#03060f');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, C.W, C.H);
    // Parallax: layers drift slightly against the ship's position.
    const ox1 = (G.ship.x - C.W / 2) * -0.02, oy1 = (G.ship.y - C.H / 2) * -0.02;
    const ox2 = (G.ship.x - C.W / 2) * -0.05, oy2 = (G.ship.y - C.H / 2) * -0.05;
    drawLayer(ctx, stars1, ox1, oy1, G.time);
    drawLayer(ctx, stars2, ox2, oy2, G.time);
  }
  function drawLayer(ctx, stars, ox, oy, t) {
    ctx.save();
    for (let i = 0; i < stars.length; i++) {
      const s = stars[i];
      const tw = 0.75 + 0.25 * Math.sin(t * s.sp + s.ph);
      ctx.globalAlpha = s.a * tw;
      ctx.fillStyle = '#cfe4ff';
      ctx.beginPath();
      ctx.arc(((s.x + ox) % C.W + C.W) % C.W, ((s.y + oy) % C.H + C.H) % C.H, s.r, 0, 6.2832);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawLanes(ctx, G) {
    ctx.save();
    ctx.strokeStyle = C.COLORS.lane;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 6]);
    G.world.lanes.forEach(function (lane) {
      const a = G.world.byId[lane[0]], b = G.world.byId[lane[1]];
      if (!G.known.has(a.id) || !G.known.has(b.id)) return;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    });
    ctx.restore();
  }

  function drawSystems(ctx, G) {
    G.world.systems.forEach(function (s) {
      const known = G.known.has(s.id);
      if (!known) {
        // Fog: unvisited systems show as "?" until seen from an adjacent system.
        ctx.save();
        ctx.strokeStyle = 'rgba(143,176,204,0.5)';
        ctx.setLineDash([3, 4]);
        ctx.beginPath(); ctx.arc(s.x, s.y, 14, 0, 6.2832); ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#8fb0cc';
        ctx.font = 'bold 15px sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('?', s.x, s.y + 1);
        ctx.restore();
        return;
      }
      // Star glow + core.
      const glow = ctx.createRadialGradient(s.x, s.y, 2, s.x, s.y, 34);
      glow.addColorStop(0, 'rgba(255,220,150,0.85)');
      glow.addColorStop(0.35, 'rgba(255,190,90,0.25)');
      glow.addColorStop(1, 'rgba(255,190,90,0)');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(s.x, s.y, 34, 0, 6.2832); ctx.fill();
      ctx.fillStyle = '#ffe9b8';
      ctx.beginPath(); ctx.arc(s.x, s.y, 9, 0, 6.2832); ctx.fill();
      ctx.fillStyle = '#fff8e0';
      ctx.beginPath(); ctx.arc(s.x, s.y, 5, 0, 6.2832); ctx.fill();
      ctx.fillStyle = C.COLORS.text;
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      ctx.fillText(s.name, s.x, s.y + 16);
      if (s.depot) {
        ctx.fillStyle = C.COLORS.fuel;
        ctx.font = 'bold 10px sans-serif';
        ctx.fillText('⛽ FUEL DEPOT', s.x, s.y + 32);
        // Little station: hub + panels.
        ctx.fillStyle = '#9fb6cc';
        ctx.fillRect(s.x + 22, s.y - 22, 10, 6);
        ctx.fillRect(s.x - 32, s.y - 22, 10, 6);
        ctx.fillStyle = '#d7e6f5';
        ctx.fillRect(s.x + 18, s.y - 5, 5, 10);
      }
      if (G.charted.has(s.id)) {
        ctx.fillStyle = C.COLORS.accent;
        ctx.font = 'bold 11px sans-serif';
        ctx.fillText('✓ charted', s.x, s.y + (s.depot ? 46 : 32));
      }
    });
  }

  function drawPlanet(ctx, p, G) {
    const info = SC.TYPE_INFO[p.type];
    ctx.save();
    ctx.translate(p.x, p.y);
    if (!p.scanned) {
      // Unsurveyed world: dark silhouette, type hidden.
      ctx.fillStyle = '#232c3d';
      ctx.beginPath(); ctx.arc(0, 0, p.r, 0, 6.2832); ctx.fill();
      ctx.strokeStyle = 'rgba(143,176,204,0.6)';
      ctx.setLineDash([3, 4]);
      ctx.beginPath(); ctx.arc(0, 0, p.r, 0, 6.2832); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#8fb0cc';
      ctx.font = 'bold ' + Math.max(11, p.r) + 'px sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('?', 0, 1);
      ctx.restore();
      return;
    }
    // Scanned: full palette + type silhouette details.
    ctx.fillStyle = info.color;
    ctx.beginPath(); ctx.arc(0, 0, p.r, 0, 6.2832); ctx.fill();
    ctx.fillStyle = info.dark;
    if (p.type === 'Verdant') {
      ctx.beginPath(); ctx.arc(-p.r * 0.35, -p.r * 0.2, p.r * 0.3, 0, 6.2832); ctx.fill();
      ctx.beginPath(); ctx.arc(p.r * 0.35, p.r * 0.3, p.r * 0.25, 0, 6.2832); ctx.fill();
      ctx.fillStyle = info.light;
      ctx.beginPath(); ctx.arc(p.r * 0.2, -p.r * 0.45, p.r * 0.18, 0, 6.2832); ctx.fill();
    } else if (p.type === 'Ember') {
      ctx.strokeStyle = info.dark; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-p.r * 0.6, 0); ctx.lineTo(0, -p.r * 0.3); ctx.lineTo(p.r * 0.5, p.r * 0.2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, p.r * 0.6); ctx.lineTo(p.r * 0.2, 0); ctx.stroke();
      ctx.fillStyle = info.light;
      ctx.beginPath(); ctx.arc(-p.r * 0.3, p.r * 0.35, p.r * 0.14, 0, 6.2832); ctx.fill();
      ctx.beginPath(); ctx.arc(p.r * 0.45, -p.r * 0.4, p.r * 0.12, 0, 6.2832); ctx.fill();
    } else if (p.type === 'Frost') {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(0, -p.r * 0.55, p.r * 0.55, 0, Math.PI); ctx.fill();
      ctx.fillStyle = info.dark;
      ctx.beginPath(); ctx.arc(-p.r * 0.3, p.r * 0.2, p.r * 0.14, 0, 6.2832); ctx.fill();
      ctx.beginPath(); ctx.arc(p.r * 0.35, -p.r * 0.1, p.r * 0.11, 0, 6.2832); ctx.fill();
    } else if (p.type === 'Ocean') {
      ctx.strokeStyle = info.light; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, p.r * 0.1, p.r * 0.55, 0.3, Math.PI - 0.3); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, -p.r * 0.25, p.r * 0.4, 0.4, Math.PI - 0.4); ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(p.r * 0.4, -p.r * 0.45, p.r * 0.09, 0, 6.2832); ctx.fill();
    } else { // Ruin
      ctx.fillStyle = info.dark;
      ctx.fillRect(-p.r * 0.55, -p.r * 0.15, p.r * 0.35, p.r * 0.5);
      ctx.fillRect(p.r * 0.15, -p.r * 0.4, p.r * 0.3, p.r * 0.7);
      ctx.strokeStyle = info.light; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(0, -p.r * 0.55, p.r * 0.3, Math.PI, 0); ctx.stroke();
    }
    // Atmosphere rim.
    ctx.strokeStyle = info.light; ctx.globalAlpha = 0.5; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(0, 0, p.r - 0.75, 0, 6.2832); ctx.stroke();
    ctx.restore();
    // Label for surveyed worlds.
    ctx.fillStyle = C.COLORS.text;
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillText(p.name + ' · ' + p.type, p.x, p.y + p.r + 4);
  }

  function drawDerelict(ctx, G) {
    const d = G.world.derelict;
    const s = G.ship;
    const near = Math.hypot(s.x - d.x, s.y - d.y) < 260;
    ctx.save();
    ctx.translate(d.x, d.y);
    ctx.rotate(Math.PI / 4);
    ctx.strokeStyle = d.used ? 'rgba(143,176,204,0.5)' : '#c9a86a';
    ctx.lineWidth = 2;
    ctx.strokeRect(-9, -9, 18, 18);
    ctx.fillStyle = d.used ? 'rgba(143,176,204,0.25)' : 'rgba(201,168,106,0.35)';
    ctx.fillRect(-9, -9, 18, 18);
    ctx.restore();
    if (near) {
      ctx.fillStyle = '#c9a86a';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      ctx.fillText(d.used ? 'Derelict Waystation (traded)' :
        'Derelict Waystation — E: trade 30 Data for fuel', d.x, d.y + 16);
    }
  }

  function drawShip(ctx, G) {
    const s = G.ship;
    // Engine-glow trail.
    if (s.trail.length > 1) {
      ctx.save();
      for (let i = 0; i < s.trail.length - 1; i++) {
        const a = (1 - i / s.trail.length) * 0.55;
        ctx.strokeStyle = 'rgba(255,190,90,' + a.toFixed(3) + ')';
        ctx.lineWidth = 3 * (1 - i / s.trail.length) + 0.5;
        ctx.beginPath();
        ctx.moveTo(s.trail[i].x, s.trail[i].y);
        ctx.lineTo(s.trail[i + 1].x, s.trail[i + 1].y);
        ctx.stroke();
      }
      ctx.restore();
    }
    ctx.save();
    ctx.translate(s.x, s.y);
    // Soft halo so the small skiff always reads against the starfield.
    const halo = ctx.createRadialGradient(0, 0, 2, 0, 0, 26);
    halo.addColorStop(0, 'rgba(111,211,255,0.30)');
    halo.addColorStop(1, 'rgba(111,211,255,0)');
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(0, 0, 26, 0, 6.2832); ctx.fill();
    ctx.rotate(s.angle);
    if (s.thrusting) {
      const flick = 10 + 4 * Math.sin(G.time * 42) + 2 * Math.sin(G.time * 97);
      const fg = ctx.createLinearGradient(-8, 0, -8 - flick, 0);
      fg.addColorStop(0, 'rgba(255,210,110,0.95)');
      fg.addColorStop(1, 'rgba(255,120,40,0)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.moveTo(-8, -4); ctx.lineTo(-8 - flick, 0); ctx.lineTo(-8, 4);
      ctx.closePath(); ctx.fill();
    }
    // Angular skiff: dart hull, swept wings, cockpit.
    ctx.fillStyle = '#e8f1ff';
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(15, 0); ctx.lineTo(-9, 9); ctx.lineTo(-5, 0); ctx.lineTo(-9, -9);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#6fd3ff';
    ctx.beginPath(); ctx.arc(5, 0, 2.6, 0, 6.2832); ctx.fill();
    ctx.restore();
    // Faint scan-range ring while a survey is possible.
    ctx.save();
    ctx.strokeStyle = 'rgba(111,211,255,0.18)';
    ctx.setLineDash([2, 6]);
    ctx.beginPath(); ctx.arc(s.x, s.y, C.SCAN_RANGE, 0, 6.2832); ctx.stroke();
    ctx.restore();
  }

  function drawScanAndFlashes(ctx, G) {
    if (G.scan.active && G.scan.planet) {
      const p = G.scan.planet;
      const pr = G.scan.t / C.SCAN_TIME;
      const r = 12 + pr * (C.SCAN_RANGE + 46);
      ctx.save();
      ctx.strokeStyle = 'rgba(111,211,255,' + (1 - pr).toFixed(3) + ')';
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 6.2832); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,209,102,0.9)';
      ctx.setLineDash([8, 10]);
      ctx.lineDashOffset = -G.time * 60;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r + 10 + pr * 8, 0, 6.2832); ctx.stroke();
      ctx.restore();
    }
    G.flashes.forEach(function (f) {
      const a = Math.max(0, 1 - f.t);
      ctx.save();
      ctx.strokeStyle = 'rgba(255,209,102,' + a.toFixed(3) + ')';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(f.x, f.y, 10 + f.t * 150, 0, 6.2832); ctx.stroke();
      ctx.restore();
    });
  }

  function drawTarget(ctx, G) {
    if (!G.target) return;
    const p = G.target;
    ctx.save();
    ctx.strokeStyle = '#ffd166';
    ctx.setLineDash([5, 5]);
    ctx.lineDashOffset = -G.time * 30;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r + 9, 0, 6.2832); ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = 'rgba(255,209,102,0.35)';
    ctx.beginPath(); ctx.moveTo(G.ship.x, G.ship.y); ctx.lineTo(p.x, p.y); ctx.stroke();
    ctx.restore();
  }

  SC.render = function (G) {
    const ctx = G.ctx;
    drawStarfield(ctx, G);
    drawLanes(ctx, G);
    drawSystems(ctx, G);
    G.world.planets.forEach(function (p) {
      if (G.known.has(p.systemId)) drawPlanet(ctx, p, G);
    });
    drawDerelict(ctx, G);
    drawTarget(ctx, G);
    drawShip(ctx, G);
    drawScanAndFlashes(ctx, G);
  };

  // ---- DOM HUD ----
  function fmtTime(sec) {
    sec = Math.max(0, Math.ceil(sec));
    return Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0');
  }
  SC.updateHUD = function (G) {
    const s = G.ship;
    const fuelPct = Math.max(0, Math.round(s.fuel / C.FUEL_MAX * 100));
    const fill = document.getElementById('fuel-fill');
    fill.style.width = fuelPct + '%';
    fill.style.background = fuelPct < 25 ? C.COLORS.danger : C.COLORS.fuel;
    document.getElementById('fuel-num').textContent =
      Math.floor(s.fuel) + ' / ' + C.FUEL_MAX;
    document.getElementById('data-num').textContent = G.data + ' Data';
    document.getElementById('time-num').textContent = fmtTime(G.timeLeft);
    document.getElementById('time-num').style.color =
      G.timeLeft < 60 ? C.COLORS.danger : C.COLORS.text;
    document.getElementById('chart-num').textContent =
      G.charted.size + ' / 9 systems';
    document.getElementById('score-num').textContent =
      'Score ' + (G.data + G.charted.size * C.CHART_BONUS);

    // Context hint: what E does right here, right now.
    let hint = 'WASD / arrows thrust · E scan · P pause · M mute · Click a planet to target it';
    const d = G.world.derelict;
    if (!d.used && Math.hypot(s.x - d.x, s.y - d.y) < C.DERELICT_RANGE) {
      hint = 'Derelict Waystation — press E to trade 30 Data for a full tank (once)';
    } else {
      let near = null, bd = Infinity;
      G.world.planets.forEach(function (p) {
        if (p.scanned) return;
        const dd = Math.hypot(s.x - p.x, s.y - p.y);
        if (dd < C.SCAN_RANGE && dd < bd) { bd = dd; near = p; }
      });
      if (near) hint = 'In range of ' + near.name + ' — press E or Scan to survey it';
      else {
        const depot = SC.nearestDepot(G, s.x, s.y);
        if (depot) {
          hint = Math.hypot(s.vx, s.vy) < C.DOCK_SPEED
            ? 'Docked at ' + depot.name + ' — refuelling…'
            : 'Fuel depot ' + depot.name + ' — slow down below 45 speed to dock & refuel';
        }
      }
    }
    document.getElementById('context').textContent = hint;
  };
})();
