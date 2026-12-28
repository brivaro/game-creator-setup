# DOCUMENTO 2 — `02_HERRAMIENTAS_SKILLS_Y_CONFIG_2026.md`
## Ecosistema actual (Diciembre 2026): modelos, skills, MCPs y herramientas de producción

---

### 2.1. Modelos y agentes de código líderes (Dic 2026)

| Agente / Plataforma | Modelos actuales (Dic 2026) | Cuándo elegirlo para videojuegos |
|---|---|---|
| **Claude Code** (Terminal / Desktop / IDE) | **Claude Opus 5.6** ($4/$20 MTok, 1M ctx, 128K out — lanzado 21 dic 2026), **Sonnet 5.6** ($2/$10 — nuevo estándar diario rápido), **Fable 5.2** ($8/$40 — razonamiento largo extremo) y **Haiku 5.5**. | Referente principal multiarchivo. Opus 5.6 dio un gran salto en **visión espacial, 3D y simulaciones** (incluye artefactos *Claude 3D Builds*). Usa Opus/Fable para arquitectura, físicas y shaders; Sonnet 5.6 para volumen y refactors. |
| **OpenAI Codex CLI / App / Cloud** (Rust, Apache-2.0) | **GPT-6.3 Astra** (lanzado 11 dic 2026; soporte de **audio y vídeo** y **Persistent Mode** para tareas de horas) + flag `--effort` en `codex exec` / `codex review`. | Muy robusto en ejecución sandbox autónoma larga (`codex -m gpt-6.3-astra`), *code review* automatizado y tiene **plugin oficial de Unity con 31 skills**. |
| **Google Antigravity** (Desktop App, IDE, CLI con ACP, 6 extensiones de IDE) | **Gemini 4 Carbon** (horizonte largo), **Gemini 4 Neon** (planificación) y **Gemini 4 Hydrogen** (ejecución 2.5× rápida) + *Orchestrator* y flotas `/swarm` / `/teamwork`. | Genial si quieres enrutamiento dinámico de modelos, edición visual en IDE (VS Code, JetBrains, Xcode, Zed, etc.) y trabajo en paralelo con subagentes. |
| **Cursor / OpenCode / DeepSeek TUI / Windsurf** | Multi-modelo (Opus 5.6, Astra, Gemini 4, DeepSeek V4.1, etc.). | Cursor destaca en inspección visual rápida y diffs inline; todos leen el estándar abierto `SKILL.md` y MCP. |

---

### 2.2. Repositorios y Plugins de Skills imprescindibles (Dic 2026)

Un **Skill** es una carpeta con `SKILL.md` (compatible con Claude Code, Codex, Cursor, Copilot, Antigravity, Gemini CLI, OpenCode) que usa **carga progresiva** para no saturar la ventana de contexto.

| Repo / Plugin | Qué incluye | Instalación exacta |
|---|---|---|
| **`gamedev-skills/awesome-gamedev-agent-skills` v3.1.0** *(Apache-2.0)* | **82 skills en 12 motores** (Godot 4.8, Unity 6.7/6.3 LTS, Unreal 5.9, Three.js r187+, Phaser 4.3, PixiJS 8.23, Bevy 0.20, Defold 1.14, Roblox, etc.) + **`router`** automático + **`game-loop`** (reanudable por diario) + **`game-docs`** (GDD modular y validador `check_docs.py`). | `npx skills add gamedev-skills/awesome-gamedev-agent-skills -y` + añadir la línea del `router` en `CLAUDE.md`/`AGENTS.md`/`GEMINI.md`. |
| **Plugin Oficial de Unity** *(Sept 2026, gratis)* | **29 skills en Claude Code** / **31 skills en Codex** escritos por los propios equipos de Unity (URP Render Graph, Shader Graph, UI Toolkit, 2D Pixel-Perfect/Tilemaps, Audio Mixers, Multiplayer, Localization, LevelPlay/IAP) + Unity CLI. | Claude Code: `/plugin marketplace add Unity-Technologies/unity-agent-plugin` → `/plugin install unity@unity-agent-plugin`. |
| **Skills especializados de Unreal Engine 5.8 / 5.9** | **`ehartye/agent-unreal`** (UE 5.8/C++/UEFN) y skills UE 5.9 verificados contra Epic (`ue-release-overview`, `nanite-geometry`, `lumen-lighting`, `megalights-shadows`, `substrate-materials`, `shader-compilation-pso`, `tsr-upscaling-post`, `animation-systems`, `metahuman-characters`, `niagara-vfx`) que evitan que la IA use cvars/APIs obsoletas. | Instalar como skill en `.claude/skills/` o vía repo correspondiente (iniciar siempre por `ue-release-overview`). |
| **`nexu-io/opengame`** *(Apache-2.0)* | **100+ plantillas jugables** + *One-Click Remix/Re-style* + 18 manuales de 3C, animación, audio, playable ads y QA. | `npx skills add https://github.com/nexu-io/opengame/tree/skills --skill opengame` (o `--skill openmotion-game`). |
| **`vercel-labs/skills` → `find-skills`** | Buscador en **`skills.sh`** (>1.7M skills). Audita instalaciones, estrellas, autor y seguridad. | `npx skills add vercel-labs/skills --skill find-skills` |
| **`EL4CTEO/blender-skills` & `majidmanzarpour/blender-game-skills`** | **28 skills + 45 herramientas headless** para Blender 5.2 LTS / 5.3 (modelado, UVs, PBR, baking, rigging, animación, exportación GLB/FBX y QA contra referencias). | Claude Code: `/plugin marketplace add EL4CTEO/blender-skills` → `/plugin install blender-agent-skills@blender-agent-skills` (Codex: `codex plugin marketplace add EL4CTEO/blender-skills`). |
| **`Donchitos/Claude-Code-Game-Studios`** | 49 agentes y 75 skills que simulan un estudio completo (diseño, arte, QA, productor). *Útil para proyectos medianos/grandes estructurados; excesivo para prototipos rápidos.* | `git clone https://github.com/Donchitos/Claude-Code-Game-Studios.git mi-juego` |

