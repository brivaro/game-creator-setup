# 🎮 Game Creator Setup — Guía Paso a Paso con IA (Diciembre 2026)

Este repositorio es tu **kit maestro reutilizable** para crear videojuegos pulidos con agentes de IA (Claude Code, Codex CLI, Google Antigravity, Cursor, OpenCode, etc.), evitando código genérico («AI slop») y manteniendo el control de diseño, estilo visual, *game feel* y rendimiento.

## 🗂️ Cómo está organizado este kit
- **`AGENTS.md` / `CLAUDE.md` / `GEMINI.md`**: Reglas permanentes del proyecto activo (<200 líneas) que el agente lee en cada sesión.
- **`docs/` (tu biblioteca de teoría y vocabulario):**
  - `01_FRASES_Y_REPOS_DE_LOS_VIDEOS.md`: Las 12 palabras PBR realistas, las 12 palabras de iluminación Cozy, receta AAA de pasto/follaje, arquitectura web/voxel y repos clave (`Jolt`, `Effekseer`, `godot_voxel`, `OpenGame`, `awesome-gamedev-agent-skills`, `find-skills`).
  - `02_HERRAMIENTAS_SKILLS_Y_CONFIG_2026.md`: Modelos, skills, instalación local de MCP/CLI por motor (Godot 4.8, Unreal 5.9, Unity 6.7 LTS, Blender 5.3, Blockbench, Three.js r188) y herramientas de assets/animación/VFX/audio.
  - `03_STACKS_POR_TIPO_DE_JUEGO.md`: Qué motor y stack elegir según el género y tamaño del juego.
  - `04_DICCIONARIO_PULIDO_ESTILOS_Y_OPTIMIZACION.md`: 10 presets visuales listos para copiar, 3C, *juice*, vocabulario de animación y checklist de optimización.
  - `05_PLANTILLAS_PARA_OTRA_IA.md`: Plantilla base de reglas (`CLAUDE.md` / `AGENTS.md` / `GEMINI.md`) para copiar en la raíz de cada juego nuevo.
- **`game/` (se genera por proyecto tras el Paso 0):** Carpeta modular con la planificación concreta del videojuego que vas a construir.
- **`skills/`:** Skills instaladas para tus agentes (`router`, `game-loop`, `game-docs`, etc.).

---

## 🧭 PASO 0 — Receta Interactiva: Haz que la IA te entreviste y cree la carpeta `game/`

**Nunca empieces pidiendo el videojuego o el código directamente.** Cuando abras un proyecto nuevo con tu agente (Claude Code, Codex, Antigravity, Cursor), copia `docs/05_PLANTILLAS_PARA_OTRA_IA.md` como base en la raíz (`AGENTS.md` / `CLAUDE.md`) y pégale este **Prompt Maestro de Entrevista**:

> **📋 COPIAR Y PEGAR COMO PRIMER MENSAJE EN UN JUEGO NUEVO:**
>
> *"Lee primero `README.md`, todos los documentos de referencia en `docs/01` a `docs/04` y la plantilla de reglas en `docs/05_PLANTILLAS_PARA_OTRA_IA.md`.*
> *No escribas todavía código del juego ni crees escenas. Actúa como mi **Director Creativo + Lead Tech Artist + Producer** y guíame paso a paso usando el protocolo de entrevista de `README.md`.*
> *Hazme las preguntas **bloque a bloque** (de 1 bloque por turno, máximo 5 preguntas por mensaje). Para cada pregunta, dame **2–3 opciones concretas recomendadas** por si quiero responder rápido o decirte 'elige tú'.*
> *Cuando terminemos los 6 bloques:*
> *1. Crea y rellena toda la carpeta `game/` con los documentos modulares `00_GDD_RESUMEN.md` a `06_ROADMAP_FASES_Y_QA.md` siguiendo exactamente las plantillas de este `README.md` y apoyándote en la teoría de `docs/01`–`04`.*
> *2. Actualiza `AGENTS.md` (y `CLAUDE.md` / `GEMINI.md` si aplica) con las decisiones finales, comandos de test y presupuestos exactos.*
> *3. Muéstrame un resumen final y espera mi aprobación antes de arrancar la Fase 1."*

---

### Guion de los 6 Bloques que la IA te irá preguntando

