// shots.js — deterministic screenshot poses. The game reads
// ?shot=start | ?shot=play | ?shot=dimmed | ?shot=breathing and jumps
// straight into a fixed frame of that state, so the screenshots are real
// renders of the game's own code: the puzzle near its start (brighter),
// one ring settled and mid-puzzle, two rings settled with the room dimmed,
// and the closing breathing cue. Posed shots are frozen: the game renders
// one fixed frame instead of running on.

import { BREATH_IN_SECONDS } from './config.js';
import { alignedTurn } from './rings.js';

export function parseShotQuery(search) {
  const q = new URLSearchParams(search);
  const shot = q.get('shot');
  if (!shot) return null;
  return shot;
}

// Drive the state into the requested pose. Called once at boot, before the
// first frame. `dusk` follows the settled rings, exactly as in real play.
export function applyShotPose(state, shot) {
  state.frozen = true;
  state.shot = shot;
  if (shot === 'start') {
    // The opening: nothing settled, the room still lit, the star ring
    // turned a little way toward its first alignment.
    state.screen = 'puzzle';
    state.rings[0].turn += 0.3;
    state.dusk = 0;
    return;
  }
  if (shot === 'play') {
    // Mid-puzzle: the star ring settled (one moon filled in), the lantern
    // ring turned most of the way, the moth ring untouched.
    state.screen = 'puzzle';
    settleRingForShot(state.rings[0]);
    state.rings[1].turn = alignedTurn(state.rings[1]) + 0.42;
    state.selected = 1; // the lantern ring is the one being turned now
    state.dusk = 1 / 3;
    return;
  }
  if (shot === 'dimmed') {
    // Late in the session: two rings settled, the room dark and quiet,
    // the last ring a breath away from settling.
    state.screen = 'puzzle';
    settleRingForShot(state.rings[0]);
    settleRingForShot(state.rings[1]);
    state.rings[2].turn = alignedTurn(state.rings[2]) + 0.12;
    state.selected = 2;
    state.dusk = 2 / 3;
    return;
  }
  if (shot === 'breathing') {
    // The closing cue: all three rings settled, the room at its darkest,
    // the first breath half-way in so the circle is wide and the words
    // "breathe in…" are on screen.
    state.screen = 'breathing';
    for (const ring of state.rings) settleRingForShot(ring);
    state.dusk = 1;
    state.breath = { phase: 'in', phaseProgress: 0.55, breathIndex: 0 };
    return;
  }
  // An unknown ?shot= is just the start.
  state.screen = 'puzzle';
  state.dusk = 0;
}

function settleRingForShot(ring) {
  ring.turn = alignedTurn(ring);
  ring.settled = true;
  ring.settleEase = 1;
}
