// render.js — everything Lullock draws: the night sky, the sleepy moon, the
// three turning rings, and the closing breathing cue. All art is drawn in
// code (canvas paths and soft glows); there are no image files. The palette
// stays low-contrast and readable as `dusk` deepens: the drawing fades
// toward night instead of jumping there.

import { VIEW, CENTRE, PALETTE, RINGS } from './config.js';
import { ringError } from './rings.js';

function mix(a, b, t) {
  return Math.round(a + (b - a) * t);
}

function skyColour(dusk) {
  const top = [
    mix(PALETTE.skyTop[0], PALETTE.nightTop[0], dusk),
    mix(PALETTE.skyTop[1], PALETTE.nightTop[1], dusk),
    mix(PALETTE.skyTop[2], PALETTE.nightTop[2], dusk),
  ];
  const bottom = [
    mix(PALETTE.skyBottom[0], PALETTE.nightBottom[0], dusk),
    mix(PALETTE.skyBottom[1], PALETTE.nightBottom[1], dusk),
    mix(PALETTE.skyBottom[2], PALETTE.nightBottom[2], dusk),
  ];
  return { top: `rgb(${top[0]}, ${top[1]}, ${top[2]})`, bottom: `rgb(${bottom[0]}, ${bottom[1]}, ${bottom[2]})` };
}

// Fixed background stars, placed once by a tiny seeded shuffle so the sky
// never changes between frames. Their brightness fades as the room dims —
// the sky goes quiet, it never blinks out.
const SKY_STARS = (() => {
  let seed = 11;
  const next = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const stars = [];
  for (let i = 0; i < 90; i += 1) {
    stars.push({
      x: 30 + next() * (VIEW.width - 60),
      y: 24 + next() * (VIEW.height - 220),
      r: 0.8 + next() * 1.6,
      twinkle: next() * Math.PI * 2,
      depth: 0.35 + next() * 0.65,
    });
  }
  return stars;
})();

// Fireflies drift slowly across the lower sky; they are the only things
// that move without the player, and they move at a walk.
const FIREFLIES = (() => {
  let seed = 29;
  const next = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const flies = [];
  for (let i = 0; i < 14; i += 1) {
    flies.push({
      x: 60 + next() * (VIEW.width - 120),
      y: 560 + next() * 180,
      phase: next() * Math.PI * 2,
      speed: 0.12 + next() * 0.2,
      size: 1.6 + next() * 1.8,
    });
  }
  return flies;
})();

function pointOnRing(radius, angle) {
  // Angles are measured from straight up, clockwise, so 0 is the top.
  return {
    x: CENTRE.x + radius * Math.sin(angle),
    y: CENTRE.y - radius * Math.cos(angle),
  };
}

