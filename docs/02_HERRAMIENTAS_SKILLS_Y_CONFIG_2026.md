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
| **`gamedev-skills/awesome-gamedev-agent-skills`** *(Apache-2.0)* | **82–83 skills en 12 motores** (baselines actualizados a **Godot 4.8** y **Unity 6.7 LTS / 6.3 LTS**; Godot, Unity, Unreal, Three.js, Phaser, PixiJS, Bevy, Defold, Roblox, etc.) + **`router`** automático + **`game-loop`** (diario reanudable) + **`game-docs`** (validador de docs). | `npx skills add gamedev-skills/awesome-gamedev-agent-skills` (local, sin `-g`) + indicar el uso de `router` en `AGENTS.md`/`CLAUDE.md`. |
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
| **Godot (4.x / 4.8+)** | **Editor vivo + playtest visual:** plugin MIT **`hi-godot/godot-ai`** (desde Asset Store → activar en *Plugins* → configurar tu cliente desde su panel; requiere `uv` y Godot 4.7+; 46+ herramientas con capturas e input).<br>**Headless CLI:** **`Coding-Solo/godot-mcp`** (`npx`; no requiere editor abierto; definir `GODOT_PATH`).<br>**Sin Node:** **`yurineko73/Godot-MCP-Native`** (GDScript puro). *Alternativa puente WebSocket:* `Godot-MCP` de Ivan Murzak. | Godot no incluye MCP oficial. Valida sintaxis sin editor con `godot --headless --path . --check-only --script ...`. Godot 4.6+ integra **Jolt Physics** por defecto; **4.7** (jun 2026) añade **`AreaLight3D`**, **HDR Output** y *Control Offset Transforms*; **4.8** (dic 2026) añade **`Trail3D`**, **Editor Docks** flotables, **Symbol Renaming** experimental, **Texture Streaming**, **contact shadows**, **multi-bounce AO**, **decals en Compatibility/Web** y edición 2D/UI en *Game View*. Si usas C#, instala **`.NET 10+`** en 4.8. |
| **Unreal Engine (5.8 / 5.9+)** | **Oficial integrado:** en **UE 5.9+** (dic 2026), **Unreal MCP** auto-arranca en `http://127.0.0.1:8000/mcp` y persiste entre reinicios; el panel **Unreal Assistant** integra agentes CLI (`Claude Code`, `Cursor`, `Codex`, `OpenCode`) con *deep-linking* directo a nodos de Material/Blueprint.<br>Conexión externa CLI: `claude mcp add --scope user --transport http unreal-engine http://127.0.0.1:8000/mcp`. | Para UE 5.0–5.7 usa **`Ue-mcp`** o **`EngineWire`**. **UE 5.8** añade **Mesh Terrain** (túneles/voladizos/islas flotantes). **UE 5.9** añade **Unreal Canvas** (concept art, imagen/vídeo/mallas/Gaussian Splats + Fab), **Lumen World Cache**, **AVBOIT** (transparencias), *culling* Nanite más rápido, **target Web experimental (WASM + WebGPU)** y APIs Python ampliadas (MetaSounds, PCG, Niagara, Sequencer, MetaHuman Animator). |
| **Unity (6.3 LTS / 6.7 LTS)** | **Oficial (gratis, recomendado en 6+):** **Unity CLI** (`unity pipeline install` + `unity mcp configure <cliente>`) + **Plugin Oficial de Skills**. Llamadas directas `unity command` / `unity command script eval` (compila vía Roslyn en el hilo principal sin *domain reload*) son más rápidas y gastan menos tokens; `unity mcp` queda como fallback para clientes sin shell.<br>**Alternativa open-source (2021.3–6.x):** **`CoplayDev/unity-mcp`**. | **⚠️ No mezcles el antiguo servidor MCP de `com.unity.ai.assistant` (deprecado) con `CoplayDev/unity-mcp`**: causan conflictos de `System.Collections.Immutable` y bloqueos en `AssetDatabase`. Nunca muevas assets sin su archivo `.meta`. **Unity 6.3 LTS** (soporte hasta dic 2027): *Platform Toolkit*, *Render Graph*, *xAtlas*, SVG nativo en UI Toolkit. **Unity 6.7 LTS** (dic 2026, soporte hasta finales 2028): **SCGI** (*Surface Cache GI* en tiempo real en URP sin hornear), **AgX**, SSR/GTAO mejorados, **DLSS/PSSR**, **DX12 PSO pre-caching**, **Physics Core 2D**, *UI Toolkit* (*backdrop blur/box shadows/gradients/curved world-space*), *CoreCLR* experimental y *Project Auditor*. |
| **Blender (4.5 LTS / 5.1 / 5.2)** | **Oficial (`Blender Lab MCP`):** Blender 5.1+ (`blender.org/lab/mcp-server`), enfocado en scripting `bpy` preciso, **documentación oficial integrada**, diagnóstico de `.blend`, ejecución CLI en segundo plano y capturas (sin IA generativa nativa).<br>**Comunidad (`ahujasid/mcp-for-blender`, antes `blender-mcp`):** `uvx mcp-for-blender` (Blender 3.0–5.x); viewport, assets CC0 (Poly Haven/ambientCG) e integraciones generativas opcionales. | **Guarda siempre tu `.blend` antes**: el servidor oficial tampoco lleva *sandbox* estricto para `bpy` arbitrario (en `mcp-for-blender`, activa `BLENDER_MCP_SAFE_MODE=1` si procede). No uses dos servidores MCP de Blender simultáneamente. |
| **Blockbench** *(Low-poly / Voxel)* | **`jasonjgardner/blockbench-mcp-plugin`** o **`sosadly/blockbench-mcp`**. | Modelado de cubos/mallas, pintura pixel a pixel, rigging, keyframes y capturas de verificación. |
| **Web 2D / 3D** | `npm` + **Vite** + **TS** + **`microsoft/playwright-mcp`** (`@playwright/mcp` para snapshots, capturas e input automático). | En **Three.js r188+** (dic 2026, `WebGPURenderer` + TSL) revisa siempre la versión con `context7`: los pases heredados `GTAOPass`, `SSAOPass`, `SAOPass`, `SSRPass` y `Water2` fueron **eliminados en r188** → migra a **`GTAONode`**, **`SSAONode`**, **`SSRNode`** y **`Water2Mesh`** dentro de **`PostProcessing` / `RenderPipeline`**. Incluye **`GPUTimer`**, `LOD.transition`/`lodDither()` y **`GaussianSplat`** nativo (r186+, *Mip-Splatting* y `dispose()` en r188). |
| **Documentación viva** | **`upstash/context7`** (`@upstash/context7-mcp`). | Trae docs exactas de la versión instalada de tu motor/librería para eliminar alucinaciones de APIs antiguas. |

