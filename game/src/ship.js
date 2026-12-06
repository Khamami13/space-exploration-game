// The survey ship: thrust-and-drift physics, fuel burn, and hull.
// The ship never stops on its own — cut the engine and you keep drifting,
// which is the whole route-planning game.
import { SHIP, WORLD } from './config.js';

export function createShip(x, y) {
  return {
    x,
    y,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    fuel: SHIP.startFuel,
    maxFuel: SHIP.startFuel,
    hull: SHIP.startHull,
    maxHull: SHIP.startHull,
    thrusting: false,
    invuln: 0,
    flame: 0,
  };
}

export function shipSpeed(ship) {
  return Math.hypot(ship.vx, ship.vy);
}

export function updateShip(ship, input, dt, upgrades) {
  ship.thrusting = false;
  if (input.isHeld('a', 'ArrowLeft')) ship.angle -= SHIP.turn * dt;
  if (input.isHeld('d', 'ArrowRight')) ship.angle += SHIP.turn * dt;

  const burn = upgrades.efficient ? SHIP.fuelBurnEfficient : SHIP.fuelBurn;
  if (input.isHeld('w', 'ArrowUp', ' ') && ship.fuel > 0) {
    ship.vx += Math.cos(ship.angle) * SHIP.accel * dt;
    ship.vy += Math.sin(ship.angle) * SHIP.accel * dt;
    ship.fuel = Math.max(0, ship.fuel - burn * dt);
    ship.thrusting = true;
    ship.flame = 1;
  } else {
    ship.flame = Math.max(0, ship.flame - dt * 4);
  }

  if (input.isHeld('s', 'ArrowDown')) {
    const speed = shipSpeed(ship);
    if (speed > 0) {
      const drop = Math.min(speed, SHIP.brake * dt);
      ship.vx -= (ship.vx / speed) * drop;
      ship.vy -= (ship.vy / speed) * drop;
    }
  }

  // A whisper of drag keeps drift controllable without ever stopping the ship.
  const drag = Math.exp(-0.02 * dt);
  ship.vx *= drag;
  ship.vy *= drag;

  const speed = shipSpeed(ship);
  if (speed > SHIP.maxSpeed) {
    ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
    ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
  }

  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;

  // The Reach has an edge: bounce off it softly rather than leaving the map.
  if (ship.x < 20) { ship.x = 20; ship.vx = Math.abs(ship.vx) * 0.5; }
  if (ship.x > WORLD.width - 20) { ship.x = WORLD.width - 20; ship.vx = -Math.abs(ship.vx) * 0.5; }
  if (ship.y < 20) { ship.y = 20; ship.vy = Math.abs(ship.vy) * 0.5; }
  if (ship.y > WORLD.height - 20) { ship.y = WORLD.height - 20; ship.vy = -Math.abs(ship.vy) * 0.5; }

  if (ship.invuln > 0) ship.invuln -= dt;
}
