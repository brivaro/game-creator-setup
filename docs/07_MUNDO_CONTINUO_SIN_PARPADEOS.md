# 07 — Mundo continuo, sin parpadeos y comprobable

Cómo construir con IA un mundo 3D que no parpadea, no salta de una zona a otra y se puede revisar sin abrir el motor. Los ejemplos son de Godot 4.8; las ideas valen para cualquier motor.

La skill `godot-seamless-world` resume estas reglas para el agente. Este documento explica el porqué.

---

## 7.1. Por qué parpadea una escena

«Las texturas parpadean» describe cinco problemas distintos. Pedir «arregla el parpadeo» lleva a tocar valores al azar; nombrar la causa lleva al arreglo.

| Causa | Cómo reconocerla | Por qué pasa | Arreglo |
|---|---|---|---|
| **Caras coplanares** (*z-fighting*) | Dos dibujos se alternan en la misma superficie al girar la cámara | Dos polígonos ocupan el mismo plano y el motor elige uno distinto por píxel | Una sola superficie por sitio: recorta, hunde el terreno bajo lo construido o borra la cara tapada |
| **Texturas sin mipmaps** | Grano que hierve a media distancia y se calma de cerca | Cada píxel lejano elige un punto al azar de una textura enorme | Mipmaps y compresión de VRAM en la importación, más anisotropía |
| **Detalle más fino que el píxel** | Líneas que bailan en tejas, chapa, rejillas y cables | La geometría o el normal map tiene más detalle del que cabe en pantalla | Apagar el detalle con la distancia y pasarlo a rugosidad; simplificar la pieza lejana |
| **Ruido calculado por píxel** | Agua o hierba que centellea sin parar | El ruido matemático no tiene mipmaps | Hornear el ruido en una textura repetible con mipmaps |
| **Recorte alfa** | Hojas y vallas con el borde nervioso | El recorte decide sí o no en cada píxel | Antialias de alfa, mipmaps que conserven cobertura y copas con normales esféricas |

**En Godot, atento a esto:** el editor activa los mipmaps solo cuando ve la textura usada en 3D dentro del editor. Si los materiales se crean por código, no lo hace nunca. Se fija a mano en cada `.import`: `mipmaps/generate=true` y `compress/mode=2`.

**No separes las caras un milímetro.** De cerca parece arreglado; de lejos vuelve, y deja costuras.

## 7.2. Un mundo, no una colección de salas

El jugador nota cada corte aunque no sepa nombrarlo: cambia la luz de golpe, desaparece un edificio, el camino termina en un fundido sin motivo.

1. **Todo existe a la vez, en su sitio.** Un plano único en metros. Si desde el puente se ve la isla, es la isla a la que luego se llega.
2. **Una línea de recorrido manda.** Es una polilínea con metros acumulados. De ella salen caminos, terreno llano, luz, sonido, capítulos y puntos de guardado.
3. **El tiempo avanza con los pasos.** La hora del día es una función de los metros recorridos, con mezcla entre puntos. Retroceder retrocede la luz: nunca hay un salto.
4. **Nada aparece a la vista.** Lo que entra, entra por un túnel, una esquina, la niebla o una puerta. Lo que sale, igual. La vegetación se funde con margen, no se enciende.
5. **Las puertas son del mundo.** Una verja, una marea, una barrera de tren. Se abren delante del jugador y por algo que él ha hecho.
6. **El camino se cierra con cosas que se ven.** Valla, agua, seto o talud. Si hay un muro invisible, coincide con algo visible.
7. **El menú es el mundo.** La cámara del título mira el escenario real y «Nueva partida» la lleva hasta los ojos del personaje sin corte.

## 7.3. Caminos y suelos que no parecen de polígono

- Traza los caminos con curvas y remuestrea a pasos cortos. Los tramos rectos unidos en ángulo se notan desde lejos.
- Un cruce es una forma única. Dos cintas superpuestas dejan picos, huecos y caras coplanares. Funde las distancias a cada eje y recorta con el contorno resultante.
- Lo que se pisa de cerca lleva forma: losas con canto y junta, bordillo, piedras sueltas en el borde. Una textura plana no engaña a 1,6 m de altura.
- Elige la textura por lo que se ve a la altura de los ojos, no por su nombre: abre la imagen antes de usarla.
- Rompe el borde entre dos materiales con piedras, matas o tierra. Un borde recto entre hierba y grava delata al generador.

## 7.4. Generar, validar y mirar

