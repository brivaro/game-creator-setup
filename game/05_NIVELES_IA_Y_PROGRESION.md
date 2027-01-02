# 05 — Historia, capítulos y el Revisor

> Contiene la historia completa, finales incluidos.

El paso a nivel permite volver a la estación y a la máquina después del tren. Las barreras se levantan al quedar libre la vía si se han resuelto las palancas. La gata sigue el último hito alcanzado incluso cuando quedan pistas opcionales atrás.

## La historia

**Antes.** Hace diecisiete veranos, una criatura de siete años pasaba las vacaciones con su tía Mio, jefa de estación de Umishima. Una noche vio luces, creyó que era un tren y subió. No llevaba el billete picado. Mio se cambió por ella: se sentó en su sitio. Oficialmente, desapareció a las 17:42.

**Ahora.** Esa criatura eres tú. Recibes una carta con la letra de Mio y matasellos de hace tres días: «Trae el cuaderno. Donde algo no coincida, ahí estuve yo. O estuviste tú».

**El lugar.** Una vez al año, en la Noche de la Marea de Verano, el pueblo cruza el puente y deja la isla vacía. Hay tres normas: no encender luces, no coger el teléfono y no responder si te piden el billete. El mar devuelve entonces el tren de una línea cerrada en 1961.

**La verdad.** Los dibujos del cuaderno no son de Mio: son tuyos. El Revisor no te llevó: soltaste la mano de Mio y le diste la tuya a él.

**Los otros.** Cinco viajeros de 1961 siguen dentro de su abrigo: Hana, Genzo, Kiyo, Satoru y Otsune. Son las manos que asoman. Cada uno perdió algo en la isla, y si se lo devuelves, suelta.

## El Revisor

Es el cobrador de un tren que se hundió en 1961 y que no llega nunca. Busca al único pasajero sin picar. Es educado, puntual y va despacio.

**Aspecto:** un ahogado de más de dos metros con uniforme de ferroviario empapado, descalzo, que arrastra una pierna. La cara está empapelada de billetes mojados: por dos agujeros de picar asoman unos ojos turbios, y otro billete le tapa la boca. Debajo hay demasiados dientes. Por la abertura del abrigo se agarran las manos de los que iban en el tren. Lleva un farol de luz verde azulada y un picabilletes.

**Se enseña poco a poco:** silueta, espalda, manos. La cara entera, solo al atraparte. Cómo mejorarlo en Blender está en `07`.

**Cómo se mueve:** la cadera cae sobre la pierna mala, el tronco llega tarde a cada giro y el abrigo empapado pesa, choca con las piernas y sigue cuando él se para. Los pies no patinan. Si te persigue desde más de 7,5 m deja de ser un señor: cruje, se dobla y corre a cuatro apoyos con el farol por delante y las manos de los viajeros corriendo debajo. A 3,4 m se levanta para cogerte, y esos instantes son tu margen. Si te pierde, se estira el uniforme.

**Se le oye antes de verle:** clic, clic. Más rápido cuanto más cerca.

| Dónde aparece | Qué hace | Qué aprende el jugador |
|---|---|---|
| Túnel del tren, cap. 1 | Sentado enfrente, con la cara vuelta hacia ti. Al salir a la luz, nadie | Que existe |
| Tren que pasa por el cruce, cap. 3 | De pie en un vagón encendido, mirando | Que viaja |
| Telescopio, cap. 4 | En el andén de enfrente. Levanta la cara hacia ti y se cuadra. Al mirar otra vez, no está | Que te ha visto |
| Arrozales, cap. 3 | Te tumba de un golpe al cruzar la verja. Del suelo solo se ven sus pies. **Esa noche entra en la casona** donde despiertas con siete años, y te sigue por la carretera | Que de niño ya le conocías |
| Bajo el puente, cap. 4 | Anda por encima de tu cabeza, tabla a tabla, y se para cuando te paras | Que sabe dónde estás |
| Baño público, cap. 5 | **Primer encuentro de verdad.** Entra detrás de ti y ronda entre el vapor | A esconderse y a distraerlo |
| Espejo de la calle, cap. 5 | Detrás de ti, solo en el espejo. Si no te giras, se inclina sobre tu hombro | Que está cerca |
| Callejón, cap. 5 | Al otro lado de las casas, a tu misma altura | Que no hay atajo sin él |
| Casa de Mio, cap. 6 | Su sombra cruza las puertas de papel. Luego entra: se arrodilla a la mesa, **abre el armario donde estás**, te pasa la mano por delante de la cara y deja un billete a tu nombre. Se va con tu vela | Que apagar la luz y no moverse te salva |
| La mesa puesta, cap. 7 | Viene de calle abajo cuando se apagan las velas y revisa a los comensales uno a uno | A hacerse pasar por uno de ellos |
| Laberinto, cap. 7 | Patrulla. Sigue la luz y el ruido | A usar la luz contra él |
| Torii del santuario, cap. 7 | Se queda fuera, mirando | Que hay sitios donde no entra |
| Túnel viejo, cap. 8 | Viene por detrás. Hay que llevarlo a su marca y luego huir en vagoneta | A usar todo lo aprendido |
| Depósito del túnel, cap. 8 | Pasa por delante del cristal mientras tú estás agachado tras el mostrador | Que allí guarda lo que le falta |
| Última estación, cap. 8 | Tiende la mano | Que se puede elegir |

