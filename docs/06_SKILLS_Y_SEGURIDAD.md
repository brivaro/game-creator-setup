# DOCUMENTO 6 — `06_SKILLS_Y_SEGURIDAD.md`
## Configuración local de skills, qué añadir según tu juego y guía de seguridad

---

### 6.1. Qué hay instalado en este repositorio base (Ámbito: Proyecto / Local)
Esta plantilla usa el **gestor abierto de skills vía npm (`npx skills`)** y las mantiene **instaladas localmente dentro del proyecto** (`.agents/skills/` + `skills-lock.json`), **NO a nivel global (`-g`)**, para que cada proyecto sea reproducible y no contamine otros repositorios ni sesiones.

**Colección base instalada (`gamedev-skills/awesome-gamedev-agent-skills`):**
- **Disciplinas (16):** `ai-behavior-trees-utility-ai`, `audio-design`, `camera-systems`, `create-game-assets`, `dialogue-systems`, `game-ai`, `game-feel`, `game-ui-ux`, `game-visuals`, `input-systems`, `level-design`, `performance-optimization`, `physics-tuning`, `procedural-gen`, `save-systems`, `shader-programming`.
- **Géneros (9):** `card-game`, `fps-shooter`, `platformer`, `puzzle`, `roguelike`, `rpg`, `survival-crafting`, `tower-defense`, `visual-novel`.
- **Godot (16):** `godot-2d-movement`, `godot-3d-essentials`, `godot-animation`, `godot-audio`, `godot-csharp`, `godot-export`, `godot-gdscript`, `godot-gdscript-headless-testing`, `godot-multiplayer`, `godot-nodes-scenes`, `godot-physics`, `godot-resources`, `godot-shaders`, `godot-signals-groups`, `godot-tilemap`, `godot-ui-control`.
- **Web Engines (7):** `phaser-arcade-physics`, `phaser-core`, `pixijs-rendering`, `threejs-gltf-loading`, `threejs-materials-lighting`, `threejs-scene-setup`, `web-game-playtest`.
- **Workflows (6):** `game-docs`, `game-jam`, `game-loop`, `itch-publish`, `prototype-fast`, `steam-publish`.
- **Enrutador (`router`):** necesario para que `AGENTS.md` active automáticamente solo las 2–3 skills que tocan en cada tarea. Si falta, añadir localmente con:
  `npx skills add gamedev-skills/awesome-gamedev-agent-skills --skill router`
- **Buscador (`find-skills`, opcional y local):** si se quiere usar para descubrir nuevas skills, instalar **sin `-g`** (`npx skills add vercel-labs/skills --skill find-skills`). No ejecutar nunca sus sugerencias con `-y` a ciegas.

**Qué NO se ha incluido a propósito en esta base:**
- No se han descargado otros entornos (Unity, Unreal Engine, Bevy, Roblox, Defold, LÖVE, pygame, etc.) ni packs masivos de «estudio completo» para mantener el proyecto ligero y evitar conflictos entre skills.
- **En este repo concreto:** `.agents/skills/` contiene **56 carpetas** (las 54 base + `router` + `find-skills`), pero `skills-lock.json` todavía conserva una entrada huérfana para `ebitengine-game` (57 entradas en total). Cuando limpies el lock local, ejecuta `npx skills remove ebitengine-game` (o elimínala del lock) para mantener ambos sincronizados.
- **Baselines actuales de `awesome-gamedev-agent-skills` (dic 2026):** 82–83 skills en 12 motores, actualizadas a **Godot 4.8 / GDScript 2.0** y **Unity 6.7 LTS / 6.3 LTS**.

**Compatibilidad de rutas por agente:**
- `.agents/skills/` es la ruta universal que leen **Antigravity, Codex, Cursor, Gemini CLI, GitHub Copilot, Cline, OpenCode, Warp, Zed**, etc.
- **Claude Code** lee **`.claude/skills/`**. Si se usa Claude Code en un proyecto, verificar que esa carpeta reciba las skills/enlaces (`-a claude-code`).
- **Para restaurar o actualizar skills locales:**
  - Listar locales: `npx skills list` *(y globales para vigilar que no se cuele nada: `npx skills list -g`)*
  - Restaurar desde `skills-lock.json`: `npx skills install`
  - Revisar actualizaciones: `npx skills check` *(y leer cambios antes de aceptar `npx skills update`)*

---

### 6.2. Mapa rápido: según tus respuestas del Paso 0 → qué skills o repos añadir

Cuando termines la entrevista de `README.md` y sepas qué juego vas a crear, **no instales todo**: añade **solo** la fila que encaje con tus respuestas (siempre en ámbito local del proyecto, sin `-g`).

