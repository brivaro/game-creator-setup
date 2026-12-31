# Guion de voces ES / EN

> Hoja generada con `python3 tools/export_vo_script.py` desde `config/i18n/strings.csv`: se edita el CSV, no este fichero.

198 líneas y unos 13 minutos por idioma, calculados por tiempo de lectura.

Cada grabación va en `assets/audio/vo/<es|en>/<clave>.ogg`, por ejemplo `assets/audio/vo/es/vo.ch6.knock.ogg`. El juego la usa en cuanto existe, sin tocar código, y alarga el subtítulo si la voz dura más. Las líneas sin fichero salen solo como subtítulo.

Formato: OGG Vorbis, mono, 48 kHz, −16 LUFS, pico máximo −1,5 dBTP, menos de 40 ms de silencio al principio y al final. Sin reverberación grabada: la pone el juego. Si una voz se hace con IA, el modelo, la versión y la licencia se apuntan en `CREDITS.md`.

## Protagonista (166)

Edad y género abiertos. Habla para sí, bajo y seco. Nunca explica lo que ya se ve.

| Clave | Español | English |
|---|---|---|
| `vo.ch1.seat_1` | La letra es suya. El matasellos, de hace tres días. | It's her handwriting. The postmark is three days old. |
| `vo.ch1.seat_1.again` | Otra vez la carta. Otra vez, de hace tres días. | The letter again. Three days old. Again. |
| `vo.ch1.seat_2` | Mi tía Mio desapareció en Umishima hace diecisiete veranos. | My aunt Mio disappeared in Umishima seventeen summers ago. |
| `vo.ch1.seat_2.again` | Mi tía Mio desapareció hace diecisiete veranos. Eso no cambia nunca. | My aunt Mio disappeared seventeen summers ago. That part never changes. |
| `vo.ch1.seat_3` | Me pide que traiga el cuaderno. Lo guardé todo este tiempo sin abrirlo. | She asks me to bring the notebook. I kept it all this time and never opened it. |
| `vo.ch1.map` | La línea termina en Umishima. Alguien ha dibujado con cera una estación más, en medio del mar. | The line ends at Umishima. Someone drew one more station in crayon, out in the sea. |
| `vo.ch1.ticket_1` | Un billete infantil. Sin picar. | A child's ticket. Never punched. |
| `vo.ch1.ticket_1.again` | El billete. Esta vez pesa más. | The ticket. It feels heavier this time. |
| `vo.ch1.ticket_2` | Estaba entre las tapas del cuaderno. ¿Por qué lo guardaría Mio? | It was tucked inside the notebook cover. Why would Mio keep it? |
| `vo.ch1.rack` | Solo traigo una muda. No pensaba quedarme. | I only packed a change of clothes. I wasn't planning to stay. |
| `vo.ch1.tunnel` | Hay alguien sentado enfrente. | There's someone sitting across from me. |
| `vo.ch1.tunnel.again` | Sé quién se ha sentado enfrente. No voy a mirar. | I know who's sitting across from me. I'm not going to look. |
| `vo.ch1.after_tunnel` | No. No hay nadie. Juraría que no ha subido nadie más. | No. Nobody. I could swear no one else got on. |
| `vo.ch1.after_tunnel.again` | He mirado. | I looked. |
| `vo.ch1.torii` | El torii del agua. De eso sí me acuerdo. | The torii in the water. That, I do remember. |
| `vo.ch2.arrive` | Qué calor. Y ni un alma en el andén. | This heat. And not a soul on the platform. |
| `vo.ch2.arrive.again` | Este calor ya lo conozco. | I know this heat. |
| `vo.ch2.train_leaves` | Se va vacío. Ni siquiera he visto al maquinista. | It leaves empty. I never even saw the driver. |
| `vo.ch2.platform_clock` | Las 17:42. Está parado... pero el péndulo se mueve. | 17:42. It's stopped... but the pendulum is swinging. |
| `vo.ch2.platform_clock.again` | Las 17:42. Claro. | 17:42. Of course. |
| `vo.ch2.door_locked` | Cerrada con llave. La oficina parece abierta. | Locked. The office looks open, though. |
| `vo.ch2.clock_need` | Sin cuerda. La llave de dar cuerda no está en su sitio. | It's wound down. The winding key is missing. |
| `vo.ch2.clock_wound_1` | Ya anda. Algo ha caído de la caja. | There, it's running. Something fell out of the case. |
| `vo.ch2.clock_wound_2` | Va hacia atrás. | It's running backwards. |
| `vo.ch2.key_wind` | La llave del reloj. Mio la escondía cada vez en un sitio. | The clock key. Mio hid it somewhere different every time. |
| `vo.ch2.key_station` | La llave de la estación, con su etiqueta roja. | The station key, red tag and all. |
| `vo.ch2.phone` | No da línea. Solo se oye el mar. | No dial tone. Only the sea. |
| `vo.ch2.vending` | Todo agotado menos una bebida que no conozco. | All sold out except one drink I don't recognise. |
| `vo.ch2.mailbox` | Dentro hay una carta con mi nombre. Sin sello. Mejor no. | There's a letter inside with my name on it. No stamp. Better not. |
| `vo.ch2.leave` | Al otro lado del puente está el pueblo. Y la casa de Mio. | The village is across the bridge. And Mio's house. |
| `vo.ch3.start` | Huele a arroz verde y a gasoil. Como entonces. | It smells of green rice and diesel. Just like back then. |
| `vo.ch3.start.again` | El mismo camino. Algo está cambiado de sitio. | The same road. Something's been moved. |
| `vo.ch3.jizo` | Tres jizos. Alguien les ha cambiado los baberos hace muy poco. | Three jizo. Someone changed their bibs very recently. |
| `vo.ch3.scarecrow_1` | ¿Ese espantapájaros no miraba al otro lado? | Wasn't that scarecrow facing the other way? |
| `vo.ch3.scarecrow_2` | Se han girado. Todos. | They've turned. All of them. |
| `vo.ch3.mirror_return` | Esta vez no voy a mirar atrás. | This time I’m not looking back. |
| `vo.ch3.mirror` | En el espejo no viene nadie. Detrás tampoco. | No one coming in the mirror. No one behind me either. |
| `vo.ch3.farm` | El ventilador está encendido y el té, templado. Se han ido hoy. | The fan is on and the tea's still warm. They left today. |
| `vo.ch3.coin` | Una moneda olvidada en el cajetín. Me vendrá bien. | A coin left in the tray. That could be useful. |
| `vo.ch3.lock_hint` | Tres ruedas. En el cuaderno había una adivinanza sobre contar. | Three dials. There was a counting riddle in the notebook. |
| `vo.ch3.lock_open` | Contar por el camino. Lo escribió para mí. | Counting on the way. She wrote it for me. |
| `vo.ch3.canal` | Hay carpas en la acequia. Todas nadan hacia el mismo lado: hacia fuera. | There are carp in the channel. All swimming the same way: out. |
| `vo.ch3.stand` | Verdura de hoy y una hucha. Nadie vigila. Aquí nunca hizo falta. | Fresh today, and a tin for the money. No one watching. No one ever needed to. |
| `vo.ch3.ramune` | Ramune en la acequia. Mio lo ponía a enfriar justo aquí. | Ramune in the channel. Mio used to leave it to cool right here. |
| `vo.ch3.hokora` | El altar del camino. Alguien ha cambiado el agua esta mañana. | The roadside shrine. Someone changed the water this morning. |
| `vo.ch3.bus` | El último autobús, a las cinco. El siguiente, mañana. Hoy lo han tachado todo. | Last bus at five. Next one tomorrow. Today, everything's crossed out. |
| `vo.ch3.crossing` | La barrera está bajada y no viene ningún tren. | The barrier's down and there's no train coming. |
| `vo.ch3.levers_hint` | Las palancas del guardabarreras. Cada una lleva sus rayas pintadas. | The signal levers. Each one has its painted stripes. |
| `vo.ch3.levers_solved` | Ha subido. Rápido, antes de que cambie de idea. | It's up. Quick, before it changes its mind. |
| `vo.ch3.train_empty` | Ese tren iba con las luces encendidas. Y había alguien de pie, mirándome. | That train had its lights on. And someone was standing there, watching me. |
| `vo.ch3.train_empty.again` | Me ha saludado. La otra vez no lo hizo. | He waved. He didn't do that last time. |
| `vo.ch3.melon` | Una sandía en el manantial. Para cuando vuelvan, supongo. | A watermelon in the spring. For when they get back, I suppose. |
| `vo.ch3.ring` | El flotador de alguien. Va contra la corriente. | Someone's swim ring. It's drifting upstream. |
| `vo.ch3.bike` | La bici de Mio. En la cesta aún está mi pegatina. | Mio's bike. My sticker's still on the basket. |
| `vo.ch3.bike_walk` | «Bicis a pie». La dejo aquí. | "Walk your bikes." I'll leave it here. |
| `vo.ch4.start` | Lo crucé una vez en sueños, a hombros de alguien. | I crossed this asleep once, on someone's shoulders. |
| `vo.ch4.start.again` | A hombros de Mio. Ahora lo sé. | On Mio's shoulders. I know that now. |
| `vo.ch4.flowers` | Diecisiete ramos. Uno por verano. El último aún está fresco. | Seventeen bouquets. One per summer. The last is still fresh. |
| `vo.ch4.rods` | Las cañas siguen echadas. Algo tira de una. Despacio. | The lines are still in the water. Something's pulling on one. Slowly. |
| `vo.ch4.truck_1` | La cómoda. Los futones. El altar de la familia. | The dresser, the futons. The family altar. |
| `vo.ch4.truck_2` | Nadie se lleva el altar para una sola noche. | No one takes the altar for just one night. |
| `vo.ch4.sandals` | Doce pares, bien colocados. Todos mirando al agua. | Twelve pairs, neatly placed. All facing the water. |
| `vo.ch4.scope_need` | Va con monedas. | It takes coins. |
| `vo.ch4.scope_1` | La estación. El banco donde dejé la maleta... | The station. The bench where I left my bag... |
| `vo.ch4.scope_2` | Hay alguien en el andén. Lleva gorra. Está mirando hacia aquí. | Someone's on the platform. Wearing a cap. Looking this way. |
| `vo.ch4.scope_2.again` | Ahí está. Ya me estaba buscando él a mí. | There he is. He was already looking for me. |
| `vo.ch4.scope_3` | Ya no está en el andén. | He's not on the platform any more. |
| `vo.ch4.bell_1` | Se han callado las cigarras. | The cicadas have stopped. |
| `vo.ch4.bell_2` | Las 17:42. | 17:42. |
| `vo.ch4.sea_train_1` | Un tren. Allí. En el agua. | A train. Over there. On the water. |
| `vo.ch4.sea_train_2` | Esa línea lleva cerrada desde 1961. | That line has been closed since 1961. |
| `vo.ch4.viaduct` | La línea vieja. Sale del mar y vuelve al mar. | The old line. It comes out of the sea and goes back into it. |
| `vo.ch5.harbour` | Todas las barcas amarradas. No se fueron por mar. | Every boat still moored. They didn't leave by sea. |
| `vo.ch5.stairs` | Ciento veinte escalones. Los contaba con ella. | A hundred and twenty steps. I used to count them with her. |
| `vo.ch5.top` | El sol se va. Aquí olía a hielo raspado y a sal. | The sun's going. This place used to smell of shaved ice and salt. |
| `vo.ch5.phone_ring` | Está sonando. En un pueblo vacío. | It's ringing. In an empty village. |
| `vo.ch5.phone_ring.again` | Ya voy. Ya voy. | Coming. I'm coming. |
| `vo.ch5.phone_3` | Conozco esa voz. | I know that voice. |
| `vo.ch5.furin_wrong` | No era así. | That's not how it went. |
| `vo.ch5.furin_solved` | La canción de Mio. Al final de la calle se ha descorrido un cerrojo. | Mio's song. A bolt just slid open at the end of the street. |
| `vo.ch5.gate_locked` | La verja de Mio. Cerrada por dentro. | Mio's gate. Bolted from the inside. |
| `vo.ch5.mirror_1` | Hay alguien detrás de mí. | There's someone behind me. |
| `vo.ch5.mirror_2` | ...No. Solo en el espejo. | ...No. Only in the mirror. |
| `vo.ch5.receipt` | Dos hielos raspados. 17:42. La fecha es de hace diecisiete años y la tinta está húmeda. | Two shaved ices. 17:42. The date is seventeen years ago and the ink is wet. |
| `vo.ch5.ice_1` | Dos hielos raspados. Uno ya es agua. | Two shaved ices. One's just water now. |
| `vo.ch5.ice_2` | El otro lo acaban de servir. | The other was only just served. |
| `vo.ch5.fan` | El ventilador gira. No está enchufado. | The fan's turning. It isn't plugged in. |
| `vo.ch5.amulet` | Un amuleto. «Para un viaje sin percances». | A charm. "For a journey without mishap." |
| `vo.ch5.photos_1` | Una foto del pueblo cada verano. | A photo of the village every summer. |
| `vo.ch5.photos_2` | Al fondo, siempre el mismo hombre. Cada año, un paso más cerca. | The same man at the back, always. Every year, one step closer. |
| `vo.ch5.photos_3` | La de este verano está vacía. Solo hay una silla. | This summer's is empty. Just a chair. |
| `vo.ch5.studio` | Está cargada. Y enfocada hacia la silla. | It's loaded. And focused on the chair. |
| `vo.ch5.temari` | Mi pelota. | That's my ball. |
| `vo.ch5.pa_reply` | Hablan de mí. | They mean me. |
| `vo.ch5.school` | La escuela del puerto. Huele a tiza mojada. | The harbour school. It smells of wet chalk. |
| `vo.ch5.desk` | Mi pupitre. Solo vine un verano, y la cartera está seca. | My desk. I only came for one summer, and the bag is dry. |
| `vo.ch5.board` | Diecisiete rayas. Una por verano. | Seventeen strokes. One for each summer. |
| `vo.ch5.board_seat` | Eso no estaba. Mi sitio, rodeado en rojo. | That wasn't there. My seat, circled in red. |
| `vo.ch5.board_man` | Se ha dibujado a sí mismo. Está aquí dentro. | He drew himself. He's in here. |
| `vo.ch6.enter` | ¿Mio? | Mio? |
| `vo.ch6.enter.again` | Ya he llegado, Mio. | I'm home, Mio. |
| `vo.ch6.door_shut` | La puerta. Yo no la he cerrado. | The door. I didn't close it. |
| `vo.ch6.marks` | Las marcas de mi altura. La última, siete años. Y otra más arriba, de hoy. Coincide. | My height marks. The last one, seven years old. And another higher up, from today. It matches. |
| `vo.ch6.photo` | Mio, con el uniforme de jefa de estación. De la mano lleva a un crío con un farolillo. Soy yo. | Mio in her stationmaster's uniform. She's holding hands with a kid with a lantern. It's me. |
| `vo.ch6.crayons_1` | Mis ceras. Azul marino, rojo torii, negro gorra. | My crayons. Sea blue, torii red, cap black. |
| `vo.ch6.crayons_2` | Los dibujos del cuaderno no son de Mio. Son míos. | The drawings in the notebook aren't Mio's. They're mine. |
| `vo.ch6.crayons_3` | Yo estuve aquí aquella noche. | I was here that night. |
| `vo.ch6.shadow` | Hay alguien en el corredor. | There's someone out on the porch. |
| `vo.ch6.matches` | Cerillas. Quedan pocas. | Matches. Not many left. |
| `vo.ch6.lantern_need` | El farolillo de la foto. Necesito algo con que encenderlo. | The lantern from the photo. I need something to light it with. |
| `vo.ch6.lantern_1` | Pesa menos de lo que recordaba. | It's lighter than I remember. |
| `vo.ch6.lantern_1.again` | Hola otra vez. | Hello again. |
| `vo.ch6.lantern_2` | Con esto veré el camino. Y él me verá a mí. | With this I'll see the way. And he'll see me. |
| `vo.ch6.exit_dark` | Ahí fuera no se ve nada. No voy a salir a oscuras. | It's pitch black out there. I'm not going out without a light. |
| `vo.ch6.whistle_1` | El silbato de Mio. | Mio's whistle. |
| `vo.ch6.whistle_2` | Cuando lo tocaba, se cuadraban hasta los revisores. | When she blew it, even the conductors stood to attention. |
| `vo.ch6.hide` | Ha abierto. Está dentro de casa. | He opened it. He's inside the house. |
| `vo.ch7.garden` | El camino del santuario. Mio me hizo prometer que nunca lo haría de noche. | The shrine path. Mio made me promise never to take it at night. |
| `vo.ch7.maze` | Clic, clic. Está picando el aire. Está dentro. | Click, click. He's punching the air. He's in there. |
| `vo.ch7.maze.again` | Clic, clic. ¿Tú también te acuerdas? | Click, click. Do you remember too? |
| `vo.ch7.rule` | Si se gira, apago el farolillo y me agacho junto al bambú. | If he turns, I put out the lantern and crouch by the bamboo. |
| `vo.ch7.jizo` | Los jizos miran hacia algo. Antes miraban a otro lado. | The jizo are looking at something. They were facing elsewhere before. |
| `vo.ch7.lantern_1` | Uno. Lo ha visto. Viene. | One. He saw that. He's coming. |
| `vo.ch7.lantern_2` | Dos. Me tiemblan las manos. | Two. My hands are shaking. |
| `vo.ch7.lantern_3` | Tres. Se ha abierto algo hacia el sur. | Three. Something opened to the south. |
| `vo.ch7.lantern_off` | Necesito mi farolillo encendido para prenderlo. | I need my own lantern lit to light this one. |
| `vo.ch7.shrine` | Aquí el aire es distinto. No se atreve a cruzar el torii. | The air is different here. He won't cross the torii. |
| `vo.ch7.water` | El agua está helada. Me despeja. | The water's ice cold. It clears my head. |
| `vo.ch7.bell_3` | Mio. | Mio. |
| `vo.ch7.gate` | El portón cede. Detrás se oye el mar. | The gate gives. I can hear the sea beyond it. |
| `vo.ch7.tickets_1` | Billetes. Cientos. Todos picados. | Tickets. Hundreds of them. All punched. |
| `vo.ch7.tickets_2` | Falta el mío. | Mine is the one missing. |
| `vo.ch7.pinwheels` | Se paran cuando me acerco. | They stop when I come close. |
| `vo.ch7.bike_echo` | Ese timbre es el de la bici. Y la bici está al otro lado del puente. | That's the bike's bell. And the bike is across the bridge. |
| `vo.ch8.tunnel` | El túnel de la línea vieja. La que ya no existe. | The old line's tunnel. The line that no longer exists. |
| `vo.ch8.luggage` | Equipaje sin recoger. Alguien le quita el polvo. | Unclaimed luggage. Someone keeps it dusted. |
| `vo.ch8.drawing_train` | Mi tren. Lo dibujé aquí. A oscuras. | My train. I drew it here. In the dark. |
| `vo.ch8.drawing_hands` | El hombre de la gorra y yo. Sonreímos los dos. | The man in the cap, and me. We're both smiling. |
| `vo.ch8.behind` | Viene por detrás. Los huecos de la pared. Ahora. | He's coming up behind me. The gaps in the wall. Now. |
| `vo.ch8.exit` | Aire. Sal. Lo he dejado atrás. | Air. Salt. I've left him behind. |
| `vo.ch8.station` | La estación que dibujé con cera. | The station I drew in crayon. |
| `vo.ch8.station.again` | La estación que dibujé. La he dibujado muchas veces. | The station I drew. I've drawn it many times. |
| `vo.ch8.levers` | Las mismas palancas. Pero aquí todo va al revés. | The same levers. But here, everything runs backwards. |
| `vo.ch8.train` | Ahí viene. Con la marea. | Here it comes. With the tide. |
| `vo.ch8.choose` | Puedo devolverle el billete. O puedo subir. | I can hand back the ticket. Or I can get on. |
| `vo.ch8.choose.again` | ¿Y si esta vez pregunto? | What if I ask, this time? |
| `vo.ch8.gate` | Una barrera. Y dos huellas pintadas en la vía, para unos pies muy grandes. | A barrier. And two footprints painted on the track, for very large feet. |
| `vo.ch8.gate_open` | Se ha parado en su sitio. Se abre. | He stopped on his spot. It's opening. |
| `vo.ch8.handcar` | Va a hacer un ruido de mil demonios. | This is going to make one hell of a racket. |
| `vo.end.give_1` | No he perdido este tren. Es que nunca fue el mío. | I didn't miss this train. It was never mine. |
| `vo.end.give_4` | Ciento veinte. Bájalos conmigo. | A hundred and twenty. Walk them with me. |
| `vo.end.board_1` | Ahora me toca a mí cambiar de sitio. | My turn to trade places. |
| `vo.end.board_2` | En el andén, una mujer con uniforme se despierta con el sol en la cara. | On the platform, a woman in uniform wakes with the sun on her face. |
| `vo.end.board_3` | Tiene un cuaderno en las manos. En la última hoja, un tren y alguien que dice adiós. | There's a notebook in her hands. On the last page, a train, and someone waving goodbye. |
| `vo.end.ask_1` | ¿Y el suyo? ¿Quién le picó el billete a usted? | And yours? Who ever punched your ticket? |
| `vo.end.ask_5` | Le he dejado bajarse. | I let him get off. |
| `vo.memory_all` | Ya lo recuerdo todo. No me llevó a la fuerza. Le di la mano. | I remember it all now. He didn't take me. I held out my hand. |
| `vo.amulet` | El amuleto. Se ha roto en su mano. | The charm. It broke in his hand. |
| `vo.hand.first` | ...¿Mio? | ...Mio? |
| `vo.hand.truth` | No me soltó ella. Solté yo. | She didn't let go. I did. |
| `vo.bath.missing` | Falta una campanilla. La etiqueta dice: «Prestada al baño». | One chime is missing. The tag says: "On loan to the bathhouse." |
| `vo.bath.enter` | ¿Hola? El agua está caliente. Aquí no queda nadie. | Hello? The water's hot. There's no one left here. |
| `vo.bath.heard` | La puerta. Ha entrado alguien. | The door. Someone came in. |
| `vo.bath.out` | Fuera. Se ha quedado contando taquillas. | Out. He's still in there, counting lockers. |
| `vo.bath.mural` | El torii del mar, pintado desde el agua. Desde donde solo se ve si vas en ese tren. | The torii in the sea, painted from the water. You'd only see it that way from that train. |
| `vo.bath.basket` | Casilla diecisiete. Mi ropa de los siete años, doblada. | Locker seventeen. My clothes from when I was seven, folded. |

