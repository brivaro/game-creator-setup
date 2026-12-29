# 06 — Skills: qué hay, qué añadir y cómo instalar con seguridad

---

## 6.1. Qué trae este repositorio

Las skills están en `.agents/skills/`, dentro del proyecto y nunca globales, para que cada juego sea reproducible.

- **Punto de entrada:** `router` elige las dos o tres que hacen falta en cada tarea.
- **Propia:** `godot-seamless-world`, para mundos continuos sin parpadeos, generación por código y trabajo sin motor. Solo texto, escrita para este kit.
- **Godot (16):** `godot-2d-movement`, `godot-3d-essentials`, `godot-animation`, `godot-audio`, `godot-csharp`, `godot-export`, `godot-gdscript`, `godot-gdscript-headless-testing`, `godot-multiplayer`, `godot-nodes-scenes`, `godot-physics`, `godot-resources`, `godot-shaders`, `godot-signals-groups`, `godot-tilemap`, `godot-ui-control`.
- **Disciplinas (16):** `ai-behavior-trees-utility-ai`, `audio-design`, `camera-systems`, `create-game-assets`, `dialogue-systems`, `game-ai`, `game-feel`, `game-ui-ux`, `game-visuals`, `input-systems`, `level-design`, `performance-optimization`, `physics-tuning`, `procedural-gen`, `save-systems`, `shader-programming`.
- **Géneros (9), web (7), flujos (6)** y `find-skills`, el buscador.

Todas menos la propia vienen de `gamedev-skills/awesome-gamedev-agent-skills` (Apache-2.0) y `vercel-labs/skills`.

**Dónde las lee cada agente.** `.agents/skills/` la leen Codex, Cursor, Gemini CLI, Copilot, OpenCode y otros. Claude Code lee `.claude/skills/`: copia allí las que quieras tener a mano, o pídele que abra `.agents/skills/<nombre>/SKILL.md`.

**Comandos:** `npx skills list` para ver, `npx skills install` para restaurar desde `skills-lock.json`, `npx skills check` antes de actualizar. La propia no figura en el fichero de bloqueo porque no se descarga.

---

## 6.2. Qué añadir para juegos en Godot con Claude Code

Revisado en diciembre de 2026. Ninguna está instalada. Todas son MIT.

| Skill o herramienta | Qué aporta | Recomendación |
|---|---|---|
| `EL4CTEO/godot-skills` | Skills de Godot; interesan `godot-3d`, `godot-shaders-vfx` y `godot-performance` | **Sí, solo esas tres y copiadas a mano.** Cinco nombres chocan con los de este repositorio y su instalador borra las carpetas con el mismo nombre |
| `ndragun92/gamedev-craft` | Criterio de diseño: `audit` y `visual-readability`. Solo texto | **Sí.** Es muy reciente: lee las dos antes |
| `DeadInternetStudios/unslop-godot` | Busca código y escenas con vicios de IA | **Sí, primero con `--dry-run`.** Su `init` añade *hooks* a `.claude/settings.json` |
| `owoevan-dev/sfx-skill` | Efectos de sonido por código (Python y NumPy) | **Sí**, si se amplía el audio sintetizado |
| `satelliteoflove/godot-mcp` | Jugar y observar desde el agente | **A prueba**, para el sigilo del Revisor. Se solapa con `godot-ai` |
| `hi-godot/godot-ai` | Editor en vivo, capturas y entrada | **Ya en uso** en el PC. Actualízalo desde su panel |
| `Aureliolo/gdharness` | Pruebas automáticas | Solo si falla la anterior |
| `Serion89/gamedev` | Colección general | Esperar: demasiado nueva |
| `achimala/dream-loop` | Iterar contra una imagen objetivo | No instalar. Copia la idea: captura objetivo y crítico aparte |
| `jame581/GodotPrompter`, `nathanhoad/godot_dialogue_manager`, `TokisanGames/Terrain3D` | Prompts, diálogos ramificados, terreno grande | No para un juego lineal con textos en CSV y terreno generado |

**Orden sugerido:** `gamedev-craft`, luego `unslop-godot --dry-run`, luego las tres de `godot-skills`. Una cada vez, con un commit antes y otro después.

---

## 6.3. Qué añadir según el tipo de juego

