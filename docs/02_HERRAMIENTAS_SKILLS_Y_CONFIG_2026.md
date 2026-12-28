# DOCUMENTO 2 — `02_HERRAMIENTAS_SKILLS_Y_CONFIG_2026.md`
## Perfiles de agentes, Skills, configuración MCP/CLI y herramientas especializadas

---

### 2.1. Perfiles de modelos y agentes (independiente del proveedor)
No ates tus plantillas ni tus reglas a un nombre comercial concreto de modelo; elige el **perfil** según la tarea para equilibrar calidad, velocidad y coste:

| Perfil | Cuándo usarlo en videojuegos | Requisitos clave |
|---|---|---|
| **Arquitecto (alto razonamiento / contexto largo / multimodal)** | Entrevista/diseño inicial, arquitectura desacoplada, shaders complejos, físicas, depuración visual difícil y revisión de capturas. | Visión (entrada de imagen), soporte de `SKILL.md` y MCP. |
| **Constructor (equilibrado — uso diario)** | Implementación de fases, UI, refactors, sistemas de datos, tests headless e iteraciones de *game feel*. | Velocidad sólida y buen manejo multiarchivo en CLI o IDE. |
| **Rápido (bajo coste / baja latencia)** | Renombrados, scripts auxiliares, limpieza de datos, documentación, tests unitarios simples y arreglos puntuales. | Ideal para subagentes o tareas mecánicas repetitivas. |

*Harnesses/entornos habituales compatibles con `SKILL.md` y MCP:* **Claude Code**, **OpenAI Codex CLI**, **Google Antigravity**, **Cursor**, **OpenCode** y agentes similares. **Regla de visión:** en cualquier fase con arte, iluminación, animaciones o UI, usa siempre un perfil con **entrada de imagen** para que audite capturas reales del juego.

---

### 2.2. Repositorios y plugins de Skills recomendados
Un **Skill** es una carpeta con `SKILL.md` que usa **carga progresiva**: el agente solo carga las instrucciones que necesita en cada tarea para no ensuciar el contexto.

| Repo / Plugin | Qué aporta | Instalación típica |
|---|---|---|
| **`gamedev-skills/awesome-gamedev-agent-skills`** *(Apache-2.0)* | **82 skills en 12 motores** (Godot, Unity, Unreal, Three.js, Phaser, PixiJS, Bevy, Defold, Roblox, etc.) + **`router`** automático + **`game-loop`** (diario reanudable) + **`game-docs`** (validador de docs). | `npx skills add gamedev-skills/awesome-gamedev-agent-skills -y` + indicar el uso de `router` en `AGENTS.md`/`CLAUDE.md`. |
| **Plugin Oficial de Unity (`Unity-Technologies/unity-agent-plugin`)** | Skills oficiales mantenidos por equipos de Unity (URP Render Graph, Shader Graph, UI Toolkit, 2D Tilemaps/Pixel-Perfect, Audio, Multiplayer, Localization, IAP). | Claude Code: `/plugin marketplace add Unity-Technologies/unity-agent-plugin` → `/plugin install unity@unity-agent-plugin` (también disponible en Codex). |
| **Skills de Unreal Engine (`ehartye/agent-unreal` y skills UE 5.8/5.9)** | Flujos actualizados para Nanite, Lumen, MegaLights, Substrate, PSO/shader compilation, TSR, World Partition, Animation/Motion Matching, MetaHuman y Niagara. Evitan APIs/cvars obsoletas. | Instalar en `.claude/skills/` o `.agents/skills/` según tu cliente. |
| **`nexu-io/opengame`** *(Apache-2.0)* | Plantillas jugables + *One-Click Remix/Re-style* + manuales de 3C, animación, audio, anuncios jugables 9:16 y QA. | `npx skills add https://github.com/nexu-io/opengame/tree/skills --skill opengame` (o `--skill openmotion-game`). |
| **`vercel-labs/skills` → `find-skills`** | Buscador en el directorio **`skills.sh`**. Audita instalaciones, reputación del autor, estrellas y seguridad antes de instalar. | `npx skills add vercel-labs/skills --skill find-skills`. |
| **`EL4CTEO/blender-skills` y `majidmanzarpour/blender-game-skills`** | Flujos de producción en Blender (modelado, UVs, PBR, baking, rigging, animación, exportación GLB/FBX y QA contra referencias). | Claude Code: `/plugin marketplace add EL4CTEO/blender-skills` → `/plugin install blender-agent-skills@blender-agent-skills`. |
| **`Donchitos/Claude-Code-Game-Studios`** | Decenas de agentes/skills simulando un estudio completo (diseño, arte, QA, productor). *Útil en proyectos medianos/grandes; excesivo para prototipos de 1 mecánica.* | `git clone https://github.com/Donchitos/Claude-Code-Game-Studios.git mi-juego`. |