## Mio (5)

Cerca de los sesenta, cálida y cansada. Regaña con cariño.

| Clave | Español | English |
|---|---|---|
| `vo.ch7.bell_1` | Una vez para llamar. Otra para que te oigan. | Once to call. Once to be heard. |
| `vo.ch7.bell_2` | Te subiste al tren porque viste las luces. Ibas en sueños. Yo solo cambié de sitio contigo. | You got on the train because you saw the lights. You were half asleep. I only traded places with you. |
| `vo.end.give_3` | ¿Has contado los escalones? | Did you count the steps? |
| `vo.end.ask_4` | ¿Le has dejado marchar? | You let him go? |
| `vo.hand.mio` | No me sueltes. Pase lo que pase. | Don't let go. Whatever happens. |

## Voz infantil (7)

Siete años, muy tranquila, como si jugara. No busca dar miedo.

| Clave | Español | English |
|---|---|---|
| `vo.ch5.phone_2` | ¿Has contado los escalones? Yo sí. Ahora toca la canción. | Did you count the steps? I did. Now play the song. |
| `vo.memory_1` | Dejé la maleta roja aquí para que Mio supiera que había llegado. | I left the red suitcase here so Mio would know I'd arrived. |
| `vo.memory_2` | Conté seis espantapájaros. Mio me dijo que solo había cinco. | I counted six scarecrows. Mio told me there were only five. |
| `vo.memory_3` | Colgué el farolillo en la barandilla para que el tren me viera. | I hung the lantern on the railing so the train could see me. |
| `vo.memory_4` | Había una sombrilla abierta y nadie debajo. Yo saludé igual. | There was an open parasol with no one under it. I waved anyway. |
| `vo.memory_5` | Éramos tres a cenar. Yo puse cuatro cojines. | There were three of us for dinner. I set out four cushions. |
| `vo.memory_6` | El señor de la gorra me enseñó a hacer clic, clic. Fue amable. | The man in the cap taught me to go click, click. He was kind. |

