# 06 — Estado y hoja de ruta

## Por dónde vamos

**Relevo del 2 de enero de 2027.** Hay cambios locales sin confirmar. La campaña está construida, pero la última simulación completa falló. Empezar por [el bloqueo y las pruebas](#estado-de-las-pruebas). El trabajo de este chat reúne **58 capturas** en [D · inicio, tren y mundo](#serie-d), [E · noche y lluvia](#serie-e) y [F · cruce y puente](#serie-f). Las [28 fotos de referencia](refs/07_photos/) son material aparte, pendiente de revisar. Los PNG numerados siguen el orden de envío. Las fichas con «Relato» proceden de observaciones sin foto específica.

### Estado de las pruebas

**Bloqueo de campaña.** En la última ejecución de `node tools/world/prove.mjs --photos --only=check,audio,scripts,reglas,zonas,campaign`, `build/val/campaign.txt` termina con «5 tramos con avisos». En los tramos 2–5, `tools/gdsim/campaign.mjs:67` salta de capítulo con `_director` nulo en `src/world/main.gd:759` al llamar a `queue_free()`. Revisar primero el arranque del tramo 1 y el primer error de inicialización anterior al salto. No ocultarlo con una guarda. La campaña con semilla 0 y final `give` pasó antes de los últimos cambios en materiales, lluvia y transición. Comprobar qué cambió en el simulador y en el motor por separado. No hay prueba de que el juego real se bloquee ahí.

| Comprobación | Resultado y límite |
|---|---|
| Godot 4.8 sin ventana, física a 60 Hz | `test_harvest.gd`, `test_gameplay_rules.gd` y `test_ui_layout.gd` dieron 0 fallos. `compile_shaders.gd` compiló 27 shaders. Falta verlos con la GPU y medir tiempos. |
| Comprobación estática | `build/val/scripts.txt` dio un aviso por inferencia de `surface` en `suite_harvest.gd`. Se declaró como Array. Repetir `python tools/gdcheck.py build/api/extension_api-4-8.json`. |
| Mundo | Pasaron `check`, `reach`, `flood`, movimiento, panel F3, audio, textos y reglas en las comprobaciones parciales. El caso F05–F06 demuestra que «mapa cerrado» aún no cubre todas las caídas laterales. Falta repetir la batería completa con los cambios locales. |
| GOD · 17 errores comunicados | Sigue abierto. El registro local consultado contenía 18 avisos de interpolación de cámaras y 0 errores. No se pudo vincular esa salida con las 17 entradas del depurador. Capturar las pilas de la partida real antes de agrupar. |

Para repetir, guardar primero los resultados de `build/val/` que interesen, ya que las pruebas los sobrescriben. Usar un perfil de prueba aislado para evitar cambios en los ajustes del jugador. Desde PowerShell en la raíz y con Godot 4.8 en PATH, en una sesión nueva:

```powershell
$env:APPDATA = (New-Item -ItemType Directory -Force -Path build/val/testprofile).FullName
node tools/world/prove.mjs --photos
node tools/gdsim/campaign.mjs build/api/extension_api-4-8.json --part=1 --end=give
node tools/gdsim/campaign.mjs build/api/extension_api-4-8.json --part=2 --end=give
godot --headless --path . --import
foreach ($suite in 'test_harvest','test_gameplay_rules','test_ui_layout','compile_shaders') {
    godot --headless --path . --fixed-fps 60 --script "res://src/tests/$suite.gd"
}
```

En este equipo el ejecutable está en `C:/Users/brian/Downloads/GODOT/Godot_v4.8-stable_win64_console.exe`. Los registros son locales. El código de las pruebas y las fotos permiten repetirlas sin depender de esos registros.

- **Cerrado**: comprobado, con la prueba que lo vigila. No hace falta volver a revisarlo.
- **Falta Godot**: funciona con los guiones reales ejecutados en Node y en las fotos del visor. Solo queda verlo en el motor.
- **Pendiente**: no está hecho.
- **Reabierto** indica que la [serie D](#serie-d) aporta un caso que las pruebas anteriores dejan fuera.

Para probarlo a mano, con las soluciones: [09 · Qué probar](09_QUE_PROBAR.md). Para saber qué hay en cada rincón: [08 · Guía completa](08_GUIA_COMPLETA.md).

### Siguiente paso, en este orden

1. **Reproducir la [serie D](#serie-d)**, ampliar las pruebas y jugar una partida entera en Godot (bloque 1). Con F3, la tecla **9** apunta cada fallo en `build/fallos/`.
2. **Medir el rendimiento** y bajar lo que haga falta (bloque 2). Es lo único que puede obligar a recortar.
3. **Escuchar con cascos** y ajustar volúmenes (bloque 3).
4. **Cinco personas sin ayuda** (bloque 4). De ahí sale lo que de verdad hay que cambiar.
5. Capturas del juego real, demo, tráiler y ficha (bloque 5).

## Lo hecho

| Clave | Qué | Estado | Cómo se comprueba |
|---|---|---|---|
| BAN | Banco sin motor: pruebas y campaña completa con los guiones reales | Cerrado | `tools/gdsim/run.mjs`, `campaign.mjs` |
| GPU | Agotamiento del búfer de parámetros de shader al cargar la vegetación | Cerrado | Arranque en Godot 4.8, Forward+ y Direct3D 12 con 131 072 huecos. `check.mjs` detecta si las celdas con LOD superan la capacidad |
| INU | Mapa cerrado: sin vacíos, caídas, trampas, fugas ni objetos inalcanzables | Cerrado | `flood.mjs`, `reach.mjs` |
| APO | Apoyos de esquinas, postes, cables, vegetación y objetos | Reabierto · FRU y BIC | Ampliar `support.mjs` a los anclajes internos |
| CAR | Postes, ventanas, muebles, piezas incompletas y penetraciones | Reabierto · TRE, BIL, SOM y GRA | Ampliar `carpentry.mjs` a más vistas, modelos e instancias |
| JUS | Tras atraparte en el túnel reaparecía a ocho metros y despierto, y en cuesta se quedaba yendo y viniendo sin perseguirte | Cerrado | Suite de reglas; campañas con semillas 5, 7, 12, 21 y 1742 en dificultad 1 y 2 |
| NUM | Vértices que no son números: no se ven aquí y en Godot pueden borrar un trozo de malla. Había en cinco zonas | Cerrado | `check.mjs`, `who.mjs --nan` |
| PAR | Texturas solapadas que parpadean | Reabierto · PAR | Complementar `flicker.mjs` y `planes.mjs` con pruebas en movimiento |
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
| MAN | Recuerdo de la mano y transición a negro | Pendiente · MAN | [Secuencia del vagón](#inicio-y-tren) en 4:3, 16:9 y 21:9 |
| CPO | Cuerpo en primera persona y modo foto | Pendiente · CPO y FAR | [Barrido de cámara y agarre](#cuerpo-y-bicicleta) |
| GEN | Mio, viajeros y gata con párpados, respiración y mirada | Falta Godot · revisar GAT | Suite de reglas, fotos a 70 cm y [movimiento de la gata](#cuerpo-y-bicicleta) |
| BOL | Objetos en su propio botón (`I`), fuera de la pausa | Falta Godot | Suite de interfaz |
| AJU | Ajustes de vídeo, calidades y teclas reasignables | Pendiente · AJU | [Desborde al abrir Ajustes](#inicio-y-tren) en la suite de interfaz |
| SON2 | Diálogos, lluvia y pausas musicales | Pendiente · TIM, MAR y MUS | `campaign.mjs --voices`, `check_audio.mjs` y [mezcla en partida](#sonido-en-partida) |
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
- [ ] **Suites de Godot sin ventana**. `test_ui_layout.gd` detecta desbordes en Ajustes y agota su tiempo. `test_gameplay_rules.gd` también agota su tiempo en Godot y pasa en la simulación de Node.

### Serie F

**Cruce, acequia y puente.** Las 12 capturas se copiaron sin editar y se verificaron por hash. Solo se investigó el disparador del tren. Las correcciones de esta serie están pendientes. Para las propuestas de juego, probar una interacción completa antes de extenderla al resto del mapa.

| Clave | Evidencia | Trabajo y criterio de cierre |
|---|---|---|
| VÍA · bloqueo | [F01](refs/06_qa/F01.png) [F04](refs/06_qa/F04.png) [F05](refs/06_qa/F05.png) [F06](refs/06_qa/F06.png) | El jugador puede bajar del entablado a las vías y quedar atrapado. Completar la valla de madera y la protección lateral sin cerrar el cruce. Revisar los límites de `tools/world/regions.mjs`, la colisión del paso y los dos lados de cada extremo. Barrer con la cápsula a pie y en bici, perpendicular y en diagonal, con barreras arriba y abajo. Exigir que no se entre al balasto y que siga siendo posible cruzar después del tren. Añadir el caso a `flood.mjs` y repetir en Jolt. |
| PAL | [F02](refs/06_qa/F02.png) | Gata suspendida junto a la caseta. Medir patas contra el suelo real en cada parada y pose. Revisar cubierta fina, apoyo de postes, tablones, vegetación que atraviesa la base y palancas que se cruzan. Comprobar las ocho posiciones de las tres palancas y el acceso a la pista. Vincular con D · GAT. |
| ACE | [F03](refs/06_qa/F03.png) | La acequia termina en seco. Resolver el remate de cauce, agua y barandillas con una salida creíble. Revisar ambos extremos de cada canal y las discontinuidades de D · AGU. |
| VALL | [F01](refs/06_qa/F01.png) [F04](refs/06_qa/F04.png) [F06](refs/06_qa/F06.png) [F07](refs/06_qa/F07.png) [F08](refs/06_qa/F08.png) | Hay postes flotantes, huecos entre valla de vía y acera y una cuña abierta entre calzadas. Medir apoyo, distancia entre extremos y continuidad de malla y colisión en todas las uniones. Ampliar `support.mjs` y `carpentry.mjs` con excepciones explícitas para pasos intencionados. |
| LAT | [F09](refs/06_qa/F09.png) | Mejorar el remate dorado del puente, su perfil, metal envejecido y encuentro con la piedra. Revisar textura estirada y apoyo de cada copia a un metro. |
| MAR4 | [F10](refs/06_qa/F10.png) [F11](refs/06_qa/F11.png) · contexto | **Sí debe pasar un tren por el agua.** `SeaCrossing` en `tools/world/story.mjs` se sitúa en `bl(336, [0, 1.4, 0])`. El evento `sea_crossing` en `src/world/main.gd` crea `MirageTrain` sobre `mirage_track`, a 19 m/s. Es distinto del tren del paso a nivel y del tren final del mar. Registrar entrada al disparador, voces, posición y segundos dentro del encuadre a pie, en bici y tras cargar. Falta averiguar por qué se pierde de vista. |
| PES | [F10](refs/06_qa/F10.png) y [sandía D28](refs/06_qa/D28.png) | Sustituir parte de los clics de Mirar por acciones cotidianas. Probar tensar el sedal, recoger y sacar el pez con la mano, o cortar la sandía y ver las dos mitades. Inventariar interacciones, animar manos y objetos, sincronizar sonido y permitir cancelar y repetir. Alternar calma con algún cambio inquietante sin convertir cada acción en susto. |
| SEÑ | [F11](refs/06_qa/F11.png) [F02](refs/06_qa/F02.png) | Inventariar señales vacías, dar números o referencias del lugar y comprobar anverso, orientación, contraste y lectura desde el camino. Evitar confundirlas con pistas del candado. |
| AVE | [F11](refs/06_qa/F11.png) y relato | Las gaviotas aletean sin llamadas audibles. Añadir llamadas localizadas y espaciadas. Los cuervos sí suenan. Comprobar la distancia entre las patas y la curva del cable en cada posadero, también al aterrizar. |
| PIS | Relato | Revisar pasos en el acero del puente y con lluvia. `src/player/footstep_detector.gd` enumera `metal_estacion` y `agua_somera`. Trazar colisión, superficie, humedad y muestra reproducida. Comprobar los cuatro sonidos de agua y enlazar con el plan de lluvia y D · PIE. |
| ALT | Relato | Valorar subir por la escalera de acero para ver la costa y un suceso al bajar. Probar entrada, salida, límites, líneas de visión y retorno al recorrido antes de abrir el acceso. |
| TEL | [F12](refs/06_qa/F12.png) | Trasladar el telescopio a la otra esquina del mirador orientado a la estación. Mover juntos base, interacción y cámara. Validar visual hacia la estación, moneda, aparición, cancelación, banco y mesa de sellos. |

### Serie E

**Noche de la cosecha · seis [capturas originales](refs/06_qa/) y observaciones de partida.** Prioridad para los bloqueos, las capturas injustas y la huida. Las fotos sitúan los casos. Los tiempos, el sonido y la persecución se prueban en movimiento.

| Clave | Evidencia | Cambio pedido y prueba de cierre | Estado |
|---|---|---|---|
| ESCAL | Relato | El niño se atasca al subir al desván. Probar con la cápsula infantil sobre la colisión importada, centro y ambos lados, en los dos sentidos. Revisar todas las rampas del mundo. | Pendiente |
| ARM | Relato | El Revisor atrapa al jugador con la puerta cerrada. Exigir apertura antes de alcanzar al jugador y permitir que este la cierre mientras lo registran. Al hacerlo, el Revisor retira la mano y se marcha. Probar también en casa de Mio y en el baño. | Pendiente |
| TRAP | [E05](refs/06_qa/E05.png) | Al bajar por la trampilla se ve por debajo del suelo. Seguir la cámara de niño al agacharse y comprobar por ambas caras tablas, cantos, vigas y encuentro con el terreno. Mantener el paso bajo la casa y el susto del ojo. | Pendiente de reproducir el ángulo exacto |
| NIÑ | Relato | La estatura de siete años continúa fuera de la casa hasta la verja. Revisar el tamaño aparente al salir, dedos, mangas, pedales y sillín en la bici grande. Medir ambas uniones de los brazos en recta y curva. Probar desmontar, volver a montar, captura y recarga. Recuperar la altura adulta solo al volver al presente. | Pendiente |
| HUI | Relato | El Revisor aparece de golpe, se planta junto a la bici o pierde al jugador en el desvío de la moneda. Mostrar su salida sin saltos, dejar margen para montar y seguir al jugador por el puente, aunque frene o vuelva. Probar huida directa, vuelta, parada y desvío lento en todas las dificultades, sin cruzar vallas ni acequias. | Pendiente |
| CAN | [E02](refs/06_qa/E02.png) | Cada muesca necesita un clic metálico claro y un movimiento perceptible. Mantener la cifra centrada, instantánea y legible. Probar diez giros por rueda, pulsaciones rápidas, vuelta de 9 a 0 y una sola apertura con la solución de la partida. | Pendiente |
| GOL | Relato | Conservar el arranque y el cierre de párpados. Afinar el golpe, la caída lateral, el rebote, las pisadas y la apertura del ojo. Comparar cámara, contacto con el suelo y transitorios de audio fotograma a fotograma con sustos normales y suaves. | Pendiente |
| REV | Relato | Dar más presencia al Revisor a cuatro patas. Probar primero postura y silueta, y valorar después el tamaño. Corregir manos interiores, coordinación de piernas y vuelo del abrigo, y contacto de la mano al correr cada puerta. Revisar `conductor.mjs`, `conductor_coat.gd` y la [guía de Blender](07_REVISOR_EN_BLENDER.md) sin cambiar huesos. | Pendiente de comparar apoyos, tela y alcance a 30, 60 y 144 pasos/s |
| GRITO | Relato | Dar más cuerpo y desgarro al sonido de captura. Comparar las cuatro capturas, conservar el aviso previo y la opción suave. Medir pico, nivel frente al ambiente y sincronía con la mano. | Pendiente |
| ALBA | Relato | Pulir el blanco al llegar a la verja. Cubrir el cambio de altura, bici, hora y entorno. Devolver la vista y las cigarras sin destello brusco, salto ni un fotograma del cuerpo infantil de día. | Pendiente |
| FUT | [E03](refs/06_qa/E03.png) | Redondear el futón y la almohada, hundir el relleno, marcar costuras, pliegues y peso de la manta. Revisar los demás lechos desde los ojos del niño, sin tapar la kokeshi. | Pendiente |
| CIE | [E04](refs/06_qa/E04.png) | Separar las nubes negras del perfil de los montes y reducir el velo gris del exterior. Comparar cielo, luna y exposición dentro y fuera de la ventana con la misma hora. Mantener la lectura de la salida y el interior cálido. | Pendiente |
| FUE | [E05](refs/06_qa/E05.png) [E06](refs/06_qa/E06.png) | Buscar troncos, vigas y leña sin tapas. Dar volumen, corteza quemada, ceniza y gradación del rojo al ámbar a los carboncillos. Animar brasas, calor y luz con fases distintas. Repetir el barrido de caras y luminosidad en todos los hogares y objetos calientes. | Pendiente |
| ASF | [E01](refs/06_qa/E01.png) | La misma grieta recorre el asfalto. Variar anchura, dirección, interrupciones y ramificaciones con ruido estable en coordenadas del mundo. Comparar tramos consecutivos y buscar repeticiones periódicas, sin juntas al girar. | Pendiente |
| FARO | Relato | Propuesta de alargar el recorrido de bici si mejora la noche. Probar primero farolas cálidas espaciadas en la ruta actual, con oscuridad entre ellas. Una silueta podría cruzar la siguiente zona de luz tras oír pasos. Comprobar que se leen los bordes, se puede escapar y no aparece nada a la vista. | Idea, pendiente de valorar en movimiento |
| RAY | Relato | Dar al trueno un ataque más claro y una cola grave. Comparar distancia, retraso tras el relámpago y contraste con la lluvia, sin saturación ni pérdida de diálogos. | Pendiente |

#### Plan de lluvia y texturas

Partir del oscurecimiento, brillo, secado y goteo de aleros existentes. Revisar en este orden, con la misma semilla, cámara, humedad y tiempo de simulación.

1. [ ] **Gotas.** En `weather.gd` y `rain_ring.gdshader`, abrir el aro de cada impacto, desvanecerlo y levantar dos o tres gotas pequeñas. Muestrear nacimiento, expansión y desaparición.
2. [ ] **Charcos.** En los tramos 150–300, 688–826, 975–1096 y 1086–1236 m, situarlos junto al bordillo y bajo aleros, sin duplicarlos en la zona común. Crecer con la humedad, reflejar suavemente cielo y faroles, dejar sobresalir las piedras altas y secarse con retraso hasta desaparecer. Investigar el charco que se queda siempre. Conservar el relieve del adoquín y dibujar las ondas en el sombreado del charco sin partículas.
3. [ ] **Pisadas y ruedas.** Distinguir seco, mojado y charco. Comprobar el uso de las cuatro muestras `agua_somera`, salpicadura y onda grande en cada contacto de pie o rueda. Vincular con PIE de la serie D.
4. [ ] **Oído.** Comparar la distancia de detección con la misma marcha en seco y en charco. El chapoteo debe delatar antes al jugador y permitir oír al Revisor antes de verlo.
5. [ ] **Materiales.** Tras medir el rendimiento, romper la repetición en adoquín, asfalto, estuco y madera con cambios suaves de tono, desgaste en cantos y humedad al pie de muros y bajo aleros. Comparar a un metro y en movimiento.

**Cierre.** Con humedad máxima, demostrar mediante búsqueda de camino con la anchura del jugador que queda un paso seco continuo en cada tramo. Incluir la intersección de los dos últimos. Exigir «nada parpadea» en `flicker.mjs`, limitar charcos simultáneos, ofrecer una versión sencilla en baja y medir transparencia y tiempo de cuadro en Godot a 1080p.

### Serie D

**Pendiente · 46 fichas y 40 capturas de partida.** Cada enlace D01–D40 abre el PNG original en [06_qa](refs/06_qa/). «Relato» indica que hay que reproducir el caso. Una foto localiza el objeto, pero por sí sola no prueba un fallo de movimiento, sonido o temporización. Las filas con «Propuesta» son cambios de diseño. Las pruebas de cierre describen el trabajo pendiente.

**Orden sugerido.** Empezar por los errores de Godot y Ajustes. Seguir con cámara, controles y sucesos que el jugador puede perderse. Usar los ejemplos del billete, el cazo, la bici y la granja para ampliar los detectores antes de retocar modelos en serie. Medir la mezcla y el coste de efectos en los mismos puntos antes y después.

[Inicio y tren](#inicio-y-tren) · [Cuerpo y bicicleta](#cuerpo-y-bicicleta) · [Estación e interacción](#estación-e-interacción) · [Arrozales y bosque](#arrozales-y-bosque) · [Luz y agua](#luz-y-agua) · [Sonido](#sonido-en-partida) · [Pruebas](#pruebas-para-la-serie-d)

#### Inicio y tren

| Clave | Evidencia | Qué cambiar o investigar | Cómo comprobarlo |
|---|---|---|---|
| GOD | Relato | **Revisar los 17 errores de Godot**. Guardar la salida completa del depurador con la escena y la acción que los producen. Separar errores, avisos y repeticiones por mensaje, archivo, línea y pila. | Dar cuenta de las 17 entradas, reproducir cada causa y repetir arranque, recorrido y salida. Adjuntar recuento antes y después. Los tiempos agotados de las suites se investigan aparte. |
| AJU | [D01](refs/06_qa/D01.png) | Al abrir Ajustes, el panel crece, la cabecera se sale por arriba y queda un gran vacío abajo. Acotar el panel a la pantalla y hacer desplazable solo el contenido que lo precise. | El registro local de `test_ui_layout.gd` ya muestra «Ajustes fuera de pantalla». Hacer que la suite termine y recorrer todas las pestañas en 4:3, 16:9, 16:10 y 21:9, nueve idiomas y texto ampliado. Título, foco, opciones y vuelta siempre accesibles con ratón, teclado y mando. |
| TIT | Relato | Propuesta para `ui.subtitle`. Cambiar «Llevas diecisiete veranos sin picar ese billete.» por «Han pasado diecisiete veranos. El Revisor aún te espera.» | Leer sobre la portada, sin desvelar lo que pasó con Mio. Validar tono antes de traducir y comprobar que cabe en los nueve idiomas. |
| CINE | [D05](refs/06_qa/D05.png) | Un clic permite desviar la cámara al empezar partida. Reservar la vista al guion durante la presentación y vaciar el movimiento acumulado al devolver el control. | Comparar la trayectoria de cámara con y sin clic, arrastre y stick mantenido en cada plano. Debe coincidir hasta tomar el control, también al saltar la intro, sin giro residual. |
| TRE | [D05](refs/06_qa/D05.png) [D09](refs/06_qa/D09.png) [D10](refs/06_qa/D10.png) | Completar bóveda, laterales, fondo y encuentro del túnel con el terreno. Por debajo de las puertas cerradas se ve el balasto. Ajustar bajos, umbrales y juntas sin trabar la apertura. | Recorrer la salida del túnel fotograma a fotograma y barrer las puertas desde dentro y fuera, sentado, de pie y agachado. Ninguna vista al exterior a través de una pieza opaca. |
| VAG | [D05](refs/06_qa/D05.png) [D07](refs/06_qa/D07.png) [D09](refs/06_qa/D09.png) [D12](refs/06_qa/D12.png) | Detallar testero, faros, enganches, rodaje y techo. Dentro, revisar puerta de cabina, ventana negra, pasamanos, portaequipajes, remates del piso y molduras. Contrastar con las referencias de [interior](refs/01_mediodia/env_01_train_interior_pov.jpg) y [exterior](refs/01_mediodia/mood_05_coastal_train_hero.jpg) y las próximas del autor. | Comparar silueta desde la cinemática y detalles a un metro. Revisar la cabina tanto a pleno sol como al entrar al túnel, separando vidrio oscuro de huecos accidentales. |
| BIL | [D06](refs/06_qa/D06.png) [D08](refs/06_qa/D08.png) | El billete infantil tiene tajos diagonales y la impresión queda suelta. Se aprecia también en el asiento. Revisar triangulación, caras y posición de la tinta en el modelo compartido. | Girar ambas caras y el canto en el visor de objetos a ambos extremos de zoom. Papel continuo y «1742» dentro del borde, también en el banco. |
| SOM | [D07](refs/06_qa/D07.png) [D14](refs/06_qa/D14.png) [D26](refs/06_qa/D26.png) [D35](refs/06_qa/D35.png) | Desde abajo desaparecen partes del ala y la cinta del sombrero. Revisar también la campanilla de vidrio y el cazo de agua (`hishaku`), incluido el interior, el fondo y la unión del mango. | Rodear cada pieza por arriba y abajo. Deben conservar espesor y reverso donde corresponde, con la boca del cazo abierta y la transparencia intencional de la campanilla. Aplicar la prueba de caras a todas sus variantes. |
| MAN | [D09](refs/06_qa/D09.png) [D11](refs/06_qa/D11.png) | En «No me sueltes» el negro corta el vagón en polígonos, las manos brillan demasiado y se ve el interior del puño. Revisar la transición, el contacto de los dedos y el origen de ambos brazos. | Repetir entrada, agarre y retirada con las mismas cámaras. Medir saltos de luminosidad fuera del fundido previsto, comprobar que no asoman bordes de la máscara y revisar el gesto en Godot. |
| MIR | Relato | A veces el juego atribuye una mirada al Revisor sentado aunque el jugador mire a otro lado. Registrar qué activa la frase y separar aparición, detección y diálogo. | Probar de espaldas, de perfil, en el borde, tapado, en un barrido rápido y al sostener la mirada. Solo la última vista directa y mantenida debe contar, una vez. Guardar ángulo, visibilidad, duración y bandera. |

#### Cuerpo y bicicleta

| Clave | Evidencia | Qué cambiar o investigar | Cómo comprobarlo |
|---|---|---|---|
| GAT | [D02](refs/06_qa/D02.png) | La gata fuerza el cuello y las patas traseras. Revisar silueta, reparto de peso y transiciones entre sentarse, mirar, levantarse, andar y girar. | Medir apoyos, deslizamiento, ángulos y continuidad entre poses a 30, 60 y 144 pasos/s. Filmar de lado y desde arriba mientras guía al jugador. |
| FAR | [D03](refs/06_qa/D03.png) [D04](refs/06_qa/D04.png) | En foto se ven el cuerpo con ambos brazos abajo y otra manga flotando. En primera persona el asa queda por fuera de los dedos. Vincular el farolillo a la palma, cerrar los dedos y hacer coincidir pose, luz y balanceo. | Encender, caminar, agacharse y cambiar a foto. Un solo brazo por lado y un solo farolillo. Medir distancia entre asa y agarre en toda la animación, sin atravesar la mano. |
| CPO | [D08](refs/06_qa/D08.png) [D23](refs/06_qa/D23.png) | Al bajar la vista o mirar atrás en bici se ve el cierre del cuello y el interior de los hombros. En foto la cámara puede atravesar al personaje. Ajustar postura, límites de inclinación y distancia de cámara al cuerpo. | Barrer inclinación y giro con cada campo de visión, de pie, sentado, agachado, de niño y en bici. Orbitar y acercarse en foto. Se puede mirar atrás y ver los pies sin entrar en el torso. |
| RUM | [D23](refs/06_qa/D23.png) | `bicycle.gd` usa `player.look_yaw()` para dirigir. Propuesta de conducción con teclas o stick izquierdo y vista libre con ratón o stick derecho. Admitir una leve reacción inicial limitada, sin acumular viraje. | Repetir la misma entrada de dirección mirando al frente, a cada lado y atrás. Comparar rumbo y recorrido. Mantener la mirada atrás no puede invertir el sentido ni sacar la bici del carril. |
| BIC | [D21](refs/06_qa/D21.png) [D22](refs/06_qa/D22.png) [D30](refs/06_qa/D30.png) | Identificar las varillas negras en triángulo junto a la cesta. Revisar anclajes, tubos sin remate, horquilla, guardabarros, sillín y portabultos. La pieza roja detrás de la rueda está separada. Fijarla a su soporte. | Comprobar extremos, caras y uniones con la bici aparcada y montada, girando la dirección y las ruedas. Repetir al bajarse y cargar partida. Nada suelto ni tubos abiertos a la vista. |
| TIM | [D22](refs/06_qa/D22.png) [D29](refs/06_qa/D29.png) [D35](refs/06_qa/D35.png) [D40](refs/06_qa/D40.png) | «Tocar el timbre» persiste incluso junto a otros objetos. `bicycle.gd` solicita `ui.hint.bike` durante 8 s. Distinguir esta ayuda de las líneas de voz que se quedan paradas, se repiten o llegan tarde. | Montar, tocar, desmontar, inspeccionar, volver y recargar. Registrar estado, acción, subtítulo y voz. La ayuda se retira al perder su función. Una emisión por suceso, sin bloquear la siguiente. Contrastar con `campaign.mjs --voices`. |

#### Estación e interacción

| Clave | Evidencia | Qué cambiar o investigar | Cómo comprobarlo |
|---|---|---|---|
| PUN | [D28](refs/06_qa/D28.png) [D33](refs/06_qa/D33.png) [D40](refs/06_qa/D40.png) | Hay zonas clicables separadas del objeto que explica el diálogo. Asociar a cada acción su modelo, partes válidas y clave. Usar la pila con sandía, la caseta junto a la maceta y el triciclo como casos de prueba. | Desde varios puntos alcanzables, comparar primer objeto visible, candidato, aviso, clic y frase. Probar centros, contornos, huecos, vecinos y obstáculos. No debe ganar un objeto oculto ni aparecer un diálogo al apuntar al vacío. |
| PAS | [D17](refs/06_qa/D17.png) | El pie tropieza con la báscula de la oficina y otros adornos bajos. Revisar la forma de colisión y la subida de escalón para permitir pasar por encima sin atravesar el poste. | Barrido de la cápsula sobre cada obstáculo bajo y prueba en Jolt de frente, en diagonal y al volver, andando y corriendo. Sin atasco, salto brusco ni atajo a través de una barrera. |
| EST | [D18](refs/06_qa/D18.png) [D19](refs/06_qa/D19.png) | Las baldas y los bultos parecen bloques. Dar forma al sombrero, asas, cierres, costuras y cantos. Propuesta de cajones verdes que se abren y cierran, incluso vacíos. Valorar guardar la llave de cuerda en uno. | Ver a un metro y verificar apoyo y recorrido de cada cajón. Si se mueve la llave, actualizar la pista y comprobar que se recoge una vez en cada variante y tras recargar. |
| PUE | [D19](refs/06_qa/D19.png) y relato | Propuesta de volver a cerrar y abrir puertas de uso libre. Mantener abierta la nevera de la calle hasta el portazo de guion. Comunicar el peso con resistencia, gesto y sonido al intentar cerrarla. | Probar ambos lados, puerta ocupada, guardado y vuelta atrás. No atrapar al jugador ni repetir recompensas. La nevera reserva un único portazo hasta que toque. |
| MON | [D20](refs/06_qa/D20.png) [D31](refs/06_qa/D31.png) | Separar los cantos de cada moneda apilada sobre la caja. En la moneda de la expendedora de la granja, centrar y orientar las cifras para que no invadan la orla. | Contar discos de perfil a un metro. Proyectar los dígitos en la cara local, dentro del aro y sin solapes. Comprobar lectura inicial, giro y zoom en Objetos. |
| SEL | Relato | Dar peso al sello con bajada, presión, aparición de tinta y rebote breve. Conservar el carácter del sonido y reforzar el golpe. Diferenciar puertas por masa con bisagra, crujido y cierre firme. | Registrar contacto, impresión y golpe en el mismo paso de simulación. Una marca por acción. Hacer coincidir sonido y movimiento al abrir, invertir y cerrar cada tipo de puerta. |
| LLA | Relato | Al dar cuerda al reloj del vestíbulo, mostrar cómo suelta la **llave de la estación**. Animar la caída, el impacto metálico y el reposo. Es otra llave distinta de la de cuerda. | Seguir la trayectoria desde el reloj hasta el suelo. El sonido nace en el impacto y la interacción queda donde cae. Probar recogida y recarga sin duplicar la llave ni perder el acceso a la salida. |

#### Arrozales y bosque

| Clave | Evidencia | Qué cambiar o investigar | Cómo comprobarlo |
|---|---|---|---|
| JUN | [D15](refs/06_qa/D15.png) [D24](refs/06_qa/D24.png) | Hay una franja negra entre arrozal, agua, barro y césped. Distinguir desnivel, cara ausente, material y sombra antes de corregir las orillas desde el generador. | Muestrear perfiles perpendiculares por todo el perímetro, incluidas las esquinas. Comparar altura, cobertura y normales con y sin sombras a ras de suelo. Cero cortes sin cubrir. |
| MAT | [D16](refs/06_qa/D16.png) [D27](refs/06_qa/D27.png) | La grava junto a la vía acaba en polígonos y la tierra se arremolina alrededor de las losas. Revisar máscaras de mezcla, coordenadas de textura y triangulación. | Medir continuidad de la mezcla y escala y orientación de UV entre triángulos. Buscar el mismo patrón radial en caminos y cruces. Confirmar con cuadrícula y material final. |
| PAR | Relato | Persisten parpadeos. Aislar el par de superficies y la distancia, incluidos solapes casi coplanares, piezas móviles y cambios de detalle. Corregir la geometría de origen. | Con cámara y luz repetibles, mover el ojo en pasos cortos y buscar alternancia de superficie visible. Cruzar con `flicker.mjs` y `planes.mjs`. Sin sesgo de profundidad. |
| VEG | [D23](refs/06_qa/D23.png) [D24](refs/06_qa/D24.png) [D34](refs/06_qa/D34.png) y relato | Árboles, hierba y girasoles desaparecen y reaparecen cerca. Revisar límites de celda, cajas de visibilidad, poda y transición entre niveles de detalle. Conservar el fundido lejano. | Recorrer ida y vuelta a pie y en bici, girar en el sitio y repetir por calidad. Registrar por instancia distancia, nivel y opacidad. Detectar huecos entre niveles y saltos visibles sin oclusión. |
| FRU | [D25](refs/06_qa/D25.png) | Hay fruta suspendida fuera de la copa. Revisar el caqui de `kit.mjs` (`persimmon` toma posiciones del follaje). Anclar cada fruto a una rama con pedúnculo. | Comprobar una cadena continua fruto–tallo–rama en cada árbol, con viento y al cambiar de detalle. Una hoja cercana no basta para justificar el apoyo. |
| GRA | [D32](refs/06_qa/D32.png) [D33](refs/06_qa/D33.png) | En la casa de la moneda, retirar el tramo trasero de valla que entra en la pared. Separar aire acondicionado y recipiente redondo, corregir ventanas superpuestas y sacar escoba y recogedor del muro. Apartar maceta y jardinera de la caseta del perro. | Comprobar por separado cada par de piezas y repetir en todas las fachadas. Confirmar apoyo, huecos de ventanas libres, ningún extremo de cuerda suelto y acceso a la moneda. |
| HOJ | [D35](refs/06_qa/D35.png) [D36](refs/06_qa/D36.png) | Conservar la gama de color y sustituir los rombos planos por hojas con contorno, nervio, textura y un pliegue sencillo. Dar la sensación de relieve solicitada con geometría o normales. El paralaje queda reservado a piedra, grava y adoquín. | Revisar hojas en caída, cuneta y asfalto de cerca y de canto. Comprobar variantes, apoyo de las caídas y coste de dibujo en la arboleda. |
| BUS | [D39](refs/06_qa/D39.png) | Propuesta de prolongar la valla por detrás de la marquesina para enmarcar la parada. | Comprobar desde ambos sentidos que la cerca no corta el banco, el techo ni la entrada. Repetir `support`, `reach` y `flood`. |
| TRI | [D40](refs/06_qa/D40.png) | A 212,4 m la frase `vo.cam.trike` dice «La rueda todavía gira». `TrikeWheel` en `story.mjs` tiene `shy_m = 4.2` y `spinner.gd` frena la rueda al acercarse. Mantener giro visible durante la frase. Mejorar ejes, radios, pedales, puños y asiento. | Llegar despacio, detenerse y pulsar Mirar. Medir el ángulo de la marca roja durante toda la frase, con el eje fijo. Repetir al volver en bici. |
| VID | [D40](refs/06_qa/D40.png) y relato | Inventariar otros objetos que anuncian movimiento o reciben viento y agua, incluidos los molinillos del festival en el puente. Dar a cada pieza móvil un eje, una causa y una pausa natural. | Cruzar diálogos y objetos con sus animaciones. Medir el desplazamiento de una marca visible durante el suceso y verificar que el soporte no se mueve. |
| CRU | Relato | El candado de 253 m es **3-5-2** en la primera partida. Después vienen la noche de la cosecha y las palancas de 294 m. Hoy `CrossingPassed` dispara `ghost_train`. Adelantar el aviso y la bajada de barreras a la aproximación, tras el regreso, para presenciar el tren y al Revisor desde el lado de llegada. | A pie y en bici, incluso a velocidad máxima, la barrera baja antes de alcanzar la vía. Sincronizar la pasada única con la vista del vagón iluminado y el aviso sonoro previo. Abrir solo con vía libre y palancas resueltas. Probar demora, mirada atrás, recarga y retorno sin bloqueo ni repetición. Usar la solución de cada semilla. |
| CLI | [D34](refs/06_qa/D34.png) [D38](refs/06_qa/D38.png) [D39](refs/06_qa/D39.png) | Propuesta de mantener soleados el tren y el inicio de la bici en todas las partidas. Desde el bosque, variar con `RunVariation` cuándo entran lluvia, temporal, claros u oscuridad anticipada y cómo continúan por el resto del viaje. | Mantener la partida cero canónica. La misma semilla reproduce el clima al guardar, volver y cargar. Comparar varias semillas, respetar la noche obligatoria y el amanecer, sin saltos de luz ni retrocesos de hora. |

#### Luz y agua

| Clave | Evidencia | Qué cambiar o investigar | Cómo comprobarlo |
|---|---|---|---|
| HUM | Relato | La chimenea de la granja y el vapor de teteras parecen planos. Hay caras `quad('steam', …)` en `farm.mjs`, `fin_casa.mjs`, `fin_calle.mjs` y `fin_puente.mjs`. Inventariar todas las fuentes, también las creadas en ejecución. Comparar con el baño sin dar por confirmado que sea volumétrico. | Identificar emisores compuestos solo de láminas, incluso cruzadas. Probar volumen local o partículas distribuidas en profundidad. Medir ascenso, ensanchamiento y disipación en varios instantes y ángulos. La chimenea deriva con el viento y el vapor doméstico se desvanece cerca del pico. |
| SOMB | [D12](refs/06_qa/D12.png) [D16](refs/06_qa/D16.png) [D26](refs/06_qa/D26.png) [D29](refs/06_qa/D29.png) [D30](refs/06_qa/D30.png) | Sombras dentadas, bandas o bordes demasiado duros en madera, hierba, cazo, barandilla y bici. Revisar resolución, cascadas y filtrado por calidad. | Repetir un desplazamiento lento con sol fijo. Comparar anchura de penumbra, escalones y saltos del borde entre fotogramas, conservando el contacto. Medir coste en Godot. |
| VIDR | [D07](refs/06_qa/D07.png) [D13](refs/06_qa/D13.png) | Hay puntos blancos en varios cristales. Determinar si proceden del sol, de una luz local, del material o de un brillo añadido antes de quitarlos. | Girar y trasladar la cámara, variar el sol y aislar contribuciones de luz. Repetir en ventanas del tren y de edificios. Documentar la fuente de cada punto y corregir los duplicados o brillos sin origen. |
| ESPJ | [D34](refs/06_qa/D34.png) y relato | El espejo de carretera apenas devuelve el entorno. En el de la salida del baño se percibe un plano superpuesto de cerca. Integrar el reflejo dentro del marco y dar a los demás espejos una vista reconocible de lo que queda detrás. Reservar la aparición del Revisor para el espejo previsto. | Inventariar espejos y colocar marcas conocidas detrás de la cámara. Verificar posición reflejada al moverse, curvatura en los convexos y borde a corta distancia. Probar antes, durante y después del susto, también en foto. |
| LUZ | [D37](refs/06_qa/D37.png) | En el farol de piedra del bosque la luz sale por debajo de la base. Alinear foco y emisor con la cámara interior del farol y revisar la oclusión. | Para cada modelo comprobar que el foco queda dentro del hueco y que la piedra corta los rayos hacia el pie. Comparar las zonas iluminadas de día y de noche. |
| AGU | [D15](refs/06_qa/D15.png) [D24](refs/06_qa/D24.png) [D28](refs/06_qa/D28.png) [D29](refs/06_qa/D29.png) [D35](refs/06_qa/D35.png) | Inventariar estanques, arrozales, pilas, cubas y acequias. El agua parece inmóvil y en el canal se ven cortes en el fondo. Usar transparencia según profundidad, ondas pequeñas y rizos bajo los chorros. Reservar el mapa de flujo para la corriente y adaptar los reflejos del mar a cada escala. | Con cámara fija comparar normales y reflejos en instantes conocidos. Ondas suaves sin deriva en agua quieta, avance siguiendo el cauce en la acequia y continuidad del fondo entre tramos. Comprobar la línea de flotación de sandía y caja. |
| PEZ | Relato | Mejorar forma, textura, aletas y cola. Probar carpas koi con manchas y variación de tamaño donde encajen. | Observar el perfil desde la orilla y desde arriba. Repetir la ruta de cada pez con semilla fija. Mantener el cuerpo en el agua, sin cruzar orillas ni fondo, con la cola acompañando cada giro. |

#### Sonido en partida

| Clave | Evidencia | Qué cambiar o investigar | Cómo comprobarlo |
|---|---|---|---|
| MAR | Relato | El mar enmascara el resto. Calcular cercanía real a la costa y cuánto aísla cada recinto. Dentro del tren deben dominar vía, ruedas y vagón. En el andén se oye la costa, en la oficina queda amortiguada y tierra adentro se pierde. | Registrar por separado nivel del mar, ambiente local y mezcla en tren, andén, umbral, oficina, arrozales y bosque. Recorrer ambos sentidos con puerta abierta y cerrada. Comparar niveles con igual volumen maestro y escuchar las transiciones con cascos y altavoces. |
| MUS | Relato | Conservar el tono alegre del inicio y solo parte del paseo en bici. Propuesta de fundir la última pieza al entrar en la arboleda del altar (`GROVE`, 160–198 m). Desde ahí quedan viento, cigarras, lluvia, voces y señales del mundo. | Marcar el corte por progreso, también a pie. Tras el fundido, cero reinicios musicales durante el resto de la partida, incluso al vencer `MUSIC_REST`, volver, cargar o cambiar de capítulo. Preservar pistas sonoras de puzles y avisos del Revisor. |
| PIE | Relato | Los pies van más deprisa que las pisadas. Unificar el instante de apoyo de la animación y el disparo del sonido. Sustituir el jadeo artificial por respiración que siga el esfuerzo y se recupere gradualmente. | Comparar marca temporal de pie y sonido por superficie y velocidad. Un golpe por apoyo, sin deriva al correr, frenar o agacharse. Escuchar varias carreras cortas y una hasta agotarse, sin cortes ni bucles evidentes. |
| SUS | [D38](refs/06_qa/D38.png) y relato | Se oye poco el movimiento de los espantapájaros y la caída de los haces verdes junto a la bici. Reforzar crujido de fibras, desplazamiento e impacto localizado. | Repetir a igual distancia con sol y lluvia, andando y en bici. Comparar el pico con el fondo y la sincronía con el movimiento. Debe destacar sin saturar, tapar una pista ni perder la opción de sustos suaves. |

#### Pruebas para la serie D

**Ampliaciones pendientes.** Utilizar los fallos de esta serie como casos de prueba para todo el mapa. Registrar semilla, estado, metro, cámara, pieza, material, medida y línea de origen. Cuando falte la localización, capturar con F3 + 9 y pasar `mira_a` a `who.mjs`. Evitar asignar coordenadas a ojo.

| Qué detectar | Cómo ampliar las pruebas existentes | Caso que debe fallar y control que debe pasar |
|---|---|---|
| Caras y capas ausentes | Ampliar `carpentry.mjs` con bordes abiertos, orientación, espesor y rayos desde ambos lados del modelo final. Incluir objetos aislados, inspección, foto, vehículo, poses y niveles de detalle. Distinguir huecos previstos, vidrio y caras opacas. | Quitar el fondo del cazo debe fallar. Su boca abierta debe pasar. Repetir con el billete rasgado y una puerta cerrada con rendija. |
| Piezas flotantes e intersecciones | Extender `support.mjs` y `carpentry.mjs` a contactos entre piezas de un mismo modelo y entre instancias. Filtrar por cajas y confirmar penetración con triángulos. Registrar profundidad y anclaje esperado. | Separar el piloto rojo o incrustar el cubo en el aire acondicionado debe fallar. Un asa unida y una maceta apoyada deben pasar. |
| Suelo, parpadeos y vegetación | Combinar perfiles de terreno, continuidad UV, `flicker.mjs` y trazas de visibilidad. Repetir con niveles de detalle forzados y automáticos para distinguir superficie alternante de objeto que desaparece. | Provocar una junta y un intervalo sin ningún nivel activo. Una transición lejana gradual debe pasar. |
| Mirada, controles y movimiento | Complementar `reach.mjs`, `flood.mjs`, `preview/motion.mjs --check` y la campaña con entradas grabadas. Comparar rayos, postura, colisión, banderas y secuencia de eventos en los mismos instantes. | Desplazar una zona clicable fuera de su objeto o frenar la rueda durante su frase debe fallar. Mirar junto al objeto sin activar nada debe pasar. |
| Efectos y audio | Enumerar emisores, superficies de agua, espejos y luces por zona y por tipo. Tomar muestras con cámara, tiempo y clima fijos. Añadir trazas de mezcla y eventos a las pruebas de archivos de `check_audio.mjs`. | Detectar una chimenea de láminas, una corriente detenida y una pieza musical que vuelve tras el bosque. Admitir una pausa de viento y el sonido de una pista. |

**Cierre por fila.** Hacer fallar primero la prueba con un caso conocido. Corregir el origen y repetir en todas las variantes. Incorporar los controles automáticos a `prove.mjs` y anotar aquí resultado y evidencia. Verificar en Godot la mezcla, la colisión en movimiento, el renderizado y el coste a 1080p. El tono de una frase, la naturalidad de un gesto o la intensidad de un susto requieren además valoración al jugar.

### Series A-C

Las 58 capturas de las series A–C están en [refs/06_qa](refs/06_qa/) con Git LFS. Los cierres de esta tabla cubren solo los casos concretos que se probaron. Para los defectos que vuelven a verse y las pruebas que faltan, consultar la [serie D](#serie-d).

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
- [ ] Aplicar el corte de música de la [serie D, MUS](#sonido-en-partida) y comprobar que se mantiene en la escuela, el baño y la casa de Mio.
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

- [ ] **Primer viaje** soleado también al repetir. Variar el clima desde el bosque según [CLI](#arrozales-y-bosque).
- [ ] **Sentarse** en bancos y sillas. Una sola vez, al levantarse, él estaba sentado al lado.
- [ ] Comprobar los reflejos y la única aparición en el espejo según [ESPJ](#luz-y-agua).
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
