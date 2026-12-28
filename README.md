# 🎮 Game Creator Setup — Guía Paso a Paso con IA

Este repositorio es tu **kit maestro reutilizable** para crear videojuegos pulidos con agentes de IA (en terminal, IDE o flujos multiagente), evitando resultados genéricos («AI slop») y manteniendo el control sobre diseño, estilo visual, *game feel*, UI y rendimiento.

## 🗂️ Estructura del kit
- **`AGENTS.md` / `CLAUDE.md` / `GEMINI.md`**: Reglas permanentes del proyecto activo (<200 líneas) que el agente lee en cada sesión.
- **`docs/` (teoría, vocabulario y herramientas):**
  - `01_FRASES_Y_REPOS_DE_LOS_VIDEOS.md`: Técnicas clave de renderizado PBR (12 palabras), iluminación Cozy (12 palabras), follaje procedural instanciado, diorama voxel por estratos, arquitectura web con *agent test switches* y repositorios open-source esenciales.
  - `02_HERRAMIENTAS_SKILLS_Y_CONFIG_2026.md`: Perfiles genéricos de IA, repositorios de skills, configuración local MCP/CLI por motor y pipeline de assets/animación/VFX/audio.
  - `03_STACKS_POR_TIPO_DE_JUEGO.md`: Qué motor y stack elegir según el género y alcance.
  - `04_DICCIONARIO_PULIDO_ESTILOS_Y_OPTIMIZACION.md`: 10 presets visuales, 3C y *game feel*, animación, optimización/profiling, UI/UX *Anti-AI-Slop*, tabla de anti-patrones e importación 3D.
  - `05_PLANTILLAS_PARA_OTRA_IA.md`: Plantilla base de reglas (`AGENTS.md` / `CLAUDE.md` / `GEMINI.md`) para copiar en la raíz de cada proyecto nuevo.
  - `06_SKILLS_Y_SEGURIDAD.md`: Qué skills están instaladas localmente en esta base, cuáles añadir según el Paso 0 y checklist de seguridad antes de instalar skills nuevas.
- **`.agents/skills/`**: Carpeta local de skills cargables bajo demanda (con `skills-lock.json`; ver reglas de higiene y seguridad en `docs/06_SKILLS_Y_SEGURIDAD.md`).
- **`game/`** *(se genera por proyecto tras el Paso 0)*: Planificación modular específica de ese videojuego + `game/refs/`.

---

## 🧩 Cómo arrancar un proyecto nuevo desde este kit

1. **No edites este kit maestro directamente:** duplica/copia la carpeta a un directorio local nuevo (ej. `mi-nuevo-juego/`) fuera de nubes sincronizadas (evita OneDrive/Dropbox/iCloud en carpetas de motores).
2. **Inicializa Git y Git LFS desde el primer minuto:**
   - Añade el `.gitignore` propio de tu motor (`Library/`, `Temp/`, `Logs/`, `.godot/`, `node_modules/`, `dist/`, `Binaries/`, `Intermediate/`, `Saved/`).
   - Configura Git LFS para binarios pesados:
     ```bash
     git lfs install
     git lfs track "*.glb" "*.gltf" "*.fbx" "*.blend" "*.psd" "*.png" "*.tga" "*.wav" "*.ogg" "*.efkef" "*.mp4"
     ```
3. **Skills locales y auditadas (`docs/06_SKILLS_Y_SEGURIDAD.md`):** instala siempre en ámbito de **proyecto** (`.agents/skills/` + `skills-lock.json`), nunca en global (`-g`) salvo necesidad expresa. Revisa seguridad antes de añadir skills externas y activa el `router` para cargar solo las 2–3 necesarias en cada tarea.
4. **Crea `game/refs/` (muy recomendado):** guarda **2–4 capturas de referencia visual** (moodboard, paleta, tipo de iluminación, siluetas o UI). Un agente con visión obtiene resultados mucho más fieles comparando sus capturas contra imágenes reales que solo leyendo texto.

---

## 🧭 PASO 0 — Receta Interactiva: Haz que la IA te entreviste y cree la carpeta `game/`

