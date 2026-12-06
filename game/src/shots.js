// Screenshot scenes behind ?shot=cover|scan|win. Each one stages a moment a
// real game reaches — the same state the rules build (charted systems, a
// scan in progress, recovered relics, a finished mission) — then the page
// paints it twice and sets window.__shotReady for the screenshot.
import { RELIC_TOTAL } from './config.js';
import { addLog } from './log.js';
import { findBody } from './world.js';

function findPlanet(game, id) {
  return findBody(game.world, id);
}

function chartSystem(game, systemId) {
  const system = game.world.systems.find((s) => s.id === systemId);
  if (!system || system.charted) return;
  system.star.scanned = true;
  system.charted = true;
  game.chartedCount += 1;
}

function scanPlanet(game, id) {
  const planet = findPlanet(game, id);
  if (planet) planet.scanned = true;
  return planet;
}

function recoverRelic(game, planetId) {
  const planet = findPlanet(game, planetId);
  if (planet && planet.relic) {
    const relic = planet.relic;
    game.relics.push(relic);
    planet.relic = null;
    planet.visited = true;
    planet.scanned = true;
    return relic;
  }
  return null;
}

function recoverFirstRelics(game, count) {
  const recovered = [];
  for (const system of game.world.systems) {
    for (const planet of system.planets) {
      if (recovered.length >= count) return recovered;
      if (planet.relic) {
        const relic = recoverRelic(game, planet.id);
        if (relic) recovered.push({ planet, relic });
      }
    }
  }
  return recovered;
}

function locateOneRelic(game) {
  for (const system of game.world.systems) {
    for (const planet of system.planets) {
      if (planet.relic) {
        planet.relicLocated = true;
        planet.scanned = true;
        return planet;
      }
    }
  }
  return null;
}

function placeShip(game, x, y, vx, vy, angle) {
  game.ship.x = x;
  game.ship.y = y;
  game.ship.vx = vx;
  game.ship.vy = vy;
  game.ship.angle = angle;
  game.ship.thrusting = true;
  game.ship.flame = 1;
}

function stageCover(game) {
  game.screen = 'playing';
  game.time = 372;
  game.ship.fuel = 78;
  game.ship.hull = 92;
  game.minerals = 240;

  chartSystem(game, 'ember');
  chartSystem(game, 'tide');
  scanPlanet(game, 'ember-0');
  scanPlanet(game, 'ember-1');
  const recovered = recoverFirstRelics(game, 2);
  const located = locateOneRelic(game);
  const pyrrha = scanPlanet(game, 'ember-1');

  // Ship mid-flight, thrusting toward Pyrrha with Ember burning nearby.
  const px = pyrrha.x;
  const py = pyrrha.y;
  placeShip(game, px - 140, py + 130, 55, -18, Math.atan2(py - (py + 130), px - (px - 140)));
  game.selected = pyrrha;
  pyrrha.scanned = false;
  game.scan = { target: pyrrha, progress: 0.55, duration: 1.6, ticked: 2 };

  addLog(game.log, 0, 'Astraea launched from Hearth Station. The Veil Reach awaits.', 'info');
  addLog(game.log, 98, 'Ember system charted (1/5).', 'good');
  addLog(game.log, 210, 'Tide system charted (2/5).', 'good');
  addLog(game.log, 260, 'Scan: Ashen — a volcanic world; 70 units of minerals; WARNING: violent surface storms.', 'info');
  for (const { relic } of recovered) {
    addLog(game.log, 301, `ECHO RELIC RECOVERED: ${relic.name} — ${relic.note}`, 'relic');
  }
  addLog(game.log, 372, 'Scanning Pyrrha…', 'info');
  if (located) game.banner = { text: `ECHO RELIC LOCATED ON ${located.name.toUpperCase()}`, until: 375.5 };
}

function stageScan(game) {
  game.screen = 'playing';
  game.time = 610;
  game.ship.fuel = 64;
  game.ship.hull = 88;
  game.minerals = 150;

  chartSystem(game, 'tide');
  scanPlanet(game, 'tide-1');
  const recovered = recoverRelic(game, 'tide-1');
  const pelagia = findPlanet(game, 'tide-0');
  pelagia.scanned = false;
  placeShip(game, pelagia.x - 120, pelagia.y + 90, 30, -8, Math.atan2(pelagia.y - (pelagia.y + 90), pelagia.x - (pelagia.x - 120)));
  game.selected = pelagia;
  game.scan = { target: pelagia, progress: 0.62, duration: 1.6, ticked: 2 };

  addLog(game.log, 0, 'Astraea launched from Hearth Station. The Veil Reach awaits.', 'info');
  addLog(game.log, 180, 'Tide system charted (1/5).', 'good');
  addLog(game.log, 402, 'Scan: Nerida — an ocean world; 20 units of minerals; 45 units of fuel ice.', 'info');
  if (recovered) {
    addLog(game.log, 455, `ECHO RELIC RECOVERED: ${recovered.name} — ${recovered.note}`, 'relic');
  }
  addLog(game.log, 520, 'Landed on Nerida: refined 45 fuel from ice.', 'good');
  addLog(game.log, 610, 'Scanning Pelagia…', 'info');
}

function stageWin(game) {
  game.time = 1540;
  game.ship.fuel = 41;
  game.ship.hull = 76;
  game.minerals = 520;
  game.stats.scans = 14;
  game.stats.landings = 9;
  for (const system of game.world.systems) chartSystem(game, system.id);
  for (const system of game.world.systems) {
    for (const planet of system.planets) {
      planet.scanned = true;
      if (planet.relic) {
        game.relics.push(planet.relic);
        planet.relic = null;
        planet.visited = true;
      }
    }
  }
  game.upgrades.efficient = true;
  game.upgrades.deepScan = true;
  game.upgrades.shield = true;
  const home = findPlanet(game, 'hearth-0');
  game.ship.x = home.x + home.radius + 40;
  game.ship.y = home.y;
  game.docked = home;

  addLog(game.log, 0, 'Astraea launched from Hearth Station. The Veil Reach awaits.', 'info');
  addLog(game.log, 300, 'Hearth system charted (1/5).', 'good');
  addLog(game.log, 640, 'Ember system charted (2/5).', 'good');
  addLog(game.log, 890, 'Tide system charted (3/5).', 'good');
  addLog(game.log, 1120, 'Gloam system charted (4/5).', 'good');
  addLog(game.log, 1330, 'Farlight system charted (5/5).', 'good');
  addLog(game.log, 1420, 'ECHO RELIC RECOVERED: Emberheart Core — A coal that has burned for ten thousand years.', 'relic');
  addLog(game.log, 1480, 'All six Echo Relics aboard. Hearth Station, we are coming home.', 'good');
  addLog(game.log, 1540, 'Docked at Hearth Station: refuelled, hull patched. The Veil is charted.', 'good');

  const score = Math.max(
    100,
    500 + game.minerals * 5 + game.relics.length * 150
      + Math.ceil(game.ship.hull) * 3 + Math.ceil(game.ship.fuel) * 2
      - Math.floor(game.time),
  );
  game.winStats = {
    score, charted: game.chartedCount, relics: game.relics.length,
    minerals: game.minerals, scans: game.stats.scans, landings: game.stats.landings,
    time: game.time, hull: game.ship.hull, fuel: game.ship.fuel,
  };
  game.screen = 'won';
}

export function stageShot(name, game) {
  if (name === 'cover') stageCover(game);
  else if (name === 'scan') stageScan(game);
  else if (name === 'win') stageWin(game);
  else stageCover(game);
}
