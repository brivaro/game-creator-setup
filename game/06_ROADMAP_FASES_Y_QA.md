# 06 — Estado y hoja de ruta

## Por dónde vamos

**El juego está completo de principio a fin**: ocho capítulos, una noche obligatoria, seis zonas a las que se puede entrar o no, cinco objetos perdidos y cuatro finales. Está construido y comprobado en un Mac sin Godot. **Lo que falta es verlo en el motor, medirlo, escucharlo y ponerlo delante de gente.**

- **Cerrado**: comprobado, con la prueba que lo vigila. No hace falta volver a revisarlo.
- **Falta Godot**: funciona con los guiones reales ejecutados en Node y en las fotos del visor. Solo queda verlo en el motor.
- **Pendiente**: no está hecho.

Para probarlo a mano, con las soluciones: [09 · Qué probar](09_QUE_PROBAR.md). Para saber qué hay en cada rincón: [08 · Guía completa](08_GUIA_COMPLETA.md).

### Siguiente paso, en este orden

1. **En el PC con Godot**: desempaquetar, importar, pasar las pruebas y jugar una partida entera (bloque 1). Con F3, la tecla **9** apunta cada fallo en `build/fallos/`.
2. **Medir el rendimiento** y bajar lo que haga falta (bloque 2). Es lo único que puede obligar a recortar.
3. **Escuchar con cascos** y ajustar volúmenes (bloque 3).
4. **Cinco personas sin ayuda** (bloque 4). De ahí sale lo que de verdad hay que cambiar.
5. Capturas del juego real, demo, tráiler y ficha (bloque 5).

## Lo hecho