## El Revisor (9)

Cortés, sin prisa, sin respirar entre palabras. Mismo volumen siempre: el miedo está en que no lo sube.

| Clave | Español | English |
|---|---|---|
| `vo.ch6.knock` | Su billete, por favor. | Your ticket, please. |
| `vo.ch6.visit_1` | Disculpe la hora. Vengo a revisar. | Forgive the hour. I've come to inspect. |
| `vo.ch6.visit_2` | Asiento diecisiete. Se lo guardo. | Seat seventeen. I'm keeping it for you. |
| `vo.ch8.conductor_1` | Billete infantil. Diecisiete años de retraso. | Child's ticket. Seventeen years late. |
| `vo.ch8.conductor_2` | El asiento está ocupado por otra persona. Solo puede viajar una. | The seat is taken by someone else. Only one may travel. |
| `vo.end.give_2` | Billete anulado. Queda libre un asiento. | Ticket void. One seat released. |
| `vo.end.ask_2` | ...No me consta. | ...There is no record. |
| `vo.end.ask_3` | Nunca me lo habían pedido. | No one has ever asked. |
| `vo.caught` | ...Su billete, por favor. | ...Your ticket, please. |

## Megafonía y radio (11)

Voz oficial de estación, amable y plana, pasada por un altavoz viejo.

