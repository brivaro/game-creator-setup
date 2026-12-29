# 04 — Diccionario de pulido, estilos y optimización

Vocabulario exacto para conseguir un acabado de estudio y evitar el aspecto genérico de la IA.

---

### 4.1. Diccionario de 10 Estilos Visuales (copia la receta exacta en `game/02`)
Nunca pidas «estilo bonito», «realista» ni «cozy» a secas. Especifica **Geometría + Materiales + Iluminación + Color + Post-procesado**:

1. **Photorealistic / Bodycam Tactical FPS:**
   `physically based materials (albedo, normal, ORM channel-packed AO/roughness/metallic), detail normal maps, trim sheets & decal projections (scuffs, bullet holes, puddles), subtle film grain, slight barrel lens distortion, exposure eye-adaptation, desaturated earthy palette with 10% tactical accent, sharp specular highlights on wet/metallic surfaces, volumetric dust motes, cascaded soft shadows + screen-space contact shadows, ACES filmic (or AgX) tone mapping, clamped low motion blur.`
2. **Cozy Rainy / Warm-Interior Diorama:**
   `warm-vs-cool color temperature contrast (~2700K interior vs cool blue exterior), visible practical lights (lamps, string bulbs, lanterns) with physically believable inverse-square falloff, fabric/lampshade translucency (transmission ~0.7), soft bounce light color bleeding onto nearby walls, crisp contact shadows grounding every prop, subtle volumetric light catching steam/dust, Fresnel rim light on character silhouettes, glass/raindrop refraction (IOR 1.333), shallow depth of field with creamy bokeh, low-roughness wet reflections (~0.12) with animated ripple rings, tuned HDR bloom.`
3. **Stylized Foliage & Painterly Open World:**
   `instanced curved grass blades with distance vertex LOD (15->7 verts) instead of crossed cards, jittered grid placement masked by biome density/height map, Voronoi clumping sharing blade height/tilt, scrolling 2D wind noise map with per-blade sway phase, backlit foliage subsurface translucency, aerial perspective atmospheric fog, warm sunlight vs cool sky fill, clean readable silhouettes.`
4. **Stylized PBR (tipo hero-shooter / aventura vibrante):**
   `exaggerated readable silhouettes, clean beveled edges, hand-painted albedo gradients with controlled roughness variation, restrained micro-noise (avoid noisy photo textures), warm key light vs cool shadow fill, strong fresnel rim light on characters and interactables, crisp GTAO/SSAO ambient occlusion, vibrant 60-30-10 color palette, selective HDR emissive bloom.`
5. **Voxel Diorama / Layered Adventure:**
   `modular snapped voxel geometry, clean readable blocks, layered vertical biome color hierarchy (bright sunlit greens -> warm amber industrial wood/lanterns -> cool cyan/violet bioluminescent caves), golden emissive focal landmark, subtle vertex/ambient occlusion in corners, soft directional shadows, layered atmospheric depth fog, animated environmental anchors (waterfalls, moving minecart/train, floating spores).`
6. **Cel-Shaded / Toon / Anime:**
   `stepped toon ramp lighting (2-3 crisp bands), inverted-hull or depth/normal Sobel outline shader (thickness attenuated by distance), hard specular highlight dot, chromatic shadow tint (never pure muddy black), back-angle gated rim light, flat stylized textures with painted line accents, selective bloom on VFX, minimal motion blur.`
7. **Low-Poly Cozy / Flat-Shaded:**
   `clean low-triangle faceted or smooth-shaded geometry, tri-color sky dome gradient, baked vertex colors or tiny gradient atlas texture (1 draw call across props), long warm golden-hour soft shadows, pastel desaturated palette, gentle wind vertex sway on grass/trees, exponential distance fog matching horizon sky.`
8. **PS1 / PSX Retro Horror / Lo-Fi:**
   `low internal render resolution (320x240 or 480x360 upscaled nearest-neighbor), toggleable affine texture warping, subtle vertex snapping/jitter, Bayer 4x4 ordered dithering, vertex lighting, short distance linear fog, crushed 15/16-bit color palette, optional subtle CRT scanlines.`
