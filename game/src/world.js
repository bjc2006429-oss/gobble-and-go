// GOBBLE & GO — simulation core, rewritten from scratch.
// Pure rules, no drawing, no DOM: Giblet runs, Farmer Jed chases, the
// world scrolls left, and every notable moment is reported back as a bit
// flag so main.js can play the matching sound and switch screens.
import { FIELD, PLAYER, LIVES, ESCAPE_DISTANCE, STAGES, TUNING } from "./config.js";

// Entity kinds. The strings matter: shots.js and the sim harness compare
// against "line", "knife-fall" and "knife-thrown" directly, so these are
// the exact words the rest of the game expects to see.
export const KIND_HAY = "hay";
export const KIND_FENCE = "fence";
export const KIND_PUDDLE = "puddle";
export const KIND_LINE = "line";
export const KIND_OVEN = "oven";
export const KIND_KNIFE_FALL = "knife-fall";
export const KIND_KNIFE_THROWN = "knife-thrown";
export const KIND_CORN = "corn";
export const KIND_PIE = "pie";

// Event flags returned by step(). main.js tests them with &.
export const EVENT_HIT = 1;
export const EVENT_CORN = 2;
export const EVENT_PIE = 4;
export const EVENT_STAGE = 8;
export const EVENT_OVER = 16;
export const EVENT_ESCAPED = 32;
export const EVENT_NEAR_MISS = 64;

// The turkey never moves on screen; the world scrolls past it.
const RUNNER_X = 300;
// The farmer never falls further behind than this, so the chase stays tense.
const GAP_CEILING = 90;
// Escape bonus counts 5 points per second under three minutes.
const ESCAPE_TIME_LIMIT = 180;
// How tall the turkey is while sliding under the washing line.
const DUCK_HEIGHT = 32;

// Collision boxes per kind. The washing line's box is only its bar: a
// sliding turkey passes underneath it, a jumping one bumps into it.
const BOX = {
  hay: { w: 78, h: 52 },
  fence: { w: 46, h: 88 },
  puddle: { w: 96, h: 14 },
  line: { w: 116, h: 40 },
  oven: { w: 104, h: 112 },
  corn: { w: 34, h: 34 },
  pie: { w: 40, h: 30 },
};

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function boxesOverlap(a, b) {
  // A hit needs a real overlap, not a one-pixel graze: the turkey's feet
  // brushing a falling blade by a pixel is a near miss, not a stumble.
  const ox = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x);
  const oy = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y);
  return ox > 4 && oy > 4;
}

function freshState() {
  return {
    player: {
      x: RUNNER_X,
      y: FIELD.groundY - PLAYER.height,
      width: PLAYER.width,
      height: PLAYER.height,
      vy: 0,
      grounded: true,
      ducking: false,
      invulnerable: 0,
      stumble: 0,
      runPhase: 0,
    },
    farmer: { gap: TUNING.farmerStartGap, state: "chase", animT: 0 },
    distance: 0,
    speed: PLAYER.speed,
    score: 0,
    lives: LIVES,
    level: 1,
    stage: 0,
    elapsed: 0,
    obstacles: [],
    knives: [],
    pickups: [],
    particles: [],
    popups: [],
    shake: 0,
    flash: 0,
    spotted: false,
    bonus: 0,
    spawnTimer: 1.0,
    knifeTimer: 3.0,
    throwTimer: TUNING.knifeThrowEvery,
    puddleT: 0,
    dustTimer: 0,
  };
}

