# DOCUMENTO 5 — `05_PLANTILLAS_PARA_OTRA_IA.md`
## Plantilla base de reglas del proyecto (`AGENTS.md` / `CLAUDE.md` / `GEMINI.md`)

Copia este bloque en la raíz de cada juego nuevo y rellénalo al terminar la entrevista del **Paso 0** descrito en `README.md`. Mantén el archivo resultante **por debajo de 200 líneas**.

```markdown
# Project Rules — [NOMBRE DEL JUEGO]

For any game-development task, load the `router` skill first and follow the skill it points to.
Before coding or changing visuals, read `game/00_GDD_RESUMEN.md`, the relevant `game/*.md` plan, and `docs/04_DICCIONARIO_PULIDO_ESTILOS_Y_OPTIMIZACION.md`.

## Vision & Scope
- Genre / Core Verb: [completado tras entrevista]
- Engine & Pinned Version: [completado tras entrevista]
- Target Platform & Perf Budget: [completado tras entrevista]
- Visual Style Preset: [preset exacto de docs/04]
- Non-goals (Anti-Scope Creep): [lista estricta de qué NO entra]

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
- Run / Syntax / Headless tests: `[comando exacto]`
- Playtest / Screenshots: `[comando exacto]`
- Export / Build: `[comando exacto]`

## Architecture & Tuning Rules
- Put ALL gameplay tuning numbers in ONE central config/Resource file (`config/tuning.*`), never scattered magic numbers.
- Decouple Input -> Simulation (fixed 60Hz + physics interpolation) -> Presentation (VFX/SFX/UI via signals/events).
- Expose a debug toggle (`?debug=1` or F3) with FPS, draw calls, live tuning sliders, and deterministic agent test switches (autoplay bot + frame-stepping + instant reset).
- Pool bullets, VFX, floating text, and frequent enemies (zero per-frame heap allocations in hot loops).

## Visual & Audio Quality Gate (Never Ship Raw Defaults)
- Enforce the 60-30-10 color rule and strong figure-ground silhouette contrast.
- Every primary action requires: anticipation/animation cue, SFX with pitch variation (±5–12%), particles/trail/decal, and subtle camera/UI feedback.
- Audio buses: Master, Music, SFX, Ambience, UI (dB sliders, trimmed transients, sidechain ducking).

## Safety & Version Discipline
- Never guess APIs from old engine versions; check pinned docs (`context7` or loaded skills) first.
- Preserve Unity `.meta` files (and never mix `com.unity.ai.assistant` with community `unity-mcp`) and Godot `res://` / `.uid` references.
- Commit working milestones before major refactors or MCP batch operations.
- Stop and ask before installing new packages/plugins, spending paid asset credits, or exceeding the agreed pass/time budget.
```

> 👉 **Siguiente paso:** Para el protocolo interactivo de preguntas (**Paso 0**), las plantillas de los 7 archivos dentro de `game/` y los prompts de ejecución por fases (**Fases 1 a 6**), sigue la guía en **`README.md`**.