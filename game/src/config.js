// config.js — Lullock's numbers, palette and ring layout. One place for every
// tunable, so the rest of the game never hard-codes a size, speed or colour.
//
// The puzzle: three concentric rings turn around a sleepy moon. Each ring
// carries three small motifs (stars, paper lanterns, moths). Faint dotted
// outlines mark where each motif belongs. Turn a ring until every motif
// rests on its outline and the ring settles with a soft chime. Three settled
// rings end the session on a breathing cue. Nothing here is a score, a
// timer or a fail state: the numbers only set how slow and how dim.

export const VIEW = { width: 1280, height: 800 };
export const CENTRE = { x: 640, y: 400 };

// Calm, low-contrast dusk palette. The sky deepens as `dusk` grows from 0
// (first turn, room still lit) to 1 (last ring settled, nearly asleep).
export const PALETTE = {
  skyTop: [58, 66, 110],
  skyBottom: [24, 28, 58],
  nightTop: [16, 18, 44],
  nightBottom: [8, 9, 24],
  moonFace: '#f2e3bb',
  moonCheek: '#e8b98a',
  star: '#ffe9a8',
  lantern: '#ffb37a',
  moth: '#cdbcf2',
  guide: 'rgba(235, 228, 255, 0.55)',
  ringTrack: 'rgba(200, 205, 235, 0.28)',
  text: '#e9e6f5',
  textSoft: 'rgba(233, 230, 245, 0.62)',
  breathCircle: 'rgba(178, 205, 235, 0.5)',
};

// One entry per ring, inner to outer. `motifs` are the angles (radians,
// measured from straight up, clockwise) of the three motifs when the ring
// sits at rotation 0; `targets` are the angles they must reach. The ring
// starts at `startTurn` so the puzzle never opens already solved.
export const RINGS = [
  {
    name: 'Star ring',
    radius: 122,
    motifs: [0.5, 2.6, 4.6],
    targets: [1.15, 3.25, 5.25],
    startTurn: -0.65,
    kind: 'star',
    settleNote: 523.25, // C5, a soft chime when this ring settles
  },
  {
    name: 'Lantern ring',
    radius: 188,
    motifs: [1.1, 3.1, 5.2],
    targets: [0.45, 2.45, 4.55],
    startTurn: 0.65,
    kind: 'lantern',
    settleNote: 440.0, // A4
  },
  {
    name: 'Moth ring',
    radius: 254,
    motifs: [0.2, 2.3, 4.4],
    targets: [0.9, 3.0, 5.1],
    startTurn: -0.7,
    kind: 'moth',
    settleNote: 349.23, // F4, the lowest, sleepiest chime
  },
];

// How close a ring must be (radians) before it counts as settled, and how
// close it must be before the ring gently eases itself the last little way.
export const SETTLE_TOLERANCE = 0.09;
export const SNAP_TOLERANCE = 0.16;

// Keyboard turning is deliberately slow: a full turn takes about 18 s.
export const KEY_TURN_SPEED = 0.35; // radians per second
export const DRAG_SNAP_SPEED = 2.2; // easing rate toward a target, per second

// The breathing cue: three slow breaths, 4 s in and 6 s out each.
export const BREATH_IN_SECONDS = 4;
export const BREATH_OUT_SECONDS = 6;
export const BREATH_COUNT = 3;

// Dusk: the room darkens in proportion to settled rings, and the sound
// quiets with it. No sudden jumps anywhere: both move smoothly.
export const DUSK_PER_RING = 1 / 3;
export const VOLUME_START = 0.4;
export const VOLUME_END = 0.06;