| Si en el Paso 0 respondes que tu juego será... | Qué añadir al proyecto (localmente) | Qué ya tienes en la base |
|---|---|---|
| **Godot 2D / 3D / Indie de 1 mecánica** | Opcional: `hi-godot/godot-ai` (MCP en editor vivo) o `Coding-Solo/godot-mcp`. | Ya tienes las 16 skills de Godot + `game-feel` + `game-loop` + `itch/steam-publish`. |
| **Godot voxel / excavable / terreno grande** | Repo `Zylann/godot_voxel` (voxel) o `TokisanGames/Terrain3D` (terreno) + `EffekseerForGodot4` (VFX). | `godot-3d-essentials`, `procedural-gen`, `performance-optimization`. |
| **Juego web 2D / 3D (Three.js / Phaser / PixiJS)** | `microsoft/playwright-mcp` (capturas/tests en navegador) + opcional `nexu-io/opengame` (remix de plantillas). | Ya tienes las 7 skills web (`threejs-*`, `phaser-*`, `pixijs-rendering`, `web-game-playtest`). |
| **Unity (en vez de Godot/Web)** | Plugin oficial `Unity-Technologies/unity-agent-plugin` + Unity CLI (o skills de Unity de `awesome-gamedev-agent-skills`). | Disciplinas, géneros y workflows. |
| **Unreal Engine (AAA / hiperrealismo)** | Unreal MCP integrado (5.8/5.9+) + skills de UE (`ehartye/agent-unreal` o bundle Unreal de `awesome-gamedev-agent-skills`). | Disciplinas (`fps-shooter`, `shader-programming`, `performance-optimization`). |
| **3D propio / limpieza de assets en Blender** | `EL4CTEO/blender-skills` (o `majidmanzarpour/blender-game-skills`) + Blender MCP. | `create-game-assets`, `game-visuals`. |
| **Low-poly / Voxel modelado a mano con IA** | Plugin **Blockbench MCP** (`jasonjgardner/blockbench-mcp-plugin` o `sosadly/blockbench-mcp`). | `create-game-assets`, `game-visuals`. |
| **Documentación viva de APIs (evita versiones viejas)** | `upstash/context7` MCP (`@upstash/context7-mcp`). | `game-docs`. |

---

### 6.3. Cómo saber si una skill es segura antes de instalarla

> **Principio clave:** Una skill **no es una simple librería pasiva**. Es un conjunto de instrucciones (y a veces scripts) que **se ejecuta con los mismos permisos que tu agente de código** (acceso a tus archivos, terminal y variables de entorno).

#### Cómo interpretar los 3 escáneres de `skills.sh` (Gen, Socket, Snyk)
Al instalar o consultar en `skills.sh` verás tres análisis automáticos:
1. **Gen Agent Trust Hub:** evalúa comportamiento de instrucciones para agentes (*prompt injection*, robo de datos, riesgos de confianza).
2. **Socket:** analiza riesgo en dependencias y scripts/código incluido.
3. **Snyk:** analiza patrones de riesgo en texto, comandos sugeridos y seguridad de cadena de suministro.

**Importante:**
- **Por qué los 3 no siempre coinciden:** miden cosas distintas y usan reglas diferentes. Por ejemplo, **`find-skills`** suele aparecer como `Safe` en Gen, `0 alerts` en Socket y `Medium` o `Critical Risk` en Snyk porque su `SKILL.md` pide instalar con **`-g -y`** (global y sin confirmación humana) y confía en la popularidad para recomendar skills — no porque incluya malware.
- **Un «Safe / 0 alerts» tampoco garantiza seguridad al 100 %:** en **diciembre de 2026**, el incidente **`LeaderboardCoup`** (investigado por JFrog Security Research) reveló ~10.000 skills falsas/maliciosas que inundaron `skills.sh` manipulando los rankings *Hot/Trending* para distribuir un *infostealer* en dos fases (robo de credenciales, cookies, carteras y tokens).
- **Por qué fallaron los escáneres automáticos (brecha asíncrona):** las auditorías suelen ejecutarse *después* del primer despliegue o instalación, permitiendo subir código limpio y cambiarlo después, o alojar scripts fuera de GitHub. Aunque el índice se haya limpiado, **un badge `Safe` puede estar desactualizado**: fija siempre hashes en `skills-lock.json` y audita manualmente antes de instalar.

#### Checklist obligatorio de 6 comprobaciones antes de instalar CUALQUIER skill nueva
1. **¿Fuente oficial o autor verificable?** Entra al repositorio real de GitHub. Desconfía de cuentas nuevas con un solo repo, nombres que imitan a librerías famosas o clones con más descargas que el repo original.
2. **No te fíes solo del número de instalaciones:** las descargas pueden inflarse artificialmente.
3. **Instala TÚ en tu terminal, nunca dejes que el agente instale con `-y` o `-g`:** así ves las advertencias de seguridad y mantienes el control del alcance (local del proyecto).
4. **Inspecciona los archivos dentro de la carpeta instalada (`.agents/skills/<nombre>/`):**
   - Lee `SKILL.md` entero (o al menos busca comandos peligrosos).
   - **Banderas rojas:** descargas/ejecuciones remotas (`curl ... | sh`, `iwr ... | iex`, `eval`), lectura de cookies/llaveros/`.env`/tokens SSH, envío de claves por el chat, URLs desconocidas, código **ofuscado/minificado** o una carpeta **`node_modules/` escondida** dentro de la skill.
5. **Revisa actualizaciones antes de aplicarlas:** `npx skills update` actualiza todas a la vez; comprueba antes con `npx skills check` si hay cambios inesperados.
6. **Prioriza skills solo en texto (`SKILL.md` + `references/`) sobre skills con scripts ejecutables** cuando no conozcas bien al autor; y guarda el proyecto en Git para poder auditar o revertir cambios al instante.