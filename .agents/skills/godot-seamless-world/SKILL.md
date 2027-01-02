---
name: godot-seamless-world
description: "Construir, probar y fotografiar el mundo 3D de Godot 4 con un visor WebGL, sin abrir el motor. Usar en cada cambio visual o de nivel, para ver cómo queda algo, hacer capturas o comprobar que nada flota, choca o parpadea, antes de recurrir a los MCP de Godot o Blender. También cuando las texturas parpadeen o se mezclen, cuando algo aparezca o desaparezca de golpe, cuando haya cortes entre zonas o capítulos, cuando el agua o la hierba vibren, al generar un nivel por código o cuando Godot no esté instalado en el equipo."
---

# Mundo continuo sin parpadeos

## El ciclo rápido: úsalo por defecto

Cambiar la fuente → `node tools/world/build.mjs --fast` → fotografiar con un guion corto en `build/` → mirar una sola hoja de imágenes → corregir. Cada vuelta tarda menos de medio minuto y cuesta una imagen. Al acabar, se genera sin `--fast` y se pasan los validadores.

**Lee [Probar y mirar sin abrir Godot](references/probar-con-webgl.md) antes de tu primera captura:** trae el guion de ejemplo, qué herramienta responde a cada pregunta, cómo mirar y qué no enseña el visor.

Abre Godot para lo que solo se ve jugando: movimiento, colisiones, fotogramas, sonido y sensación.

## Parpadeo: de la prueba al arreglo

Encuentra la causa con una prueba barata y arregla el origen, no el síntoma.

| Qué se ve | Prueba | Arreglo |
|---|---|---|
| Dos texturas se alternan en la misma pared o suelo | Quieto y girando un poco la cámara, cambia de patrón | Caras coplanares: borra la cara tapada o recorta la pieza. No separes 1 mm: vuelve a fallar de lejos |
| Grano que hierve en suelos y paredes lejanas | Desaparece al acercarse | Textura sin mipmaps: `mipmaps/generate=true` y `compress/mode=2` en el `.import`. Si el material se crea en código, el editor no lo detecta solo |
| Líneas que bailan en tejas, chapa o barandillas | Solo en ángulos rasantes | Anisotropía 8x o más; apaga el normal map con la distancia y pasa ese detalle a rugosidad |
| El agua centellea | Peor hacia el horizonte | Normales y cáusticas en texturas con mipmaps, no ruido por píxel; la ola más corta mide al menos 4 celdas de la malla |
| Bordes de hojas que tiemblan | Con MSAA sigue igual | `alpha_antialiasing` en el material, mipmaps que conserven la cobertura y normales esféricas en la copa |
| Las sombras se arrastran o rayan | Se mueve el sol o la cámara | Mueve el sol despacio y seguido; ajusta `normal_bias` y la distancia máxima antes que `bias` |
| Un interior se queda sin sol | Al ocultar el cristal entra la luz | El cristal va en su propia malla con `cast_shadow` apagado |

## Continuidad

- El nivel es una sola escena en coordenadas del mundo. Un capítulo es un tramo del recorrido, no una carga.
- La hora, el ambiente sonoro y la dificultad son función de los metros recorridos, con mezcla entre puntos. Nada se activa con «entró en la zona X» si el jugador puede verlo cambiar.
- Nada aparece ni desaparece a la vista: nace fuera de cámara o tras una esquina, sale por un túnel o por una puerta, o se funde. La vegetación usa rangos de visibilidad con margen y fundido.
- Lo que cierra el paso es algo del mundo (verja, marea, barrera, cerradura) y se abre delante del jugador.
- Si hay que mover al jugador, se hace dentro de un vehículo, en un túnel o a negro por un motivo de la historia.

## Construir por código

1. Define una línea de recorrido con metros acumulados. Caminos, terreno, luz, sonido, capítulos y puntos de guardado cuelgan de ella.
2. Genera una sola superficie de terreno y hunde el suelo bajo caminos y edificios, en vez de apilar losas.
3. Une la geometría fija por zona y material. Repite con `MultiMesh` por celdas.
4. Valida antes de mirar: caras coplanares, suelo bajo cada metro del recorrido, altura libre, paso libre, cierre lateral, caras invertidas, objetos que flotan o no se alcanzan y puzles resolubles. Cada fallo dice coordenada y pieza.
5. Repasa el recorrido con una captura cada 40 m y un recuento de contenido por tramo. Corrige lo vacío con algo que cuente historia.
6. Mira capturas desde la altura de los ojos, en cada hora del día, y compáralas con las referencias.

En este repositorio, el generador está en `tools/world/` y se usa así: [pipeline](references/pipeline.md).

## Sin motor en el equipo

- El ciclo rápido funciona igual: solo necesita Node y Chrome.
- Comprueba los scripts con `tools/gdcheck.py` y la API oficial de la versión fijada.
- Di con claridad qué queda sin probar: importación, rendimiento, colisiones en movimiento y sensación de juego solo se validan en Godot.

## Antes de darlo por hecho

- `prove.mjs` dice «todo demostrado». Una hoja de fotos pequeñas no basta para dar algo por cerrado.
- Recorrido entero mirando a los lados y hacia atrás, no solo al frente.
- Una vuelta despacio de 360° en cada zona sin parpadeos.
- Captura en gris: la salida, la pista y el peligro se distinguen sin color.
