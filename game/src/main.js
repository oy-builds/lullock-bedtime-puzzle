// main.js — Lullock's game loop and session state. One session is one
// slow rotating puzzle: turn the three rings, watch the room dim and the
// sound quiet as each one settles, then breathe three slow breaths and
// sleep. No score, no timer, no fail state.
//
// Screens: 'puzzle' (turning rings) -> 'breathing' (three slow breaths)
// -> 'goodnight' (the session's close, R to begin again).

import { VIEW, BREATH_IN_SECONDS, BREATH_OUT_SECONDS, BREATH_COUNT } from './config.js';
import { createRings, stepRings, allSettled, targetDusk } from './rings.js';
import { drawScene } from './render.js';
import { createAudio, startAudio, setQuietLevel, playSettleChime, toggleAudio } from './audio.js';
import { createInput, attachInput, stepInput } from './input.js';
import { parseShotQuery, applyShotPose } from './shots.js';

const canvas = document.getElementById('game');
const statusLine = document.getElementById('status');
canvas.width = VIEW.width;
canvas.height = VIEW.height;
const ctx = canvas.getContext('2d');

const state = {
  screen: 'puzzle',
  rings: createRings(),
  selected: 0,
  dusk: 0,
  audio: createAudio(),
  // The breathing cue's progress: which phase, how far through it, and
  // how many breaths are done.
  breath: { phase: 'in', phaseProgress: 0, breathIndex: 0 },
  frozen: false,
  shot: null,
  // Seconds since the session began, for the sky's gentle motion.
  time: 0,
};

const input = createInput();

function announce(text) {
  statusLine.textContent = text;
}

function beginBreathing() {
  state.screen = 'breathing';
  state.breath = { phase: 'in', phaseProgress: 0, breathIndex: 0 };
  announce('All three rings are settled. Time to breathe: breathe in, slowly.');
}

function restart() {
  state.screen = 'puzzle';
  state.rings = createRings();
  state.selected = 0;
  state.dusk = 0;
  state.breath = { phase: 'in', phaseProgress: 0, breathIndex: 0 };
  announce('Lullock begins again. Turn the rings, gently.');
}

attachInput(input, canvas, state, {
  onGesture: () => startAudio(state.audio),
  onToggleSound: () => {
    const on = toggleAudio(state.audio);
    announce(on ? 'Sound on.' : 'Sound off.');
  },
  onRestart: () => {
    if (state.screen === 'goodnight') restart();
  },
});

// A screenshot pose (?shot=...) jumps straight to a fixed frame of the
// session; normal play starts at the beginning.
const shot = parseShotQuery(window.location.search);
if (shot) applyShotPose(state, shot);

let lastTime = performance.now();

function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  if (!state.frozen) {
    state.time += dt;
    if (state.screen === 'puzzle') {
      stepInput(input, state, dt);
      const settled = stepRings(state.rings, dt);
      if (settled) {
        playSettleChime(state.audio, settled.def.settleNote);
        const count = state.rings.filter((r) => r.settled).length;
        announce(
          count === 3
            ? 'The last ring is settled. The room is dark and quiet now.'
            : `The ${settled.def.name.toLowerCase()} is settled. ${3 - count} ring${3 - count === 1 ? '' : 's'} to go.`,
        );
      }
      // The room darkens smoothly toward the level its settled rings call
      // for, never in a jump; the sound quiets along with it.
      const target = targetDusk(state.rings);
      state.dusk += (target - state.dusk) * Math.min(1, dt * 0.8);
      setQuietLevel(state.audio, state.dusk);
      if (allSettled(state.rings)) {
        // Let the last chime land before the breathing cue begins.
        setTimeout(beginBreathing, 1400);
        state.screen = 'settling';
      }
    } else if (state.screen === 'settling') {
      // A quiet pause between the last ring and the first breath.
      const target = targetDusk(state.rings);
      state.dusk += (target - state.dusk) * Math.min(1, dt * 0.8);
      setQuietLevel(state.audio, state.dusk);
    } else if (state.screen === 'breathing') {
      stepBreathing(dt);
    }
  }
  drawScene(ctx, state, state.time);
  requestAnimationFrame(frame);
}

// One breath is 4 s in and 6 s out; three breaths close the session.
function stepBreathing(dt) {
  const breath = state.breath;
  const length = breath.phase === 'in' ? BREATH_IN_SECONDS : BREATH_OUT_SECONDS;
  breath.phaseProgress += dt / length;
  if (breath.phaseProgress >= 1) {
    breath.phaseProgress = 0;
    if (breath.phase === 'in') {
      breath.phase = 'out';
      announce('Breathe out, slowly.');
    } else {
      breath.phase = 'in';
      breath.breathIndex += 1;
      if (breath.breathIndex >= BREATH_COUNT) {
        state.screen = 'goodnight';
        announce('Goodnight. The moon is settled. Sleep well.');
      } else {
        announce('Breathe in, slowly.');
      }
    }
  }
}

announce('Lullock. Turn the rings to settle the moon. No rush.');
requestAnimationFrame(frame);
