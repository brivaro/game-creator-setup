# DOCUMENTO 1 — `01_FRASES_Y_REPOS_DE_LOS_VIDEOS.md`
## Desglose exacto de los 11 vídeos + qué decirle a la IA y por qué funciona

---

### 1.1. Las "12 palabras mágicas" para pasar de aspecto plástico a 3D realista (Vídeos 1, 4 y 5)
Los vídeos 1 (buggy en el desierto), 4 (barco pirata) y 5 (dragón y galeones «San José») enseñan la misma regla: **nunca escribas «hazlo realista»**. La IA interpreta «realista» de forma genérica; cuando nombras las **técnicas exactas de renderizado PBR, iluminación y post-procesado**, activa los shaders, mapas y pases de cámara correctos.

| # | Término en español | Término exacto para el prompt (EN) | Qué cambia en pantalla (visto en los vídeos) | Cuándo NO usarlo / cuidado |
|---|---|---|---|---|
| 1 | Ruido procedural | `procedural noise` | Rompe superficies planas: el suelo naranja se vuelve arena, el gris se vuelve roca/isla con relieve. | En pixel art puro o minimalismo geométrico limpio. |
| 2 | Mapa de normales | `normal mapping` | Simula grietas en rocas, tablas de madera o escamas del dragón sin añadir polígonos extra. | No sustituye a una mala silueta vista de cerca. |
| 3 | Mapa de rugosidad | `roughness map` | Separa materiales: cromo vs óxido, cañones brillantes vs madera mate, piel mojada vs seca. | Sin esto todo parece plástico con el mismo brillo uniforme. |
| 4 | Oclusión ambiental | `ambient occlusion` (SSAO/GTAO) | Oscurece huecos, pliegues y uniones entre tablas o chasis; da peso y volumen. | Si te pasas de intensidad, ensucia escenas luminosas/cozy. |
| 5 | Sombras direccionales suaves | `soft directional shadows` | Apoya coches, barcos y dragones en el suelo/mar para que no parezcan «pegatinas» flotando. | Muy caro si muchas luces proyectan sombras a la vez. |
| 6 | Dispersión subsuperficial | `subsurface scattering` (SSS) | Deja que el sol atraviese telas/banderas, velas del barco o membranas de alas por detrás. | En metales u opacos no aplica. Usa *wrap lighting/translucency* barata en web/móvil. |
| 7 | Reflejo plano | `planar reflection` | El agua refleja de verdad los coches, el galeón o el dragón («te los muestra dos veces»). | **Muy caro** (duplica el renderizado de la escena). En FPS rápidos usa SSR + Reflection Probes para proteger FPS. |
| 8 | Cáusticas de agua | `water caustics` | Patrones de luz ondulando sobre el arrecife, piedras o fondo somero. | Solo hace falta en agua poco profunda o cercana. |
| 9 | Luz de borde (Fresnel) | `fresnel rim light` | Ilumina el contorno/silueta del coche, barco o filo de las alas; separa al sujeto del fondo. | Clave también en juegos estilizados y shooters para legibilidad. |
| 10 | Niebla volumétrica | `volumetric fog` | Llena el cañón de polvo, envuelve islas y da profundidad atmosférica y escala. | Consume GPU; en móvil/web usa niebla exponencial + tarjetas/partículas de polvo. |
| 11 | Brillo emisivo | `emissive bloom` | Convierte fuego, escapes y cañonazos que parecen «bolas amarillas de plástico» en luz incandescente real. | Si no subes el *threshold* (umbral), toda la escena brilla borrosa. |
| 12 | Mapeo de tonos ACES | `ACES filmic tone mapping` | Evita blancos quemados y negros aplastados; equilibra contraste y color como en cine. | En estilos anime/fuego muy saturado, vigila si tuerce tonos naranjas/azules; alternativa moderna: `AgX`. |

