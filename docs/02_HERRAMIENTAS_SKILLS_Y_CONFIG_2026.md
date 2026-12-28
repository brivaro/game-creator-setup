# DOCUMENTO 2 — `02_HERRAMIENTAS_SKILLS_Y_CONFIG_2026.md`
## Ecosistema actual (Dic 2026): qué instalar, configurar y qué Skills dar a tus agentes

### 2.1. Modelos y agentes de código líderes en diciembre de 2026
- **Claude Code (Terminal/IDE):** Principal referente para proyectos complejos multiarchivo; con **Claude Opus 5.6** y **Sonnet 5.6** (lanzados en dic 2026, 1M de contexto y razonamiento/visión espacial muy mejorados para 3D, simulaciones y depuración visual). *Truco de coste:* usa Opus 5.6 para arquitectura, shaders y diseño espacial; Sonnet 5.6 para volumen y refactorizaciones.
- **OpenAI Codex CLI (Rust, Apache-2.0) / Codex Cloud:** Muy eficiente en tokens y potente en ejecución autónoma prolongada (con modelos GPT-6 Sol/Luna).
- **Cursor (IDE visual basado en VS Code) / Google Antigravity (IDE multiagente que sustituyó a Gemini CLI / Code Assist en junio 2026):** Excelentes si prefieres interfaz visual o lanzar agentes en paralelo.

### 2.2. Los mejores repositorios de Skills para Agentes de Videojuegos
Un **Skill** es una carpeta con un `SKILL.md` (formato abierto compatible con Claude Code, Codex, Cursor, Copilot, Antigravity/Gemini CLI, Kiro) que se carga solo cuando hace falta (**divulgación progresiva**) para no ensuciar el contexto.

| Repo / Skill | Para qué sirve | Cómo instalarlo / usarlo |
|---|---|---|
| **`gamedev-skills/awesome-gamedev-agent-skills`** *(tu link 1)* | **Imprescindible.** 82 skills en 12 motores (Godot 4.8, Unity 6.3/6.7 LTS, Unreal 5.9, Three.js r187, Phaser 4.3, PixiJS 8.23, Bevy 0.20, Roblox, Defold, etc.) + **`router`** automático + **`game-loop`** (construye, juega, itera y guarda un diario para retomar sesiones). | `npx skills add gamedev-skills/awesome-gamedev-agent-skills -y` y añade a tu `CLAUDE.md`/`AGENTS.md`: *"For any game-development task, load the `router` skill first and follow the skill it points to."* |
| **`vercel-labs/skills` → `find-skills`** *(tu link 2)* | Meta-skill buscador del ecosistema `skills.sh`. Permite al agente buscar, **verificar seguridad/estrellas/descargas** e instalar skills nuevos. | `npx skills add vercel-labs/skills --skill find-skills` (y luego `npx skills find [tema]`). |
| **`Donchitos/Claude-Code-Game-Studios`** | 49 agentes y 75 skills que simulan un estudio entero (director creativo, diseño, arte, QA, productor). **Ojo:** genial para juegos medianos/grandes estructurados; excesivo si solo quieres prototipar rápido 1 mecánica. | `git clone https://github.com/Donchitos/Claude-Code-Game-Studios.git mi-juego`. |
| **`EL4CTEO/blender-skills`** y **`majidmanzarpour/blender-game-skills`** | Flujos profesionales de Blender (5.2+/5.3+ o 4.2+): modelado, UVs, PBR, baking, rigging, animación, exportación GLB/FBX y QA medido contra referencias. | `npx skills add majidmanzarpour/blender-game-skills --skill blender-image-to-3d -a claude-code` o `npx @el4cteo/blender-skills`. |

**Niveles de `Game Loop` de `awesome-gamedev-agent-skills`** (útil en tus prompts):
- `Quick Play` (≤3 pasadas): dejar controles y reintento clavados.
- `Arcade` *(por defecto, ≤8 pasadas)*: ajustar reto, arte y sonido.
- `Overdrive` (≤16 pasadas): rutas, cámaras y ritmo.
- `Insane` (≤32 pasadas): pulido de *late-game* y optimización.
- `Ultra` (sin límite — pon SIEMPRE límite de horas o pasadas para no quemar tokens). Se combina con `/goal` en sesiones largas.

> **Seguridad de Skills:** Un Skill tiene los mismos permisos que el agente que lo ejecuta. Revisa siempre el `SKILL.md` y sus scripts antes de instalar nada de autores desconocidos. Prioriza repos auditados con >1K instalaciones / estrellas.

### 2.3. Qué instalar en tu ordenador para que la IA **interactúe directamente** con cada motor (MCP + CLI)

#### Prerrequisitos base universales (instalar una sola vez)
1. **Git** (en Windows, Git para Windows te da también Git Bash para ejecutar hooks).
2. **Node.js 22+ LTS** (para `npx skills`, servidores MCP en JS/TS, Vite y juegos web).
3. **Python 3.10+ y `uv`** (`curl -LsSf https://astral.sh/uv/install.sh | sh` o en Windows PowerShell: `irm https://astral.sh/uv/install.ps1 | iex`). **Muchísimos fallos de MCP vienen de no tener `uv` instalado**.
4. **Google Chrome o Chromium** (para que el agente abra, juegue y haga capturas de juegos web con Playwright).
5. **Tu agente CLI** (ej. Claude Code, Codex CLI) + carpeta del proyecto en disco local (**desactiva OneDrive/Dropbox** en esa carpeta para evitar bloqueos y cuelgues de MCP).