9. **HD-2D (Pixel-Art Sprites en Mundo 3D):**
   `crisp nearest-neighbor pixel-art sprites (with optional pixel-accurate normal maps) billboarded inside a 3D PBR diorama, high-resolution shadows cast onto floors, real-time point lights with warm flicker, tilt-shift depth-of-field, volumetric light shafts/god rays, floating embers/dust particles, strong vignette and AgX/ACES tone mapping.`
10. **Brutalist / Minimalist Sci-Fi / Noir:**
    `monumental simple architectural forms, high-contrast chiaroscuro lighting, procedural board-formed concrete DataTextures or triplanar rock shaders, restrained monochromatic palette with 1 high-saturation accent color (e.g., safety orange or electric cyan) strictly reserved for gameplay affordances and objectives, wet floor specular puddles, sharp fog volume.`

**Reglas universales de composición y materiales PBR AAA:**
- **Regla 60-30-10:** 60% color dominante ambiental, 30% secundario estructural, **10% acento saturado exclusivo para objetivos, peligros e interactuables**.
- **Separación figura-fondo (*Figure-ground separation*):** jugador, enemigos y proyectiles contrastan en valor (claro/oscuro), saturación o `rim light` frente al fondo. Comprueba siempre con un **`grayscale value check`** (captura en blanco y negro).
- **Vocabulario de superficies:** `ORM channel packing` (AO en R, Roughness en G, Metallic en B), `trim sheets` (atlas modulares arquitectónicos), `texel density` (uniforme entre props/paredes), `vertex painting` (musgo/humedad/desgaste), `parallax occlusion mapping (POM)`, `triplanar mapping` (evita UVs estiradas en roca/cuevas) y `decals` (charcos, impactos, suciedad).

---

### 4.2. Los «3C» (Camera, Character, Controls) y *Game Feel* (*Juice*)
- **Controles y movimiento (centralizados en `config/`):**
  - **Plataformas / Acción:** `coyote time` (80–130 ms), `jump buffering` (100–150 ms), `variable jump height`, `asymmetric fall gravity` (1.3×–1.8× al caer), `apex hang-time`, `input buffering` en dash/ataque/parry, `stick deadzones` y curvas de aceleración/frenado.
  - **FPS realista / Táctico:** `separate viewmodel render layer/FOV` (evita que el arma atraviese paredes), `hitscan vs ballistic projectile + drop`, `recoil pattern + recovery`, `ADS sensitivity scaling`, `procedural weapon sway, tilt & breathing`, `sprint-to-fire delay`, `tactical vs dry reload`, `dynamic FOV kick`, `footstep surface material detection` y `lag compensation` si hay red.
- **Respuesta de impacto (*Feedback Loop*):**
  - `hit-stop / freeze frames` (30–80 ms; **nunca congeles cámara ni UI**, solo entidades afectadas).
  - `trauma-based screen shake` (ruido Perlin con caída exponencial al cuadrado; **siempre con slider 0–100%**).
  - `knockback + hit flash` (destello de 1–2 frames + *hit-marker* direccional + audio de confirmación).
  - `eased tweens` (`ease-out-cubic`, `back`, `elastic`) en UI, botín y daño flotante.
  - `squash & stretch` + polvo/chispas + `Trail3D` / ribbons + `decals` temporales.
- **Cámara:** `2D deadzone & look-ahead`, `3rd-person orbit with collision push-in` (spring-arm), `damped spring camera` en vehículos/vuelo.
- **Audio que vende el peso:**
  - **5 Buses mínimos en dB:** `Master`, `Music`, `SFX`, `Ambience`, `UI`.
  - **`pitch & volume randomization`** (±5–12%) y **3+ variantes sonoras** en pasos, disparos e impactos.
  - **`sidechain ducking`** y **transitorios recortados** (sin silencio inicial; comprobar *loop seams*).

---

### 4.3. Vocabulario de Animación 3D y 2D
- **Arquitectura:** `Animation State Machine` (`AnimationTree` / `Animator` / `AnimBP`), `Blend Spaces / Blend Trees 1D & 2D` (velocidad × ángulo), `Layered Blending / Avatar Masks` (tren superior apunta/recarga, piernas corren) y **`Motion Matching` + `Choosers`** (estándar AAA en UE 5.x para locomoción orgánica).
- **Calidad de movimiento:** `in-place vs root motion`, `foot IK / look-at IK`, `turn-in-place` y `bank/lean into turns`, `cross-fade duration` (0.1–0.2 s), `additive breathing / aim offset / hit-flinch`, `secondary spring physics` (capas, colas, colgantes).
- **Legibilidad en combate:** `anticipation / active / recovery`, `telegraphing` claro antes del golpe, `motion warping`, `cancel windows` y **`animation events/notifies`** (disparan hitbox, VFX, pasos y SFX en el frame exacto, nunca con timers sueltos).

