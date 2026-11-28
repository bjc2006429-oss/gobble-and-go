
import {
  FIELD, ESCAPE_DISTANCE, PALETTE, FONT, STAGES
} from "./config.js";

export const SCREEN_TITLE = "title";
export const SCREEN_PLAY = "play";
export const SCREEN_PAUSED = "paused";
export const SCREEN_OVER_CAUGHT = "caught";
export const SCREEN_OVER_ESCAPED = "escaped";

const TAU = Math.PI * 2;

function rect(ctx, x, y, w, h, fill, stroke = null, line = 1) {
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w, h);
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = line;
    ctx.strokeRect(x, y, w, h);
  }
}

function text(ctx, value, x, y, size = 20, color = "#fff", align = "left", weight = "700") {
  ctx.font = `${weight} ${size}px ${FONT || "Arial, sans-serif"}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillText(value, x, y);
}

function roundRect(ctx, x, y, w, h, r, fill, stroke = null) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

function cloud(ctx, x, y, s, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y + 10 * s, 18 * s, 0, TAU);
  ctx.arc(x + 23 * s, y, 25 * s, 0, TAU);
  ctx.arc(x + 53 * s, y + 10 * s, 19 * s, 0, TAU);
  ctx.rect(x - 18 * s, y + 10 * s, 90 * s, 25 * s);
  ctx.fill();
}

function turkey(ctx, x, y, duck, blink, run) {
  if (blink) return;
  ctx.save();
  ctx.translate(x, y);
  const bob = duck ? 4 : Math.sin(run * 0.25) * 2;
  ctx.translate(0, bob);

  ctx.fillStyle = "#d2691e";
  ctx.beginPath();
  ctx.moveTo(16, 35);
  ctx.bezierCurveTo(-14, 25, -16, -7, 5, -17);
  ctx.bezierCurveTo(16, -30, 31, -22, 35, -9);
  ctx.bezierCurveTo(44, -26, 61, -19, 61, -5);
  ctx.bezierCurveTo(72, -19, 87, -7, 78, 12);
  ctx.bezierCurveTo(70, 30, 43, 39, 16, 35);
  ctx.fill();

  ctx.fillStyle = "#e8a33c";
  ctx.beginPath();
  ctx.arc(31, 28, 27, 0, TAU);
  ctx.fill();
  ctx.fillStyle = "#8a5230";
  ctx.beginPath();
  ctx.ellipse(39, 22, 24, 30, 0, 0, TAU);
  ctx.fill();

  ctx.fillStyle = "#8a5230";
  ctx.beginPath();
  ctx.arc(55, -3, 18, 0, TAU);
  ctx.fill();
  ctx.fillStyle = "#f4c15d";
  ctx.beginPath();
  ctx.moveTo(68, -2);
  ctx.lineTo(87, 4);
  ctx.lineTo(68, 9);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#c2410c";
  ctx.beginPath();
  ctx.arc(64, 12, 7, 0, TAU);
  ctx.fill();

  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.arc(61, -8, 6, 0, TAU);
  ctx.fill();
  ctx.fillStyle = "#1f2937";
  ctx.beginPath();
  ctx.arc(63, -8, 3, 0, TAU);
  ctx.fill();

  ctx.strokeStyle = "#c2410c";
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  const leg = duck ? 8 : Math.sin(run * 0.35) * 10;
  ctx.beginPath();
  ctx.moveTo(30, 48); ctx.lineTo(27 + leg, 57); ctx.lineTo(19 + leg, 57);
  ctx.moveTo(48, 48); ctx.lineTo(51 - leg, 57); ctx.lineTo(59 - leg, 57);
  ctx.stroke();
  ctx.restore();
}

function farmer(ctx, x, y, reaching = false, anim = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = "#2f5d8a";
  ctx.fillRect(12, 18, 42, 45);
  ctx.fillStyle = "#e7b58a";
  ctx.beginPath(); ctx.arc(34, 10, 18, 0, TAU); ctx.fill();
  ctx.fillStyle = "#e7c46a";
  ctx.fillRect(7, -7, 55, 8);
  ctx.beginPath(); ctx.ellipse(34, -8, 25, 9, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = "#c2410c";
  ctx.fillRect(20, 16, 28, 6);
  ctx.strokeStyle = "#1f2937";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(17, 60); ctx.lineTo(11, 78);
  ctx.moveTo(48, 60); ctx.lineTo(56, 78);
  ctx.stroke();
  ctx.strokeStyle = "#e7b58a";
  ctx.lineWidth = 6;
  ctx.beginPath();
  if (reaching) {
    ctx.moveTo(14, 26); ctx.lineTo(-13, 15 + Math.sin(anim) * 4);
    ctx.moveTo(53, 27); ctx.lineTo(72, 13);
  } else {
    ctx.moveTo(14, 27); ctx.lineTo(1, 45);
    ctx.moveTo(53, 27); ctx.lineTo(67, 45);
  }
  ctx.stroke();
  ctx.restore();
}

function drawBarn(ctx, stage) {
  if (stage === 3) {
    // Kitchen wall: cream tiles, a dusk window, a wooden counter with
    // hanging pots, the big oven, and the back door to the forest.
    rect(ctx, 0, 90, FIELD.width, 530, "#f5ead6");
    for (let y = 120; y < 510; y += 90) {
      for (let x = 0; x < FIELD.width; x += 90) {
        ctx.strokeStyle = "rgba(120,75,40,.10)";
        ctx.strokeRect(x, y, 90, 90);
      }
    }
    // Window with the dusk sky (the farmyard the turkey is running from).
    rect(ctx, 430, 130, 220, 170, "#e8956b");
    ctx.fillStyle = "#f6c56c";
    ctx.beginPath(); ctx.arc(540, 250, 42, 0, TAU); ctx.fill();
    ctx.fillStyle = "#8b6b43";
    ctx.beginPath(); ctx.moveTo(430, 300); ctx.lineTo(540, 220); ctx.lineTo(650, 300); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#6b432a"; ctx.lineWidth = 8;
    ctx.strokeRect(430, 130, 220, 170);
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(540, 130); ctx.lineTo(540, 300); ctx.moveTo(430, 215); ctx.lineTo(650, 215); ctx.stroke();
    // The big oven, sitting on the counter: body, glowing door window,
    // handle bar and knobs.
    rect(ctx, 70, 210, 220, 290, "#26313a");
    rect(ctx, 70, 210, 220, 26, "#374151");
    ctx.fillStyle = "#f97316";
    ctx.beginPath(); ctx.ellipse(180, 400, 62, 46, 0, 0, TAU); ctx.fill();
    rect(ctx, 110, 340, 140, 120, "#111827");
    ctx.fillStyle = "#ff8c42";
    ctx.beginPath(); ctx.arc(180, 400, 26, 0, TAU); ctx.fill();
    ctx.strokeStyle = "#9aa3ad"; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(90, 260); ctx.lineTo(270, 260); ctx.stroke();
    ctx.fillStyle = "#d6dde3";
    [120, 160, 200].forEach(x => { ctx.beginPath(); ctx.arc(x, 226, 7, 0, TAU); ctx.fill(); });
    text(ctx, "HOT!", 180, 310, 20, "#ffb4a8", "center");
    // Wooden counter along the wall, with a pie and hanging pots.
    rect(ctx, 0, 500, FIELD.width, 120, "#8a5a33");
    rect(ctx, 0, 500, FIELD.width, 8, "#a9743f");
    ctx.fillStyle = "#d97735"; ctx.beginPath(); ctx.moveTo(700, 500); ctx.lineTo(760, 500); ctx.lineTo(745, 478); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#f5c16c"; ctx.beginPath(); ctx.arc(730, 488, 14, Math.PI, TAU); ctx.fill();
    ["#4a5568", "#374151"].forEach((c, i) => {
      ctx.fillStyle = c;
      ctx.beginPath(); ctx.ellipse(880 + i * 90, 462, 26, 20, 0, 0, TAU); ctx.fill();
      ctx.fillRect(880 + i * 90 - 32, 462, 64, 30);
    });
    // A wall clock between the window and the back door.
    ctx.fillStyle = "#fff7df";
    ctx.beginPath(); ctx.arc(840, 210, 34, 0, TAU); ctx.fill();
    ctx.strokeStyle = "#6b432a"; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(840, 210, 34, 0, TAU); ctx.stroke();
    ctx.strokeStyle = "#1f2937"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(840, 210); ctx.lineTo(840, 188); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(840, 210); ctx.lineTo(858, 218); ctx.stroke();
    // Back door to the forest, with trees outside.
    rect(ctx, 1030, 130, 160, 370, "#6b432a");
    rect(ctx, 1060, 160, 100, 340, "#f59e0b");
    ctx.fillStyle = "#42734b";
    ctx.beginPath(); ctx.moveTo(1085, 330); ctx.lineTo(1110, 260); ctx.lineTo(1135, 330); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(1075, 380); ctx.lineTo(1110, 300); ctx.lineTo(1145, 380); ctx.closePath(); ctx.fill();
    text(ctx, "FOREST", 1110, 185, 16, "#3b2418", "center");
    return;
  }
  rect(ctx, 0, 180, 300, 270, "#b3402e");
  ctx.fillStyle = "#71352b";
  ctx.beginPath(); ctx.moveTo(-20,180); ctx.lineTo(150,70); ctx.lineTo(330,180); ctx.closePath(); ctx.fill();
  rect(ctx, 116, 280, 72, 170, "#5b3029");
  rect(ctx, 40, 245, 58, 55, "#f8d58a");
  rect(ctx, 210, 245, 58, 55, "#f8d58a");
  ctx.strokeStyle = "#71352b"; ctx.lineWidth = 6;
  ctx.strokeRect(40,245,58,55); ctx.strokeRect(210,245,58,55);
  if (stage === 2) {
    rect(ctx, 820, 205, 190, 100, "#d49a55");
    for (let i = 0; i < 4; i++) {
      ctx.strokeStyle = "#754522"; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(840 + i * 44, 205); ctx.lineTo(840 + i * 44, 305); ctx.stroke();
    }
    text(ctx, "CHICKEN COOP", 915, 230, 16, "#3b2418", "center");
  }
}

function drawBackground(ctx, state) {
  const stage = state.stage || state.level || 1;
  let top = "#f59e0b", bottom = "#fef3c7";
  if (stage === 2) { top = "#c96543"; bottom = "#f6c56c"; }
  if (stage === 3) { top = "#ead8bd"; bottom = "#f5ead6"; }
  const g = ctx.createLinearGradient(0, 0, 0, FIELD.groundY);
  g.addColorStop(0, top); g.addColorStop(1, bottom);
  rect(ctx, 0, 0, FIELD.width, FIELD.groundY, g);

  const drift = (state.elapsed || 0) * 12;
  cloud(ctx, ((180 - drift) % 1500 + 1500) % 1500 - 100, 90, 1.1, "rgba(255,248,220,.72)");
  cloud(ctx, ((730 - drift * .55) % 1500 + 1500) % 1500 - 100, 145, .8, "rgba(255,248,220,.6)");

  if (stage !== 3) {
    ctx.fillStyle = stage === 2 ? "#8f7043" : "#8b743b";
    ctx.beginPath();
    ctx.moveTo(0, 400); ctx.quadraticCurveTo(240, 300, 480, 410);
    ctx.quadraticCurveTo(770, 290, 1280, 400);
    ctx.lineTo(1280, 620); ctx.lineTo(0,620); ctx.fill();
    drawBarn(ctx, stage);
  } else drawBarn(ctx, stage);

  rect(ctx, 0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY,
    stage === 3 ? "#a8754d" : "#d9a441");
  if (stage === 3) {
    // Wooden kitchen floor: plank lines.
    ctx.strokeStyle = "#6f4933";
    ctx.lineWidth = 2;
    for (let y = FIELD.groundY + 25; y < FIELD.height; y += 25) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(FIELD.width, y); ctx.stroke();
    }
    for (let x = 100; x < FIELD.width; x += 200) {
      ctx.beginPath(); ctx.moveTo(x, FIELD.groundY); ctx.lineTo(x, FIELD.height); ctx.stroke();
    }
  } else {
    ctx.strokeStyle = "#b17b2e";
    ctx.lineWidth = 3;
    const offset = -((state.distance || 0) * 40) % 80;
    for (let x = offset; x < FIELD.width; x += 80) {
      ctx.beginPath(); ctx.moveTo(x, 650); ctx.lineTo(x + 28, 635); ctx.stroke();
    }
  }
}

// Drawn INSIDE the collision box [o.x, o.y, o.width, o.height]: the
// world sets o.y to the box top, so the visual's bottom sits on the
// ground instead of floating above it.
function drawObstacle(ctx, o) {
  const x = o.x, y = o.y;
  if (o.kind === "hay") {
    roundRect(ctx, x + 2, y, 70, 48, 8, "#c88927", "#6d461d");
    ctx.strokeStyle = "#f2c35c"; ctx.lineWidth = 3;
    for (let i = 0; i < 4; i++) ctx.beginPath(), ctx.moveTo(x + 12 + i * 15, y + 6), ctx.lineTo(x + 20 + i * 15, y + 44), ctx.stroke();
  } else if (o.kind === "fence") {
    // 56 wide, 88 tall: posts at the edges, two rails across.
    ctx.fillStyle = "#754522";
    ctx.fillRect(x, y, 12, 88); ctx.fillRect(x + 44, y, 12, 88);
    ctx.fillRect(x, y + 18, 56, 10); ctx.fillRect(x, y + 55, 56, 10);
  } else if (o.kind === "puddle") {
    ctx.fillStyle = "#557b82"; ctx.beginPath(); ctx.ellipse(x + 46, y + 6, 42, 7, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = "#6f9aa0"; ctx.beginPath(); ctx.ellipse(x + 38, y + 5, 18, 4, 0, 0, TAU); ctx.fill();
  } else if (o.kind === "line") {
    // Wire at the box top (o.y), sheets hanging inside the box.
    ctx.strokeStyle = "#49352a"; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 116, y); ctx.stroke();
    rect(ctx, x + 18, y + 4, 35, 58, "#f7f0df");
    rect(ctx, x + 63, y + 4, 35, 58, "#d8e7df");
  } else if (o.kind === "oven") {
    roundRect(ctx, x, y, 110, 100, 8, "#1f2937", "#111827");
    ctx.fillStyle = "#f97316"; ctx.beginPath(); ctx.ellipse(x + 55, y + 80, 38, 15, 0, 0, TAU); ctx.fill();
    rect(ctx, x + 18, y + 38, 74, 48, "#111827");
    text(ctx, "HOT!", x + 55, y - 15, 18, "#c2410c", "center");
  }
}

function drawKnife(ctx, k) {
  // A falling knife points down (rotated 90 deg); a thrown knife flies
  // flat with a slight tilt. Its ground shadow is drawn by draw().
  ctx.save();
  if (k.kind === "knife-fall") {
    ctx.translate(k.x + 11, k.y + 10);
    ctx.rotate(Math.PI / 2);
  } else {
    ctx.translate(k.x, k.y);
    ctx.rotate(k.rotation || 0);
  }
  ctx.fillStyle = "#d6dde3";
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(32, 7); ctx.lineTo(0, 13); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#8b4b2f"; ctx.fillRect(-17, 1, 18, 11);
  ctx.restore();
}

function drawKnifeShadow(ctx, k) {
  if (k.kind !== "knife-fall" || k.landed) return;
  // The shadow grows as the knife nears the ground: the telegraph the
  // player reads to sidestep.
  const progress = Math.min(1, Math.max(0, (k.y + 70) / FIELD.groundY));
  ctx.fillStyle = `rgba(31,41,55,${0.12 + 0.25 * progress})`;
  ctx.beginPath();
  ctx.ellipse(k.x + 11, FIELD.groundY + 6, 10 + 14 * progress, 4 + 3 * progress, 0, 0, TAU);
  ctx.fill();
}

function drawPickup(ctx, p, t) {
  const y = p.y + Math.sin(t * 5 + p.x) * 5;
  ctx.save(); ctx.translate(p.x, y);
  if (p.kind === "pie") {
    ctx.fillStyle = "#d97735"; ctx.beginPath(); ctx.moveTo(-18, 10); ctx.lineTo(18,10); ctx.lineTo(13,-12); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#f5c16c"; ctx.beginPath(); ctx.arc(0, -2, 13, Math.PI, TAU); ctx.fill();
  } else {
    // A corn cob: golden ellipse with kernel dots and green husk leaves.
    ctx.save(); ctx.translate(p.x, y); ctx.rotate(-0.5);
    ctx.fillStyle = "#f5c542";
    ctx.beginPath(); ctx.ellipse(0, 0, 11, 17, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = "#d9a441";
    for (let r = -1; r <= 1; r++) for (let c = -1; c <= 1; c++) {
      ctx.beginPath(); ctx.arc(c * 5, r * 9, 1.6, 0, TAU); ctx.fill();
    }
    ctx.fillStyle = "#42734b";
    ctx.beginPath(); ctx.moveTo(-8, 14); ctx.lineTo(-16, 24); ctx.lineTo(-2, 18); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(8, 14); ctx.lineTo(16, 24); ctx.lineTo(2, 18); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

// A centred dark panel whose height fits its lines (the old fixed 540 px
// panel left ~200 px of empty dark space). `art` is an optional callback
// (cx, baseline) that draws figures at the panel's foot.
function panel(ctx, title, lines, accent = "#c2410c", art = null) {
  const contentH = 155 + lines.length * 38;
  const artH = art ? 90 : 0;
  const h = contentH + 45 + artH;
  const y = (FIELD.height - h) / 2;
  rect(ctx, 170, y, 940, h, "rgba(31,41,55,.94)");
  rect(ctx, 170, y, 940, 10, accent);
  text(ctx, title, 640, y + 70, 50, "#fff7df", "center", "900");
  lines.forEach((line, i) => text(ctx, line, 640, y + 155 + i * 38, i === 0 ? 23 : 19, "#fff7df", "center"));
  if (art) art(640, y + contentH + 30);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext("2d");
  canvas.width = FIELD.width;
  canvas.height = FIELD.height;

  function drawHud(state) {
    rect(ctx, 20, 16, 1240, 104, "rgba(17,24,39,.86)");
    text(ctx, `SCORE ${Math.floor(state.score || 0)}`, 42, 42, 22, "#fff", "left");
    const stageDef = STAGES[(state.stage || state.level || 1) - 1];
    text(ctx, `STAGE ${state.stage || state.level || 1}  ${(stageDef ? stageDef.name : "")}`, 640, 42, 20, "#ffe8ad", "center");
    const lives = "♥".repeat(Math.max(0, state.lives || 0)) + "♡".repeat(Math.max(0, 3 - (state.lives || 0)));
    text(ctx, lives, 1235, 42, 25, "#ff8770", "right");

    const bx = 300, by = 66, bw = 680;
    roundRect(ctx, bx, by, bw, 18, 9, "#374151");
    rect(ctx, bx + 2, by + 2, Math.max(0, Math.min(bw - 4, bw * (state.distance || 0) / ESCAPE_DISTANCE)), 14, "#e7a52f");
    [350, 700].forEach(m => {
      const x = bx + bw * m / ESCAPE_DISTANCE;
      rect(ctx, x - 2, by - 5, 4, 28, "#fff3c4");
    });
    ctx.fillStyle = "#fff7df";
    ctx.beginPath(); ctx.arc(bx + bw * Math.min(1, (state.distance || 0) / ESCAPE_DISTANCE), by + 9, 7, 0, TAU); ctx.fill();
    const farmerM = Math.max(0, (state.distance || 0) - (state.farmer?.gap || 0));
    ctx.fillStyle = "#5d8dbc";
    ctx.beginPath(); ctx.arc(bx + bw * farmerM / ESCAPE_DISTANCE, by + 9, 6, 0, TAU); ctx.fill();
    text(ctx, `${Math.floor(state.distance || 0)} / ${ESCAPE_DISTANCE} m`, 640, 98, 17, "#fff", "center");
    const gap = Math.max(0, Math.floor(state.farmer?.gap || 0));
    text(ctx, `FARMER ${gap}m`, 42, 96, 18, gap < 15 ? "#ff8b72" : "#fff", "left");
    if (state.spotted || gap < 15) text(ctx, "HE'S RIGHT BEHIND YOU!", 640, 145, 24, "#b42318", "center", "900");
  }

  function draw(state, screen, best = { score: 0, distance: 0 }) {
    ctx.clearRect(0, 0, FIELD.width, FIELD.height);
    // Screen shake on a stumble: a small deterministic offset so the
    // same seed still screenshots the same frame.
    const t = state.elapsed || 0;
    ctx.save();
    if (state.shake > 0) {
      ctx.translate(Math.sin(t * 127.1) * state.shake * 0.4, Math.cos(t * 149.7) * state.shake * 0.4);
    }
    drawBackground(ctx, state);

    // On the end screens only the backdrop shows behind the panel: the
    // in-world turkey/farmer would ghost through it as dark blobs.
    const showEntities = screen !== SCREEN_OVER_CAUGHT && screen !== SCREEN_OVER_ESCAPED;
    if (showEntities) {
      (state.obstacles || []).forEach(o => drawObstacle(ctx, o));
      (state.knives || []).forEach(k => drawKnifeShadow(ctx, k));
      (state.knives || []).forEach(k => drawKnife(ctx, k));
      (state.pickups || []).forEach(p => drawPickup(ctx, p, t));
      // The farmer's screen x comes from the world (it follows the gap):
      // far away he is at the left edge, close in he is on the tail.
      const near = (state.farmer?.gap || 60) < 15;
      const farmerX = state.farmer?.x ?? 120;
      farmer(ctx, farmerX, FIELD.groundY - 78, near, t);
      // "!" while the farmer is winding up a thrown knife.
      if ((state.knives || []).some(k => k.kind === "knife-thrown" && k.warning > 0)) {
        text(ctx, "!", farmerX + 34, FIELD.groundY - 120, 36, "#ff5a3c", "center", "900");
      }
      const p = state.player || { x: 300, y: FIELD.groundY - 56 };
      turkey(ctx, p.x || 300, p.y || FIELD.groundY - 56, p.ducking, (p.invulnerable > 0 && Math.floor(t * 14) % 2 === 0), t * 60);

      (state.popups || []).forEach(q => text(ctx, q.text || q.label || "", q.x, q.y, 18, q.color || "#fff", "center", "900"));
    }
    ctx.restore();

    // HUD only while playing (title and end screens have their panels).
    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) drawHud(state);

    if (screen === SCREEN_TITLE) {
      panel(ctx, "GOBBLE & GO", [
        "THE GREAT THANKSGIVING ESCAPE",
        "Giblet needs 1000 metres to reach the forest gate!",
        "← / A slow down     → / D sprint     ↑ / W / SPACE jump",
        "↓ / S duck     P / ESC pause     M mute",
        `BEST SCORE ${best.score || 0}     BEST DISTANCE ${best.distance || 0}m`,
        "PRESS SPACE OR CLICK TO START"
      ], "#d2691e", (cx, baseline) => {
        // The chase, in miniature: Giblet fleeing, Jed reaching.
        turkey(ctx, cx - 130, baseline, false, false, t * 60);
        farmer(ctx, cx + 10, baseline, true, t);
      });
    } else if (screen === SCREEN_PAUSED) {
      panel(ctx, "PAUSED", ["The gravy can wait.", "Press P, ESC, or SPACE to resume"], "#d9a441");
    } else if (screen === SCREEN_OVER_CAUGHT) {
      panel(ctx, "CAUGHT FOR DINNER", [
        "Farmer Jed got the last word.",
        `SCORE ${Math.floor(state.score || 0)}     DISTANCE ${Math.floor(state.distance || 0)}m`,
        `BEST SCORE ${best.score || 0}`,
        "PRESS SPACE OR CLICK TO RUN AGAIN"
      ], "#b3402e", (cx, baseline) => {
        farmer(ctx, cx - 80, baseline, true, t);
        turkey(ctx, cx + 5, baseline + 12, false, false, t);
      });
    } else if (screen === SCREEN_OVER_ESCAPED) {
      panel(ctx, "ESCAPED! FREE AT LAST", [
        "Giblet made it past the forest gate!",
        `SCORE ${Math.floor(state.score || 0)}     ESCAPE BONUS ${state.escapeBonus || 0}`,
        `BEST SCORE ${best.score || 0}`,
        "PRESS SPACE OR CLICK TO RUN AGAIN"
      ], "#658044", (cx, baseline) => {
        turkey(ctx, cx - 140, baseline, false, false, t);
        // The forest gate Giblet ran through (kept inside the art strip:
        // posts to baseline-25, roof peak at baseline-50, so it never
        // climbs into the text lines above).
        ctx.strokeStyle = "#5b3928"; ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.moveTo(cx + 30, baseline + 60); ctx.lineTo(cx + 30, baseline - 25);
        ctx.lineTo(cx + 150, baseline - 25); ctx.lineTo(cx + 150, baseline + 60);
        ctx.stroke();
        ctx.strokeStyle = "#8b5e34"; ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(cx + 30, baseline - 25); ctx.lineTo(cx + 90, baseline - 50); ctx.lineTo(cx + 150, baseline - 25);
        ctx.stroke();
      });
    }

    if (state.flash > 0) {
      ctx.fillStyle = `rgba(220,38,38,${Math.min(.35, state.flash * .3)})`;
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    }
  }

  return { draw };
}
