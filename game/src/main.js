// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps, and the renderer paints what is there. The game moves
// between five screens: title, play, paused, won and lost.
// ?seed=N fixes the map. ?shot=cover|scan|win stages that scene instead of
// running the loop, paints it twice and sets window.__shotReady.
import { BEST_KEY, DEFAULT_SEED, DOCK, RELIC_TOTAL, SHIP, STAR, ASTEROID, STRANDED_SPEED, STRANDED_SECONDS, VIEW, WORLD } from './config.js';
import { createRandom } from './random.js';
import { createWorld, updateWorldBodies, allBodies, homePlanet } from './world.js';
import { createShip, updateShip, shipSpeed } from './ship.js';
import { createInput } from './input.js';
import { createRenderer } from './render.js';
import { createAudio } from './audio.js';
import { createLog, addLog, formatClock } from './log.js';
import { findScanTarget, startScan, updateScan } from './scan.js';
import { stageShot } from './shots.js';

const STEP = 1 / 60;
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : DEFAULT_SEED;

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const audio = createAudio();
const renderer = createRenderer(canvas);
const input = createInput(canvas);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off: the best score then lasts this visit only.
  }
}

export function createGame(seedValue) {
  const rng = createRandom(seedValue);
  const world = createWorld(rng);
  const home = homePlanet(world);
  const star = world.systems[0].star;
  // Park the ship on the far side of Hearth Prime, away from its star, so
  // the mission never opens inside the star's heat zone.
  const awayX = home.x - star.x;
  const awayY = home.y - star.y;
  const awayLen = Math.hypot(awayX, awayY) || 1;
  const spawnX = home.x + (awayX / awayLen) * (home.radius + 130);
  const spawnY = home.y + (awayY / awayLen) * (home.radius + 130);
  const game = {
    seed: seedValue,
    world,
    ship: createShip(spawnX, spawnY),
    screen: 'title',
    time: 0,
    log: createLog(),
    minerals: 0,
    relics: [],
    chartedCount: 0,
    scan: null,
    docked: null,
    upgrades: { efficient: false, deepScan: false, shield: false },
    selected: null,
    banner: null,
    particles: [],
    stats: { scans: 0, landings: 0, distance: 0 },
    strandedTimer: 0,
    loseReason: '',
    winStats: null,
    best: readBest(),
    muted: false,
    audio,
  };
  game.ship.angle = -Math.PI / 2;
  addLog(game.log, 0, 'Astraea launched from Hearth Station. The Veil Reach awaits.', 'info');
  addLog(game.log, 0, 'Objective: chart 5 systems, recover 6 Echo Relics, return home.', 'info');
  return game;
}

function cameraOf(game) {
  return {
    x: Math.max(0, Math.min(WORLD.width - VIEW.width, game.ship.x - VIEW.width / 2)),
    y: Math.max(0, Math.min(WORLD.height - VIEW.height, game.ship.y - VIEW.height / 2)),
  };
}

function spawnThrustParticles(game) {
  const ship = game.ship;
  const backX = ship.x - Math.cos(ship.angle) * 14;
  const backY = ship.y - Math.sin(ship.angle) * 14;
  for (let i = 0; i < 2; i += 1) {
    game.particles.push({
      x: backX, y: backY,
      vx: -Math.cos(ship.angle) * 90 + (Math.random() - 0.5) * 40,
      vy: -Math.sin(ship.angle) * 90 + (Math.random() - 0.5) * 40,
      life: 0.4, max: 0.4, size: 2.5, color: '#ffb02e',
    });
  }
}

function spawnBurst(game, x, y, color, count) {
  for (let i = 0; i < count; i += 1) {
    const a = Math.random() * Math.PI * 2;
    const sp = 40 + Math.random() * 120;
    game.particles.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
      life: 0.6, max: 0.6, size: 2 + Math.random() * 2, color,
    });
  }
}

function updateParticles(game, dt) {
  for (const p of game.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
  }
  game.particles = game.particles.filter((p) => p.life > 0);
}