| Clave | Qué | Estado | Cómo se comprueba |
|---|---|---|---|
| BAN | Banco sin motor: pruebas y campaña completa con los guiones reales | Cerrado | `tools/gdsim/run.mjs`, `campaign.mjs` |
| INU | Mapa cerrado: sin vacíos, caídas, trampas, fugas ni objetos inalcanzables | Cerrado | `flood.mjs`, `reach.mjs` |
| APO | Nada en el aire: esquinas, postes, cables, hierba, árboles, objetos sueltos | Cerrado | `support.mjs` |
| CAR | Cosas a medias: postes que cuelgan, ventanas cortadas por un muro, muebles sin costado, piezas a las que les falta una cara | Cerrado | `carpentry.mjs`, desde cada sitio que se pisa |
| JUS | Tras atraparte en el túnel reaparecía a ocho metros y despierto, y en cuesta se quedaba yendo y viniendo sin perseguirte | Cerrado | Suite de reglas; campañas con semillas 5, 7, 12, 21 y 1742 en dificultad 1 y 2 |
| NUM | Vértices que no son números: no se ven aquí y en Godot pueden borrar un trozo de malla. Había en cinco zonas | Cerrado | `check.mjs`, `who.mjs --nan` |
| PAR | Texturas solapadas que parpadean, en cualquier orientación | Cerrado | `flicker.mjs`. `planes.mjs` las separa al construir |
| REC2 | El recuerdo inalcanzable que impedía el tercer final | Cerrado | Campaña `--end=ask` |
| TEX | Muros invisibles que paraban la vista, la mano y las piedras | Cerrado | Capa propia (`Tuning.LIMIT_LAYER`) |
| GUIA | Guía completa y lista de qué probar | Cerrado | `guide.mjs --write` la rehace desde el mundo |
| HER | Herramientas y skills propias documentadas. Una sola orden lo prueba todo y fotografía cada aviso | Cerrado | `prove.mjs --photos`, `AGENTS.md`, `.agents/skills/` |
| PAQ | Paso al otro PC sin perder nada, con el mundo y las imágenes regenerados | Cerrado | `pack_project.py`, ida y vuelta comparada fichero a fichero |
| PER | Los cinco viajeros: objetos que se devuelven y le sueltan el abrigo | Falta Godot | Campaña `--end=home` |
| NOC | Noqueo en los arrozales y noche en la casona, con siete años | Falta Godot | Campaña, `cine` en el visor |
| BAJ | Pasarela bajo el puente y cuarto del guarda | Falta Godot | Campaña `--under` |
| LON | Lonja, chubasqueros y cámara de hielo | Falta Godot | Campaña `--market` |
| ESC | Sala de música y patio | Falta Godot | Campaña `--school` |
| CAL | Callejón detrás de la calle, con él andando a tu altura | Falta Godot | Campaña `--back` |
| DEP | Depósito del túnel, relojes y cuarto final | Falta Godot | Campaña `--end=home` |
| ESP | Espantapájaros junto a la cuerda, con la cara a la vista, que se arriman | Falta Godot | Cálculo de visibilidad y campaña |
| REV | Revisor vivo: abrigo con inercia, pies clavados, carrera a cuatro patas, cuatro capturas | Falta Godot | `motion.mjs --check` a 30, 60 y 144 pasos por segundo |
| MAN | Recuerdo de la mano: brazos enteros y la mano que sube de lo negro | Falta Godot | Fotos en 4:3, 16:9 y 21:9 |
| CPO | Tu cuerpo: sin hueco al mirar abajo; figura entera en el modo foto, de pie y en cuclillas | Falta Godot | Prueba de reglas y fotos por los cuatro lados |
| GEN | Mio, viajeros y gata con párpados, respiración y mirada | Falta Godot | Suite de reglas y fotos a 70 cm |
| BOL | Objetos en su propio botón (`I`), fuera de la pausa | Falta Godot | Suite de interfaz |
| AJU | Ajustes de vídeo, calidades, teclas reasignables | Falta Godot | Suite de interfaz |
| SON2 | Diálogos sin repetir ni llegar tarde; lluvia que gotea; música que calla | Falta Godot | `campaign.mjs --voices`, `check_audio.mjs` |
| ARM | Puertas de tablas en los armarios de Mio, la casona y el baño. Él las abre y alarga la mano; quieto, se va. Pasa también en los escondites sin puerta | Falta Godot | Suite de reglas (falla si se quita la regla), campaña, `night.mjs armario` |
| MES | La mesa puesta: se lleva tu vela y hay que volver a la calle, de noche, con todo el pueblo de paja cenando | Falta Godot | Campaña: sin vela ni enciende ni abre, se callan, pasa a un metro y se va. `night.mjs mesa` |
| HOR | Volver atrás adelantaba la hora | Cerrado | Suite de reglas |
| F3 | Panel de pruebas: 36 sitios, bici, vuelo, trucos, escenas, finales, Revisor y apuntar fallos con foto | Falta Godot | `tools/gdsim/debug.mjs`, que pulsa todo; está en `prove.mjs` |
| RLV | Relieve por paralaje en adoquín, muros de piedra, balasto y grava, en calidad alta y ultra | Falta Godot | Fotos con y sin él en el visor. Falta medir lo que cuesta |
| IMG | Imágenes de la tienda con las zonas nuevas y portada nueva | Cerrado como borrador | `gallery.mjs`. Las definitivas se hacen en Godot |

## 1. Verlo en Godot

Comandos en [01 · Arquitectura](01_ARQUITECTURA_Y_STACK.md). Importar, compilar guiones y shaders, pasar las tres suites y **jugar [09](09_QUE_PROBAR.md) entero dos veces**: una con teclado en normal y otra con mando en tranquilo. Lo que solo el motor puede decir:

- [ ] **Físicas**: nadie se engancha en bordillos, puertas ni escaleras; la bici sube y baja bien; la pelota se para.
- [ ] **El golpe y la noche**: la caída, los pies de lado y el despertar entre párpados no marean y se entienden.
- [ ] **Él**: el abrigo no atraviesa las piernas al correr, y la carrera a cuatro patas da miedo y no risa.
- [ ] **Las cuatro capturas**, con sustos normales y suaves. Ninguna desde lejos ni a través de un mueble.
- [ ] **Luz**: interiores de noche ni negros ni grises. El visor es más claro que el motor.
- [ ] **Modo foto** de pie, en cuclillas, en la bici y con siete años. En el susto del espejo, la foto también le enseña a él a tu espalda.
- [ ] **Guardar y seguir** en los 14 puntos, cerrando el juego entre medias.
- [ ] **Diez reinicios seguidos** sin que crezcan nodos ni memoria.

