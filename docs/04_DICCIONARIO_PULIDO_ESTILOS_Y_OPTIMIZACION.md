# DOCUMENTO 4 — `04_DICCIONARIO_PULIDO_ESTILOS_Y_OPTIMIZACION.md`
## Vocabulario exacto para que parezca hecho por un equipo indie talentoso (NO «AI Slop»)

### 4.1. Diccionario de Estilos Visuales (copia la receta exacta en tu prompt)
No digas «estilo bonito» ni «estilo indie». Especifica **Geometría + Materiales + Iluminación + Color + Post-procesado**:

1. **Photorealistic / Bodycam Tactical FPS:**
   `physically based materials (albedo, normal, ORM packed roughness/metallic/AO), subtle film grain, slight barrel lens distortion, exposure adaptation (eye adaptation), desaturated earthy palette, high-frequency micro-detail, sharp specular highlights on wet/metallic surfaces, volumetric dust motes, cascaded soft shadows, ACES filmic tone mapping, motion blur clamped low.`
2. **Stylized PBR (tipo Overwatch / Valorant / Fortnite / Sea of Thieves):**
   `exaggerated readable silhouettes, clean beveled edges, hand-painted albedo gradients with subtle roughness variation, restrained micro-noise (avoid noisy photo textures), warm sunlight vs cool sky fill shadows, strong fresnel rim light on characters/interactive props, crisp ambient occlusion, vibrant 60-30-10 color palette, selective emissive bloom.`
3. **Voxel Diorama / Cozy Adventure *(como el Vídeo 6)*:**
   `modular snapped voxel geometry, soft bevelled/blocky silhouettes, layered vertical biome color hierarchy (bright sunlit greens -> warm amber wood/lanterns -> cool cyan/violet shadow zones), emissive golden focal landmark, subtle vertex ambient occlusion per voxel corner, soft directional shadows, atmospheric depth fog, tilt-shift or mild DoF optional, gentle floating dust/spore particles.`
4. **Cel-Shaded / Toon / Anime:**
   `stepped toon ramp lighting (2–3 crisp bands), inverted-hull or depth/normal Sobel outline shader (thickness attenuated by distance), specular hard highlight dot, chromatic shadow tint (never pure black), rim light gated to back-angle, flat stylized textures with painted line accents, subtle bloom on energy VFX, minimal motion blur.`
5. **Low-Poly Cozy / Flat-Shaded:**
   `clean low-triangle faceted or smooth-shaded geometry, tri-color sky dome gradient, baked vertex colors or tiny gradient atlas texture (1 draw call for dozens of props), long warm golden-hour soft shadows, pastel desaturated palette, gentle wind vertex sway on grass/trees, exponential distance fog matching horizon sky.`
6. **PS1 / PSX Retro Horror / Lo-Fi:**
   `low internal render resolution (320×240 or 480×360 upscaled nearest-neighbor), affine texture warping (toggleable), subtle vertex snapping/jitter, Bayer 4×4 ordered dithering, vertex lighting, short distance linear fog, crushed 15/16-bit color palette, CRT scanlines optional and subtle.`
7. **HD-2D (2D sprites en mundo 3D):**
   `crisp nearest-neighbor pixel-art sprites billboarded inside a 3D PBR diorama, high-resolution shadows cast onto floors, real-time point lights with warm flicker, depth-of-field tilt-shift effect, volumetric light shafts/god rays, floating embers/dust particles, strong vignette and ACES/AgX tone mapping.`
8. **Brutalist / Minimalist Sci-Fi / Noir:**
   `monumental simple architectural forms, high-contrast chiaroscuro lighting, procedural board-formed concrete DataTextures, restrained monochromatic palette with 1 high-saturation accent color (e.g., safety orange or electric cyan) strictly reserved for gameplay affordances and objectives, wet floor specular puddles, sharp fog volume.`

**Regla universal de composición para que no parezca generado por IA:**
- **Regla 60-30-10 de color:** 60% dominante neutro/ambiental, 30% secundario estructural, 10% acento (solo para objetivos, peligro o interactuables).
- **Legibilidad (*figure-ground separation*):** el jugador, enemigos y zonas interactivas siempre contrastan en valor (luz/oscuridad) o saturación respecto al fondo.

### 4.2. Pulido y «Game Feel» (*Juice*): los términos que convierten un prototipo en un juegazo
Pide explícitamente estos mecanismos y sus **valores medibles**:
- **Controles y movimiento (siempre parametrizados en un archivo `config/tuning`):**
  - `coyote time` (80–130 ms): permite saltar unos instantes tras salir de un borde.
  - `jump buffering` (100–150 ms): guarda la pulsación de salto si llega un instante antes de tocar suelo.
  - `variable jump height`: soltar el botón pronto corta el salto.
  - `asymmetric gravity / higher fall gravity` (1.3×–1.8× al caer): saltos ágiles, nunca «lunares» o flotantes.
  - `input buffering` (combate/dash/parry) y `stick deadzones` + `acceleration/deceleration curves`.
  - **En FPS:** `hitscan vs projectile`, `recoil pattern + recovery`, `ADS sensitivity scaling`, `dynamic FOV kick` (sprint/dash), `subtle weapon sway & procedural bob`, `sprint-to-fire delay`, `lag compensation` (si es online).