function checkUpgrades(game) {
  const n = game.relics.length;
  if (n >= 2 && !game.upgrades.efficient) {
    game.upgrades.efficient = true;
    addLog(game.log, game.time, 'UPGRADE: Efficient Thrusters — the Sextant tunes the drive. Fuel burn down 35%.', 'good');
    game.banner = { text: 'UPGRADE — EFFICIENT THRUSTERS', until: game.time + 3.5 };
  }
  if (n >= 4 && !game.upgrades.deepScan) {
    game.upgrades.deepScan = true;
    addLog(game.log, game.time, 'UPGRADE: Deep Scanner — the Lens doubles scan range.', 'good');
    game.banner = { text: 'UPGRADE — DEEP SCANNER', until: game.time + 3.5 };
  }
  if (n >= 6 && !game.upgrades.shield) {
    game.upgrades.shield = true;
    addLog(game.log, game.time, 'UPGRADE: Aegis Shield — the Emberheart Core wraps the hull.', 'good');
    game.banner = { text: 'UPGRADE — AEGIS SHIELD', until: game.time + 3.5 };
  }
}

function collectOnLanding(game, planet) {
  const ship = game.ship;
  if (planet.minerals > 0) {
    game.minerals += planet.minerals;
    addLog(game.log, game.time, `Landed on ${planet.name}: hauled ${planet.minerals} minerals.`, 'good');
    planet.minerals = 0;
  }
  if (planet.fuel > 0) {
    const taken = Math.min(planet.fuel, ship.maxFuel - ship.fuel);
    ship.fuel += taken;
    if (taken > 0) {
      addLog(game.log, game.time, `Landed on ${planet.name}: refined ${Math.round(taken)} fuel from ice.`, 'good');
    }
    planet.fuel -= Math.round(taken);
  }
  if (planet.hazard === 'storm') {
    ship.hull = Math.max(1, ship.hull - 10);
    addLog(game.log, game.time, `Storm on ${planet.name} scours the hull (−10).`, 'warn');
  }
  if (planet.relic) {
    game.relics.push(planet.relic);
    addLog(game.log, game.time, `ECHO RELIC RECOVERED: ${planet.relic.name} — ${planet.relic.note}`, 'relic');
    game.banner = { text: `RELIC RECOVERED — ${planet.relic.name.toUpperCase()}`, until: game.time + 4 };
    planet.relic = null;
    game.audio.relic();
    checkUpgrades(game);
  }
  planet.visited = true;
  game.stats.landings += 1;
}

function tryDock(game) {
  const ship = game.ship;
  if (game.docked) {
    game.docked = null;
    addLog(game.log, game.time, 'Undocked. Engines free.', 'info');
    game.audio.blip();
    return;
  }
  let best = null;
  let bestDist = Infinity;
  for (const system of game.world.systems) {
    for (const planet of system.planets) {
      const dist = Math.hypot(planet.x - ship.x, planet.y - ship.y) - planet.radius;
      if (dist < DOCK.extraRange && dist < bestDist) {
        bestDist = dist;
        best = planet;
      }
    }
  }
  if (!best) return;
  if (shipSpeed(ship) > DOCK.maxSpeed) {
    addLog(game.log, game.time, `Too fast to land on ${best.name} — brake below 70 speed first.`, 'warn');
    game.audio.alarm();
    return;
  }
  game.docked = best;
  game.ship.vx = 0;
  game.ship.vy = 0;
  game.audio.dock();
  spawnBurst(game, ship.x, ship.y, '#7ee2a0', 10);
  if (best.id === 'hearth-0') {
    const refuel = Math.round(ship.maxFuel - ship.fuel);
    ship.fuel = ship.maxFuel;
    ship.hull = Math.min(ship.maxHull, ship.hull + 25);
    addLog(game.log, game.time, `Docked at Hearth Station: refuelled +${refuel}, hull patched +25.`, 'good');
    if (game.chartedCount >= 5 && game.relics.length >= RELIC_TOTAL) {
      winGame(game);
      return;
    }
    addLog(game.log, game.time, 'Hearth Station: “Bring us the whole Reach, pilot.”', 'info');
  } else {
    collectOnLanding(game, best);
  }
}

function winGame(game) {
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
  if (score > game.best) {
    game.best = score;
    saveBest(score);
  }
  game.screen = 'won';
  game.audio.discovery();
  status.textContent = `Mission complete. Score ${score}.`;
}