### Defectos de las 58 capturas del autor

Las capturas están en [refs/06_qa](refs/06_qa/) (con Git LFS). Las que tienen una regla que las vigila están cerradas. Las demás se ven bien en el visor, pero **una foto no cierra un caso**: falta verlas jugando. Si una partida vuelve a enseñar alguno, se reabre aquí con metros y captura, y se busca la regla que lo habría cazado.

| Clave | Capturas | Qué era | Qué mirar en Godot |
|---|---|---|---|
| TEL | C14 C15 | El telescopio se tapaba y dejaba la cámara suelta | Mirar dos veces seguidas, con mando |
| PAS | A17 A23 A25 A28 B08 | Juntas del suelo, bordillos, cimientos | Cruzar en diagonal y en bici |
| CER | A10–A15 A27 C07 C08 C11 C12 | Postes y cuerdas en el aire o bajo el agua, cortes de la cerca | Nada: lo vigilan `support` y `flood` |
| VOZ | B07 | Título encima de la carta, frases repetidas | Saltar la introducción y abrir la carta deprisa |
| GAT | | La gata atravesaba paredes y se quedaba sin ruta | Seguirla hasta el pueblo |
| TRE | A01 A02 A05 B03 B06 C01 C06 | Cielo por las juntas del tren y de los aleros, postes de la entrada en el aire | Girar la cámara dentro del vagón. Lo demás lo vigila `carpentry` |
| EST | A07 C02 C03 C05 | Ventana cortada por el tabique, mostrador sin costados, maceta pegada a la mesa del sello | Nada: lo vigila `carpentry` |
| VIA | A09 A24 C04 C13 | Señales de espaldas, discos vacíos, luces del cruce | Las luces siguen a la campana, de noche también |
| CAS | A08 A16 A18–A21 A31 | Cubierta de paja, barca con el casco del revés, listones y cuadros cruzados, ventilador | Nada: lo vigila `carpentry` |
| BAR | A29 A30 A32 C09 C10 | Cables sueltos, cabina empotrada, macetas y hojas | Nada: lo vigilan `support` y `flicker` |
| AGU | A22 A26 A33 | Ondas en el techo, pelota dentro del escalón, vapor en bandas | El vapor del baño y la pelota, que baja con física calculada contra cada peldaño |
| CUE | A03 A34 B01 B02 B04 B05 | Ropa, reflejos y manos sin origen | Mirar abajo andando, sentado y en bici |
| INV | A06 A35 | Llave y ceras | Girarlas con el mando |
| MAT | A04 | Paso de hierba a grava | Ver la ficha MAT del bloque 2 |

## 2. Que vaya fluido · lo más arriesgado

**Objetivo:** 16,6 ms a 1080p en calidad media en un PC medio. **La última medida en el motor no llegaba**: entre 24 y 36 ms en una RTX 4060 portátil, antes de las calidades, los niveles de detalle y la poda de caras ocultas.

Coste calculado desde 140 puntos del camino con `cost.mjs 40`, en calidad alta:

| | Triángulos, media | Triángulos, p95 | Llamadas, media | Llamadas, p95 |
|---|---:|---:|---:|---:|
| Antes de esta ampliación | 5,06 M | 8,94 M | 1603 | — |
| Ahora | 2,88 M | 4,76 M | 1901 | 3005 |

Hay casi la mitad de triángulos con bastante más juego dentro. Las llamadas han subido algo: cada trozo de zona da ya su sombra con una sola malla (`chunks.mjs`), que ha quitado un tercio. En calidad media son 1610 de media.