### Cómo piensa

**Sentidos.** Ve a 8,5 m en un cono de 44° a cada lado. El farolillo encendido lo multiplica por 2,1 y su resplandor se nota también de reojo. Agacharse lo reduce a la mitad. Te oye a 11 m si corres, a 4 si andas y a 1 si vas agachado; la lluvia tapa casi la mitad.

**Qué hace.** Ronda, sospecha, investiga, registra y persigue. A veces se para y **deja de hacer clic**: está escuchando, y oye bastante mejor. Si viene hacia ti y te paras, se para. Cuando se retira, antes hace una reverencia sin dejar de mirarte.

**Qué aprende en la partida.**
- Un escondite donde ya te encontró es el primero que mira, y ahí agacharse no basta.
- A la tercera piedra ya no va donde cae, sino hacia donde la lanzaste.
- Si siempre escapas corriendo, sale por otro pasillo a cortarte el paso.
- Un farolillo en el suelo lo atrae siempre: se inclina y lo apaga de un soplo.

**De cerca.** Si registra justo donde estás, se calla, se arrodilla y alarga la mano hasta un palmo de tu cara (`close_call.gd`). Si hay puerta, primero pasa las uñas por las tablas y la corre despacio. Moverte o tener luz te delata; quieto y a oscuras, se levanta, cierra y se va lejos. Pasa en cualquier escondite del juego, como mucho una vez cada 75 segundos.

**Un regulador de tensión** lo aleja si lleva unos cuarenta segundos encima de ti y lo acerca si llevas medio minuto sin saber de él. Lo manda a una zona cercana, nunca a tu posición: no hace trampas. Si te atrapa varias veces seguidas, afloja un poco sin decirlo.

**Al atraparte** hay cuatro escenas, de dos a tres segundos y en un solo plano. Se elige la que casa con cómo te pilla y no se repite la anterior:

- **De frente:** te sujeta la cabeza con las dos manos, pica y se le levanta el billete de la boca.
- **Por la espalda**, si no le mirabas: una mano entra por el hombro, el picabilletes suena junto al oído y te gira despacio hacia su cara.
- **Desde el abrigo**, si estabas agachado o escondido: te encuentran los que lleva dentro y te meten con ellos. Lo último que se ve es el forro lleno de billetes picados.
- **Por encima**, si venía a cuatro patas: te tumba y pone la cara sobre la tuya.

Con sustos suaves quedan el picabilletes y un fundido. En tranquilo no te atrapa: pica, hace la reverencia y se va por su pie. Vuelves al último punto de guardado sin perder puzles, con cuatro segundos de margen, y él reaparece a 18 m o más de ti. En la casa, ver al jugador inicia el acercamiento. Solo lo alcanza de cerca, a su misma altura y con el camino despejado.

Todos los números están en `config/tuning.gd`.

## Capítulos

El paseo mide 1.406 m y el viaje en tren, 1,2 km más. La hora avanza con los pasos.

