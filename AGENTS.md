# Project Rules — Summer Tide

For any game-development task, load the `router` skill first and follow the skill it points to. Skills live in `.agents/skills/`; if your client does not list them, open `.agents/skills/<name>/SKILL.md` directly.

## Our Own Skills: Start Here
Written in this project from what worked. They come before any generic skill: each one turns a slow or manual task into a command with a yes-or-no answer. Keep them current, and when you find a faster or more certain way of doing something, improve the matching skill or add a new one to this table in the same change.

| Skill | Use it to |
|---|---|
| `godot-seamless-world` | Build and photograph the world in seconds with WebGL. The default loop |
| `godot-world-proofs` | Prove by calculation that nothing floats, hangs, flickers or is left half-built, nobody falls or gets out and everything is reachable; find the line of code behind each flaw |
| `godot-engineless-tests` | Run the real GDScript in Node, play the whole campaign with a bot, and photograph cutscenes and character motion frame by frame |
| `procedural-props` | Model props and furniture that hold up at one metre |
| `procedural-audio` | Synthesise sounds, loops and placed ambiences |
| `parallel-zone-work` | Split work between agents with one copy per zone, a three-way merge and the right model for each task |

**Default working loop: `.agents/skills/godot-seamless-world/`.** Use it for every visual, level, model or shader change, and whenever you need to see or check something: it builds, validates and photographs the real world with WebGL in seconds, from one command and one image. Reach for the Godot or Blender MCP servers only for what they alone can answer (play feel, collisions in motion, frame time, audio, hand sculpting). Read its `references/probar-con-webgl.md` before the first capture.

Before changing gameplay or visuals, read `game/00_GDD_RESUMEN.md`, the `game/*.md` doc for the area, and the images in `game/refs/`.

**Start every review with `node tools/world/prove.mjs --photos`:** every check at once, one yes or no each, and a photo of each kind of warning from the player's eyes. `--only=name` repeats one.

**Measure before you touch, and measure after.** When something looks wrong, do not tweak and look again: find the number that defines it, write the cheapest check that catches it everywhere, fix it in the piece that creates it, and leave the check behind. What each question is answered with:

| Question | Deterministic answer |
|---|---|
| Two textures overlap and flicker | `tools/world/flicker.mjs` finds them; `planes.mjs` separates them while building |
| A corner, fence, tuft or prop floats | `tools/world/support.mjs` finds it; `seat.mjs` seats it while building |
| A post hangs, a wall cuts a window, furniture or a wall is missing a side, you can see inside something | `tools/world/carpentry.mjs` finds it from every spot the player can stand on |
| How each warning looks to the player | pipe any validator with `--all` into `tools/world/preview/spots.mjs`: one contact sheet |
| A mesh could vanish in the engine: vertices that are not numbers | `check.mjs` finds them, `who.mjs --nan` names the line |
| Which line of code builds what is at this point | `tools/world/who.mjs x y z [radius] [material]` |
| A hole, a drop, a trap, a way out, something out of reach | `tools/world/flood.mjs`, `reach.mjs` |
| What is at this point of the map | `tools/world/what.mjs zone x y z radius`, `plan.mjs` |
| Is it too expensive to draw | `tools/world/cost.mjs 40`: triangles and draw calls from 140 viewpoints at each quality |
| A character slides, explodes or clips | `tools/world/preview/motion.mjs --check`: at 30, 60 and 144 steps per second |
| How a cutscene looks through the player's eyes | `tools/world/preview/motion.mjs --catch=…`: the real script, photographed frame by frame |
| Can the game be finished, by every route and ending | `tools/gdsim/campaign.mjs --end=… --under --market --school --back --seed=N --diff=N` |
| Is he fair | the same with `--seed=5,7,12,21` and `--diff=2`: in run zero the bot is never caught, so it hides respawn and chase bugs. More than six catches in one chapter is a bug |
| What the author noted while playing (F3, key 9) | `build/fallos/fallos.jsonl`: photo, eye, aimed point (`mira_a`, feed it to `who.mjs`), metre, flags and seed |
| Does the F3 panel still do what it says | `tools/gdsim/debug.mjs`: presses every command and stands on all 36 places. New place: `tools/world/shortcuts.mjs` |
| Does a line repeat or come late | `campaign.mjs --voices` |
| Does a sound clip, click or loop badly | `tools/world/check_audio.mjs` |

## Vision & Scope
- First-person narrative mystery and psychological horror in a fictional Japanese coastal village, from sunny train ride to night to dawn. One continuous world, eight chapters, 75 to 100 minutes. The route moves forward with the time of day; six optional places, five lost belongings that cross the map, one night as a seven-year-old and four endings open it up. No combat.
- Core verbs: walk, ride, look, compare the notebook with the place, count and order, manage the lantern, hide, lure, return what was lost.
- Silence is the default and music the exception: it plays once and rests (`Tuning.MUSIC_REST`). Try a place without music before adding any.
- Engine: Godot 4.8-stable, typed GDScript, Forward+, Direct3D 12 on Windows, Jolt Physics. No ray tracing.
- Target: Windows first (Steam and itch.io), 1080p at 60 FPS on a mid-range GPU (16.6 ms). Profile conservatively; the dev machine is an RTX 4060.
- Non-goals: combat, RPG inventory, crafting, open world, crowds, facial rigs, multiplayer, cheap jump-scares, real brands or logos, paid tools or assets without asking.