1. Ejecutar `src/tests/benchmark.gd` en las tres calidades. Da media, p95, CPU y GPU por punto del camino.
2. Si manda la **CPU**: trozos de zona más grandes para lo que mide menos de 1,2 m, que los trastos pequeños dejen de dar sombra a partir de 20 m, y una cascada de sombra menos en media.
3. Si manda la **GPU**: distancia de sombras, hierba, árboles cercanos y resolución interna, en ese orden.
4. El primer minuto no puede dar tirones por compilar shaders.
5. **MAT** · La grava del terreno usa la normal de la tierra. Probar `pebbles_normal.png` en `terrain.gdshader` y en el visor.

## 3. Sonido y música

**Dirección: el silencio es lo normal y la música es la excepción.** En un juego de miedo manda la atmósfera: insectos, viento, madera, agua, y de pronto nada. Está hecho así:

- Cada pieza **suena una vez y se calla entre uno y tres minutos y medio** (`Tuning.MUSIC_REST`). Sonaba en bucle en tres cuartas partes del camino.
- Cuando él anda cerca, las cigarras y la música **callan antes** de que se le oiga. El aviso es el hueco.
- El **depósito no tiene música**, solo relojes. Al quedar a salvo tras una persecución la música baja, no corta.
- Toda es original y hecha por código, sin nada de terceros.

Falta:

- [ ] Escuchar una partida entera con cascos y otra con altavoces. Apuntar dónde **sobra** música antes que dónde falta.
- [ ] Probar sin música la escuela, el baño y la casa de Mio. Si dan más miedo, se quitan.
- [ ] Cambiar por grabaciones CC0 lo que más se nota sintetizado: cigarras, mar, tren y pasos (prioridades en [04](04_ASSETS_ANIMACION_Y_AUDIO.md)).
- [ ] Un piano mejor para las piezas que se quedan. Los MIDI ya están.
- [ ] Voces: la megafonía y él son las que más ganan. Después Mio y la niñez. La hoja de grabación está lista.

## 4. Que dé miedo, enganche y no parezca un pasillo

### Cuánto hay de lineal

**Mejor, pero sigue siendo un viaje con principio y final.** La columna es lineal a propósito: la hora avanza con los metros y eso sostiene la historia. Lo que ha cambiado es que ya no es lo único:

- **Seis sitios que se pueden ver o no**: bajo el puente, lonja, sala de música y patio, callejón, rincones del laberinto y depósito. Cada uno con peligro, secreto y recompensa propios.
- **Recados que cruzan el mapa**: cinco objetos de cinco personas, que se encuentran en un sitio y se devuelven en otro, en el orden que se quiera. Cambian cómo te persigue él.
- **Cuatro finales**, y uno solo sale si has ido a todas partes.
- **La mesa puesta** obliga a desandar cien metros de noche, sin luz, por una calle que ya no es la misma.
- **La noche de la cosecha** rompe la línea: te quita el control, el cuerpo y la hora, y te suelta en un sitio cerrado que se resuelve explorando.
- Claves, pistas, apariciones y escondites cambian entre partidas.

Lo que más ayudaría ahora, por orden:

| Idea | Por qué | Esfuerzo |
|---|---|---|
| Otra vuelta atrás, esta voluntaria: la escuela de noche, con una luz en la ventana que se ve desde la calle | Ya hay una obligatoria. Una elegida da más miedo | Medio |
| Orden libre en dos pistas del pueblo | Dos caminos abiertos a la vez | Bajo |
| Atajo del callejón a la casona, abierto desde dentro | Une dos zonas y da sensación de plano | Medio |
| Un encuentro que dependa de lo que hayas hecho (luz dejada, teléfono cogido) | Que las decisiones se noten | Medio |
| Segunda visita suya, en la escuela, solo al repetir | Que quien repite no se fíe | Medio |

### Terror: lo que queda por probar