| Cap. | Lugar y luz | Lo que se hace | La grieta |
|---|---|---|---|
| **1. El tren de la costa** | Vagón con sol, mar y torii en el agua | Leer la carta, mirar el mapa, el billete y la maleta. Primer sello | En el túnel, a oscuras, la mano de Mio y la tuya. Alguien suelta. Al volver la luz hay alguien enfrente |
| **2. Umishima** | Apeadero a mediodía | Llave de cuerda en la oficina → reloj → llave de la estación | El reloj va hacia atrás |
| **3. Los que rezan, los que asustan** | Carretera entre arrozales, **en bici si quieres**. Casona de paja con malvarrosas, sandía en el manantial, granja, noria, altar, parada de autobús | Contar jizos, espantapájaros y espejos: **3-5-2**. Moneda en la granja. Palancas del cruce: arriba, abajo, arriba. *(Soluciones de la primera partida)* | Los espantapájaros se han girado, y se arriman a la cuerda cuando no los miras. Al cruzar la verja, **la noche de la cosecha** |
| **4. El puente blanco** | De la tarde al oro. Puente viejo de hierro, obras con lonas, mirador, sandalias y una feria abandonada a medio montar. *Por debajo*, la pasarela de servicio | Telescopio con la moneda | Callan las cigarras, dan las 17:42 y **un tren sale del mar por la línea vieja y pasa bajo tus pies** |
| **5. La calle de las campanas** | Puerto con la **lonja** y la **escuela**, 120 escalones y calle al anochecer. *Por detrás*, el callejón de las cocinas | La lista de clase y la pizarra que alguien escribe a tu espalda. Falta una campanilla: está en el **baño público**, y él entra detrás. Teléfono que suena → canción: hoja, ola, sol, flor → verja de Mio. Se entra en la **heladería** (amuleto y sello) y en el **estudio de fotos** | Diecisiete fotos con él, cada año más cerca. El espejo |
| **6. La casa de Mio** | Interior al anochecer | Marcas de altura, foto, nevera, ceras → cerillas → **farolillo**. El silbato, sobre la radio | Los dibujos son tuyos. La sombra. **La visita**, vista desde el armario |
| **7. Él sigue la luz** | La calle otra vez, de noche; laberinto de bambú, santuario y bajada con billetes colgados | **Volver a por velas a la mesa puesta**, encender tres faroles sin que te alcance, tocar la campana. Un mástil con luz, en el centro, orienta desde cualquier pasillo | Habla Mio |
| **8. Las vías bajo el mar** | Túnel viejo, estación en el agua, amanecer | Llevar al Revisor a su marca para abrir la barrera, huir en vagoneta hasta la playa, palancas al revés: abajo, arriba, abajo | La mano otra vez: soltaste tú. La elección |

## La noche de la cosecha

Es el primer miedo fuerte y llega hacia el minuto quince, cuando todo era sol. Dura de seis a ocho minutos la primera vez.

1. **El golpe.** Al cruzar la verja recién abierta se calla el campo, suena un clic a tu espalda y paja que roza. Caes de lado. Unos pies descalzos y mojados se acercan y se paran.
2. **Despertar** en la casona de paja, de noche y con siete años: ojos a un metro, pasos cortos, todo alto.
3. **La casa a solas.** Puertas atrancadas por fuera, brasas, un segundo futón con la kokeshi de Hana, un cuaderno de 1961, una trampilla sin asidero. Pasos arriba, donde no hay nadie.
4. **El desván.** Se sube por una cómoda con peldaños. Por el ventanuco se ve venir una luz fría por la carretera. El asidero cuelga allí; en otras partidas, en otro poste.
5. **«Con permiso. Falta un menor en la lista.»** Al cogerlo, él entra. Ronda la planta baja, se agacha en las puertas, se para al pie de la escalera y mira arriba. Nunca sube. Hay cinco escondites y un anillo de cuartos para rodearlo. Las tarimas que crujen le avisan.
6. **La trampilla** suena en toda la casa. Debajo se gatea: su farol se cuela por las rendijas y se para justo encima. Cuando parece que ha pasado, un ojo mira por una tabla.
7. **La carretera.** Una bici más grande que tú, 150 metros, los espantapájaros volviendo la cabeza y algo que corre por el arrozal a tu lado. Él sale nueve segundos después.
8. **Vuelve el día** al tocar la verja: las cinco menos diez, el candado en la mano y, en el asfalto, unas pisadas mojadas muy pequeñas.