| Clave | Español | English |
|---|---|---|
| `vo.ch1.station_1` | Umishima. Umishima. Fin de trayecto. | Umishima. Umishima. End of the line. |
| `vo.ch1.station_2` | Hoy no circulará ningún tren de vuelta. Lleven consigo su billete en todo momento. | There will be no return train today. Please keep your ticket with you at all times. |
| `vo.ch3.pa_1` | Buenos días, Umishima. Esta noche es la Marea de Verano. Sin luces. Sin teléfono. Sin responder. | Good morning, Umishima. Tonight is the Summer Tide. No lights. No phones. No answering. |
| `vo.ch3.pa_2` | Han cruzado el puente doscientos once vecinos de doscientos doce. Falta un viajero. | Two hundred and eleven residents of two hundred and twelve have crossed the bridge. One passenger is missing. |
| `vo.ch4.pa` | Falta un viajero. Viaja sin picar. | One passenger is missing. Travelling unpunched. |
| `vo.ch5.pa_1` | Falta un viajero. Lleva un cuaderno. | One passenger is missing. Carrying a notebook. |
| `vo.ch5.pa_2` | Falta un viajero. Ha contestado al teléfono. | One passenger is missing. Answered the phone. |
| `vo.ch6.radio_1` | ...la mar de verano alcanzará su máximo esta noche. Se ruega a los pasajeros sin picar que ocupen sus asientos... | ...the summer tide will peak tonight. Passengers with unpunched tickets, please take your seats... |
| `vo.ch6.radio_2` | ...repetimos: falta un pasajero. | ...we repeat: one passenger is missing. |
| `vo.ch7.pa` | Falta un viajero. Lleva un farolillo. Viene hacia aquí. | One passenger is missing. Carrying a lantern. Coming this way. |
| `vo.ch8.pa` | Ya no falta nadie. | No one is missing now. |