function loseGame(game, reason) {
  game.loseReason = reason;
  game.winStats = {
    score: 0, charted: game.chartedCount, relics: game.relics.length,
    minerals: game.minerals, scans: game.stats.scans, landings: game.stats.landings,
    time: game.time, hull: Math.max(0, game.ship.hull), fuel: Math.max(0, game.ship.fuel),
  };
  game.screen = 'lost';
  game.audio.thud();
  status.textContent = `Mission lost: ${reason}`;
}

function collideWithWorld(game, dt) {
  const ship = game.ship;
  // Asteroids: a hit costs hull and bounces the ship away.
  for (const rock of game.world.asteroids) {
    const dx = ship.x - rock.x;
    const dy = ship.y - rock.y;
    const dist = Math.hypot(dx, dy);
    if (dist < rock.radius + SHIP.radius && ship.invuln <= 0) {
      const dmg = game.upgrades.shield ? ASTEROID.hitDamageShielded : ASTEROID.hitDamage;
      ship.hull -= dmg;
      ship.invuln = 1;
      const nx = dx / (dist || 1);
      const ny = dy / (dist || 1);
      ship.vx = nx * 120;
      ship.vy = ny * 120;
      spawnBurst(game, ship.x, ship.y, '#ff8a7a', 12);
      addLog(game.log, game.time, `Asteroid strike — hull −${dmg}.`, 'warn');
      game.audio.thud();
      if (ship.hull <= 0) {
        loseGame(game, 'Hull destroyed by an asteroid strike.');
        return;
      }
    }
  }
  // Stars: heat drains the hull up close; the surface itself pushes you out.
  for (const system of game.world.systems) {
    const star = system.star;
    const dx = ship.x - star.x;
    const dy = ship.y - star.y;
    const dist = Math.hypot(dx, dy);
    if (dist < star.radius + STAR.heatRange) {
      const dmg = (game.upgrades.shield ? STAR.heatDps * 0.25 : STAR.heatDps) * dt;
      ship.hull -= dmg;
      if (Math.random() < dt * 2) game.audio.alarm();
      if (ship.hull <= 0) {
        loseGame(game, 'The Astraea burned too close to a star.');
        return;
      }
    }
    if (dist < star.radius + SHIP.radius) {
      const nx = dx / (dist || 1);
      const ny = dy / (dist || 1);
      ship.x = star.x + nx * (star.radius + SHIP.radius + 1);
      ship.y = star.y + ny * (star.radius + SHIP.radius + 1);
      ship.vx = nx * 60;
      ship.vy = ny * 60;
    }
  }
  // Planets: a soft bump, never a crash — landing is a choice, not an accident.
  for (const system of game.world.systems) {
    for (const planet of system.planets) {
      if (game.docked === planet) continue;
      const dx = ship.x - planet.x;
      const dy = ship.y - planet.y;
      const dist = Math.hypot(dx, dy);
      if (dist < planet.radius + SHIP.radius && dist > 0) {
        const nx = dx / dist;
        const ny = dy / dist;
        ship.x = planet.x + nx * (planet.radius + SHIP.radius + 1);
        ship.y = planet.y + ny * (planet.radius + SHIP.radius + 1);
        const radial = ship.vx * nx + ship.vy * ny;
        if (radial < 0) {
          ship.vx -= radial * nx * 1.4;
          ship.vy -= radial * ny * 1.4;
        }
      }
    }
  }
}

function pickBodyAt(game, screenX, screenY) {
  const cam = cameraOf(game);
  const wx = screenX + cam.x;
  const wy = screenY + cam.y;
  let best = null;
  let bestDist = Infinity;
  for (const body of allBodies(game.world)) {
    const dist = Math.hypot(body.x - wx, body.y - wy);
    if (dist < body.radius + 34 && dist < bestDist) {
      bestDist = dist;
      best = body;
    }
  }
  return best;
}