**Nunca empieces pidiendo el juego o el código directamente.** Cuando abras tu proyecto nuevo con tu agente, copia la plantilla de `docs/05_PLANTILLAS_PARA_OTRA_IA.md` como `AGENTS.md` (y `CLAUDE.md` / `GEMINI.md` si tu cliente los prioriza) y pégale este prompt:

> **📋 COPIAR Y PEGAR COMO PRIMER MENSAJE EN UN JUEGO NUEVO:**
>
> *"Lee primero `README.md`, todos los documentos de referencia en `docs/01` a `docs/04` y la plantilla de reglas en `docs/05_PLANTILLAS_PARA_OTRA_IA.md` (y revisa cualquier imagen dentro de `game/refs/` si existe).*
> *No escribas todavía código del juego ni crees escenas. Actúa como mi **Director Creativo + Lead Tech Artist + Producer** y guíame paso a paso usando el protocolo de entrevista de `README.md`.*
> *Hazme las preguntas **bloque a bloque** (de 1 bloque por turno, máximo 5 preguntas por mensaje). Para cada pregunta, dame **2–3 opciones concretas recomendadas** por si quiero responder rápido o decirte 'elige tú'.*
> *Cuando terminemos los 6 bloques:*
> *1. Crea y rellena toda la carpeta `game/` con los documentos modulares `00_GDD_RESUMEN.md` a `06_ROADMAP_FASES_Y_QA.md` siguiendo las plantillas de este `README.md` y apoyándote en `docs/01`–`04`.*
> *2. Actualiza `AGENTS.md` (y `CLAUDE.md` / `GEMINI.md` si aplica) con las decisiones finales, versión real del motor, comandos de test y presupuestos exactos.*
> *3. Muéstrame un resumen final y espera mi aprobación antes de arrancar la Fase 1."*

---

### Guion de los 6 Bloques que la IA te irá preguntando

1. **Bloque 1 — Idea, Verbo Estrella, Hipótesis y Alcance (Core Loop & Anti-Scope):**
   - ¿Qué fantasía o **emoción objetivo (*MDA*)** tiene el juego en 1 frase? *(o pídeme 3 conceptos si aún no tienes tema).*
   - ¿Cuál es el **verbo principal** (lo que haces el 80% del tiempo: gancho+disparo, parry, derrape, puzzle de bloques, excavar) y qué **giro** lo hace distinto?
   - ¿Cómo funcionan los **3 bucles** (segundo a segundo, minuto a minuto, sesión) y qué **hipótesis más arriesgada (*Riskiest Assumption*)** debemos validar primero en *graybox*?
   - ¿Qué 1 o 2 juegos reales son tu referencia de sensación o estética?
   - **Anti-Scope Creep:** ¿Qué confirmas que **NO** tendrá esta versión? *(ej. sin multijugador, sin crafting, sin mundo abierto, sin historia larga).*

2. **Bloque 2 — Motor, Plataforma, Modo de Inicio y Herramientas (`docs/02` y `03`):**
   - ¿Dónde quieres que se juegue primero? *(PC/Steam, navegador web / itch.io / portales HTML5, móvil).*
   - ¿Solo un jugador o multijugador/bots?
   - ¿Qué motor prefieres o dejo que la IA elija según tu alcance? *(Godot, Three.js WebGPU, Unity LTS, Unreal Engine, Phaser/PixiJS — detectando siempre la versión real instalada).*
   - ¿Empezamos desde cero en graybox o partimos de un **One-Click Remix** sobre plantilla jugable?
   - ¿Qué MCPs o herramientas tienes disponibles en tu PC? *(ej. Blender/Blockbench MCP, `godot-ai`, Unity CLI, Unreal MCP, Playwright, PixelLab/Sprixen/Ludo.ai, ElevenLabs/Daydream/GameSFX, Tripo/Rodin/TRELLIS.2, Cascadeur, Effekseer).*