**Niveles de esfuerzo de `Game Loop` (`awesome-gamedev-agent-skills`):**
`Quick Play` (≤3 pasadas, controles y reintento) · `Arcade` *(default, ≤8 pasadas, reto+arte+sonido)* · `Overdrive` (≤16, rutas/cámaras/ritmo) · `Insane` (≤32, *late-game* y rendimiento) · `Ultra` (sin límite — **pon siempre tope de horas o pasadas** y usa `/goal` para sesiones largas).

> **Seguridad al instalar Skills:** Un skill ejecuta con los permisos de tu agente. Revisa `SKILL.md` y sus scripts antes de instalar de desconocidos, prioriza >1K instalaciones / fuentes oficiales y **trabaja siempre en rama Git con commits frecuentes**.

---

### 2.3. Prerrequisitos e instalación local para que la IA opere tus motores (MCP + CLI)

#### Base universal (instalar una vez en tu PC)
1. **Git** (en Windows incluye Git Bash, necesario para muchos hooks).
2. **Node.js 22+ LTS** (`npx skills`, Vite, servidores MCP JS/TS, OpenGame).
3. **Python 3.10+ y `uv`** (`curl -LsSf https://astral.sh/uv/install.sh | sh` | Windows PowerShell: `irm https://astral.sh/uv/install.ps1 | iex`). *El 80% de fallos de MCP en Blender/Godot se deben a no tener `uv` en el `PATH`.*
4. **Google Chrome / Chromium** (para pruebas automáticas de navegador con Playwright).
5. **Carpeta local sin sincronización cloud** (evita OneDrive/Dropbox/iCloud en carpetas de motores: bloquean `.uid`, `Library/` o sockets MCP).

#### Conexión exacta por motor y herramienta (Dic 2026)

