# DOCUMENTO 4 — `04_DICCIONARIO_PULIDO_ESTILOS_Y_OPTIMIZACION.md`
## Vocabulario técnico exacto para conseguir calidad de estudio indie/AAA (cero «AI Slop»)

---

### 4.1. Diccionario de 10 Estilos Visuales (copia la receta exacta en tu prompt o `game/02`)
Nunca pidas «estilo bonito», «realista» ni «cozy» a secas. Define **Geometría + Materiales + Iluminación + Color + Post-procesado**:

1. **Photorealistic / Bodycam Tactical FPS:**
   `physically based materials (albedo, normal, ORM channel-packed AO/roughness/metallic), detail normal maps, trim sheets & decal projections (scuffs, bullet holes, puddles), subtle film grain, slight barrel lens distortion, exposure eye-adaptation, desaturated earthy palette with 10% tactical accent, sharp specular highlights on wet/metallic surfaces, volumetric dust motes, cascaded soft shadows + screen-space contact shadows, ACES filmic (or AgX) tone mapping, clamped low motion blur.`
2. **Cozy Rainy / Warm-Interior Diorama *(Vídeo 11)*:**
   `warm-vs-cool color temperature contrast (~2700K interior vs cool blue exterior), visible practical lights (lamps, string bulbs, lanterns) with physically believable inverse-square falloff, fabric/lampshade translucency (transmission ~0.7), soft bounce light color bleeding onto nearby walls, crisp contact shadows grounding every prop, subtle volumetric light catching steam/dust, Fresnel rim light on character silhouettes, glass/raindrop refraction (IOR 1.333), shallow depth of field with creamy bokeh, low-roughness wet reflections (~0.12) with animated ripple rings, tuned HDR bloom.`
3. **Stylized Foliage & Painterly Open World *(Vídeo 9 — Ghost of Tsushima / Zelda)*:**
   `instanced curved grass blades with distance vertex LOD (15->7 verts) instead of crossed cards, jittered grid placement masked by biome density/height map, Voronoi clumping sharing blade height/tilt, scrolling 2D wind noise map with per-blade sway phase, backlit foliage subsurface translucency, aerial perspective atmospheric fog, warm sunlight vs cool sky fill, clean readable silhouettes.`
4. **Stylized PBR (tipo Overwatch / Valorant / Sea of Thieves):**
   `exaggerated readable silhouettes, clean beveled edges, hand-painted albedo gradients with controlled roughness variation, restrained micro-noise (avoid noisy photo textures), warm key light vs cool shadow fill, strong fresnel rim light on characters and interactables, crisp GTAO/SSAO ambient occlusion, vibrant 60-30-10 color palette, selective HDR emissive bloom.`
5. **Voxel Diorama / Layered Adventure *(Vídeo 6)*:**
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

**Reglas universales de composición para evitar aspecto genérico:**
* **Regla 60-30-10:** 60% color dominante neutro/ambiental, 30% secundario estructural, **10% acento saturado reservado exclusivamente a objetivos, peligros o interactuables**.
* **Separación figura-fondo (*Figure-ground separation*):** el jugador, enemigos y proyectiles siempre destacan por valor (claridad/oscuridad), saturación o `rim light` sobre el escenario.
* **Vocabulario PBR AAA de superficies:** `ORM channel packing` (AO en R, Roughness en G, Metallic en B), `trim sheets` (atlas arquitectónico reutilizable), `vertex painting` (mezclar musgo/barro/humedad en vértices), `parallax occlusion mapping (POM)` (profundidad falsa en ladrillos/adoquines), `triplanar mapping` (evita estirado de UVs en acantilados/cuevas) y `decals` (charcos, impactos, suciedad en esquinas).

---

### 4.2. Los «3C» (Camera, Character, Controls) y *Game Feel* (*Juice*)
Un juego pequeño de equipo brillante se distingue por cómo **se siente en las manos**, incluso en cubos grises:

* **Controles y movimiento (siempre centralizados en `config/tuning.*`):**
  * **Plataformas / Acción:** `coyote time` (80–130 ms), `jump buffering` (100–150 ms), `variable jump height` (cortar velocidad al soltar), `asymmetric fall gravity` (1.3×–1.8× al caer para quitar flotación lunar), `apex hang-time` (leve reducción de gravedad en la cúspide del salto), `input buffering` en dash/ataque/parry, `stick deadzones` y curvas de aceleración/frenado.
  * **FPS realista / Táctico:** `separate viewmodel render layer/FOV` (evita que el arma atraviese paredes), `hitscan vs ballistic projectile + drop`, `recoil pattern + recovery`, `ADS sensitivity scaling`, `procedural weapon sway, tilt & breathing`, `sprint-to-fire delay`, `tactical vs dry reload`, `dynamic FOV kick` en sprint/dash/gancho, `footstep surface material detection` y `lag compensation` si hay red.
* **Respuesta de impacto (*Feedback Loop*):**
  * `hit-stop / freeze frames` (30–80 ms en golpes fuertes o bajas; congela entidades implicadas, **nunca congeles la cámara ni la UI**).
  * `trauma-based screen shake` (rotación/desplazamiento con ruido Perlin y caída exponencial al cuadrado; **siempre con slider de intensidad 0–100% para accesibilidad**).
  * `knockback + hit flash` (destello emisivo blanco/rojo de 1–2 frames + *hit-marker* direccional + sonido de confirmación).
  * `eased tweens` (`ease-out-cubic`, `back`, `elastic`) en UI, botín y daño flotante.
  * `squash & stretch` en saltos/aterrizajes/impactos estilizados + partículas de aterrizaje, `Trail3D` / *ribbon trails* y `decals` persistentes temporales.