3. **Bloque 3 — Dirección de Arte, Iluminación, UI y Estilo Visual (`docs/01` y `04`):**
   - Elige uno de los **10 Presets Visuales de `docs/04`** *(o mezcla justificada)* y dime si ya hay capturas en `game/refs/` *(opcional: «vibe check» previo con **Genie 4 / Project Genie** antes de programar).*
   - ¿Qué paleta **60-30-10** quieres y qué contraste cálido/frío define la atmósfera *(comprobado luego con `grayscale value check`)*?
   - ¿Qué técnica de iluminación manda? *(12 palabras PBR realistas, 12 palabras Cozy/Atmosféricas, Diorama voxel por estratos o Cel-Shaded/Toon).*
   - ¿Habrá elementos naturales clave como agua (cáusticas/reflejos), hierba procedural instanciada (briznas curvas + Voronoi + viento 2D) o lluvia/niebla volumétrica?
   - ¿Qué estilo de UI/tipografía encaja, idiomas objetivo (**claves i18n desde el día 1**) y cuál es el presupuesto técnico? *(ej. 60 FPS en 1080p, <150 draw calls, <35 MB inicial si es web).*

4. **Bloque 4 — 3C (Cámara, Personaje, Controles) y *Game Feel* (`docs/04`):**
   - ¿Tipo de cámara? *(1.ª persona con viewmodel separado, 3.ª persona con push-in, isométrica/diorama, 2D con deadzone + look-ahead).*
   - ¿Sensación física al moverse? *(ágil/arcade con coyote time + jump buffer + caída rápida 1.6× | pesado/táctico | fluido/inercial).*
   - ¿Qué nivel de *juice* quieres en combate/acción? *(hit-stop 30–80 ms, trauma screen shake con slider, hit-flash, estelas/ribbons, decals, números de daño).*
   - ¿Teclado+ratón, mando (con *deadzones*, *focus* en UI y *aim assist* opcional) o ambos?

5. **Bloque 5 — Assets, Animación, Audio, Niveles e IA:**
   - ¿Cómo generaremos el arte? *(código/shaders + Blender/Blockbench MCP | modelos IA limpiados en Blender | generadores 2D con paleta bloqueada).*
   - ¿Animación? *(procedural + squash/stretch | AnimationTree/Animator + BlendSpace + IK + animation events | Mixamo/AccuRig/Cascadeur | Motion Matching).*
   - ¿Audio y música? *(procedural/WebAudio | SFX/música con 5 buses + pitch randomization + 3+ variantes + sidechain ducking).*
   - ¿Cómo son los niveles, el **FTUE (primeros 10–30 s sin muro de texto)** y los enemigos/obstáculos? *(1 arena pulida, 3–5 salas Kishotenketsu, procedural por chunks/semilla, bots con navmesh o FSM simple).*

6. **Bloque 6 — Criterios de Éxito, Fases y Verificación Automática:**
   - ¿Nivel de iteración **`Game Loop`**? *(`Quick Play` ≤3 pasadas, `Arcade` ≤8, `Overdrive` ≤16, o límite en horas).*
   - ¿Incluimos **interruptores de test para la IA** (`?debug=1` / F3, modo bot/autoplay y avance *frame-a-frame*) para verificación visual automática en cada fase?
   - ¿Condición exacta de «Producto Mínimo Jugable terminado» para esta v1?

---

## 📁 Estructura exacta de la carpeta `game/` (Plantillas modulares)

En lugar de un documento gigante donde la IA pierde el foco, dividimos la planificación en **7 archivos cortos y accionables** más `game/refs/`:

