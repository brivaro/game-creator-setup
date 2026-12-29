# 05 — Plantilla de reglas del proyecto (`AGENTS.md`, `CLAUDE.md`, `GEMINI.md`)

Copia este bloque en la raíz de cada juego nuevo y rellénalo al terminar la entrevista del **Paso 0** descrito en `README.md`. Mantén el archivo resultante **por debajo de 200 líneas**.

```markdown
# Project Rules — [NOMBRE DEL JUEGO]

For any game-development task, load the `router` skill first and follow the skill it points to.
Before writing gameplay code or changing visuals, read `game/00_GDD_RESUMEN.md` (plus the active `game/*.md` doc for your current phase), inspect reference images in `game/refs/` (if present), and consult `docs/04_DICCIONARIO_PULIDO_ESTILOS_Y_OPTIMIZACION.md`.

## Vision & Scope
- Genre / Core Verb: [completado tras entrevista]
- Engine & Pinned Version: [versión real instalada y verificada]
- Target Platform & Perf Budget: [completado tras entrevista]
- Visual Style Preset: [preset exacto de docs/04]
- Riskiest Assumption / Core Fun Hypothesis: [qué 1 hipótesis se valida primero en graybox antes de añadir contenido]
- Non-goals (Anti-Scope Creep): [lista estricta de qué NO entra]

## Planning Source of Truth (`game/`)
- `game/00_GDD_RESUMEN.md`: Visión, core loop, non-goals y checklist maestro de fases.
- `game/01_ARQUITECTURA_Y_STACK.md`: Motor fijado, estructura, comandos de test/build y MCPs activos.
- `game/02_DIRECCION_ARTE_Y_SHADERS.md`: Paleta 60-30-10, iluminación y reglas visuales exactas.
- `game/03_3C_MECANICAS_Y_GAME_FEEL.md`: Cámara, personaje, controles, valores de tuning y juice.
- `game/04_ASSETS_ANIMACION_Y_AUDIO.md`: Inventario de modelos/sprites, animación, VFX y audio.
- `game/05_NIVELES_IA_Y_PROGRESION.md`: Métricas espaciales, enemigos/bots, niveles y guardado.
- `game/06_ROADMAP_FASES_Y_QA.md`: Estado actual, qué está sin probar, próximos pasos y criterios "Done".
- `game/refs/`: Capturas e imágenes de referencia visual (moodboard, paleta, siluetas, UI).
- Keep `game/*.md` updated at the end of every phase or milestone.

## Exact Commands (Run to Verify Before Claiming "Done")
- Run / Syntax / Headless tests: `[comando exacto]`
- Playtest / Screenshots: `[comando exacto]`
- Export / Build: `[comando exacto]`

## Architecture & Tuning Rules
- Keep ALL gameplay tuning numbers centralized in `config/` (`config/tuning.*` for small games, or split files like `config/player.*`, `config/combat.*`, `config/camera.*` if it grows) — never scattered magic numbers.
- Keep `src/` decoupled: Input -> Simulation (fixed timestep 60Hz + physics interpolation) -> Presentation (VFX/SFX/UI via signals/events).
- Include a debug toggle (`?debug=1` or F3) exposing FPS, draw calls, entity count, and tuning sliders, plus deterministic agent test switches (autoplay bot + frame-stepping + instant reset) so visual and gameplay changes can be screenshot-verified.
- One continuous world: light, ambience, chapters and checkpoints are functions of distance along the route. Nothing appears, disappears or changes in view of the player.
- No coplanar faces and no 3D texture without mipmaps. Fix geometry or import settings, never depth bias.
- Run the world validator before taking screenshots; every rule it enforces has been proven to catch a deliberate failure.
- Pool bullets, VFX, floating damage text, and frequent enemies (zero per-frame heap allocations in hot loops).

## Visual, Audio & UI Quality Gate (Never Ship Raw Defaults)
- Follow the 60-30-10 color rule and strong figure-ground silhouette separation.
- Use exact rendering, lighting, foliage, and optimization terms from `docs/01` and `docs/04` instead of vague adjectives ("realistic", "cozy", "nice").
- Every primary player action MUST have: anticipation/animation cue, SFX with pitch/volume variation (±5–12%), visual particle/trail/decal response, and subtle camera/UI feedback.
- Audio buses: Master, Music, SFX, Ambience, UI (dB sliders, trimmed silence transients, sidechain ducking where needed).
- UI/UX: no default engine font in final builds; keep safe areas, clear hierarchy, hover/pressed/focus states for keyboard/gamepad, pause & settings menus, and accessibility sliders (screen shake 0–100%, volume per bus).
- Game Thinking, Accessibility & i18n: teach the core verb in the first 10–30 s via affordances/signifiers (no text walls); run a grayscale value check for figure-ground clarity; never rely on color alone for threats/goals (add shape, icon or sound); externalize visible strings as i18n keys (`ui.menu.play`) with +30% layout headroom.

## 3D Asset & Safety Discipline
- Normalize imported 3D assets: real scale (`1u = 1m`), pivot at base/feet, consistent forward axis for the active engine, and simple primitive/convex colliders on dynamic bodies (never heavy trimesh).
- Never guess APIs from old engine versions; check the pinned installed version docs (`context7` or loaded skills) first (e.g., Three.js r188+ removed `GTAOPass`/`SSAOPass`/`SSRPass`/`Water2` in favor of node equivalents inside `PostProcessing`/`RenderPipeline`).
- In Unity, never move/delete assets without their `.meta` files, and never mix deprecated in-editor `com.unity.ai.assistant` MCP with community `unity-mcp` (prefer **Unity CLI**). In Godot, preserve `res://` paths and `.uid` files.
- Never install external skills automatically with `-g` or `-y`; install only local project skills (`.agents/skills/` + `skills-lock.json`) after human review (`docs/06_SKILLS_Y_SEGURIDAD.md`).
- Keep all file/asset paths case-exact for Linux/Web exports. Track licenses/attributions in `CREDITS.md` and note whether player-facing AI assets are pre-generated or live-generated (for Steam Section 3 disclosure).
- Commit working milestones in Git before big refactors, asset replacements, or MCP batch edits.
- State what was verified, how, and what was not. Never report engine behaviour that was not run in the engine.
- `game/*.md` describes the game as it is now. No session logs, no previous versions: Git keeps the history.
- Work in clean phases (1 phase = 1 session). Stop and ask before installing external plugins/packages, spending paid asset credits, or exceeding the pass/time budget.
```

> 👉 **Siguiente paso:** Para el arranque limpio con Git LFS y `game/refs/`, el protocolo interactivo de entrevista (**Paso 0**), las plantillas de los 7 documentos dentro de `game/` y el playbook de ejecución (**Fases 1 a 6**), sigue **`README.md`**. Para publicar, `docs/09`.