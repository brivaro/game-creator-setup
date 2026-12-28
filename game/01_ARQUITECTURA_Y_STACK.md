# 01 — Arquitectura y Stack Técnico

## 1. Motor y Entorno Fijado
- **Motor:** Godot Engine **`4.8-stable`** (edición *Standard*, GDScript tipado estático — licencia MIT).
- **Renderizador:** `Forward+` (Direct3D 12 por defecto en Windows 11, Vulkan fallback). **Sin ray tracing**.
- **Físicas:** **Jolt Physics** (integrado por defecto en Godot 4.6+), `fixed timestep` a **60 Hz** + interpolación física activada.
- **Hardware de desarrollo:** Windows 11 + GPU **NVIDIA RTX 4060**.
- **Hardware objetivo (mínimo cómodo):** PC gama media (**1080p @ 60 FPS**, `<16.6 ms/frame`, `<250 draw calls` visibles). *Regla: no diseñar para lo que aguanta la RTX 4060 en bruto; perfilar siempre buscando margen de sobra.*

## 2. Herramientas Locales y MCPs (Presupuesto 0 €)
- **Control de versiones:** Git + Git LFS (`*.glb`, `*.blend`, `*.wav`, `*.ogg`, `*.png`, `*.tga`, `*.exr`).
- **MCP Editor Godot:** **`hi-godot/godot-ai` v4** (MIT, requiere `uv` y Godot 4.7+; incluye fix de seguridad en Windows `GHSA-57gf-8755-xc98`).
- **Docs vivas API:** `@upstash/context7-mcp` (evita alucinaciones de APIs Godot anteriores a 4.8).
- **3D & Modular Kit:** **Blender 5.2 LTS** + **un solo** servidor MCP (`Blender Lab MCP` oficial o `ahujasid/mcp-for-blender` con `BLENDER_MCP_SAFE_MODE=1`). *Backup en Git siempre antes de ejecutar scripts `bpy`.*
- **2D / Texturas / Diario:** Krita o GIMP (open-source).
- **Audio / Edición:** Audacity (recorte de transitorios, normalización dB y *loop seams*). SFX inicialmente de librerías **CC0** verificadas; opción de `sfx-gen-mcp` local **solo** tras confirmar licencia comercial para Steam. Voces IA locales en Fase 5 (verificando licencia comercial).
- **Skills locales (`.agents/skills/` + `skills-lock.json`):** colección Godot/diseño base + `router` (limpiar entrada huérfana `ebitengine-game` si proviene de la plantilla). Nunca instalar con `-g` ni `-y`.

## 3. Estructura de Carpetas (`res://`)
```text
res://
├── config/            # tuning.gd, lighting_presets/*.tres, input_defaults.tres, i18n/strings.csv
├── src/
│   ├── core/          # GameState, EventBus (señales), SaveSystem, SceneFlow, TimeOfDay, Localization
│   ├── player/        # PlayerController (3C pesado/táctico), CameraRig, FootstepDetector, LanternRig
│   ├── interact/      # Interactable base, DiarySystem (UI diegética), PuzzleBase, ExamineOverlay
│   ├── stealth/       # AnomalyAI (StateMachine), VisibilitySensor, HideSpot, CheckpointReset
│   ├── world/         # Chapters 01–05, TrainRig, CrossingGate, WaterSurface, GrassField
│   ├── ui/            # MainMenu, PauseMenu, SettingsMenu, Subtitles, InteractionReticle, DebugOverlay(F3)
│   └── tests/         # Agent test hooks (scripted walk, waypoint teleport, headless checks)
├── assets/
│   ├── models/        # GLB normalizados (modular_kit/, props/, train/, foliage/, anomaly/)
│   ├── textures/      # ORM-packed (albedo/normal/orm), decal atlases, diary_pages/
│   ├── shaders/       # water_caustics.gdshader, grass_blades.gdshader, sky_stylized.gdshader, outline_subtle.gdshader
│   ├── audio/         # music/, sfx/ (3+ variantes por superficie), ambience/, vo/es/, vo/en/, ui/
│   └── fonts/         # 1 fuente display + 1 fuente cuerpo legible (licencia OFL)
├── game/              # Documentación viva 00–06 + refs/
└── CREDITS.md         # Atribución CC0, fuentes OFL y procedencia IA (Steam Sección 3)
```

## 4. Flujo Desacoplado (Cero lógica mezclada con vista)
`Input` → `Simulation` (60 Hz físico + señales de estado) → `Presentation` (cámara, VFX, partículas, SFX, subtítulos, diario).
- El controlador del jugador no instancia sonidos ni texto directamente: emite señales (`step_taken(surface_type, intensity)`, `lantern_toggled(is_on)`, `clue_discovered(clue_id)`, `threat_alert_changed(level)`).

## 5. Comandos Exactos de Verificación
- **Check sintaxis headless:** `godot --headless --path . --check-only --script res://src/player/player_controller.gd`
- **Smoke check import/boot:** `godot --headless --path . --quit`
- **Playtest visual y capturas:** Editor vivo con `godot-ai` v4 MCP (`F3` debug activo).
- **Exportación Windows:** `godot --headless --export-release "Windows Desktop" build/win/SummerTide.exe`

## 6. Cumplimiento Legal y Steamworks (Sección 3)
- **Propiedad intelectual:** Nombres de trenes, estaciones, carteles y bebidas son **100% ficticios** (inspirados estéticamente en Japón costero, nunca clones de logos reales).
- **Steamworks Sección 3:** Los asistentes de código internos **no** requieren declaración; **las voces IA del protagonista (y cualquier audio/arte IA visible al jugador)** SÍ deben declararse como **Pre-Generated AI Content** con registro exacto en `CREDITS.md` (modelo, versión y licencia comercial).