```text
mi-nuevo-juego/
├── AGENTS.md / CLAUDE.md / GEMINI.md   <- Reglas permanentes (<200 líneas)
├── docs/                               <- Teoría fija (01 a 0X)
├── README.md                           <- Esta guía operativa
├── .agents/skills/                     <- Skills locales bajo demanda (router primero + skills-lock.json)
└── game/                               <- Planificación específica de ESTE juego
    ├── refs/                           <- 2–4 imágenes de referencia (paleta, luz, UI, silueta)
    ├── 00_GDD_RESUMEN.md               <- Visión, core loop, non-goals, estado global
    ├── 01_ARQUITECTURA_Y_STACK.md      <- Motor fijado, carpetas, comandos, MCPs, perf budget
    ├── 02_DIRECCION_ARTE_Y_SHADERS.md  <- Preset docs/04, paleta 60-30-10, luz/follaje/UI
    ├── 03_3C_MECANICAS_Y_GAME_FEEL.md  <- 3C, valores iniciales en config/, juice
    ├── 04_ASSETS_ANIMACION_Y_AUDIO.md  <- Inventario, importación 3D, anim events, buses SFX
    ├── 05_NIVELES_IA_Y_PROGRESION.md   <- Métricas espaciales, blockout, enemigos/bots, guardado
    └── 06_ROADMAP_FASES_Y_QA.md        <- Checklist Fases 1..6 + Journal para retomar sesiones
```

### Plantillas que la IA debe rellenar dentro de `game/`

#### 1) `game/00_GDD_RESUMEN.md`
```markdown
# 00 — GDD Resumen: [NOMBRE DEL JUEGO]
- **Pitch (1 frase):** [...]
- **Género y Verbo Estrella:** [...]
- **Referencias (1–2 juegos + imágenes en `game/refs/`):** [...]
- **Core Loop (3 niveles):** Micro (1–3 s) / Core (30–60 s): [Acción] -> [Recompensa/Feedback] -> [Escalada/Decisión] -> [Reintento rápido] / Macro (sesión)
- **Emoción objetivo (MDA) e Hipótesis más arriesgada (*Riskiest Assumption*):** [...]
- **3 Pilares de Diseño:** 1) [...] 2) [...] 3) [...]
- **Non-Goals (Prohibido añadir en v1):** [...]
- **Condición de Éxito v1:** [...]

## Estado Maestro de Fases
- [ ] Fase 1 — Vertical Slice en Graybox (3C + reinicio instantáneo + test switches)
- [ ] Fase 2 — Game Feel & Juice
- [ ] Fase 3 — Dirección Visual, Iluminación y Shaders
- [ ] Fase 4 — Assets Modulares, Animaciones y VFX
- [ ] Fase 5 — Audio, Música y UI/UX Pulida
- [ ] Fase 6 — Profiling, Optimización, QA Adversarial y Empaquetado
```

#### 2) `game/01_ARQUITECTURA_Y_STACK.md`
```markdown
# 01 — Arquitectura, Stack y Herramientas
- **Motor y versión fijada (verificada en local):** [...]
- **Plataforma objetivo y presupuesto:** [Resolución, FPS, ms/frame, draw calls, VRAM, peso descarga]
- **Origen:** [Desde cero en graybox | Remix desde plantilla jugable: ___]
- **MCPs / Skills activos en este proyecto:** [ej. `router`, `game-loop`, `game-docs`, `context7`, MCP de motor, `playwright-mcp`...]
- **Estructura de carpetas (`src/`, `config/`, `assets/`, `tests/`):** [árbol breve]
- **Flujo de datos:** `Input` -> `Simulation (60Hz fixed + interpolation)` -> `Presentation (events/signals)`
- **Organización de `config/`:** [`config/tuning.*` o modular: `player`, `combat`, `camera`]
- **Debug & Agent Test Switches:** [F3/`?debug=1`, bot/autoplay, frame-step, reset instantáneo]
- **Comandos exactos de verificación:** [Lint/Syntax | Headless test | Screenshot playtest | Export]
```

