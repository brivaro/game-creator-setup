# 02 — Herramientas y configuración para crear juegos con agentes

Cómo repartir el trabajo entre agentes, cómo pedirlo y qué instalar por motor. Las skills están en `docs/06`.

---

### 2.1. Qué modelo para cada tarea

Elige por perfil, no por nombre comercial:

| Perfil | Cuándo | Requisitos |
|---|---|---|
| **Arquitecto** (más razonamiento, contexto largo, visión) | Diseño inicial, arquitectura, shaders, fallos visuales difíciles, revisión de capturas | Entrada de imagen, skills y MCP |
| **Constructor** (equilibrado) | Fases, interfaz, refactors, pruebas, ajuste de sensaciones | Bueno con muchos ficheros |
| **Rápido** | Renombrados, scripts, textos, tareas mecánicas en paralelo | Bajo coste |

En cualquier fase con arte, luz, animación o interfaz, usa un modelo con visión y dale capturas reales del juego.

---

### 2.2. Cómo trabajar con Claude Code (y agentes parecidos) en un juego

**El bucle que da resultados:** datos → generar → validar → mirar → criticar → corregir. La IA falla menos cuando puede comprobar su trabajo sola. Invierte antes en esa comprobación que en peticiones más largas.

1. **Un encargo, un resultado que se pueda ver.** «Rehaz el patio del santuario y enséñame tres capturas a la altura de los ojos» funciona mejor que «mejora los gráficos».
2. **Referencias en imagen, no adjetivos.** Pon de 4 a 10 imágenes en `game/refs/` y di qué tomar de cada una: el color de esta, el suelo de aquella.
3. **Pide la causa antes que el arreglo.** «Dime por qué parpadea y cómo lo has comprobado; después corrígelo».
4. **Separa a quien hace de quien critica.** Un segundo agente, sin contexto, recibe la captura y la referencia y lista diferencias. Quien construye tiende a dar por bueno lo suyo.
5. **Pocos documentos y cortos.** Demasiada documentación previa empeora el resultado. Un fichero de reglas de menos de 200 líneas y un documento por tema.
6. **Lo repetido, a una skill o a un script.** Si explicas lo mismo dos veces, escríbelo. Lo que tiene que ocurrir siempre va en un *hook* de `settings.json`, no en un texto.
7. **Paraleliza lo independiente.** Varios agentes para investigar o para zonas que no comparten ficheros. Un solo agente para lo que exige un criterio único: color, tono, historia.
8. **Commit antes de cada cambio grande** y sesión nueva al cambiar de fase.
9. **Pregunta qué no se ha probado.** Es la parte más útil de cada entrega.

**Cuatro peticiones para guardar**

> *"Look at these two images. List the ten biggest differences between our render and the reference, ordered by how much each one hurts the picture. Do not propose fixes yet."*

> *"Before editing, tell me how you will check that this is fixed. If there is no check, build the smallest one first."*

> *"Play the first ten minutes as a new player using the script and level data. Where do I get lost, where am I bored, where do I read more than I look?"*

> *"Remove everything from this scene that has no reason to be there. Then add the three details that would make a local say: yes, it is like that."*

**Señales de resultado genérico, y qué pedir:** todo igual de brillante → un foco y una zona en sombra. Simetría perfecta → desgaste y objetos usados. Nombres vacíos → uno concreto que cuente algo. Texto que explica → quitarlo. Diez ideas a medias → una terminada.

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
| **Godot (4.x / 4.8+)** | **Editor vivo + playtest visual:** plugin MIT **`hi-godot/godot-ai`** (desde Asset Store → activar en *Plugins* → configurar tu cliente desde su panel; requiere `uv` y Godot 4.7+; 46+ herramientas con capturas e input).<br>**Prueba de sigilo y juego automático:** `satelliteoflove/godot-mcp` (MIT), en un ensayo aparte porque se solapa con el anterior. `Coding-Solo/godot-mcp` lleva sin cambios desde abril de 2026: no lo uses en proyectos nuevos.<br>**Sin Node:** **`yurineko73/Godot-MCP-Native`** (GDScript puro). *Alternativa puente WebSocket:* `Godot-MCP` de Ivan Murzak. | Godot no incluye MCP oficial. Valida sintaxis sin editor con `godot --headless --path . --check-only --script ...`. Godot 4.6+ integra **Jolt Physics** por defecto; **4.7** (jun 2026) añade **`AreaLight3D`**, **HDR Output** y *Control Offset Transforms*; **4.8** (dic 2026) añade **`Trail3D`**, **Editor Docks** flotables, **Symbol Renaming** experimental, **Texture Streaming**, **contact shadows**, **multi-bounce AO**, **decals en Compatibility/Web** y edición 2D/UI en *Game View*. Si usas C#, instala **`.NET 10+`** en 4.8. |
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