Tres herramientas pequeñas valen más que muchas peticiones al modelo:

**Generador.** Un programa que escribe el mundo a partir de datos. Cambiar la curva de un camino recoloca vallas, hierba, postes y luz. Ventaja para trabajar con IA: el modelo edita veinte líneas de datos en vez de mil nodos.

**Validador.** Comprueba en segundos lo que el ojo tarda horas en encontrar. Cada fallo da la coordenada y las piezas:

- superficies de distinto material a menos de unos milímetros;
- suelo bajo cada metro del recorrido, altura libre y paso libre;
- huecos laterales por los que salirse;
- terreno que asoma por encima de un camino;
- caras del revés;
- puzles y laberintos resolubles.

**Visor.** Imágenes del mundo real desde cámaras fijas a la altura de los ojos, en cada hora del día. Puede ser el propio motor o un visor web que ejecute los mismos shaders.

El orden importa: primero validar, después mirar. Mirar cuesta más y se le escapan cosas.

**Prueba el comprobador.** Un validador que siempre dice «bien» no sirve. Mete un fallo a propósito y confirma que lo encuentra. Si avisa de algo que está bien, corrige su medida; no silencies el aviso.

**Repaso del recorrido.** Una captura a la altura de los ojos cada 40 m, con la hora que toca, en una sola lámina. Al lado, un recuento por tramo: objetos que se tocan, voces, animales y materiales distintos. Lo vacío salta a la vista. Reglas que salen de ahí:

- Ningún tramo de más de 60 m con la misma vista. Si el camino es largo, que cambie lo que se ve, no solo lo que se dice.
- Lo que se añade cuenta algo: un puesto sin vendedor dice más que tres árboles.
- Cada zona tiene una imagen que alguien enseñaría en una captura.
- Asegúrate de que el visor pinta también los objetos interactivos; si no, revisas medio juego.

**Un visor propio ahorra más de lo que cuesta.** Una página web que cargue los mismos modelos y shaders deja probar un cambio con una orden y una imagen. Junta varias cámaras en una hoja: mirar nueve sitios cuesta lo mismo que mirar uno. El motor se abre para jugar, no para mirar.

**Cada fallo visto a ojo se convierte en una prueba.** Algo que flota, un cartel lejos de su pared, una puerta por la que no se cabe: todo se puede medir con rayos contra la geometría.

**Las imágenes también se generan.** Un solo guion con las escenas puestas (cámara, luz y personajes) rehace capturas, portadas y referencias en segundos. Así nunca se queda una imagen vieja en la documentación.

## 7.5. Cuando no tienes el motor delante

Se puede avanzar mucho, con un límite claro:

| Se puede comprobar sin motor | Solo se sabe en el motor |
|---|---|
| Sintaxis, tipos, señales y propiedades contra la API oficial de la versión | Que el proyecto importa y arranca |
| Geometría, colisiones estáticas, alcance de los puzles | Cómo se siente andar, girar y esconderse |
| Aspecto de materiales, luz y shaders, de forma aproximada | Rendimiento, tiempos de carga, memoria |
| Textos completos en todos los idiomas | Audio mezclado, volumen y espacio |

La lista de lo que falta por probar se entrega siempre junto al trabajo.

## 7.6. Rendimiento desde el principio

- Une la geometría fija por zona y material: una casa no son ochenta objetos.
- Repite con instancias por celdas de tamaño medio, para que el descarte por cámara funcione.
- La hierba solo existe cerca del recorrido. Más lejos la sustituye el color del terreno.
- Pocas luces con sombra a la vez. Lo que no se mueve lleva la oclusión horneada en los vértices.
- Mide con la cámara mirando hacia donde más se ve, no hacia el suelo.
- Escribe el presupuesto antes de empezar: milisegundos por fotograma, llamadas de dibujo, triángulos y memoria.

## 7.7. Peticiones que funcionan

> *"There is flicker on the platform floor. Do not change bias or offsets. First list every pair of coplanar faces under the camera path with coordinates, then check whether the textures involved have mipmaps. Fix the source geometry or import settings and show the check passing."*

> *"Rebuild this path as one shape: spline centerlines, smooth union at junctions, individually bevelled irregular slabs with open joints, loose pebbles along the edges. Render it from eye height at dusk and at night before you call it done."*

> *"Time of day must be a continuous function of metres walked along the route. List every place where light, fog or sound currently changes on a trigger, and replace each one."*
