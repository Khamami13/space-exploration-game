// The Veil Reach: five star systems, fifteen planets, two asteroid belts,
// and the background stars and nebulae the renderer paints. One seed builds
// the same Reach every time; all names, palettes and fiction are original.
import { ASTEROID, WORLD } from './config.js';

const RELICS = [
  { name: "The Cartographer's Sextant", note: 'It still points at a star no chart names.' },
  { name: 'Star-Whale Songstone', note: 'Warm. It hums a low note when the engines cut.' },
  { name: 'First Light Lens', note: 'Ground from glass older than the Reach itself.' },
  { name: 'The Hollow Compass', note: 'Its needle spins, then settles — always homeward.' },
  { name: 'The Quiet Orrery', note: 'Tiny brass worlds turning on nothing at all.' },
  { name: 'Emberheart Core', note: 'A coal that has burned for ten thousand years.' },
];

const SYSTEM_DEFS = [
  {
    id: 'hearth', name: 'Hearth', starName: 'Hearthlight', starColor: '#ffd27a',
    starRadius: 74, x: 820, y: 2100,
    planets: [
      { name: 'Hearth Prime', type: 'garden', radius: 58, orbit: 250, speed: 0.05, fuel: 0, minerals: 0, hazard: 'none', flavor: 'Home. Blue seas, green continents, and the station ring above it.' },
      { name: 'Cindral', type: 'rocky', radius: 34, orbit: 400, speed: 0.035, fuel: 20, minerals: 35, hazard: 'none', flavor: 'Rust-red canyons. Old survey beacons blink on its ridges.' },
      { name: 'Vess Minor', type: 'ice', radius: 30, orbit: 540, speed: 0.026, fuel: 35, minerals: 25, hazard: 'none', flavor: 'A frozen moon of bright methane ice. Fuel ice, if you can crack it.' },
    ],
  },
  {
    id: 'ember', name: 'Ember', starName: 'Ember', starColor: '#ff7a4d',
    starRadius: 66, x: 2050, y: 950,
    planets: [
      { name: 'Ashen', type: 'volcanic', radius: 40, orbit: 240, speed: 0.055, fuel: 10, minerals: 70, hazard: 'storm', flavor: 'Lava rivers under a sulphur sky. Rich ore — and ash storms that scour hulls.' },
      { name: 'Pyrrha', type: 'desert', radius: 36, orbit: 390, speed: 0.04, fuel: 25, minerals: 45, hazard: 'none', flavor: 'Dune seas of black glass sand. Something glints beneath the dunes.' },
      { name: 'Cinderwake', type: 'rocky', radius: 28, orbit: 520, speed: 0.03, fuel: 15, minerals: 40, hazard: 'none', flavor: 'A shattered world, half rubble. Its fragments drift in a long wake.' },
    ],
  },
  {
    id: 'tide', name: 'Tide', starName: 'Tidecall', starColor: '#6db7ff',
    starRadius: 70, x: 3350, y: 3050,
    planets: [
      { name: 'Pelagia', type: 'ocean', radius: 52, orbit: 260, speed: 0.048, fuel: 30, minerals: 30, hazard: 'none', flavor: 'One endless ocean, no land at all. Storms the size of continents.' },
      { name: 'Nerida', type: 'ocean', radius: 38, orbit: 410, speed: 0.036, fuel: 45, minerals: 20, hazard: 'none', flavor: 'Shallow teal seas over white sand. Fuel algae blooms in the shallows.' },
      { name: 'Brine', type: 'ice', radius: 32, orbit: 550, speed: 0.027, fuel: 20, minerals: 55, hazard: 'storm', flavor: 'Salt flats and frozen spray. Its geysers throw ice a hundred metres high.' },
    ],
  },
  {
    id: 'gloam', name: 'Gloam', starName: 'Gloam', starColor: '#b78cff',
    starRadius: 62, x: 4800, y: 1150,
    planets: [
      { name: 'Umbra', type: 'rocky', radius: 36, orbit: 250, speed: 0.052, fuel: 15, minerals: 60, hazard: 'none', flavor: 'Tidally locked: one face in endless dusk, the other in night.' },
      { name: 'Vesper', type: 'gas', radius: 62, orbit: 420, speed: 0.032, fuel: 55, minerals: 15, hazard: 'storm', flavor: 'A violet gas giant. Its storms scoop hydrogen you can burn.' },
      { name: 'Hollow', type: 'rocky', radius: 30, orbit: 560, speed: 0.024, fuel: 10, minerals: 50, hazard: 'none', flavor: 'Riddled with caves. The scans come back strange — echoes, not rock.' },
    ],
  },
  {
    id: 'farlight', name: 'Farlight', starName: 'Farlight', starColor: '#eaf6ff',
    starRadius: 68, x: 5750, y: 2950,
    planets: [
      { name: 'Lumen', type: 'garden', radius: 48, orbit: 260, speed: 0.046, fuel: 25, minerals: 40, hazard: 'none', flavor: 'Meadows that glow faintly at night. The farthest living world.' },
      { name: 'Farwatch', type: 'ice', radius: 34, orbit: 410, speed: 0.034, fuel: 40, minerals: 30, hazard: 'none', flavor: 'A listening post, long dead, its dishes still aimed at the dark.' },
      { name: 'Terminus', type: 'desert', radius: 42, orbit: 540, speed: 0.026, fuel: 20, minerals: 65, hazard: 'storm', flavor: 'The last world. Beyond it, only the Veil — and what sleeps there.' },
    ],
  },
];

