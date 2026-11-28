// audio.js — Lullock's sound, generated in code with WebAudio: no files,
// no network. A low, slow pad hums underneath everything, and each ring
// that settles answers with one soft chime. The master volume follows the
// room's dusk: as the scene dims, the sound quiets with it, smoothly.
//
// Sound starts only after the player's first gesture (browsers require it)
// and stays off until then. M toggles it. It is quiet by design.

import { VOLUME_START, VOLUME_END } from './config.js';

export function createAudio() {
  return {
    context: null,
    master: null,
    padOscillators: [],
    enabled: true,
    started: false,
    // The volume the pad is easing toward; set from the room's dusk.
    targetVolume: VOLUME_START,
  };
}

// Build the audio graph on the first user gesture. Two detuned low sines
// make the pad; a slow tremolo keeps it breathing instead of flat.
export function startAudio(audio) {
  if (audio.started || !audio.enabled) return;
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    const ctx = new AudioContext();
    const master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);
    const padGain = ctx.createGain();
    padGain.gain.value = 0.16;
    padGain.connect(master);
    const freqs = [110.0, 164.81, 220.0];
    const gains = [0.5, 0.3, 0.14];
    audio.padOscillators = freqs.map((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      osc.detune.value = i === 1 ? 4 : -3;
      const g = ctx.createGain();
      g.gain.value = gains[i];
      osc.connect(g);
      g.connect(padGain);
      osc.start();
      return osc;
    });
    // A tremolo that swells and fades over about 9 seconds.
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.11;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.06;
    lfo.connect(lfoGain);
    lfoGain.connect(padGain.gain);
    lfo.start();
    audio.context = ctx;
    audio.master = master;
    audio.started = true;
    master.gain.linearRampToValueAtTime(audio.targetVolume, ctx.currentTime + 2.5);
  } catch (err) {
    // No sound is a fine way to play Lullock: never let audio break the game.
    audio.started = false;
  }
}

// Ease the master volume toward the level the room's dusk calls for.
export function setQuietLevel(audio, dusk) {
  const level = VOLUME_START + (VOLUME_END - VOLUME_START) * dusk;
  audio.targetVolume = level;
  if (audio.started && audio.master && audio.context) {
    audio.master.gain.linearRampToValueAtTime(level, audio.context.currentTime + 1.5);
  }
}

// One soft chime: a sine that blooms and fades over about two seconds.
// The note comes from the ring that settled, low notes for the outer rings.
export function playSettleChime(audio, frequency) {
  if (!audio.started || !audio.context || !audio.enabled) return;
  try {
    const ctx = audio.context;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = frequency;
    const gain = ctx.createGain();
    const now = ctx.currentTime;
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.5, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.2);
    osc.connect(gain);
    gain.connect(audio.master);
    osc.start(now);
    osc.stop(now + 2.4);
    // A fifth above, barely there, to warm the chime.
    const fifth = ctx.createOscillator();
    fifth.type = 'sine';
    fifth.frequency.value = frequency * 1.5;
    const fifthGain = ctx.createGain();
    fifthGain.gain.setValueAtTime(0, now);
    fifthGain.gain.linearRampToValueAtTime(0.12, now + 0.1);
    fifthGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.6);
    fifth.connect(fifthGain);
    fifthGain.connect(audio.master);
    fifth.start(now);
    fifth.stop(now + 1.8);
  } catch (err) {
    // A missed chime is never worth an error.
  }
}

// M toggles sound. Turning it off fades the pad out; turning it back on
// fades it in again at the level the room's dusk calls for.
export function toggleAudio(audio) {
  audio.enabled = !audio.enabled;
  if (!audio.started) return;
  if (audio.enabled) {
    startAudio(audio);
  } else if (audio.master && audio.context) {
    audio.master.gain.linearRampToValueAtTime(0, audio.context.currentTime + 0.8);
  }
  return audio.enabled;
}