---

### 4.4. Checklist de Optimización y Profiling (**Medir primero, optimizar después**)
Diagnostica primero **CPU-bound vs GPU-bound** con las herramientas del motor (`Godot Profiler / Visual Profiler`, `Unreal Insights`, `Unity Profiler / Frame Debugger`, `RenderDoc`, `Three.js GPUTimer & renderer.info.resources`).

| Cuello de botella | Técnica / término exacto | Equivalente por motor |
|---|---|---|
| **Exceso de *draw calls*** | `GPU instancing`, `batching`, `trim sheets`, `shared master materials`, `texture atlases`. | Godot: `MultiMeshInstance3D` · Three.js: `InstancedMesh` · UE: `ISM/HISM` · Unity: `SRP Batcher / GPU Resident Drawer`. |
| **Geometría y follaje lejano** | `LOD` con transición/histéresis, `HLOD`, `impostors`, `GPU frustum culling + distance thinning`. | Godot: `visibility ranges` · Three.js r188+: `LOD.transition` + `lodTransition`/`lodDither()` · UE: `Nanite + HLOD` *(cuidar Masked/WPO)*. |
| **Renderizar lo que no se ve** | `frustum culling` + `occlusion culling` + streaming por zonas. | Godot: `OccluderInstance3D` · UE: `World Partition + Data Layers` · Unity: `Occlusion Culling`. |
| **Luz y sombras caras** | `lightmapping` estático, `reflection probes`, limitar luces con sombra, `contact shadows` baratas. | Godot 4.7/4.8: `LightmapGI` / `VoxelGI` / `SDFGI` / `AreaLight3D` · UE 5.9: `Lumen World Cache` / `MegaLights` · Unity 6.7 LTS: **`SCGI`** + `GTAO` / `AgX`. |
| **Resolución y *upscaling*** | `dynamic resolution scaling`, `TSR / DLSS / FSR / XeSS / PSSR` (vigilar *ghosting* de TAA). | Three.js r188+: escala DPR dinámica + `GPUTimer` · UE: `TSR` + *screen percentage* · Unity 6.7: `DLSS / PSSR`. |
| **Tirones por shaders (*stutter*)** | `PSO precaching` / `shader prewarming` / `shader baker` / `compileAsync()`. | Precargar materiales/VFX frecuentes en pantalla de carga (DX12 PSO pre-caching en Unity 6.7). |
| **Peso y VRAM saturada** | `texture streaming`, `ORM packing`, `mipmaps`, **KTX2/Basis**, **BC7/ASTC**, **Draco/Meshopt**. | En web: **<20–50 MB inicial** + streaming progresivo. |
| **Tirones de CPU (*GC spikes*)** | **`object pooling`**, cero allocs en `Update`/`_process`, tipado estático, `PhysicsServer` directo en *bullet hells*. | Godot: GDScript tipado estático o C#/GDExtension en bucles críticos. |
| **Física errática / *tunneling*** | `fixed timestep` (60 Hz) + `physics interpolation`, `CCD` para proyectiles rápidos, matriz limpia de capas. | Activar interpolación física y `Raycast/Shapecast` en balas ultrarrápidas. |

---

