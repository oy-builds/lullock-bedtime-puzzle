// rings.js — the puzzle's state: three rings, their turning, and settling.
//
// A ring is a rotation offset plus a settled flag. The player turns a ring
// by dragging it or with the arrow keys; when every motif sits within
// SETTLE_TOLERANCE of its target outline the ring settles: it locks, eases
// to exact alignment, and the room grows one step darker and quieter.
// There is no wrong move and no way to lose a ring once it has settled.

import { RINGS, SETTLE_TOLERANCE, SNAP_TOLERANCE, DRAG_SNAP_SPEED, DUSK_PER_RING } from './config.js';

function wrapAngle(angle) {
  const twoPi = Math.PI * 2;
  let a = angle % twoPi;
  if (a > Math.PI) a -= twoPi;
  if (a < -Math.PI) a += twoPi;
  return a;
}

// The smallest signed turn that brings `from` to `to`, in (-PI, PI].
export function angleDistance(from, to) {
  return wrapAngle(to - from);
}

export function createRings() {
  return RINGS.map((def) => ({
    def,
    turn: def.startTurn,
    settled: false,
    // 0 while turning, rising to 1 as the ring eases into its settled pose.
    settleEase: 0,
  }));
}

// The ring's current alignment error: the worst motif's distance to its
// target, in radians. Zero means perfectly settled.
export function ringError(ring) {
  let worst = 0;
  for (let i = 0; i < ring.def.motifs.length; i += 1) {
    const err = Math.abs(angleDistance(ring.def.motifs[i] + ring.turn, ring.def.targets[i]));
    if (err > worst) worst = err;
  }
  return worst;
}

// The exact turn that would align every motif at once (all three share the
// same offset, so any one motif gives the same answer).
export function alignedTurn(ring) {
  return wrapAngle(ring.def.targets[0] - ring.def.motifs[0]);
}

export function settledCount(rings) {
  return rings.filter((r) => r.settled).length;
}

export function allSettled(rings) {
  return rings.every((r) => r.settled);
}

// How dark and quiet the room is: one third per settled ring, eased
// smoothly toward that value so the light never jumps.
export function targetDusk(rings) {
  return settledCount(rings) * DUSK_PER_RING;
}

// Advance the rings by `dt` seconds. Returns the ring that settled on this
// step, or null. A ring near its target eases itself the last little way;
// a ring inside tolerance locks in place.
export function stepRings(rings, dt) {
  for (const ring of rings) {
    if (ring.settled) {
      ring.settleEase = Math.min(1, ring.settleEase + dt * 1.2);
      continue;
    }
    const err = ringError(ring);
    if (err <= SETTLE_TOLERANCE) {
      ring.settled = true;
      ring.turn = alignedTurn(ring);
      ring.settleEase = 0;
      return ring;
    }
    if (err <= SNAP_TOLERANCE) {
      const target = alignedTurn(ring);
      ring.turn += angleDistance(ring.turn, target) * Math.min(1, DRAG_SNAP_SPEED * dt);
    }
  }
  return null;
}

// Turn one ring by `delta` radians (dragging or keys). Settled rings do not
// move; a ring that was almost settled but is pulled away stays unsettled.
export function turnRing(ring, delta) {
  if (ring.settled) return;
  ring.turn = wrapAngle(ring.turn + delta);
}