**Frase lista para copiar (versión calibrada para rendimiento real):**
> *"Upgrade the 3D scene visuals using physically based rendering (PBR): add multi-octave `procedural noise` for terrain/surface variation, `normal mapping` and ORM-packed `roughness maps` to differentiate matte vs shiny/wet materials, subtle `ambient occlusion` (GTAO/SSAO) in crevices, `soft directional shadows` (cascaded/PCF), lightweight backlit `subsurface scattering` on translucent fabrics/membranes/foliage, `fresnel rim light` for silhouette separation, distance/exponential or lightweight `volumetric fog` for atmospheric depth, HDR `emissive bloom` with a high luminance threshold for fire/lights/sparks, and `ACES filmic` (or `AgX`) `tone mapping`. For water, add scrolling `water caustics` and use SSR or planar reflection only if frame time stays under budget."*

---

### 1.2. Las otras "12 palabras mágicas": Iluminación Cozy / Atmosférica (Vídeo 11)
El vídeo 11 (*"Stop prompting 'make it cozy', use these 12 lighting words"*) demuestra con una librería nocturna bajo la lluvia que **«cozy» no es un adjetivo, sino un conjunto exacto de 12 decisiones de iluminación y óptica** (con valores reales de shader visibles en el vídeo):

| # | Término exacto (EN) | Parámetro / pista del vídeo | Qué hace exactamente en escena |
|---|---|---|---|
| 1 | `Color Temperature` | `kelvin = 2700` (*warm in, cold out*) | Interior cálido (~2700K lámpara/vela) frente a exterior frío (azul lluvia/noche ~6500K+). |
| 2 | `Practical Lights` | `lamp.on = true` | Fuentes de luz **visibles dentro del mundo** (lámparas, farolas, guirnaldas, apliques), nunca luces invisibles flotando sin origen. |
| 3 | `Falloff` | `1.0 / (0.145 + d*d)` | Atenuación cuadrática realista para crear islas de luz cálida rodeadas de penumbra suave (*bright, dim, dark*). |
| 4 | `Translucency` | `transmission = 0.7` | Deja pasar luz a través de pantallas de lámpara, cortinas, papel o vidrio esmerilado. |
| 5 | `Bounce Light` | `bounce = red * 0.72` | Luz indirecta/rebote de color (GI o luces de relleno teñidas): los libros rojos tiñen suavemente la pared contigua. |
| 6 | `Contact Shadows` | `smoothstep(0., r, d)` | Micro-sombras en la base donde la taza o los libros tocan la mesa/estantería (evita el efecto flotante). |
| 7 | `Volumetric Light` | `density = 0.098` | Haz de luz atrapando vapor del té, motas de polvo o lluvia nocturna. |
| 8 | `Rim Light` | `pow(1. - NdotV, 2.48)` | Filo luminoso cálido/frío bordeando al personaje/objeto (ej. contorno de orejas y lomo del gato). |
| 9 | `Refraction` | `water.ior = 1.333` | Gotas de agua, cristales o pócimas que doblan e invierten la luz/escena detrás de ellas. |
| 10 | `Depth of Field` (DoF) | `fStop = 1.4` | Enfoque selectivo con *bokeh* cremoso en luces de fondo desenfocadas (*sharp here, soft there*). |
| 11 | `Wet Reflections` | `roughness = 0.12` | Adoquines o suelos mojados con baja rugosidad que reflejan escaparates + ondas animadas de gotas. |
| 12 | `Bloom` | `bloom = 0.55` | Halo cálido suave alrededor de farolas, guirnaldas y ventanas iluminadas. |

**Frase lista para copiar (escenas cozy / dioramas / interiores narrativos):**
> *"Light the scene for a cozy, lived-in atmosphere without using vague adjectives: establish warm-vs-cool `color temperature` contrast (~2700K interior vs cool blue exterior), place visible `practical lights` (lamps, string bulbs, lanterns) with physically believable inverse-square `falloff`, add `translucency` (transmission ~0.7) on lampshades/curtains, simulate subtle `bounce light` color bleeding onto nearby walls, enable crisp `contact shadows` so props sit firmly on surfaces, add subtle `volumetric light` catching steam/dust motes, apply Fresnel `rim light` on key characters/silhouettes, use `refraction` (IOR 1.333) on rain/glass, shallow `depth of field` with soft bokeh, low-roughness `wet reflections` (~0.12) with subtle ripple rings on rain-slick stone, and tuned HDR `bloom`."*