export function createWorld(random) {
  const state = freshState();

  function resetState() {
    const next = freshState();
    for (const key of Object.keys(next)) state[key] = next[key];
  }

  function stageFor(distance) {
    if (distance >= STAGES[2].from) return 2;
    if (distance >= STAGES[1].from) return 1;
    return 0;
  }

  function popup(text, x, y, color) {
    state.popups.push({ x, y, text, life: 1.1, maxLife: 1.1, color: color || "#fffaf0" });
    if (state.popups.length > 8) state.popups.shift();
  }

  function burst(x, y, color, count, spread) {
    for (let i = 0; i < count; i++) {
      state.particles.push({
        x,
        y,
        vx: random.float(-spread, spread),
        vy: random.float(-150, -30),
        life: random.float(0.4, 0.9),
        maxLife: 0.9,
        size: random.float(3, 7),
        color,
        kind: "feather",
      });
    }
    if (state.particles.length > 140) {
      state.particles.splice(0, state.particles.length - 140);
    }
  }

  function kickDust() {
    state.particles.push({
      x: state.player.x + random.float(0, 24),
      y: FIELD.groundY - 4,
      vx: random.float(-70, -15),
      vy: random.float(-45, -5),
      life: 0.5,
      maxLife: 0.5,
      size: random.float(4, 8),
      color: "#d9c49a",
      kind: "dust",
    });
  }

  function runSpeed(input) {
    let mult = 1;
    if (input.direction === 1) mult = TUNING.sprintMultiplier;
    else if (input.direction === -1) mult = TUNING.slowMultiplier;
    if (state.puddleT > 0) mult *= TUNING.puddleMultiplier;
    if (state.player.stumble > 0) mult *= 0.55;
    return PLAYER.speed * mult;
  }

  function movePlayer(dt, input) {
    const p = state.player;
    if (input.jump && p.grounded && p.stumble <= 0) {
      p.vy = -PLAYER.jumpVelocity;
      p.grounded = false;
    }
    if (!p.grounded) {
      p.vy += PLAYER.gravity * dt;
      p.y += p.vy * dt;
      if (p.y >= FIELD.groundY - p.height) {
        p.y = FIELD.groundY - p.height;
        p.vy = 0;
        p.grounded = true;
      }
    }
    // Ducking shortens the hitbox; standing restores it. It is applied
    // after the landing check, so a turkey that lands while holding
    // down is already sliding on the very step it touches down — a
    // one-step delay here used to get it caught by a thrown knife.
    // The feet stay planted while the height changes.
    const feet = p.y + p.height;
    const wantDuck = input.duck && p.grounded;
    p.ducking = wantDuck;
    p.height = wantDuck ? DUCK_HEIGHT : PLAYER.height;
    p.y = feet - p.height;
    p.runPhase += dt * (state.speed / 40);
  }

  function spawnEntity() {
    // The stage's spawn list also names knife kinds (knifeThrow,
    // knifeFall); those are spawned by knifeTick, not here. Only the
    // kinds with a collision box become obstacles or pickups.
    const table = STAGES[state.stage].spawns.filter((k) => k in BOX);
    const kind = random.pick(table);
    const x = FIELD.width + random.float(0, 140);
    if (kind === KIND_CORN || kind === KIND_PIE) {
      const high = random.next() < 0.45;
      const size = BOX[kind];
      state.pickups.push({
        kind,
        x,
        y: high ? FIELD.groundY - 150 : FIELD.groundY - size.h,
        width: size.w,
        height: size.h,
        bob: random.float(0, Math.PI * 2),
      });
      return;
    }
    const size = BOX[kind];
    // The washing line's collision box is its bar at head height; the
    // rest (posts, sheets) is drawn by the renderer around it.
    const y = kind === KIND_LINE ? FIELD.groundY - 80 : FIELD.groundY - size.h;
    state.obstacles.push({
      kind,
      x,
      y,
      width: size.w,
      height: size.h,
      scored: false,
      triggered: false,
    });
  }

  function spawnTick(dt) {
    state.spawnTimer -= dt;
    if (state.spawnTimer > 0) return;
    // Keep a minimum gap so two obstacles never form an impossible wall.
    // The gap is wider than the config's floor: at sprint speed a jump
    // carries the turkey 410 px, so the next obstacle must still be a
    // full jump-window away when it lands, or it lands on it.
    const minGap = Math.max(TUNING.obstacleGap, 400);
    let rightmost = -Infinity;
    for (const o of state.obstacles) rightmost = Math.max(rightmost, o.x);
    if (rightmost > FIELD.width - minGap) {
      state.spawnTimer = 0.12;
      return;
    }
    spawnEntity();
    state.spawnTimer = STAGES[state.stage].interval * random.float(0.85, 1.2);
  }

  function knifeTick(dt) {
    const stage = state.stage;
    // Falling knives: rare in the barnyard, common in the kitchen.
    state.knifeTimer -= dt;
    if (state.knifeTimer <= 0 && stage >= 1) {
      state.knives.push({
        kind: KIND_KNIFE_FALL,
        x: random.float(600, FIELD.width - 40),
        y: -90,
        width: 26,
        height: 62,
        vy: 900,
        vx: 0,
        landed: false,
        warning: 0,
        landT: 0,
        scored: false,
      });
      state.knifeTimer =
        stage === 2 ? random.float(1.8, 2.8) : random.float(3.5, 5.0);
    }
    // The farmer throws a knife every few seconds from stage 2 on.
    state.throwTimer -= dt;
    if (state.throwTimer <= 0 && stage >= 1) {
      state.knives.push({
        kind: KIND_KNIFE_THROWN,
        x: 46,
        y: FIELD.groundY - 66,
        width: 44,
        height: 16,
        vy: 0,
        vx: 720,
        landed: false,
        warning: TUNING.knifeWarning,
        landT: 0,
        scored: false,
      });
      state.throwTimer = TUNING.knifeThrowEvery * random.float(0.9, 1.15);
    }
  }

  function moveEntities(dt) {
    const scroll = state.speed * dt;
    for (const o of state.obstacles) o.x -= scroll;
    for (const p of state.pickups) {
      p.x -= scroll;
      p.bob += dt * 4;
    }
    for (const k of state.knives) {
      if (k.kind === KIND_KNIFE_FALL) {
        if (!k.landed) {
          // A falling knife rides the world left as it drops, so the
          // runner can shift its landing spot by changing pace.
          k.y += k.vy * dt;
          k.x -= scroll;
          if (k.y >= FIELD.groundY - k.height) {
            k.y = FIELD.groundY - k.height;
            k.landed = true;
            k.landT = 0.5;
          }
        } else {
          k.landT -= dt;
          k.x -= scroll;
        }
      } else if (k.warning > 0) {
        // Still in the farmer's hand: the "!" is showing, it has not flown yet.
        k.warning -= dt;
        if (k.warning < 0) k.warning = 0;
      } else {
        k.x += k.vx * dt;
      }
    }
    state.obstacles = state.obstacles.filter((o) => o.x + o.width > -80);
    state.pickups = state.pickups.filter((p) => p.x + p.width > -80);
    state.knives = state.knives.filter((k) => {
      if (k.kind === KIND_KNIFE_FALL) return k.landT > 0 || !k.landed;
      return k.x < FIELD.width + 80;
    });
  }

  function stumble(events) {
    const p = state.player;
    state.lives -= 1;
    p.invulnerable = PLAYER.invulnerable;
    p.stumble = TUNING.stumbleTime;
    state.farmer.gap = Math.max(0, state.farmer.gap - TUNING.stumbleGap);
    state.shake = 10;
    state.flash = 0.4;
    burst(p.x + p.width / 2, p.y + 10, "#e8a33c", 10, 160);
    popup("OUCH!", p.x + 10, p.y - 30, "#ffb4a2");
    return events | EVENT_HIT;
  }

  function collide(dt) {
    const p = state.player;
    let events = 0;
    if (p.invulnerable > 0) return events;
    for (const o of state.obstacles) {
      if (!boxesOverlap(p, o)) continue;
      if (o.kind === KIND_PUDDLE) {
        // A puddle only slows the turkey; it costs no life.
        if (!o.triggered && p.grounded) {
          o.triggered = true;
          state.puddleT = TUNING.puddleTime;
          state.farmer.gap = Math.max(0, state.farmer.gap - 6);
          popup("SPLASH!", p.x + 6, p.y - 26, "#a5d8ff");
        }
        continue;
      }
      // Anything else overlapping the turkey is a trip.
      events = stumble(events);
      return events;
    }
    for (const k of state.knives) {
      // A knife stuck in the ground is scenery now, not a threat.
      if (k.kind === KIND_KNIFE_FALL && k.landed) continue;
      if (k.kind === KIND_KNIFE_THROWN && k.warning > 0) continue;
      // A thrown knife flies at head height: a turkey that has left the
      // ground sails above the blade, so it only threatens a turkey
      // still on its feet — duck under it, or jump clean over it.
      if (k.kind === KIND_KNIFE_THROWN) {
        const feetClear = FIELD.groundY - (p.y + p.height);
        if (feetClear > 5) continue;
      }
      if (boxesOverlap(p, k)) {
        events = stumble(events);
        return events;
      }
    }
    return events;
  }

  function collect() {
    const p = state.player;
    let events = 0;
    for (let i = state.pickups.length - 1; i >= 0; i--) {
      const item = state.pickups[i];
      if (!boxesOverlap(p, item)) continue;
      state.pickups.splice(i, 1);
      if (item.kind === KIND_CORN) {
        state.bonus += TUNING.cornPoints;
        state.farmer.gap = Math.min(GAP_CEILING, state.farmer.gap + TUNING.cornGap);
        popup(`+${TUNING.cornPoints}`, item.x, item.y - 18, "#ffd166");
        burst(item.x + 17, item.y + 17, "#ffd166", 6, 90);
        events |= EVENT_CORN;
      } else {
        state.bonus += TUNING.piePoints;
        state.farmer.gap = Math.min(GAP_CEILING, state.farmer.gap + TUNING.pieGap);
        popup(`+${TUNING.piePoints}`, item.x, item.y - 18, "#ff9e7d");
        burst(item.x + 20, item.y + 15, "#ff9e7d", 8, 110);
        events |= EVENT_PIE;
      }
    }
    return events;
  }

  function nearMiss() {
    const p = state.player;
    let events = 0;
    for (const o of state.obstacles) {
      if (o.scored || o.kind === KIND_PUDDLE) continue;
      // Its trailing edge has just passed the turkey's front: if the
      // turkey was airborne over it or sliding under it, that was close.
      if (o.x + o.width < p.x) {
        o.scored = true;
        const dodged = !p.grounded || p.ducking;
        if (dodged) {
          state.bonus += 5;
          popup("CLOSE! +5", p.x + 4, p.y - 34, "#ffe066");
          events |= EVENT_NEAR_MISS;
        }
      }
    }
    for (const k of state.knives) {
      if (k.kind !== KIND_KNIFE_FALL || k.landed || k.scored) continue;
      if (k.y >= FIELD.groundY - k.height - 4) {
        k.scored = true;
        const centre = k.x + k.width / 2;
        const pCentre = p.x + p.width / 2;
        if (Math.abs(centre - pCentre) < 90) {
          state.bonus += 5;
          popup("CLOSE! +5", p.x + 4, p.y - 34, "#ffe066");
          events |= EVENT_NEAR_MISS;
        }
      }
    }
    return events;
  }

  function updateFarmer(dt, input) {
    const f = state.farmer;
    if (input.direction === 1) f.gap += TUNING.farmerSprintGain * dt;
    else if (input.direction === -1) f.gap -= TUNING.farmerSlowLoss * dt;
    if (state.stage === 2) f.gap -= TUNING.farmerKitchenLoss * dt;
    f.gap = clamp(f.gap, 0, GAP_CEILING);
    f.animT += dt;
    const throwing = state.knives.some(
      (k) => k.kind === KIND_KNIFE_THROWN && k.warning > 0,
    );
    f.state = throwing ? "throw" : f.gap < 15 ? "reach" : "chase";
    state.spotted = f.gap < 15;
  }

  function updateFx(dt) {
    const p = state.player;
    if (p.invulnerable > 0) p.invulnerable -= dt;
    if (p.stumble > 0) p.stumble -= dt;
    if (state.puddleT > 0) state.puddleT -= dt;
    if (state.shake > 0) state.shake = Math.max(0, state.shake - 30 * dt);
    if (state.flash > 0) state.flash = Math.max(0, state.flash - dt * 1.4);
    // Dust puffs at the turkey's feet while it runs on the ground.
    if (p.grounded && !p.ducking) {
      state.dustTimer -= dt;
      if (state.dustTimer <= 0) {
        kickDust();
        state.dustTimer = 0.14;
      }
    }
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const pt = state.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 260 * dt;
      pt.life -= dt;
      if (pt.life <= 0) state.particles.splice(i, 1);
    }
    for (let i = state.popups.length - 1; i >= 0; i--) {
      const pop = state.popups[i];
      pop.y -= 34 * dt;
      pop.life -= dt;
      if (pop.life <= 0) state.popups.splice(i, 1);
    }
  }

  function attractStep(dt) {
    // Title screen: the world scrolls, the turkey runs, nothing can
    // hurt it and nothing scores. The farmer keeps his distance.
    state.speed = PLAYER.speed;
    movePlayer(dt, { direction: 0, jump: false, duck: false });
    spawnTick(dt);
    moveEntities(dt);
    state.distance += (state.speed * dt) / TUNING.pixelsPerMetre;
    updateFx(dt);
    return 0;
  }

  function playStep(dt, input) {
    let events = 0;
    state.elapsed += dt;
    state.speed = runSpeed(input);
    movePlayer(dt, input);
    spawnTick(dt);
    knifeTick(dt);
    moveEntities(dt);
    state.distance += (state.speed * dt) / TUNING.pixelsPerMetre;
    events |= collide(dt);
    events |= collect();
    events |= nearMiss();
    updateFarmer(dt, input);
    // Stage changes pay a bonus and put up a banner.
    const nextStage = stageFor(state.distance);
    if (nextStage > state.stage) {
      state.stage = nextStage;
      state.level = nextStage + 1;
      state.bonus += TUNING.stageBonus;
      popup(`STAGE ${nextStage + 1}! +${TUNING.stageBonus}`, 560, 220, "#ffe066");
      events |= EVENT_STAGE;
    }
    updateFx(dt);
    state.score = Math.floor(state.distance) + state.bonus;
    // Caught: the farmer closed the gap, or the turkey is out of lives.
    if (state.farmer.gap <= 0 || state.lives <= 0) {
      state.score = Math.floor(state.distance) + state.bonus;
      return events | EVENT_OVER;
    }
    // Free: the forest gate.
    if (state.distance >= ESCAPE_DISTANCE) {
      const timeBonus = Math.max(0, ESCAPE_TIME_LIMIT - Math.floor(state.elapsed)) * 5;
      state.bonus += 100 * state.lives + timeBonus;
      state.score = Math.floor(state.distance) + state.bonus;
      burst(state.player.x + 32, state.player.y, "#e8a33c", 18, 200);
      return events | EVENT_ESCAPED;
    }
    return events;
  }

  return {
    state,
    reset() {
      resetState();
    },
    step(dt, input, harmless) {
      if (harmless) return attractStep(dt);
      return playStep(dt, input);
    },
  };
}