#### 3) `game/02_DIRECCION_ARTE_Y_SHADERS.md`
```markdown
# 02 — Dirección de Arte, Iluminación, Shaders y UI
- **Preset base (de `docs/04`):** [Pegar preset exacto]
- **Referencias en `game/refs/`:** [Listar archivos y qué tomar de cada uno]
- **Paleta 60-30-10 (Hex):**
  - 60% Dominante ambiental: `[#...]`
  - 30% Estructural secundario: `[#...]`
  - 10% Acento exclusivo de gameplay/objetivos: `[#...]`
- **Temperatura e Iluminación (términos exactos de `docs/01` y `docs/04`):** [...]
- **Agua / Follaje / Atmósfera (si aplica):** [ej. briznas curvas con LOD 15->7 verts, Voronoi clumping, viento 2D, culling GPU, cáusticas]
- **Post-procesado y Tonemapping:** [ACES / AgX, Bloom threshold, DoF, niebla]
- **Tipografía, i18n y Dirección UI (Anti-AI-Slop):** [Fuente display, fuente legible, claves i18n +30% margen, redundancia color+forma/icono, diegetic UI]
- **Presupuesto visual:** [Triángulos props/héroe, texturas 1024–2048px ORM-packed, `texel density`, verificación en 3 ángulos + `grayscale value check`]
```

#### 4) `game/03_3C_MECANICAS_Y_GAME_FEEL.md`
```markdown
# 03 — 3C (Cámara, Personaje, Controles) y Game Feel
- **Cámara:** [Tipo, FOV, deadzone/look-ahead, spring-arm collision, dynamic FOV kick]
- **Personaje y Controles:** [Mapeo teclado/ratón/mando, stick deadzone, focus UI]
- **Mecánica Estrella + Secundarias Permitidas:** [Reglas exactas y estados]
- **Valores iniciales para `config/`:**
  | Parámetro | Archivo | Valor inicial | Rango seguro | Qué ajusta |
  |---|---|---|---|---|
  | `move_speed` / `accel` / `friction` | [...] | [...] | [...] | [...] |
  | `coyote_time_ms` / `jump_buffer_ms` | [...] | [...] | [...] | [...] |
  | `fall_gravity_mult` | [...] | [...] | [...] | [...] |
  | `hit_stop_ms` / `trauma_decay` | [...] | [...] | [...] | [...] |
- **Contrato de Feedback (por cada acción primaria):**
  - [Acción] -> Anticipación: [...] | VFX/Trail/Decal: [...] | SFX (variantes/pitch): [...] | Cámara/UI: [...]
```

#### 5) `game/04_ASSETS_ANIMACION_Y_AUDIO.md`
```markdown
# 04 — Inventario de Assets, Animación, VFX y Audio
- **Pipeline de creación y limpieza:** [Blender/Blockbench MCP | generador 3D -> Blender | generador 2D con paleta bloqueada]
- **Estándar de importación 3D del motor:** [1u=1m, pivote en base/pies, eje forward, colisión primitiva/convexa en cuerpos dinámicos]
- **Lista priorizada de Assets (P0 Graybox -> P1 Héroe -> P2 Entorno):**
  | Asset | Tipo | Origen/Herramienta | Presupuesto (Tris/Res/Pivote/Colisión) | Estado |
  |---|---|---|---|---|
- **Animación:** [State Machine / BlendSpace / IK / Motion Matching | Clips + `animation events` exactos]
- **VFX (con pooling):** [Efectos + herramienta: GPUParticles/Trail/Effekseer/ParticleFX/Niagara]
- **Audio (Buses: Master/Music/SFX/Ambience/UI en dB):**
  - Reglas: `pitch ±5–12%`, `3+ variantes` en repetitivos, transitorios recortados, `sidechain ducking`.
  - Lista exacta de `.wav/.ogg` necesarios (SFX + música/loops con BPM/tonalidad).
```

#### 6) `game/05_NIVELES_IA_Y_PROGRESION.md`
```markdown
# 05 — Niveles, Métricas Espaciales, IA y Progresión
- **Métricas del jugador (evita puertas o saltos rotos):** [Altura jugador, ancho pasillo, salto/alcance máx.]
- **Estructura de niveles / mundo y FTUE (primeros 10–30 s):** [Blockout inicial, *Kishotenketsu*, *leading lines / weenies*, *affordances*, hitos 60-30-10, checkpoints]
- **Enemigos / Bots / Obstáculos y Curva de Pacing:** [Roles, *risk-reward / counterplay*, telégrafos antes de atacar, tensión→alivio, FSM/BT/NavMesh]
- **Progresión, economía y guardado:** [Qué persiste, clave `save_version`, reinicio en <1 s]
```

#### 7) `game/06_ROADMAP_FASES_Y_QA.md`
```markdown
# 06 — Roadmap de Fases, Verificación y Journal
- **Esfuerzo `Game Loop` elegido:** [Quick Play / Arcade / Overdrive / Insane + límite]
- **Criterios "Done" por fase (Fases 1 a 6):** [Checklist verificable]
- **Plan de QA Adversarial (Fase 6):** [Spam reinicio, 10 reinicios sin memory leak, bordes, CCD, rutas case-sensitive, escena de estrés]

## Journal de Sesiones (actualizar al cerrar cada sesión)
### Sesión [Fecha] — [Fase]
- **Hecho y verificado:** [...]
- **Commit Git:** [...]
- **Comandos ejecutados y resultado:** [...]
- **Siguiente paso exacto al retomar:** [...]
```

---

## 🧠 Higiene de sesiones (evita que la IA degrade el proyecto)
- **Regla «1 fase = 1 sesión limpia»:** cuando cierres y apruebes una fase, haz **`git commit`**, actualiza el **Journal** de `game/06_ROADMAP_FASES_Y_QA.md` y abre sesión nueva (o limpia el contexto) antes de empezar la siguiente.
- **Para retomar al día siguiente** di únicamente: *"Lee `AGENTS.md`, `game/00_GDD_RESUMEN.md` y el Journal de `game/06_ROADMAP_FASES_Y_QA.md`. Continúa exactamente desde el siguiente paso."*
- **Si la tarea toca gráficos/UI/animaciones:** usa un perfil de agente **con visión** (capacidad de inspeccionar capturas reales).

---

## 🚀 Playbook de Ejecución en 6 Fases (después de crear `game/`)

**Nunca pidas el juego entero en 1 prompt.** Ejecuta estas 6 fases en orden, apoyándote en `game-loop` y `game-docs`:

1. **Fase 1 — Vertical Slice en *Graybox* (solo diversión, hipótesis, 3C y test switches):**
   > *"Lee `AGENTS.md` y `game/00`, `01`, `03` y `05`. Antes de añadir arte final, construye un graybox jugable centrado únicamente en el verbo estrella para validar la `Riskiest Assumption`. Centraliza todos los parámetros de control en `config/`, incluye una micro-sala inicial de 10–30 s sin muros de texto (*affordances/signifiers*), reinicio instantáneo (1 tecla) y los `agent test switches` (bot/autoplay + frame-step + `?debug=1`/F3). Ejecuta los tests/comandos de verificación, pruébalo y dime qué falla en el feel antes de pasar al arte."*

2. **Fase 2 — *Game Feel* / Juice (que se sienta adictivo todavía en cubos):**
   > *"Lee `game/03_3C_MECANICAS_Y_GAME_FEEL.md` y `docs/04` (§4.2). Sin cambiar el arte todavía, aplica la pasada completa de game-feel: `hit-stop` (sin congelar cámara/UI), `trauma-based screen shake` con slider de accesibilidad, `knockback`, `hit-flash` de 1–2 frames, `eased tweens`, `squash & stretch` / `FOV kick`, partículas de aterrizaje/impacto y estela/ribbon en la acción principal. Verifica que el input sigue instantáneo."*

3. **Fase 3 — Dirección Visual, Iluminación y Shaders (`docs/01` y `04`):**
   > *"Lee `game/02_DIRECCION_ARTE_Y_SHADERS.md`, las imágenes de `game/refs/` (si existen) y `docs/01` + `04`. Aplica el preset visual elegido respetando la paleta 60-30-10, `leading lines`, `texel density` y la separación figura-fondo. Activa exactamente las técnicas acordadas (12 palabras PBR y/o 12 palabras Cozy; si hay pasto/agua, briznas instanciadas con Voronoi + viento 2D + culling GPU / cáusticas; en Three.js r188+ usa nodos `PostProcessing`/`RenderPipeline`). Saca capturas desde 3 ángulos (cerca, gameplay, plano general) + 1 **`grayscale value check`** y corrige cualquier superficie plana, flotante o ilegible."*

4. **Fase 4 — Assets Modulares, Animaciones y VFX:**
   > *"Lee `game/04_ASSETS_ANIMACION_Y_AUDIO.md` y `docs/04` (§4.3 y §4.7). Sustituye el graybox prioritario respetando presupuesto de triángulos, texturas ORM-packed (1024–2048px), escala `1u=1m`, pivote en la base, eje frontal del motor y colisiones primitivas/convexas en cuerpos dinámicos. Configura la máquina de estados / Blend Spaces, cross-fades ~0.15s, IK si aplica y `animation events/notifies` para hitboxes/VFX/SFX en el frame exacto. Integra VFX con pooling y verifica visualmente en escena real."*

5. **Fase 5 — Audio, Música y UI/UX Pulida:**
   > *"Lee la sección de audio de `game/04`, `game/02` y `docs/04` (§4.5). Configura los 5 buses (Master/Music/SFX/Ambience/UI en dB), sidechain ducking y variación de pitch/volumen (±5–12%) con 3+ variantes en acciones frecuentes. Genera/enlaza los `.wav/.ogg` sin silencio inicial. Aplica reglas Anti-AI-Slop en menús y HUD: fuentes definitivas (display + legible), **claves i18n con +30% de margen**, redundancia color+forma/icono, márgenes y safe areas, estados hover/pressed/focus para mando, menú pausa y ajustes (volúmenes, sensibilidad, screen shake 0–100%, pantalla completa, invertir eje, subtítulos) y SFX de navegación."*

6. **Fase 6 — Optimización, Profiling y QA Adversarial:**
   > *"Lee `game/06_ROADMAP_FASES_Y_QA.md` y `docs/04` (§4.4 y §4.6). Mide primero con una escena de estrés (CPU-bound vs GPU-bound, draw calls, VRAM, GC spikes, shader stutter) y reporta los números antes de optimizar. Aplica solo optimizaciones de alto impacto (instancing, LOD/HLOD, occlusion culling, pooling, KTX2/BC7, precarga de PSO/shaders). Después intenta romper el juego: spam de reinicio, **10 reinicios seguidos verificando que nodos/memoria no crecen**, triggers saltados, colisiones rápidas/CCD, bordes de mapa y rutas case-sensitive. Verifica en build limpia y actualiza `game/06`."*

---

## 📦 Checklist final antes de publicar (Demo / Steam / itch.io / Web)
- [ ] **Rutas *case-sensitive*:** ningún archivo referenciado con mayúsculas/minúsculas distintas (evita fallos en Linux/Web).
- [ ] **Web (HTML5):** si usa hilos/`SharedArrayBuffer`, configurar cabeceras `Cross-Origin-Opener-Policy: same-origin` y `Cross-Origin-Embedder-Policy: require-corp` en el hosting (o exportar en modo *single-thread*).
- [ ] **Resoluciones y aspect ratios:** probado en 16:9, 16:10 y panorámico (21:9) sin cortar HUD ni botones.
- [ ] **Importación 3D limpia:** escala `1u = 1m`, pivotes en la base, colisiones simples y orientación verificada.
- [ ] **Estabilidad:** 10 reinicios consecutivos sin fugas de memoria ni crecimiento de nodos/entidades.
- [ ] **Guardado versionado:** clave `save_version` para evitar corromper partidas en futuras actualizaciones.
- [ ] **Accesibilidad e i18n:** *grayscale value check* aprobado, amenazas distinguibles sin depender solo del color, subtítulos, claves i18n y márgenes +30% para traducción.
- [ ] **Legal, créditos y declaración IA (Steam dic 2026):** `CREDITS.md` (assets CC0/MIT/fuentes con atribución), licencias comerciales revisadas (sin planes *free* no comerciales) y **Sección 3 de Steamworks**: no hace falta declarar asistentes internos de código, pero SÍ contenido de cara al jugador (**Pre-Generated**: arte/audio/texto/localización/*capsule* | **Live-Generated**: IA en vivo con *guardrails* de moderación).
- [ ] **Material de tienda:** icono, portada/thumbnail, 4–5 capturas limpias y GIF/clip de 5–10 s del verbo estrella en acción.