| Motor / App | Versión actual (Dic 2026) | Cómo conectar a la IA (MCP / CLI) | Novedades y advertencias críticas |
|---|---|---|---|
| **Godot Engine** | **Godot 4.8 stable** (10 dic 2026; si usas C#, requiere **.NET 10 SDK**) | **Opción A — Editor vivo + Playtest visual (`hi-godot/godot-ai` v4.6.2+, MIT):** requiere Godot 4.7+ y `uv`. Instálalo desde el tab **Asset Store** de Godot → *Project Settings → Plugins* → abre el dock *Godot AI → Clients & Tools* y pulsa *Configure* para Claude/Codex/Antigravity (46–47 herramientas: árbol vivo, scripts, capturas y envío de teclas).<br>**Opción B — Headless CLI (`Coding-Solo/godot-mcp`, MIT):** cualquier Godot 4.x (`claude mcp add godot -- npx @coding-solo/godot-mcp` con `GODOT_PATH`; mejor compilar desde GitHub porque npm 0.1.1 va atrasado).<br>**Opción C — Sin Node (`yurineko73/Godot-MCP-Native`):** puro GDScript. | **Sin MCP oficial** de Godot Foundation. `godot-ai` usa token local y telemetría activada por defecto (puedes apagarla). Verifica scripts sin editor con `godot --headless --path . --check-only --script ...`. Godot 4.8 trae **Jolt Physics por defecto** (desde 4.6), **`Trail3D`**, **Texture Streaming** (Forward+/Mobile), **screen-space contact shadows**, **multi-bounce AO**, **decals en Web/Compatibility** y edición 2D/UI en *Game View*. |
| **Unreal Engine** | **UE 5.9** (10 dic 2026) / UE 5.8 | **Oficial integrado:** En **UE 5.9**, **Unreal MCP** arranca automáticamente con el editor en `http://127.0.0.1:8000/mcp` y mantiene sesiones tras reinicios. En UE 5.8 activa *Unreal MCP + All Toolsets* y *Auto Start Server*.<br>**Dentro del editor:** usa el nuevo panel **Unreal Assistant** para correr Claude Code, Codex, Cursor u OpenCode directamente.<br>Conectar Claude Code externo: `claude mcp add --scope user --transport http unreal-engine http://127.0.0.1:8000/mcp` (Codex usa `.codex/config.toml` generado por el editor). | Para UE 5.0–5.7 usa **`Ue-mcp`** o **`EngineWire`** (MIT). UE 5.9 añade **Unreal Canvas** (concept art, imagen/vídeo/mallas 3D con GPU ≥8 GB), **target Web**, Python 3.13.17 expandido (MetaSounds, PCG, Niagara, Sequencer, MetaHuman Animator) y *Agent-driven* Animator. |
| **Unity** | **Unity 6.7 LTS** (9 dic 2026) / 6.3 LTS | **Oficial (gratis, recomendado 6+):** usa **Unity CLI** (`unity pipeline install` + `unity mcp configure <cliente>`) junto al **Plugin Oficial (29/31 skills)**. Las llamadas directas `unity command` y `unity eval` son más rápidas y gastan menos tokens que MCP.<br>**Alternativa open-source (2021.3–6.x):** **`CoplayDev/unity-mcp`** (MIT). | ⚠️ **No mezcles `com.unity.ai.assistant` (ya deprecado para MCP) con `CoplayDev/unity-mcp`**: causan conflictos de `System.Collections.Immutable` y bloqueos en `AssetDatabase` en Unity 6.3–6.5. Nunca borres/muevas assets sin su `.meta`. |
| **Blender** | **Blender 5.2 LTS / 5.3** (o 4.5 LTS) | **Oficial (`Blender Lab MCP` v1.0.3+, GPL-3.0):** Blender 5.1+, 26 tools, conector oficial en Claude; ideal para analizar escenas, nodos, batches y API Python.<br>**Comunidad (`ahujasid/mcp-for-blender`, antes `blender-mcp`, MIT):** `uvx mcp-for-blender`, permite inspeccionar viewport, importar CC0 (Poly Haven/ambientCG) y generar vía Tripo/Meshy/Rodin/Hunyuan/TRELLIS.2/World Labs Atlas. | **Guarda siempre tu `.blend` antes** (ejecuta Python `bpy` arbitrario; usa `BLENDER_MCP_SAFE_MODE=1` si quieres restricciones). No actives dos servidores a la vez. |
| **Blockbench** *(Low-poly / Voxel)* | Desktop actual | **`jasonjgardner/blockbench-mcp-plugin`** (v1.10+, carga URL en *File → Plugins*) o **`sosadly/blockbench-mcp`** (86 tools con quality gates). | Permite a la IA crear cubos/mallas, pintar texturas pixel a pixel, hacer rigs, animar keyframes y tomar capturas de control. |
| **Web 2D / 3D** | **Three.js r188** (21 dic 2026) · **Phaser 4.3** · **PixiJS 8.23** · **Rapier** | `npm` + **Vite** + **TS** + **`microsoft/playwright-mcp`** (`@playwright/mcp` para ver capturas, accesibilidad y testear teclado/ratón/táctil). | ⚠️ **En Three.js r188** usa `WebGPURenderer` + TSL (`LOD.transition`, `GPUTimer`), pero **NO importes `GTAOPass`, `SSAOPass`, `SSRPass` ni `Water2`** (eliminados sin aviso en r188). |
| **Docs & Contexto** | Siempre actualizado | **`upstash/context7`** (`@upstash/context7-mcp`). | Evita alucinaciones trayendo la documentación exacta de la versión instalada de Godot/Three.js/Phaser/Unity. |

---

### 2.4. Herramientas de Assets, Mundos 3D, Animación, VFX y Audio (Dic 2026)

La IA de código **no debe generar a mano mallas orgánicas complejas ni audio final**. Combínala con este pipeline especializado:

* **Mundos 3D completos / Entornos explorables:**
  * **World Labs Marble:** convierte texto, imágenes, panoramas, vídeo o un *blockout* en **Chisel** en entornos 3D espacialmente consistentes exportables como **Gaussian Splats** (hasta 2M de puntos) o mallas **GLB** para motores. (Three.js r186–r188 ya soporta `KHR_gaussian_splatting` glTF y `Gaussian Splat Lite v2`).
* **Modelos y Props 3D:**
  * **Tripo AI (v3.1 / P1 / H3.5):** excelente topología *quad* y opción **Tripo P1** para assets *low-poly* ligeros de juego + auto-rigging.
  * **Hyper3D Rodin (Gen-2.5):** máxima fidelidad y PBR 4K en *hero assets* estáticos.
  * **Meshy (7.1/7.5):** muy rápido para *props* y texturizado (*elige plan de pago para derechos comerciales; el gratis es CC-BY*).
  * **Microsoft TRELLIS.2 (MIT):** open-source local/cloud que genera `.glb` con mapas PBR y uso comercial permitido. *(Ojo: Hunyuan3D 2.1 tiene restricción de licencia en la UE/Reino Unido; si lo usas, revisa Hunyuan 3.1 Pro alojado o usa TRELLIS.2/Tripo/Rodin)*.
  * **Sloyd:** generación paramétrica limpia ideal para *props low-poly* optimizados.
  * **Blockbench MCP / Blender MCP:** insustituibles para arquitectura modular, armas *hard-surface*, diorama voxel/low-poly y limpieza final (escala real 1u = 1m, pivote en la base, colisión simple, decimado de triángulos).
* **Sprites 2D, Pixel Art, Tilesets y UI:**
  * **PixelLab** (MCP oficial + extensión Aseprite + generador de VFX pixel art en spritesheet), **Sprixen** (`api.sprixen.com/v1/mcp`, bloqueo de estilo en todo el proyecto y exportación para Godot/Phaser/Unity), **Ludo.ai** (`mcp.ludo.ai/mcp`, spritesheets con 641 presets en 8 direcciones, tilesets de 16 tiles Godot/Tiled, *normal maps* pixel-accurate), **Retro Diffusion**, **Mable MCP** (`studio.mable.gg/mcp` — además de sprites/VFX/audio, publica juegos HTML5 con analíticas de retención >30s).
* **Animación 3D:**
  * **Cascadeur 2026.1:** animación asistida por IA y física (AutoPosing, AutoPhysics, Root Motion tool, limpieza de penetraciones, cuadrúpedos, LiveLink con UE5). **Ojo:** el plan gratuito solo exporta `.casc`; para exportar FBX/USD comercialmente hace falta Indie/Pro (*rent-to-own* anual).
  * **Reallusion AccuRig + Adobe Mixamo:** auto-rigging humanoide gratuito y librerías rápidas de locomoción.
  * **Motorica:** síntesis de locomoción reactiva multi-estilo sin *foot sliding*.
  * **Video-to-Mocap sin traje:** **DeepMotion**, **Plask**, **Rokoko Video**, **Autodesk Flow Studio**.
* **VFX:**
  * **Effekseer 1.7/1.8** (`effekseer/EffekseerForGodot4` + skill `effekseer-vfx`), **ParticleFX Studio MCP** (`mcp.particlefx.studio/mcp` — efectos 2D listos para `SpriteFrames` de Godot 4, Phaser o Unity), **Niagara** (UE 5.9), **`Trail3D` + `GPUParticles3D`** (Godot 4.8).
* **Audio, Voces y Música:**
  * **ElevenLabs MCP** (`elevenlabs/elevenlabs-mcp` — Voice Design v4, Eleven Music v2 con BPM/tonalidad/intensidad por tiempos, y SFX hasta 30 s libres de regalías en planes de pago).
  * **Daydream MCP:** música adaptativa por *stems*, tempo/tonalidad fijos, loops sin corte + SFX hasta 30 s.
  * **GameSFX MCP** (`gamesfx.dev/mcp`): biblioteca + generador comercial gratuito para juegos.
  * **Stable Audio Open:** generación local hasta 47 s.

> **Nota legal (Steam / Tiendas 2026):** Las ayudas de programación con IA no suelen requerir aviso especial, pero **los assets visuales/sonoros pre-generados por IA que empaquetas en el juego final sí exigen transparencia en Steam** y licencias comerciales limpias (evita outputs *free/CC-BY* o con restricciones regionales en juegos de pago).