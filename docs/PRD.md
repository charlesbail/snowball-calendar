# PRD — Snowball Advent Calendar

## Purpose
An interactive advent calendar shaped as an endlessly rolling snowball. Its main goal is to **show what the 3DGarden MCP can do**: every 3D model comes from the 3DGarden **Noël** collection (https://www.3dgarden.app/collection/noel).

## Target
- iPhone Air (420 × 912 viewport), Safari.
- Local only for now (Vite dev server, reachable over the local Wi-Fi for iPhone testing).
- Performance is not a priority yet.

## Sources
- Design: FigCraft file `avent`, frame "iPhone Air" (id 16), with 9 comments.
- References: `.refs/infinite-sphere` (rolling small-world video frames), `.refs/look-n-feel` (moodboard). Not in git.

## Core experience
- A snowball sits in the lower half of the screen (the mockup framing). The **gift of the day** stands on top, and a big **day number** sits behind it.
- Dragging or scrolling **rolls the sphere forward or backward only**, never sideways. Free drag with momentum, then a spring snap to the nearest day.
- **Treadmill layout**: only the previous, current and next days exist on the sphere. A day that rolls behind is rebuilt as the next one, so the sphere feels infinite.
- **Two days visible**: days are 155° apart, so today stands on top and yesterday hangs under the ball as a see-through blue ghost; tomorrow sinks out of sight on the back (it sinks sooner than the front) and rises over the top as you roll towards it. Only the line between today and yesterday shows.
- Days **1–24**, all open (no date lock). The page always starts on **day 1**. Day 24 plays a **finale**.
- **Tapping the gift** opens it in 3D: a glowing star rises out with the day's text (placeholder content in a typed data file).

## Content rules
- **Gifts**: only the 6 Noël gift models (`gift-01`…`04`, `gift-pack-01`, `gift-pack-02`). Make 24 different gifts by changing paper and ribbon colours, scale, rotation and stacking.
- **Props**: small and medium Noël models only (trees, snowmen, penguins, sleds, benches, rocks, fences, signs, logs, lamps, balls, ice blocks and spikes). They stay smaller than the gift so the gift is the focus. No chalets, ice caves, ice arches or string lights.
- Prop placement is seeded per day, so it can be reproduced and reshuffled from the debug panel.

## Look & feel
- **Material**: white clay snowball and props; only the gift of the day is in colour. Clay fingerprint texture.
- **Sphere surface**: slight noise displacement so it looks like a real snowball, not a perfect ball.
- **Leaving day**: props sink into the snow with a small puff.
- **Day border**: a thin glowing line between days.
- **Background**: several radial gradients with a halo feel that shift and loop from cobalt to dark blue as you scroll.
- **Effects**: bloom and soft glow on edges, fresnel rim/atmosphere, falling snow and sparkles, fisheye, tilt-shift/depth of field.
- **Day number**: Rubik ExtraBold (800), zero-padded ("02"), overlay blend over the background, behind the ball. Rolls in the scroll direction as one strip (both digits move together), scrubbed with the scroll.
- **Lighting**: start from the Noël collection rig (ACES tone mapping, RoomEnvironment at 0.45, key, fill and rim lights).

## Interactions
- Main: drag, momentum, snap. Keyboard: each Arrow Down / Arrow Up press jumps one day forward / back (same direction as the wheel); quick presses add up.
- Scroll-speed feedback: when scrolling fast, the gift leans back strongly (the main lean value; rocking back shows a bit under it and the sphere's round shape) and the props by a fraction of it (each a little different, and rocking at slightly different rhythms so they settle out of step), then they wobble upright; the gift is also pressed down (squashed, wider) while rolling and springs up tall and wobbles like jelly when the ball stops, keeping its volume; the day number smears like a cartoon even at a calm swipe (taller from its leading edge, the tail more than the head, thinner), and springs back with a quick squash when the ball stops. Optional streaks (drip-like, with rounded, softly fading tips; column count and roundness in the panel), echoes and blur in the panel. The number has no cut above it: the outgoing number flies up and fades at the top of the screen.
- Speed feel (the whole scene reacts to the roll): the falling snow stretches into vertical streaks (near and fast flakes the most), the camera backs off and the lens widens a little (ball about 13 % smaller at full speed) and springs back in with a small overshoot when the ball stops, and the top and bottom of the screen smear along the roll with a light red/blue fringe at high speed. Any roll between two days gets a 25 % floor and the speed adds on top (capped at full), so a slow drag shows a little and every bit of extra speed shows more; skipping days gives the full effect. Panel: one master amount plus an on/off per effect.
- Snow tracks: a powder trail, puffs of snow kicked off the ball when it rolls fast (nothing drawn on the surface).
- Gift tap: 3D reveal.

## Debug panel (Leva)
- **Scene & feel**: radius, noise, spring stiffness and damping, snap, drag sensitivity, camera.
- **Look & post-fx**: material preset, colours, lights, bloom, fisheye, tilt-shift, rim, snow, background.
- **Content & layout**: jump to a day, reshuffle the seed, prop count and scale, gift colourway, replay the reveal and finale.
- **Settings in files**: Save (button or Ctrl/Cmd+S) writes every panel value to `src/settings/panel.json` in the repo through the dev server, so tuning is versioned in git and loaded as the app's defaults on every device. No browser copy. Reset goes back to the last save. A toast confirms each save, and a dot shows unsaved changes.
- **Presets**: "Save as…" writes named presets to `src/settings/presets/<name>.json`, and a dropdown loads them.
- **Deployed site**: the panel is hidden behind a small debug button in the top right, and Save becomes "Copy JSON" (nothing can write files there).

## Persistence
- Opened gifts are saved in localStorage, with a reset button in the debug panel.

## Stack
Vite · React · TypeScript · @react-three/fiber · drei · @react-three/postprocessing · motion (motion/react) · Leva.

## Out of scope (for now)
- **Game layer**: required for the final experience, but the mechanic is not chosen yet. No hooks in v1. Candidates: hidden collectibles, streak and progress, snow-catch, a finale that unlocks.
- Sound. Deployment. Performance tuning.
