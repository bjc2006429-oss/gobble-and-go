import {
  FIELD, STEP, PLAYER, LIVES, ESCAPE_DISTANCE, STAGES, TUNING
} from './config.js';

export const KIND_HAY = 'hay';
export const KIND_FENCE = 'fence';
export const KIND_PUDDLE = 'puddle';
export const KIND_LINE = 'line';
export const KIND_OVEN = 'oven';
export const KIND_KNIFE_FALL = 'knife-fall';
export const KIND_KNIFE_THROWN = 'knife-thrown';
export const KIND_CORN = 'corn';
export const KIND_PIE = 'pie';

export const EVENT_HIT = 1;
export const EVENT_CORN = 2;
export const EVENT_PIE = 4;
export const EVENT_STAGE = 8;
export const EVENT_OVER = 16;
export const EVENT_ESCAPED = 32;
export const EVENT_NEAR_MISS = 64;

const groundY = FIELD.groundY;

function stageFor(distance) {
  if (distance >= 700) return 3;
  if (distance >= 350) return 2;
  return 1;
}

function obstacleSize(kind) {
  if (kind === KIND_HAY) return [74, 48];
  // 88 px, not 108: the jump apex is 140 px, so 88 leaves a forgiving
  // clearance window instead of a frame-perfect one. 56 px wide so the
  // rails read as a fence, not a post.
  if (kind === KIND_FENCE) return [56, 88];
  if (kind === KIND_PUDDLE) return [92, 12];
  // The washing line hangs at 470..575: a standing turkey (564..620)
  // clips its sheets, a ducking turkey (582..620) passes clear, and a
  // jumping turkey meets it at the apex. Render draws the same box.
  if (kind === KIND_LINE) return [116, 105];
  // 110x100: the widest jumpable obstacle. Wider/taller and the jump
  // window at base speed collapses to a few frames (see PLAYER tuning).
  if (kind === KIND_OVEN) return [110, 100];
  return [30, 36];
}

function overlaps(a, b) {
  return a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y;
}