### 4.5. Reglas *Anti-AI-Slop* para UI/UX, Tipografía y Accesibilidad
Lo que más suele delatar un prototipo hecho con IA es la interfaz, no el 3D:
- **Tipografía:** prohibida la fuente por defecto del motor en la versión final. Usa **1 fuente display con personalidad** para títulos/números + **1 fuente altamente legible** para cuerpo/HUD, con 2–3 tamaños bien jerarquizados.
- **Composición:** márgenes amplios, *safe areas*, anclajes responsive (16:9, 16:10 y ultrawide), máximo 2–3 elementos principales por pantalla y **panel semitransparente/sombra suave** tras el texto si se superpone al gameplay.
- **Estados e interacción:** todo botón necesita estado `normal`, `hover`, `pressed` y `focus` (navegación con teclado/mando), micro-tween de escala/opacidad y SFX corto en hover/click.
- **Mínimo de menús profesionales:** Título (`Jugar / Continuar / Ajustes / Salir`), Pausa (`Reanudar / Reiniciar / Ajustes / Menú`) y Ajustes (`Volumen por bus`, `Sensibilidad`, `Intensidad de Screen Shake 0–100%`, `Pantalla completa`, `Invertir eje`).
- **Diegetic UI cuando encaje:** vida, munición o energía integradas en el personaje/arma/entorno para mantener la pantalla limpia.
- **Accesibilidad e internacionalización (i18n) base:** nunca uses **solo color** para distinguir amenazas/objetivos (añade forma, icono o sonido); incluye **subtítulos con hablante**, *input remapping* o *hold-vs-toggle* si procede, y **claves i18n** (`ui.menu.play`) con **+30% de margen de ancho** para evitar textos cortados al traducir.

---

### 4.6. Anti-patrones típicos de IA en videojuegos (y cómo corregirlos en 1 frase)

| Síntoma habitual | Causa real | Frase exacta para corregirlo |
|---|---|---|
| Todo parece plástico uniforme | Misma rugosidad y sin AO ni variación | *"Add roughness variation via ORM map, subtle AO in crevices, and procedural noise to break flat surfaces."* |
| Dice «listo» pero no funciona o crashea | No ejecutó el juego tras editar | *"Do not claim done: run the headless check and launch/screenshot test, fix every error, and show the verification output."* |
| Al añadir arte rompe el control que iba bien | Lógica y vista mezcladas + sin commit previo | *"Commit the current working milestone first, and keep visuals/VFX strictly decoupled from simulation logic."* |
| Modelos importados gigantes, volcados o flotantes | Escala/pivote/ejes sin normalizar | *"Normalize import to 1u=1m, pivot at base/feet, engine forward axis, and grounded contact shadows."* |
| Objetos atraviesan paredes o tiemblan apilados | Sin CCD o *trimesh* en cuerpos dinámicos | *"Use simple primitive/convex colliders for dynamic bodies, fixed 60Hz timestep with interpolation, and CCD/raycast for fast projectiles."* |
| Sonido robótico y cansino | Un único audio sin variación | *"Add 3+ variants per frequent SFX with ±5–12% pitch/volume randomization and trimmed start silence."* |
| El juego se ralentiza tras reiniciar varias veces | *Memory/node leak* o sin *pooling* | *"Pool bullets/VFX/enemies and test 10 consecutive restarts verifying node count and memory return to baseline."* |
| UI fea, apretada o sin mando | Defaults del motor sin jerarquía | *"Apply Anti-AI-Slop UI rules from docs/04 §4.5: custom display+body font pair, safe areas, hover/pressed/focus states, and settings menu."* |
| Jugador perdido al abrir o tutorial en muro de texto | Falta de FTUE/onboarding visual | *"Replace the tutorial text wall with a 10–30 s Kishotenketsu intro room using affordances, signifiers, and leading lines so players learn the core verb by doing."* |
| Combate plano o estrategia dominante aburrida | Sin riesgo-recompensa ni *telegraphing* | *"Tune risk-reward in `config/`, add clear enemy telegraphing and counterplay windows, and test to ensure no single move dominates every encounter."* |
| Amenazas ilegibles o inaccesibles para daltonismo | Todo diferenciado solo por color | *"Run a grayscale value check and pair every color cue with a distinct silhouette, icon, or audio signifier for colorblind-safe readability."* |
| Texturas que parpadean o se mezclan | Caras coplanares, texturas sin mipmaps o ruido por píxel | *"Do not touch depth bias. List coplanar face pairs along the camera path and textures without mipmaps, fix the source, and show the check passing."* |
| Caminos con picos, cruces que no encajan y suelo sin relieve | Cintas rectas superpuestas y una textura plana | *"Rebuild paths as one spline-based shape with blended junctions, bevelled irregular slabs, open joints and loose stones at the edges; render from eye height."* |
| Cosas que aparecen o desaparecen de golpe | Cambios activados por zonas a la vista del jugador | *"Drive light, fog and ambience by distance along the route. Anything that enters or leaves does so through a tunnel, a corner or a fade with margin."* |
| Mundo vacío y quieto | Solo hay arquitectura | *"Add three layers of life: one large slow motion, one mid-size creature that crosses and reacts, and small details beside the path."* |
| Diálogos que explican lo que se ve | El modelo describe en vez de reaccionar | *"Cut every line that restates what is on screen. Keep doubts, memories and short reactions under four seconds."* |
| Textos incrustados imposibles de traducir | *Strings* fijas en scripts de UI | *"Extract all player-facing text into an i18n key table (`ui.*`, `hud.*`) and leave +30% layout headroom for longer translations."* |

