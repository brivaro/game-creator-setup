# 01 — Vocabulario y recetas visuales

Términos exactos y recetas para pedir luz, materiales, agua, cielo y vegetación. Está ordenado por técnica para que una IA lo use como manual.

---

### 1.1. Las "12 palabras mágicas" para pasar de aspecto plástico a 3D realista (PBR)
**Nunca escribas «hazlo realista».** La IA interpreta ese adjetivo de forma vaga; si nombras las **técnicas exactas de renderizado PBR, iluminación y post-procesado**, activa los shaders, mapas y pases de cámara correctos.

| # | Término en español | Término exacto para el prompt (EN) | Qué cambia en pantalla | Cuándo NO usarlo / cuidado |
|---|---|---|---|---|
| 1 | Ruido procedural | `procedural noise` | Rompe superficies planas: el suelo liso se vuelve arena, el gris se vuelve roca con relieve. | En pixel art puro o minimalismo geométrico limpio. |
| 2 | Mapa de normales | `normal mapping` | Simula grietas, vetas de madera o escamas sin añadir polígonos extra. | No sustituye a una mala silueta vista de cerca. |
| 3 | Mapa de rugosidad | `roughness map` | Separa materiales: cromo vs óxido, metal brillante vs madera mate, piel mojada vs seca. | Sin esto todo parece plástico con brillo uniforme. |
| 4 | Oclusión ambiental | `ambient occlusion` (SSAO/GTAO) | Oscurece huecos, pliegues y uniones entre superficies; da peso y volumen. | Si te pasas, ensucia escenas luminosas/cozy. |
| 5 | Sombras direccionales suaves | `soft directional shadows` | Apoya personajes, vehículos y criaturas en el suelo/mar para que no floten como pegatinas. | Muy caro si muchas luces proyectan sombra a la vez. |
| 6 | Dispersión subsuperficial | `subsurface scattering` (SSS) | Deja que el sol atraviese telas, banderas, velas, hojas o membranas por detrás. | No aplica a metales/opacos. En web/móvil usa *translucency/wrap lighting* barata. |
| 7 | Reflejo plano | `planar reflection` | El agua refleja de verdad la escena entera en tiempo real. | **Muy caro** (duplica el renderizado). En FPS rápidos usa SSR + Reflection Probes. |
| 8 | Cáusticas de agua | `water caustics` | Patrones de luz ondulando sobre arrecifes, piedras o fondo somero. | Solo hace falta en agua poco profunda o cercana. |
| 9 | Luz de borde (Fresnel) | `fresnel rim light` | Ilumina el contorno/silueta del sujeto; lo separa limpiamente del fondo. | Clave también en juegos estilizados y shooters para legibilidad. |
| 10 | Niebla volumétrica | `volumetric fog` | Llena cañones de polvo, envuelve islas y aporta profundidad atmosférica y escala. | Consume GPU; en móvil/web usa niebla exponencial + partículas suaves. |
| 11 | Brillo emisivo | `emissive bloom` | Convierte fuego, chispas y escapes de aspecto plástico en luz incandescente real. | Sin un *threshold* (umbral) alto, toda la escena se ve borrosa. |
| 12 | Mapeo de tonos fílmico | `ACES filmic tone mapping` (o `AgX`) | Evita blancos quemados y negros aplastados; equilibra contraste como en cine. | En estilos anime/fuego muy saturado, vigila desvíos de tono (`AgX` conserva mejor el matiz). |

**Frase lista para copiar (calibrada para rendimiento real):**
> *"Upgrade the 3D scene visuals using physically based rendering (PBR): add multi-octave `procedural noise` for terrain/surface variation, `normal mapping` and ORM-packed `roughness maps` to differentiate matte vs shiny/wet materials, subtle `ambient occlusion` (GTAO/SSAO) in crevices, `soft directional shadows` (cascaded/PCF), lightweight backlit `subsurface scattering` on translucent fabrics/membranes/foliage, `fresnel rim light` for silhouette separation, distance/exponential or lightweight `volumetric fog` for atmospheric depth, HDR `emissive bloom` with a high luminance threshold for fire/lights/sparks, and `ACES filmic` (or `AgX`) `tone mapping`. For water, add scrolling `water caustics` and use SSR or planar reflection only if frame time stays under budget."*