function drawStar(ctx, x, y, r, colour, glow) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = colour;
  ctx.shadowColor = colour;
  ctx.shadowBlur = glow;
  ctx.beginPath();
  for (let i = 0; i < 5; i += 1) {
    const outer = (i * 4 * Math.PI) / 5 - Math.PI / 2;
    const inner = outer + Math.PI / 5;
    ctx.lineTo(Math.cos(outer) * r, Math.sin(outer) * r);
    ctx.lineTo(Math.cos(inner) * r * 0.45, Math.sin(inner) * r * 0.45);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawLantern(ctx, x, y, r, colour, glow, settled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = colour;
  ctx.shadowColor = colour;
  ctx.shadowBlur = glow;
  // A little paper lantern: a rounded body, a cap, a tassel.
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 0.85, r, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(40, 26, 18, 0.55)';
  ctx.fillRect(-r * 0.5, -r * 1.15, r, r * 0.28);
  ctx.fillRect(-r * 0.08, r * 0.95, r * 0.16, r * 0.7);
  if (settled) {
    // A settled lantern glows a touch warmer, like a candle just lit.
    ctx.fillStyle = 'rgba(255, 240, 200, 0.9)';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.28, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawMoth(ctx, x, y, r, colour, glow, angle) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle + Math.PI);
  ctx.fillStyle = colour;
  ctx.shadowColor = colour;
  ctx.shadowBlur = glow;
  // Two soft wings and a small body, wings tilted up like a moth at rest.
  ctx.beginPath();
  ctx.ellipse(-r * 0.55, -r * 0.2, r * 0.75, r * 0.45, -0.5, 0, Math.PI * 2);
  ctx.ellipse(r * 0.55, -r * 0.2, r * 0.75, r * 0.45, 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(50, 40, 70, 0.6)';
  ctx.beginPath();
  ctx.ellipse(0, r * 0.15, r * 0.22, r * 0.55, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawMotif(ctx, kind, x, y, r, colour, glow, settled, angle) {
  if (kind === 'star') drawStar(ctx, x, y, r, colour, glow);
  else if (kind === 'lantern') drawLantern(ctx, x, y, r, colour, glow, settled);
  else drawMoth(ctx, x, y, r, colour, glow, angle);
}

function drawGuide(ctx, kind, x, y, r, colour) {
  ctx.save();
  ctx.strokeStyle = colour;
  ctx.lineWidth = 1.6;
  ctx.setLineDash([4, 6]);
  ctx.beginPath();
  if (kind === 'lantern') ctx.ellipse(x, y, r * 0.85, r, 0, 0, Math.PI * 2);
  else ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

// The sleepy moon at the centre: closed eyes, a small smile, cheeks that
// warm a little as each ring settles. Its face never changes expression —
// it is already half asleep and only gets sleepier.
function drawMoon(ctx, dusk, settled) {
  const r = 74;
  const glow = 26 * (1 - dusk * 0.55);
  ctx.save();
  const grad = ctx.createRadialGradient(CENTRE.x, CENTRE.y, r * 0.2, CENTRE.x, CENTRE.y, r * 1.5);
  grad.addColorStop(0, `rgba(242, 227, 187, ${0.55 * (1 - dusk * 0.5)})`);
  grad.addColorStop(1, 'rgba(242, 227, 187, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(CENTRE.x, CENTRE.y, r * 1.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowColor = PALETTE.moonFace;
  ctx.shadowBlur = glow;
  ctx.fillStyle = PALETTE.moonFace;
  ctx.beginPath();
  ctx.arc(CENTRE.x, CENTRE.y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  // Closed, curving eyes.
  ctx.strokeStyle = 'rgba(90, 70, 60, 0.75)';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(CENTRE.x + side * 26, CENTRE.y - 8, 13, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();
  }
  // A small, unbothered smile.
  ctx.beginPath();
  ctx.arc(CENTRE.x, CENTRE.y + 16, 16, Math.PI * 0.2, Math.PI * 0.8);
  ctx.stroke();
  // Cheeks, warmer with every settled ring.
  ctx.fillStyle = `rgba(232, 185, 138, ${0.35 + settled * 0.12})`;
  ctx.beginPath();
  ctx.arc(CENTRE.x - 40, CENTRE.y + 16, 10, 0, Math.PI * 2);
  ctx.arc(CENTRE.x + 40, CENTRE.y + 16, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawRing(ctx, ring, selected, dusk) {
  const { def } = ring;
  const glow = ring.settled ? 16 : 10;
  const dim = 1 - dusk * 0.35;
  // The track the ring turns on.
  ctx.save();
  ctx.strokeStyle = selected ? 'rgba(235, 228, 255, 0.55)' : PALETTE.ringTrack;
  ctx.lineWidth = selected ? 3 : 2;
  ctx.beginPath();
  ctx.arc(CENTRE.x, CENTRE.y, def.radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  // The faint dotted outlines each motif belongs on.
  for (let i = 0; i < def.targets.length; i += 1) {
    const p = pointOnRing(def.radius, def.targets[i]);
    drawGuide(ctx, def.kind, p.x, p.y, def.kind === 'star' ? 13 : 15, PALETTE.guide);
  }
  // The motifs themselves, riding the ring.
  const colour = def.kind === 'star' ? PALETTE.star : def.kind === 'lantern' ? PALETTE.lantern : PALETTE.moth;
  for (let i = 0; i < def.motifs.length; i += 1) {
    const angle = def.motifs[i] + ring.turn;
    const p = pointOnRing(def.radius, angle);
    const near = Math.abs(ringError(ring)) <= 0.2;
    ctx.save();
    ctx.globalAlpha = dim * (ring.settled ? 1 : near ? 1 : 0.92);
    drawMotif(ctx, def.kind, p.x, p.y, def.kind === 'star' ? 13 : 15, colour, glow, ring.settled, angle);
    ctx.restore();
  }
  // The ring's name, set beside its top, so the player always knows which
  // ring is which — and a small "settled" mark once it locks.
  const label = pointOnRing(def.radius, 0);
  ctx.save();
  ctx.fillStyle = PALETTE.textSoft;
  ctx.font = '500 15px Georgia, serif';
  ctx.textAlign = 'center';
  const name = ring.settled ? `${def.name} · settled` : def.name;
  ctx.fillText(name, label.x, label.y - 26);
  ctx.restore();
}

function drawFireflies(ctx, dusk, time) {
  ctx.save();
  for (const fly of FIREFLIES) {
    const x = fly.x + Math.sin(time * fly.speed + fly.phase) * 26;
    const y = fly.y + Math.cos(time * fly.speed * 0.7 + fly.phase) * 10;
    const pulse = 0.35 + 0.3 * Math.sin(time * 0.9 + fly.phase * 3);
    ctx.fillStyle = `rgba(255, 230, 150, ${(pulse * (1 - dusk * 0.5)).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(x, y, fly.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawSky(ctx, dusk, time) {
  const sky = skyColour(dusk);
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  grad.addColorStop(0, sky.top);
  grad.addColorStop(1, sky.bottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // A low hill the puzzle sits above, so the scene has a ground to rest on.
  ctx.fillStyle = `rgb(${mix(38, 14, dusk)}, ${mix(44, 16, dusk)}, ${mix(72, 30, dusk)})`;
  ctx.beginPath();
  ctx.moveTo(0, 700);
  ctx.quadraticCurveTo(320, 640, 640, 690);
  ctx.quadraticCurveTo(960, 740, 1280, 668);
  ctx.lineTo(1280, 800);
  ctx.lineTo(0, 800);
  ctx.closePath();
  ctx.fill();
  for (const star of SKY_STARS) {
    const twinkle = 0.55 + 0.45 * Math.sin(time * 0.5 + star.twinkle);
    ctx.fillStyle = `rgba(240, 238, 255, ${(star.depth * twinkle * (1 - dusk * 0.45)).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
    ctx.fill();
  }
  drawFireflies(ctx, dusk, time);
}

function drawHud(ctx, state) {
  const settled = state.rings.filter((r) => r.settled).length;
  ctx.save();
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.text;
  ctx.font = '600 34px Georgia, serif';
  ctx.fillText('Lullock', 44, 62);
  ctx.fillStyle = PALETTE.textSoft;
  ctx.font = 'italic 17px Georgia, serif';
  ctx.fillText('a bedtime puzzle · turn the rings, settle the moon', 46, 90);
  // Three small moons fill in as rings settle: the only progress shown,
  // and it is a picture, never a number.
  for (let i = 0; i < 3; i += 1) {
    const x = 1130 + i * 34;
    const y = 56;
    ctx.beginPath();
    ctx.arc(x, y, 11, 0, Math.PI * 2);
    if (i < settled) {
      ctx.fillStyle = PALETTE.moonFace;
      ctx.fill();
    } else {
      ctx.strokeStyle = PALETTE.textSoft;
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
  }
  ctx.fillStyle = PALETTE.textSoft;
  ctx.font = '15px Georgia, serif';
  ctx.textAlign = 'right';
  ctx.fillText(state.audio.enabled ? 'sound on · M to mute' : 'sound off · M for sound', 1236, 92);
  // The room's dusk, as one quiet line under the puzzle.
  const duskWords = ['The room is still lit.', 'The light is softening.', 'The room is growing dark.', 'Nearly asleep now.'];
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.textSoft;
  ctx.font = 'italic 18px Georgia, serif';
  ctx.fillText(duskWords[settled], CENTRE.x, 742);
  ctx.restore();
}

function drawHint(ctx, state) {
  const selected = state.rings[state.selected];
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.text;
  ctx.font = '18px Georgia, serif';
  const hint = selected.settled
    ? 'That ring is settled. Choose another ring with 1, 2 or 3 — or drag it.'
    : `Turn the ${selected.def.name.toLowerCase()} — drag the ring, or press ← → · 1 2 3 choose a ring · no rush`;
  ctx.fillText(hint, CENTRE.x, 712);
  ctx.restore();
}

// The closing breathing cue: one circle that grows as you breathe in and
// shrinks as you breathe out, with the words to follow and three small dots
// for the three breaths. Nothing else moves.
export function drawBreathing(ctx, breath) {
  const { phase, phaseProgress, breathIndex } = breath;
  // The circle grows from a resting 70 to a full 165 as you breathe in,
  // wide enough that "breathe in…" sits inside it with room to spare.
  const radius = phase === 'in'
    ? 70 + 95 * easeInOut(phaseProgress)
    : 165 - 95 * easeInOut(phaseProgress);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.text;
  ctx.font = '600 30px Georgia, serif';
  ctx.fillText('Time to breathe', CENTRE.x, 150);
  ctx.fillStyle = PALETTE.textSoft;
  ctx.font = 'italic 19px Georgia, serif';
  ctx.fillText('three slow breaths, then sleep', CENTRE.x, 182);
  // The breathing circle, with a soft halo.
  const halo = ctx.createRadialGradient(CENTRE.x, CENTRE.y, radius * 0.4, CENTRE.x, CENTRE.y, radius * 1.4);
  halo.addColorStop(0, 'rgba(178, 205, 235, 0.28)');
  halo.addColorStop(1, 'rgba(178, 205, 235, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(CENTRE.x, CENTRE.y, radius * 1.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.breathCircle;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(CENTRE.x, CENTRE.y, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(178, 205, 235, 0.16)';
  ctx.beginPath();
  ctx.arc(CENTRE.x, CENTRE.y, radius, 0, Math.PI * 2);
  ctx.fill();
  // The words, large enough to read at a glance when the picture is small.
  ctx.fillStyle = PALETTE.text;
  ctx.font = '600 40px Georgia, serif';
  ctx.fillText(phase === 'in' ? 'breathe in…' : 'breathe out…', CENTRE.x, CENTRE.y + 15);
  // Three dots: filled for each breath finished, the current one half-lit.
  for (let i = 0; i < 3; i += 1) {
    const x = CENTRE.x - 34 + i * 34;
    const y = CENTRE.y + 190;
    ctx.beginPath();
    ctx.arc(x, y, 9, 0, Math.PI * 2);
    if (i < breathIndex) {
      ctx.fillStyle = PALETTE.moonFace;
      ctx.fill();
    } else if (i === breathIndex) {
      ctx.fillStyle = 'rgba(242, 227, 187, 0.45)';
      ctx.fill();
    } else {
      ctx.strokeStyle = PALETTE.textSoft;
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawGoodnight(ctx) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.text;
  ctx.font = '600 46px Georgia, serif';
  ctx.fillText('Goodnight.', CENTRE.x, 330);
  ctx.fillStyle = PALETTE.textSoft;
  ctx.font = 'italic 21px Georgia, serif';
  ctx.fillText('The moon is settled. Sleep well.', CENTRE.x, 372);
  ctx.font = '17px Georgia, serif';
  ctx.fillText('Press R to begin again, whenever you like.', CENTRE.x, 420);
  // The moon, fully asleep now, small and warm in the dark.
  ctx.fillStyle = PALETTE.moonFace;
  ctx.beginPath();
  ctx.arc(CENTRE.x, 540, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(90, 70, 60, 0.75)';
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(CENTRE.x + side * 16, 532, 8, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(CENTRE.x, 548, 10, Math.PI * 0.2, Math.PI * 0.8);
  ctx.stroke();
  ctx.restore();
}

function easeInOut(t) {
  const clamped = Math.max(0, Math.min(1, t));
  return clamped * clamped * (3 - 2 * clamped);
}

// Draw one frame of the whole game. `state` carries the rings, the dusk,
// the screen ('puzzle' | 'breathing' | 'goodnight'), and the breathing
// progress; `time` is seconds since the page opened, for gentle motion.
export function drawScene(ctx, state, time) {
  const dusk = state.dusk;
  drawSky(ctx, dusk, time);
  if (state.screen === 'breathing') {
    drawBreathing(ctx, state.breath);
    return;
  }
  if (state.screen === 'goodnight') {
    drawGoodnight(ctx);
    return;
  }
  const settled = state.rings.filter((r) => r.settled).length;
  drawMoon(ctx, dusk, settled);
  // Outer rings first so the inner ones draw over them.
  for (let i = state.rings.length - 1; i >= 0; i -= 1) {
    drawRing(ctx, state.rings[i], i === state.selected, dusk);
  }
  drawHud(ctx, state);
  drawHint(ctx, state);
  // A last, even veil of night over everything: the dimming is one smooth
  // layer, so no element ever jumps darker on its own.
  if (dusk > 0) {
    ctx.fillStyle = `rgba(6, 8, 22, ${(dusk * 0.28).toFixed(3)})`;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }
}