**Niveles de esfuerzo de `Game Loop`:** `Quick Play` (≤3 pasadas, controles y reintento) · `Arcade` *(default, ≤8 pasadas, reto+arte+sonido)* · `Overdrive` (≤16, rutas/cámaras/ritmo) · `Insane` (≤32, *late-game* y rendimiento) · `Ultra` (sin límite — **pon siempre tope de horas o pasadas**).

> **Seguridad de Skills:** Un skill se ejecuta con los permisos de tu agente. Revisa `SKILL.md` y sus scripts antes de instalar de terceros desconocidos, prioriza fuentes oficiales / alta adopción y haz commits frecuentes en Git.

---

### 2.3. Prerrequisitos e instalación local para que la IA opere tus motores (MCP + CLI)

#### Base universal (instalar una vez)
1. **Git** + **Git LFS** (en Windows, Git para Windows aporta Git Bash).
2. **Node.js 22+ LTS** (`npx skills`, Vite, servidores MCP JS/TS).
3. **Python 3.10+ y `uv`** (`curl -LsSf https://astral.sh/uv/install.sh | sh` | Windows PowerShell: `irm https://astral.sh/uv/install.ps1 | iex`). *La mayoría de fallos de MCP vienen de no tener `uv` en el `PATH`.*
4. **Chrome / Chromium** (para pruebas visuales web con Playwright).
5. **Carpeta local sin sincronización cloud** (evita OneDrive/Dropbox/iCloud en carpetas de proyectos).

#### Conexión por motor y herramienta

| Motor / Herramienta | Conexión recomendada (MCP / CLI) | Notas y advertencias críticas |
|---|---|---|
| **Godot (4.x / 4.8+)** | **Editor vivo + playtest visual:** plugin MIT **`hi-godot/godot-ai`** (desde Asset Store → activar en *Plugins* → configurar tu cliente desde su panel; requiere `uv` y Godot 4.7+; 46+ herramientas con capturas e input).<br>**Headless CLI:** **`Coding-Solo/godot-mcp`** (compilar desde GitHub para tener la última versión; definir `GODOT_PATH`).<br>**Sin Node:** **`yurineko73/Godot-MCP-Native`** (GDScript puro). | Godot no incluye MCP oficial. Valida sintaxis sin editor con `godot --headless --path . --check-only --script ...`. Godot 4.6+ integra **Jolt Physics** por defecto; 4.8+ añade **`Trail3D`**, **Texture Streaming**, **contact shadows**, **multi-bounce AO**, **decals en Compatibility/Web** y edición 2D/UI en *Game View*. Si usas C#, instala el SDK de .NET requerido por tu versión (`.NET 10` en 4.8). |
| **Unreal Engine (5.8 / 5.9+)** | **Oficial integrado:** en **UE 5.9+**, **Unreal MCP** auto-arranca en `http://127.0.0.1:8000/mcp` y persiste entre reinicios; el panel **Unreal Assistant** permite ejecutar tu agente CLI dentro del editor. En UE 5.8 activa *Unreal MCP + All Toolsets* y *Auto Start Server*.<br>Conexión externa CLI: `claude mcp add --scope user --transport http unreal-engine http://127.0.0.1:8000/mcp`. | Para UE 5.0–5.7 usa **`Ue-mcp`** o **`EngineWire`**. UE 5.9 añade **Unreal Canvas** (concept art, imagen/vídeo/mallas), **target Web** y APIs Python ampliadas (MetaSounds, PCG, Niagara, Sequencer, MetaHuman Animator). |
| **Unity (6 LTS / 6.7 LTS)** | **Oficial (gratis, recomendado en 6+):** **Unity CLI** (`unity pipeline install` + `unity mcp configure <cliente>`) + **Plugin Oficial de Skills**. Llamadas directas `unity command` / `unity eval` son más rápidas y gastan menos tokens.<br>**Alternativa open-source (2021.3–6.x):** **`CoplayDev/unity-mcp`**. | **⚠️ No mezcles el antiguo servidor MCP de `com.unity.ai.assistant` (deprecado) con `CoplayDev/unity-mcp`**: causan conflictos de `System.Collections.Immutable` y bloqueos en `AssetDatabase`. Nunca muevas assets sin su archivo `.meta`. |
| **Blender (4.5 LTS / 5.x)** | **Oficial (`Blender Lab MCP`):** Blender 5.1+, conector oficial para escenas, nodos, batches y Python.<br>**Comunidad (`ahujasid/mcp-for-blender`, antes `blender-mcp`):** `uvx mcp-for-blender`; trae viewport, assets CC0 (Poly Haven/ambientCG) e integraciones generativas opcionales. | **Guarda siempre tu `.blend` antes** (ejecuta Python `bpy` arbitrario; activa `BLENDER_MCP_SAFE_MODE=1` si procede). No uses dos servidores MCP de Blender simultáneamente. |
| **Blockbench** *(Low-poly / Voxel)* | **`jasonjgardner/blockbench-mcp-plugin`** o **`sosadly/blockbench-mcp`**. | Modelado de cubos/mallas, pintura pixel a pixel, rigging, keyframes y capturas de verificación. |
| **Web 2D / 3D** | `npm` + **Vite** + **TS** + **`microsoft/playwright-mcp`** (`@playwright/mcp` para snapshots, capturas e input automático). | En **Three.js moderno (`WebGPURenderer` + TSL)** revisa siempre la versión exacta con `context7`: los pases heredados `GTAOPass`, `SSAOPass`, `SSRPass` y `Water2` fueron eliminados en r188+. |
| **Documentación viva** | **`upstash/context7`** (`@upstash/context7-mcp`). | Trae docs exactas de la versión instalada de tu motor/librería para eliminar alucinaciones de APIs antiguas. |