const TYPE_STYLE = {
  garden: { base: '#3f9e5f', dark: '#1e5c34', light: '#8fd6a4', band: '#2c7a45' },
  rocky: { base: '#b06a4a', dark: '#6e3a24', light: '#e0a37e', band: '#8a4f33' },
  ocean: { base: '#2f7fc9', dark: '#174a7d', light: '#8fc7ef', band: '#2a6aa8' },
  gas: { base: '#c98fd6', dark: '#7a4a8a', light: '#e6c2ef', band: '#a86bb8' },
  ice: { base: '#cfe8f2', dark: '#7fa8bd', light: '#ffffff', band: '#a8cfdd' },
  volcanic: { base: '#c94f2f', dark: '#6e1f10', light: '#ffb27a', band: '#8a2f1a' },
  desert: { base: '#d9b06a', dark: '#8a6a2f', light: '#f2d9a0', band: '#b8934f' },
};

export function createWorld(rng) {
  const systems = SYSTEM_DEFS.map((def) => {
    const star = {
      kind: 'star', id: `${def.id}-star`, name: def.starName, systemId: def.id,
      x: def.x, y: def.y, radius: def.starRadius, color: def.starColor, scanned: false,
    };
    const planets = def.planets.map((p, i) => ({
      kind: 'planet', id: `${def.id}-${i}`, name: p.name, systemId: def.id,
      type: p.type, radius: p.radius, orbit: p.orbit, orbitSpeed: p.speed,
      orbitAngle: rng.range(0, Math.PI * 2),
      fuel: p.fuel, minerals: p.minerals, hazard: p.hazard, flavor: p.flavor,
      x: 0, y: 0, scanned: false, visited: false, relic: null, relicLocated: false,
      style: TYPE_STYLE[p.type],
      craters: Array.from({ length: 7 }, () => ({
        a: rng.range(0, Math.PI * 2), d: rng.range(0.15, 0.75), r: rng.range(0.06, 0.16),
      })),
    }));
    return { id: def.id, name: def.name, star, planets, charted: false };
  });

  // Six Echo Relics sleep on six different planets, never on Hearth Prime.
  const candidates = [];
  systems.forEach((s) => s.planets.forEach((p) => {
    if (p.id !== 'hearth-0') candidates.push(p);
  }));
  const shuffled = [...candidates];
  for (let i = shuffled.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng.next() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  RELICS.forEach((relic, i) => {
    shuffled[i].relic = { ...relic };
  });

  // Two asteroid belts between the systems, drifting slowly.
  const asteroids = [];
  const beltCentres = [{ x: 2700, y: 1900 }, { x: 4900, y: 2100 }];
  for (let b = 0; b < beltCentres.length; b += 1) {
    const count = Math.floor(ASTEROID.count / 2);
    for (let i = 0; i < count; i += 1) {
      const a = rng.range(0, Math.PI * 2);
      const d = rng.range(60, 420);
      asteroids.push({
        x: beltCentres[b].x + Math.cos(a) * d,
        y: beltCentres[b].y + Math.sin(a) * d * 0.55,
        vx: rng.range(-9, 9), vy: rng.range(-6, 6),
        radius: rng.range(7, 18), rot: rng.range(0, Math.PI * 2),
        spin: rng.range(-0.3, 0.3),
        verts: Array.from({ length: 8 }, (_, k) => rng.range(0.7, 1.15) * (k % 2 === 0 ? 1 : 0.9)),
      });
    }
  }

  const nebulae = [
    { x: 1500, y: 2600, r: 700, color: '88, 60, 160' },
    { x: 4200, y: 700, r: 620, color: '30, 90, 140' },
    { x: 5600, y: 1600, r: 540, color: '160, 60, 70' },
    { x: 900, y: 800, r: 480, color: '40, 120, 110' },
  ];

  const starfield = [];
  for (let layer = 0; layer < 3; layer += 1) {
    const stars = [];
    const count = 130 - layer * 30;
    for (let i = 0; i < count; i += 1) {
      stars.push({
        x: rng.range(0, WORLD.width), y: rng.range(0, WORLD.height),
        r: rng.range(0.5, 1.6 - layer * 0.3), tw: rng.range(0, Math.PI * 2),
      });
    }
    starfield.push({ depth: 0.25 + layer * 0.25, stars });
  }

  const world = { systems, asteroids, nebulae, starfield };
  updateWorldBodies(world, 0);
  return world;
}

export function updateWorldBodies(world, dt) {
  for (const system of world.systems) {
    for (const planet of system.planets) {
      planet.orbitAngle += planet.orbitSpeed * dt * 0.12;
      planet.x = system.star.x + Math.cos(planet.orbitAngle) * planet.orbit;
      planet.y = system.star.y + Math.sin(planet.orbitAngle) * planet.orbit;
    }
  }
  for (const rock of world.asteroids) {
    rock.x += rock.vx * dt;
    rock.y += rock.vy * dt;
    rock.rot += rock.spin * dt;
    if (rock.x < 0) rock.x += WORLD.width;
    if (rock.x > WORLD.width) rock.x -= WORLD.width;
    if (rock.y < 0) rock.y += WORLD.height;
    if (rock.y > WORLD.height) rock.y -= WORLD.height;
  }
}

export function allBodies(world) {
  const bodies = [];
  for (const system of world.systems) {
    bodies.push(system.star);
    bodies.push(...system.planets);
  }
  return bodies;
}

export function findBody(world, id) {
  return allBodies(world).find((b) => b.id === id) || null;
}

export function homePlanet(world) {
  return world.systems[0].planets[0];
}
