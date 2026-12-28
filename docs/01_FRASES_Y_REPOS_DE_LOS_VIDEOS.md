# DOCUMENTO 1 — `01_FRASES_Y_REPOS_DE_LOS_VIDEOS.md`
## Desglose exacto de los 6 vídeos + qué decirle a la IA y por qué funciona

### 1.1. Las "12 palabras mágicas" para pasar de aspecto plástico a 3D realista (Vídeos 1, 4 y 5)
Los vídeos 1 (buggy en el desierto), 4 (barco pirata) y 5 (dragón y galeones) enseñan la misma lección: **nunca escribas «hazlo realista»**. La IA interpreta «realista» de forma vaga; si nombras las **técnicas exactas de renderizado PBR e iluminación**, activa los shaders, mapas y post-procesado correctos.

| # | Término en español | Término exacto para el prompt (EN) | Qué cambia en pantalla (visto en los vídeos) | Cuándo NO usarlo / cuidado |
|---|---|---|---|---|
| 1 | Ruido procedural | `procedural noise` | Rompe superficies planas: el suelo naranja se vuelve arena, el gris se vuelve roca/isla con relieve. | En pixel art puro o minimalismo geométrico limpio. |
| 2 | Mapa de normales | `normal mapping` | Simula grietas, tablas de madera o escamas del dragón sin añadir polígonos extra. | No sustituye a una mala silueta vista de cerca. |
| 3 | Mapa de rugosidad | `roughness map` | Separa materiales: cromo vs óxido, cañones brillantes vs madera mate, piel mojada vs seca. | Sin esto todo parece plástico con el mismo brillo. |
| 4 | Oclusión ambiental | `ambient occlusion` (SSAO/GTAO) | Oscurece huecos, pliegues y uniones entre tablas o chasis; da peso y volumen. | Si te pasas, ensucia las escenas luminosas/cozy. |
| 5 | Sombras direccionales suaves | `soft directional shadows` | Apoya coches, barcos y dragones en el suelo/mar para que no parezcan «pegatinas» flotando. | Muy caro si tienes demasiadas luces con sombra. |
| 6 | Dispersión subsuperficial | `subsurface scattering` (SSS) | Deja que el sol atraviese telas/banderas, velas o membranas de alas por detrás. | En metales u opacos no aplica. Usa versiones baratas (*wrap lighting/translucency*) en web/móvil. |
| 7 | Reflejo plano | `planar reflection` | El agua refleja de verdad los coches, el galeón o el dragón. | **Muy caro** (duplica el renderizado de la escena). En FPS rápidos usa SSR + Reflection Probes para no hundir FPS. |
| 8 | Cáusticas de agua | `water caustics` | Patrones de luz ondulando sobre el arrecife, piedras o fondo somero. | Solo hace falta en agua poco profunda o cercana. |
| 9 | Luz de borde (Fresnel) | `fresnel rim light` | Ilumina el contorno/silueta del coche, barco o alas; separa al sujeto del fondo. | Clave también en juegos estilizados y shooters para legibilidad. |
| 10 | Niebla volumétrica | `volumetric fog` | Llena el cañón de polvo, envuelve islas y da profundidad atmosférica/escala. | Consume bastante GPU; en móvil/web usa niebla exponencial + tarjetas de polvo. |
| 11 | Brillo emisivo | `emissive bloom` | Convierte fuego, escapes y cañonazos que parecen «bolas amarillas de plástico» en luz real incandescente. | Si no acotas el *threshold* (umbral), toda la escena brilla borrosa. |
| 12 | Mapeo de tonos ACES | `ACES filmic tone mapping` | Evita blancos quemados y negros aplastados; equilibra contraste y color como en cine. | En estilos anime/cartoon muy saturados, vigila si apaga demasiado los tonos vivos (alternativa: `AgX` o `Reinhard`). |

**Frase lista para copiar (versión optimizada en lugar de pedir todo a ciegas):**
> *"Upgrade the 3D scene visuals using physically based rendering (PBR): add multi-octave `procedural noise` for terrain/surface variation, `normal mapping` and `roughness maps` to differentiate matte vs shiny materials, subtle `ambient occlusion` in crevices, `soft directional shadows` (PCF/cascaded), cheap backlit `subsurface scattering` on translucent fabrics/membranes/foliage, `fresnel rim light` for silhouette separation, distance/exponential or lightweight `volumetric fog` for atmospheric depth, HDR `emissive bloom` with a high threshold for fire/lights/sparks, and `ACES filmic tone mapping`. For water, add scrolling `water caustics` and use SSR/planar reflection only if frame time stays under target budget."*

