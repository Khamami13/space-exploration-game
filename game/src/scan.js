// Scanning: point the Astraea at a body, hold still, and the scanner answers.
// A scan reveals what a world holds — fuel, minerals, a hazard, or a relic —
// and scanning a star charts its whole system.
import { SCAN } from './config.js';
import { addLog } from './log.js';

export function scanRange(upgrades) {
  return upgrades.deepScan ? SCAN.rangeDeep : SCAN.range;
}

export function nearestScannable(game, body) {
  const range = body.kind === 'star' ? SCAN.starRange : scanRange(game.upgrades);
  const dx = body.x - game.ship.x;
  const dy = body.y - game.ship.y;
  const dist = Math.hypot(dx, dy) - body.radius;
  return dist <= range ? dist : null;
}

export function findScanTarget(game) {
  // The player's selected world comes first: clicking a star means "chart
  // this system", clicking a planet means "scan this world". Without a
  // selection, the nearest unscanned body in range answers.
  const selected = game.selected;
  if (selected && !selected.scanned && nearestScannable(game, selected) !== null) {
    return selected;
  }
  let best = null;
  let bestDist = Infinity;
  for (const system of game.world.systems) {
    for (const body of [system.star, ...system.planets]) {
      if (body.scanned) continue;
      const dist = nearestScannable(game, body);
      if (dist !== null && dist < bestDist) {
        bestDist = dist;
        best = body;
      }
    }
  }
  return best;
}

export function startScan(game, body) {
  game.scan = { target: body, progress: 0, duration: SCAN.duration, ticked: 0 };
  addLog(game.log, game.time, `Scanning ${body.name}…`, 'info');
  game.audio.scanTick();
}

export function updateScan(game, dt) {
  const scan = game.scan;
  if (!scan) return;
  const stillInRange = nearestScannable(game, scan.target) !== null;
  if (!stillInRange) {
    addLog(game.log, game.time, `Scan of ${scan.target.name} lost — out of range.`, 'warn');
    game.scan = null;
    return;
  }
  scan.progress += dt / scan.duration;
  const tick = Math.floor(scan.progress * 4);
  if (tick > scan.ticked) {
    scan.ticked = tick;
    game.audio.scanTick();
  }
  if (scan.progress >= 1) completeScan(game);
}

function describeFindings(body) {
  const parts = [];
  if (body.kind === 'star') {
    parts.push('a main-sequence star, steady and hot');
    return parts;
  }
  parts.push(`${['ocean', 'ice'].includes(body.type) ? 'an' : 'a'} ${body.type} world`);
  if (body.minerals > 0) parts.push(`${body.minerals} units of minerals`);
  if (body.fuel > 0) parts.push(`${body.fuel} units of fuel ice`);
  if (body.hazard === 'storm') parts.push('WARNING: violent surface storms');
  if (body.relic) parts.push('an Echo Relic signature — land to recover it');
  return parts;
}

export function completeScan(game) {
  const scan = game.scan;
  if (!scan) return;
  const body = scan.target;
  game.scan = null;
  body.scanned = true;
  game.stats.scans += 1;

  if (body.kind === 'star') {
    const system = game.world.systems.find((s) => s.id === body.systemId);
    if (system && !system.charted) {
      system.charted = true;
      game.chartedCount += 1;
      addLog(game.log, game.time, `${system.name} system charted (${game.chartedCount}/${game.world.systems.length}).`, 'good');
      game.banner = { text: `${system.name.toUpperCase()} SYSTEM CHARTED`, until: game.time + 3 };
      game.audio.discovery();
    }
    addLog(game.log, game.time, `Scan: ${body.name} — ${describeFindings(body).join(', ')}.`, 'info');
    return;
  }

  const findings = describeFindings(body);
  addLog(game.log, game.time, `Scan: ${body.name} — ${findings.join('; ')}.`, body.relic ? 'relic' : 'info');
  if (body.relic) {
    body.relicLocated = true;
    game.banner = { text: `ECHO RELIC LOCATED ON ${body.name.toUpperCase()}`, until: game.time + 3.5 };
    game.audio.relic();
  } else {
    game.audio.discovery();
  }
}
