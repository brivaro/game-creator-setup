# Project Rules — Summer Tide

For any game-development task, load the `router` skill first and follow the skill it points to. Skills live in `.agents/skills/`; if your client does not list them, open `.agents/skills/<name>/SKILL.md` directly.

**Default working loop: `.agents/skills/godot-seamless-world/`.** Use it for every visual, level, model or shader change, and whenever you need to see or check something: it builds, validates and photographs the real world with WebGL in seconds, from one command and one image. Reach for the Godot or Blender MCP servers only for what they alone can answer (play feel, collisions in motion, frame time, audio, hand sculpting). Read its `references/probar-con-webgl.md` before the first capture.

Before changing gameplay or visuals, read `game/00_GDD_RESUMEN.md`, the `game/*.md` doc for the area, and the images in `game/refs/`.

## Vision & Scope
- Linear first-person narrative mystery in a fictional Japanese coastal village, from sunny train ride to night to dawn. One continuous world, eight chapters, about one hour. No combat.
- Core verbs: walk, ride, look, compare the notebook with the place, count and order, manage the lantern, hide, lure.
- Engine: Godot 4.8-stable, typed GDScript, Forward+, Direct3D 12 on Windows, Jolt Physics. No ray tracing.
- Target: Windows first (Steam and itch.io), 1080p at 60 FPS on a mid-range GPU (16.6 ms). Profile conservatively; the dev machine is an RTX 4060.
- Non-goals: combat, RPG inventory, crafting, open world, crowds, facial rigs, multiplayer, cheap jump-scares, real brands or logos, paid tools or assets without asking.

## Source of Truth
- `game/00` summary · `01` architecture and commands · `02` art · `03` controls and mechanics · `04` assets and audio · `05` story, chapters, the Conductor · `06` status and roadmap · `07` finishing the Conductor in Blender · `arte/` own art to reuse.
- These files describe the game as it is now. No session logs and no previous versions: Git keeps the history. Update them in the same change that makes them wrong.
- General knowledge lives in `docs/01`–`10`.

## The World Is Generated
- Edit the source in `tools/world/*.mjs`, then rebuild. Never hand-edit `assets/world/`, `assets/materials/`, `config/lighting_presets/` or `src/world/regions/`. If a region scene was retouched in the editor, build with `--keep-scenes`.
- The Conductor (bones, sculpture, poses) is `tools/world/conductor.mjs`. Never rename his bones: the game finds them by name.
- Placement of every note, puzzle, animal and trigger is in `tools/world/story.mjs`. The route, chapters and time of day are in `tools/world/layout.mjs`.

## Commands (run before claiming "done")
- World: `node tools/world/build.mjs` then `node tools/world/check.mjs` (must end with `mundo válido`) and `node tools/world/reach.mjs` (`alcance correcto`: interiors walk, objects reachable, nothing floats).
- Look: a short script in `build/` using `tools/world/preview/stage.mjs`, then read its `_hoja.jpg`. Whole route: `node tools/world/preview/walk.mjs 40`, then `shot.mjs build/shots '^w'`. Store, reference and art images: `node tools/world/preview/gallery.mjs`; run it after visual changes so no stale image stays.
- Scripts without the engine: `python3 tools/gdcheck.py <extension_api.json>`. Texts: `python3 tools/check_strings.py`. Audio files: `node tools/world/check_audio.mjs`.
- Import: `godot --headless --path . --import`
- Scripts: `godot --headless --path . --script .agents/skills/godot-gdscript/assets/check_scripts_compile.gd`
- Shaders: `godot --headless --path . --script res://src/tests/compile_shaders.gd`
- Rules and UI: `godot --headless --path . --script res://src/tests/test_gameplay_rules.gd` and `.../test_ui_layout.gd`
- Export: `godot --headless --export-release "Windows Desktop" build/win/SummerTide.exe`. The preset must include `*.json, *.csv`.

## World Rules
- One continuous world. Light, ambience, chapters and checkpoints are functions of distance along the route. Nothing appears, disappears or changes in view of the player.
- No coplanar faces and no 3D texture without mipmaps. Fix geometry or import settings, never depth bias.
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

## Honesty
- Say what was verified, how, and what was not. Never report engine behaviour that was not run in the engine.
- Prove a new check by making it fail on purpose once. When someone finds a flaw by eye, add the check that would have caught it.

## Safety
- Never commit, push or rewrite history without explicit permission. Commit a working state before large changes.
- Never install skills, plugins or packages without asking (`docs/06`). Never use `-g` or `-y`.
- Record licence and origin of every asset in `CREDITS.md` the day it enters, including AI provenance for Steam's disclosure.
- Preserve `res://` paths and `.uid` files. File names are case-exact.