function updatePlaying(game, dt) {
  game.time += dt;
  updateWorldBodies(game.world, dt);
  const prevX = game.ship.x;
  const prevY = game.ship.y;

  if (game.docked) {
    // Riding the docked world: the ship sits on the planet as it orbits.
    const p = game.docked;
    const a = Math.atan2(game.ship.y - p.y, game.ship.x - p.x);
    game.ship.x = p.x + Math.cos(a) * (p.radius + SHIP.radius + 2);
    game.ship.y = p.y + Math.sin(a) * (p.radius + SHIP.radius + 2);
    game.ship.vx = 0;
    game.ship.vy = 0;
  } else {
    updateShip(game.ship, input, dt, game.upgrades);
    if (game.ship.thrusting) spawnThrustParticles(game);
  }
  game.stats.distance += Math.hypot(game.ship.x - prevX, game.ship.y - prevY);
  audio.setThrust(game.ship.thrusting && !game.docked);

  updateScan(game, dt);
  collideWithWorld(game, dt);
  if (game.screen !== 'playing') return;
  updateParticles(game, dt);

  // Stranded: no fuel and barely moving means the mission ends adrift.
  if (game.ship.fuel <= 0 && shipSpeed(game.ship) < STRANDED_SPEED && !game.docked) {
    game.strandedTimer += dt;
    if (game.strandedTimer >= STRANDED_SECONDS) {
      loseGame(game, 'Fuel exhausted — the Astraea drifts, silent, into the dark.');
      return;
    }
  } else {
    game.strandedTimer = 0;
  }

  if (input.wasPressed('e')) {
    if (!game.scan && !game.docked) {
      const target = findScanTarget(game);
      if (target) startScan(game, target);
      else {
        addLog(game.log, game.time, 'Nothing unscanned in scan range — fly closer to a world or a star.', 'warn');
        game.audio.alarm();
      }
    }
  }
  if (input.wasPressed('f')) tryDock(game);
  if (input.wasPressed('p')) {
    game.screen = 'paused';
    audio.setThrust(false);
  }
  if (input.wasPressed('m')) {
    game.muted = !game.muted;
    audio.setMuted(game.muted);
  }
  const click = input.takeClick();
  if (click) {
    const body = pickBodyAt(game, click.x, click.y);
    if (body) {
      game.selected = body;
      audio.blip();
    }
  }
}

function handleMetaKeys(game) {
  if (input.wasPressed('m')) {
    game.muted = !game.muted;
    audio.setMuted(game.muted);
  }
  if (input.wasPressed('enter', ' ')) {
    if (game.screen === 'title') {
      game.screen = 'playing';
      audio.unlock();
      addLog(game.log, 0, 'Engines lit. Good hunting, cartographer.', 'good');
    }
  }
  const click = input.takeClick();
  if (click && game.screen === 'title') {
    game.screen = 'playing';
    audio.unlock();
  }
  if (input.wasPressed('r') && (game.screen === 'won' || game.screen === 'lost')) {
    return 'restart';
  }
  if (input.wasPressed('p') && game.screen === 'paused') {
    game.screen = 'playing';
  }
  return null;
}

let game = createGame(seed);

// Playtest and screenshot hooks: the live game object, plus small helpers
// that move the ship the way the shot stager does (no cheat codes in play).
window.__game = {
  get game() { return game; },
  restart() { game = createGame(seed); return game; },
  teleport(x, y) {
    game.ship.x = x;
    game.ship.y = y;
    game.ship.vx = 0;
    game.ship.vy = 0;
  },
  setFuel(v) { game.ship.fuel = v; },
  setHull(v) { game.ship.hull = v; },
};

function runShot(name) {
  stageShot(name, game);
  let painted = 0;
  function paint() {
    renderer.draw(game);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let last = performance.now();
  let accumulator = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    const elapsed = Math.min(MAX_FRAME, (now - last) / 1000);
    last = now;
    if (game.screen === 'playing') {
      accumulator += elapsed;
      while (accumulator >= STEP) {
        updatePlaying(game, STEP);
        accumulator -= STEP;
        // Consume edge-triggered presses after each fixed step: a slow frame
        // runs two steps, and one keypress must never fire twice (F would
        // dock and instantly undock again).
        input.endFrame();
        if (game.screen !== 'playing') { accumulator = 0; break; }
      }
    } else {
      game.time += elapsed;
      if (game.screen === 'title') updateWorldBodies(game.world, elapsed);
      if (handleMetaKeys(game) === 'restart') game = createGame(seed);
    }
    renderer.draw(game);
    status.textContent = game.screen === 'playing'
      ? `Fuel ${Math.ceil(game.ship.fuel)} · Hull ${Math.ceil(game.ship.hull)} · Relics ${game.relics.length}/${RELIC_TOTAL} · Systems ${game.chartedCount}/5 · ${formatClock(game.time)}`
      : status.textContent;
    input.endFrame();
  }
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
