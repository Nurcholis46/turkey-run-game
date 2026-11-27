// Gobble Dash tuning: every number and colour the game uses lives here, so the
// rules in world.js and the painting in render.js never disagree. The arena is
// a fixed 1280x720 logical field; the renderer letterboxes it to the window.

export const FIELD = { width: 1280, height: 720, wall: 26 };

/** Fixed simulation step: 60 updates per second whatever the display does. */
export const STEP = 1 / 60;

export const TURKEY = {
  radius: 21,
  walkSpeed: 302,
  dashSpeed: 535,
  dashDrain: 0.42, // stamina per second while dashing
  staminaRegen: 0.26, // stamina per second while not dashing
  invulnerable: 1.6, // seconds of grace after a hit
  knockback: 260,
};

export const FARMER = {
  radius: 24,
  patrolSpeed: 138,
  chaseSpeed: 274,
  searchSpeed: 196,
  sightRange: 445,
  catchRange: 37,
  stunAfterCatch: 1.1, // seconds the farmer stands stunned after grabbing feathers
  loseSightAfter: 1.4, // seconds without sight before chase becomes search
  searchTime: 2.6, // seconds of searching the last seen spot
  speedPerStage: 14,
};

export const KNIFE = {
  warnTime: 0.72, // telegraph ring before the knife lands
  fallTime: 0.16,
  stickTime: 0.9, // seconds the landed knife stays dangerous
  radius: 17,
  interval: 2.6,
  intervalPerStage: 0.34, // shaved off the interval each stage
  minInterval: 1.15,
  lead: 0.55, // how far ahead of the turkey the knife aims, in seconds of travel
};

export const OVEN = {
  width: 96,
  height: 74,
  heatRadius: 86,
  heatSlow: 0.55, // turkey speed multiplier inside the heat ring
  heatBurnAfter: 1.05, // continuous seconds in the ring before a burn hit
};

export const CORN = {
  radius: 14,
  onField: 3,
  points: 100,
  staminaBonus: 0.3,
  needed: 10, // cobs to open the escape gate
};

export const GATE = { x: 1186, y: 112, width: 68, height: 96 };

export const LIVES = 3;
export const SURVIVAL_POINTS_PER_SECOND = 4;

/** Stage thresholds by corn collected: farmyard, then barnyard, then kitchen. */
export const STAGES = [
  { name: 'Stage 1 · Farmyard', atCorn: 0 },
  { name: 'Stage 2 · Barnyard', atCorn: 5 },
  { name: 'Stage 3 · The Kitchen!', atCorn: 8 },
];

/** Hay bales: solid cover that blocks movement and the farmer's line of sight. */
export const HAY_BALES = [
  { x: 300, y: 180, width: 130, height: 56 },
  { x: 830, y: 150, width: 130, height: 56 },
  { x: 560, y: 400, width: 150, height: 60 },
  { x: 210, y: 520, width: 130, height: 56 },
  { x: 950, y: 500, width: 140, height: 58 },
];

/** Oven positions: the third oven only heats up from stage 2 onward. */
export const OVENS = [
  { x: 150, y: 120 },
  { x: 1030, y: 300 },
  { x: 640, y: 560 },
];

/** Farmer patrol waypoints around the yard. */
export const PATROL_POINTS = [
  { x: 240, y: 240 },
  { x: 1040, y: 220 },
  { x: 1020, y: 560 },
  { x: 260, y: 570 },
  { x: 640, y: 330 },
];

export const PALETTE = {
  backdrop: '#2b1a12',
  farmGround: '#c98a3d',
  farmGroundDark: '#b97c33',
  kitchenGround: '#9db3b8',
  kitchenGroundDark: '#8ba2a9',
  fence: '#7a4a26',
  fenceDark: '#5e3819',
  hay: '#e8c15a',
  hayDark: '#c9a13f',
  ovenBody: '#3a3f4a',
  ovenDoor: '#ff7a26',
  ovenHeat: 'rgba(255, 110, 30, 0.16)',
  corn: '#ffd23e',
  cornDark: '#e0a91e',
  turkeyBody: '#8a5230',
  turkeyTail: ['#b5341f', '#e06a1e', '#f0a832'],
  turkeyHead: '#d9e2ee',
  turkeyWattle: '#e5534b',
  turkeyBeak: '#f2b63c',
  farmerShirt: '#b03a2e',
  farmerOveralls: '#2e5fa3',
  farmerSkin: '#f0c297',
  farmerHat: '#e8c15a',
  knifeBlade: '#d7dde6',
  knifeHandle: '#6e4520',
  gateLocked: '#6b7280',
  gateOpen: '#37c978',
  panel: 'rgba(34, 22, 14, 0.92)',
  panelEdge: '#f0a832',
  text: '#fff6e8',
  muted: '#e8c9a0',
  danger: '#ff4d3d',
  good: '#53e08a',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
export const BEST_KEY = 'gobble-dash.best';