Lo dirige `src/world/night_fall.gd`. Mientras dura, lo de día calla y lo de la noche existe (`GameState.off_duty`). Se guarda al despertar, al abrir la trampilla y al salir.

## Salirse del camino

La línea principal va de la estación al mar. Alrededor hay sitios que no hacen falta para terminar y que cuentan la otra mitad:

| Sitio | Cómo se entra | Qué hay |
|---|---|---|
| Pasarela bajo el puente, cap. 4 | Portezuela en la baranda, entre las lonas de las obras | Cuarto del guarda: su libro, 18 rayas y el **reloj de Genzo**. Alguien anda por encima y una puerta que dejaste abierta está cerrada |
| Lonja y cámara de hielo, cap. 5 | Desde el camino o desde el muelle | Cinco tablillas con los nombres. La puerta se cierra. Al salir hay un chubasquero de más en el perchero |
| Sala de música y patio de la escuela, cap. 5 | Por la puerta del fondo de la entrada | La canción en la pizarra, retratos que bajan la mirada y la **armónica de Satoru**. Al cogerla arranca un metrónomo |
| Callejón, cap. 5 | Cerrojo en la trasera del baño | Caldera encendida, la **comida de Kiyo** y él andando al otro lado de las casas. Sale junto a la escalera |
| Rincones del laberinto, cap. 7 | Los dos callejones sin salida y las vueltas largas | Muñecas colgadas, una mesa para dos, el pozo y la **peineta de Otsune** |
| Depósito de objetos perdidos, cap. 8 | Dos puertas en el túnel, antes de la barrera | Cinco bandejas con nombre y dieciséis relojes parados a las 17:42 |

## Los cinco viajeros

| Quién | Qué perdió | Dónde está |
|---|---|---|
| Hana, 7 años | Kokeshi | Sobre el segundo futón de la casona, la noche de la cosecha |
| Genzo | Reloj de bolsillo | Cuarto del guarda, bajo el puente |
| Kiyo | Caja de comida | Callejón, tras la caldera del baño |
| Satoru | Armónica | Sala de música de la escuela |
| Otsune | Peineta | Callejón sin salida del laberinto |

Se devuelven en las bandejas del depósito. Cada devolución para un reloj, le quita una mano del abrigo y a él un 3 % de fuerza. Con los cinco se hace el silencio y, si además tienes los seis recuerdos, se abre el cuarto final.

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

Hay ocho mesas de sello, una por lugar: tren, estación, arrozales, mirador, heladería, casa de Mio, santuario y estación del mar. Junto con los cuatro finales llenan el cuaderno del menú, que se conserva entre partidas.

## Finales

Una vez elegida la respuesta, la cámara acompaña la despedida en primera persona. En los finales de andén pasa del Revisor a Mio. Dentro del tren, el asiento mira a la ventana que da al andén. En todos la última página del cuaderno conserva el texto, el sello y la opción de volver al menú.

- **Entregar el billete.** El Revisor lo anula y deja un asiento libre. Mio aparece en el andén, al amanecer.
- **Subir al tren.** Ocupas su sitio. Ella despierta en el andén con el cuaderno en las manos.
- **Pedirle el suyo** (solo con los seis recuerdos). Nadie le picó nunca el billete, y por eso no puede bajarse. Al preguntárselo, se baja. Quedan el farol en el suelo, el tren vacío y Mio.
- **Que bajen todos** (con los seis recuerdos y los cinco objetos devueltos; se elige en la segunda puerta del tren). Los cinco bajan sin que se les vea: pisadas mojadas que aparecen una a una, cada una con su paso, y una luz a la altura de la mano con lo que se les devolvió. Él se cuadra, se inclina y se deshace, y su farol deja de ser frío. Corte al tren de la mañana: van siete, y en la rejilla hay una gorra que nadie reclama.

En los otros finales, quien no ha recuperado lo suyo sigue sentado dentro del tren.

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

## La mano

Se ve dos veces. En el primer túnel, la mano de Mio resbala y se va; y cuando ya no queda nadie, otra mano, mojada y enorme, sube de lo negro y se cierra en tu muñeca. Al volver la luz suenan dos golpes de perforadora en el asiento de enfrente y el Revisor está ahí.

En la última estación se ve entera: la mano pequeña se abre sola y va hacia la que esperaba abierta.

Con sustos suaves la tercera mano solo se posa.