---

### 1.3. Follaje y hierba estilo AAA (*Ghost of Tsushima* — 83.000 hojas) (Vídeo 9)
El vídeo 9 explica por qué el pasto hecho con **«tarjetas cruzadas pintadas» (*crossed grass cards*)** se ve falso (el viento mueve toda la tarjeta como cartón rígido) y detalla la receta exacta de **follaje procedural instanciado**:

1. **Briznas individuales con curva y LOD:** Cada hoja es una cinta geométrica curva de **15 vértices de cerca** que baja a **7 vértices a distancia**.
2. **Mapa de pasto (*Density / Height Biome Map*):** Textura en el suelo que dicta dónde hay hierba alta, baja o nada (caminos, piedras).
3. **Rejilla con desplazamiento aleatorio (*Jittered Grid*):** Coloca una brizna por punto de rejilla y desplázala aleatoriamente en XZ para borrar las filas rectas.
4. **Matas coherentes (*Voronoi Clumping*):** Si todas miden igual parece campo de golf; si todo es azar puro parece pelo despeinado. Agrupa por celdas/matas donde las briznas vecinas comparten altura, dirección de inclinación y leve variación de tono.
5. **Mapa de viento deslizante + fase individual:** Una textura de ruido 2D que «camina» sobre el campo acuesta las briznas en olas visibles, combinada con oscilación propia por brizna.
6. **Culling en GPU (*Frustum Culling + Distance Thinning*):** La GPU evalúa hasta 1.000.000 de briznas, descarta lo que queda fuera de cámara (~340K) y a distancia dibuja 1 de cada 4 (~83K–87K finales en pantalla).

**Frase lista para copiar (praderas vivas en Godot / Three.js / Unity / UE):**
> *"Replace crossed billboard grass cards with instanced curved grass blades (`MultiMeshInstance3D` / `InstancedMesh` / compute-driven grass, start with 1,000–5,000 blades and scale with distance LOD 15->7 vertices). Place blades on a jittered grid masked by a ground density/height biome map (leaving paths bare), group them with Voronoi clumping so nearby blades share height and lean direction, animate travelling wind waves via a scrolling 2D wind noise map plus per-blade sway phase, and apply frustum culling plus distance thinning."*

---

### 1.4. Repositorios clave de ingeniería 3D y skills (Vídeos 3, 7, 8 y 10)