---

### 2.4. Herramientas especializadas de Mundos, Assets, Animación, VFX y Audio
La IA de código **no debe improvisar mallas orgánicas complejas ni audio final**; combínala con herramientas dedicadas:

- **Modelos de mundo interactivo (solo pre-producción / *vibe check*):** **Google DeepMind Genie 4 / *Project Genie*** (finales 2026; dirección en lenguaje natural a mitad de sesión + audio nativo sincronizado; disponible también vía Gemini API / Interactions API). *Úsalo para probar tono, escala y sensación espacial antes de programar — nunca sustituye reglas deterministas ni físicas de motor.*
- **Entornos 3D explorables:** **World Labs Marble** (texto/imagen/panorama/blockout Chisel → exporta **Gaussian Splats** `.spz`/`.ply` para visuales **y mallas `collider` GLB** de 100k–200k tris para físicas/navegación; alinea con **`KHR_gaussian_splatting`** y `GaussianSplat` nativo de Three.js).
- **Modelos y Props 3D:**
  - **Tripo AI:** buena topología *quad*, modos *low-poly* y auto-rigging.
  - **Hyper3D Rodin:** alta fidelidad PBR para *hero assets* estáticos.
  - **Meshy:** rapidez para *props* (revisa plan comercial; el gratuito suele ser CC-BY).
  - **Microsoft TRELLIS.2 (MIT):** opción open-source de imagen a GLB/splat con PBR para uso comercial *(en local requiere GPU de ~24 GB+ VRAM; si no, usa instancia cloud)*. *(Comprueba siempre licencias regionales/comerciales en modelos locales antes de publicar, p. ej. restricciones de Hunyuan3D 2.1 en UE/UK).*
  - **Sloyd:** *props* paramétricos limpios y ligeros.
  - **Blender MCP / Blockbench MCP:** clave para arquitectura modular, *hard-surface*, diorama voxel/low-poly y limpieza (*retopology/decimation*, UVs, pivotes, colisiones).
- **Sprites 2D, Pixel Art, Tilesets y UI:** **PixelLab MCP** (`https://api.pixellab.ai/mcp`, 120+ herramientas: personajes 4/8 direcciones, *tilesets* Wang/sidescroller/isométricos, editor pixel dirigible por agente), **Sprixen MCP** (*Style Lock* por proyecto para evitar *style drift*), **Ludo.ai MCP** (*spritesheets*, *text-to-motion*, accesorios 8 direcciones, *parallax* y audio compañero), **Retro Diffusion**, **Mable MCP** (`mable.gg/mcp`: *spritesheets* y VFX en **WebP transparente** con metadatos grid/FPS/loop/blend + hosting HTML5 con analíticas de retención).
- **Animación 3D:** **Cascadeur** (AutoPosing/AutoPhysics, Root Motion, limpieza de penetraciones; *la versión gratuita solo exporta `.casc`, para FBX/USD comercial se requiere licencia*), **Reallusion AccuRig** (auto-rig humanoide gratuito), **Mixamo**, **Motorica** (locomoción sin *foot sliding*), y *video-to-mocap* (**DeepMotion**, **Plask**, **Rokoko Video**, **Autodesk Flow Studio**).
- **VFX:** **Effekseer** (`EffekseerForGodot4` + skill `effekseer-vfx`), **ParticleFX Studio MCP** (editor 2D web con plugins de importación directa a Godot `SpriteFrames`, Phaser o Unity), **Niagara** (UE), **`Trail3D` + `GPUParticles3D`** (Godot 4.8+).
- **Audio, Voces y Música:** **ElevenLabs MCP** (SFX hasta 30 s, voces NPC de baja latencia y música; *plan gratuito solo prototipado, requiere plan de pago para publicar*), **Daydream MCP** (loops instrumentales y **5 *stems* FLAC separados** — batería, bajo, guitarra, teclas, otros — ideales para música adaptativa), **GameSFX MCP** (`gamesfx.dev/mcp`: biblioteca/generación directa para Godot/Unity/UE/Roblox), **JimCline/sfx-gen-mcp** (*Stable Audio Open* **local y offline**, `.wav` sin API key ni coste por generación), y alternativas remotas como **Mirelo / Soundza** (*stems* y doblaje).

> **Legal y tiendas (Steam dic 2026):** Verifica siempre licencias comerciales y sin restricciones territoriales, lleva registro en `CREDITS.md` y completa la **Sección 3 del Content Survey de Steamworks**: Valve **NO exige declarar** asistentes internos de código/productividad, pero **SÍ exige declarar** contenido de cara al jugador (**Pre-Generated**: arte, audio, texto, localización o *capsule art* | **Live-Generated**: IA en tiempo real con **guardrails de moderación** obligatorios).