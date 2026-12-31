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
| Pausa | `Esc` | `Start` |
| Panel de desarrollo | `F3` | |

Agacharse, asomarse y correr se pueden mantener o alternar.

## Cuerpo

Andar pesa: arranca y frena con inercia, baja el ritmo en las escaleras, la cámara se balancea poco y todo se puede reducir en ajustes. Los números están en `config/tuning.gd` y se cambian en vivo con `F3`.

| Valor | Ahora | Para qué |
|---|---|---|
| Andar, agachado, correr | 2,6 · 1,35 · 4,4 m/s | El Revisor persigue a 3,1: corriendo se le deja atrás, andando no |
| Campo de visión | 70°, 50° al fijar la vista | |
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
7. **El farolillo**, a mitad de partida, en casa de Mio. Al cogerlo, él entra. Hay que apagarlo, meterse en el armario y verlo registrar el cuarto.
8. **Encender para salir.** En el laberinto hay que prender tres faroles y cada uno le dice dónde estás.
9. **Distraer.** Las piedras lo mandan a mirar el ruido, pero a la tercera ya mira de dónde vienen. El silbato de Mio lo pone firme cuatro segundos y medio, y después viene hacia ti. El amuleto te salva una vez. El farolillo en el suelo es el mejor cebo: va a apagarlo, y mientras tanto tú estás a oscuras.
10. **Pasar agachado.** Las cuerdas con carracas de bambú suenan si las cruzas de pie.
11. **Llevarlo a su sitio.** En el túnel, una barrera se abre solo si él se detiene en su marca. Una piedra lo lleva; el silbato lo para. Tú esperas en un hueco, a metro y medio.
12. **Huir en vagoneta.** Corre más que él, pero hace un ruido enorme.
13. **Elegir**, con un gesto, al final. Con los seis recuerdos aparece una tercera opción.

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

## Accesibilidad

Subtítulos con nombre y color, avisos de alto contraste, balanceo y sacudida de 0 a 100 %, tiempo lento al leer, eje invertido, brillo, sustos suaves (sin grito, primer plano ni sacudida) y tres dificultades: en **tranquilo** el Revisor aparece igual, pero nunca te atrapa. Ninguna pista depende solo del color ni solo del sonido: cada campana tiene color, nota y dibujo propios (hoja, ola, sol, flor), y el peligro oscurece los bordes además de sonar.

## Examinar y leer

**Pausa → Objetos** muestra lo que llevas según las banderas del guardado y la cantidad de piedras. Elige una pieza y arrastra el ratón o mueve el stick derecho para girarla. La moneda gastada, el amuleto usado y la campanilla colgada salen de la lista. Las ceras de la mesa se examinan allí mismo. El cuaderno conserva los recuerdos y los sellos por separado.

Tras cerrar la primera inspección de una pieza de bolsillo se muestra la ruta a Objetos con el botón de pausa. El farolillo en el suelo queda fuera del panel hasta recuperarlo. Los sólidos bloquean el rayo de interacción.

Las zonas narrativas guardan su activación en la partida. La pista de comparación se explica una vez. Los otros lugares muestran una vez el título de su página. Una frase activa, en cola o iniciada en los últimos seis segundos no se vuelve a encolar. Al interrumpir una conversación se corta también la voz. Al volver a un guardado anterior puede volver a ocurrir lo que aún no se había guardado.

Al recoger una de las dos llaves, el billete, el silbato, la moneda, el amuleto, las cerillas, el farolillo o la campana dorada, el visor permite girar la pieza con el ratón o el stick derecho. Interactuar o cancelar cierra el visor. En la mesa de sellos se desplaza la impresión sobre el papel con el ratón o el movimiento. Solo se añade al perfil al confirmar. Cancelar permite volver a intentarlo. En el diario, A y D o los botones superiores pasan la hoja alrededor del lomo.

El cuerpo acompaña la postura a pie, al agacharse, en el asiento y en bici. Los brazos se orientan al manillar y los pies siguen las bielas. El movimiento comprueba espacio de cabeza y apoyo al remontar desniveles de hasta 30 cm. La vagoneta conserva su vista propia.