## Source of Truth
- `game/00` summary · `01` architecture and commands · `02` art · `03` controls and mechanics · `04` assets and audio · `05` story, chapters, the Conductor · `06` status and roadmap · `07` finishing the Conductor in Blender · `08` full guide with solutions (`guide.mjs --write` rebuilds its tables) · `09` what to test by hand · `arte/` own art to reuse. New reference videos go in `game/videos/` with a row in `game/refs/REFERENCIAS.md`.
- These files describe the game as it is now. No session logs and no previous versions: Git keeps the history. Update them in the same change that makes them wrong.
- General knowledge lives in `docs/01`–`10`.

## The World Is Generated
- Edit the source in `tools/world/*.mjs`, then rebuild. Never hand-edit `assets/world/`, `assets/materials/`, `config/lighting_presets/` or `src/world/regions/`. If a region scene was retouched in the editor, build with `--keep-scenes`.
- The Conductor (bones, sculpture, poses) is `tools/world/conductor.mjs`. Never rename his bones: the game finds them by name.
- Placement of every note, puzzle, animal and trigger is in `tools/world/story.mjs`. The route, chapters and time of day are in `tools/world/layout.mjs`.

## Commands (run before claiming "done")
- World: `node tools/world/build.mjs` (`--fast` while working; `--fast --story` after touching only `story.mjs` or a prop, 5 to 15 s; `--only=zone`), then `node tools/world/prove.mjs` (`todo demostrado`), which runs `check.mjs` (`mundo válido`), `flicker.mjs` (`nada parpadea`), `reach.mjs` (`alcance correcto`), `flood.mjs` (`mapa cerrado`: no holes, drops, traps or ways out), `support.mjs` (`todo apoya`), `carpentry.mjs` (`todo encaja`), scripts, texts, audio and one campaign.
- Campaign without the engine: `node tools/gdsim/campaign.mjs build/api/extension_api-4-8.json --end=give|board|ask|home`.
- Look: a short script in `build/` using `tools/world/preview/stage.mjs`, then read its `_hoja.jpg`. Whole route: `node tools/world/preview/walk.mjs 40`, then `shot.mjs build/shots '^w'`. Store, reference and art images: `node tools/world/preview/gallery.mjs`; run it after visual changes so no stale image stays.
- Scripts without the engine: `python3 tools/gdcheck.py <extension_api.json>`. Texts: `python3 tools/check_strings.py`. Audio files: `node tools/world/check_audio.mjs`.
- Import: `godot --headless --path . --import`
- Scripts: `godot --headless --path . --script .agents/skills/godot-gdscript/assets/check_scripts_compile.gd`
- Shaders: `godot --headless --path . --script res://src/tests/compile_shaders.gd`
- Rules and UI: `godot --headless --path . --script res://src/tests/test_gameplay_rules.gd` and `.../test_ui_layout.gd`
- Export: `godot --headless --export-release "Windows Desktop" build/win/SummerTide.exe`. The preset must include `*.json, *.csv`.

## World Rules
- One continuous world. Light, ambience, chapters and checkpoints are functions of distance along the route. Nothing appears, disappears or changes in view of the player.
- Everything touches what holds it up. `seat.mjs` closes small gaps while building; fix the rest in the piece that creates them.
- No coplanar faces and no 3D texture without mipmaps. Fix geometry or import settings, never depth bias. `flicker.mjs` proves it for every orientation.
- Parallax relief only on cobble, stone and gravel (`relief` in `materials.mjs`; height map from `relief.mjs` or `textures.mjs`), high and ultra only.
- Paths are curves and junctions are one shape. What is seen from one metre away has real shape.
- No stretch longer than 60 m with the same view. Whatever is added tells something about the place.
- The cold teal light belongs to the Conductor only. He is always heard before he is seen.

## Code Rules
- All tuning numbers live in `config/tuning.gd`.
- State is flags in `GameState`; objects set them, gates and apparitions listen. Communicate through `EventBus`, never by calling UI or audio nodes from gameplay.
- Simulation at 60 Hz with physics interpolation. No per-frame allocations in hot loops.
- Every visible string is a key in `config/i18n/strings.csv`, in all nine languages, with room for 30% longer text. Spanish is the original. After changing `vo.*` lines, run `python3 tools/export_vo_script.py`.
- Anything that varies between runs goes through `RunVariation`; written clues and solutions must read the same data. Run zero is canonical.
- Every action answers with sound and movement. Never rely on color alone or sound alone.
- Code comments in Spanish, short, about what the code does now. Identifiers in English.

## Housekeeping
- Screenshots, plans and throwaway scripts go in `build/`. Delete the ones that no longer serve when a task closes, and keep only the before/after that a document links.
- `game/06` opens with where the work stands. Mark each item closed the moment it is proven, with how, so nobody checks it again.

## Honesty
- Say what was verified, how, and what was not. Never report engine behaviour that was not run in the engine.
- Prove a new check by making it fail on purpose once. When someone finds a flaw by eye, add the check that would have caught it.

## Safety
- Never commit, push or rewrite history without explicit permission. Commit a working state before large changes.
- Never install skills, plugins or packages without asking (`docs/06`). Never use `-g` or `-y`.
- Record licence and origin of every asset in `CREDITS.md` the day it enters, including AI provenance for Steam's disclosure.
- Preserve `res://` paths and `.uid` files. File names are case-exact.