---

### 1.2. Las otras "12 palabras mágicas": Iluminación Cozy / Atmosférica
**Nunca escribas solo «make it cozy».** El aspecto acogedor y cinematográfico nace de combinar **12 decisiones exactas de iluminación y óptica**:

| # | Término exacto (EN) | Valor orientativo de shader | Qué logra en escena |
|---|---|---|---|
| 1 | `Color Temperature` | `kelvin = 2700` (*warm in, cold out*) | Interior cálido (lámparas/velas) frente a exterior frío (azul lluvia/noche ~6500K+). |
| 2 | `Practical Lights` | `lamp.on = true` | Fuentes de luz **visibles en el mundo** (lámparas, farolas, guirnaldas, apliques), nunca luces invisibles sin origen. |
| 3 | `Falloff` | `1.0 / (0.145 + d*d)` | Atenuación cuadrática realista para crear islas de luz cálida rodeadas de penumbra suave. |
| 4 | `Translucency` | `transmission = 0.7` | Deja pasar luz a través de pantallas de lámpara, cortinas, papel o cristal esmerilado. |
| 5 | `Bounce Light` | `bounce = albedo * 0.72` | Luz indirecta/rebote de color: objetos saturados cercanos tiñen suavemente la pared contigua. |
| 6 | `Contact Shadows` | `smoothstep(0., r, d)` | Micro-sombras en la base donde cada objeto apoya sobre mesas o estanterías (cero efecto flotante). |
| 7 | `Volumetric Light` | `density = 0.098` | Haz de luz atrapando vapor, polvo en suspensión o lluvia nocturna. |
| 8 | `Rim Light` | `pow(1. - NdotV, 2.48)` | Filo luminoso bordeando siluetas de personajes y elementos foco. |
| 9 | `Refraction` | `water.ior = 1.333` | Gotas de agua, cristales o pócimas que doblan e invierten la luz detrás de ellas. |
| 10 | `Depth of Field` (DoF) | `fStop = 1.4` | Enfoque selectivo con *bokeh* suave en luces de fondo. |
| 11 | `Wet Reflections` | `roughness = 0.12` | Adoquines o suelos mojados con baja rugosidad que reflejan ventanas + ondas animadas de lluvia. |
| 12 | `Bloom` | `bloom = 0.55` | Halo cálido controlado alrededor de farolas, guirnaldas y escaparates. |

**Frase lista para copiar (escenas cozy / dioramas / interiores narrativos):**
> *"Light the scene for a cozy, lived-in atmosphere without vague adjectives: establish warm-vs-cool `color temperature` contrast (~2700K interior vs cool blue exterior), place visible `practical lights` (lamps, string bulbs, lanterns) with physically believable inverse-square `falloff`, add `translucency` (transmission ~0.7) on lampshades/curtains, simulate subtle `bounce light` color bleeding onto nearby walls, enable crisp `contact shadows` so props sit firmly on surfaces, add subtle `volumetric light` catching steam/dust motes, apply Fresnel `rim light` on key silhouettes, use `refraction` (IOR 1.333) on rain/glass, shallow `depth of field` with soft bokeh, low-roughness `wet reflections` (~0.12) with subtle ripple rings on rain-slick stone, and tuned HDR `bloom`."*

---

### 1.3. Receta de follaje e hierba procedural estilo mundo abierto
Evita las **tarjetas cruzadas pintadas (*crossed grass cards*)**: con el viento se doblan como láminas rígidas de cartón. Aplica esta técnica de **briznas instanciadas**:

