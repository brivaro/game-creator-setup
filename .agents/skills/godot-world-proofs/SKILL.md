---
name: godot-world-proofs
description: "Demostrar con cálculo, sin abrir el motor, que un mundo 3D está cerrado y bien apoyado: huecos por los que caer, salidas del mapa, sitios sin vuelta, objetos inalcanzables, esquinas de casas, vallas, hierba o cables en el aire, texturas solapadas que parpadean (z-fighting) en suelos, paredes y carteles, postes que no llegan al suelo, ventanas cortadas por un muro, muebles sin costado, piezas a las que les falta una cara y pasos bloqueados. Usar tras cada cambio de geometría, cuando alguien diga que algo flota, que está a medias, que parpadea, que se cae al vacío o que no puede pasar, y para convertir un fallo visto a ojo en una regla que no vuelva a dejarlo pasar."
---

# Un mundo demostrado, no revisado

Mirar fotos encuentra un fallo. Un validador encuentra todos los del mismo tipo y los que vendrán. Aquí cada defecto se mide, se corrige en el generador y queda vigilado.

## Empieza por aquí

```bash
node tools/world/build.mjs --fast
node tools/world/prove.mjs --photos        # todas las pruebas, un sí o un no por cada una, y una foto de cada clase de aviso
```

`prove.mjs` lanza por tandas todo lo de la tabla, más los guiones, los textos, el audio y una campaña entera. Con `--photos` deja en `build/shots/avisos/_hoja.jpg` cada aviso **visto desde donde lo vería el jugador**: una sola imagen basta para separar lo que importa. `--only=support,carpentry` repite solo esas.

El ciclo entero para cada aviso son tres órdenes:

```bash
node tools/world/carpentry.mjs --all | node tools/world/preview/spots.mjs     # 1. verlo
node tools/world/who.mjs 451.6 4.9 -317.7 0.3                                 # 2. qué línea de código lo crea
node tools/world/prove.mjs --only=carpentry                                   # 3. comprobar que se ha ido de todo el mapa
```

Corrige la función que lo crea, no el sitio: 111 caras que faltaban salían de unas veinte funciones.

## Qué responde a cada pregunta

| Pregunta | Orden | Tiempo |
|---|---|---|
| ¿Se cae alguien, se sale o se queda encerrado? ¿Se alcanza todo? | `node tools/world/flood.mjs [desde] [hasta]` | 2 a 5 s |
| ¿Hay algo en el aire: esquinas, postes, hierba, cables, piezas sueltas? | `node tools/world/support.mjs [zona]` | 1 a 15 s |
| ¿Hay algo a medias: un poste colgando, una ventana cortada por un muro, un mueble sin costado, una cara que falta? | `node tools/world/carpentry.mjs [zona] [--all]` | 15 a 60 s |
| ¿Parpadea algo: dos texturas en el mismo plano, en suelo, pared, techo o cartel? | `node tools/world/flicker.mjs [zona\|pieza]` | 2 a 17 s |
| ¿Falta suelo, está cerrado el paso, asoma el terreno, hay vértices que no son números? | `node tools/world/check.mjs` | 4 s |
| ¿Cuánto cuesta dibujarlo desde cada sitio? | `node tools/world/cost.mjs 40` | 8 s |
| ¿Se anda por los interiores, llega la mano, flota un objeto? | `node tools/world/reach.mjs [objeto]` | 3 s |
| ¿Qué piezas hay en este punto? | `node tools/world/what.mjs zona x y z radio [material]` | 1 s |
| ¿Qué línea de código crea lo que hay aquí? | `node tools/world/who.mjs x y z [radio] [material]` | 2 s |
| ¿Cómo se ve cada aviso desde los ojos del jugador? | `<validador> --all \| node tools/world/preview/spots.mjs [filtro] [máximo]` | 10 s |
| ¿Cómo queda en planta? | `node tools/world/plan.mjs x0 z0 x1 z1 s0 s1 salida.png` | 2 s |

Cada aviso da coordenada, metros del recorrido y material. Con la coordenada, `what.mjs` dice la pieza y `who.mjs`, la línea que la crea.

## Cómo calcula cada uno