- [ ] **Primer viaje**: soleado en la primera partida. En las siguientes, tren de noche con algo que corre por fuera a la misma velocidad.
- [ ] **Sentarse** en bancos y sillas. Una sola vez, al levantarse, él estaba sentado al lado.
- [ ] Más espejos que te devuelvan bien, y solo uno que mienta.
- [ ] Vecinos de fondo que se marchan en el capítulo 3: ver irse al pueblo da más soledad que encontrarlo vacío.
- [ ] Ajustar velocidad, vista y oído: tiene que cogerte a veces y nunca parecer injusto. El laberinto en difícil es lo primero que mirar: el robot, que lo cruza con luz y sin esconderse, cae entre 4 y 7 veces.
- [ ] Que lo de la mano dure lo justo: unos diez segundos sin poder moverte. Si aburre a la segunda, se acorta (`CLOSE_CALL_*`).

### Pruebas con gente

Cinco personas **sin ayudar**. Apuntar dónde se paran, dónde corren, qué tocan que no responde y qué cuentan al final. Corregir y repetir con otras cinco. Preguntar qué temían, qué les sorprendió, por qué murieron y cuándo miraron el reloj.

**Hecho cuando:** ocho de diez terminan, seis cuentan la historia con sus palabras y nadie dice «no sabía adónde ir».

## 5. Que lo compren y que lo jueguen en directo

**Lo que lo vende.** Un sitio precioso a pleno sol donde algo va mal. Casi todo el terror en primera persona es un pasillo oscuro: este empieza en un tren con el mar en la ventana. La imagen es él contra la luna de la cosecha, con los espantapájaros mirando.

**Para streamers**

| Qué | Cómo está |
|---|---|
| Sustos que se recortan en diez segundos: la mano del túnel, el golpe, el abrigo de más, el espejo, las capturas | Hecho |
| Reglas que el chat puede gritar: «¡apaga la luz!», «¡no mires atrás!», «¡ha vuelto a moverse!» | Hecho |
| Entra en una emisión: entre 75 y 100 minutos, calculados | Hecho, falta cronometrar |
| Sin reclamaciones de derechos: música y sonidos propios | Hecho. Decirlo en la ficha |
| Motivo para repetir: claves distintas, sitios opcionales, cuatro finales | Hecho |
| Un secreto que comentar: el cuarto final no se anuncia | Hecho |
| Capturas bonitas: modo foto con filtros, y él puede salir detrás | Hecho |
| Nada personal en pantalla: la foto enseña su ruta sin el nombre de la cuenta. Subtítulos en cuatro tamaños | Hecho |
| Página final con recuerdos, objetos devueltos, tiempo y veces que te alcanzó, para compartirla | Hecho, falta verla en Godot |
| Lista de 50 canales de terror pequeños y medianos, con clave y una frase para cada uno | Pendiente, un mes antes de la demo |

**Tienda.** Material y textos en [steam/README.md](steam/README.md).

- [ ] Repetir en Godot las capturas de `steam/screenshots` desde los mismos sitios. Steam pide imágenes del juego real.
- [ ] Título sobre la portada, por alguien que sepa de letra.
- [ ] **Demo hasta el puente**, con el tren hundiéndose en el mar: una media hora larga, con la noche dentro.
- [ ] Tráiler de 45 segundos: sol en el vagón → arrozal → se han girado → golpe → pies en el asfalto → clic, clic → «Su billete, por favor».
- [ ] Ficha pública meses antes y festival con la demo ya probada.
- [ ] Doce logros: lista e iconos hechos en [steam/logros.md](steam/logros.md). Falta la cuenta y un complemento, que se decide antes de instalar.
- [ ] Probar en Steam Deck y en un segundo PC con perfil limpio.

**Cuentas con los pies en el suelo.** Con 10.000 deseados a 7 $, la primera semana ronda las 1.500 copias y unos 5.000 $ limpios. El primer año suele multiplicarlo por tres o por cinco. Ayudar a una entrada es posible si la ficha junta muchos deseados; pagar una casa con un primer juego es muy raro. Lo que está en nuestra mano: una imagen que pare el dedo, una demo que se termine y meses de ficha abierta. *(Cálculo orientativo con los datos de `docs/09`.)*