* **Cámara:**
  * `2D follow with deadzone & look-ahead` (anticipa hacia donde apuntas o corres).
  * `3rd-person orbit with collision push-in` (spring-arm que no atraviesa muros ni oculta al jugador).
  * `damped spring camera` para vehículos/vuelo con *speed lines* o FOV progresivo.
* **Audio que vende el peso (el gran olvidado):**
  * **5 Buses mínimos en dB:** `Master`, `Music`, `SFX`, `Ambience`, `UI`.
  * **`pitch & volume randomization`** (±5–12%) y **3+ variantes sonoras** para pasos, disparos e impactos.
  * **`sidechain ducking`**: atenúa música/ambiente brevemente durante explosiones o diálogos clave.
  * **Transitorios limpios:** recorta el silencio inicial de cada `.wav/.ogg` y verifica *loop seams* en bucles.

---

### 4.3. Vocabulario de Animación 3D y 2D (evita personajes rígidos)
* **Arquitectura:** `Animation State Machine` (`AnimationTree` en Godot / `Animator` en Unity / `AnimBP` o `UAF` en UE 5.9), `Blend Spaces / Blend Trees 1D & 2D` (velocidad × ángulo de *strafe*), `Layered Blending / Avatar Masks` (tren superior apunta/recarga, piernas corren) y **`Motion Matching` + `Choosers`** (estándar AAA en UE 5.4–5.9 para transiciones naturales desde base de datos de poses sin telarañas de estados).
* **Movimiento vivo:** `in-place vs root motion`, `foot IK / look-at IK` (pies apoyados en escaleras y pendientes), `turn-in-place` y `bank/lean into turns`, `cross-fade duration` (0.1–0.2 s), `additive breathing / aim offset / hit-flinch`, `secondary spring physics` (capas, coletas, colgantes).
* **Combate legible:** `anticipation / active / recovery` frames, `telegraphing` claro en enemigos antes del golpe, `motion warping` (alinea saltos/remates al objetivo), `cancel windows` y **`animation events/notifies`** (disparan hitboxes, pasos, VFX y SFX en el frame exacto, nunca con timers desconectados).

---

### 4.4. Checklist de Optimización y Profiling (Regla: **Medir primero, optimizar después**)
Exige a la IA diagnosticar primero si eres **CPU-bound** o **GPU-bound** usando las herramientas del motor (`Godot Profiler / Visual Profiler`, `Unreal Insights`, `Unity Profiler / Frame Debugger`, `RenderDoc`, `Three.js GPUTimer & renderer.info.resources`).

| Cuello de botella | Técnica / término exacto para pedir a la IA | Implementación por motor |
|---|---|---|
| **Exceso de *draw calls*** | `GPU instancing`, `static/dynamic batching`, `trim sheets`, `shared master materials`, `texture atlases`. | Godot: `MultiMeshInstance3D` · Three.js: `InstancedMesh` · UE5: `ISM/HISM` · Unity: `SRP Batcher / GPU Resident Drawer`. |
| **Geometría y follaje lejano** | `LOD` con crossfade/hysteresis (evitar *popping*), `HLOD`, `impostors`, `GPU frustum culling + distance thinning` (Vídeo 9). | Godot: `visibility ranges` · Three.js r188: `LOD.transition` + `lodDither()` · UE5: `Nanite + HLOD` *(vigilar Masked/WPO en follaje)*. |
| **Renderizar geometría oculta** | `frustum culling` + `occlusion culling` + `World Partition / Streaming`. | Godot: `OccluderInstance3D` · UE5: `World Partition + Data Layers + FastGeo` · Unity: `Occlusion Culling`. |
| **Iluminación y sombras caras** | `lightmapping` estático si el mapa no cambia, `reflection probes`, limitar luces con sombra, `contact shadows` baratas en vez de cascadas infinitas. | Godot: `LightmapGI` vs `VoxelGI` vs `SDFGI` · UE 5.9: `MegaLights` (muchas luces dinámicas) / `Lumen Lite` · Unity 6.7: `GTAO` + *baked GI*. |
| **Resolución y *upscaling*** | `dynamic resolution scaling`, `TSR / DLSS / FSR / XeSS` (cuidado con *ghosting* de TAA en vegetación/cables). | Three.js: `computePixelBudgetDpr` / escala DPR · UE 5.9: `TSR` + *screen percentage*. |
| **Tirones por shaders (*stutter*)** | `PSO precaching` / `shader prewarming` / `shader baker` / `compileAsync()` paralelo. | Precargar materiales/partículas comunes en pantalla de carga; Godot `Shader Baker` (4.5+); UE 5.9 `Bundled PSO / Advanced Shader Delivery`; Three.js `compileAsync()`. |
| **Peso y VRAM saturada** | `texture streaming` (Godot 4.8), `ORM packing`, `mipmaps`, **KTX2/Basis**, **BC7/ASTC**, **Draco/Meshopt**. | En Web: **< 20–50 MB al inicio** + streaming por zonas sin inflar VRAM. |
| **Tirones de CPU (*GC spikes*)** | **`object pooling`** (balas, enemigos, VFX, texto), cero allocs en `Update`/`_process`, tipos estáticos, `PhysicsServer` directo en *bullet hells*. | Godot 4.8: GDScript con **tipado estático** + reutilizar resultado tipado en *raycasts* o C#/GDExtension en bucles críticos. |
| **Física rota o *tunneling*** | `fixed timestep` (60 Hz) + `physics interpolation`, `CCD` (*Continuous Collision Detection*) para proyectiles veloces, matriz limpia de capas. | Activar `physics interpolation` y usar `Raycast/Shapecast` en balas de alta velocidad. |