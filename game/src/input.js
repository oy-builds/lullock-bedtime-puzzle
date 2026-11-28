// input.js — mouse and keyboard for Lullock. Everything is slow on
// purpose: dragging a ring turns it at the speed of the hand, arrow keys
// turn the chosen ring at a gentle pace, and nothing in the game hurries
// the player. Keys: 1/2/3 choose a ring, Left/Right turn it, M toggles
// sound, R starts again after the goodnight screen.

import { CENTRE, KEY_TURN_SPEED } from './config.js';
import { turnRing } from './rings.js';

function angleOfPoint(x, y) {
  // The same convention as the rings: 0 is straight up, clockwise.
  return Math.atan2(x - CENTRE.x, CENTRE.y - y);
}

function ringAtDistance(x, y, rings) {
  const dist = Math.hypot(x - CENTRE.x, y - CENTRE.y);
  let best = null;
  let bestGap = Infinity;
  for (let i = 0; i < rings.length; i += 1) {
    const gap = Math.abs(dist - rings[i].def.radius);
    if (gap < bestGap) {
      bestGap = gap;
      best = i;
    }
  }
  // Only grab a ring when the pointer is near its track.
  return bestGap <= 34 ? best : null;
}

export function createInput() {
  return {
    keys: new Set(),
    dragging: null, // { ring, lastAngle } while a drag is in progress
  };
}

export function attachInput(input, canvas, state, hooks) {
  const toLocal = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  canvas.addEventListener('pointerdown', (event) => {
    hooks.onGesture();
    if (state.screen !== 'puzzle') return;
    const p = toLocal(event);
    const ringIndex = ringAtDistance(p.x, p.y, state.rings);
    if (ringIndex === null) return;
    state.selected = ringIndex;
    input.dragging = { ring: ringIndex, lastAngle: angleOfPoint(p.x, p.y) };
    canvas.setPointerCapture(event.pointerId);
  });

  canvas.addEventListener('pointermove', (event) => {
    if (!input.dragging || state.screen !== 'puzzle') return;
    const p = toLocal(event);
    const angle = angleOfPoint(p.x, p.y);
    let delta = angle - input.dragging.lastAngle;
    if (delta > Math.PI) delta -= Math.PI * 2;
    if (delta < -Math.PI) delta += Math.PI * 2;
    turnRing(state.rings[input.dragging.ring], delta);
    input.dragging.lastAngle = angle;
  });

  const endDrag = () => {
    input.dragging = null;
  };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  window.addEventListener('keydown', (event) => {
    if (event.repeat && event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    hooks.onGesture();
    if (event.key === 'm' || event.key === 'M') {
      hooks.onToggleSound();
      return;
    }
    if (event.key === 'r' || event.key === 'R') {
      hooks.onRestart();
      return;
    }
    if (state.screen !== 'puzzle') return;
    if (event.key === '1' || event.key === '2' || event.key === '3') {
      state.selected = Number(event.key) - 1;
      return;
    }
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      input.keys.add(event.key);
    }
  });

  window.addEventListener('keyup', (event) => {
    input.keys.delete(event.key);
  });
}

// Held arrow keys turn the chosen ring, a little at a time each frame.
export function stepInput(input, state, dt) {
  if (state.screen !== 'puzzle') return;
  const ring = state.rings[state.selected];
  if (input.keys.has('ArrowLeft')) turnRing(ring, -KEY_TURN_SPEED * dt);
  if (input.keys.has('ArrowRight')) turnRing(ring, KEY_TURN_SPEED * dt);
}
