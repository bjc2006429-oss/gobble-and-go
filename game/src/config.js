export const FIELD = Object.freeze({
  width: 1280,
  height: 720,
  groundY: 620
});

export const STEP = 1 / 60;

export const PLAYER = Object.freeze({
  width: 64,
  height: 56,
  speed: 300,
  // Floaty jump (airtime ~1.05 s, apex ~263 px): the player must stay
  // above an obstacle for its whole transit under them, so a short hop
  // lands on the obstacle's trailing edge. 820/2400 was too short.
  jumpVelocity: 1000,
  gravity: 1900,
  invulnerable: 1.5
});

export const LIVES = 3;
export const ESCAPE_DISTANCE = 1000;

export const STAGES = Object.freeze([
  {
    name: 'FARMYARD',
    from: 0,
    to: 350,
    spawns: ['hay', 'fence', 'puddle', 'corn'],
    interval: 1.45
  },
  {
    name: 'BARNYARD',
    from: 350,
    to: 700,
    spawns: ['hay', 'fence', 'puddle', 'line', 'knifeThrow', 'knifeFall', 'corn', 'pie'],
    interval: 1.18
  },
  {
    name: 'KITCHEN',
    from: 700,
    to: 1000,
    spawns: ['hay', 'line', 'oven', 'knifeFall', 'corn', 'pie'],
    interval: 0.88
  }
]);

export const TUNING = Object.freeze({
  pixelsPerMetre: 40,
  sprintMultiplier: 1.3,
  slowMultiplier: 0.75,
  puddleMultiplier: 0.6,
  puddleTime: 0.8,
  stumbleTime: 0.48,
  obstacleGap: 330,
  farmerStartGap: 60,
  farmerSprintGain: 3,
  farmerSlowLoss: 2,
  farmerKitchenLoss: 0.9,
  cornGap: 8,
  pieGap: 12,
  stumbleGap: 25,
  knifeThrowEvery: 9,
  knifeWarning: 0.6,
  nearMissDistance: 24,
  cornPoints: 10,
  piePoints: 25,
  stageBonus: 100
});

export const PALETTE = Object.freeze({
  skyOrange: '#f59e0b',
  skyGold: '#fbbf24',
  cream: '#fff3d2',
  field: '#d9a441',
  fieldDark: '#ad792d',
  barn: '#b3402e',
  barnDark: '#7f2c24',
  hill: '#8b6b43',
  turkey: '#8a5230',
  tailOrange: '#d2691e',
  tailGold: '#e8a33c',
  tailRed: '#c2410c',
  farmerBlue: '#2f5d8a',
  straw: '#e7c46a',
  red: '#c2410c',
  oven: '#1f2937',
  glow: '#f97316',
  kitchen: '#f5ead6',
  ink: '#241b16',
  white: '#fffaf0',
  green: '#42734b'
});

export const FONT = '"Trebuchet MS", Arial, sans-serif';
export const BEST_KEY = 'gobble-and-go.best';
