
import {
  STEP, BEST_KEY
} from "./config.js";
import { createRandom } from "./random.js";
import { createInput, ACTION_CONFIRM, ACTION_PAUSE, ACTION_MUTE } from "./input.js";
import { createWorld, EVENT_HIT, EVENT_CORN, EVENT_PIE, EVENT_STAGE, EVENT_OVER, EVENT_ESCAPED } from "./world.js";
import { createRenderer, SCREEN_TITLE, SCREEN_PLAY, SCREEN_PAUSED, SCREEN_OVER_CAUGHT, SCREEN_OVER_ESCAPED } from "./render.js";
import { createAudio } from "./audio.js";
import { stageShot } from "./shots.js";

const canvas = document.querySelector("#game");
const status = document.querySelector("#status");
const input = createInput(canvas);
const audio = createAudio();
const renderer = createRenderer(canvas);

const params = new URLSearchParams(location.search);
const seed = Number(params.get("seed") || 1);
const shot = params.get("shot");
const world = createWorld(createRandom(seed));

let screen = SCREEN_TITLE;
let best = { score: 0, distance: 0 };
let last = performance.now();
let accumulator = 0;
let shotReady = false;

try {
  best = JSON.parse(localStorage.getItem(BEST_KEY) || '{"score":0,"distance":0}');
} catch (_) {}

function fitCanvas() {
  const scale = Math.min(innerWidth / 1280, innerHeight / 720);
  canvas.style.width = `${1280 * scale}px`;
  canvas.style.height = `${720 * scale}px`;
}
addEventListener("resize", fitCanvas);
fitCanvas();

function saveBest() {
  const score = Math.floor(world.state.score || 0);
  const distance = Math.floor(world.state.distance || 0);
  best = {
    score: Math.max(best.score || 0, score),
    distance: Math.max(best.distance || 0, distance)
  };
  try { localStorage.setItem(BEST_KEY, JSON.stringify(best)); } catch (_) {}
}

function startRun() {
  world.reset();
  screen = SCREEN_PLAY;
  audio.ensure();
  audio.gobble();
  status.textContent = "Run started. Reach the forest gate!";
}

function confirm() {
  audio.ensure();
  if (screen === SCREEN_TITLE || screen === SCREEN_OVER_CAUGHT || screen === SCREEN_OVER_ESCAPED) {
    startRun();
  } else if (screen === SCREEN_PAUSED) {
    screen = SCREEN_PLAY;
  }
}

function handleEvents(events) {
  if (events & EVENT_HIT) audio.stumble();
  if (events & EVENT_CORN) audio.corn();
  if (events & EVENT_PIE) audio.pie();
  if (events & EVENT_STAGE) audio.stageUp();
  if (events & EVENT_OVER) {
    saveBest();
    screen = SCREEN_OVER_CAUGHT;
    audio.caught();
  }
  if (events & EVENT_ESCAPED) {
    saveBest();
    screen = SCREEN_OVER_ESCAPED;
    audio.escaped();
  }
}

function tick() {
  const actions = input.takeActions();
  if (actions & ACTION_MUTE) {
    audio.setMuted(!audio.muted);
    status.textContent = audio.muted ? "Sound muted" : "Sound on";
  }
  if (actions & ACTION_CONFIRM) confirm();
  if (actions & ACTION_PAUSE && (screen === SCREEN_PLAY || screen === SCREEN_PAUSED)) {
    screen = screen === SCREEN_PLAY ? SCREEN_PAUSED : SCREEN_PLAY;
  }

  const direction = input.direction();
  const jump = input.jumpPressed();
  const duck = input.duckHeld();

  if (screen === SCREEN_TITLE) {
    world.step(STEP, { direction: 0, jump: false, duck: false }, true);
  } else if (screen === SCREEN_PLAY) {
    handleEvents(world.step(STEP, { direction, jump, duck }, false));
  }
}

function frame(now) {
  const elapsed = Math.min(.1, (now - last) / 1000);
  last = now;
  accumulator += elapsed;
  // In shot mode the world is already staged: paint it, do not play on.
  if (!shot) {
    while (accumulator >= STEP) {
      tick();
      accumulator -= STEP;
    }
  } else {
    accumulator = 0;
  }
  renderer.draw(world.state, screen, best);
  if (shot) {
    painted += 1;
    if (painted >= 2 && !window.__shotReady) window.__shotReady = true;
  }
  requestAnimationFrame(frame);
}

canvas.addEventListener("pointerdown", () => {
  audio.ensure();
  if (screen === SCREEN_TITLE || screen === SCREEN_OVER_CAUGHT || screen === SCREEN_OVER_ESCAPED) {
    confirm();
  }
});

let painted = 0;
if (shot) {
  const staged = stageShot(shot, world);
  screen = staged.screen;
  best = staged.best;
} else {
  window.__shotReady = true;
}

requestAnimationFrame(frame);
