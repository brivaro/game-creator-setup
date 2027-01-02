# 03 — Controles, cámara y mecánicas

## Controles

| Acción | Teclado y ratón | Mando |
|---|---|---|
| Andar y mirar | `WASD`, ratón | Sticks |
| Correr | `Mayús` | `L3` |
| Agacharse | `C` o `Ctrl` | `B` |
| Asomarse | `Q`, `E` | `LB`, `RB` |
| Tocar, coger, leer, montar y bajar | Clic izquierdo | `A` |
| Fijar la vista | Clic derecho | `LT` |
| Farolillo | `F` | `X` |
| Dejar el farolillo en el suelo | `G` | Cruceta izquierda |
| Lanzar piedra | `R` | Cruceta abajo |
| Silbato, o timbre en la bici | `V` | Cruceta arriba |
| Cuaderno | `Tab` | `Y` |
| Objetos | `I` | Cruceta derecha |
| Pausa | `Esc` | `Start` |
| Panel de desarrollo | `F3`, y después `1` a `0` | |

Agacharse, asomarse y correr se pueden mantener o alternar.

En **Ajustes → Controles** se reasigna cada acción en teclado y ratón y en mando (`InputBindings`). Si el botón elegido ya se usa, las dos acciones se lo intercambian y se avisa. `Esc`, `Start` y `F3` son fijos. Los avisos en pantalla muestran siempre el botón asignado y cambian entre teclado y mando según lo último que se toque.

## Cuerpo

Andar pesa: arranca y frena con inercia, baja el ritmo en las escaleras, la cámara se balancea poco y todo se puede reducir en ajustes. Los números están en `config/tuning.gd` y se cambian en vivo con `F3`.

| Valor | Ahora | Para qué |
|---|---|---|
| Andar, agachado, correr | 2,6 · 1,35 · 4,4 m/s | El Revisor persigue a 3,1: corriendo se le deja atrás, andando no |
| Campo de visión | 70° (de 60 a 95 en ajustes), 50° al fijar la vista | |
| Farolillo | 9,5 m de alcance | Multiplica por 2,1 la distancia a la que te ve |
| Alcance de la mano | 2,6 m | |
| Bici | 4,6 m/s | Como correr, sin cansarse. No más, para no saltarse los detalles |
| Vagoneta | 5,4 m/s, tarda en arrancar | Él corre a 4,9 detrás del ruido: el susto está en los primeros metros |

## Mecánicas, en el orden en que se aprenden

1. **Mirar y tocar**, sentado en el tren, sin instrucciones.
2. **Comparar con el cuaderno.** La lámina enseña el sitio como era. En seis lugares falta un objeto: se toca el hueco y vuelve un recuerdo.
3. **Contar y ordenar.** Relojes, ruedas con números, palancas y campanas.
4. **Montar en bici**, de la estación al mirador. Va a donde miras, tiene timbre y se queda donde la dejas. Si el guardado ocurre en marcha se conserva la última posición con apoyo. Recoger la moneda o completar un recuerdo guarda el avance desde el último punto de control. En el mirador hay que seguir a pie, pero se puede volver con ella a explorar los arrozales.
5. **Usar la moneda** en el telescopio. La pausa congela la mirada. Al completarla se guarda el uso de la moneda y en las siguientes el banco está vacío, incluso al continuar.
6. **Esconderse sin luz**, en el baño público. La primera vez que comparte sitio contigo: ronda en círculo, el vapor te tapa agachado y una radio lo distrae.
7. **El farolillo**, a mitad de partida, en casa de Mio. Al cogerlo, él entra. Hay que apagarlo, meterse en el armario, **cerrar la puerta de tablas** y verlo por las rendijas. Se arrodilla, la abre despacio y alarga la mano hasta un palmo de tu cara. Si no te mueves, se va.
8. **Volver a por luz.** Él se lleva la vela. Sin ella el farolillo no enciende y la portilla del bambú no se abre: hay que desandar el camino hasta la calle, de noche.
9. **Encender para salir.** En el laberinto hay que prender tres faroles y cada uno le dice dónde estás.
10. **Distraer.** Las piedras lo mandan a mirar el ruido, pero a la tercera ya mira de dónde vienen. El silbato de Mio lo pone firme cuatro segundos y medio, y después viene hacia ti. El amuleto te salva una vez. El farolillo en el suelo es el mejor cebo: va a apagarlo, y mientras tanto tú estás a oscuras.
11. **Pasar agachado.** Las cuerdas con carracas de bambú suenan si las cruzas de pie.
12. **Llevarlo a su sitio.** En el túnel, una barrera se abre solo si él se detiene en su marca. Una piedra lo lleva; el silbato lo para. Tú esperas en un hueco, a metro y medio.
13. **Huir en vagoneta.** Corre más que él, pero hace un ruido enorme.
14. **Elegir**, con un gesto, al final. Con los seis recuerdos aparece una tercera opción, y con los cinco objetos devueltos, una cuarta que se hace con los pies.

**Fuera del camino**, cuando se quiera:

- **Devolver lo perdido.** Cinco objetos de cinco viajeros. Cada uno devuelto afloja al Revisor y calla una de las manos de su abrigo.
- **Ser niño.** En la noche de la cosecha mides 1,20 m: ves y te ven más bajo, andas más despacio, cabes a gatas bajo el suelo de la casa y todo queda alto.
- **Leer sus pasos.** Lejos corre a cuatro patas y no cabe por donde tú pasas agachado; a 3,4 m se levanta para cogerte. Ese instante es tu margen.
- **Escuchar el techo.** Bajo el puente anda sobre tu cabeza y se para cuando te paras.

## Entre partidas

| Cambia | Cómo |
|---|---|
| Cerradura, palancas y canción | Otra solución, y el cuaderno, la chapa y el teléfono dicen la nueva |
| Llave del reloj y amuleto | Otro escondite |
| Faroles del laberinto y carracas | Otros puestos |
| Lluvia | Puerto, santuario, arrozales o laberinto |
| Revisor | Paciente, inquieto o astuto |
| Sustos | Salta uno distinto de cada grupo |
| Frases y notas | El protagonista empieza a sospechar que ya ha estado aquí |

## Ayuda sin flechas

- **La gata** espera junto a lo siguiente. Si pasan 75 segundos sin avanzar, camina hasta la pista. Se eriza si el Revisor está cerca.
- El personaje comenta lo que mira, con frases cortas.
- El cuaderno se abre por la página útil.

## Respuesta a cada acción

Todo lo que se toca responde con sonido y movimiento. Un puzle que falla suena y se reinicia, sin castigo. Cuando se abre algo, se ve y se oye abrirse.

## Ajustes

Todo se aplica al momento y se guarda en `user://settings_v1.json`; lo que falta en un fichero se queda de fábrica. Imagen: calidad (baja, media, alta, ultra o a medida), modo de ventana, límite de fotogramas, sincronización vertical, escala FSR, suavizado, sombras, densidad de vegetación, distancia de detalle, reflejos (espejo de la calle y, en alto, reflejos en pantalla), niebla, campo de visión, brillo con imagen de referencia y contador de fotogramas. Tocar un grupo suelto pasa la calidad a «a medida». El panel se maneja entero con mando o teclado: `LB`/`RB` o `Q`/`E` cambian de sección.

## Accesibilidad

Subtítulos con nombre y color, en cuatro tamaños y con fondo nulo, suave u opaco, avisos de alto contraste, balanceo y sacudida de 0 a 100 %, tiempo lento al leer, eje invertido, brillo, sustos suaves (sin grito, primer plano ni sacudida) y tres dificultades: en **tranquilo** el Revisor aparece igual, pero nunca te atrapa. Ninguna pista depende solo del color ni solo del sonido: cada campana tiene color, nota y dibujo propios (hoja, ola, sol, flor), y el peligro oscurece los bordes además de sonar.

## Examinar y leer

**Objetos** (`I` o cruceta derecha) se abre desde el juego, andando o en el tren, nunca a la vez que una nota, el cuaderno, una cinemática o un menú; el juego se detiene hasta cerrarlo con el mismo botón, `Esc` o `B`. La pieza elegida gira a la luz con su nombre y una línea, y las demás forman una tira de piezas en pequeño según las banderas del guardado, con la cantidad de piedras. Se cambia con las flechas, el stick izquierdo, `LB`/`RB` o el ratón; se gira arrastrando, con `WASD` o el stick derecho, y se acerca con la rueda, `+`/`-` o los gatillos. Lo de los cinco viajeros va en su propia fila, con un hueco por cada cosa que falta y una marca en las devueltas; la fila aparece al ver el depósito o al llevar la primera. La moneda gastada, el amuleto usado, la campanilla colgada y el asidero puesto salen de la lista. Las ceras de la mesa se examinan allí mismo. El cuaderno conserva los recuerdos y los sellos por separado.

Tras cerrar la primera inspección de una pieza de bolsillo se muestra el botón de Objetos. El farolillo en el suelo queda fuera del panel hasta recuperarlo. Los sólidos bloquean el rayo de interacción.

Las zonas narrativas guardan su activación en la partida. La pista de comparación se explica una vez. Los otros lugares muestran una vez el título de su página. Una frase activa, en cola o iniciada en los últimos seis segundos no se vuelve a encolar. Al interrumpir una conversación se corta también la voz. Al volver a un guardado anterior puede volver a ocurrir lo que aún no se había guardado.

Al recoger una de las dos llaves, el billete, el silbato, la moneda, el amuleto, las cerillas, el farolillo o la campana dorada, el visor permite girar la pieza con el ratón o el stick derecho y acercarla con la rueda, y dice qué es en una línea. Interactuar o cancelar cierra el visor. En la mesa de sellos se desplaza la impresión sobre el papel con el ratón o el movimiento. Solo se añade al perfil al confirmar. Cancelar permite volver a intentarlo. En el diario, A y D o los botones superiores pasan la hoja alrededor del lomo.

**Modo foto** (desde la pausa): cámara libre a siete metros, cuatro filtros y tu figura entera, de pie o en cuclillas. Ve lo mismo que los espejos.

Al terminar, la última página suma recuerdos, objetos devueltos, duración del viaje y veces que te alcanzó.

El cuerpo acompaña la postura a pie, al agacharse, en el asiento y en bici. Los brazos se orientan al manillar y los pies siguen las bielas. El movimiento comprueba espacio de cabeza y apoyo al remontar desniveles de hasta 30 cm. La vagoneta conserva su vista propia.
