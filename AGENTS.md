# Project Rules — Summer Tide (working title / codename: SummerTide)

For any game-development task, load the `router` skill first and follow the skill it points to.
Before writing gameplay code or changing visuals, read `game/00_GDD_RESUMEN.md` (plus the active `game/*.md` doc for your current phase), inspect reference images in `game/refs/` (if present), and consult `docs/04_DICCIONARIO_PULIDO_ESTILOS_Y_OPTIMIZACION.md`.

## Vision & Scope
- Genre / Core Verb: Linear scenic first-person narrative mystery & suspense (rural/coastal Japan, midday -> dusk -> night) with occasional stealth/hiding threats. Core verbs: Observe/compare diary pages against reality, interact with everyday Japanese objects, manage warm lantern light, and sneak past isolated anomalies.
- Engine & Pinned Version: Godot 4.8-stable (Standard / GDScript static typing, MIT, Forward+, Direct3D 12 default on Windows, Jolt Physics built-in). Verified on this PC: `4.8.stable.official.6b1d9928d` at `C:\Users\brian\Downloads\GODOT\Godot_v4.8-stable_win64_console.exe`; Blender `5.3.1` at `C:\Program Files\Blender Foundation\Blender 5.3\blender.exe`.
- Target Platform & Perf Budget: PC — **Windows first (Steam + itch.io)**; Linux / Steam Deck later. Target mid-range GPUs at 1080p 60 FPS stable (<16.6 ms frame time; dev machine RTX 4060 — always profile conservatively); no ray tracing; <250 visible draw calls via MultiMesh, modular kits, and lightmaps.
- Visual Style Preset: Dynamic hybrid (no ray tracing): Midday/Afternoon = Stylized PBR + Stylized Foliage (vibrant BotW/Shinkai-inspired palette, grounded urban/coastal textures, AgX tone mapping); Night = Cozy/Warm-vs-Cool atmospheric suspense (~2700K practical lights vs deep indigo night, selective HDR bloom, wet harbor reflections).
- Riskiest Assumption / Core Fun Hypothesis: Does heavy, grounded first-person walking + everyday diegetic puzzles + transitioning from bright summer heat to tense lantern-off stealth suspense feel compelling in a single linear slice (zero combat, zero cheap jump-scares)?
- Non-goals (Anti-Scope Creep): No combat/weapons, no crafting or RPG inventory, no open-world hub/backtracking, no multiplayer, no NPC crowds/facial animation rigs, no ray tracing, no paid external APIs/assets during prototype, no real Japanese brand trademarks/logos.

## Planning Source of Truth (`game/`)
- `game/00_GDD_RESUMEN.md`: Vision, core loop, non-goals, and master phase checklist.
- `game/01_ARQUITECTURA_Y_STACK.md`: Pinned Godot 4.8, folder structure, commands, MCPs, and licensing.
- `game/02_DIRECCION_ARTE_Y_SHADERS.md`: 60-30-10 palettes (Midday/Dusk/Night), caustic water, grass MultiMesh, lighting rules.
- `game/03_3C_MECANICAS_Y_GAME_FEEL.md`: Heavy/tactical 1P controller, key bindings (no conflicts), lantern stealth, diary UI, tuning.
- `game/04_ASSETS_ANIMACION_Y_AUDIO.md`: Modular Blender 5.3.1 kit, stealth silhouette, VFX, 5 audio buses, ES/EN text & subtitles plan (optional VO later).
- `game/05_NIVELES_IA_Y_PROGRESION.md`: 5 linear chapters, spatial metrics, punctual threat AI state machine, checkpoints/save.
- `game/06_ROADMAP_FASES_Y_QA.md`: Phase plan (`Arcade` <=8 passes for prototype first), Done criteria, and session Journal.
- `game/refs/`: Moodboard sorted by `01_mediodia/`, `02_atardecer_transicion/`, `03_noche_suspense/`, `04_props_y_arquitectura/`.
- Keep `game/*.md` updated at the end of every phase or milestone.

