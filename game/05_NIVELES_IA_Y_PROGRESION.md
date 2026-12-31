# 05 — Historia, capítulos y el Revisor

> Contiene la historia completa, finales incluidos.

El paso a nivel permite volver a la estación y a la máquina después del tren. Las barreras se levantan al quedar libre la vía si se han resuelto las palancas. La gata sigue el último hito alcanzado incluso cuando quedan pistas opcionales atrás.

## La historia

**Antes.** Hace diecisiete veranos, una criatura de siete años pasaba las vacaciones con su tía Mio, jefa de estación de Umishima. Una noche vio luces, creyó que era un tren y subió. No llevaba el billete picado. Mio se cambió por ella: se sentó en su sitio. Oficialmente, desapareció a las 17:42.

**Ahora.** Esa criatura eres tú. Recibes una carta con la letra de Mio y matasellos de hace tres días: «Trae el cuaderno. Donde algo no coincida, ahí estuve yo. O estuviste tú».

**El lugar.** Una vez al año, en la Noche de la Marea de Verano, el pueblo cruza el puente y deja la isla vacía. Hay tres normas: no encender luces, no coger el teléfono y no responder si te piden el billete. El mar devuelve entonces el tren de una línea cerrada en 1961.

**La verdad.** Los dibujos del cuaderno no son de Mio: son tuyos. El Revisor no te llevó: soltaste la mano de Mio y le diste la tuya a él.

## El Revisor

Es el cobrador de un tren que se hundió en 1961 y que no llega nunca. Busca al único pasajero sin picar. Es educado, puntual y va despacio.

**Aspecto:** un ahogado de más de dos metros con uniforme de ferroviario empapado, descalzo, que arrastra una pierna. La cara está empapelada de billetes mojados: por dos agujeros de picar asoman unos ojos turbios, y otro billete le tapa la boca. Debajo hay demasiados dientes. Por la abertura del abrigo se agarran las manos de los que iban en el tren. Lleva un farol de luz verde azulada y un picabilletes.

**Se enseña poco a poco:** silueta, espalda, manos. La cara entera, solo al atraparte. Cómo mejorarlo en Blender está en `07`.

**Se le oye antes de verle:** clic, clic. Más rápido cuanto más cerca.

| Dónde aparece | Qué hace | Qué aprende el jugador |
|---|---|---|
| Túnel del tren, cap. 1 | Sentado enfrente, con la cara vuelta hacia ti. Al salir a la luz, nadie | Que existe |
| Tren que pasa por el cruce, cap. 3 | De pie en un vagón encendido, mirando | Que viaja |
| Telescopio, cap. 4 | En el andén de enfrente. Levanta la cara hacia ti y se cuadra. Al mirar otra vez, no está | Que te ha visto |
| Baño público, cap. 5 | **Primer encuentro de verdad.** Entra detrás de ti y ronda entre el vapor | A esconderse y a distraerlo |
| Espejo de la calle, cap. 5 | Detrás de ti, solo en el espejo. Si no te giras, se inclina sobre tu hombro | Que está cerca |
| Casa de Mio, cap. 6 | Su sombra cruza las puertas de papel. Luego entra: se arrodilla a la mesa, se asoma al armario y deja un billete a tu nombre | Que apagar la luz te salva |
| Laberinto, cap. 7 | Patrulla. Sigue la luz y el ruido | A usar la luz contra él |
| Torii del santuario, cap. 7 | Se queda fuera, mirando | Que hay sitios donde no entra |
| Túnel viejo, cap. 8 | Viene por detrás. Hay que llevarlo a su marca y luego huir en vagoneta | A usar todo lo aprendido |
| Última estación, cap. 8 | Tiende la mano | Que se puede elegir |

### Cómo piensa

