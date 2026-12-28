# Project Rules — [NOMBRE DEL JUEGO]

For any game-development task, load the `router` skill first and follow the skill it points to.

## Vision & Scope
- Genre / Core Verb: [ej. FPS parkour de 1 mecánica: gancho + impulso]
- Engine & Pinned Version: [ej. Godot 4.8 stable / UE 5.9 / Three.js r187 + Rapier3D]
- Target Platform & Perf Budget: [ej. PC 1080p 60 FPS estable; <16.6ms frame time; <150 draw calls]
- Visual Style Preset: [pegar preset exacto de docs/04_DICCIONARIO_PULIDO_ESTILOS_Y_OPTIMIZACION.md]
- Non-goals (Anti-Scope Creep): [ej. Sin crafting, sin mundo abierto, sin multijugador hasta validar el core loop]

## Exact Commands (Run to Verify Before Claiming "Done")
- Run / Test headless: `[ej. godot --headless --path . -s res://tests/run_tests.gd  |  npm run build && npm run test]`
- Playtest / Screenshots: `[ej. playwright / ziva run_scene / test switch --bot]`
- Export / Build: `[comando exacto]`

## Architecture & Tuning Rules
- Put ALL gameplay tuning numbers (speed, gravity, coyote time, damage, camera shake, FOV) in ONE central config/Resource file (`config/tuning.*`), never scattered magic numbers.
- Keep `src/` decoupled: Input -> Simulation (fixed timestep 60Hz) -> Presentation (VFX/SFX/UI via events/signals).
- Include a debug toggle (`?debug=1` or F3) exposing FPS/draw calls/tuning sliders and a deterministic frame-step/bot test switch so visual changes can be screenshot-verified.
- Pool bullets, VFX, floating damage text, and frequent enemies (zero per-frame heap allocations in hot loops).

## Visual & Audio Quality Gate (Never Ship Raw Defaults)
- Read `docs/04_DICCIONARIO_PULIDO_ESTILOS_Y_OPTIMIZACION.md` before any graphics, feel, animation, audio, or optimization pass.
- Every primary player action MUST have: anticipation/animation cue, sound with pitch variation, visual particle/trail response, and subtle camera/UI feedback.
- Audio buses: Master, Music, SFX, Ambience, UI (dB sliders, trimmed silence transients).

## Safety & Version Discipline
- Never guess APIs from old engine versions; check the pinned version docs/skills first.
- In Unity, never move/delete assets without their `.meta` files. In Godot, check `res://` paths/UIDs.
- Commit working milestones before big refactors or Blender Python MCP scripts.
- Stop and ask before installing external plugins/packages or exceeding the pass/time budget.