#### Configuración por motor

| Motor / Herramienta | Versión actual (Dic 2026) | Qué instalar y activar para conectar la IA (MCP) | Notas clave |
|---|---|---|---|
| **Godot Engine** | **Godot 4.8 stable** (10 dic 2026) *(si usas C#, instala **.NET 10 SDK**)* | **Opción A (recomendada, editor vivo):** plugin MIT **`hi-godot/godot-ai` v4** (desde la Asset Store de Godot → activar en *Project Settings → Plugins* → elegir tu cliente en el panel). Requiere `uv` y Godot 4.7+.<br>**Opción B (universal/headless):** **`Coding-Solo/godot-mcp`** (`@coding-solo/godot-mcp`) con variable `GODOT_PATH` apuntando al ejecutable. | Godot 4.8 trae **Jolt Physics por defecto**, **Trail3D**, **Texture Streaming** (Forward+/Mobile), **screen-space contact shadows**, **multi-bounce AO** y pruebas `godot --headless`. |
| **Unreal Engine** | **UE 5.8 / 5.9** | **Oficial de Epic (integrado desde UE 5.8):** *Edit → Plugins* → activar **Unreal MCP** y **All Toolsets** → reiniciar. En *Editor Preferences → Model Context Protocol* activar **Auto Start Server** (ruta `/mcp`, puerto `8000`).<br>Conectar Claude Code: `claude mcp add --scope user --transport http unreal-engine http://127.0.0.1:8000/mcp`. | Para Claude Desktop usa `mcp-remote@latest --transport http-only --protocol auto`. Requiere buena GPU/RAM y compilar con C++ / Visual Studio 2022/2026 si usas código nativo. |
| **Unity** | **Unity 6.3 LTS / 6.7 LTS** | **Oficial (gratis):** en Unity 6+, usa el **servidor MCP oficial vía Unity CLI** (sustituye al antiguo integrado en AI Assistant).<br>**Alternativa open-source:** **`CoplayDev/unity-mcp`** (especialmente si estás en Unity 2021/2022) o `IvanMurzak/Unity-MCP`. | Revisa la disciplina `.meta`/GUID: **nunca borres ni muevas assets fuera de Unity** sin mover su `.meta`. |
| **Blender** | **Blender 4.2+ / 5.2 LTS / 5.3** | **Opción oficial:** **Blender Lab MCP** (verificado en el directorio de Claude Desktop/Code).<br>**Opción comunidad:** **`ahujasid/blender-mcp`** (además permite traer assets CC0 de Poly Haven, buscar en Sketchfab y llamar a Rodin/Hunyuan3D). | **¡Guarda siempre tu `.blend` antes!** Ambos servidores ejecutan Python arbitrario (`bpy`). Solo uses uno a la vez. |
| **Web 2D / 3D** | **Three.js r187**, **Phaser 4.3**, **PixiJS 8.23**, **Rapier** (WASM) | `npm` + **Vite** + **TypeScript** + **Playwright** (o el skill `web-game-playtest` de `awesome-gamedev-agent-skills`). | **No necesita motor pesado.** La IA escribe, compila, abre en navegador, pulsa teclas y saca capturas en segundos. |

### 2.4. Herramientas especializadas de Assets, Animación, VFX y Audio (Dic 2026)
La IA de código **no genera buenas mallas complejas ni audio final por sí sola**; combínala con estas herramientas:
- **Modelos 3D (IA → juego):**
  - **Tripo AI:** la mejor topología *quad* limpia (P2) y auto-rigging para personajes/NPCs.
  - **Meshy:** ideal para *props* rápidos (fija siempre un ID de modelo explícito en pipelines).
  - **Hyper3D Rodin:** mejor fidelidad para *hero assets* estáticos.
  - **Ludo.ai / 3D AI Studio:** suites integradas con rigs nombrados por motor.
  - **Blender MCP:** insuperable para **kits modulares, arquitectura *hard-surface* y limpieza** (escala real, pivote en la base, colisión simple, reducción de triángulos).
  - *Regla de oro:* «generado» **no es** «game-ready». Pasa todo asset por presupuesto de polígonos, revisión de UVs, texturas a 1024-2048 px (salvo héroes) y licencia comercial. (Ojo: modelos locales como Hunyuan3D 2.1 tienen restricciones territoriales en la UE para uso comercial).
- **Sprites 2D, Iconos, Tilesets y UI:** **Sprixen** (tiene MCP, genera kits enteros con estilo consistente), **PixelLab** (MCP, rey en pixel art), **Retro Diffusion**, **SpriteCook**.
- **Animación 3D:** **Cascadeur** (animación asistida por física e IA para combate/arcos/contactos), **Mixamo** (librería rápida humanoide), **DeepMotion / Plask / Rokoko Video** (video-to-motion desde un vídeo grabado con el móvil).
- **VFX:** **Effekseer** (3D multi-motor gratis), **ParticleFX Studio** (2D/pixel art con MCP y spritesheets), **Niagara** (UE5), **Trail3D + GPUParticles3D** (Godot 4.8).
- **Audio y Música:** **ElevenLabs Sound Effects** (loops sin corte, licencia comercial en planes de pago, tiene servidor MCP), **Stable Audio** (licencia comercial para juegos incluso en plan gratuito), **Daydream** (música con tempo/tonalidad fijada, loops sin corte y *stems* para música adaptativa), **AIVA Pro** (copyright propio + MIDI). *Truco:* evita herramientas que no dejen descargar ni usar comercialmente en juegos (como Udio actualmente).