| Juego | Añadir | Ya está |
|---|---|---|
| Godot 2D o 3D | Lo del apartado 6.2 | Skills de Godot, `game-feel`, `game-loop`, publicación |
| Godot con vóxeles o mundo abierto | `Zylann/godot_voxel` o `TokisanGames/Terrain3D` | `procedural-gen`, `performance-optimization` |
| Web 2D o 3D | `microsoft/playwright-mcp`; opcional `nexu-io/opengame` | Las siete skills web |
| Unity | Plugin oficial `Unity-Technologies/unity-agent-plugin` y Unity CLI | Disciplinas y géneros |
| Unreal Engine | Unreal MCP integrado y skills de Unreal | Disciplinas |
| Modelos propios en Blender | `EL4CTEO/blender-skills` y el MCP oficial de Blender | `create-game-assets`, `game-visuals` |
| Vóxel o baja poligonización a mano | `jasonjgardner/blockbench-mcp-plugin` | `create-game-assets` |
| Consultar la API exacta | `upstash/context7` | |

---

## 6.4. Cómo saber si una skill es segura antes de instalarla

> **Principio clave:** Una skill **no es una simple librería pasiva**. Es un conjunto de instrucciones (y a veces scripts) que **se ejecuta con los mismos permisos que tu agente de código** (acceso a tus archivos, terminal y variables de entorno).

### Cómo interpretar los 3 escáneres de `skills.sh` (Gen, Socket, Snyk)
Al instalar o consultar en `skills.sh` verás tres análisis automáticos:
1. **Gen Agent Trust Hub:** evalúa comportamiento de instrucciones para agentes (*prompt injection*, robo de datos, riesgos de confianza).
2. **Socket:** analiza riesgo en dependencias y scripts/código incluido.
3. **Snyk:** analiza patrones de riesgo en texto, comandos sugeridos y seguridad de cadena de suministro.

**Importante:**
- **Por qué los 3 no siempre coinciden:** miden cosas distintas y usan reglas diferentes. Por ejemplo, **`find-skills`** suele aparecer como `Safe` en Gen, `0 alerts` en Socket y `Medium` o `Critical Risk` en Snyk porque su `SKILL.md` pide instalar con **`-g -y`** (global y sin confirmación humana) y confía en la popularidad para recomendar skills — no porque incluya malware.
- **Un «Safe / 0 alerts» tampoco garantiza seguridad al 100 %:** en **diciembre de 2026**, el incidente **`LeaderboardCoup`** (investigado por JFrog Security Research) reveló ~10.000 skills falsas/maliciosas que inundaron `skills.sh` manipulando los rankings *Hot/Trending* para distribuir un *infostealer* en dos fases (robo de credenciales, cookies, carteras y tokens).
- **Por qué fallaron los escáneres automáticos (brecha asíncrona):** las auditorías suelen ejecutarse *después* del primer despliegue o instalación, permitiendo subir código limpio y cambiarlo después, o alojar scripts fuera de GitHub. Aunque el índice se haya limpiado, **un badge `Safe` puede estar desactualizado**: fija siempre hashes en `skills-lock.json` y audita manualmente antes de instalar.

### Checklist obligatorio de 6 comprobaciones antes de instalar CUALQUIER skill nueva
1. **¿Fuente oficial o autor verificable?** Entra al repositorio real de GitHub. Desconfía de cuentas nuevas con un solo repo, nombres que imitan a librerías famosas o clones con más descargas que el repo original.
2. **No te fíes solo del número de instalaciones:** las descargas pueden inflarse artificialmente.
3. **Instala TÚ en tu terminal, nunca dejes que el agente instale con `-y` o `-g`:** así ves las advertencias de seguridad y mantienes el control del alcance (local del proyecto).
4. **Inspecciona los archivos dentro de la carpeta instalada (`.agents/skills/<nombre>/`):**
   - Lee `SKILL.md` entero (o al menos busca comandos peligrosos).
   - **Banderas rojas:** descargas/ejecuciones remotas (`curl ... | sh`, `iwr ... | iex`, `eval`), lectura de cookies/llaveros/`.env`/tokens SSH, envío de claves por el chat, URLs desconocidas, código **ofuscado/minificado** o una carpeta **`node_modules/` escondida** dentro de la skill.
5. **Revisa actualizaciones antes de aplicarlas:** `npx skills update` actualiza todas a la vez; comprueba antes con `npx skills check` si hay cambios inesperados.
6. **Prioriza skills solo en texto (`SKILL.md` + `references/`) sobre skills con scripts ejecutables** cuando no conozcas bien al autor; y guarda el proyecto en Git para poder auditar o revertir cambios al instante.