## 6. Vídeos de referencia que irá añadiendo el autor

Sirven para mejorar zonas y para crear otras nuevas. Con cada uno:

1. Guardarlo en `game/videos/` y añadir su fila en [refs/REFERENCIAS.md](refs/REFERENCIAS.md): qué minuto interesa y por qué.
2. Apuntar aquí a qué zona afecta, o si pide una nueva.
3. Sacar del vídeo tres o cuatro cosas concretas (una forma, una luz, un sonido, una costumbre). Se construyen con código, sin copiar ningún sitio, marca ni persona real.
4. Zona nueva: una copia propia con la skill `parallel-zone-work`, y dentro solo si cuenta algo de los viajeros, de Mio o de él.

| Vídeo | Zona | Qué se toma | Estado |
|---|---|---|---|
| *(se irá rellenando)* | | | |

## 7. Más adelante

| Mejora | Por qué | Esfuerzo |
|---|---|---|
| Él, esculpido y pintado en Blender ([07](07_REVISOR_EN_BLENDER.md)) | Es la cara del juego. De frente y a 40 cm no puede notarse que lo hizo un programa | Alto |
| **Una cinemática del Revisor, en vida**: 1961, proyectada en el depósito con una película vieja. Medio minuto, sin cortar el control, antes del tercer y cuarto final | Hoy se sabe quién fue por notas. Verle la cara antes de ser él es lo que puede hacer que dé pena además de miedo. Después de las pruebas con gente, no antes | Medio |
| Desgaste de cantos, manchas y humedad en paredes, horneados en el color de los vértices | Es lo que más quita la sensación de plano y no cuesta nada al dibujar | Medio |
| Un segundo detalle fino de cerca en madera y estuco (`detail_normal`) y calcas: carteles rotos, goterones, musgo | A un metro las paredes lisas se notan | Medio |
| Relieve por paralaje en corteza, si el del suelo sale barato en la medida | Solo donde se mira de cerca; en la madera no aporta | Bajo |
| Vegetación y agua de cerca: juncos, lotos, orilla con espuma | Lo más visto de día | Medio |
| Un hablante nativo por idioma | Nadie ha revisado las traducciones | Medio |
| Voces en español e inglés | La hoja está lista | Alto |

### Traducciones que debe mirar un nativo

- **Japonés:** el trato a la tía (澪ちゃん o 澪) y la lectura de 海島, que conviene rotular como うみしま.
- **Chino y coreano:** han elegido tía materna (小姨, 이모). En coreano, 풍경 significa también «paisaje».
- **Alemán y portugués:** la onomatopeya del picabilletes y «granizado».
- **Francés e italiano:** los juegos con *poinçonner* y *obliterare* en la megafonía.
- **Megafonía y Revisor, en todas:** tienen que sonar a aviso de estación, muy correctos y sin emoción (`vo.*.pa*`, `vo.ch6.visit_*`, `note.seat.body`).
- **Todas:** `chapter.3.title`, `clue.count_*`, los textos de la noche (`vo.night.*`) y los finales.

## Comprobación final antes de publicar

- [ ] Partida completa por cada uno de los cuatro finales, en español y en inglés.
- [ ] Una vuelta de 360° por zona sin parpadeos.
- [ ] Teclado y mando; 16:9, 16:10 y 21:9.
- [ ] 16,6 ms en calidad media en los puntos de `benchmark.gd`.
- [ ] Versión exportada en una carpeta limpia y en otro equipo.
- [ ] `CREDITS.md` y declaración de IA al día.

## Para el siguiente agente

Lee `AGENTS.md` y carga la skill `router`. Este documento es el encargo: empieza por «Siguiente paso». Mide antes de tocar, arregla en la pieza que crea el defecto, busca el mismo defecto en las demás zonas y deja la comprobación que lo habría cazado. Conserva los cuatro finales, la accesibilidad, la luz fría solo para él y los permisos del proyecto. Al cerrar algo, márcalo aquí con cómo se ha comprobado. Solo da por verificado lo que hayas ejecutado.
