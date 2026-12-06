// Tunable numbers and fiction constants for Astraea: Chart the Veil.
// Every magic number the game plays by lives here, so balancing is one file.
export const VIEW = { width: 1280, height: 720 };
export const WORLD = { width: 6400, height: 4200 };
export const DEFAULT_SEED = 20261204;
export const RELIC_TOTAL = 6;
export const SYSTEM_TOTAL = 5;

export const SHIP = {
  accel: 175,
  maxSpeed: 345,
  turn: 3.6,
  brake: 240,
  radius: 14,
  fuelBurn: 2.1,
  fuelBurnEfficient: 1.35,
  startFuel: 100,
  startHull: 100,
};

export const SCAN = {
  range: 280,
  rangeDeep: 560,
  duration: 1.6,
  starRange: 320,
};

export const DOCK = { extraRange: 34, maxSpeed: 70 };
export const STAR = { heatRange: 100, heatDps: 6 };
export const ASTEROID = { count: 46, hitDamage: 8, hitDamageShielded: 2 };
export const STRANDED_SPEED = 8;
export const STRANDED_SECONDS = 4;

export const UPGRADES = {
  efficientAt: 2,
  deepScanAt: 4,
  shieldAt: 6,
};

export const BEST_KEY = 'astraea-best-score';
export const GAME_NAME = 'ASTRAEA';
export const GAME_SUBTITLE = 'Chart the Veil';

export const INTRO_LINES = [
  'You are the cartographer-pilot of the survey ship Astraea.',
  'The Veil Reach has never been charted. Five star systems,',
  'six Echo Relics sleeping in the dark, and one tank of fuel',
  'that has to carry you home.',
];

export const CONTROLS = [
  ['W / Up', 'thrust'],
  ['A D / Left Right', 'steer'],
  ['S / Down', 'brake'],
  ['E', 'scan nearby body'],
  ['F', 'land / dock / undock'],
  ['Click', 'select a planet or star'],
  ['P', 'pause'],
  ['M', 'sound on / off'],
  ['R', 'fly again after the end'],
];

export const OBJECTIVE_TEXT =
  'Chart all 5 systems, recover all 6 Echo Relics, then dock at Hearth Station.';