1. **Geometría curva con LOD por brizna:** cada hoja es una cinta curva de **~15 vértices de cerca** que se reduce a **~7 vértices a distancia**.
2. **Mapa de densidad/altura (*Biome Grass Map*):** textura en el suelo que controla dónde hay hierba alta, baja o nada (caminos, rocas, huellas).
3. **Rejilla con desplazamiento (*Jittered Grid*):** una brizna por punto con *offset* aleatorio XZ para romper filas artificiales.
4. **Agrupación en matas (*Voronoi Clumping*):** evita tanto el aspecto uniforme de «campo de golf» como el caos despeinado. Las briznas dentro de cada celda comparten altura, dirección de inclinación y ligera variación de tono.
5. **Ruido de viento deslizante + fase individual:** textura de ruido 2D desplazándose sobre el terreno para crear olas de viento, combinada con oscilación propia por brizna.
6. **Culling en GPU (*Frustum Culling + Distance Thinning*):** evalúa un volumen alto en GPU, descarta fuera de cámara y a distancia dibuja una fracción (ej. 1 de cada 4 briznas) para mantener 60 FPS constantes.
7. **Mismo color que el suelo:** la base de la brizna toma el tono del terreno y la punta, uno más claro. Así el final de la hierba no se nota y la distancia la cubre solo el terreno.
8. **Normales hacia arriba:** ilumina la brizna con la normal del suelo, no con la suya. Evita el parpadeo de luces y sombras entre hojas.

**Frase lista para copiar:**
> *"Replace crossed billboard grass cards with instanced curved grass blades (`MultiMeshInstance3D` / `InstancedMesh` / compute-driven grass; start with 1,000–5,000 blades and scale with LOD 15->7 vertices). Place blades on a jittered grid masked by a ground density/height biome map (leaving paths bare), group them with Voronoi clumping so nearby blades share height and lean direction, animate travelling wind waves via a scrolling 2D wind noise map plus per-blade sway phase, and apply frustum culling plus distance thinning."*

---

### 1.4. Reglas de dirección de arte para dioramas voxel / mundos por capas
Un diorama estilizado luce de estudio sin necesidad de hiperrealismo cuando aplica **4 reglas**:
1. **Estratificación vertical por bioma y color:** zona luminosa segura arriba (verde/azul soleado) → capa industrial cálida en medio (madera, puentes, farolillos, maquinaria) → caverna misteriosa bioluminiscente abajo (violeta/cian) → **foco dorado único** para el objetivo o jefe.
2. **Contraste cálido/frío:** luces ámbar en primer plano contra paredes frías azul-violeta.
3. **Anclas de vida y escala:** cascadas conectando niveles, vehículos/trenes sobre raíles, vegetación colgante y un monumento/jefe central enmarcando la vista.
4. **Geometría simple + iluminación moderna:** bloques limpios elevados con `ambient occlusion`, sombras suaves, `bloom` selectivo y niebla atmosférica por capas.

---

### 1.5. Arquitectura de juegos 3D en navegador y *Agent Test Switches*
Claves de ingeniería para shooters/acción 3D rápidos (tanto web como nativos):
1. **Mini-motor limpio y presupuesto de carga:** sombras en cascada, efectos de lente controlados y **resolución dinámica**. **Antipatrón crítico:** nunca cargues gigabytes ni miles de texturas sueltas sin comprimir al abrir una web; apunta a **<20–50 MB iniciales** con compresión **KTX2/Basis + Meshopt/Draco** y streaming progresivo.
2. **3C legibles y movilidad clara:** en acción/shooters, combinar movilidad vertical (gancho, *wall slide*, impulso), feedback numérico/hit-markers, minimapa y un objetivo focal claro vende la sensación al instante.
3. **Bots navegando sobre *navmesh*** que ejecutan objetivos y anuncian posiciones (imprescindible para probar balance en solitario).
4. **Multijugador desacoplado:** WebSockets / WebRTC para salas ligeras.
5. **Interruptores de test para la IA (*Agent Test Switches*):** un modo bot/autoplay capaz de jugar en tu lugar y un avance **fotograma a fotograma (*frame-step*)** para tomar capturas deterministas y verificarse automáticamente.
6. **Three.js r188+ (diciembre 2026):** usa `WebGPURenderer` + **TSL** + **`PostProcessing` / `RenderPipeline`** (`GTAONode`, `SSAONode`, `SSRNode`, `Water2Mesh`), `LOD.transition` + `lodDither()` y `GPUTimer` (los pases heredados `GTAOPass`, `SSAOPass`, `SAOPass`, `SSRPass` y `Water2` fueron eliminados en r188).