1. **Bloque 1 — Idea, Verbo Estrella y Alcance (Core Loop & Anti-Scope):**
   - ¿Qué fantasía o premisa tiene el juego en 1 frase? *(o pídeme 3 conceptos si aún no tienes tema).*
   - ¿Cuál es el **verbo principal** (lo que haces el 80% del tiempo: gancho+disparo, parry, derrape, puzzle de bloques, excavar)?
   - ¿Duración de partida/sesión y estructura? *(arcade 3 min, roguelike por runs, 5 niveles artesanales, diorama sandbox).*
   - ¿Qué 1 o 2 juegos reales son tu referencia de sensación o estética?
   - **Anti-Scope Creep:** ¿Qué confirmas que **NO** tendrá esta versión? *(ej. sin multijugador, sin crafting, sin mundo abierto, sin historia larga).*

2. **Bloque 2 — Motor, Plataforma, Modo de Inicio y Herramientas (`docs/02` y `03`):**
   - ¿Dónde quieres que se juegue primero? *(PC/Steam, navegador web / itch.io / Mable, móvil)*.
   - ¿Solo un jugador o multijugador/bots?
   - ¿Qué motor prefieres o dejo que la IA elija según tu alcance? *(Godot 4.8, Three.js r188, Unity 6.7 LTS, Unreal 5.9, Phaser 4.3).*
   - ¿Empezamos desde cero en graybox o partimos de un **One-Click Remix** sobre plantilla jugable (ej. OpenGame / starter kit)?
   - ¿Qué MCPs o herramientas tienes disponibles/instaladas en tu ordenador ahora mismo? *(ej. Blender/Blockbench MCP, `godot-ai`, Unity CLI, Unreal MCP, Playwright, PixelLab/Sprixen, ElevenLabs/Daydream, Tripo/Rodin/TRELLIS.2, Cascadeur, Effekseer).*

3. **Bloque 3 — Dirección de Arte, Iluminación y Estilo Visual (`docs/01` y `04`):**
   - Elige uno de los **10 Presets Visuales del Doc 04** *(o mezcla: ej. Cozy Rainy Diorama, Stylized PBR, Voxel por estratos, Ghost-of-Tsushima Foliage, Bodycam FPS, HD-2D, PSX Retro, Brutalist Noir)*.
   - ¿Qué paleta **60-30-10** quieres y qué contraste cálido/frío define la atmósfera? *(ej. 60% piedra azulada fría, 30% madera cálida, 10% dorado/cian para objetivos).*
   - ¿Qué técnica de iluminación manda? *(las **12 palabras PBR realistas** de Vídeos 1/4/5, las **12 palabras Cozy** del Vídeo 11, o **Cel-Shaded/Toon**).*
   - ¿Habrá elementos naturales clave como agua (cáusticas/reflejos), vegetación viva (briznas de hierba + Voronoi + viento del Vídeo 9) o lluvia/niebla volumétrica?
   - ¿Presupuesto técnico objetivo? *(ej. 60 FPS en 1080p, <150 draw calls, <35 MB si es web).*

4. **Bloque 4 — 3C (Cámara, Personaje, Controles) y *Game Feel* (`docs/04`):**
   - ¿Tipo de cámara? *(1.ª persona con viewmodel separado, 3.ª persona con push-in, isométrica/diorama, 2D con deadzone + look-ahead).*
   - ¿Sensación física al moverse? *(ágil/arcade con coyote time + jump buffer + caída rápida 1.6× | pesado/táctico | fluido/inercial).*
   - ¿Qué nivel de *juice* quieres en combate/acción? *(hit-stop 40–60ms, trauma screen shake con slider, hit-flash, estelas `Trail3D`, decals, números de daño).*
   - ¿Teclado+ratón, mando (con *deadzones* y *aim assist* opcional) o ambos?

5. **Bloque 5 — Assets, Animación, Audio, Niveles e IA:**
   - ¿Cómo generaremos el arte? *(todo código/shaders + Blender/Blockbench MCP | modelos IA Tripo/Rodin/TRELLIS.2 limpiados en Blender | PixelLab/Sprixen/Ludo.ai para 2D).*
   - ¿Animación? *(procedural + squash/stretch | AnimationTree + BlendSpace + IK + animation events | Mixamo/AccuRig/Cascadeur | Motion Matching en UE 5.9).*
   - ¿Audio y música? *(procedural WebAudio/SFX | ElevenLabs/Daydream/GameSFX MCP con 5 buses + pitch randomization + sidechain ducking).*
   - ¿Cómo son los niveles y enemigos/obstáculos? *(1 arena pulida, 3–5 salas lineales, procedural por chunks/semilla, bots con navmesh o FSM simple).*

