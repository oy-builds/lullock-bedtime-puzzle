[![make.fun · u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![rank](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/oy-builds/lullock-bedtime-puzzle/rank.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![reward](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/oy-builds/lullock-bedtime-puzzle/reward.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)

# Lullock — a bedtime puzzle

Lullock is a slow, quiet puzzle for a tired adult who wants to switch off.
One session is one puzzle: three rings turn around a sleepy moon — a ring
of stars, a ring of paper lanterns, a ring of moths. Drag a ring (or choose
one with 1, 2, 3 and turn it with the arrow keys) until each motif rests on
its faint dotted outline. When a ring settles it locks with a soft chime,
the room grows a little darker, and the low hum underneath quiets a little.
When all three rings are settled, the session closes on three slow breaths
— four seconds in, six seconds out — and then a goodnight.

There is no score, no timer, no fail state and no fast action. Nothing
rushes, flashes or startles; the light and the sound only ever fade, never
jump. Sound is a low WebAudio hum and soft chimes, generated in code — no
audio files, no network. Press M to mute, R to begin again after goodnight.

## How to open it

Serve `game/` with any static server and open `index.html` in desktop
Chrome. For example, from this repository:

```
node serve.ts
```

then open http://localhost:8080. No install, no network, keyboard and
mouse both work.
