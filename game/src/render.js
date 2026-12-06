// Everything the player sees: the Reach, the ship, and the interface.
// All art is drawn in code — planets, stars, nebulae and the Astraea herself.
import { VIEW, WORLD, OBJECTIVE_TEXT, CONTROLS, INTRO_LINES, GAME_NAME, GAME_SUBTITLE } from './config.js';
import { formatClock } from './log.js';
import { shipSpeed } from './ship.js';

const FONT = "'ui-monospace', 'SF Mono', Menlo, Consolas, monospace";

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;

  function camera(game) {
    const x = Math.max(0, Math.min(WORLD.width - VIEW.width, game.ship.x - VIEW.width / 2));
    const y = Math.max(0, Math.min(WORLD.height - VIEW.height, game.ship.y - VIEW.height / 2));
    return { x, y };
  }

  function drawBackground(game, cam) {
    const grad = ctx.createLinearGradient(0, 0, 0, VIEW.height);
    grad.addColorStop(0, '#05070f');
    grad.addColorStop(0.55, '#0a0d20');
    grad.addColorStop(1, '#120a24');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);

    for (const neb of game.world.nebulae) {
      const sx = neb.x - cam.x;
      const sy = neb.y - cam.y;
      if (sx < -neb.r || sx > VIEW.width + neb.r || sy < -neb.r || sy > VIEW.height + neb.r) continue;
      const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, neb.r);
      g.addColorStop(0, `rgba(${neb.color}, 0.20)`);
      g.addColorStop(1, `rgba(${neb.color}, 0)`);
      ctx.fillStyle = g;
      ctx.fillRect(sx - neb.r, sy - neb.r, neb.r * 2, neb.r * 2);
    }

    for (const layer of game.world.starfield) {
      for (const star of layer.stars) {
        const sx = (star.x - cam.x * layer.depth) % VIEW.width;
        const sy = (star.y - cam.y * layer.depth) % VIEW.height;
        const px = sx < 0 ? sx + VIEW.width : sx;
        const py = sy < 0 ? sy + VIEW.height : sy;
        const tw = 0.55 + 0.45 * Math.sin(game.time * 1.5 + star.tw);
        ctx.fillStyle = `rgba(255, 255, 255, ${tw.toFixed(2)})`;
        ctx.fillRect(px, py, star.r, star.r);
      }
    }
  }

  function drawStar(system, cam) {
    const star = system.star;
    const sx = star.x - cam.x;
    const sy = star.y - cam.y;
    if (sx < -160 || sx > VIEW.width + 160 || sy < -160 || sy > VIEW.height + 160) return;
    const glow = ctx.createRadialGradient(sx, sy, star.radius * 0.4, sx, sy, star.radius * 2.4);
    glow.addColorStop(0, star.color);
    glow.addColorStop(0.35, star.color + '44');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(sx, sy, star.radius * 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = star.color;
    ctx.beginPath();
    ctx.arc(sx, sy, star.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath();
    ctx.arc(sx - star.radius * 0.25, sy - star.radius * 0.25, star.radius * 0.45, 0, Math.PI * 2);
    ctx.fill();
    // The discovery log panel covers the top-right corner: never draw a
    // star's name tag underneath it.
    if (!(sx > 940 && sy < 320)) {
      drawLabel(star.name + (system.charted ? ' — CHARTED' : ''), sx, sy - star.radius - 14, '#ffd27a');
    }
  }

  function drawPlanet(planet, cam, game) {
    const sx = planet.x - cam.x;
    const sy = planet.y - cam.y;
    if (sx < -140 || sx > VIEW.width + 140 || sy < -140 || sy > VIEW.height + 140) return;
    const r = planet.radius;
    const st = planet.style;

    // Atmosphere.
    const atmo = ctx.createRadialGradient(sx, sy, r * 0.8, sx, sy, r * 1.35);
    atmo.addColorStop(0, st.light + '33');
    atmo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = atmo;
    ctx.beginPath();
    ctx.arc(sx, sy, r * 1.35, 0, Math.PI * 2);
    ctx.fill();

    // Body with a day-side light.
    const body = ctx.createRadialGradient(sx - r * 0.35, sy - r * 0.35, r * 0.1, sx, sy, r);
    body.addColorStop(0, st.light);
    body.addColorStop(0.55, st.base);
    body.addColorStop(1, st.dark);
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();

    // Surface bands and craters, clipped to the disc.
    ctx.save();
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = st.band;
    ctx.globalAlpha = 0.5;
    for (let i = -2; i <= 2; i += 1) {
      ctx.fillRect(sx - r, sy + i * r * 0.42 - r * 0.08, r * 2, r * 0.16);
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = st.dark;
    for (const c of planet.craters) {
      const cx = sx + Math.cos(c.a) * c.d * r;
      const cy = sy + Math.sin(c.a) * c.d * r;
      ctx.beginPath();
      ctx.arc(cx, cy, c.r * r, 0, Math.PI * 2);
      ctx.fill();
    }
    if (planet.type === 'gas') {
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(sx, sy + r * 0.15, r * 1.15, r * 0.28, -0.25, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (planet.type === 'garden' || planet.type === 'ocean') {
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath();
      ctx.ellipse(sx - r * 0.3, sy - r * 0.45, r * 0.35, r * 0.12, -0.3, 0, Math.PI * 2);
      ctx.ellipse(sx + r * 0.25, sy + r * 0.3, r * 0.3, r * 0.1, 0.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Relic beacon on a located, unrecovered relic.
    if (planet.relic && planet.relicLocated) {
      const pulse = 0.5 + 0.5 * Math.sin(game.time * 4);
      ctx.strokeStyle = `rgba(255, 214, 90, ${0.5 + pulse * 0.5})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(sx, sy, r + 10 + pulse * 4, 0, Math.PI * 2);
      ctx.stroke();
    }

    const dist = Math.hypot(planet.x - game.ship.x, planet.y - game.ship.y);
    const isTarget = game.selected && game.selected.id === planet.id;
    if ((dist < 700 || isTarget) && !(sx > 940 && sy < 320)) {
      drawLabel(planet.name + (planet.scanned ? '' : ' — ?'), sx, sy - r - 12, isTarget ? '#ffe08a' : '#cfe3ff');
    }
    if (isTarget) {
      ctx.strokeStyle = 'rgba(255, 224, 138, 0.8)';
      ctx.setLineDash([6, 5]);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(sx, sy, r + 8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  function drawLabel(text, x, y, color) {
    ctx.font = `600 12px ${FONT}`;
    const w = ctx.measureText(text).width + 12;
    ctx.fillStyle = 'rgba(4, 8, 18, 0.72)';
    ctx.fillRect(x - w / 2, y - 10, w, 17);
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y - 1);
  }

  function drawAsteroids(game, cam) {
    ctx.fillStyle = '#8d93a5';
    ctx.strokeStyle = '#5a6070';
    for (const rock of game.world.asteroids) {
      const sx = rock.x - cam.x;
      const sy = rock.y - cam.y;
      if (sx < -40 || sx > VIEW.width + 40 || sy < -40 || sy > VIEW.height + 40) continue;
      ctx.beginPath();
      for (let i = 0; i < 8; i += 1) {
        const a = rock.rot + (i / 8) * Math.PI * 2;
        const rr = rock.radius * rock.verts[i];
        const px = sx + Math.cos(a) * rr;
        const py = sy + Math.sin(a) * rr;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  function drawShip(game, cam) {
    const ship = game.ship;
    const sx = ship.x - cam.x;
    const sy = ship.y - cam.y;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(ship.angle);
    if (ship.invuln > 0 && Math.floor(game.time * 12) % 2 === 0) ctx.globalAlpha = 0.45;

    // Engine flame.
    if (ship.flame > 0) {
      const flick = 16 + Math.random() * 10;
      const flame = ctx.createLinearGradient(-10, 0, -10 - flick, 0);
      flame.addColorStop(0, 'rgba(255, 240, 160, 0.95)');
      flame.addColorStop(0.5, 'rgba(255, 140, 50, 0.8)');
      flame.addColorStop(1, 'rgba(255, 80, 30, 0)');
      ctx.fillStyle = flame;
      ctx.beginPath();
      ctx.moveTo(-10, -5);
      ctx.lineTo(-10 - flick, 0);
      ctx.lineTo(-10, 5);
      ctx.closePath();
      ctx.fill();
    }

    // Hull: a sleek survey dart with swept wings.
    ctx.fillStyle = '#dfe6f2';
    ctx.strokeStyle = '#2a3550';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(20, 0);
    ctx.lineTo(-6, -7);
    ctx.lineTo(-14, -16);
    ctx.lineTo(-10, -4);
    ctx.lineTo(-12, 0);
    ctx.lineTo(-10, 4);
    ctx.lineTo(-14, 16);
    ctx.lineTo(-6, 7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Cockpit and survey stripe.
    ctx.fillStyle = '#57c8ff';
    ctx.beginPath();
    ctx.ellipse(8, 0, 5, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff9d2e';
    ctx.fillRect(-8, -1.5, 10, 3);
    ctx.restore();

    // Thrust particles are drawn in world space by drawParticles.
    drawLabel('ASTRAEA', sx, sy - 26, '#ffffff');
  }

  function drawParticles(game, cam) {
    for (const p of game.particles) {
      const sx = p.x - cam.x;
      const sy = p.y - cam.y;
      ctx.globalAlpha = Math.max(0, p.life / p.max);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(sx, sy, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawScan(game, cam) {
    const scan = game.scan;
    if (!scan) return;
    const t = scan.target;
    const sx = t.x - cam.x;
    const sy = t.y - cam.y;
    const pulse = 1 - scan.progress;
    ctx.strokeStyle = 'rgba(120, 220, 255, 0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(sx, sy, t.radius + 26 + pulse * 60, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#78dcff';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(sx, sy, t.radius + 14, -Math.PI / 2, -Math.PI / 2 + scan.progress * Math.PI * 2);
    ctx.stroke();
    drawLabel(`SCANNING ${t.name}… ${Math.floor(scan.progress * 100)}%`, sx, sy - t.radius - 30, '#78dcff');
  }

  function drawNavLine(game, cam) {
    const target = game.selected;
    if (!target || game.screen !== 'playing') return;
    const sx = game.ship.x - cam.x;
    const sy = game.ship.y - cam.y;
    const tx = target.x - cam.x;
    const ty = target.y - cam.y;
    ctx.strokeStyle = 'rgba(255, 224, 138, 0.45)';
    ctx.setLineDash([4, 8]);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(tx, ty);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  function bar(x, y, w, h, frac, color, label, value) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = color;
    ctx.fillRect(x + 1, y + 1, Math.max(0, (w - 2) * Math.min(1, Math.max(0, frac))), h - 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, w, h);
    ctx.fillStyle = '#fff';
    ctx.font = `600 11px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${label} ${value}`, x + 6, y + h / 2 + 0.5);
  }

  function drawHud(game) {
    ctx.fillStyle = 'rgba(4, 8, 18, 0.78)';
    ctx.fillRect(0, 0, VIEW.width, 46);
    ctx.fillStyle = 'rgba(120, 180, 255, 0.25)';
    ctx.fillRect(0, 46, VIEW.width, 1);
    const ship = game.ship;
    bar(12, 12, 190, 22, ship.fuel / ship.maxFuel, ship.fuel < 25 ? '#ff5a4d' : '#ffb02e', 'FUEL', `${Math.ceil(ship.fuel)}`);
    bar(212, 12, 190, 22, ship.hull / ship.maxHull, ship.hull < 30 ? '#ff5a4d' : '#4dd07a', 'HULL', `${Math.ceil(ship.hull)}`);
    ctx.font = `600 13px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffe08a';
    ctx.fillText(`◆ MINERALS ${game.minerals}`, 420, 23);
    ctx.fillStyle = '#ffd65a';
    ctx.fillText(`✦ RELICS ${game.relics.length}/${game.world.systems.length + 1}`, 570, 23);
    ctx.fillStyle = '#78dcff';
    ctx.fillText(`◎ SYSTEMS ${game.chartedCount}/5`, 700, 23);
    ctx.fillStyle = '#cfe3ff';
    ctx.fillText(`SOL ${Math.floor(game.time / 60) + 1}  ${formatClock(game.time)}`, 830, 23);
    ctx.fillStyle = '#8fa3c8';
    ctx.textAlign = 'right';
    ctx.fillText(`SPEED ${Math.round(shipSpeed(ship))}  ${game.muted ? 'MUTED (M)' : ''}`, VIEW.width - 12, 23);
    ctx.textAlign = 'left';
    ctx.font = `12px ${FONT}`;
    ctx.fillStyle = '#9fb4d8';
    ctx.fillText(OBJECTIVE_TEXT, 12, 62);
  }

  function drawLogPanel(game) {
    const x = VIEW.width - 312;
    const y = 74;
    const w = 300;
    const entries = game.log.slice(-7);
    const h = 34 + entries.length * 20;
    ctx.fillStyle = 'rgba(4, 8, 18, 0.72)';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = 'rgba(120, 180, 255, 0.3)';
    ctx.strokeRect(x + 0.5, y + 0.5, w, h);
    ctx.fillStyle = '#78dcff';
    ctx.font = `600 12px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('DISCOVERY LOG', x + 10, y + 16);
    ctx.font = `11px ${FONT}`;
    const colors = { info: '#cfe3ff', good: '#7ee2a0', warn: '#ffb02e', relic: '#ffd65a' };
    entries.forEach((e, i) => {
      ctx.fillStyle = colors[e.kind] || colors.info;
      const line = `[${formatClock(e.time)}] ${e.text}`;
      ctx.fillText(line.length > 40 ? line.slice(0, 39) + '…' : line, x + 10, y + 40 + i * 20);
    });
  }

  function drawMinimap(game) {
    const w = 216;
    const h = 142;
    const x = 12;
    const y = VIEW.height - h - 12;
    const sx = w / WORLD.width;
    const sy = h / WORLD.height;
    ctx.fillStyle = 'rgba(4, 8, 18, 0.72)';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = 'rgba(120, 180, 255, 0.3)';
    ctx.strokeRect(x + 0.5, y + 0.5, w, h);
    ctx.fillStyle = '#78dcff';
    ctx.font = `600 11px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('THE VEIL REACH', x + 8, y + 12);
    for (const system of game.world.systems) {
      const px = x + system.star.x * sx;
      const py = y + 18 + system.star.y * sy * ((h - 24) / h);
      ctx.fillStyle = system.star.color;
      ctx.beginPath();
      ctx.arc(px, py, system.charted ? 4 : 3, 0, Math.PI * 2);
      ctx.fill();
      if (system.charted) {
        ctx.strokeStyle = '#7ee2a0';
        ctx.beginPath();
        ctx.arc(px, py, 6, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    if (game.selected) {
      ctx.strokeStyle = '#ffe08a';
      ctx.beginPath();
      ctx.arc(x + game.selected.x * sx, y + 18 + game.selected.y * sy * ((h - 24) / h), 6, 0, Math.PI * 2);
      ctx.stroke();
    }
    const shipX = x + game.ship.x * sx;
    const shipY = y + 18 + game.ship.y * sy * ((h - 24) / h);
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(shipX, shipY, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.beginPath();
    ctx.arc(shipX, shipY, 6.5, 0, Math.PI * 2);
    ctx.stroke();
  }

  function drawHint(game) {
    let hint = 'W thrust · A/D steer · S brake · E scan · F land/dock · Click a world to target it';
    if (game.scan) hint = 'Hold position — scan in progress…';
    else if (game.docked) hint = 'Docked — press F to undock and fly on';
    else {
      const target = game.selected;
      if (target) {
        const dist = Math.hypot(target.x - game.ship.x, target.y - game.ship.y) - target.radius;
        if (dist < 600) hint = target.scanned ? 'In range — press F to land when slow (under 70 speed)' : 'In range — press E to scan';
      }
    }
    ctx.font = `12px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const w = ctx.measureText(hint).width + 20;
    ctx.fillStyle = 'rgba(4, 8, 18, 0.72)';
    ctx.fillRect(VIEW.width / 2 - w / 2, VIEW.height - 34, w, 24);
    ctx.fillStyle = '#cfe3ff';
    ctx.fillText(hint, VIEW.width / 2, VIEW.height - 22);
  }

  function drawInfoCard(game) {
    const target = game.selected;
    if (!target || game.screen !== 'playing') return;
    const dist = Math.max(0, Math.round(Math.hypot(target.x - game.ship.x, target.y - game.ship.y) - target.radius));
    const lines = [
      `${target.name} — ${target.kind === 'star' ? 'STAR' : target.type.toUpperCase() + ' WORLD'}`,
      `Distance ${dist} · ${target.kind === 'star' ? 'Scan it to chart this system' : target.flavor}`,
    ];
    if (target.scanned && target.kind === 'planet') {
      lines.push(`Minerals ${target.minerals} · Fuel ice ${target.fuel}${target.hazard === 'storm' ? ' · STORM RISK' : ''}${target.relic ? ' · ECHO RELIC HERE' : ''}`);
    } else if (!target.scanned) {
      lines.push('Unscanned — fly close and press E.');
    }
    ctx.font = `12px ${FONT}`;
    const w = 460;
    const h = 24 + lines.length * 18;
    const x = VIEW.width - w - 12;
    const y = VIEW.height - h - 48;
    ctx.fillStyle = 'rgba(4, 8, 18, 0.8)';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = 'rgba(255, 224, 138, 0.4)';
    ctx.strokeRect(x + 0.5, y + 0.5, w, h);
    ctx.fillStyle = '#ffe08a';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    lines.forEach((line, i) => {
      ctx.fillStyle = i === 0 ? '#ffe08a' : '#cfe3ff';
      ctx.fillText(line.length > 56 ? line.slice(0, 55) + '…' : line, x + 10, y + 20 + i * 18);
    });
  }

  function drawBanner(game) {
    if (!game.banner || game.time > game.banner.until) return;
    ctx.font = `700 20px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const w = ctx.measureText(game.banner.text).width + 36;
    ctx.fillStyle = 'rgba(4, 8, 18, 0.82)';
    ctx.fillRect(VIEW.width / 2 - w / 2, 74, w, 36);
    ctx.strokeStyle = 'rgba(255, 214, 90, 0.6)';
    ctx.strokeRect(VIEW.width / 2 - w / 2 + 0.5, 74.5, w, 36);
    ctx.fillStyle = '#ffd65a';
    ctx.fillText(game.banner.text, VIEW.width / 2, 93);
  }

  function drawWarnings(game) {
    const warns = [];
    if (game.ship.fuel <= 0) warns.push('FUEL EMPTY — drifting');
    else if (game.ship.fuel < 25) warns.push(`LOW FUEL — ${Math.ceil(game.ship.fuel)} left`);
    if (game.ship.hull < 30) warns.push(`HULL CRITICAL — ${Math.ceil(game.ship.hull)}`);
    if (game.strandedTimer > 0) warns.push(`ADRIFT ${Math.ceil(4 - game.strandedTimer)}s — find fuel or be lost`);
    if (warns.length === 0) return;
    ctx.font = `700 14px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const text = warns.join('   ·   ');
    const w = ctx.measureText(text).width + 28;
    const blink = Math.floor(game.time * 3) % 2 === 0;
    ctx.fillStyle = blink ? 'rgba(120, 10, 10, 0.85)' : 'rgba(60, 5, 5, 0.85)';
    ctx.fillRect(VIEW.width / 2 - w / 2, 118, w, 28);
    ctx.fillStyle = '#ffb3ab';
    ctx.fillText(text, VIEW.width / 2, 133);
  }

  function panel(x, y, w, h, title) {
    ctx.fillStyle = 'rgba(4, 8, 18, 0.88)';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = 'rgba(120, 180, 255, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x + 0.5, y + 0.5, w, h);
    ctx.fillStyle = '#78dcff';
    ctx.font = `700 15px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, x + w / 2, y + 26);
  }

  function drawTitle(game) {
    drawBackground(game, { x: 2400, y: 1500 });
    ctx.fillStyle = 'rgba(4, 8, 18, 0.45)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    panel(290, 100, 700, 520, '');
    ctx.fillStyle = '#ffe08a';
    ctx.font = `700 54px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(GAME_NAME, VIEW.width / 2, 180);
    ctx.fillStyle = '#78dcff';
    ctx.font = `600 22px ${FONT}`;
    ctx.fillText(GAME_SUBTITLE, VIEW.width / 2, 218);
    ctx.fillStyle = '#cfe3ff';
    ctx.font = `14px ${FONT}`;
    INTRO_LINES.forEach((line, i) => ctx.fillText(line, VIEW.width / 2, 262 + i * 22));
    ctx.fillStyle = '#9fb4d8';
    ctx.font = `13px ${FONT}`;
    ctx.fillText(OBJECTIVE_TEXT, VIEW.width / 2, 372);
    ctx.fillStyle = '#ffe08a';
    ctx.font = `600 13px ${FONT}`;
    ctx.fillText('— CONTROLS —', VIEW.width / 2, 404);
    ctx.fillStyle = '#cfe3ff';
    ctx.font = `12px ${FONT}`;
    CONTROLS.forEach((c, i) => {
      ctx.textAlign = 'right';
      ctx.fillText(c[0], VIEW.width / 2 - 10, 428 + i * 17);
      ctx.textAlign = 'left';
      ctx.fillText(c[1], VIEW.width / 2 + 10, 428 + i * 17);
    });
    ctx.textAlign = 'center';
    const blink = Math.floor(game.time * 1.6) % 2 === 0;
    if (blink) {
      ctx.fillStyle = '#ffd65a';
      ctx.font = `700 16px ${FONT}`;
      ctx.fillText('PRESS ENTER OR CLICK TO LAUNCH', VIEW.width / 2, 592);
    }
  }

  function drawPaused(game) {
    drawWorld(game);
    ctx.fillStyle = 'rgba(4, 8, 18, 0.6)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    panel(440, 260, 400, 180, 'PAUSED');
    ctx.fillStyle = '#cfe3ff';
    ctx.font = `14px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('The Astraea holds station.', VIEW.width / 2, 320);
    ctx.fillText('Press P to keep flying.', VIEW.width / 2, 348);
    ctx.fillText('M toggles sound.', VIEW.width / 2, 376);
  }

  function drawEnd(game, won) {
    drawWorld(game, false);
    ctx.fillStyle = 'rgba(4, 8, 18, 0.62)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    const stats = game.winStats;
    panel(240, 80, 800, 560, won ? 'THE VEIL IS CHARTED' : 'MISSION LOST');
    ctx.textAlign = 'center';
    ctx.fillStyle = won ? '#7ee2a0' : '#ffb3ab';
    ctx.font = `15px ${FONT}`;
    const headline = won
      ? 'All five systems charted. All six relics home. The Astraea returns a legend.'
      : game.loseReason || 'The Astraea is gone.';
    ctx.fillText(headline, VIEW.width / 2, 140);
    ctx.fillStyle = '#cfe3ff';
    ctx.font = `14px ${FONT}`;
    const rows = [
      `SCORE  ${stats.score}`,
      `Systems charted  ${stats.charted}/5      Relics recovered  ${stats.relics}/6`,
      `Minerals hauled  ${stats.minerals}      Scans completed  ${stats.scans}`,
      `Landings  ${stats.landings}      Mission time  ${formatClock(stats.time)}`,
      `Hull remaining  ${Math.ceil(stats.hull)}      Fuel remaining  ${Math.ceil(stats.fuel)}`,
    ];
    rows.forEach((row, i) => ctx.fillText(row, VIEW.width / 2, 180 + i * 26));
    ctx.fillStyle = '#78dcff';
    ctx.font = `700 13px ${FONT}`;
    ctx.fillText('— DISCOVERY LOG —', VIEW.width / 2, 330);
    ctx.fillStyle = '#cfe3ff';
    ctx.font = `12px ${FONT}`;
    const entries = game.log.slice(-9);
    entries.forEach((e, i) => {
      ctx.fillText(`[${formatClock(e.time)}] ${e.text}`, VIEW.width / 2, 356 + i * 19);
    });
    const blink = Math.floor(game.time * 1.6) % 2 === 0;
    if (blink) {
      ctx.fillStyle = '#ffd65a';
      ctx.font = `700 15px ${FONT}`;
      ctx.fillText('PRESS R TO FLY AGAIN', VIEW.width / 2, 600);
    }
  }

  function drawWorld(game, showHud) {
    const cam = camera(game);
    drawBackground(game, cam);
    for (const system of game.world.systems) {
      ctx.strokeStyle = 'rgba(140, 170, 220, 0.12)';
      ctx.lineWidth = 1;
      for (const planet of system.planets) {
        ctx.beginPath();
        ctx.arc(system.star.x - cam.x, system.star.y - cam.y, planet.orbit, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    drawAsteroids(game, cam);
    for (const system of game.world.systems) {
      drawStar(system, cam);
      for (const planet of system.planets) drawPlanet(planet, cam, game);
    }
    drawNavLine(game, cam);
    drawParticles(game, cam);
    drawShip(game, cam);
    if (showHud === false) return;
    drawScan(game, cam);
    drawHud(game);
    drawLogPanel(game);
    drawMinimap(game);
    drawInfoCard(game);
    drawBanner(game);
    drawWarnings(game);
    drawHint(game);
  }

  return {
    draw(game) {
      ctx.clearRect(0, 0, VIEW.width, VIEW.height);
      if (game.screen === 'title') drawTitle(game);
      else if (game.screen === 'paused') drawPaused(game);
      else if (game.screen === 'won') drawEnd(game, true);
      else if (game.screen === 'lost') drawEnd(game, false);
      else drawWorld(game);
    },
  };
}
