// Screenshot staging for ?shot=start|play|end (with &seed=N).
// Stages the PASSED world by playing the real rules forward with an
// autopilot, so each screenshot is a frame a real game actually reaches
// on that seed. start: 5 s of harmless attract mode (title). play:
// autopilot runs until the kitchen stage (720 m) or game over. end: a
// reckless autopilot that never jumps or ducks, so it is caught quickly.
// Node-safe: localStorage is touched only when it exists.
import { STEP, ESCAPE_DISTANCE } from "./config.js";
import { EVENT_OVER, EVENT_ESCAPED } from "./world.js";
import {
  SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER_CAUGHT, SCREEN_OVER_ESCAPED,
} from "./render.js";

const PLAY_TARGET_M = 720;
// Jump when an obstacle's leading edge is this close (px). The fence is
// 88 px tall and the jump apex is 140 px, so 120 px gives ~22 px of
// clearance at the fence with a frame or two to spare.
const JUMP_WINDOW = 120;
const DUCK_WINDOW = 150;
const KNIFE_DODGE_WINDOW = 110;

function readBest() {
  try {
    if (typeof localStorage === "undefined") return { score: 0, distance: 0 };
    const raw = localStorage.getItem("gobble-and-go.best");
    if (!raw) return { score: 0, distance: 0 };
    const parsed = JSON.parse(raw);
    return {
      score: Math.floor(parsed.score || 0),
      distance: Math.floor(parsed.distance || 0),
    };
  } catch (_) {
    return { score: 0, distance: 0 };
  }
}

// The autopilot: jump over ground obstacles, duck under the washing line,
// sidestep falling knives, sprint when the farmer is far, ease off when
// he is close. `reckless` never jumps or ducks (the end shot).
function autopilot(state, reckless) {
  const p = state.player;
  const px = p.x + p.width;
  let jump = false;
  let duck = false;
  let direction = 0;

  if (!reckless) {
    // Duck: ANY washing line approaching or overlapping us. The line is
    // 116 px wide, so the duck must be held until its trailing edge has
    // fully passed the turkey's left side — checking only the leading
    // edge drops the duck while the sheets are still over our head.
    for (const o of state.obstacles) {
      if (o.kind === "line" && o.x < px + DUCK_WINDOW && o.x + o.width > p.x - 10) duck = true;
    }
    // Jump: nearest non-line obstacle ahead of the turkey. An obstacle
    // whose right edge is already past the turkey's right edge is behind
    // us (e.g. the puddle we are standing in) and must not hide the
    // next threat.
    let near = null;
    for (const o of state.obstacles) {
      if (o.kind === "line") continue;
      if (o.x + o.width <= p.x + p.width) continue;
      if (near === null || o.x < near.x) near = o;
    }
    if (near) {
      const gapPx = near.x - px;
      if (gapPx < JUMP_WINDOW && gapPx > -10 && p.grounded) jump = true;
    }
    // Falling knife above us: step aside from its landing spot.
    for (const k of state.knives) {
      if (k.kind !== "knife-fall" || k.landed) continue;
      const kx = k.x + k.width / 2;
      const pcx = p.x + p.width / 2;
      if (Math.abs(kx - pcx) < KNIFE_DODGE_WINDOW && k.y < p.y - 60) {
        direction = kx > pcx ? -1 : 1;
      }
    }
    // Thrown knife at head height: duck under it.
    for (const k of state.knives) {
      if (k.kind === "knife-thrown" && k.warning <= 0) {
        const kx = k.x + k.width / 2;
        if (kx > p.x - 60 && kx < p.x + p.width + 200) duck = true;
      }
    }
    // No corn jump: hopping for a high cob in the dense kitchen stage
    // lands the turkey on an oven or under a falling knife. Corn on the
    // ground is collected by running through it; high corn is a bonus
    // for a human player, not worth the autopilot's life.
    // Sprint while the farmer is far away, ease off when he closes in.
    if (direction === 0) direction = state.farmer.gap > 35 ? 1 : 0;
  }
  return { direction, jump, duck };
}

export function stageShot(name, world) {
  world.reset();
  const best = readBest();
  if (name !== "play" && name !== "end" && name !== "escaped") {
    for (let i = 0; i < 5 * 60; i++) {
      world.step(STEP, { direction: 0, jump: false, duck: false }, true);
    }
    return { screen: SCREEN_TITLE, best };
  }
  const reckless = name === "end";
  const limit = reckless ? 60 * 120 : 60 * 300;
  let screen = SCREEN_PLAY;
  for (let i = 0; i < limit; i++) {
    const input = autopilot(world.state, reckless);
    const events = world.step(STEP, input, false);
    if (events & EVENT_OVER) { screen = SCREEN_OVER_CAUGHT; break; }
    if (events & EVENT_ESCAPED) { screen = SCREEN_OVER_ESCAPED; break; }
    if (!reckless && name === "play" && world.state.distance >= PLAY_TARGET_M) break;
  }
  // Play shot: keep stepping up to 4 s more and keep the densest frame
  // (most on-screen obstacles/knives/pickups, oven preferred) so the
  // screenshot shows the game at its busiest, not a gap between spawns.
  if (!reckless && name === "play" && screen === SCREEN_PLAY) {
    const scoreFrame = (s) => {
      let score = 0;
      for (const o of s.obstacles) if (o.x > -50 && o.x < 1280) score += o.kind === "oven" ? 4 : 3;
      for (const k of s.knives) if (k.x > -50 && k.x < 1280) score += 2;
      for (const p of s.pickups) if (p.x > -50 && p.x < 1280) score += 2;
      if (s.popups.length > 0) score += 1;
      return score;
    };
    let bestSnap = JSON.stringify(world.state);
    let bestScore = scoreFrame(world.state);
    for (let i = 0; i < 4 * 60; i++) {
      const input = autopilot(world.state, false);
      const events = world.step(STEP, input, false);
      if (events & (EVENT_OVER | EVENT_ESCAPED)) break;
      const score = scoreFrame(world.state);
      if (score > bestScore) {
        bestScore = score;
        bestSnap = JSON.stringify(world.state);
      }
    }
    Object.assign(world.state, JSON.parse(bestSnap));
  }
  return { screen, best };
}
