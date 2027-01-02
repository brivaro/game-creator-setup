# 07 — Terminar el Revisor en Blender

Encargo para quien siga en el PC, sea persona o agente. El Revisor funciona entero sin este paso: es la forma de llevarlo del nivel que da el código al nivel que da una escultura hecha a mano.

**Míralo antes de tocar nada:** `game/arte/revisor/` (16 imágenes) y, en el juego, el panel `F3`.

## Qué es y qué tiene que provocar

Un ferroviario ahogado en 1961 que sigue trabajando. **Educado, puntual y repugnante.** De lejos es un hombre alto con gorra. A media distancia, algo falla en el cuello y en las manos. De cerca, la cara está empapelada de billetes mojados, por dos agujeros de picar miran unos ojos turbios y bajo el billete de la boca hay demasiados dientes. Del abrigo asoman las manos de los pasajeros que lleva dentro.

Se enseña poco a poco: silueta, espalda, manos y, solo al atraparte, la cara entera.

## Qué hay hecho

| Pieza | Fichero |
|---|---|
| Escultura, 88 huesos, pesos y poses | `tools/world/conductor.mjs`, `sculpt.mjs` |
| Modelo que carga el juego (unos 260.000 triángulos) | `assets/world/props/conductor.glb` |
| Poses que mezcla el juego | `assets/world/conductor.json` |
| Movimiento: mezcla de poses, mirada, tics, dedos, abrigo y farol con física, pies clavados, carrera a cuatro patas | `src/stealth/conductor_figure.gd`, `conductor_coat.gd` |
| Materiales mojados | `assets/shaders/world/con_flesh`, `con_paper`, `conductor` |
| Billetes | `assets/world/tex/tickets.png` |

## Hasta dónde llega el código

Estos son los puntos flojos, del que más se nota al que menos:

1. **Piel sin pintar.** El color sale de ruido y de manchas por fórmula. Faltan poros, venas, uñas sucias, comisuras y párpados de verdad.
2. **Cara simple.** No hay párpados, orejas ni encías modeladas. La mandíbula gira como una pieza y las mejillas no se estiran.
3. **Abrigo tieso.** Los pliegues son dibujo, no tela simulada. En la captura y al correr se nota.
4. **Pelo en tiras planas.** De perfil se ven los cantos.
5. **Hombros y codos.** Los pesos son automáticos: con los brazos muy arriba, la esclavina atraviesa la manga.
6. **Rodillas en el suelo.** Arrodillado, el faldón entra unos centímetros en el tatami.

## El encargo, por orden

| Paso | Qué hacer | Hecho cuando |
|---|---|---|
| 1 | Importar `conductor.glb` en Blender. Entra con esqueleto y pesos | Se ven los 88 huesos y la pose de reposo, brazos caídos |
| 2 | Esculpir cabeza y cuello sobre lo que hay: párpados caídos, encías, comisuras rotas hasta casi la oreja, tendones, piel levantada junto a los billetes | De frente, a 40 cm, no se ve ninguna forma de fórmula |
| 3 | Retopología: cabeza 25.000, manos 12.000 cada una, cuerpo 60.000. Total por debajo de 150.000 | Se dobla bien en las poses extremas (`hold`, `peer`, `run0`) |
| 4 | Pintar texturas: color, normal, rugosidad y oclusión. Cabeza y manos a 4K, cuerpo a 2K | Con luz rasante se leen poros y venas |
| 5 | Añadir formas de cara: `mouth_open`, `mouth_grin`, `blink`, `cheek_suck`, `brow_down` | La mejilla se estira y se rompe al abrir la boca |
| 6 | Simular el abrigo mojado en 4 posturas y hornear los pliegues. El faldón conserva sus 8 cadenas de huesos | Cae pesado y no atraviesa las piernas |
| 7 | Pelo en tarjetas con transparencia | No se ven cantos de perfil |
| 8 | Repintar pesos en hombros, codos, muñecas y cuello | `hold` y `salute` sin pellizcos |
| 9 | Animaciones propias, si hacen falta: andar arrastrando la pierna, girarse, sacarte del escondite | Mejoran lo que hay; si no, se quedan las poses |

Los pasos 2 y 4 dan casi todo el miedo. Si solo hay tiempo para dos, son esos.

## Lo que no se puede romper

- **La forma de las manos.** Dedos largos, uñas y proporción están aprobados: se pintan, no se vuelven a esculpir.
- **Nombres y jerarquía de los 88 huesos.** El juego los busca por nombre.
- **Reposo:** mira a −Z, brazos caídos, metros, sin giros en los huesos. Las poses son giros sobre ese reposo.
- **Mallas:** `body`, `lamp_mesh` (farol, se oculta en espejos y sombras) y `tongue_mesh` (se ve solo con la boca abierta).
- **Parámetros de los shaders:** `dissolve` en todos los materiales, para que se deshaga, y `alert_level` en el abrigo.
- **Las texturas pintadas necesitan UV de verdad.** Ahora `UV` y `UV2.x` guardan la posición en reposo. Al cambiar de UV hay que cambiar también `con_flesh.gdshader`.
- **La luz verde azulada es solo suya.**
- Diseño original. Nada que recuerde a un personaje de otra obra.

## Cómo meterlo en el juego

1. Exporta a `assets/models/revisor/conductor.glb`, fuera de `assets/world/`, que se regenera y lo pisaría.
2. Cambia la constante `MODEL` de `src/stealth/conductor_figure.gd` a esa ruta.
3. Si hay formas de cara, conéctalas en `_apply()`: `mouth_open` con `open`, `brow_down` con `alert`, `blink` cada 6 a 14 segundos. Que casi no parpadee es parte del susto.
4. Ejecuta `test_gameplay_rules.gd`: comprueba los huesos y tres poses.
5. Apunta en `CREDITS.md` cualquier pincel, malla base o textura ajena, con su licencia.

## Comprobación

- [ ] Las tres capturas, con sustos completos y suaves.
- [ ] El armario de Mio, desde dentro y agachado.
- [ ] El hueco del túnel, con él parado a metro y medio.
- [ ] El espejo de la calle y el telescopio.
- [ ] El laberinto con el farolillo encendido y apagado: de lejos debe verse poco.
- [ ] Menos de 1 ms de GPU a 1080p con él en pantalla.

## Texto para el agente

> Lee `AGENTS.md` y `game/07_REVISOR_EN_BLENDER.md`, y mira las imágenes de `game/arte/revisor/`. Usa el servidor MCP de Blender. Importa `assets/world/props/conductor.glb` y haz los pasos 2, 3 y 4 del encargo respetando «Lo que no se puede romper». Enséñame un render de cara, de manos y de cuerpo entero después de cada paso y espera mi visto bueno. No instales complementos sin preguntar.