- **Respuesta de impacto (*Feedback*):**
  - `hit-stop / freeze frames` (30–80 ms en golpes fuertes o kills; nunca congeles la cámara ni la UI, solo entidades afectadas).
  - `trauma-based screen shake` (sacudida con decaimiento exponencial + ruido Perlin, nunca *random* crudo; con slider de accesibilidad 0–100%).
  - `knockback + hit flash` (destello blanco/emisivo de 1–2 frames al recibir daño).
  - `eased tweens` (curvas `ease-out-cubic`, `back`, `elastic`) en menús, recolectables y aparición de daño.
  - `squash & stretch` en saltos/aterrizajes/impactos estilizados + `anticipation / active / recovery` en ataques.
  - **Puffs de polvo/chispas/Trail3D/decals** en aterrizajes, derrapes y disparos (el juego siempre «reacciona» al jugador).
- **Cámara:**
  - `smooth follow with deadzone & look-ahead` (2D), `orbit with collision push-in` (3ª persona), `damped spring camera` para vehículos.
- **Audio que vende el peso (lo que más ignoran los proyectos de IA):**
  - **Buses separados:** `Master`, `Music`, `SFX`, `Ambience`, `UI` en **decibelios**.
  - **`pitch & volume randomization`** (±5–12%) y `3+ sound variants` en pasos, disparos y golpes para que no suene robótico.
  - **`sidechain ducking`**: baja ligeramente la música/ambiente cuando hay explosiones o diálogos.
  - **Transitorios limpios:** recorta el silencio inicial del `.wav/.ogg` para que suene exactamente en el frame de la acción.

### 4.3. Vocabulario de Animación 3D/2D (para evitar personajes rígidos)
- **Estructura:** `Animation State Machine` (`AnimationTree` en Godot / `Animator` en Unity / `AnimBP` en UE5), `Blend Trees / Blend Spaces 1D & 2D` (mezcla continua entre idle-walk-run-strafe), `Avatar Masks / Layered Blending` (parte superior dispara/recarga, piernas corren).
- **Calidad de movimiento:** `in-place vs root motion`, `foot IK / look-at IK` (pies apoyados en escaleras y pendientes), `cross-fade transition duration` (0.1–0.2 s), `secondary spring motion` (capas, antenas, colas, colgantes), `procedural breathing / aim offset` (para que el personaje esté vivo incluso quieto).
- **Legibilidad en combate:** `telegraphing` (anticipación clara antes de atacar), `cancel windows` (esquivar durante recuperación), `animation events/notifies` (disparan VFX/SFX/hitbox en el frame exacto, nunca con *timers* sueltos).

### 4.4. Checklist de Optimización de Videojuegos (Regla: **Medir primero, optimizar después**)
Pide siempre a la IA diagnosticar si el cuello de botella es **CPU-bound** o **GPU-bound** antes de tocar código.

| Problema | Solución / Término exacto para pedirle a la IA | Equivalente por motor |
|---|---|---|
| **Demasiados *draw calls*** | `batching`, `GPU instancing`, compartir materiales, `texture atlas`. | Godot: `MultiMeshInstance3D` · Three.js: `InstancedMesh` · UE5: `ISM/HISM` · Unity: `SRP Batcher / GPU Resident Drawer`. |
| **Geometría excesiva a lo lejos** | `LOD` (Level of Detail) y `HLOD` (fusión jerárquica a distancia). | Godot: `visibility ranges` · UE5: `Nanite` *(cuidado con Masked/WPO/transparencia en follaje)*. |
| **Renderizar lo que no se ve** | `frustum culling` + `occlusion culling`. | Godot: `OccluderInstance3D` · Unity/UE: baked/hardware occlusion. |
| **Iluminación global / sombras caras** | Hornear luz estática (`lightmapping`) si el nivel no cambia; usar GI escalable y limitar luces con sombra. | Godot: `LightmapGI` vs `VoxelGI` vs `SDFGI` · UE5: `MegaLights` (muchas luces dinámicas) / `Lumen Lite/Medium`. |
| **Tirones al aparecer efectos (*shader stutter*)** | `PSO precaching` / `shader prewarming` / `shader baker` (UE5/Godot 4.5+) / `Advanced Shader Delivery` (PC DX12). | Haz una escena/rutina de calentamiento al cargar el nivel con los materiales y partículas más frecuentes. |
| **Peso excesivo / VRAM saturada** | `texture streaming` (Godot 4.8), `mipmaps`, compresión GPU (**KTX2/Basis**, **BC7/ASTC**), mallas **Draco/Meshopt**. | En web: **carga progresiva y objetivo < 50 MB inicial**. |
| **Tirones de CPU / memoria (*GC spikes*)** | **`object pooling`** (balas, enemigos, VFX, texto flotante), cero asignaciones en el bucle `_process`/`Update`/`tick`, código caliente fuera de nodos innecesarios (`PhysicsServer` directo en *bullet hells*). | En Godot: **GDScript con tipado estático** (`var x: float = 0.0`) o C#/GDExtension en bucles críticos. |
| **Física errática o atravesar paredes** | `fixed timestep` (60 Hz) + **`physics interpolation`**, **`CCD`** (*Continuous Collision Detection*) para proyectiles/objetos rápidos, matriz de capas de colisión limpia. | Activar `physics interpolation` y usar `Raycast/Shapecast` en balas ultrarrápidas. |