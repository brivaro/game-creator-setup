# DOCUMENTO 5 — `05_PLANTILLAS_PARA_OTRA_IA.md`
## Plantilla base de reglas del proyecto (`AGENTS.md` / `CLAUDE.md` / `GEMINI.md`)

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
- Non-goals (Anti-Scope Creep): [lista estricta de qué NO entra]

## Planning Source of Truth (`game/`)
- `game/00_GDD_RESUMEN.md`: Visión, core loop, non-goals y checklist maestro de fases.
- `game/01_ARQUITECTURA_Y_STACK.md`: Motor fijado, estructura, comandos de test/build y MCPs activos.
- `game/02_DIRECCION_ARTE_Y_SHADERS.md`: Paleta 60-30-10, iluminación y reglas visuales exactas.
- `game/03_3C_MECANICAS_Y_GAME_FEEL.md`: Cámara, personaje, controles, valores de tuning y juice.
- `game/04_ASSETS_ANIMACION_Y_AUDIO.md`: Inventario de modelos/sprites, animación, VFX y audio.
- `game/05_NIVELES_IA_Y_PROGRESION.md`: Métricas espaciales, enemigos/bots, niveles y guardado.
- `game/06_ROADMAP_FASES_Y_QA.md`: Plan por fases, criterios "Done" y Journal para retomar sesiones.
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
- Pool bullets, VFX, floating damage text, and frequent enemies (zero per-frame heap allocations in hot loops).

## Visual, Audio & UI Quality Gate (Never Ship Raw Defaults)
- Follow the 60-30-10 color rule and strong figure-ground silhouette separation.
- Use exact rendering, lighting, foliage, and optimization terms from `docs/01` and `docs/04` instead of vague adjectives ("realistic", "cozy", "nice").
- Every primary player action MUST have: anticipation/animation cue, SFX with pitch/volume variation (±5–12%), visual particle/trail/decal response, and subtle camera/UI feedback.
- Audio buses: Master, Music, SFX, Ambience, UI (dB sliders, trimmed silence transients, sidechain ducking where needed).
- UI/UX: no default engine font in final builds; keep safe areas, clear hierarchy, hover/pressed/focus states for keyboard/gamepad, pause & settings menus, and accessibility sliders (screen shake 0–100%, volume per bus).

## 3D Asset & Safety Discipline
- Normalize imported 3D assets: real scale (`1u = 1m`), pivot at base/feet, consistent forward axis for the active engine, and simple primitive/convex colliders on dynamic bodies (never heavy trimesh).
- Never guess APIs from old engine versions; check the pinned installed version docs (`context7` or loaded skills) first.
- In Unity, never move/delete assets without their `.meta` files, and never mix deprecated in-editor `com.unity.ai.assistant` MCP with community `unity-mcp`. In Godot, preserve `res://` paths and `.uid` files.
- Keep all file/asset paths case-exact for Linux/Web exports.
- Commit working milestones in Git before big refactors, asset replacements, or MCP batch edits.
- Work in clean phases (1 phase = 1 session / updated Journal). Stop and ask before installing external plugins/packages, spending paid asset credits, or exceeding the pass/time budget.
```

> 👉 **Siguiente paso:** Para el arranque limpio con Git LFS y `game/refs/`, el protocolo interactivo de entrevista (**Paso 0**), las plantillas de los 7 documentos dentro de `game/`, el playbook de ejecución (**Fases 1 a 6**) y el checklist de publicación, sigue **`README.md`**.