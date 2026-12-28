# Project Rules — [NOMBRE DEL JUEGO]

For any game-development task, load the `router` skill first and follow the skill it points to.
Before writing gameplay code or changing visuals, read `game/00_GDD_RESUMEN.md` (plus the active `game/*.md` doc for your current phase) and `docs/04_DICCIONARIO_PULIDO_ESTILOS_Y_OPTIMIZACION.md`.

## Vision & Scope
- Genre / Core Verb: [ej. FPS parkour de 1 mecánica: gancho + impulso | Cozy diorama puzzle]
- Engine & Pinned Version: [ej. Godot 4.8 stable | UE 5.9 | Unity 6.7 LTS | Three.js r188 + Rapier3D]
- Target Platform & Perf Budget: [ej. PC 1080p 60 FPS estable; <16.6ms frame time; <150 draw calls | Web <35 MB]
- Visual Style Preset: [pegar preset exacto de docs/04_DICCIONARIO_PULIDO_ESTILOS_Y_OPTIMIZACION.md]
- Non-goals (Anti-Scope Creep): [ej. Sin crafting, sin mundo abierto, sin multijugador hasta validar el core loop]

## Planning Source of Truth (`game/`)
- `game/00_GDD_RESUMEN.md`: Visión, core loop, non-goals y checklist maestro de fases.
- `game/01_ARQUITECTURA_Y_STACK.md`: Motor, estructura, comandos de test/build y MCPs activos.
- `game/02_DIRECCION_ARTE_Y_SHADERS.md`: Paleta 60-30-10, iluminación y reglas visuales exactas.
- `game/03_3C_MECANICAS_Y_GAME_FEEL.md`: Cámara, personaje, controles, valores de tuning y juice.
- `game/04_ASSETS_ANIMACION_Y_AUDIO.md`: Inventario de modelos/sprites, animación, VFX y audio.
- `game/05_NIVELES_IA_Y_PROGRESION.md`: Métricas espaciales, enemigos/bots, niveles, guardado.
- `game/06_ROADMAP_FASES_Y_QA.md`: Plan por fases, criterios "Done" y Journal para retomar sesiones.
- Keep `game/*.md` updated at the end of every phase or milestone.

## Exact Commands (Run to Verify Before Claiming "Done")
- Run / Syntax / Headless tests: `[ej. godot --headless --path . --check-only --script ... | npm run build && npm run test]`
- Playtest / Screenshots: `[ej. playwright-mcp / godot-ai playtest / unity eval / test switch --bot --step-frame]`
- Export / Build: `[comando exacto]`

## Architecture & Tuning Rules
- Put ALL gameplay tuning numbers (speed, gravity, coyote time, jump buffer, recoil, FOV, damage, camera shake) in ONE central config/Resource file (`config/tuning.*`), never scattered magic numbers.
- Keep `src/` decoupled: Input -> Simulation (fixed timestep 60Hz + physics interpolation) -> Presentation (VFX/SFX/UI via signals/events).
- Include a debug toggle (`?debug=1` or F3) exposing FPS, draw calls, entity count, and tuning sliders, plus deterministic agent test switches (bot/autoplay + frame-stepping + state reset) so visual and gameplay changes can be screenshot-verified.
- Pool bullets, VFX, floating damage text, and frequent enemies (zero per-frame heap allocations in hot loops).

## Visual & Audio Quality Gate (Never Ship Raw Defaults)
- Follow the 60-30-10 color rule and strong figure-ground silhouette separation.
- Never replace specific rendering/lighting techniques with vague "make it realistic/cozy" guesses; use the exact shaders, PBR maps, lighting terms, and foliage rules in `docs/01` and `docs/04`.
- Every primary player action MUST have: anticipation/animation cue, sound with pitch/volume variation (±5–12%), visual particle/trail/decal response, and subtle camera/UI feedback.
- Audio buses: Master, Music, SFX, Ambience, UI (dB sliders, trimmed silence transients, sidechain ducking where needed).

## Safety & Version Discipline
- Never guess APIs from old engine versions (e.g., removed Three.js r188 passes, Godot 3.x syntax, legacy Unity Built-in/Input Manager, deprecated UE5.4-5.7 cvars); check pinned docs via `context7` or loaded skills first.
- In Unity, never move/delete assets without their `.meta` files; never mix `com.unity.ai.assistant` with community `unity-mcp`. In Godot, preserve `res://` paths and `.uid` files.
- Commit working milestones in Git before big refactors, asset replacements, or Blender/Godot MCP batch edits.
- Stop and ask before installing external plugins/packages, spending paid generation credits, or exceeding the pass/time budget.