### 1.2. Los 3 repositorios clave del Vídeo 3 (y su estado real en 2026)
1. **Jolt Physics** (`github.com/jrouwe/JoltPhysics`, licencia MIT): Motor de físicas de cuerpos rígidos multicore usado en *Horizon Forbidden West* y *Death Stranding 2*.
   - **Dato clave actual (2026):** Si usas **Godot 4.6, 4.7 o 4.8**, **Jolt Physics ya viene integrado por defecto** para nuevos proyectos; no hace falta compilarlo ni instalarlo como extensión externa. Solo añades el repo externo si trabajas en C++ propio o una versión antigua.
   - *Frase ejemplo:* `"Using Jolt Physics, configure rigid bodies, accurate collision shapes, damping, and solver iterations so the stack of crates stays completely still at rest and collapses realistically when hit by the vehicle."`
2. **Effekseer** (`github.com/effekseer/Effekseer`, licencia MIT, v1.7+): Editor visual gratuito de partículas/VFX 3D (explosiones, hechizos, impactos, rayos) con runtimes oficiales para **Godot, Unity, Unreal Engine y WebGL**.
   - *Frase ejemplo:* `"Integrate the Effekseer runtime and trigger explosion.efkef at the enemy's position on death, pooling instances so repeated explosions cause zero GC spikes."`
3. **Voxel Tools for Godot** (`github.com/Zylann/godot_voxel`): Módulo/extensión gratuita para mundos voxel procedurales o destructibles (tipo Minecraft o terreno suave con LOD mediante Transvoxel).
   - *Frase ejemplo:* `"Set up Zylann Voxel Tools with streamed chunks around the player and allow carving a smooth tunnel on right-click while updating colliders asynchronously."`

### 1.3. Lecciones técnicas del Vídeo 2 (*Tordam* — FPS 3v3 en navegador)
El vídeo 2 muestra **Tordam**, una demo pública de Higgsfield construida con **Claude Opus 5.6 + Three.js**. Aunque el titular dice «3 horas», al analizar la versión real destacan **5 trucos de ingeniería** que sí debes copiar:
1. **Un motor pequeño y limpio encima de Three.js** con *cascaded shadows*, *motion blur*, efectos de lente y **resolución dinámica** para mantener FPS estables.
2. **Streaming progresivo del nivel** en trozos (la demo descarga ~1.700 archivos; **lección para evitar:** incluso la versión ligera pesa ~1 GB en navegador por exceso de texturas PBR sin comprimir. ¡Comprime con KTX2/Meshopt/Draco!).
3. **Bots navegando sobre *navmesh*** que siguen órdenes y cantan posiciones (imprescindible si haces multijugador o pruebas de balance).
4. **Multijugador desacoplado:** WebSockets / WebRTC para salas ligeras.
5. **Interruptores de test para la IA (*agent test switches*):** un bot puede jugar en tu lugar y el juego puede **avanzar fotograma a fotograma** para hacer capturas y verificarse solo. **Esto es uno de los mayores secretos de producción con agentes en 2026.**

### 1.4. Lecciones de dirección de arte del Vídeo 6 (*Custom map workflow* voxel)
Ese diorama voxel no impresiona por «tener muchos polígonos», sino por **4 reglas de oro de dirección artística** que puedes pedirle literalmente a la IA:
1. **Estratificación vertical de color (biomas apilados):** verde/azul luminoso arriba (superficie segura) → madera/ámbar cálido en el medio (zona industrial/vías) → violeta/cian bioluminiscente abajo (misterio/peligro) → **dorado focal** en la puerta/golem (objetivo).
2. **Contraste cálido/frío:** farolillos y ojos ámbar contra paredes de cueva azul-morada.
3. **Escala y vida ambiental:** cascadas verticales conectando los niveles, un tren moviéndose por raíles, vegetación colgante y un jefe/estructura monumental enmarcando la vista.
4. **Geometría estilizada + iluminación moderna:** bloques limpios y legibles combinados con `bloom` selectivo, `ambient occlusion` y niebla atmosférica por capas.