---

### 1.6. Repositorios open-source, estándares y frameworks clave

| Repo / Proyecto | Qué resuelve y estado práctico | Cómo pedirlo / instalarlo |
|---|---|---|
| **`jrouwe/JoltPhysics`** *(MIT)* | Motor de físicas multicore de calidad AAA. **En Godot 4.6+ viene integrado por defecto** para proyectos nuevos. | *"Using Jolt Physics, configure rigid bodies, simple convex/compound colliders, damping, and solver iterations so stacked crates stay still at rest and collapse cleanly on impact."* |
| **`effekseer/Effekseer`** *(MIT)* | Editor visual gratuito de VFX 3D con runtimes oficiales para **Godot 4 (`effekseer/EffekseerForGodot4`)**, Unity, UE y WebGL. | *"Integrate the Effekseer runtime (`EffekseerForGodot4` in Godot), preload and pool `explosion.efkef`, and spawn it on enemy death with zero GC spikes."* |
| **`Zylann/godot_voxel`** *(MIT)* | Módulo/GDExtension para mundos voxel procedurales o excavables/destructibles con LOD (Transvoxel). | *"Set up `Zylann/godot_voxel` with streamed chunks around the player and async collider updates so right-click carves a smooth tunnel."* |
| **`TokisanGames/Terrain3D`** *(MIT)* | Terreno clipmap de alto rendimiento en C++ GDExtension para Godot 4 (LODs, capas PBR, instanciado de follaje). | *"Configure `Terrain3D` with layered PBR textures, biome grass mask, and LOD distance tuning."* |
| **`nexu-io/opengame`** *(Apache-2.0)* | Framework open-source con plantillas jugables para **One-Click Remix / Re-style** (en lugar de partir siempre de cero), playtesting headless y exportación a portales/web/anuncios jugables 9:16. | `npx skills add https://github.com/nexu-io/opengame/tree/skills --skill opengame` (o `--skill openmotion-game`). |
| **`gamedev-skills/awesome-gamedev-agent-skills`** *(Apache-2.0)* | Colección multi-motor (82–83 skills en 12 motores; baselines actualizados a **Godot 4.8** y **Unity 6.7 LTS / 6.3 LTS**) + **`router`** automático + **`game-loop`** (diario reanudable) + **`game-docs`** (GDD modular y validador) + publicación (`steam-publish`, `itch-publish`). | Instalar en local (revisando antes `docs/06_SKILLS_Y_SEGURIDAD.md`): `npx skills add gamedev-skills/awesome-gamedev-agent-skills` + añadir la línea del `router` en `AGENTS.md`/`CLAUDE.md`. |
| **`vercel-labs/skills` → `find-skills`** | Meta-skill buscador del directorio abierto **`skills.sh`**. Permite descubrir skills verificando repo real, autor y seguridad antes de instalar (sin `-g` ni `-y`). | `npx skills add vercel-labs/skills --skill find-skills` → luego `npx skills find [tema]`. |
| **`JimCline/sfx-gen-mcp`** *(open-source)* | Servidor MCP **local y offline** basado en *Stable Audio Open* para generar `.wav` sin API keys ni coste por generación. | Ideal cuando quieras SFX propios sin depender de planes en la nube (requiere GPU local adecuada). |
| **`KHR_gaussian_splatting`** *(estándar Khronos glTF)* | Extensión oficial glTF que permite empaquetar **Gaussian Splats** dentro de un `.glb` estándar (+Y up, `COLOR_0` fallback) junto a mallas y colisiones. | En entornos generados (p. ej. **World Labs Marble**), empareja splats visuales (`.spz`/`.ply`/GLB) con el **collider mesh GLB** (100k–200k tris). |