**Sentidos.** Ve a 8,5 m en un cono de 44° a cada lado. El farolillo encendido lo multiplica por 2,1 y su resplandor se nota también de reojo. Agacharse lo reduce a la mitad. Te oye a 11 m si corres, a 4 si andas y a 1 si vas agachado; la lluvia tapa casi la mitad.

**Qué hace.** Ronda, sospecha, investiga, registra y persigue. A veces se para y **deja de hacer clic**: está escuchando, y oye bastante mejor. Si viene hacia ti y te paras, se para. Cuando se retira, antes hace una reverencia sin dejar de mirarte.

**Qué aprende en la partida.**
- Un escondite donde ya te encontró es el primero que mira, y ahí agacharse no basta.
- A la tercera piedra ya no va donde cae, sino hacia donde la lanzaste.
- Si siempre escapas corriendo, sale por otro pasillo a cortarte el paso.
- Un farolillo en el suelo lo atrae siempre: se inclina y lo apaga de un soplo.

**Un regulador de tensión** lo aleja si lleva unos cuarenta segundos encima de ti y lo acerca si llevas medio minuto sin saber de él. Lo manda a una zona cercana, nunca a tu posición: no hace trampas. Si te atrapa varias veces seguidas, afloja un poco sin decirlo.

**Al atraparte** el Revisor conserva su posición. La cámara se vuelve hacia él, se oye el picabilletes y la mirada cae de lado hasta el suelo antes del negro. Con sustos suaves queda el fundido sin caída. Vuelves al último punto de guardado sin perder puzles, con cuatro segundos de margen. En la casa, ver al jugador inicia el acercamiento. Solo lo alcanza de cerca con el camino despejado.

Todos los números están en `config/tuning.gd`.

## Capítulos

El paseo mide 1.406 m y el viaje en tren, 1,2 km más. La hora avanza con los pasos.

| Cap. | Lugar y luz | Lo que se hace | La grieta |
|---|---|---|---|
| **1. El tren de la costa** | Vagón con sol, mar y torii en el agua | Leer la carta, mirar el mapa, el billete y la maleta. Primer sello | En el túnel, a oscuras, la mano de Mio y la tuya. Alguien suelta. Al volver la luz hay alguien enfrente |
| **2. Umishima** | Apeadero a mediodía | Llave de cuerda en la oficina → reloj → llave de la estación | El reloj va hacia atrás |
| **3. Los que rezan, los que asustan** | Carretera entre arrozales, **en bici si quieres**. Casona de paja con malvarrosas, sandía en el manantial, granja, noria, altar, parada de autobús | Contar jizos, espantapájaros y espejos: **3-5-2**. Moneda en la granja. Palancas del cruce: arriba, abajo, arriba. *(Soluciones de la primera partida)* | Los espantapájaros se han girado |
| **4. El puente blanco** | De la tarde al oro. Cañas, camioneta, mirador, sandalias, tiras de fiesta | Telescopio con la moneda | Callan las cigarras, dan las 17:42 y **un tren sale del mar por la línea vieja y pasa bajo tus pies** |
| **5. La calle de las campanas** | Puerto con la **escuela**, 120 escalones y calle al anochecer | La lista de clase y la pizarra que alguien escribe a tu espalda. Falta una campanilla: está en el **baño público**, y él entra detrás. Teléfono que suena → canción: hoja, ola, sol, flor → verja de Mio. Se entra en la **heladería** (amuleto y sello) y en el **estudio de fotos** | Diecisiete fotos con él, cada año más cerca. El espejo |
| **6. La casa de Mio** | Interior al anochecer | Marcas de altura, foto, nevera, ceras → cerillas → **farolillo**. El silbato, sobre la radio | Los dibujos son tuyos. La sombra. **La visita**, vista desde el armario |
| **7. Él sigue la luz** | Laberinto de bambú, santuario y bajada con billetes colgados | Encender tres faroles sin que te alcance, tocar la campana. Un mástil con luz, en el centro, orienta desde cualquier pasillo | Habla Mio |
| **8. Las vías bajo el mar** | Túnel viejo, estación en el agua, amanecer | Llevar al Revisor a su marca para abrir la barrera, huir en vagoneta hasta la playa, palancas al revés: abajo, arriba, abajo | La mano otra vez: soltaste tú. La elección |