---

### 4.7. Checklist rápido de importación 3D (antes de sustituir el graybox)
- [ ] **Escala real:** `1 unidad = 1 metro` (escala aplicada `1, 1, 1` en Blender antes de exportar).
- [ ] **Pivote correcto:** en la base/pies para personajes y props que apoyan en el suelo.
- [ ] **Eje frontal consistente:** Godot/Three.js (`-Z` forward, `Y-up`) · Unity (`+Z` forward, `Y-up`) · Unreal (`+X` forward, `Z-up`).
- [ ] **Colisiones simples:** cajas, cápsulas o *convex hulls* en cuerpos dinámicos (**nunca** *trimesh* pesada móvil).
- [ ] **Materiales limpios:** texturas 1024–2048 px ORM-packed (solo más en *hero assets* si el presupuesto lo admite) y nombres de archivo *case-exact*.

---

### 4.8. Vocabulario de Diseño de Juegos, Legibilidad y «Game Thinking»
Para que la IA no solo **renderice bien**, sino que **piense como diseñador de juegos** al planificar niveles, mecánicas y bucles:

| Concepto / Término exacto | Qué resuelve en diseño y cómo pedirlo |
|---|---|
| **`MDA Framework`** (*Mechanics → Dynamics → Aesthetics*) | Define primero la **emoción/sensación objetivo** (*Aesthetics*: tensión, maestría, calma), luego las dinámicas emergentes y al final las reglas exactas. |
| **`Riskiest Assumption`** | La 1 hipótesis sin probar que haría fracasar el juego si resulta aburrida (se valida en graybox antes de producir arte). |
| **`3 Nested Loops`** (*Micro / Core / Macro*) | Bucle segundo a segundo (táctil/3C), minuto a minuto (encuentro/puzzle/oleada) y sesión/progresión (desbloqueos, *runs*). |
| **`Kishotenketsu`** | Estructura de 4 tiempos para enseñar una mecánica sin texto: *Introducción segura → Desarrollo → Giro/combinación → Prueba final*. |
| **`Affordances & Signifiers`** | Pistas visuales que comunican qué se puede tocar, escalar o romper (borde desgastado, luz ámbar, animación *idle* sutil). |
| **`Leading Lines` & `Weenies`** | Caminos, cables, arquitectura o hitos luminosos (*weenies*) que guían la mirada al objetivo nada más aparecer. |
| **`Risk-Reward` & `Counterplay`** | Cada decisión interesante ofrece beneficio frente a coste; evita *dominant strategies* (una sola acción óptima para todo). |
| **`Pacing Curve` & `Mercy Frames`** | Alternancia tensión → alivio → escalada; usa *i-frames*/inmunidad breve tras daño y *assist modes* opcionales en vez de dificultad punitiva ciega. |
| **`FTUE / Progressive Disclosure`** | *First-Time User Experience*: el jugador ejecuta el verbo estrella en los primeros **10–30 segundos**; revela sistemas secundarios de uno en uno. |
| **Algoritmos sistémicos y red** | `Wave Function Collapse (WFC)`, `Poisson-disk sampling`, `flow fields` (multitudes), `Utility AI / GOAP / StateTree`, `deterministic PRNG seed`, y en multijugador: `client-side prediction` + `rollback netcode`. |
| **Estándares de accesibilidad e i18n** | Redundancia **forma + icono + sonido** (no solo color), `input remapping`, `hold-vs-toggle`, `subtitle speaker + backdrop`, claves i18n (`ui.menu.play`) y margen **+30% de ancho**. |