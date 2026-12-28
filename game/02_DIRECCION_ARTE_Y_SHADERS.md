# 02 — Dirección de Arte, Iluminación y Shaders

## 1. Receta Visual Híbrida (Sin Ray Tracing, Cero «Plástico»)
Estética inspirada en la claridad cromática de *Zelda: Breath of the Wild* y cielos/luz de animación japonesa (*Shinkai*), pero **más aterrizada en arquitectura urbana, vías, adoquines y desgaste cotidiano**, evitando hiperrealismo fotográfico caro y evitando el *cel-shading* excesivamente plano tipo *Wind Waker*.

### Base Día (Mediodía y Tarde — *Stylized PBR* + *Stylized Foliage*)
> *"Stylized PBR with clean beveled modular architecture and restrained procedural/hand-painted albedo variation, ORM-packed roughness/AO/metallic maps and normal mapping separating weathered timber, mossy concrete, galvanized crossing gates, and wet asphalt. Instanced curved grass/rice blades (`MultiMeshInstance3D`, LOD 15->7 verts) placed on a jittered grid masked by biome density map with Voronoi clumping, scrolling 2D wind noise, per-blade sway phase, and backlit subsurface translucency. Stylized cumulus sky dome, warm sunlit key light vs cool azure shadow fill, Fresnel rim light on interactables, aerial perspective depth fog, and **AgX tone mapping**."*

### Base Noche (Suspense — *Warm-vs-Cool Atmospheric Lighting*)
> *"Shift lighting ratio to high contrast: warm-vs-cool color temperature contrast (~2700K amber streetlamps, vending machines, paper lantern, stained-glass glows vs deep indigo night sky/sea ~7000K+), visible practical lights with physically believable inverse-square falloff, crisp contact shadows grounding props (Godot 4.8), subtle volumetric fog catching sea mist and lantern beams, selective HDR emissive bloom (high luminance threshold), and low-roughness wet reflections (~0.12) in alley puddles and harbor stone."*

## 2. Regla 60-30-10 por Momento del Día
- **Mediodía (Cap. 1–2):**
  - **60%** Azul cobalto / turquesa costero + verdes vibrantes de arrozales y laderas.
  - **30%** Neutros cálidos soleados (asfalto claro, adoquín gris, madera envejecida, estuco crema).
  - **10%** Acento saturado **solo para *signifiers* y referencias clave** (barandillas rojas, *torii* bermellón, barreras amarillas/negras, buzón rojo, marcas del diario).
- **Tarde / Atardecer (Cap. 3 → transición Cap. 4):**
  - **60%** Cielo ámbar-malva + sombras largas índigo.
  - **30%** Siluetas oscuras de tejas *kawara*, postes y cables eléctricos.
  - **10%** Horizonte naranja incandescente + primer tubo fluorescente frío/cian de la estación.
- **Noche (Cap. 4–5):**
  - **60%** Azul medianoche profundo, cedros oscuros y mar negro-azulado.
  - **30%** Piedra húmeda, madera sombría y hormigón mojado.
  - **10%** Islas de luz cálida `~2700K` (faroles, expendedora, farolillo del jugador) frente a **1 único matiz frío verdoso/cian anómalo** reservado para pistas sobrenaturales o peligro puntual.

## 3. Shader de Agua Viva (`res://assets/shaders/water_caustics.gdshader`)
- Dual scrolling `normal mapping` (2 escalas/direcciones para romper repetición).
- Absorción por profundidad (`DEPTH_TEXTURE`): orilla turquesa/esmeralda translúcida → mar azul cobalto profundo.
- **Cáusticas animadas** proyectadas sobre piedras y fondo somero (especialmente en playa, puente costero, canales de riego y vías sumergidas).
- Espuma de intersección animada en costa y pilotes del puente.
- Reflejos Fresnel con `ReflectionProbe` (SSR solo si mantiene `<16.6 ms`; **prohibido** `planar reflection` en todo el océano). Refracción ligera `IOR 1.333` en canales y agua somera.

## 4. Composición Espacial y Legibilidad
- **`Weenies` (hitos focales):** Puente blanco costero (Cap. 2), arco *torii* sobre la escalera (Cap. 3), pagoda/farol principal entre cedros (Cap. 4), fluorescente solitario sobre vías sumergidas (Cap. 5).
- **`Leading lines`:** Raíles, cables eléctricos, barandillas rojas, canales de agua y filas de faroles que guían al objetivo sin flechas ni texto.
- **`Grayscale value check`:** obligatorio al cerrar cada capítulo (la salida, las pistas y la silueta de amenaza deben leerse claramente en blanco y negro).
- **Redundancia no cromática:** nunca diferenciar pistas o peligro solo por color (añadir forma, brillo pulsante/flicker, icono discreto o señal sonora).
- **Texel density homogénea:** texturas ORM de 1024 px para props estándar y 2048 px solo en *hero assets* (interior tren, página del diario).