export function createWorld(random) {
  let state;
  let spawnClock = 0;
  let knifeClock = 7;
  let lastStage = 1;

  // Reset mutates the SAME state object in place: createWorld returns
  // {state, reset, step} once, and main.js/render.js keep reading
  // world.state. Reassigning `state` here would leave them holding a
  // stale object (the game would render frozen after the first restart).
  const reset = () => {
    const fresh = {
      player: {
        x: 300,
        y: groundY - PLAYER.height,
        width: PLAYER.width,
        height: PLAYER.height,
        vy: 0,
        grounded: true,
        ducking: false,
        invulnerable: 0,
        stumble: 0
      },
      farmer: { gap: TUNING.farmerStartGap, state: 'running', animT: 0, x: 120 },
      distance: 0,
      speed: PLAYER.speed,
      score: 0,
      escapeBonus: 0,
      lives: LIVES,
      level: 1,
      stage: 1,
      elapsed: 0,
      obstacles: [],
      knives: [],
      pickups: [],
      particles: [],
      popups: [],
      shake: 0,
      flash: 0,
      spotted: false,
      puddleSlow: 0,
      finished: false
    };
    if (state === undefined) state = fresh;
    else Object.assign(state, fresh);
    spawnClock = 0.8;
    knifeClock = 7;
    lastStage = 1;
    return state;
  };

  const addPopup = (text, x, y, color = '#fffaf0') => {
    state.popups.push({ text, x, y, life: 1.2, color });
  };

  const addObstacle = kind => {
    const [width, height] = obstacleSize(kind);
    const item = {
      kind, x: FIELD.width + 30 + random.float(0, 120),
      y: groundY - height, width, height,
      near: false, hit: false
    };
    if (kind === KIND_LINE) item.y = groundY - 150;
    state.obstacles.push(item);
  };

  const addPickup = kind => {
    const isPie = kind === KIND_PIE;
    state.pickups.push({
      kind,
      x: FIELD.width + random.float(40, 180),
      y: isPie ? groundY - random.float(100, 170) : groundY - random.float(45, 145),
      width: isPie ? 34 : 28,
      height: isPie ? 26 : 32,
      bob: random.float(0, Math.PI * 2)
    });
  };

  const spawn = () => {
    const table = STAGES[state.stage - 1].spawns;
    const choice = random.pick(table);
    if (choice === 'corn') addPickup(KIND_CORN);
    else if (choice === 'pie') addPickup(KIND_PIE);
    else if (choice === 'knifeThrow') {
      // Farmer Jed throws from behind (left): the knife hovers at his
      // hands during the 0.6 s warning, then flies right at the turkey.
      state.knives.push({
        kind: KIND_KNIFE_THROWN, x: state.farmer.x + 40, y: groundY - 114,
        width: 22, height: 72, vx: 270, warning: 0.6, rotation: -0.4
      });
    } else if (choice === 'knifeFall') {
      state.knives.push({
        kind: KIND_KNIFE_FALL, x: FIELD.width + random.float(20, 180),
        y: -70, width: 22, height: 70, vy: 80,
        telegraph: 0.5, landed: false, rotation: 0
      });
    } else {
      addObstacle({
        hay: KIND_HAY,
        fence: KIND_FENCE,
        puddle: KIND_PUDDLE,
        line: KIND_LINE,
        oven: KIND_OVEN
      }[choice]);
    }
  };

  const hitPlayer = (item, eventFlags) => {
    if (state.player.invulnerable > 0 || state.player.stumble > 0) return eventFlags;
    state.player.invulnerable = PLAYER.invulnerable;
    state.player.stumble = TUNING.stumbleTime;
    state.lives--;
    state.farmer.gap -= TUNING.stumbleGap;
    state.shake = 10;
    state.flash = 0.22;
    addPopup('STUMBLE! -1 LIFE', state.player.x, state.player.y - 24, '#ffb4a8');
    return eventFlags | EVENT_HIT;
  };

  reset();

  const step = (dt = STEP, input = {}, harmless = false) => {
    if (!state || state.finished) return 0;
    const p = state.player;
    let events = 0;
    const direction = input.direction || 0;
    const jumping = !!input.jump;
    const ducking = !!input.duck;

    state.elapsed += dt;
    p.invulnerable = Math.max(0, p.invulnerable - dt);
    p.stumble = Math.max(0, p.stumble - dt);
    state.flash = Math.max(0, state.flash - dt);
    state.shake = Math.max(0, state.shake - dt * 20);
    state.farmer.animT += dt;

    const multiplier = state.puddleSlow > 0 ? TUNING.puddleMultiplier :
      direction > 0 ? TUNING.sprintMultiplier :
      direction < 0 ? TUNING.slowMultiplier : 1;
    state.puddleSlow = Math.max(0, state.puddleSlow - dt);
    state.speed = PLAYER.speed * multiplier;

    if (jumping && p.grounded && p.stumble <= 0) {
      p.vy = -PLAYER.jumpVelocity;
      p.grounded = false;
    }
    p.ducking = ducking && p.grounded;
    p.vy += PLAYER.gravity * dt;
    p.y += p.vy * dt;
    if (p.y >= groundY - PLAYER.height) {
      if (!p.grounded && p.vy > 250) state.particles.push({ x: p.x + 28, y: groundY, life: 0.35, kind: 'dust' });
      p.y = groundY - PLAYER.height;
      p.vy = 0;
      p.grounded = true;
    }

    state.distance += state.speed * dt / TUNING.pixelsPerMetre;
    if (!harmless) state.score += state.speed * dt / TUNING.pixelsPerMetre;
    state.level = Math.min(3, stageFor(state.distance));

    if (state.level !== lastStage) {
      state.stage = state.level;
      lastStage = state.level;
      if (!harmless) {
        state.score += TUNING.stageBonus;
        addPopup(`STAGE ${state.level}! +${TUNING.stageBonus}`, 520, 150, '#ffe08a');
        events |= EVENT_STAGE;
      }
    } else state.stage = state.level;

    spawnClock -= dt;
    if (spawnClock <= 0) {
      spawn();
      const tightening = Math.max(0.58, 1 - state.distance / 1800);
      spawnClock = STAGES[state.stage - 1].interval * tightening + random.float(0.15, 0.7);
    }

    knifeClock -= dt;
    if (state.stage >= 2 && knifeClock <= 0) {
      if (random.next() < (state.stage === 3 ? 0.72 : 0.45)) {
        state.knives.push({
          kind: KIND_KNIFE_FALL, x: FIELD.width + random.float(0, 260),
          y: -70, width: 22, height: 70, vy: 100,
          telegraph: 0.5, landed: false, rotation: 0
        });
      }
      knifeClock = TUNING.knifeThrowEvery + random.float(-2, 2);
    }

    const scroll = state.speed * dt;
    for (const item of state.obstacles) {
      item.x -= scroll;
      if (!harmless && !item.hit) {
        const body = {
          x: p.x + 8, y: p.y + (p.ducking ? 18 : 0),
          width: p.width - 16, height: p.height - (p.ducking ? 18 : 0)
        };
        if (overlaps(body, item)) {
          if (item.kind === KIND_LINE && p.ducking) {
            // ducking safely passes below the line
          } else if (item.kind === KIND_PUDDLE) {
            state.puddleSlow = TUNING.puddleTime;
            state.farmer.gap -= 6;
            item.hit = true;
            addPopup('SPLASH!', p.x, p.y - 20, '#bce7ed');
          } else {
            // A standing turkey clips the washing line; a jumping one
            // meets it at the apex. Only ducking clears it.
            item.hit = true;
            events = hitPlayer(item, events);
          }
        } else if (!item.near && item.x < p.x + p.width && item.x + item.width > p.x - 24) {
          item.near = true;
          if (!item.hit) {
            state.score += 5;
            addPopup('CLOSE! +5', p.x, p.y - 34, '#ffe08a');
            events |= EVENT_NEAR_MISS;
          }
        }
      }
    }

    for (const knife of state.knives) {
      if (knife.kind === KIND_KNIFE_THROWN) {
        // Thrown knives are projectiles, not world scenery: they do not
        // scroll with the ground. During the warning they hover at the
        // farmer's hands; then they fly right at the turkey.
        if (knife.warning > 0) knife.warning -= dt;
        else knife.x += 270 * dt;
      } else {
        knife.x -= scroll;
        knife.telegraph = Math.max(0, knife.telegraph - dt);
        knife.vy += 900 * dt;
        knife.y += knife.vy * dt;
        if (knife.y > groundY - knife.height) {
          knife.y = groundY - knife.height;
          knife.landed = true;
        }
      }
      // Thrown knives have no telegraph (undefined); falling knives do.
      // Without the undefined check a thrown knife could never collide.
      if (!harmless && !knife.hit && knife.warning <= 0 && (knife.telegraph === undefined || knife.telegraph <= 0)) {
        const body = {
          x: p.x + 8, y: p.y + (p.ducking ? 18 : 0),
          width: p.width - 16, height: p.height - (p.ducking ? 18 : 0)
        };
        if (overlaps(body, knife) && !(knife.kind === KIND_KNIFE_THROWN && p.ducking)) {
          knife.hit = true;
          events = hitPlayer(knife, events);
        } else if (!knife.near && knife.x < p.x + p.width && knife.x + knife.width > p.x - 24) {
          knife.near = true;
          state.score += 5;
          addPopup('CLOSE! +5', p.x, p.y - 34, '#ffe08a');
          events |= EVENT_NEAR_MISS;
        }
      }
    }

    for (const pickup of state.pickups) {
      pickup.x -= scroll;
      pickup.bob += dt * 4;
      if (!harmless && overlaps(p, pickup)) {
        pickup.taken = true;
        const points = pickup.kind === KIND_CORN ? TUNING.cornPoints : TUNING.piePoints;
        const gain = pickup.kind === KIND_CORN ? TUNING.cornGap : TUNING.pieGap;
        state.score += points;
        state.farmer.gap += gain;
        addPopup(`+${points}`, pickup.x, pickup.y - 14, '#ffe08a');
        events |= pickup.kind === KIND_CORN ? EVENT_CORN : EVENT_PIE;
      }
    }

    state.obstacles = state.obstacles.filter(item => item.x > -180);
    state.knives = state.knives.filter(item => item.x > -180 && item.x < FIELD.width + 200 && item.y < FIELD.height + 100);
    state.pickups = state.pickups.filter(item => !item.taken && item.x > -100);

    if (!harmless) {
      state.farmer.gap += direction > 0 ? TUNING.farmerSprintGain * dt :
        direction < 0 ? -TUNING.farmerSlowLoss * dt : 0;
      if (state.stage === 3) state.farmer.gap -= TUNING.farmerKitchenLoss * dt;
      state.farmer.gap = Math.min(100, state.farmer.gap);
      // The farmer's screen position follows the gap: 60 m behind puts
      // him at the left edge, under 15 m he is right on the turkey's tail.
      state.farmer.x = 300 - Math.min(240, Math.max(45, state.farmer.gap * 3));
      state.spotted = state.farmer.gap < 15;
      if (state.farmer.gap <= 0 || state.lives <= 0) {
        state.finished = true;
        state.farmer.state = 'caught';
        events |= EVENT_OVER;
      } else if (state.distance >= ESCAPE_DISTANCE) {
        state.finished = true;
        // Escape bonus: 100 per life left plus 5 per second under 3:00.
        state.escapeBonus = state.lives * 100 + Math.max(0, Math.floor(180 - state.elapsed)) * 5;
        state.score += state.escapeBonus;
        events |= EVENT_ESCAPED;
      }
    }

    for (const popup of state.popups) {
      popup.life -= dt;
      popup.y -= 24 * dt;
    }
    state.popups = state.popups.filter(popup => popup.life > 0);
    state.particles = state.particles.filter(particle => {
      particle.life -= dt;
      return particle.life > 0;
    });

    return events;
  };

  return { state, reset, step };
}
