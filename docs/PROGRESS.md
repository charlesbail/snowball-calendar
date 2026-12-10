# Progress log

Read this first when starting a new session. Update it at the end of every session.

## Workflow
- `main` holds only finished, reviewed work.
- One branch per step: `feat/<nn>-<short-name>` (or `fix/…`, `chore/…`), created from `main`.
- Spec: [PRD.md](PRD.md). FigCraft comments in the `avent` file are the design to-do list.

## Status

| # | Step | Branch | Status |
|---|------|--------|--------|
| 0 | Planning, PRD, .gitignore | `main` | ✅ done |
| 1 | Project setup (Vite, React, R3F, Leva) | `feat/01-project-setup` | ✅ merged |
| 2 | Download Noël gifts and props | `feat/02-assets` | ✅ merged |
| 3 | Snowball sphere and lighting | `feat/03-sphere` | ✅ merged |
| 4 | Treadmill rotation, drag and snap | `feat/04-rotation` | ✅ merged |
| 5 | Gifts and props per day, gift reveal | `feat/05-content` | ✅ merged |
| 6 | Look: background, snow, post-fx | `feat/06-look` | ✅ merged |
| 6b | Tuning: sink defaults, roll offset, panel save/undo | `feat/06b-tuning` | ✅ merged |
| 6c | Snow mounds + item shading | `feat/06c-mounds` | ✅ merged |
| 7 | Day number and micro-interactions | `feat/07-ui` | ✅ merged |
| 7b | Whole-number roll + directional smear | `feat/07b-number-roll` | ✅ merged |
| 7c | No "00" / "25" past the ends | `fix/07c-no-zero` | ✅ merged |
| 7d | Two days on the ball + ghost | `feat/07d-two-days` | ✅ merged |
| 7e | One ghost, one line | `fix/07e-one-ghost` | ✅ merged |
| 7f | Number smear, open window | `feat/07f-number-smear` | ✅ merged |
| 8 | Settings saved to files + presets | `feat/08-settings-files` | ✅ merged |
| 9 | Number stretches on slow rolls too | `feat/09-roll-stretch` | ✅ merged |
| 10 | Speed feel: snow streaks, camera pull back, edge blur | `feat/10-speed-feel` | ✅ merged |
| 11 | Number streaks with rounded drip tips | `feat/11-round-streaks` | ✅ merged |
| 12 | Gift squash and stretch | `feat/12-gift-squash` | ✅ merged |
| 13 | Gift bend + arrival stretch | `feat/13-gift-bend` (from step 12) | 🅿️ parked (too subtle) |
| 14 | Gift lean as the main value, props timing variation | `feat/14-gift-lean` (from step 12) | ✅ merged |
| — | Game layer (mechanic to be chosen) | — | 💤 deferred |

Round 1 for the user to review = steps 1–5 (sphere rolling with props). Look and effects come next, in rounds.

## Session notes

### 2026-12-09: planning
- Reviewed `.refs`, the FigCraft `avent` file (9 open comments on frame 16) and the Noël collection (99 models, **only 6 gifts**).
- All decisions are recorded in PRD.md.
- Wrote `.gitignore` (excludes `.refs/`, `*.figcraft`, `public/models/*.glb`, builds, env files).
- Next: step 1 on `feat/01-project-setup`.

### 2026-12-09: step 1, project setup
- Branch `feat/01-project-setup`.
- Vite 8, React 19.3, TypeScript 7, three 0.187, R3F 9.8, drei 10.7, @react-three/postprocessing 3.2, motion 15, Leva 0.10, Rubik 800 (@fontsource).
- React is pinned to `~19.3` because R3F 9.8 supports React `<19.4`.
- Scripts: `npm run dev` (local), `npm run dev:lan` (reachable from the iPhone over Wi-Fi), `npm run typecheck`, `npm run build`.
- Desktop shows a 420×912 iPhone Air frame; phones get full screen.
- `src/scene/Scene.tsx` is a placeholder sphere (spin, colour, radius in Leva), replaced in step 3.
- `public/models/` is ready for the GLB files (they are git-ignored).
- Next: step 2 on `feat/02-assets`.

### 2026-12-09: step 2, assets
- Branch `feat/02-assets`.
- Downloaded **81 models** from 3DGarden into `public/models/` (3.8 MB, git-ignored): 6 gifts and 75 small/medium props.
- Left out on purpose (too big): 6 snowy chalets, 2 fallen pines, 4 ice arches, 2 ice caves, ice pillars 08/09, 2 string lights.
- **To re-download on a new machine:** ask Claude to fetch the slugs listed in `src/assets/catalog.ts` with the 3DGarden MCP (`get_collection noel` with download on; links expire after 15 minutes).
- `src/assets/catalog.ts` is the typed list: `GIFTS`, `PROPS` (with a `kind`: tree, snowman, animal, sled, ski, sign, fence, furniture, rock, ice, deco), sizes in metres, and the Noël light rig.
- The models are Draco-compressed. The decoder is served locally from `public/draco/` (copied from three), so nothing loads from a CDN.
- `src/scene/NoelLights.tsx` recreates the 3DGarden rig (ACES, RoomEnvironment 0.45, key/fill/rim/sky/ambient).
- Temporary `View → gallery` in Leva shows all 81 models on a grid (`src/scene/ModelGallery.tsx`). It's checked: all load.
- **Note for step 5:** every model uses one shared texture atlas ("Collection" material). To recolour gifts we'll need to tint or shift hue in a shader, or swap the atlas region, rather than set one colour per material.
- Dev noise: drei `<Html>` labels in the gallery log "synchronously unmount a root" warnings under React StrictMode. They're harmless and go away with the gallery.