6. **Bloque 6 — Criterios de Éxito, Fases y Verificación Automática:**
   - ¿Nivel de iteración **`Game Loop`**? *(`Quick Play` ≤3 pasadas, `Arcade` ≤8, `Overdrive` ≤16, o límite en horas).*
   - ¿Necesitamos **interruptores de test para la IA** (`?debug=1` / F3, modo bot/autoplay y avance *frame-a-frame*) para que el agente se verifique visualmente en cada fase?
   - ¿Condición de "Producto Mínimo Jugable terminado" para esta primera versión?

---

## 📁 Estructura exacta de la carpeta `game/` (Plantillas modulares)

En lugar de un documento gigante de 4.000 líneas donde la IA pierde el foco, la planificación del juego se divide en **7 archivos cortos y accionables** (compatible con la filosofía del skill `game-docs` y carga progresiva):

```text
mi-juego/
├── AGENTS.md / CLAUDE.md / GEMINI.md   <- Reglas permanentes (<200 líneas)
├── docs/                               <- Teoría fija (01 a 05, tus chuletas)
├── README.md                           <- Esta receta de trabajo
└── game/                               <- Planificación específica de ESTE juego
    ├── 00_GDD_RESUMEN.md               <- Visión, core loop, non-goals, estado global
    ├── 01_ARQUITECTURA_Y_STACK.md      <- Motor fijado, carpetas, comandos, MCPs, perf budget
    ├── 02_DIRECCION_ARTE_Y_SHADERS.md  <- Preset Doc 04, paleta 60-30-10, 12 palabras luz/follaje
    ├── 03_3C_MECANICAS_Y_GAME_FEEL.md  <- 3C, valores iniciales config/tuning.*, juice
    ├── 04_ASSETS_ANIMACION_Y_AUDIO.md  <- Inventario concreto, rigging/anim events, buses SFX
    ├── 05_NIVELES_IA_Y_PROGRESION.md   <- Métricas espaciales, blockout, enemigos/bots, guardado
    └── 06_ROADMAP_FASES_Y_QA.md        <- Checklist Fase 1..6 + Journal para retomar sesiones
```

### Plantillas exactas que la IA debe rellenar dentro de `game/`

#### 1) `game/00_GDD_RESUMEN.md`
```markdown
# 00 — GDD Resumen: [NOMBRE DEL JUEGO]
- **Pitch (1 frase):** [...]
- **Género y Verbo Estrella:** [...]
- **Referencias (1–2):** [...]
- **Core Loop (30–60 seg):** [Acción] -> [Recompensa/Feedback] -> [Escalada/Decisión] -> [Reintento rápido]
- **3 Pilares de Diseño:** 1) [...] 2) [...] 3) [...]
- **Non-Goals (Prohibido añadir en v1):** [...]
- **Condición de Éxito v1:** [...]

## Estado Maestro de Fases
- [ ] Fase 1 — Vertical Slice en Graybox (3C + reinicio instantáneo)
- [ ] Fase 2 — Game Feel & Juice
- [ ] Fase 3 — Dirección Visual, Iluminación y Shaders
- [ ] Fase 4 — Assets Modulares, Animaciones y VFX
- [ ] Fase 5 — Audio, Música y UI/UX
- [ ] Fase 6 — Profiling, Optimización y QA Adversarial
```

#### 2) `game/01_ARQUITECTURA_Y_STACK.md`
```markdown
# 01 — Arquitectura, Stack y Herramientas
- **Motor y versión fijada:** [ej. Godot 4.8 stable / Three.js r188 + Rapier3D / Unity 6.7 LTS / UE 5.9]
- **Plataforma objetivo y presupuesto:** [Resolución, FPS, ms/frame, draw calls, VRAM, peso descarga]
- **Origen:** [Desde cero en graybox | Remix desde plantilla OpenGame: ___]
- **MCPs / Skills activos en este proyecto:** [ej. `router`, `game-loop`, `game-docs`, `godot-ai`, `context7`, `playwright-mcp`...]
- **Estructura de carpetas (`src/`, `config/`, `assets/`, `tests/`):** [árbol breve]
- **Flujo de datos:** `Input` -> `Simulation (60Hz fixed + interpolation)` -> `Presentation (events/signals)`
- **Debug & Agent Test Switches:** [Tecla F3/`?debug=1`, bot/autoplay, frame-step, teletransporte/reset]
- **Comandos de verificación:** [Lint/Syntax | Headless test | Screenshot playtest | Export]
```