## La megafonía

El pueblo tiene altavoces en los postes. Siete avisos, cada uno con más datos del viajero que falta:

| Dónde | Aviso |
|---|---|
| Salida de la estación | Buenos días. Esta noche, sin luces, sin teléfono, sin responder |
| Cerca del cruce | Han cruzado 211 vecinos de 212. **Falta un viajero** |
| Mirador | Viaja sin picar |
| Puerto | Lleva un cuaderno. *(«Hablan de mí»)* |
| Final de la calle | Ha contestado al teléfono |
| Bajada del santuario | Lleva un farolillo. **Viene hacia aquí** |
| Estación del mar | Ya no falta nadie |

## Los seis recuerdos

El cuaderno dibuja seis lugares con algo que ya no está: la maleta roja del andén, el sexto espantapájaros, el farol del puente, la sombrilla de la calle, el cuarto cojín y la criatura del santuario. Tocar el hueco devuelve el recuerdo.

## Los sellos

Hay ocho mesas de sello, una por lugar: tren, estación, arrozales, mirador, heladería, casa de Mio, santuario y estación del mar. Junto con los tres finales llenan el cuaderno del menú, que se conserva entre partidas.

## Finales

Una vez elegida la respuesta, la cámara acompaña la despedida en primera persona. En los dos finales de andén pasa del Revisor a Mio. Dentro del tren, el asiento mira a la ventana que da al andén. En los tres la última página del cuaderno conserva el texto, el sello y la opción de volver al menú.

- **Entregar el billete.** El Revisor lo anula y deja un asiento libre. Mio aparece en el andén, al amanecer.
- **Subir al tren.** Ocupas su sitio. Ella despierta en el andén con el cuaderno en las manos.
- **Pedirle el suyo** (solo con los seis recuerdos). Nadie le picó nunca el billete, y por eso no puede bajarse. Al preguntárselo, se baja. Quedan el farol en el suelo, el tren vacío y Mio.

## Siembra y cosecha

| Revelación | Primera pista | Segunda pista |
|---|---|---|
| Los dibujos son tuyos | El cuaderno habla de Mio como de otra persona («Mio dice que…») | Ceras en casa de Mio |
| Fuiste tú quien subió | Billete infantil sin picar en el cuaderno | Libro de turnos: «La criatura no está en el banco» |
| El Revisor no es malo | «No es malo. Es puntual», en la escalera | Dibujo del túnel: los dos sonríen |
| Hay vía bajo el mar | Estación dibujada con cera en el mapa del tren | Nota del puerto y tren bajo el puente |
| Soltaste tú | La mano en el túnel del tren: parece que suelta ella | La misma mano en la última estación |
| Te lleva esperando diecisiete años | La lista de la escuela: «presente» cada verano | El billete del asiento 17, sobre el altar |
| Se le puede preguntar a él | «Todos picados. Falta el mío» | El sexto recuerdo: «Fue amable» |

## Medidas del espacio

Jugador de 1,72 m, agachado 1,05. Pasos de 2,4 m o más. Puertas de 2,05 m. Laberinto de 7 × 7 celdas de 6 m, con varias vueltas y solo dos callejones sin salida.

## El asiento de enfrente

Durante el primer túnel vuelve la mano. Baja el ambiente y desde el asiento aún vacío llegan dos golpes de perforadora. Solo entonces se deja ver el Revisor. Con sustos fuertes desactivados se omite el acento musical de esa aparición. La segunda visión de la mano al final da sentido a la primera.


## Sección para tambien mejorar otras cosas
La mano que me coje, se corta y es algo raro, que de mas miedo y susto al aparecer.