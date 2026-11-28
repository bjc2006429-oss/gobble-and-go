// GOBBLE & GO — all drawing, rewritten from scratch.
// One job: turn a world state and a screen name into a finished frame.
// No rules live here; the simulation in world.js decides everything.
import { FIELD, PALETTE, FONT, STAGES, ESCAPE_DISTANCE } from "./config.js";

export const SCREEN_TITLE = "title";
export const SCREEN_PLAY = "play";
export const SCREEN_PAUSED = "paused";
export const SCREEN_OVER_CAUGHT = "over-caught";
export const SCREEN_OVER_ESCAPED = "escaped";

function rounded(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function dot(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext("2d");
  const W = FIELD.width;
  const H = FIELD.height;
  const GY = FIELD.groundY;

  // ---------- scenery ----------

  function sky(stage, t) {
    const grad = ctx.createLinearGradient(0, 0, 0, GY);
    if (stage === 2) {
      grad.addColorStop(0, "#f5ead6");
      grad.addColorStop(1, "#f7e8c8");
    } else if (stage === 1) {
      grad.addColorStop(0, "#e8823a");
      grad.addColorStop(0.6, "#f59e0b");
      grad.addColorStop(1, "#fbbf24");
    } else {
      grad.addColorStop(0, "#f59e0b");
      grad.addColorStop(0.55, "#fbbf24");
      grad.addColorStop(1, "#fff3d2");
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, GY + 2);
    // Sun, low and warm.
    ctx.fillStyle = stage === 2 ? "#f59e0b" : "#fff3d2";
    dot(ctx, W - 180, 110, 46, 46);
    ctx.fillStyle = "rgba(255,243,210,0.5)";
    dot(ctx, W - 180, 110, 62, 62);
    // Drifting clouds (outdoors only).
    if (stage < 2) {
      ctx.fillStyle = "rgba(255,250,240,0.9)";
      for (let i = 0; i < 4; i++) {
        const cx = ((i * 340 + t * (10 + i * 4)) % (W + 240)) - 120;
        const cy = 70 + i * 46;
        dot(ctx, cx, cy, 52, 20);
        dot(ctx, cx + 38, cy + 8, 40, 16);
        dot(ctx, cx - 40, cy + 10, 36, 14);
      }
    }
  }

  function farmBackdrop(t) {
    // Rolling hills.
    ctx.fillStyle = PALETTE.hill;
    ctx.beginPath();
    ctx.moveTo(0, GY - 40);
    ctx.quadraticCurveTo(320, GY - 150, 640, GY - 60);
    ctx.quadraticCurveTo(980, GY - 130, W, GY - 50);
    ctx.lineTo(W, GY);
    ctx.lineTo(0, GY);
    ctx.closePath();
    ctx.fill();
    // Red barn on the left.
    ctx.fillStyle = PALETTE.barn;
    ctx.fillRect(60, GY - 210, 210, 210);
    ctx.fillStyle = PALETTE.barnDark;
    ctx.beginPath();
    ctx.moveTo(40, GY - 210);
    ctx.lineTo(165, GY - 290);
    ctx.lineTo(290, GY - 210);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.cream;
    ctx.fillRect(140, GY - 150, 50, 90);
    ctx.strokeStyle = PALETTE.barnDark;
    ctx.lineWidth = 4;
    ctx.strokeRect(140, GY - 150, 50, 90);
    ctx.beginPath();
    ctx.moveTo(140, GY - 150);
    ctx.lineTo(190, GY - 60);
    ctx.moveTo(190, GY - 150);
    ctx.lineTo(140, GY - 60);
    ctx.stroke();
    // White fence posts marching to the horizon.
    ctx.fillStyle = "#fffaf0";
    for (let i = 0; i < 9; i++) {
      const fx = 330 + i * 100;
      ctx.fillRect(fx, GY - 64, 10, 64);
    }
    ctx.fillRect(330, GY - 58, 900, 8);
    ctx.fillRect(330, GY - 38, 900, 8);
  }

  function barnBackdrop(t) {
    // Big barn wall with timber beams and a round window.
    ctx.fillStyle = "#a34a2e";
    ctx.fillRect(0, 0, W, GY);
    ctx.fillStyle = "#8a3a22";
    for (let x = 0; x < W; x += 160) ctx.fillRect(x, 0, 14, GY);
    ctx.fillStyle = PALETTE.barnDark;
    ctx.fillRect(0, 120, W, 18);
    ctx.fillRect(0, 330, W, 18);
    dot(ctx, 980, 220, 74, 74);
    ctx.fillStyle = "#fbbf24";
    dot(ctx, 980, 220, 58, 58);
    ctx.strokeStyle = PALETTE.barnDark;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(980, 162);
    ctx.lineTo(980, 278);
    ctx.moveTo(922, 220);
    ctx.lineTo(1038, 220);
    ctx.stroke();
    // Chicken coop and wheelbarrow, small set dressing.
    ctx.fillStyle = "#7f2c24";
    ctx.fillRect(90, GY - 120, 130, 120);
    ctx.beginPath();
    ctx.moveTo(80, GY - 120);
    ctx.lineTo(155, GY - 175);
    ctx.lineTo(230, GY - 120);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#fff3d2";
    dot(ctx, 155, GY - 80, 16, 16);
    ctx.fillStyle = "#5b4a35";
    ctx.fillRect(1120, GY - 46, 90, 26);
    dot(ctx, 1140, GY - 14, 14, 14);
    dot(ctx, 1190, GY - 14, 14, 14);
  }

  function kitchenBackdrop(state) {
    // Cream tiles, wooden counter, a window on the dusk, hanging pots.
    ctx.fillStyle = PALETTE.kitchen;
    ctx.fillRect(0, 0, W, GY);
    ctx.strokeStyle = "rgba(120,90,60,0.25)";
    ctx.lineWidth = 2;
    for (let x = 0; x < W; x += 80) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, GY);
      ctx.stroke();
    }
    for (let y = 0; y < GY; y += 80) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }
    // Window with the dusk sky outside.
    ctx.fillStyle = "#7f2c24";
    ctx.fillRect(400, 90, 220, 200);
    ctx.fillStyle = "#f59e0b";
    ctx.fillRect(414, 104, 192, 172);
    ctx.fillStyle = "#fbbf24";
    dot(ctx, 560, 150, 30, 30);
    ctx.fillStyle = "#8b6b43";
    ctx.beginPath();
    ctx.moveTo(414, 276);
    ctx.lineTo(510, 180);
    ctx.lineTo(606, 276);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#7f2c24";
    ctx.fillRect(500, 104, 10, 172);
    ctx.fillRect(414, 184, 192, 10);
    // Hanging pots. The hooks run down from the ceiling (behind the HUD
    // bar in play mode) and the pots hang low enough to be fully seen.
    ctx.strokeStyle = "#5b4a35";
    ctx.lineWidth = 4;
    for (const px of [120, 210, 760, 850]) {
      ctx.beginPath();
      ctx.moveTo(px, 0);
      ctx.lineTo(px, 140);
      ctx.stroke();
      ctx.fillStyle = "#3a3a3a";
      dot(ctx, px, 165, 30, 22);
    }
    // Wall clock.
    ctx.fillStyle = "#fffaf0";
    dot(ctx, 1060, 150, 40, 40);
    ctx.strokeStyle = "#5b4a35";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(1060, 150, 40, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(1060, 150);
    ctx.lineTo(1060, 122);
    ctx.moveTo(1060, 150);
    ctx.lineTo(1080, 158);
    ctx.stroke();
    // The forest gate: a back door at the far right. It stands out once
    // the turkey is close (950 m), when freedom is in sight.
    const near = state.distance >= 950;
    ctx.fillStyle = near ? "#2f6b3a" : "#6b4a2f";
    ctx.fillRect(1150, GY - 260, 110, 260);
    ctx.fillStyle = near ? "#ffd166" : "#8a6b43";
    ctx.fillRect(1162, GY - 248, 86, 248);
    ctx.fillStyle = "#42734b";
    ctx.beginPath();
    ctx.moveTo(1205, GY - 240);
    ctx.lineTo(1180, GY - 170);
    ctx.lineTo(1230, GY - 170);
    ctx.closePath();
    ctx.fill();
    if (near) {
      ctx.fillStyle = "#241b16";
      ctx.font = "bold 20px " + FONT;
      ctx.textAlign = "center";
      ctx.fillText("FOREST", 1205, GY - 270);
    }
  }

  function ground(stage) {
    if (stage === 2) {
      // Wooden kitchen floor.
      ctx.fillStyle = "#8a6b43";
      ctx.fillRect(0, GY, W, H - GY);
      ctx.fillStyle = "#a08055";
      ctx.fillRect(0, GY, W, 10);
      ctx.strokeStyle = "rgba(60,40,20,0.4)";
      ctx.lineWidth = 2;
      for (let x = 0; x < W; x += 120) {
        ctx.beginPath();
        ctx.moveTo(x, GY + 10);
        ctx.lineTo(x, H);
        ctx.stroke();
      }
      return;
    }
    ctx.fillStyle = stage === 1 ? "#c08a3e" : PALETTE.field;
    ctx.fillRect(0, GY, W, H - GY);
    ctx.fillStyle = stage === 1 ? "#a3742f" : PALETTE.fieldDark;
    ctx.fillRect(0, GY, W, 12);
    ctx.strokeStyle = "rgba(90,60,20,0.35)";
    ctx.lineWidth = 2;
    for (let x = 40; x < W; x += 90) {
      ctx.beginPath();
      ctx.moveTo(x, GY + 22);
      ctx.lineTo(x + 30, GY + 52);
      ctx.stroke();
    }
  }

  // ---------- the turkey ----------

  function drawTurkey(p, t) {
    const squash = p.ducking ? 0.62 : 1;
    const air = !p.grounded;
    const blink = p.invulnerable > 0 && Math.floor(t * 12) % 2 === 0;
    ctx.save();
    if (blink) ctx.globalAlpha = 0.35;
    const bx = p.x;
    const by = p.y;
    const bw = p.width;
    const bh = p.height;
    const cx = bx + bw * 0.46;
    const cy = by + bh * 0.58;
    // Tail fan: three feathers fanning up behind the body.
    const tailCols = [PALETTE.tailRed, PALETTE.tailOrange, PALETTE.tailGold];
    for (let i = 0; i < 3; i++) {
      ctx.save();
      ctx.translate(bx + 12, cy - 6);
      ctx.rotate(-0.7 - i * 0.45);
      ctx.fillStyle = tailCols[i];
      dot(ctx, -26 - i * 4, 0, 22, 9);
      ctx.restore();
    }
    // Legs: running cycle on the ground, tucked in the air, bent sliding.
    ctx.strokeStyle = "#e8a33c";
    ctx.lineWidth = 5;
    ctx.lineCap = "round";
    const step = Math.sin(p.runPhase * 6) * 10;
    if (air) {
      ctx.beginPath();
      ctx.moveTo(cx - 8, by + bh - 8);
      ctx.lineTo(cx - 2, by + bh + 2);
      ctx.moveTo(cx + 10, by + bh - 8);
      ctx.lineTo(cx + 16, by + bh + 2);
      ctx.stroke();
    } else if (p.ducking) {
      ctx.beginPath();
      ctx.moveTo(cx - 10, by + bh - 6);
      ctx.lineTo(cx - 22, GY + 2);
      ctx.moveTo(cx + 8, by + bh - 6);
      ctx.lineTo(cx + 20, GY + 2);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(cx - 8, by + bh - 8);
      ctx.lineTo(cx - 8 + step, GY);
      ctx.moveTo(cx + 10, by + bh - 8);
      ctx.lineTo(cx + 10 - step, GY);
      ctx.stroke();
    }
    // Body: a brown egg, flatter while sliding.
    ctx.fillStyle = PALETTE.turkey;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, squash);
    dot(ctx, 0, 0, 30, 24);
    ctx.restore();
    // Wing.
    ctx.fillStyle = "#6e3f22";
    dot(ctx, cx - 4, cy + 2, 16, 10);
    // Head, beak, wattle, eye — the turkey faces right.
    const hx = bx + bw - 12;
    const hy = by + 12 * squash + 4;
    ctx.fillStyle = PALETTE.turkey;
    dot(ctx, hx, hy, 13, 13);
    ctx.fillStyle = "#f59e0b";
    ctx.beginPath();
    ctx.moveTo(hx + 8, hy - 2);
    ctx.lineTo(hx + 24, hy + 4);
    ctx.lineTo(hx + 8, hy + 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.tailRed;
    dot(ctx, hx + 10, hy + 12, 4, 7);
    ctx.fillStyle = "#fffaf0";
    dot(ctx, hx + 4, hy - 4, 4, 4);
    ctx.fillStyle = "#241b16";
    dot(ctx, hx + 5, hy - 4, 2, 2);
    ctx.restore();
  }

  // ---------- the farmer ----------

  function drawFarmer(f, t) {
    const gap = f.gap;
    const scale = 1 + (1 - Math.min(90, gap) / 90) * 0.7;
    const h = 112 * scale;
    const fx = 46;
    const feet = GY;
    const top = feet - h;
    const wobble = Math.sin(f.animT * 9) * 3;
    ctx.save();
    // Straw hat.
    ctx.fillStyle = PALETTE.straw;
    dot(ctx, fx + 4, top + 12, 26 * scale, 8 * scale);
    ctx.fillStyle = "#d9b45a";
    dot(ctx, fx + 4, top + 4, 14 * scale, 10 * scale);
    // Head and red bandana.
    ctx.fillStyle = "#e8b98a";
    dot(ctx, fx + 4, top + 26 * scale, 13 * scale, 13 * scale);
    ctx.fillStyle = PALETTE.red;
    ctx.fillRect(fx - 8, top + 34 * scale, 24 * scale, 7 * scale);
    // Blue overalls over a red shirt.
    ctx.fillStyle = PALETTE.red;
    ctx.fillRect(fx - 10, top + 42 * scale, 28 * scale, 26 * scale);
    ctx.fillStyle = PALETTE.farmerBlue;
    ctx.fillRect(fx - 12, top + 58 * scale, 32 * scale, h - 58 * scale);
    ctx.fillStyle = "#ffd166";
    ctx.fillRect(fx - 10, top + 58 * scale, 6 * scale, 16 * scale);
    ctx.fillRect(fx + 12, top + 58 * scale, 6 * scale, 16 * scale);
    // Legs, mid-run.
    ctx.strokeStyle = "#24344d";
    ctx.lineWidth = 7 * scale;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(fx - 4, feet - 22 * scale);
    ctx.lineTo(fx - 8 + wobble, feet);
    ctx.moveTo(fx + 12, feet - 22 * scale);
    ctx.lineTo(fx + 16 - wobble, feet);
    ctx.stroke();
    // Reaching arm when he is right behind the turkey.
    if (gap < 15) {
      ctx.strokeStyle = PALETTE.red;
      ctx.lineWidth = 7 * scale;
      ctx.beginPath();
      ctx.moveTo(fx + 14, top + 48 * scale);
      ctx.lineTo(fx + 44, top + 38 * scale);
      ctx.stroke();
      ctx.fillStyle = "#e8b98a";
      dot(ctx, fx + 46, top + 37 * scale, 7 * scale, 7 * scale);
    }
    // Warning above his head while he winds up a throw.
    if (f.state === "throw") {
      ctx.fillStyle = "#fbbf24";
      ctx.strokeStyle = "#241b16";
      ctx.lineWidth = 5;
      ctx.font = "bold 44px " + FONT;
      ctx.textAlign = "center";
      ctx.strokeText("!", fx + 4, top - 16);
      ctx.fillText("!", fx + 4, top - 16);
    }
    ctx.restore();
  }

  // ---------- obstacles, knives, pickups ----------

  function drawObstacle(o, t) {
    const x = o.x;
    if (o.kind === "hay") {
      ctx.fillStyle = "#d9a441";
      rounded(ctx, x, o.y, o.width, o.height, 12);
      ctx.fill();
      ctx.strokeStyle = "#a3742f";
      ctx.lineWidth = 3;
      for (let i = 1; i < 4; i++) {
        ctx.beginPath();
        ctx.moveTo(x + 6, o.y + (o.height / 4) * i);
        ctx.lineTo(x + o.width - 6, o.y + (o.height / 4) * i);
        ctx.stroke();
      }
    } else if (o.kind === "fence") {
      ctx.fillStyle = "#fffaf0";
      ctx.fillRect(x, o.y, 10, o.height);
      ctx.fillRect(x + o.width - 10, o.y, 10, o.height);
      ctx.fillRect(x, o.y + 14, o.width, 10);
      ctx.fillRect(x, o.y + 44, o.width, 10);
      ctx.strokeStyle = "#8a6b43";
      ctx.lineWidth = 2;
      ctx.strokeRect(x, o.y, 10, o.height);
      ctx.strokeRect(x + o.width - 10, o.y, 10, o.height);
    } else if (o.kind === "puddle") {
      ctx.fillStyle = "#5b9bd5";
      dot(ctx, x + o.width / 2, o.y + 7, o.width / 2, 8);
      ctx.fillStyle = "rgba(255,255,255,0.55)";
      dot(ctx, x + o.width / 2 - 14, o.y + 5, 16, 3);
    } else if (o.kind === "line") {
      // Posts, the bar, and sheets flapping in the wind.
      ctx.fillStyle = "#8a6b43";
      ctx.fillRect(x - 4, GY - 150, 8, 150);
      ctx.fillRect(x + o.width - 4, GY - 150, 8, 150);
      ctx.strokeStyle = "#3a2c1e";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x - 4, o.y + 8);
      ctx.lineTo(x + o.width + 4, o.y + 8);
      ctx.stroke();
      const flap = Math.sin(t * 5 + x) * 4;
      ctx.fillStyle = "#fffaf0";
      ctx.fillRect(x + 12, o.y + 10, 26, 52 + flap);
      ctx.fillStyle = "#fde68a";
      ctx.fillRect(x + 48, o.y + 10, 24, 46 - flap);
      ctx.fillStyle = "#fca5a5";
      ctx.fillRect(x + 80, o.y + 10, 22, 50 + flap * 0.5);
    } else if (o.kind === "oven") {
      // The big black oven, glowing hot.
      const glow = ctx.createRadialGradient(
        x + o.width / 2, o.y + o.height / 2, 10,
        x + o.width / 2, o.y + o.height / 2, 130,
      );
      glow.addColorStop(0, "rgba(249,115,22,0.55)");
      glow.addColorStop(1, "rgba(249,115,22,0)");
      ctx.fillStyle = glow;
      ctx.fillRect(x - 60, o.y - 60, o.width + 120, o.height + 120);
      ctx.fillStyle = PALETTE.oven;
      rounded(ctx, x, o.y, o.width, o.height, 10);
      ctx.fill();
      ctx.fillStyle = "#f97316";
      rounded(ctx, x + 16, o.y + 34, o.width - 32, o.height - 52, 8);
      ctx.fill();
      ctx.fillStyle = "#fde68a";
      dot(ctx, x + o.width / 2, o.y + o.height / 2 + 8, 20, 20);
      ctx.fillStyle = "#fffaf0";
      for (let i = 0; i < 3; i++) {
        dot(ctx, x + 24 + i * 24, o.y + 16, 6, 6);
      }
      ctx.fillStyle = "#ffb4a2";
      ctx.font = "bold 20px " + FONT;
      ctx.textAlign = "center";
      ctx.fillText("HOT!", x + o.width / 2, o.y - 12);
    }
  }

  function drawKnife(k) {
    if (k.kind === "knife-fall") {
      // Ground shadow telegraphs where it will land.
      if (!k.landed) {
        ctx.fillStyle = "rgba(0,0,0,0.28)";
        dot(ctx, k.x + k.width / 2, GY + 4, 26, 6);
      }
      ctx.fillStyle = "#cbd5e1";
      ctx.beginPath();
      ctx.moveTo(k.x, k.y + 18);
      ctx.lineTo(k.x + k.width / 2, k.y + k.height);
      ctx.lineTo(k.x + k.width, k.y + 18);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#3a2c1e";
      ctx.fillRect(k.x + 2, k.y, k.width - 4, 20);
      if (k.landed) {
        ctx.strokeStyle = "rgba(0,0,0,0.3)";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(k.x - 8, GY);
        ctx.lineTo(k.x + k.width + 8, GY);
        ctx.stroke();
      }
      return;
    }
    // Thrown knife, flying flat at head height.
    ctx.fillStyle = "#cbd5e1";
    ctx.beginPath();
    ctx.moveTo(k.x, k.y + k.height / 2);
    ctx.lineTo(k.x + 30, k.y);
    ctx.lineTo(k.x + 30, k.y + k.height);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#3a2c1e";
    ctx.fillRect(k.x + 30, k.y, 14, k.height);
  }

  function drawPickup(p) {
    const bob = Math.sin(p.bob) * 5;
    const y = p.y + bob;
    if (p.kind === "corn") {
      ctx.fillStyle = "#ffd166";
      dot(ctx, p.x + 17, y + 17, 12, 17);
      ctx.fillStyle = "#e8a33c";
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(p.x + 8, y + 8 + i * 10);
        ctx.lineTo(p.x + 26, y + 8 + i * 10);
        ctx.stroke();
      }
      ctx.fillStyle = "#42734b";
      ctx.beginPath();
      ctx.moveTo(p.x + 17, y + 30);
      ctx.lineTo(p.x + 4, y + 40);
      ctx.lineTo(p.x + 30, y + 40);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillStyle = "#e8a33c";
      ctx.beginPath();
      ctx.moveTo(p.x + 4, y + 26);
      ctx.lineTo(p.x + 36, y + 26);
      ctx.lineTo(p.x + 20, y + 2);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#c2410c";
      dot(ctx, p.x + 20, y + 18, 5, 4);
      ctx.fillStyle = "#fffaf0";
      dot(ctx, p.x + 20, y + 30, 16, 3);
    }
  }

  function drawParticles(state) {
    for (const pt of state.particles) {
      const a = Math.max(0, pt.life / pt.maxLife);
      ctx.globalAlpha = a;
      ctx.fillStyle = pt.color;
      if (pt.kind === "feather") {
        dot(ctx, pt.x, pt.y, pt.size, pt.size * 0.5);
      } else {
        dot(ctx, pt.x, pt.y, pt.size, pt.size);
      }
    }
    ctx.globalAlpha = 1;
  }

  function drawPopups(state) {
    ctx.textAlign = "center";
    ctx.font = "bold 22px " + FONT;
    for (const pop of state.popups) {
      const a = Math.max(0, pop.life / pop.maxLife);
      ctx.globalAlpha = a;
      ctx.strokeStyle = "rgba(36,27,22,0.8)";
      ctx.lineWidth = 4;
      ctx.strokeText(pop.text, pop.x, pop.y);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
    }
    ctx.globalAlpha = 1;
  }

  // ---------- HUD ----------

  function heart(x, y, s, filled) {
    ctx.beginPath();
    ctx.moveTo(x, y + s * 0.9);
    ctx.bezierCurveTo(x - s, y, x - s * 0.5, y - s, x, y - s * 0.35);
    ctx.bezierCurveTo(x + s * 0.5, y - s, x + s, y, x, y + s * 0.9);
    ctx.closePath();
    ctx.fillStyle = filled ? "#e11d48" : "rgba(255,255,255,0.25)";
    ctx.fill();
  }

  function drawHud(state, best) {
    ctx.fillStyle = "rgba(24,20,16,0.82)";
    ctx.fillRect(0, 0, W, 96);
    ctx.fillStyle = "rgba(255,250,240,0.16)";
    ctx.fillRect(0, 94, W, 2);
    // Left: score and farmer gap.
    ctx.textAlign = "left";
    ctx.fillStyle = "#fffaf0";
    ctx.font = "bold 28px " + FONT;
    ctx.fillText("SCORE " + Math.floor(state.score), 24, 40);
    ctx.font = "18px " + FONT;
    ctx.fillStyle = "#ffd166";
    ctx.fillText("FARMER " + Math.floor(state.farmer.gap) + "m", 24, 68);
    ctx.fillStyle = "rgba(255,250,240,0.65)";
    ctx.font = "16px " + FONT;
    ctx.fillText("BEST " + Math.floor(best.score || 0), 24, 88);
    // Centre: stage name and the escape progress bar.
    const stageName = STAGES[state.stage].name;
    ctx.textAlign = "center";
    ctx.fillStyle = "#fffaf0";
    ctx.font = "bold 22px " + FONT;
    ctx.fillText("STAGE " + state.level + "  " + stageName, 640, 34);
    const bx = 340;
    const bw = 600;
    const by = 52;
    ctx.fillStyle = "rgba(255,255,255,0.22)";
    rounded(ctx, bx, by, bw, 14, 7);
    ctx.fill();
    ctx.fillStyle = "#f59e0b";
    const fillW = Math.max(0, Math.min(1, state.distance / ESCAPE_DISTANCE)) * bw;
    if (fillW > 4) {
      rounded(ctx, bx, by, fillW, 14, 7);
      ctx.fill();
    }
    ctx.strokeStyle = "rgba(255,250,240,0.7)";
    ctx.lineWidth = 2;
    for (const tick of [0.35, 0.7]) {
      ctx.beginPath();
      ctx.moveTo(bx + bw * tick, by - 4);
      ctx.lineTo(bx + bw * tick, by + 18);
      ctx.stroke();
    }
    // Farmer marker trails the turkey marker.
    const fx = bx + Math.max(0, (state.distance - state.farmer.gap) / ESCAPE_DISTANCE) * bw;
    ctx.fillStyle = "#5b9bd5";
    dot(ctx, fx, by + 7, 7, 7);
    const tx = bx + Math.max(0, Math.min(1, state.distance / ESCAPE_DISTANCE)) * bw;
    ctx.fillStyle = "#fffaf0";
    ctx.beginPath();
    ctx.moveTo(tx, by - 12);
    ctx.lineTo(tx - 8, by - 24);
    ctx.lineTo(tx + 8, by - 24);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "rgba(255,250,240,0.85)";
    ctx.font = "16px " + FONT;
    ctx.fillText(
      Math.floor(state.distance) + " / " + ESCAPE_DISTANCE + " m",
      640,
      88,
    );
    // Right: lives as hearts.
    for (let i = 0; i < 3; i++) {
      heart(1150 + i * 40, 46, 13, i < state.lives);
    }
    // Spotted banner: the farmer is right behind the turkey.
    if (state.spotted) {
      const pulse = 0.65 + 0.35 * Math.sin(state.elapsed * 10);
      ctx.globalAlpha = pulse;
      ctx.fillStyle = "#c2410c";
      rounded(ctx, 440, 108, 400, 40, 8);
      ctx.fill();
      ctx.fillStyle = "#fffaf0";
      ctx.font = "bold 22px " + FONT;
      ctx.fillText("HE'S RIGHT BEHIND YOU!", 640, 136);
      ctx.globalAlpha = 1;
    }
  }

  // ---------- panels ----------

  function panel(x, y, w, h) {
    ctx.fillStyle = "rgba(24,20,16,0.88)";
    rounded(ctx, x, y, w, h, 18);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,209,102,0.8)";
    ctx.lineWidth = 3;
    rounded(ctx, x, y, w, h, 18);
    ctx.stroke();
  }

  function centre(text, y, font, color) {
    ctx.font = font;
    ctx.textAlign = "center";
    ctx.fillStyle = color;
    ctx.fillText(text, 640, y);
  }

  function drawTitle(state, best) {
    panel(340, 96, 600, 430);
    // A tiny vignette: Giblet and Jed facing off above the title.
    ctx.fillStyle = PALETTE.turkey;
    dot(ctx, 560, 150, 22, 18);
    ctx.fillStyle = PALETTE.tailOrange;
    dot(ctx, 540, 138, 12, 6);
    ctx.fillStyle = "#f59e0b";
    ctx.beginPath();
    ctx.moveTo(580, 146);
    ctx.lineTo(596, 152);
    ctx.lineTo(580, 158);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.farmerBlue;
    ctx.fillRect(690, 132, 34, 34);
    ctx.fillStyle = PALETTE.straw;
    dot(ctx, 707, 130, 24, 7);
    ctx.fillStyle = "#e8b98a";
    dot(ctx, 707, 122, 11, 11);
    centre("GOBBLE & GO", 230, "bold 64px " + FONT, "#ffd166");
    centre("The Great Thanksgiving Escape", 272, "bold 26px " + FONT, "#fffaf0");
    ctx.strokeStyle = "rgba(255,209,102,0.6)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(420, 296);
    ctx.lineTo(860, 296);
    ctx.stroke();
    centre("Run 1000 m to the forest gate. Outrun Farmer Jed.", 330, "20px " + FONT, "#fffaf0");
    centre("Jump: Up / W / Space / Click    Slide: Down / S", 362, "20px " + FONT, "#fffaf0");
    centre("Sprint: Right / D    Slow: Left / A    Pause: P    Mute: M", 394, "20px " + FONT, "#fffaf0");
    centre(
      "Best score " + Math.floor(best.score || 0) +
        "    Best distance " + Math.floor(best.distance || 0) + " m",
      436,
      "20px " + FONT,
      "#ffd166",
    );
    const blink = Math.floor(state.elapsed * 2) % 2 === 0;
    if (blink) centre("Press SPACE or click to start", 486, "bold 24px " + FONT, "#fffaf0");
  }

  function drawPaused() {
    ctx.fillStyle = "rgba(10,8,6,0.55)";
    ctx.fillRect(0, 0, W, H);
    panel(440, 250, 400, 170);
    centre("PAUSED", 320, "bold 44px " + FONT, "#ffd166");
    centre("Press P or Esc to resume", 372, "22px " + FONT, "#fffaf0");
  }

  function drawCaught(state, best) {
    panel(330, 120, 620, 470);
    // The farmer holds Giblet up by the legs; the oven glows behind.
    ctx.fillStyle = "rgba(249,115,22,0.35)";
    dot(ctx, 640, 220, 90, 60);
    ctx.fillStyle = PALETTE.farmerBlue;
    ctx.fillRect(612, 190, 56, 60);
    ctx.fillStyle = PALETTE.straw;
    dot(ctx, 640, 188, 34, 9);
    ctx.fillStyle = "#e8b98a";
    dot(ctx, 640, 176, 14, 14);
    ctx.strokeStyle = "#e8b98a";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(640, 250);
    ctx.lineTo(640, 286);
    ctx.stroke();
    ctx.fillStyle = PALETTE.turkey;
    dot(ctx, 640, 300, 20, 16);
    ctx.fillStyle = PALETTE.tailOrange;
    dot(ctx, 626, 288, 10, 5);
    centre("CAUGHT FOR DINNER", 400, "bold 52px " + FONT, "#ffb4a2");
    centre("Farmer Jed got you. The oven was already warm.", 440, "22px " + FONT, "#fffaf0");
    centre("SCORE " + Math.floor(state.score) + "    DISTANCE " + Math.floor(state.distance) + " m", 482, "bold 24px " + FONT, "#ffd166");
    centre("BEST " + Math.floor(best.score || 0), 514, "20px " + FONT, "#fffaf0");
    centre("Press SPACE or click to run again", 566, "bold 22px " + FONT, "#fffaf0");
  }

  function drawEscaped(state, best) {
    panel(330, 120, 620, 430);
    // The forest gate, autumn leaves falling, sun setting.
    ctx.fillStyle = "#2f6b3a";
    ctx.fillRect(590, 150, 100, 130);
    ctx.fillStyle = "#ffd166";
    ctx.fillRect(602, 162, 76, 118);
    ctx.fillStyle = "#42734b";
    ctx.beginPath();
    ctx.moveTo(640, 170);
    ctx.lineTo(614, 230);
    ctx.lineTo(666, 230);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#f59e0b";
    dot(ctx, 730, 170, 26, 26);
    for (const [lx, ly, lc] of [[560, 200, "#e8a33c"], [720, 240, "#c2410c"], [600, 260, "#d2691e"], [690, 190, "#e8a33c"]]) {
      ctx.fillStyle = lc;
      dot(ctx, lx, ly, 7, 4);
    }
    centre("ESCAPED! FREE AT LAST", 360, "bold 46px " + FONT, "#a7f3d0");
    centre("Giblet made it through the forest gate.", 400, "22px " + FONT, "#fffaf0");
    centre("SCORE " + Math.floor(state.score) + "    DISTANCE " + Math.floor(state.distance) + " m", 440, "bold 24px " + FONT, "#ffd166");
    centre("BEST " + Math.floor(best.score || 0), 472, "20px " + FONT, "#fffaf0");
    centre("Press SPACE or click to run again", 520, "bold 22px " + FONT, "#fffaf0");
  }

  // ---------- frame ----------

  function draw(state, screen, best) {
    const t = state.elapsed;
    ctx.save();
    if (state.shake > 0) {
      ctx.translate(Math.sin(t * 47) * state.shake * 0.5, Math.cos(t * 39) * state.shake * 0.4);
    }
    sky(state.stage, t);
    if (state.stage === 0) farmBackdrop(t);
    else if (state.stage === 1) barnBackdrop(t);
    else kitchenBackdrop(state);
    ground(state.stage);
    for (const p of state.pickups) drawPickup(p);
    for (const o of state.obstacles) drawObstacle(o, t);
    for (const k of state.knives) drawKnife(k);
    drawFarmer(state.farmer, t);
    drawTurkey(state.player, t);
    drawParticles(state);
    drawPopups(state);
    ctx.restore();
    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) drawHud(state, best || { score: 0, distance: 0 });
    if (screen === SCREEN_TITLE) drawTitle(state, best || { score: 0, distance: 0 });
    else if (screen === SCREEN_PAUSED) drawPaused();
    else if (screen === SCREEN_OVER_CAUGHT) drawCaught(state, best || { score: 0, distance: 0 });
    else if (screen === SCREEN_OVER_ESCAPED) drawEscaped(state, best || { score: 0, distance: 0 });
    if (state.flash > 0) {
      ctx.fillStyle = `rgba(194,65,12,${Math.min(0.45, state.flash)})`;
      ctx.fillRect(0, 0, W, H);
    }
  }

  return { draw };
}