#### 3) `game/02_DIRECCION_ARTE_Y_SHADERS.md`
```markdown
# 02 — Dirección de Arte, Iluminación y Shaders
- **Preset base (de `docs/04`):** [Pegar preset exacto]
- **Paleta 60-30-10 (Hex):**
  - 60% Dominante ambiental: `[#...]`
  - 30% Estructural secundario: `[#...]`
  - 10% Acento exclusivo de gameplay/objetivos: `[#...]`
- **Temperatura e Iluminación (Keywords exactos de `docs/01` y `docs/04`):**
  - [Pegar aquí la receta de 12 palabras PBR y/o 12 palabras Cozy]
- **Agua / Follaje / Atmósfera (si aplica):** [ej. Vídeo 9: briznas curvas 15->7 verts, Voronoi clumping, viento 2D, GPU culling]
- **Post-procesado y Tonemapping:** [ACES / AgX, Bloom threshold, DoF, niebla]
- **Reglas anti-AI-slop & presupuesto:** [Max triángulos props/héroe, texturas 1024-2048px ORM-packed, verificación visual en 3 ángulos]
```

#### 4) `game/03_3C_MECANICAS_Y_GAME_FEEL.md`
```markdown
# 03 — 3C (Cámara, Personaje, Controles) y Game Feel
- **Cámara:** [Tipo, FOV, deadzone/look-ahead, spring-arm collision, dynamic FOV kick]
- **Personaje y Controles:** [Mapeo exacto teclado/ratón/mando, stick deadzone]
- **Mecánica Estrella + Secundarias Permitidas:** [Reglas exactas y estados]
- **Tabla inicial `config/tuning.*`:**
  | Parámetro | Valor inicial | Rango seguro | Qué ajusta |
  |---|---|---|---|
  | `move_speed` / `accel` / `friction` | [...] | [...] | [...] |
  | `coyote_time_ms` / `jump_buffer_ms` | [...] | [...] | [...] |
  | `fall_gravity_mult` | [...] | [...] | [...] |
  | `hit_stop_ms` / `trauma_decay` | [...] | [...] | [...] |
- **Contrato de Feedback (por cada acción primaria):**
  - [Acción] -> Anticipación: [...] | VFX/Trail/Decal: [...] | SFX (variantes/pitch): [...] | Cámara/UI: [...]
```

#### 5) `game/04_ASSETS_ANIMACION_Y_AUDIO.md`
```markdown
# 04 — Inventario de Assets, Animación, VFX y Audio
- **Pipeline de creación y limpieza:** [Blender/Blockbench MCP | Tripo/Rodin/TRELLIS.2 -> Blender | PixelLab/Sprixen]
- **Lista priorizada de Assets (P0 Graybox -> P1 Héroe -> P2 Entorno):**
  | Asset | Tipo | Origen/Herramienta | Presupuesto (Tris/Res/Pivote/Colisión) | Estado |
  |---|---|---|---|---|
- **Animación:** [State Machine / BlendSpace / IK / Motion Matching | Lista de clips + `animation events` exactos]
- **VFX (con pooling):** [Lista de efectos + herramienta: GPUParticles3D/Trail3D/Effekseer/ParticleFX/Niagara]
- **Audio (Buses: Master/Music/SFX/Ambience/UI):**
  - Reglas: `pitch ±5-12%`, `3+ variantes` en repetitivos, transitorios recortados, `sidechain ducking`.
  - Lista exacta de `.wav/.ogg` necesarios (SFX + música/loops con BPM/tonalidad).
```

#### 6) `game/05_NIVELES_IA_Y_PROGRESION.md`
```markdown
# 05 — Niveles, Métricas Espaciales, IA y Progresión
- **Métricas del jugador (para no hacer puertas o saltos rotos):** [Altura jugador, ancho pasillo, altura/distancia máx. de salto/gancho]
- **Estructura de niveles / mundo:** [Blockout inicial, hitos visuales/landmarks 60-30-10, puntos de reaparición]
- **Enemigos / Bots / Obstáculos:** [Roles, telégrafos claros antes de atacar, FSM/BT/NavMesh]
- **Progresión, economía y guardado:** [Qué persiste entre partidas o niveles, reinicio en <1 s]
```

#### 7) `game/06_ROADMAP_FASES_Y_QA.md`
```markdown
# 06 — Roadmap de Fases, Verificación y Journal
- **Esfuerzo `Game Loop` elegido:** [Quick Play / Arcade / Overdrive / Insane + límite]
- **Criterios "Done" por fase (Fases 1 a 6):** [Checklist verificable]
- **Plan de QA Adversarial (Fase 6):** [Spam reinicio, bordes de mapa, alta velocidad/CCD, escena de estrés FPS/VRAM]

## Journal de Sesiones (actualizar al cerrar cada sesión)
### Sesión [Fecha] — [Fase]
- **Hecho y verificado:** [...]
- **Comandos ejecutados y resultado:** [...]
- **Siguiente paso exacto al retomar:** [...]
```

---

## 🚀 Playbook de Prompts de Ejecución en 6 Fases (después de crear `game/`)

**Nunca pidas el juego entero en 1 prompt.** Una vez aprobada la carpeta `game/`, ejecuta estas **6 fases en orden** apoyándote en `game-loop` y `game-docs`:

1. **Fase 1 — Vertical Slice en *Graybox* (solo diversión, 3C y test switches):**
   > *"Lee `AGENTS.md` (o `CLAUDE.md`) y `game/00`, `01`, `03` y `05`. Antes de añadir arte final, construye un graybox jugable centrado únicamente en el verbo estrella definido en `game/00`. Pon todos los parámetros de control en `config/tuning.*`, implementa reinicio instantáneo (1 tecla) y los `agent test switches` (bot/autoplay + frame-step + `?debug=1`/F3). Ejecuta los tests/comandos de verificación, pruébalo y dime qué falla en el feel antes de pasar al arte."*

2. **Fase 2 — *Game Feel* / Juice (que se sienta adictivo todavía en cubos):**
   > *"Lee `game/03_3C_MECANICAS_Y_GAME_FEEL.md` y `docs/04` (§4.2). Sin cambiar el arte todavía, implementa la pasada completa de game-feel: `hit-stop` (sin congelar cámara/UI), `trauma-based screen shake` con slider de accesibilidad, `knockback`, `hit-flash` de 1–2 frames, `eased tweens`, `squash & stretch` / `FOV kick`, partículas de aterrizaje/impacto y `Trail3D` / ribbon en la acción principal. Verifica con pruebas automáticas que el input sigue instantáneo."*

3. **Fase 3 — Dirección Visual, Iluminación y Shaders (`docs/01` y `04`):**
   > *"Lee `game/02_DIRECCION_ARTE_Y_SHADERS.md` y `docs/01` + `04`. Aplica el preset visual elegido respetando la paleta 60-30-10 y la separación figura-fondo. Activa exactamente las técnicas acordadas (las 12 palabras PBR y/o las 12 palabras Cozy de iluminación; y si hay pasto/agua, briznas instanciadas con Voronoi + viento 2D + culling del Vídeo 9 / cáusticas). Saca capturas desde 3 ángulos (cerca, gameplay, plano general) con tus herramientas MCP/Playwright y corrige cualquier superficie plana, flotante o ilegible."*

4. **Fase 4 — Assets Modulares, Animaciones y VFX:**
   > *"Lee `game/04_ASSETS_ANIMACION_Y_AUDIO.md`. Sustituye el graybox de la lista prioritaria respetando presupuesto de triángulos, texturas ORM-packed (1024–2048px), pivote en la base y colisión simple. Configura el AnimationTree/Animator/AnimBP con Blend Spaces, cross-fades de ~0.15s, IK si aplica y `animation events/notifies` para disparar hitboxes/VFX/SFX en el frame exacto. Integra VFX con object pooling."*

5. **Fase 5 — Audio, Música y UI/UX Pulida:**
   > *"Lee la sección de audio de `game/04` y `docs/04`. Configura los 5 buses (Master/Music/SFX/Ambience/UI en dB), sidechain ducking y variación de pitch/volumen (±5–12%) con 3+ variantes en acciones frecuentes. Genera/enlaza los `.wav/.ogg` sin silencio inicial en `assets/audio/`. Ajusta menús y HUD con safe areas, anclajes responsive, transiciones con tweens, navegación con mando y opciones de accesibilidad (slider de screen shake, volumen por bus, subtítulos/indicadores)."*

6. **Fase 6 — Optimización, Profiling y QA Adversarial:**
   > *"Lee `game/06_ROADMAP_FASES_Y_QA.md` y `docs/04` (§4.4). Mide primero con una escena de estrés (CPU-bound vs GPU-bound, draw calls, VRAM, GC spikes, shader stutter) y reporta los números antes de optimizar. Aplica solo optimizaciones de alto impacto (instancing, LOD/HLOD, occlusion culling, pooling, KTX2/BC7, precarga de PSO/shaders). Después intenta romper el juego (saltar triggers, spam de reinicio, colisiones rápidas/CCD, bordes de mapa), corrige todo, ejecuta los tests en build limpia y actualiza `game/06` con el resultado final."*