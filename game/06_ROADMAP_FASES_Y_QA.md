# 06 — Roadmap por Fases, Criterios "Done" y Journal

*Ritmo inicial acordado:* **`Arcade` (≤8 pasadas para el prototipo jugable F1–F2)**, luego iterar tras probarlo manualmente.

## Plan por Fases

### Fase 0 — Setup y Moodboard (`game/refs/`)
- [ ] Instalar Godot 4.8-stable (Standard), Git LFS, Node 22+, `uv`, `hi-godot/godot-ai` v4, `@upstash/context7-mcp`.
- [ ] Verificar `godot --version` y actualizar si difiere en `AGENTS.md` y `game/01`.
- [ ] Guardar capturas de los vídeos/fotos de referencia dentro de `game/refs/01_mediodia/`, `02_atardecer_transicion/`, `03_noche_suspense/`, `04_props_y_arquitectura/`.
- [ ] Crear proyecto Godot vacío, configurar Jolt Physics + interpolación física + `AgX` + commit inicial en Git.

### Fase 1 — Graybox + 3C (Prototipo Jugable Rápido)
- [ ] Bloqueo en geometría simple (cajas/rampas/cilindros): Vagón tren → Apeadero → Cruce → Escalera.
- [ ] `PlayerController` pesado/táctico + `CameraRig` + `lean` (`Q`/`E`) + `crouch` (`C`) + `zoom` + `farolillo` (`F`) + `Diario` (`Tab`) legible con texto provisional.
- [ ] Debug `F3` (FPS, draw calls, nodos, salto capítulo, hora Día/Atardecer/Noche, sliders).
- **Done:** *Se siente táctil y con peso subir escaleras y mirar por el tren; 0 errores headless; capturas verificadas; commit Git.*

### Fase 2 — Vertical Slice (Prueba del *Riskiest Assumption*)
- [ ] 1 puzzle cotidiano completo (sin muro de texto) + 1 transición Día→Noche + 1 amenaza puntual básica (patrulla + detección con farolillo on/off + checkpoint).
- [ ] Primer pase de shader de agua con cáusticas en zona costera y cielo `AgX`.
- **Done:** *Validar si el juego da sensación nostálgica de día e inquietud real de noche; *grayscale value check* aprobado.*

### Fase 3 — Kit Modular Japonés (Blender 5.2 LTS) y Follaje
- [ ] Modelar y exportar GLB normalizados (`1u=1m`, pivotes base, colisiones simples): casas, muros, escaleras, barreras cruce, expendedora, buzón, *furin*, *torii*, puente, vagón de tren.
- [ ] Arrozales/hierba `MultiMeshInstance3D` (LOD, Voronoi clumping, viento 2D).
- **Done:** *<250 draw calls visibles, 1080p 60 FPS con margen amplio en RTX 4060 (perfilado orientado a gama media).*

### Fase 4 — Contenido Completo (5 Capítulos)
- [ ] Construir Capítulos 1 al 5, todos los puzzles, checkpoints, autoguardado `user://save_v1.json` y escena final.
- **Done:** *Se puede jugar de principio a fin sin bloqueos ni bugs de colisión.*

### Fase 5 — Audio, Guion ES/EN, UI *Anti-AI-Slop* y Accesibilidad
- [ ] 5 buses en dB, SFX CC0 (3+ variantes por superficie), música adaptativa y *sidechain ducking*.
- [ ] Guion completo ES/EN en `strings.csv` (+30% margen ancho UI); generar voces del protagonista con IA local verificando licencia comercial.
- [ ] Fuentes custom (OFL), menús Título/Pausa/Ajustes (volúmenes, sensibilidad, *head-bob* 0–100%, *screen shake* 0–100%, *hold-vs-toggle*, invert Y, mando completo, daltonismo).
- **Done:** *Cero fuentes por defecto, cero strings fijos en código, subtítulos con hablante probados.*

### Fase 6 — QA, Optimización y Publicación (Steam + itch.io)
- [ ] 10 reinicios consecutivos comprobando que memoria/nodos vuelven al baseline.
- [ ] Prueba completa teclado+ratón y mando; *grayscale check* final de todos los capítulos.
- [ ] `CREDITS.md` completo + declaración Steamworks Sección 3 (*Pre-Generated AI Audio* si usas voces IA).
- [ ] Export Windows (+ Linux si procede) limpio y prueba en carpeta aislada.