| Repo / Proyecto | Vídeo | Qué es y estado real (Dic 2026) | Cómo usarlo con tu IA (frase / comando) |
|---|---|---|---|
| **`jrouwe/JoltPhysics`** *(MIT)* | Vídeo 3 | Motor de físicas multicore usado en *Horizon Forbidden West* y *Death Stranding 2* (v5.7+ en repo). **En Godot 4.6–4.8 ya viene integrado por defecto**. | *"Using Jolt Physics, configure rigid bodies, convex/compound collision shapes, linear/angular damping, and solver iterations so stacked crates rest stably without jitter and collapse realistically on impact."* |
| **`effekseer/Effekseer`** *(MIT)* | Vídeo 3 | Editor gratuito de VFX 3D (explosiones, hechizos, cortes, rayos) con runtimes oficiales para **Godot 4 (`effekseer/EffekseerForGodot4`)**, Unity, UE y WebGL. | *"Integrate `EffekseerForGodot4` (or Effekseer runtime), preload and pool `explosion.efkef`, and spawn it at the enemy's position on death with zero GC spikes."* |
| **`Zylann/godot_voxel`** *(MIT)* | Vídeo 3 | Módulo/GDExtension para mundos voxel procedurales o excavables/destructibles (bloques tipo Minecraft o terreno suave con LOD Transvoxel). | *"Set up `Zylann/godot_voxel` (GDExtension build for Godot 4.7/4.8) with streamed chunks around the player and async collider updates so right-click carves a smooth tunnel."* |
| **`nexu-io/opengame`** *(Apache-2.0)* | Vídeo 7 | **"Super Game Agent" open-source**: en vez de empezar desde cero, incluye **100+ plantillas jugables** (3D, voxel, anime, pixel, 9:16) con **One-Click Remix** y **One-Click Re-style**. Flujo **Crea → Verifica → Monetiza** con playtest headless, trailers y exportación a **itch.io, Telegram, TapTap, CrazyGames, WeChat** y **9 redes de playable ads 9:16**. | `npx skills add https://github.com/nexu-io/opengame/tree/skills --skill opengame` (o `--skill openmotion-game`). *"Remix the closest playable template into an independent draft, keep the core 3C feel, and restyle characters, world, and audio."* |
| **`gamedev-skills/awesome-gamedev-agent-skills`** *(Apache-2.0)* | Vídeo 8 | **82 skills en 12 motores** + **`router`** automático + **`game-loop`** (construye, juega, itera y reanuda por diario) + **`game-docs`** (GDD y verificador) + `steam-publish`/`itch-publish`. | `npx skills add gamedev-skills/awesome-gamedev-agent-skills -y` y añadir en `AGENTS.md`/`CLAUDE.md`: `For any game-development task, load the router skill first and follow the skill it points to.` |
| **`vercel-labs/skills` → `find-skills`** | Vídeo 10 | Meta-skill conectada al directorio abierto **`skills.sh`** (>1.700.000 skills, ~5M de instalaciones). Busca skills, **verifica instalaciones, autor, estrellas y auditoría de seguridad** antes de instalar. | `npx skills add vercel-labs/skills --skill find-skills` → luego `npx skills find [tema]` (o pide al agente buscar y auditar antes de instalar). |

---

### 1.5. Lecciones de ingeniería y diseño de los Vídeos 2 (*Tordam*) y 6 (Diorama Voxel)

#### Vídeo 2 — *Tordam* (FPS 3v3 en navegador con Claude Opus 5.6 + Three.js)
Más allá del titular viral de «3 horas», al analizar la demo real de Higgsfield destacan **5 decisiones de arquitectura + 1 advertencia crítica**:
1. **Mini-motor limpio sobre Three.js:** *cascaded shadows*, *motion blur*, efectos de lente y **resolución dinámica** para sostener FPS.
2. **3C verticales claras:** movilidad con *wing jets*, gancho (*grappling hook*) y *wall slide*, combate sobre un punto único (*Capture Node 09*), *decoy*, minimapa y números de daño/marcadores de impacto.
3. **Bots navegando sobre *navmesh*** que siguen órdenes de equipo y cantan posiciones (oro puro para probar balance en solitario).
4. **Multijugador desacoplado:** WebSockets / WebRTC para salas.
5. **Interruptores de test para la IA (*Agent Test Switches*):** un bot puede ocupar tu asiento y el juego permite **avanzar fotograma a fotograma** para tomar capturas y verificarse solo. **Imprescindible en todo juego hecho con agentes.**
6. **⚠️ Qué evitar:** *Tordam* descarga ~1.700 archivos y ~1 GB en su primera carga web por texturas PBR sin comprimir. **Usa compresión KTX2/Basis + Meshopt/Draco y texturas modulares.**

#### Vídeo 6 — *Custom map workflow* (Diorama voxel por estratos)
Este diorama impresiona sin hiperrealismo gracias a **4 reglas de dirección de arte**:
1. **Estratificación vertical por bioma y color:** pradera verde soleada con casas/invernadero arriba → mina industrial cálida (madera, puentes colgantes, tren en raíl curvo y grúas) en el centro → caverna bioluminiscente violeta/cian con cristales y arcos abajo → **dorado focal** en la puerta y ojos del gólem guardián.
2. **Contraste cálido/frío:** farolillos y ojos ámbar contra paredes azul-violeta.
3. **Vida ambiental y escala:** cascadas conectando todos los niveles, tren en movimiento, vegetación colgante y monumento central que enmarca el objetivo.
4. **Geometría limpia + iluminación moderna:** bloques legibles elevados con `bloom` selectivo, `ambient occlusion` y niebla atmosférica por capas.