- **Inundación (`flood`).** Parte del recorrido y avanza en casillas de 25 cm con la cápsula del jugador, sus escalones y las colisiones reales, con las puertas abiertas. Lo que pisa sin suelo es un vacío; lo que baja más de 1,2 m, una caída. Después deshace el camino: lo que no puede volver es una trampa. Con las casillas válidas lanza el rayo de la mano a cada objeto.
- **Apoyo (`support` y `seat`).** Une triángulos que comparten vértices en piezas. Mide el hueco bajo la base de cada una. Si una parte toca y otra no, la esquina está en el aire. Con los contactos entre piezas forma conjuntos: el que no acaba en el suelo, flota.
- **Carpintería (`carpentry`).** Cuatro preguntas que se hace cualquiera al mirar una casa:
  1. *Postes.* Una pieza esbelta y vertical que no toca nada por abajo ni por los lados cuelga, mida lo que mida el hueco.
  2. *Huecos.* `Kit.wall()` y las ventanas apuntan dónde está cada hueco (`k.holes`). Se barre de jamba a jamba a tres distancias del muro: lo que corta a todas las alturas a la vez es un tabique o un poste atravesado.
  3. *Muebles.* Una tapa a la altura de una mesa, con el frente cerrado y el fondo cerrado o contra la pared, tiene que llevar también cerrados los costados que se ven.
  4. *Caras que faltan.* Desde cada sitio que se pisa (salen de `flood`) se mira en 320 direcciones. Si lo primero que se encuentra es el revés de una cara, ahí se ve el interior de la pieza o lo que haya detrás.
- **Parpadeo (`flicker`).** Con la misma profundidad, la tarjeta pinta una cara u otra en cada píxel y cada fotograma. Una foto fija no lo enseña con seguridad; la geometría, sí. Agrupa los triángulos del mundo montado por plano, recorta uno contra otro y suma el área que comparten a menos de 1,2 mm. Descarta lo que se pinta igual, las caras opuestas (solo se dibuja una) y lo que otra pieza tapa, lanzando rayos desde el sitio. Mira cualquier orientación, también dentro de cada pieza suelta.

`planes.mjs` separa solo lo que comparte plano: la pieza menor crece 4 mm por esa cara, cantos incluidos, y repite hasta que nada coincide. `seat.mjs` arregla lo que se puede deducir del apoyo: alarga hasta el terreno las bases que cuelgan, baja los conjuntos pequeños que casi tocan y asienta cada mata sobre la malla real del terreno, no sobre la fórmula. Los dos corren al generar y guardan el resultado en `build/seat/`.

## De un fallo visto a una regla

1. Reproduce el caso con una coordenada.
2. Pregunta qué lo define con números: un hueco, un ángulo, una distancia, un contacto.
3. Escribe la comprobación más barata que lo encuentre y pásala por todo el mapa.
4. Quita los falsos avisos afinando la definición, no con una lista de excepciones.
5. Corrige en la pieza del generador que lo crea. Un arreglo en `K.house` vale para cuarenta casas.
6. **Hazla fallar a propósito** una vez y deja la regla en su validador. `support.mjs --raw` y `flicker.mjs --raw` enseñan el mundo antes de corregirlo: tienen que fallar.

## Trampas del propio validador

- **Lo que el visor perdona, el motor no.** Un vértice con NaN no se ve en WebGL, y en Godot puede hacer desaparecer la malla entera. `check.mjs` los busca en los modelos generados y `who.mjs --nan` dice qué línea los crea. Suelen salir de una lista más corta que otra o de un objeto sin un dato.
- **Genera dos veces y compara las huellas.** Si el mismo código da ficheros distintos, hay algo sin definir debajo.
- **Un límite puesto a ojo esconde los fallos grandes.** La regla de los postes solo miraba huecos de menos de 70 cm: uno de un metro pasaba por bueno. Un fallo mayor tiene que avisar más, no menos.
- **Una hoja de fotos pequeñas no cierra un caso.** Se cierra con la comprobación en verde y una foto de cerca del sitio.
- **Prueba la misma pieza girada.** Una comprobación de caras pasaba por alto las separadas menos de un milímetro cuando el plano estaba alineado con los ejes, y las veía giradas 20°.
- **Que mida lo que se ve, no lo que se escribió.** Se comprueba el mundo ya asentado y colocado, no la fórmula.
- **Un recorrido partido en tramos da falsos avisos** en los bordes: antes de dar algo por inalcanzable, se repite solo con lo que lo rodea.
- **Un validador que nunca ha fallado no demuestra nada.**

## Al construir

- Une dos límites con algo visible: `joint()` en `regions.mjs`.
- Los tendidos, con `K.poleLine()`: crucetas a escuadra y cables de aislador a aislador.
- Lo que se apoya baja unos centímetros dentro de lo que lo sostiene. Dos caras a la misma altura parpadean; un objeto a 3 cm flota.
- Lo que se ve por dos lados necesita dos caras: `lathe(…, { both: true })` en pantallas y tinajas, `sweep(…, { ends: true })` en tapias, `rim()` en el canto de un tejadillo.
- Un poste se mide desde el suelo que tiene debajo, no desde el piso de la casa.
- Antes de abrir una ventana, mira qué tabiques llegan a ese muro.
- Un interior nuevo lleva su línea `walk()` en `reach.mjs`.

## Lo que no demuestran

Que sea bonito, que dé miedo ni cómo se siente. Tampoco las colisiones en movimiento de Jolt. Para eso, `godot-seamless-world` (fotos), `godot-engineless-tests` (campaña simulada) y Godot.