## Exact Commands (Run to Verify Before Claiming "Done")
- Import & quit smoke check: `godot --headless --path . --import` then `godot --headless --path . --quit`
- Compile all scripts (with autoloads): `godot --headless --path . --script .agents/skills/godot-gdscript/assets/check_scripts_compile.gd`
- Compile all shaders: `godot --headless --path . --script res://src/tests/compile_shaders.gd`
- Static project integrity: `python3 .agents/skills/godot-nodes-scenes/scripts/check_godot_project.py . --json`
- UI layout check: `godot --headless --path . --script res://src/tests/test_ui_layout.gd`
- Playtest / Screenshots: Live editor via `hi-godot/godot-ai` v4.6.7 MCP (connected; screenshots + input verification) or `godot --path .`
- Export / Build: `godot --headless --export-release "Windows Desktop" build/win/SummerTide.exe` (and Linux template later)

## Architecture & Tuning Rules
- Centralize ALL gameplay tuning numbers (walk/crouch/sprint speed, inertia, stair cadence, lean angle, FOV, lantern radius, stealth detection rates, head-bob, fog transitions) in `res://config/` (`tuning.gd` + `*.tres` presets) — never magic numbers.
- Keep `src/` decoupled: Input -> Simulation (fixed 60 Hz physics + physics interpolation) -> Presentation (VFX/SFX/subtitles/UI via signals).
- Include a debug toggle (`F3`) exposing FPS, draw calls, node count, chapter jump, time-of-day preview (Midday/Dusk/Night), stealth-AI visibility cone toggle, and tuning sliders, plus deterministic test switches (waypoint teleport + frame-step/scripted walk + instant checkpoint reset).
- Pool frequent VFX/particles and avoid per-frame heap allocations inside `_process` / `_physics_process`.

## Visual, Audio & UI Quality Gate
- Follow 60-30-10 color balance per time of day + run a grayscale value check for doorway, puzzle, and threat legibility.
- Use exact rendering, foliage, lighting, and optimization vocabulary from `docs/01` and `docs/04` (never vague adjectives).
- Primary actions (footstep, lean, crouch, toggle lantern, open/flip diary, examine, insert coin, pull lever) require anticipation/animation cue, SFX with 3+ variants & ±5–12% pitch/volume variation, visual feedback, and subtle camera/UI response.
- Audio buses: `Master`, `Music`, `SFX`, `Ambience`, `UI` (dB sliders, trimmed silence transients, sidechain ducking for protagonist VO and key sound clues).
- UI/UX: Custom OFL display + body fonts in final builds (`Shippori Mincho` + `Noto Sans`, no default Godot font); safe areas; hover/pressed/focus states for keyboard + full gamepad; pause & settings menus (bus volumes, sensitivity, head-bob 0–100%, screen shake 0–100%, hold-vs-toggle crouch/lean/sprint, invert Y, fullscreen, subtitles). v1 uses ES/EN text & subtitles only; optional VO (recorded or local AI) may be added later.
- Onboarding, Accessibility & i18n: Teach controls in the first 10–30 s on the moving train via affordances/signifiers (no text walls). Never rely on color alone for clues or stealth danger (pair with silhouette, icon, audio cue, or breathing). Externalize ALL visible strings and subtitles as i18n keys (`ui.*`, `vo.*`, `journal.*`, `clue.*`) in ES + EN with +30% layout headroom.

## 3D Asset & Safety Discipline
- Normalize imported GLB assets: `1u = 1m`, pivot at base/feet, `-Z` forward / `Y-up`, simple primitive/convex colliders (never heavy moving trimesh), case-exact filenames, preserve `res://` paths and `.uid` files.
- Verify Godot 4.8 APIs via `context7` or loaded skills before coding version-specific nodes (`AreaLight3D`, `Trail3D`, contact shadows).
- Fictionalize all real Japanese train lines, stations, signage, and product labels (no real trademarks/logos).
- Local project skills only (`.agents/skills/` + `skills-lock.json`); never install with `-g` or `-y`.
- Track licenses and AI provenance (`Pre-Generated` VO/audio if applicable) in `CREDITS.md` for Steamworks Section 3 disclosure.
- Commit working milestones in Git (+ Git LFS) before big refactors, asset replacements, or MCP batch edits.
- Work in clean phases (1 phase = 1 session / updated Journal). Stop and ask before installing external plugins, spending money, or exceeding the pass budget.