---

### 2.4. Herramientas especializadas de Mundos, Assets, Animación, VFX y Audio
La IA de código **no debe improvisar mallas orgánicas complejas ni audio final**; combínala con herramientas dedicadas:

- **Entornos 3D explorables:** **World Labs Marble** (texto/imagen/panorama/blockout Chisel → Gaussian Splats o malla GLB exportable; compatible con `KHR_gaussian_splatting` en Three.js moderno).
- **Modelos y Props 3D:**
  - **Tripo AI:** buena topología *quad*, modos *low-poly* y auto-rigging.
  - **Hyper3D Rodin:** alta fidelidad PBR para *hero assets* estáticos.
  - **Meshy:** rapidez para *props* (revisa plan comercial; el gratuito suele ser CC-BY).
  - **Microsoft TRELLIS.2 (MIT):** opción open-source de imagen a GLB con PBR para uso comercial. *(Comprueba siempre licencias regionales/comerciales en modelos locales antes de publicar, p. ej. restricciones de Hunyuan3D 2.1 en UE/UK).*
  - **Sloyd:** *props* paramétricos limpios y ligeros.
  - **Blender MCP / Blockbench MCP:** clave para arquitectura modular, *hard-surface*, diorama voxel/low-poly y limpieza (*retopology/decimation*, UVs, pivotes, colisiones).
- **Sprites 2D, Pixel Art, Tilesets y UI:** **PixelLab** (MCP + Aseprite + VFX pixel art), **Sprixen** (MCP, kits con estilo consistente), **Ludo.ai** (MCP, spritesheets multidirección, tilesets para Godot/Tiled y *normal maps* pixel-art), **Retro Diffusion**, **Mable MCP** (sprites/VFX/audio + publicación HTML5 con analíticas de retención).
- **Animación 3D:** **Cascadeur** (AutoPosing/AutoPhysics, Root Motion, limpieza de penetraciones; *la versión gratuita solo exporta `.casc`, para FBX/USD comercial se requiere licencia*), **Reallusion AccuRig** (auto-rig humanoide gratuito), **Mixamo**, **Motorica** (locomoción sin *foot sliding*), y *video-to-mocap* (**DeepMotion**, **Plask**, **Rokoko Video**, **Autodesk Flow Studio**).
- **VFX:** **Effekseer** (`EffekseerForGodot4` + skill `effekseer-vfx`), **ParticleFX Studio MCP** (VFX 2D exportables a Godot `SpriteFrames`, Phaser o Unity), **Niagara** (UE), **`Trail3D` + `GPUParticles3D`** (Godot).
- **Audio, Voces y Música:** **ElevenLabs MCP** (SFX hasta 30 s, voces y música con control de tempo/tonalidad), **Daydream MCP** (loops sin corte y *stems* adaptativos), **GameSFX MCP** (SFX comerciales para juegos), **Stable Audio Open** (local).

> **Legal y tiendas:** Verifica siempre que las licencias de los assets generados sean comerciales y sin restricciones territoriales, lleva registro en `CREDITS.md` y declara contenido generado por IA cuando la plataforma (p. ej. Steam) lo exija.