---

### 1.7. Vocabulario rápido de composición espacial y legibilidad 3D
Para complementar las recetas de shaders de 1.1–1.4 y guiar el ojo del jugador sin texto:

| Término exacto (EN) | Qué resuelve en escena |
|---|---|
| `leading lines` / `sightlines` | Líneas arquitectónicas, cables, caminos o luces que apuntan al objetivo en los primeros 3 segundos. |
| `weenie` (landmark focal) | Hito vertical/iluminado reconocible desde cualquier punto del mapa para orientar al jugador. |
| `grayscale value check` | Prueba de la captura en blanco y negro: si el jugador no destaca por **valor** (luz/sombra), fallará la legibilidad incluso en color. |
| `texel density` | Densidad uniforme de píxeles por metro entre props/paredes; evita mezclar texturas nítidas con borrosas en la misma sala. |
| `modular kit` / `grid snapping` | Piezas arquitectónicas encajables en múltiplos exactos (p. ej. `2m`, `4m`) con pivote en esquina/base. |
| `lighting ratio` | Relación key-light vs fill-light (baja en cozy/aventura, alta/chiaroscuro en horror/noir). |
| `diegetic lighting` | Luces que también informan reglas de juego (verde = salida/seguro, ámbar = interactuable, rojo = peligro). |

---

### 1.8. Recetas de escena completas

**Sol que entra por las ventanas** (tren, casa, estación)
1. El sol cruza el vagón o la sala: azimut perpendicular a la pared y altura de 30–40°, para que la mancha caiga en suelo y asientos.
2. El cristal no proyecta sombra: va en su propia malla.
3. Contraste antes que intensidad: baja la luz ambiente hasta que la mancha se distinga con claridad.
4. Haces suaves con geometría transparente orientada al sol, y polvo solo dentro del haz.
5. Rebote: una luz cálida muy débil cerca de la mancha.

> *"Sunlight must enter through the left windows and land as sharp warm pools on the floor and seats. Move glass to its own mesh with shadow casting off, set the sun perpendicular to the car at 36 degrees, lower ambient until the pools read clearly in a grayscale check, then add soft shafts and dust only inside them."*

**Mar turquesa**
1. Color por profundidad, horneada en los vértices: arena clara, turquesa, azul profundo.
2. Dos capas de normales en textura con mipmaps, a distinta escala y dirección, que se apagan hacia el horizonte.
3. Cáusticas solo donde se ve el fondo, sobre el terreno y no sobre el agua.
4. Espuma fina en la orilla, movida por la misma marea que la malla.
5. Reflejo del cielo con Fresnel y un camino de sol estrecho.

**Cielo de verano**
Azul saturado arriba y casi blanco en el horizonte, cúmulos grandes con base plana y sombra azulada, y cirros tenues. Las nubes guardan su relieve para que las ilumine el sol de cada hora.

**Atardecer y noche**
El sol baja y se enfría la sombra antes de oscurecer. De noche, una luz de luna azul que dibuje siluetas, islas cálidas en ventanas y faroles, y un único color frío reservado a lo que da miedo. La noche no es negra: se tiene que poder andar.

**Suelos creíbles**
Losas con canto, junta y ligera variación de tono; piedras sueltas en el borde; tierra donde se pisa y musgo donde no. Más en `docs/07`, apartado 7.3.