### 2026-12-09: step 3, snowball and lighting
- Branch `feat/03-sphere`.
- `src/scene/Snowball.tsx`: icosphere (merged vertices for smooth normals) pushed in and out by seeded simplex noise. Two layers: **lumps** (big, slow) and **grain** (small). Matte clay material (`meshPhysicalMaterial`, roughness 0.85, soft blue sheen). The returned `<group>` takes children, so gifts and props roll with the ball.
- `src/scene/CameraRig.tsx`: mockup framing. fov 30, distance 11, elevation 20°, aim height 0.15. **Measured against FigCraft frame 16 at 420×912:** sphere x 52–365 / centre y 478 vs mockup x 50–362 / y 478.
- `NoelLights` values are now in Leva (Lights → rig): exposure, environment, key, fill, rim, sky, ambient, shadows.
- Leva → View: `snowball` / `gallery`, `orbit` (free camera), background colour, `preview gift` (gift-pack-01 on top, temporary, to check scale: about half the sphere's width like the mockup).
- **Leva keeps its values across hot reloads.** After changing a default in code, reload the page to see it.
- Not done yet (step 6, look): the mockup's grey lower-half shading, fresnel rim, clay fingerprint texture, background gradient.

### 2026-12-09: step 4, rotation, drag and snap
- Branch `feat/04-rotation`.
- `src/state/roll.ts`: the shared roll state. `progress` is a **Motion value in days** (0 = day 1 … 23 = day 24) with velocity. `snapTo(day)` springs there (Motion `animate`, spring type, keeps velocity). `release()` projects the fling (velocity × momentum, capped by `maxSkip`) and snaps. The rubber band past day 1 and day 24 is softened by `rubber`. Dev helper: `window.__roll` in the console.
- `src/scene/useRollInput.ts`: vertical pointer drag (touch and mouse) plus wheel/trackpad. Horizontal movement is ignored. **Swipe up = next day** by default (toggle in Leva).
- `src/scene/RollingWorld.tsx`: rotates the snowball around X by `progress × dayAngle`. The next day rises from behind over the top; the previous one rolls down the front.
- `src/scene/DaySlots.tsx`: **treadmill**. Day d sits at `-d × dayAngle`; only the current day ±2 are mounted. A day shrinks and sinks into the snow between `sink start°` and `sink end°` from the top (25° → 80°), so days that share a spot (every 4 days at 90°) never show together. It also gives the "leaving day sinks into the snow" exit from the PRD.
- Placeholder content: one Noël gift per day (`day % 6`). Real gifts and props come in step 5.
- Leva → Roll: day and progress monitors, go to / jump / prev / next; feel (sensitivity, momentum, max skip, stiffness, damping, rubber, wheel speed, swipe direction); layout (day angle, sink start/end).
- Tested in the browser at 420×912: wheel snaps to day 2; pushing before day 1 stretches to −0.75 then springs back; a 300 px real-speed swipe flings exactly one day.
- Next (step 5): tap vs drag needs a movement threshold so tapping the gift doesn't start a roll.

### 2026-12-09: step 5, gifts, props and reveal
- Branch `feat/05-content`. **Round 1 (steps 1–5) is ready for review.**
- `src/content/days.ts`: placeholder title and text for the 24 days (edit here).
- `src/content/layout.ts`: pure functions of (day, settings).
  - `giftVariant(day)`: model order never repeats on neighbours; hue spread by the golden angle; a small companion gift leans next to single gifts every 3rd day; **day 24 finale** = big pack + two small gifts, 1.2× size.
  - `layoutProps(day, settings)`: seeded, weighted by kind (trees most common), avoids the gift and other props, size per kind (trees tallest).
- `src/scene/tint.ts`: **recolouring shader** on the shared atlas (hue rotate, saturation, lift to white) via `onBeforeCompile`. One program for all models. Props share one uniform set (white clay); each gift has its own hue with shared saturation.
- `src/scene/content/SurfaceItem.tsx`: stands an item on the sphere at (along, side) angles and **sinks each item on its own** as it rolls away (replaces the per-day sinking from step 4).
- `src/scene/content/Gift.tsx`: tap the current day's gift (taps over 8 px of movement count as drags) → squash, hop and spin, pop → **glowing star** rises (extruded, emissive, `toneMapped=false`, ready for bloom) with sparkles and a frosted label (title + text). The day 24 star and sparkles are bigger.
- `src/state/opened.ts`: opened gifts in localStorage (`snowball-calendar:opened:v1`). Opened days show their star directly.
- Leva → Content: layout (seed, reshuffle, props per day, prop size, side and along spread, gift clearance, gift size), colours (props white/saturation, gift saturation/white, applied live to the uniforms), reveal (replay reveal, reset opened). Roll → layout gained `sink depth`.
- Tested at 420×912: day 1 tap → reveal and label; saved to localStorage; day 3 companion gift; day 24 finale.
- Known: after opening, the top of the sphere is empty apart from the star. An "open box" state could stay if wanted. Changing `day angle` in Leva re-spaces days live, but prop spread only updates when another content setting changes.

### 2026-12-09: step 6, look
- Branch `feat/06-look`. All new files in `src/scene/look/`.
- `GradientBackground.tsx`: full-screen shader quad drawn in the scene. Mockup layout: deep navy behind the ball, a cobalt halo ring, violet edges, a cooler top light. The halo breathes and the palette drifts cobalt ↔ navy with `progress`, looping every N days. Kept in the 3D scene so the day number can use overlay blend over it in step 7.
- `clayShader.ts` (on the snowball material): clay fingerprint bump (procedural, in the ball's local space so it rolls with it), grey-blue bottom shade (world space), fresnel rim glow, glitter twinkles. Shared uniforms, live from Leva → Snowball → surface.
- `Atmosphere.tsx`: back-facing additive fresnel halo around the ball (Snowball → atmosphere).
- `DayLines.tsx`: thin emissive great-circle rings at each border between days (`toneMapped=false` so they bloom). They fade away from the top. Mid-roll they read as the seam line from the mockup.
- `Snow.tsx`: shader point snow in front of and behind the ball, swaying. Flakes are pushed by the roll (`scroll push`), so fast scrolling streaks the snow.
- `Look.tsx`: Leva → Look (background, snow, post-fx) and an `EffectComposer` with **Bloom** (threshold 1.05: only the star, lines, rim and glitter glow), **LensDistortion as fisheye** (amount 0.06, zoom 0.88; lower zoom if black corners appear), **TiltShift2** (off by default), **Vignette**, and a final **ToneMapping (ACES)**.
- **Gotcha:** with the composer the renderer's tone mapping no longer applies, so ACES has to be the last effect, or the white ball blows out.
- Note: the fisheye zooms in a little, so the ball now looks slightly bigger than the mockup (camera distance or fisheye zoom can compensate).

### 2026-12-09: step 6b, tuning (user feedback)
- Branch `feat/06b-tuning`.
- Sink defaults from the user: start 20°, end 132°, depth 0.55 (`sinkSettings` in `SurfaceItem.tsx`).
- **Roll offset** (`rollSettings.offset`, Roll → layout → roll offset °): extra rotation of the whole ball. >0 tips today towards the camera. Sinking and day-line fading take it into account.
- **Panel header toolbar** (`src/debug/`): undo ↶, redo ↷, **Save**, reset ⟲, in the Leva title bar.
  - Save writes every value to localStorage (`snowball-calendar:panel:v1`). Saved values load automatically on the next visit, also for controls that mount later.
  - Undo / redo: history of panel edits, a burst within 400 ms counts as one step, 100 steps kept. Every store change compares against the previous values, and the module reads the panel's values as soon as it loads (it also cleans up on hot reload), so the first edit after a reload can be undone too. Shortcuts Ctrl+Z, Ctrl+Shift+Z / Ctrl+Y, Ctrl+S (not while typing in a field).
  - The panel can no longer be dragged by its header (`drag: false`). Leva's drag handler (use-gesture, `filterTaps`) cancels real mouse clicks in the title bar, so the buttons only worked from scripts and shortcuts.
  - Reset: back to the code defaults and forgets the saved values (asks first, undoable).
  - `Roll.navigate.go to`, buttons and monitors are not saved or undone.
- **Gotcha:** a saved preset overrides new code defaults. After changing a default in code, press reset (or save again) to see it.
- **Gotcha:** several quick writes to one file can leave Vite serving a stale copy; `touch` the file to refresh.

### 2026-12-09: step 6c, snow mounds and item shading (user feedback)
- Branch `feat/06c-mounds`. Problem: a sinking gift on the lower face looked off-grid and pasted on: mostly buried with a hard cut into the ball, no contact cue, and full colour against the shaded snow.
- **Snow mound** (`content/moundGeometry.ts`, in `SurfaceItem`): a round bump that hugs the ball (its base follows the sphere and tucks under the snow at the rim). One morph target lifts it, and the morph influence is the height in world units, so geometries are shared (cached per ball radius and mound radius). It uses the **snowball's own material** (now created once in `Snowball.tsx` and shared through the `SnowballMaterial` context), so it blends seamlessly.
  - Height = item height × current scale × `moundHeight` (0.5) × a rise/flatten envelope over the sink progress. Width = footprint × `moundWidth` (1.7), narrowing with the item. So it frames the base and never buries the item.
  - Footprint and height come from `DaySlots` (gift parts and offsets, prop size × scale).
  - Panel: Roll → snow mound (on/off, width, height, rise until, flatten from). Dev: `window.__sink` = sinkSettings.
- **Item shading** (`tint.ts`): gifts and props take the snowball's bottom shade (same colour and amount, shared uniforms), based on the direction from the ball centre (world origin), so items on the lower face sit in the same light as the snow. Panel: Snowball → surface → shade items (0..1).

### 2026-12-10: step 7, day number and micro-interactions
- Branch `feat/07-ui`. New files: `src/state/speed.ts`, `src/scene/ui/` (`dayNumber.ts`, `PowderTrail.tsx`, `UiControls.tsx`). Panel → new **UI** folder (day number, speed fx, powder).
- **Day number** (`ui/dayNumber.ts`): drawn **inside the background shader**, so it really overlay-blends with the gradient and the ball, gift and props cover it (as in the mockup). Digits 0–9 are painted once with Rubik 800 into a canvas atlas (redrawn when the font has loaded). Overlay is computed in sRGB, like a design tool. Zero-padded "01" by default (`pad 01` off = "1", centred).
  - **Odometer, scrubbed**: units position = day mod 10, the tens digit only rolls while the units go 9 → 0. The digits roll with the finger and the spring, in the scroll direction (new digit comes from below on swipe up).
  - Size and position defaults were measured at 420×912 with the default fisheye: height 0.18, centre y 0.72 (screen fraction, before the fisheye) land on the mockup's 168 px digits centred at y 228. Without fisheye it would be about 0.184 / 0.75.
  - Hidden when Look → background → gradient is off (it lives in that shader).
- **Scroll-speed feedback** (`state/speed.ts`): one smoothed velocity in days/s, updated once per frame (`useFrame` priority −1 in `UiControls`) from the **change in progress per frame**. Not Motion's `getVelocity()`: that drops to 0 when the last update is older than 30 ms, so slow or dropped frames made the effects flicker. `full at` = speed that gives the full effect.
  - **Lean**: each `SurfaceItem` has a lean group (between sinker and yaw, pivot at the base) on a spring (stiffness/damping → wobble when the ball stops), leaning back against the roll. Small per-item variation. Gift leans `gift lean ×` (0.45) of the props.
  - **Number stretch + blur**: taller and blurred vertically (9-tap tent in the shader) with speed.
- **Snow tracks = powder trail** (user's choice, `ui/PowderTrail.tsx`): when rolling fast, puffs are kicked off the ball near its silhouette (white powder doesn't read over the white ball), with part of the surface speed, an outward pop and a lift off the top; then drag, gravity, grow and fade. World space via `createPortal` to the scene root (keeps the snowball radius context). Panel: rate, threshold, kick, pop, gravity, drag, life, size, opacity, colour. Dev: `window.__powder`, `window.__speed`.
- **Decided: no ultra-text.** It needs three's WebGPURenderer, while our post-fx (`@react-three/postprocessing`) is WebGL only, and it's a very new project (single commit, no releases). The number needs 2 digits only; the gift label stays HTML (backdrop blur).
- Tested at 420×912 with real mouse input: drag flings to day 4 and the number rolls to "04"; halfway positions and 09 → 10 roll correctly; panel folder, `pad 01` checkbox and toolbar undo work with real clicks; gift tap still opens. No localStorage panel preset was written (nothing pressed Save).
- **Testing gotcha:** the in-app browser pane renders only 2–3 frames per second, so the speed effects and powder can't be judged there at their real feel (powder was checked with a 25× rate). Tune them on the iPhone (`npm run dev:lan`).
- Known, not from this step: React "synchronously unmount a root" errors in dev come from drei `<Html>` (gift label) under StrictMode.

### 2026-12-10: step 7b, whole-number roll and directional smear (user feedback)
- Branch `feat/07b-number-roll`. Problem: only the units digit rolled between days, so half the number stood still and the stretch/blur had little impact.
- **Whole-number strip** (`ui/dayNumber.ts`): the number is one strip. "01" rolls up and out while "02" comes in from below, both digits together (replaces the per-digit odometer). Shader uniform `uNumValue` = progress + 1. Without padding, numbers below 10 are one centred digit, so 9 → 10 rolls a centred "9" out and "10" in.
- **Directional smear**: the stretch grows from the leading edge (top when the numbers move up), and the blur is one-sided: a trail behind the motion that fades out (16 samples with per-pixel jitter, so no ghost steps). Direction = sign of the smoothed speed (`uNumDir`, kept when stopped).
- **No cut lines at speed** (user feedback): the odometer slot used to clip every blur sample, so its hard edge repeated down the trail. Now the slot's edge turns into a long fade with speed² (`uNumOpen`), and the strip also draws the numbers just above and below (real days 1..24 only), so the smeared number streaks past without cuts. At rest and at low speed the slot stays crisp (squared, so no slivers of the neighbours).
- **Gotcha:** `half` is a reserved word in GLSL (the background shader failed to compile and fell back to the flat colour).
- Stronger defaults: number stretch 0.6 (was 0.45), number blur 0.3 (was 0.12, now the trail length). Saved presets keep their own values for these two (press reset or set them by hand to see the new defaults).
- Dev: `window.__number` = numberSettings.
- Tested at 420×912: halfway positions show both digits moving; forward full speed = sharp top edge with a smooth trail below; unpadded 9 → 10.
- **Testing gotcha:** jumping progress from a script counts as a huge speed spike, so the number smears fully for a moment. Wait for it to settle before judging a still position.

### 2026-12-10: step 7c, no "00" (user feedback)
- Branch `fix/07c-no-zero`. Pulling past day 1 rolled the number strip towards "00" (and past day 24 towards "25"). The strip now only draws real days (1–24), so "01" rolls down into an empty slot and springs back.
- Tested at 420×912 at progress −0.6 and 23.6.

### 2026-12-10: step 7d, two days on the ball (user feedback)
- Branch `feat/07d-two-days`. With 90° between days the ball showed three day slots (top, front, bottom). Now **day angle 155°**: today on top, yesterday hanging under the ball (like the upside-down item in the mockup), tomorrow hidden at the bottom-back, and the slot two days away is up the back, sunk. The seam line (halfway, 77.5°) now crosses the middle of the ball like the mockup's line.
- New defaults: day angle 155, sink start 150 / end 180 (yesterday rests full size at the bottom and only sinks as it rolls past), drag sensitivity 1 (was 1.4: a day is a bigger turn now), along spread 0.25 (was 0.42: it's a fraction of the day angle, so this keeps the same spread in degrees).
- **Ghost** (`tint.ts`, panel Content → ghost): items far from the top of the ball (per fragment, from 95° to full at 135°) take a blue tint and turn see-through, so the gift on top stays the focus. All tinted materials are now `transparent` (opaque items keep alpha 1 and still write depth).
- **Saved-preset update** (`panelHistory.ts`, `MIGRATIONS`): one-time updates of the saved preset when a step changes defaults on purpose. Each runs once per browser (ids in `snowball-calendar:panel-migrations:v1`) and only writes its own keys. `07d-two-days` writes the 5 values above. Checked against a backup of the preset: exactly those 5 keys changed, the other 131 are untouched. Dev: `window.__panel`.
- Tested at 420×912: day 5 and day 8 show only two days (yesterday as a ghost); a real mouse drag rolls cleanly; gift tap still opens (the test's opened mark was removed again).

### 2026-12-10: step 7e, one ghost and one line (user feedback)
- Branch `fix/07e-one-ghost`. At 155° two problems showed:
  - Sinking was symmetric, so tomorrow rested at 155° on the back, just like yesterday on the front. Both hung under the ball 50° apart, and the see-through ghosts blended.
  - The day lines were full rings, so the back line's lower half wrapped under the ball to 102.5°, a second line just under the real one.
- **Back sinking** (`sinkSettings.backStart/backEnd`, panel Roll → layout "back sink"): items on the back (later days) sink at 90→140, the front keeps 150→180. Tomorrow is hidden at rest and rises over the top as you roll towards it.
- **Mound off by default**: at the bottom outline it bulged out as a fat solid-white slope next to the ghost, and on the back it would never be seen. The toggle stays.
- **Day lines**: half rings (only over their own side of the ball). The back line fades at 45→75°, the front one still at 60→120°.
- Saved-preset update `07e-one-ghost`: sink start 150, sink end 180, mound off. In the pane's preset it moved sink start from 124 (the user's experiment) to 150 and turned the mound off. Nothing else is written.
- Tested at 420×912: day 6 and day 9 show one ghost and one line; a real drag rolls 6 → 9; frozen at 8.5 and 8.75 the hand-over is clean (yesterday gone at the bottom, tomorrow rising over the top).

### 2026-12-10: step 7f, number smear and open window (user feedback)
- Branch `feat/07f-number-smear`. The user disliked the cut above the number and wanted more stretch at a normal roll, plus a cartoon smear.
- **Open window**: numbers sit 2 digit-heights apart on the strip (`numberFx.gap`), so at rest the neighbours are off-screen. There is no top edge: the outgoing number flies up and fades over the last 12% of the screen. The bottom edge stays (behind the ball) and softens with speed. Rolling back mirrors it: the previous number drops in from the top.
- **Smear** (`numberFx`, panel UI → number fx), stretched per number from its own leading edge:
  - **taper** (default on): the head stays crisp and the tail stretches more (output distance = ds + s·ds²);
  - **squash** 0.8: width = height^-0.8;
  - toggles, off by default: **streaks** (ragged tail, a different stretch per column), **echoes** (3 fading copies) and **blur** (the old 16-tap trail).
- **Response**: ease-out `1 - e^(-speed/4)` instead of linear speed/6, up to +100%. A calm swipe (about 2.5 days/s after smoothing, estimated from the snap spring because the pane runs at 2–3 fps) gives about 1.45×; flicks give about 1.8–1.9×. Only the number uses it; lean and powder are unchanged.
- **Springy settle**: the stretch follows a spring (stiffness 180, damping 11), so it overshoots into a quick squash when the ball stops. Measured on a real drag: up to +0.36, down to -0.06, then rest.
- The number's stretch and blur moved out of `speedSettings` / "speed fx". The new controls have new panel paths, so no saved-preset update was needed (the old keys are unused).
- Tested at 420×912: clean at rest (no neighbour above); frozen mid-roll, the outgoing number fades at the top and the next one rises from the bottom edge; all four styles render; real drag; no console errors.

### 2026-12-10: step 8 re-planned, settings saved to files (user decision)
- The user expected Save to write a file in the repo, and was surprised it only went to the browser's localStorage (nothing in git, nothing on the iPhone). Decisions for step 8:
  - **Save writes a file**: a small Vite dev-server endpoint lets Save (button and Ctrl/Cmd+S) write every panel value to `src/settings/panel.json`, sorted, one value per line, so `git diff` is readable. The app loads it as its defaults. It also works from the iPhone on `npm run dev:lan`.
  - **The file is the only source**: no localStorage copy. First copy the current browser preset into `panel.json`: export it with `__panel.toJSON()` in the in-app browser, 158 values including pad 01 off. Then remove the localStorage preset and the one-time `MIGRATIONS` mechanism in `src/debug/panelHistory.ts`. Unsaved edits are lost on reload; undo/redo still work in a session.
  - **Reset** goes back to the last save (undoable); it never erases anything on disk.
  - **Feedback**: a toast ("Saved to src/settings/panel.json", or the error) and a dot on Save while there are unsaved changes.
  - **Named presets**: "Save as…" writes `src/settings/presets/<name>.json`; a dropdown loads one into the panel, then Save makes it the main settings.
  - **Deployed site** (no dev server): the panel is hidden, and a small debug button in the top right opens it. Save becomes "Copy JSON". In dev the panel stays as today.
  - **No auto-commit**: a save shows up as a change in git; the user decides.
  - **Deliberate default changes** in later steps are made by editing `panel.json` directly, in the same diff as the code.

### 2026-12-10: step 8, settings saved to files
- Branch `feat/08-settings-files`.
- **Files**: `src/settings/panel.json` (the app's settings, 156 values) and `src/settings/presets/<name>.json`. Format: sorted keys, one value per line, numbers rounded to 12 digits (slider float noise like `0.08999999999999997` is gone), so `git diff` shows exactly the values that changed. The formatter is `src/debug/formatSettings.ts`, shared by the server and "Copy JSON".
- **Seeded** from `.refs/panel-preset-2026-12-10.json`, without the stale `UI.speed fx.stretch` / `UI.speed fx.blur`. Every current control is in the file and every value matches the preset (checked by script).
- **Vite plugin** `vite/settingsPlugin.ts`:
  - `virtual:panel-settings` exports `panel`, `presets` and `canWrite` (true on the dev server). The build bundles the files, so the deployed site uses the same settings.
  - `POST /__settings/save` `{values, name?, overwrite?}` writes `panel.json`, or a preset when `name` is given (slugged: "Cosy night" → `cosy-night`). Checks: JSON content type only, 512 KB max, values must be scalars or small objects, paths fixed to `src/settings/`. A taken preset name answers `{exists: true}` and writes nothing. Written atomically (temp file + rename).
  - Works from the iPhone on `npm run dev:lan` (same origin, relative URL).
  - Our own writes don't reload the page. Editing a settings file by hand reloads it (checked: a hand edit of `propCount` reloaded and applied).
- **`panelHistory.ts`**: no localStorage and no `MIGRATIONS` any more. Controls take their value from `panel.json` as they mount.
  - **Save** (button, Ctrl/Cmd+S) writes every value; the toast says "Saved to src/settings/panel.json" or "Not saved: <error>". Ctrl/Cmd+S now also works while a panel field has focus (it blurs the field first so Leva commits a typed value).
  - **Dot on Save** (yellow) = the panel differs from the file. Save as… doesn't clear it (the main settings are still unsaved).
  - **Reset ⟲** = back to the last save, no confirm, undoable, disabled when nothing changed.
  - **Presets**, second header row: a dropdown loads one (undoable, toast "Save to keep it"); "Save as…" opens an inline name field (Enter saves, Esc cancels). A taken name asks "Replace …?" inline. No `prompt()`/`confirm()`, so it works the same on the iPhone.
  - Save drops keys no control uses any more (user's choice).
- **Deployed site** (`canWrite` false): the panel is hidden; a small "debug" button in the top right opens it; the header shows **Copy JSON** (same format as the file, paste it into `panel.json`), no Save as…, and ✕ hides the panel again.
- **Fixed (old bug)**: editing `panelHistory.ts` hot-reloads it without Vite calling its dispose (it isn't an HMR boundary), so old listeners stayed and the new copy forgot the last save. The state and cleanup now live on `window.__panelHot`.
- The old localStorage keys (`snowball-calendar:panel:v1`, `…:panel-migrations:v1`) are simply ignored now; nothing deletes them.
- `@types/node` added (dev) for the plugin. `.claude/launch.json` gained `dev-5174` (a second dev server with `--bypass-lock`, for when another session holds 5173) and `preview-4174` (the built site).
- Tested at 420×912 with real clicks: values load from the file; edit → dot; reset → dot gone; undo; Save → toast, one line changed in the file, no reload; reload loads the saved value; Ctrl+S with a checkbox focused; Save as + Replace; load preset; error toast (request blocked); built site: debug button, Copy JSON (clipboard written), ✕. All test writes were reverted: `panel.json` equals the seed again and the test preset was deleted. No console errors.
- Not tested here: the iPhone itself (`npm run dev:lan`).
- **Gotcha:** two dev servers in this folder (another session's on 5173) both watch `src/settings/`; a save from one reloads pages on the other.
- **Changing defaults from now on**: edit `panel.json` in the same diff as the code (see step 8 re-planned).

### 2026-12-10: step 9, the number stretches on slow rolls (user feedback)
- Branch `feat/09-roll-stretch`. The smear only reacted to speed, so a normal or slow roll from one day to the next looked shy; skipping days looked right. Decisions with the user: distance + speed, the number keeps sliding (no snap point, so fast skipping is unchanged), both numbers stretch, the tail reaches behind the ball, plus a "tail only" style.
- **Roll stretch** (`dayNumber.ts`): target stretch = `roll` × envelope(position between two days) + `stretch` × speed response, capped by `maxStretch`. The envelope is "fast rise, hold": smoothstep up over the first `rollRise` (20%) of the way, full through the middle, down over the last `rollFall` (20%). At rest on a day it is 0. The existing spring still drives it, so the landing squash depends on spring damping (the saved 54 with stiffness 600 is overdamped: no overshoot; lower damping = snappier landing).
- The bottom edge of the number window now also opens with the envelope, so a slow drag's tail runs on behind the ball (the ball covers its end).
- **Style** `tail only`: the number keeps its shape (no stretch, no squash) and a trail of the same strokes grows behind it, fading from its trailing edge to the end of the stretch (`tail opacity` at the start).
- Panel UI → number fx: style, roll stretch (1.4), roll rise (0.2), roll fall (0.2), speed stretch (the old `stretch`, same key), max stretch (2.6), tail opacity (0.55). The 6 new values were added to `panel.json` in this diff; no other value changed.
- Tested at 420×912, frozen after slow scripted moves (speed settled to 0, so only the roll part shows): forward at 0.26, the "1" stays crisp on top with its tail down behind the gift (as in the user's sketch); halfway is one long streak; rolling back the tail points up; 17.3 stretches both digits of "18" behind the ball; tail only shows a crisp "1" with a fading trail; a real mouse drag rolls and the stretch returns to 0 at rest. No console errors. Feel on the iPhone still to judge.
- Follow-up (user): halfway, the leaving number's tail ran into the arriving number, and the head looked like it dropped at the start (the tail grew down faster than the head moved up). The user's tuning fixed most of the crowding (number gap 2.75, echoes and light streaks on; blur length slider now goes to 1.5).
- **Leaving ahead** (`numberFx.ahead`, panel "leaving ahead", default 1): the number above the centre follows 1 - (1 - t)^(1 + ahead) on its way out, so it runs ahead of the finger (twice as fast at the start) and is nearly gone by halfway, while the arriving number still waits behind the ball. Continuous at both ends, so skipping days is unchanged; rolling back, the same number drops in late and lands quickly. Its own commit, so it can be reverted alone; 0 in the panel turns it off.
- Tested at 420×912: at 14.2 the leaving "15" is already near the top (with 0 it hangs low with its body stretched down); at 14.5 no crowding; a real drag rolls 14 → 15 and the stretch is 0 at rest. No console errors.

### 2026-12-10: step 10, speed feel (user request)
- Branch `feat/10-speed-feel`. Goal: the user should feel that the whole scene reacts to the roll, not only the ball, number and props. Decisions with the user: snow flakes stretch into streaks (not ghost trails, not a warp from the centre); camera backs off + slightly wider lens, following speed and springing back with a small overshoot; extras: edge blur along the roll + colour fringe (not fisheye growth, not vignette); slow rolls react a little too; strength "clearly visible"; panel = one master amount + on/offs.
- **`src/state/speedFeel.ts`**: one drive per frame = max(`speed.norm`, `slowShare` (0.35) × the "fast rise, hold" envelope between two days, rise/fall 0.2), plus a sprung copy for the camera (stiffness 90, damping 11: about 5 % overshoot). Updated right after `updateSpeed` in UiControls' frame callback. Fixed tuning lives in `speedFeelTuning` (streak length 6, pull back 8 %, widen 6 %, blur 3.5 % of the screen height, fringe 0.6 %); `window.__speedFeel` in dev.
- **Snow** (`Snow.tsx`): each point sprite grows to `vLen` flake sizes (1 + streak × (0.6 + seed), capped at 14) and draws a capsule along y, fainter towards its ends and dimmer as it stretches. Near flakes streak the most because the sprite already scales with distance.
- **Camera** (`CameraRig.tsx`): the framing controls are unchanged; each frame the distance and fov are multiplied by (1 + pullBack/widen × camera drive × amount). Orbit mode is untouched.
- **Screen** (`look/SpeedFx.tsx`): one postprocessing Effect (convolution), placed before the vignette. Vertical blur of 17 jittered taps (interleaved gradient noise; without the jitter small flakes smeared into rows of beads) and a radial red/blue fringe, both masked to the top and bottom (0 in the middle 45 %). The fringe starts above 30 % drive. It adds only (sampled − sharp) to the incoming colour, so bloom merged into the same pass isn't lost. Mounted only when edge blur or fringe is on.
- **Follow-up (user)**: "does it grow when rolling faster?" Only above ~2 days/s: the drive was the larger of the slow-roll share (0.35) and the speed, so slow, calm and quicker swipes all sat at 0.35. Now the drive is floor + speed (capped at 1) with the floor at 0.25. Measured mid-roll on scripted one-day rolls: 0.3 days/s → 0.30, 1 → 0.42, 2 → 0.56, 4 → 0.76 (peak 0.86), 6 → peak 1.0; at rest 0. (Before: 0.35 for all of the first three.)
- Panel Look → speed feel: feel (monitor), amount, snow streaks, streak length (6, flake sizes at full speed; added on user request so they can tune it), camera pull back, edge blur, colour fringe. The 6 values were added to `panel.json` in this diff (the user has since saved amount 0.74 and snow streaks off); no other value changed.
- Tested at 420×912: at rest nothing changes; frozen at full drive the snow streaks, the ball is visibly smaller, edges smear with a fringe at the bottom; a real mouse drag (day 1 → 4) takes the drive to 1 and the camera to 1.045 at its peak, then −0.06 overshoot, settled within ~0.6 s; a scripted slow 3 s roll holds drive and camera at 0.35 between days and returns to 0 on the day. No console errors. Feel and GPU cost on the iPhone still to judge (streak sprites grow as vLen², capped).
- **Arrow keys (user request)** (`useRollInput.ts`): Arrow Down = next day, Arrow Up = previous (follows `swipeUpIsNext`, like the wheel), one day per press through `snapTo`, clamped to days 1–24. Presses while the spring runs add up from the last key target (3 quick presses = 3 days). Ignored in panel inputs, with modifier keys, and while dragging. Tested with real key presses (1 → 2) and synthetic ones: day 6 + 3 quick downs → 9, up → 8, down on day 24 stays 24.
- Merged into `main` (fast-forward) and the branch deleted, on the user's request. Not pushed.

### 2026-12-10: step 11, rounded number streaks (user request)
- Branch `feat/11-round-streaks`. The user asked for the number's ragged streaks to be "more rounded". Before: 14 hard columns, each with a random stretch, so the tail ended in a staircase with flat, square tips. Decisions with the user: round drip tips (not a smooth wavy edge), a panel slider for the column count, the pattern stays the same on every roll, and the tips fade softly. I raised that full rounding notches the gaps between drips (a comb at 14 columns), so the user picked partial rounding with a roundness slider.
- **Shader** (`dayNumber.ts`, `numSmeared`): inside each column the stretch drops along a half-circle towards the column edges, so the streak's end is a half-circle of radius half a column, scaled by `tip roundness` (0 = the old flat steps, 1 = full half-circles). The pull-in grows with the stretch (full from stretch 0.3), so a resting number is never notched. The last 0.6 column of each streak fades out, only in the tail (never inside the digit). At count 14 the column hash is unchanged, so the pattern is the same as before.
- Panel UI → number fx: `streak count` (4–30, default 14) and `tip roundness` (0–1, default 0.6), added to `panel.json`; no other value changed.
- Tested: typecheck passes, no console errors, both sliders load from `panel.json`. The tip shape was checked with a canvas port of the shader math at a large size (with the real stretch at 1.76, the forward tail sits behind the ball, so the tips are hard to see on screen). A 1.5-column fade washed the rounding out, so the fade is 0.6 column. Count 7 shows the drips much more clearly than 14. Feel on the iPhone still to judge.
- The user saved streak count 10. Merged into `main` (fast-forward) and the branch deleted, on the user's request. Not pushed.

### 2026-12-10: step 12, gift squash and stretch (user request)
- Branch `feat/12-gift-squash`. The user wanted to work on the gifts' physics and first asked how the props' "rubber" works (answer: no rig or engine; `SurfaceItem` tips each item at its base with a damped spring on the lean angle, target = scroll speed; the gift gets 0.45× of it). Of the options discussed (own gift tuning, squash/stretch, parts moving on their own, tap pokes, shader bend, physics engine), the user picked squash and stretch.
- **`Gift.tsx`**: a new `squashRef` group between the variant scale and the reveal's `giftRef`, so the reveal animation and the lean both still work on top. Each frame a spring on the height change `x`: target = −`giftSquash` × `speed.norm` (pressed down while rolling); when the speed drops, the spring is kicked upwards by `giftJolt` × drop × √stiffness (so `giftJolt` ≈ the extra height after a full-speed stop); then stiffness/damping, clamped to −45 %…+60 %. Height = 1 + x, width = height^(−0.5 × `giftBulge`) (1 keeps the volume). Scales from the base, so it stays on the snow. Each day's gift has a 0.9–1.1 stiffness factor so neighbours don't wobble in step. Speeding up gets no kick (it made the squash dip too deep).
- **Settings** in `speedSettings` (`state/speed.ts`), panel UI → gift squash: squash 0.12, jolt 0.25, bulge 1, stiffness 160, damping 6. Added to `panel.json`; no other value changed.
- Tested in the browser on the live gift objects: a 4-day skip squashes to 0.83 height (1.10 width, volume 1.000), pops up to 1.12 when the ball stops, one more small bounce, back to 1.000; a one-day roll 0.94 → 1.04. First pass (jolt 0.1, damping 7, kick both ways) only popped to 1.03 after a stop, too subtle. Typecheck passes, no new console errors. Feel on the iPhone still to judge.

- Squash 0.17 carried over from the user's later panel save (made while on step 13's branch).

### 2026-12-10: step 13 parked, gift bend + arrival stretch
- Tried on `feat/13-gift-bend` (cut from this branch; full notes in that branch's PROGRESS.md): a shader bend with the top trailing behind the roll (speed-driven, then an arrival pose: the incoming gift bent and straightening on its way), then the arriving gift coming in stretched tall and popping into shape. The user found it all "too subtle": the ball's curve tilts the arriving gift away, the roll runs along the camera's view, and the gift only shows over the ball in the last ~40° before its place.
- Kept on that branch to revisit (`eeaedbd` speed bend, `c681aee` arrival bend, `8706e01` arrival stretch); not merged. Back on step 12 (squash only).
- Also on that branch, worth porting if the squash comes back to the table: the squash jolt kicked on frame-to-frame speed jitter (tiny slow-downs), slightly weakening the squash; step 13 smooths the speed used for the kick.

### 2026-12-10: step 14, gift lean as the main value (user request)
- On step 12's branch the user asked whether the props' lean would suit the gift. It already had it (0.45× the props); raising **gift lean ×** made it "so much better": rocking back when the ball stops shows a bit under the gift and the round shape of the sphere. The slider cap went from 1.5 to 3 and the user saved 2.54 (commit `fb89ddf` on step 12's branch; its message says 1.5, the file has 2.54).
- Branch `feat/14-gift-lean` from there. Decided with the user: the gift's lean is the main value and the props follow as a fraction; add timing variation so the props rock out of step (no angle-variation slider: the fixed ±15 % stays).
- `speedSettings`: `leanMax` + `giftLean` → **`giftLeanMax`** (degrees) + **`propLean`** (fraction), plus **`leanTiming`**. The gift used to get the props' ±15 % angle factor too, and with along = side = 0 it was 0.85, so its real lean was 22 × 2.54 × 0.85 ≈ 47.5°. To keep the look: gift 47.5°, props 0.46 (≈ 22°); the gift no longer gets an angle or timing factor.
- `SurfaceItem.tsx`: each prop gets a fixed timing value (−1..1, from its along/side); its spring stiffness × (1 + leanTiming × timing) and damping × √ of that, so all settle the same way, just at different rhythms.
- Panel UI → speed fx: **gift lean °** (0–80), **props lean ×** (0–2), **props timing var.** (0–0.9); `lean max °` and `gift lean ×` removed. `panel.json` migrated (old keys removed, new ones with the values above).
- Tested on the live lean groups: rolling at ~2 days/s the gift tipped 11–13° and the props 4.3–6.9° (0.46× ±15 %); at ~3 days/s gift peak 44.6°, props 23°. Out of step after the stop (first upright crossing of the 14 visible props): timing 0 → all at 304 ms; 0.3 → 281–311 ms (too subtle); 0.8 → 256–329 ms; default set to **0.6** → 269–324 ms, more on later swings. Typecheck passes, no new console errors.

- The user also saved a new snowball look (colour, sheen, roughness, grain, seed, clay off) and day line glow/width. Steps 12 and 14 merged into `main` (fast-forward) on the user's request. Not pushed. `feat/13-gift-bend` stays parked, unmerged.

## Open questions
- Game layer mechanic: to decide after v1.
