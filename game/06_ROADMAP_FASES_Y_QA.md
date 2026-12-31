# 06 — Estado y hoja de ruta

## Cómo retomar el trabajo

**Objetivo** · El viaje debe poder completarse sin bloqueos, mantener la curiosidad por Mio y dar miedo incluso cuando el Revisor está fuera de plano. Mantener el contraste entre el tren soleado, la noche y el amanecer, la perspectiva en primera persona y los ocho capítulos en un mundo continuo. La referencia de diseño es [00 · Resumen](00_GDD_RESUMEN.md).

**Siguiente control** · Recorrer PAS y CER a pie y en bici. Repetir TEL y OBJ desde una partida normal y con mando. Comprobar los diálogos y seguir a la gata. Resolver cada defecto en su origen, buscar las demás instancias del mismo patrón y comparar antes y después desde la cámara del jugador. Dejar los cambios de trama para pruebas separadas de las correcciones.

- **P0** afecta a errores de ejecución, accesos, continuidad y fiabilidad de la partida. **P1** cubre interacción, puesta en escena, legibilidad y defectos visibles. **P2** cubre refinamiento y experimentos de coste o diseño.
- **Abierto** requiere intervención. **Parcial** tiene trabajo en el proyecto y casos pendientes de reproducir o validar. Si una captura posterior vuelve a mostrar un defecto, ese caso sigue abierto. **Propuesta** requiere comparar variantes antes de cambiar la campaña. Una prueba aislada solo cubre lo que se indica en «Qué está comprobado».
- Las **58 capturas originales** están enlazadas junto a cada tarea. A01–A35, B01–B08 y C01–C15 conservan el orden de las tres entregas. Son referencias de diagnóstico en [refs/06_qa](refs/06_qa/), excluidas de la importación de Godot. Si aparecen como punteros en una copia limpia, recuperar los PNG con Git LFS. Los síntomas descritos sin imagen también forman parte del alcance.
- Al cerrar una tarea, actualizar su estado aquí y la ficha de su área. Registrar qué se probó, en qué capítulo y posición F3, con qué guardado, semilla, dispositivo y ajuste de sustos. Dejar un criterio reproducible y una captura equivalente o un clip para movimiento y sonido. Mantener el documento como estado actual.

## P0 · Errores y recorrido

### IDI · Traducciones en Windows · Corregido en el PCK

El paquete exportado usaba get_message_list sobre traducciones comprimidas y devolvía claves en bruto. Con Godot 4.8, desde build/win, sin CSV en res:// y con el CSV original como referencia externa, se compararon 405 claves en cada uno de los nueve idiomas. Antes fallaban las 3645 consultas, ahora coinciden todas. Ver build/qa/locales-before.log, locales.log y locales.gd. La prueba de reglas compara también las traducciones importadas con el texto fuente. Los menús comparten las fuentes sin reconstruir el respaldo al crear cada panel. El japonés utiliza Shippori Mincho. Comprobados en D3D12 a 1280 × 720 los menús en español y japonés del PCK y en chino simplificado, coreano y japonés del proyecto. Ver build/qa/menu-es.jpg, menu-ja.jpg, check-zh_CN.jpg y check-ko.jpg. Pendiente comprobar cambios de idioma con menús abiertos, cobertura de glifos en otros equipos, cortes y calidad lingüística durante toda la campaña.

### TEL · Mirador y cámara del telescopio · Parcial

[C14 · Visor tapado](refs/06_qa/C14.png) [C15 · Depurador](refs/06_qa/C15.png)

Corregidos C14 y C15 en el caso reproducido. En Godot 4.8 D3D12 a 1280 × 720, dos miradas con pausa de 0,8 s en (234.18, 11.56, -275.07) provocaban la liberación de la cámara durante la animación. Una única animación ligada a la cámara gobierna la salida y el recorte de 2 m despeja el andén. La bandera scope_used decide figura, moneda y voz, y activa el guardado al completar la primera mirada. Comparar build/qa/scope0.jpg con after0.jpg y after1.jpg. Pruebas de reglas con y sin moneda, doble pulsación, pausa, recarga en memoria y cancelación. Pendiente comprobar desde partida normal con mando, reinicio de aplicación y tasas variables.

### OBJ · Aviso de Objetos · Parcial

Referencia inicial explícita y foco en Volver si no hay objetos. La prueba de interfaz abre y cierra con cero, uno, varios y tras gastar la moneda. Pendiente alternar mando físico y ratón. Ver INV para el aviso de primera recogida.

### PAS · Suelo, bordillos y laderas · Parcial

[A17 · Grieta entre pavimentos](refs/06_qa/A17.png) [A23 · Adoquín y buzón](refs/06_qa/A23.png) [A25 · Cimiento](refs/06_qa/A25.png) [A28 · Escalera y baranda](refs/06_qa/A28.png) [B08 · Hueco junto al farol](refs/06_qa/B08.png)

- Se cerró la junta de 5 cm entre el andén y el apeadero. El rayo de interacción ahora se detiene en los sólidos. En Jolt el farolillo tras una pared dejó de ser seleccionable, se recoge del lado libre y no admite una segunda recogida. En el arranque 94/94 áreas activas tienen al menos un rayo libre en el muestreo local de build/qa/rays.gd. Falta validar objetos condicionales, esquinas y B08.
- Hay cambios en subida de bordillos, comprobación de ruta y apoyo del farol. Localizar con F3 el vacío negro junto al muro durante la noche. Diferenciar falta de caras, iluminación, solape y falta de colisión. Revisar también el mensaje de recogida cuando ya se lleva el farol o hay un muro delante.
- Caminar en ambos sentidos y en diagonal entre acera, césped, grava y adoquines. Forzar esquinas estrechas, escalones, laterales de casa y uniones de curvas. Corregir baches, huecos, superficies que parpadean y desajustes entre suelo visible y físico. Apoyar cimientos, escaleras, barandas y esquinas en la pendiente.
- **Cierre** · a pie y donde corresponda en bici se sale de cualquier rincón, sin caer, atravesar muros ni saltar de altura. Se puede dejar y recuperar el farol desde el lado correcto, sin duplicar la interacción.

**Reinicio del cruce** · Si se reiniciaba entre el cierre de las barreras y el puente, el jugador reaparecía al oeste con el paso ya bloqueado. Con crossing_passed y el punto cruce reaparece junto al disparador del lado este. En Jolt, capítulo 3, apertura por bandera y marcha simulada desde (9.76, 3.13, -235.76), reinicio desde pausa tras pisar el disparador. Antes se detenía en x = 20.12. Ahora reaparece en x = 36 y alcanza x = 53. Ver build/qa/pass-before.log y pass.log. El cierre es temporal. Con la vía libre se levantan las dos barreras para poder volver a por la moneda y los recuerdos. Una partida restaurada con el paso ya cruzado no reconstruye el tren y deja las barreras levantadas. Prueba Jolt build/qa/return.log, apertura de puzle por bandera, cruce a pie, reinicio durante el paso, retorno hasta x = 13 y nueva ida hasta x = 53 sin repetir el suceso.

### CER · Molino, acequia, plaza de la bici y arrozales · Parcial con casos abiertos

[A10 · Poste en el aire](refs/06_qa/A10.png) [A11 · Desnivel](refs/06_qa/A11.png) [A12 · Noria](refs/06_qa/A12.png) [A13 · Cuerda bajo el agua](refs/06_qa/A13.png) [A14 · Parada](refs/06_qa/A14.png) [A15 · Corte](refs/06_qa/A15.png) [A27 · Salida de la plaza](refs/06_qa/A27.png)
[C07 · Jizō y sandías](refs/06_qa/C07.png) [C08 · Cerca frente a casa](refs/06_qa/C08.png) [C11 · Base de poste](refs/06_qa/C11.png) [C12 · Hueco en la acequia](refs/06_qa/C12.png)

- La prueba de la malla de madera detectó los 163 postes que arrancaban 14 cm por encima de la cota calculada. Las bases se prolongan bajo la superficie. La cerca y su colisión rodean los jizō, las sandías y la casa de paja. Ampliada la malla física del terreno en el nuevo espacio. Ver build/qa/antes y despues. Quedan los retornos de la acequia, la parada y probar escapes en marcha.
- Se ha trabajado en el eje del camino, la pasarela y sus barandillas, el retranqueo de la parada, la unión con la plaza y la orientación del candado. Volver a rodear la noria y el muro contiguo, la marquesina, la placeta y ambos extremos de cada tramo. Intentar salir hacia los arrozales a pie, en bici y al desmontar. Comprobar el candado desde el lado de llegada antes y después de abrirlo.
- Revisar `fieldEdge` en `tools/world/regions.mjs`. En `lib.mjs`, la altura de `cyl` parte de la base. Medir el desfase `y + 0.14` y los tramos omitidos por `d < 1.16`. Muestrear la superficie real y comprobar poste, extremo de cuerda y colisión en cada cambio de cota. Continuar la protección por la orilla seca con retornos hasta el siguiente límite.
- Desviar las cercas **por detrás** de casas y puntos visitables. Dejar libres accesos a la parada, las fachadas, el pequeño santuario y las sandías. Permitir acercarse al arrozal y elegir un tramo transitable con vuelta segura. Delimitar el resto mediante setos, acequias, portillos agrícolas cerrados y vallas apoyadas. Evitar paredes invisibles y vistas del borde del mapa.
- **Cierre** · el jugador puede llegar a cada punto de interés y volver al camino. No hay postes flotantes, enterrados ni sumergidos, cuerdas atravesando objetos, huecos involuntarios, vegetación en el tablero ni escapes fuera del mapa. Verificar de día y al volver de noche.

### GUA · Bici y recuerdos · Parcial

Guardado en marcha con apoyo de la bicicleta. Semilla 1742, plaza de la estación, 154 pasos de pedaleo, escritura en disco, destrucción de la escena, carga y nueva instancia. Antes la bici volvía al aparcamiento. Ahora se recupera en (-0.410, 3.080, -13.594) y conserva la orientación. Al sumar un recuerdo se guarda sin esperar al siguiente hito. Ver build/qa/bike-before.log y bike.log. La moneda también activa el guardado. Pendiente probar giro en pendiente, desmontar junto a un muro, recuperación de la moneda en partida continua y fallos de escritura.

### VOZ · Diálogos, cartelas y continuidad · Parcial

[B07 · Título y carta de Mio](refs/06_qa/B07.png)

- La prueba de una zona de estación simula seis activaciones, restauración de la partida y otras seis. Solo se solicita una vez la frase. La prueba de HUD comprueba la cola, la línea activa y la ocultación de la cartela al abrir la carta. La prueba test_story_zones carga los 31 volúmenes StoryTrigger de las regiones y aísla sus colisiones Jolt. Seis entradas alternando lados y una entrada después de restaurar las banderas y reconstruir cada área. Se comprobó una sola emisión por clave prevista y suceso, incluida la mirada del espejo. Ver build/qa/zones.log. Falta encadenar las áreas en recorrido continuo con audio y animaciones.
- Corregidos avance de la visita y la radio en pausa y duplicación del Revisor si se reiniciaba la visita mientras esperaba para entrar. En test_story_zones la espera, el reinicio y la pausa de 9,4 s dejan una sola figura y una sola indicación de esconderse. La radio se reanuda una vez. La cabina impide encimar la melodía y vuelve a admitir la interacción. Ver build/qa/visit-before.log y zones.log. Las esperas de sustos, megafonía, pizarra, mano, avisos y captura también se detienen en pausa. Pendiente reproducir cada una en la campaña.
- Hay separación inicial entre título y carta, filtro de voz activa y pendiente, ajustes en pizarra, ayuda inicial, títulos por dibujo y mensajes distintos para dos espejos. Comprobar que en el capítulo 1 termina la cartela y se puede leer con calma antes de la carta, incluso al saltar la introducción o pulsar pronto.
- En `src/ui/hud.gd` revisar `_queue_voice` y en `tools/world/story.mjs` los disparadores por lugar. Registrar clave, origen, capítulo, banderas y momento de entrada. Diferenciar la repetición al cruzar una frontera de una pista solicitada de nuevo o un eco intencionado del relato.
- Cruzar cada límite tres veces en ambos sentidos, de inmediato y pasado el filtro temporal. Encadenar dos lugares, volver en bici, abrir una nota, interrumpir con una captura y recargar antes y después de la frase. Revisar voz, subtítulo, objetivo y cuaderno juntos.
- **Cierre** · las líneas únicas suenan una vez por el hito correspondiente, las ayudas siguen disponibles y ninguna pista imprescindible se pierde, se corta o queda en cola fuera de lugar. Hacer las dos partidas del paso 1.

### GAT · Ruta de la gata · Parcial

La gata sigue el último hito conseguido aunque falte la moneda o no se haya usado el visor. La prueba de reglas cubre la selección de la parada en el puente, el pueblo y el andén con pistas omitidas. La gata parte junto al banco y pasa por las dos puertas hacia la oficina. En la granja cruza el tablero por su eje. La prueba geométrica detectó los dos atajos inválidos. En Godot, la simulación de pasos de 1/60 s con Jolt y la espera adelantada llega a llave, máquina, ceras y andén final. Comprueba apoyo y obstáculos en cada paso. Pendiente seguirla con controles reales, probar puertas en movimiento, variación de la llave, ida y vuelta y visibilidad de los cambios de parada.

En `src/world/guide_cat.gd` la guía puede avanzar en línea recta con `move_toward` tras 75 s sin progreso a menos de 14 m. Acelerar la espera solo en prueba. Revisar `CAT` en `tools/world/story.mjs` y la salida de `tools/world/godot.mjs`. Probar puntos intermedios por las puertas o por una gatera visible que exista realmente. Validar cada segmento con el volumen de la gata, el suelo y el estado de las puertas.

Usar como puntos de partida para medir el banco, la salida cerca de `(17.6, 4.15, -6)` y la entrada de oficina cerca de `(11.27, 4.15, -9)`. Seguir después la ruta a la máquina por el puente de la acequia cerca de `z = -79`, la casa de Mio y el andén final. **Cierre** · se la puede seguir por un itinerario válido, espera o cambia de ruta ante un bloqueo y nunca cruza paredes, agua ni objetivos cerrados ni se teletransporta a la vista. Probar también al volver atrás y cargar. Para la caricia, ver SON.

## P1 · Recorrido visual e interacción

Revisar cada modelo a un metro, por detrás y a contraluz, también en movimiento. Comparar cerca y lejos para distinguir cambios de detalle, caras ausentes y superficies coincidentes. Aplicar las correcciones al generador compartido y repetirlas en las otras zonas. Referencias de [arte](02_DIRECCION_ARTE_Y_SHADERS.md), [controles](03_3C_MECANICAS_Y_GAME_FEEL.md) y [recursos y audio](04_ASSETS_ANIMACION_Y_AUDIO.md).

### TRE · Tren, túnel y estación · Parcial

[A01 · Boca del túnel](refs/06_qa/A01.png) [A02 · Biseles negros](refs/06_qa/A02.png) [A05 · Vigas del andén](refs/06_qa/A05.png) [B03 · Frontal y bajos](refs/06_qa/B03.png) [B06 · Testero trasero](refs/06_qa/B06.png) [C01 · Cielo sobre el plano](refs/06_qa/C01.png) [C06 · Techo de la estación](refs/06_qa/C06.png)

- Revisar `tools/world/kit.mjs`, en particular `trainCar`, desde ambos extremos del vagón. Se han retocado túnel, juntas, cubierta, bajos y testeros. Sigue viéndose cielo sobre el plano de paradas. Medir el cierre entre la cara interior del testero y el techo curvo. Revisar también el encuentro lateral, las esquinas, las puertas y el borde inferior del frontal y la trasera.
- Desde fuera, comprobar continuidad de terreno, capa superior y revestimiento de la boca del túnel al salir el tren. Abrir y cerrar las hojas con luz rasante. Eliminar superficies que compiten en marcos, juntas negras y remates inferiores.
- Desde los escalones de la estación y bajo la marquesina, unir tejado, fachada y laterales. Revisar pilares de la primera casa, aleros, vigas y tableros que se cortan. **Cierre** · al girar y caminar no se ve cielo por juntas, ni caras vacías, piezas flotantes o destellos.

### EST · Oficina y alrededores · Parcial

Archivador con respaldo y laterales bajo el alféizar. Los libros apoyan en dos baldas. Las bicis se separaron del quitamiedos. Comparativa en build/qa/antes y build/qa/despues, cámaras oficina y bicis. Queda revisar las ruedas, la expendedora y los apoyos junto a la plaza en Godot.

[A07 · Ventana y estante](refs/06_qa/A07.png) [C02 · Libros y mostrador](refs/06_qa/C02.png) [C03 · Bicis y quitamiedos](refs/06_qa/C03.png) [C05 · Cabina y buzón](refs/06_qa/C05.png)

En `tools/world/regions.mjs`, comprobar las baldas cerca de `x = 17.35, z = -10.3`. Reservar huecos para ventanas, muros y mostrador antes de colocar muebles. Dar soporte y profundidad al estante, apoyar cada libro según su altura e inclinar algunos contra el vecino. Comprobar la pieza roja en el suelo. Separar las dos bicis cerca de `x = 8.4, z = -13.4 / -14.6` del quitamiedos. Comparar la cota fija de 3,2 m con el suelo de cabina, postes y buzón. **Cierre** · hay apoyo continuo en las bases, se puede circular y usar cada objeto sin intersecciones y las ventanas quedan despejadas por las dos caras.

### VIA · Señales y paso a nivel · Parcial

[A09 · Espejo rojo en la calzada](refs/06_qa/A09.png) [A24 · Disco vacío](refs/06_qa/A24.png) [C04 · Señal de espaldas](refs/06_qa/C04.png) [C13 · Luces apagadas](refs/06_qa/C13.png)

Situar señales y espejos en el margen, orientados hacia quien llega a la curva. Revisar ambos sentidos siguiendo la tangente de la carretera. Cada señal debe tener un símbolo legible y una razón para estar ahí. Comprobar la cara visible del espejo y su reflejo.

**C13** · Godot 4.8 D3D12, 1280 × 720, capítulo 3. Cuatro lentes bajo las viseras siguen la reproducción de la campana espacial. La copia en bucle del paso respeta la pausa y se detiene al quedar libre la vía. El túnel conserva su único aviso. Comparar build/qa/cross_before.jpg, cross_a.jpg y east_train.jpg. En el acceso este, evento iniciado por script, tren sin adelantar y pausa de 0,75 s. Se observaron 51 cambios de estado incluido el apagado. Falta prueba nocturna y recarga desde disco a ambos lados.

En `crossingMast` y `src/world/main.gd` revisar los dos mástiles cerca de `(20.6, 3.2, -236.7)` y `(27.4, 3.2, -243.3)` y el evento `ghost_train`. Comprobar lentes y viseras. **Cierre** · las luces rojas se alternan con la campana y la barrera desde la aproximación hasta el paso del último vagón, se apagan al quedar libre la vía y vuelven a un estado correcto al cargar. Comprobar de día, de noche y desde los dos accesos.

### CAS · Casas, escuela y puerto · Parcial

[A08 · Cubierta de paja](refs/06_qa/A08.png) [A16 · Barcas](refs/06_qa/A16.png) [A18 · Listones en la entrada](refs/06_qa/A18.png) [A19 · Objeto rojo](refs/06_qa/A19.png) [A20 · Tablón sobre vidrio](refs/06_qa/A20.png) [A21 · Piezas atravesadas](refs/06_qa/A21.png) [A31 · Ventilador](refs/06_qa/A31.png)

Se ha trabajado en el cierre de la granja y el interior de los cascos. Recorrer también las fachadas traseras y mirar hacia arriba desde cada interior. Cerrar faldones y aleros con grosor y apoyo. Retirar listones que cruzan el paso y remates que salen al otro lado de paredes. Mover cuadros, dibujos, tablones y muebles a paños macizos. Apoyar la mochila roja en el pupitre o colgarla con una correa visible. Completar rejilla, aspas y soporte del ventilador. Revisar proa, popa, bordas, cubierta, cabina, amarras y línea de flotación en el muelle. **Cierre** · interiores creíbles por ambos lados y utilería sin cortes, apoyada, reconocible y accesible.

### BAR · Barrio, plantas y utilería · Abierto

[A29 · Cables](refs/06_qa/A29.png) [A30 · Cabina empotrada](refs/06_qa/A30.png) [A32 · Buzón y bici](refs/06_qa/A32.png) [C09 · Tiesto enterrado](refs/06_qa/C09.png) [C10 · Hojas suspendidas](refs/06_qa/C10.png)

- Sacar buzones del paso y de la pared. Separar cabina, bicicletas y macetas de fachada, celosías, cables y acera. Llevar tendidos a los aisladores de los postes. Corregir también los escalones y los apoyos de A23 y C05.
- En `kit.mjs` revisar `pot` y su distribución. Construir borde, interior con tierra, tallos nacidos de ella y hojas unidas, con volumen, variación y silueta legible. Revisar recorte de opacidad y cambios de distancia. Evitar recipientes enterrados bajo escalones o flores que queden en el aire.
- En C08 retirar las cajas lisas azules y amarillas o sustituirlas por útiles agrícolas reconocibles que expliquen el lugar. Revisar la primera casa, el molino, la granja y el barrio. **Cierre** · la escena aguanta la inspección de cerca. Cada objeto tiene un uso o cuenta algo del sitio y queda paso para volver.

### AGU · Lluvia, vapor y pelota · Abierto

[A22 · Ondas en el techo](refs/06_qa/A22.png) [A26 · Pelota dentro del escalón](refs/06_qa/A26.png) [A33 · Vapor en bandas](refs/06_qa/A33.png)

Comprobar lluvia en exterior, umbral, alero y habitación. Las ondas se ven en el piso mojado expuesto y los charcos, nunca en el techo visto desde dentro. En la sauna comparar volumen local con vapor en capas suaves, evitar cortinas planas y conservar la lectura de siluetas y pistas. Para la pelota, contrastar radio visual y físico, huella y contrahuella. Grabar rebotes con pérdida de energía, giro y parada estable por encima del último peldaño, también a FPS bajos.

### CUE · Cuerpo, agarres y reflejos · Parcial

[A03 · Camisa y calzado](refs/06_qa/A03.png) [A34 · Reflejo incompleto](refs/06_qa/A34.png) [B01 · Asa del farol](refs/06_qa/B01.png) [B02 · Brazo sin origen](refs/06_qa/B02.png) [B04 · Rodillas](refs/06_qa/B04.png) [B05 · Contacto de manos](refs/06_qa/B05.png)

- Se han ajustado camisa, zapatillas, manga de Mio, asa, flexión de piernas, mirada sentado y figura del espejo de la calle. Probar tren y demás asientos al sentarse, mirar a los lados, bajar la vista y levantarse. Fijar pelvis y pies al asiento y al suelo. Limitar giro de cabeza y torso sin que las piernas sigan la cámara. Distinguir cuclillas de postura sentada.
- Revisar bajo de camisa sobre pantalón, puntera, suela, rodillas y pies con el cuerpo en movimiento. Probar codos y manos al pedalear y al recoger, llevar y soltar el farol. El asa debe pasar entre palma y dedos con apoyo real.
- En el recuerdo del tren, mostrar de dónde sale el brazo de Mio mediante encuadre, hombro, manga y continuidad de la muñeca. Hacer legible el contacto, el peso y la separación. Si el encuadre sigue mostrando una mano que vuela, replantear el plano completo.
- Catalogar espejos de carretera, barrio e interiores. Revisar cabeza, brazos, ropa y farol con la cámara reflejada, sin tapar la vista normal. Distinguir reflejo ambiental de espejo que debe devolver al jugador. Comprobar el coste de cada cámara adicional y conservar la aparición del Revisor a la espalda.

### INV · Primer objeto, inventario y sellos · Parcial

La página de cierre reparte la altura entre dibujo, título, texto y botón. El sello se ajusta al tamaño visible del papel. Antes el botón tapaba la última frase y el sello salía por el margen. La prueba de interfaz recorre los tres finales en nueve idiomas y cuatro tamaños, 108 combinaciones. Comprueba los rectángulos del botón, las etiquetas y el sello en reposo. Ver build/qa/layout-before.log, seal-before.log, UIEND.log, BEFOREGive-page.jpg y seal.jpg.

[A06 · Llave del reloj](refs/06_qa/A06.png) [A35 · Ceras y mesa](refs/06_qa/A35.png)

- El primer cierre del visor de una pieza de bolsillo prepara un aviso de Pausa → Objetos en nueve idiomas. Espera al final de las frases, ayudas y cartela activas. La bandera objects_hint se conserva en el próximo guardado. Se oculta el farol en el inventario mientras está en el suelo. Falta la prueba con mando físico.
- **Ya existe Pausa → Objetos.** En `src/ui/item_inspection.gd`, `objects_panel.gd` y `pause_menu.gd`, enseñar esa ruta tras cerrar la primera inspección con el botón real de teclado o mando. Mostrar la ayuda una vez por partida, guardarla, traducirla a los nueve idiomas y evitar que pise carta, objetivo o subtítulo.
- Extender el giro con ratón y stick derecho a la primera vez que se recoge o usa cada pieza relevante, incluidas las fijas examinables. Permitir cerrar y recuperar el control sin disparar dos usos. Probar llaves, monedas, ceras, piedras, farol, amuleto y campanilla. Comprobar cantidades, consumidos, objetos dejados y recuperados, y recarga. Mantener recuerdos y sellos en el cuaderno.
- Revisar los modelos de `tools/world/props.mjs`. Las llaves ya tienen una revisión. Dar a la moneda grosor, canto trabajado, relieve distinto por cara, grabado y desgaste que respondan al giro y la luz. Comparar modelo en el mundo y visor. Colocar cada pieza sobre un soporte lógico y añadir una señal discreta al acercarse, perceptible a dos metros sin depender solo del color.
- En `stamp_book.gd` y `diary_view.gd`, comprobar desplazar, alinear, presionar, dejar tinta y levantar el sello con golpe, sonido y respuesta inmediata. Conservar sensación de cuaderno viejo al pasar hojas. Probar con mando, notas largas y todas las escalas sin salirse del papel.

### SON · Caricia y sonido de la gata · Abierto

La gata inclina la cabeza y bloquea otra caricia durante 2,4 s. Falta evaluar el gesto en movimiento. La caricia usa `purr`. La revisión del maullido `meow` es independiente, igual que el bufido `hiss`. Revisar la interacción y `tools/world/audio.mjs`. Falta integrar y escuchar un ronroneo natural, cercano y suave. Probar una sola respuesta al acariciar, con gesto visible, entrada y salida suaves y límite de repetición. Escuchar en reposo, al pulsar varias veces, al alejarse y al cruzar el límite de audio. Documentar procedencia y licencia de cualquier audio nuevo.

### MEN · Presentación y navegación · Parcial

Conservar la isla luminosa del menú, el tren y la progresión por sellos, incluido el estado de mar sin sellos. Revisar el contraste de título, textos y botones sobre las copas, los árboles que aparecen de golpe y la transición al juego. Validar ajustes modernos por pestañas, margen entre controles y barra de desplazamiento, foco de mando y cambio de dispositivo. Abrir y cerrar con Esc las notas y el diario centrados, sin recortes ni acciones duplicadas. Probar en pantalla estrecha y ultrapanorámica con los textos más largos.

## Terror, historia y dificultad

Consultar [05 · Historia, capítulos y Revisor](05_NIVELES_IA_Y_PROGRESION.md). Separar los defectos de continuidad de las propuestas creativas. La tensión debe crecer por lo que el jugador cree que pasará al seguir adelante. Conservar momentos seguros, una regla que se pueda aprender y consecuencias comprensibles. Alternar anticipación, indicio, peligro y descanso. Si dos sustos consecutivos hacen lo mismo, escoger el más eficaz y dejar espacio al silencio.

### P1 · Cinemáticas y encuentros que deben funcionar · Parcial

- **Último andén.** La elección dirige la mirada al Revisor y a Mio con el cuaderno. Al subir, el asiento mira al andén por la ventana. Antes la cámara podía quedarse mirando al suelo o de espaldas a Mio. Capturas D3D12 a 1280 × 720, semilla 1742, restauración preparada en andenmar y tiempo ×3 tras interactuar. Comparar build/qa/BEFOREGive-late.jpg y afterGive-late.jpg, BEFOREBoard-first.jpg y afterBoard-first.jpg. Revisar a velocidad normal desde otras posiciones y con mando.
- **Entrega de cámara.** En `src/world/intro_director.gd`, `train_rig.gd`, `hand_memory.gd` y `src/player/camera_rig.gd` revisar el último tramo exterior, llegada al asiento, manos y primer fotograma libre. Ya se ha ajustado la altura. Igualar posición, rotación, campo de visión, balanceo e interpolación. Grabar la transición normal y omitida a distintas tasas de fotogramas, con y sin entrada del jugador. Cierre cuando se puede empezar a mirar sin bote, giro brusco ni tirón y sin el solape de B07.
- **Apariciones.** En `src/stealth/apparition.gd` y `scare.gd` probar mirar directamente al punto de entrada, mirar fuera, acercarse, darse la vuelta y retroceder. El Revisor se oye antes de verse. Revelarlo con un túnel, un obstáculo, un cambio de luz o movimiento desde fuera de cuadro. Evitar que aparezca o se borre a la vista y que se pueda pasear pegado a él en el tren. Probar una reacción breve de respiración, retroceso o cámara regulable. Respetar sacudida cero y sustos suaves.
- **Captura justa.** En `src/stealth/conductor.gd`, `catch_scene.gd` y `src/world/main.gd` ya hay comprobaciones de alcance y visión, animación de agarre, caída y fundido. Medir con F3 la distancia real al activarse y el desplazamiento del primer plano. Repetir de frente, por detrás, al doblar una esquina, agachado, ante una puerta, detrás de muebles y tras distraerlo. No debe saltar desde lejos ni matar a través de obstáculos. Revisar ataque, contacto y transición al punto seguro con cada dificultad. En tranquilo nunca captura.
- **Calidad de la muerte.** Conservar el plano continuo, sin pantalla partida en fragmentos. Ensayar un agarre que nazca del cuerpo, tensión de manos y cuello, un chasquido sugerido, pérdida de equilibrio y peso al caer al suelo antes del negro. Comparar con una versión contenida basada en el picabilletes y el silencio. Mantener el modo suave sin sacudida ni primer plano agresivo. Revisar el rostro, las manos, el uniforme y la silueta a distancia de captura con [07 · Revisor en Blender](07_REVISOR_EN_BLENDER.md). Mantener los nombres de los huesos.

### P2 · Propuestas para probar por separado

| Situación | Variantes y pregunta que deben resolver |
|---|---|
| Primer encuentro | Mantener soleada la partida canónica. Comparar libertad de levantarse con una pausa breve y justificada por el movimiento del tren. Si se espera una mirada, ofrecer también salida por tiempo o por acción. Quedarse sentado, ignorarlo o acercarse deben tener respuesta sin atascar la historia. |
| Otra partida o desenlace | Ensayar el tren en noche cerrada. Algo corre por fuera a la misma velocidad. Si no miras o no te levantas, los pasos llegan hasta tu ventanilla y paran. Probar una silueta exterior imposible entre postes, o solo el sonido con pista visual. Valorar si aporta una pista de otro final. Preservar el acceso a los tres desenlaces y evitar revelar el misterio al inicio. |
| Bici y verja | Comparar el regreso actual con un golpe sugerido al tocar el candado, caída, negro y recuperación de vista entre párpados ya de noche. Otra opción es oír el timbre de la bici dejada atrás. La marca del cierre remite al dibujo de la parada. Probar una pieza o llave adicional para el último cierre, o reconocer el dibujo si ya se vio. Que el camino cambie de verdad, con una amenaza contenida y luz de amanecer al volver. |
| Continuidad de la bici | El trayecto también se puede hacer a pie. El episodio nocturno debe ser local y reversible, compatible con la tarde del puente, las 17:42 y el amanecer final. Guardar fase, bici, pista y candado. Probar ida y vuelta, recarga y pista recogida antes de llegar. Descartar el rodeo si solo alarga el viaje. |
| Sillas y espejos | Animar sentarse y levantarse. Una vez, al girar, descubrir al Revisor o a la criatura. En otro momento, oír el picabilletes y encontrar la habitación vacía hasta mirar el reflejo. Probar otros espejos que devuelvan bien al personaje. Separar ambos encuentros con calma y evitar que cada asiento o espejo anuncie un susto. |
| Vagoneta del túnel final | Ya hace ruido y atrae al Revisor. Medir tiempo, sensación de utilidad y posibilidad de escapar a pie frente a bombear para ganar distancia o dejarla rodar para escucharlo. Probar un recorrido mayor solo si añade una decisión. Ensayar persecución a contraluz, primero con sombra y postura deformadas, después con transformación en criatura si encaja con la revelación. Permitir recuperar un mal arranque y repetir sin volver a ver siempre la misma escena. |
| Menos linealidad | Probar orden libre de dos pistas, un atajo de vuelta y un recuerdo opcional de Mio que reinterprete un dibujo. Mantener un objetivo entendible y una ruta de vuelta. Validar que el orden elegido, las semillas y los guardados conservan las soluciones, los tres finales y el sentido de la segunda mano. |

**Música y ritmo** · Escuchar cada encuentro con y sin música, con auriculares y altavoces. Distinguir ambiente, sospecha, alerta, persecución y alivio. Reservar silencios para la respiración, el tren y el clic. Comprobar que la mezcla no tapa voces, pistas ni dirección de los pasos y que se recupera al cargar. Preguntar en las pruebas del paso 3 qué temían, dónde dudaron, qué les sorprendió, por qué murieron y hacia dónde tenían que ir. Si anticipan todo, reducir repeticiones. Si desconocen la causa de la muerte, mejorar el aviso y la escapatoria antes de tocar velocidad o alcance.

## P2 · Materiales, efectos y rendimiento

### MAT · Balasto y mezcla del terreno · Abierto

[A04 · Transición entre hierba y grava](refs/06_qa/A04.png)

En `assets/shaders/world/terrain.gdshader` ya se mezclan capas con pesos y una aproximación de altura a partir del color. La grava del terreno usa la normal de tierra `n2` con peso `kv`. Distinguirla de las piedras con material propio de `tools/world/materials.mjs`. Hay texturas de normal y rugosidad de guijarros en `assets/world/tex/`.

1. Comparar la base con la normal específica `pebbles_normal.png` a la misma escala y orientación que el color de la grava. Conectar el parámetro correspondiente en `tools/world/godot.mjs` y en `tools/world/preview/viewer.html`. Revisar rugosidad en seco y mojado.
2. Comparar después una mezcla por mapas de altura reales con transición gradual entre piedra, tierra y césped. Probar primero cerca de la vía y extenderla a otros materiales solo donde mejore el resultado. Verificar mipmaps, filtrado anisotrópico, repetición y estabilidad a ras de suelo, en marcha y desde el tren.
3. Medir a igual luz, cámara y 1080p. Reservar el paralaje o desplazamiento para pruebas localizadas. Los agujeros, uniones y caras coplanares se resuelven en la geometría, sin sesgo de profundidad. Cerrar al conseguir relieve legible y bordes naturales sin saltos ni pérdida apreciable de rendimiento.

### Selección de técnicas

| Técnica consultada | Uso que merece una prueba |
|---|---|
| Esqueleto de personaje y ropa articulada (*character rig*, *rigged armor*) | Priorizar hombros, manos, rodillas y ropa que siga al cuerpo del protagonista, Mio, Revisor y criatura. El juego carece de armaduras. Evitar un sistema de equipo ajeno al diseño. |
| Mapas de material, emisión y opacidad | Normal y rugosidad para madera, piedra y metal. Emisión localizada en faroles, lámparas e indicadores. Opacidad recortada con mipmaps para hojas sin destellos. Reservar la luz turquesa fría para el Revisor. |
| Niebla volumétrica, emisores y partículas suaves | Comparar vapor localizado en el baño y bordes suaves al cruzar superficies. Hojas solo con ráfagas o indicios de movimiento. Comprobar profundidad, coste y legibilidad de pistas. |
| Mapas de flujo | Seguir la corriente de la acequia y el molino. Comparar la dirección del agua con los obstáculos. |
| Geometría procedural e instancias de GPU | Conservar el generador y las instancias de vegetación. Variar forma y separación con intención. Verificar cambios de detalle, árboles lejanos y sombras en movimiento. |
| Descarte por oclusión (*occlusion culling*) | Medir en interiores y calles densas antes de generalizar al campo abierto. Comparar tiempos de CPU y GPU y aparición de objetos al girar en los puntos del paso 2. |

## Qué está comprobado

La campaña tiene ocho capítulos y tres desenlaces. Hay pruebas de arranque, reglas, interfaz y continuidad en Godot 4.8. Sigue pendiente completar la campaña con controles reales y medir el coste en movimiento. Las muestras estáticas de 1080p figuran en el paso 2. La galería WebGL permite revisar la composición. Para comprobar animación, profundidad, colisiones y transiciones hay que jugar en el motor.

| Área | Cobertura y límite |
|---|---|
| Movimiento | En Jolt los 14 puntos tienen apoyo tras 25 pasos de física y permiten avanzar entre 1,36 y 1,47 m en los 35 siguientes (build/qa/checkpoints2.log, tranquilo, 1742). El jugador vuelve a subir un bordillo de 24 cm y se detiene ante un muro. Falta repetir con pendientes, salidas oblicuas y bici en todo el recorrido. |
| Interfaz | Se comprueban cuatro tamaños de pantalla, el centro de carta y cuaderno, la tinta dentro del papel y las cinco secciones de ajustes en nueve idiomas a 720p. Revisar a mano el foco con mando físico, las notas más largas y el cambio de dispositivo. |
| Continuidad | Se ha comprobado escritura y lectura en disco de los 14 identificadores en un perfil aislado con semilla 1742, bici y scope_used. La copia en memoria conserva recuerdos y faroles al reiniciar el estado. Se prueban 300 semillas de puzles, guardado en memoria y la carga del andén del mar antes y después de la llegada. Faltan partidas completas con cierre del ejecutable entre capítulos. |
| Imagen | Capturas del motor para el menú, el diario, los objetos en pausa y el cuerpo a pie, sentado y en bici. La prueba aislada de captura comprueba la devolución de la cámara en los dos modos de sustos. Falta medir la aproximación en partida. El recorrido WebGL cada 40 m deja ver la repetición del puente y la oscuridad del bambú. Revisar ambas en movimiento. |
| Sonido | Los archivos pasan check_audio. Cerrar la ventana o elegir Salir detiene los reproductores antes de cerrar. La salida normal de la prueba de menú y recorrido a velocidad real queda limpia. Forzar el cierre con --quit-after o acelerar la prueba con --fixed-fps puede dejar avisos de AudioStreamWAV. Escuchar en auriculares y altavoces durante una partida. |

## Método de trabajo y entrega

1. Leer `AGENTS.md`, cargar `router` y seguir [01 · Arquitectura y comandos](01_ARQUITECTURA_Y_STACK.md). Revisar el estado local antes de regenerar. El mundo se construye en `tools/world/`. Las posiciones y disparadores viven en `story.mjs`, la ruta y la hora en `layout.mjs`. Conservar las escenas retocadas mediante `--keep-scenes`. La generación reconstruye los archivos de regiones. Preservar el trabajo local, las rutas y los UID.
2. Reproducir el defecto antes de tocarlo. Si se detectó a ojo, añadir una comprobación que falle con el caso defectuoso. Probar primero ese fallo y después la corrección. Para cada cambio visual usar el flujo `godot-seamless-world` y su guía WebGL. Ejecutar `node tools/world/build.mjs`, `node tools/world/check.mjs` y `node tools/world/reach.mjs`. Exigir «mundo válido» y «alcance correcto». Revisar las hojas de capturas a ambos lados de la ruta y regenerar la galería.
3. En Godot 4.8 importar y comprobar scripts, shaders, reglas e interfaz con los comandos de 01. Revisar también el depurador al jugar y clasificar los avisos restantes, incluido el aviso de OBJ. Validar textos en nueve idiomas y archivos de audio. Si cambian las líneas de voz, regenerar el guion. Mantener ajustes en `config/tuning.gd`, estado en `GameState`, comunicación por `EventBus` y variaciones reproducibles con `RunVariation`.
4. Completar los pasos de campaña, rendimiento y pruebas con jugadores. Entregar evidencias por tarea, mediciones, errores restantes y una valoración de qué impide lanzar. El preset local `Windows Desktop` incluye `*.json, *.csv`. Git ignora `export_presets.cfg`. Exportación x86_64 local con las plantillas oficiales 4.8.stable en build/qa. Mantener juntos build/win/SummerTide.exe y SummerTide.pck. Archivo de pruebas build/SummerTide-Windows-x64-QA.zip. Verificada la coincidencia SHA-256 de ambas entradas con los originales. Pendiente probar la distribución en un segundo equipo con perfil limpio. Distinguir la compilación local de la publicación en tiendas.

## Paso 1. Completar la campaña y reproducir los bloqueos

**Prueba parcial** · build/qa/ride.gd y ride.log, semilla 1742, primera vuelta, tranquila. Entradas simuladas, orientación dirigida, introducción acelerada y dos adelantos de la posición del tren. Se pudo leer la carta, bajar, recoger las dos llaves, dar cuerda al reloj, abrir la estación, subir a la bicicleta y desmontar. Pendiente el viaje completo sin adelantos. Las esperas del túnel y la salida del tren respetan la pausa del árbol.

En una copia limpia, recuperar los archivos con Git LFS, importar los recursos y ejecutar las comprobaciones de `game/01`. Jugar una vez en dificultad tranquila con teclado y ratón y otra en normal con mando. Guardar para cada fallo el capítulo, los metros de F3, el objeto, la semilla y el último punto seguro. Repetir después de cerrar y volver a abrir el juego.

- El recuerdo de la mano en el túnel del tren y quién se sienta enfrente.
- La bici: subir, girar, bajar, dejarla en el mirador, volver con ella y guardar y cargar la partida.
- El tren de la línea vieja bajo el puente.
- Las sillas y la pizarra de la escuela.
- El baño: que entre cuando estás al fondo, que la radio lo atraiga y que se pueda salir.
- La visita a casa de Mio: que dé tiempo a llegar al armario y que no vea a quien está agachado y a oscuras.
- El farolillo en el suelo: que acuda y lo apague.
- La barrera del túnel con piedra y con silbato, y la vagoneta: que casi te coja y no te coja.
- Los tres finales se activaron en Godot con entradas simuladas desde una restauración preparada en andenmar, semilla 1742 y secuencias a velocidad ×6. Cada uno sumó una partida y se registró en el perfil. Ver build/qa/endings.log. La prueba con cierre acelerado avisó de recursos pendientes, falta repetir a velocidad real. Corregida la opción de pedir el billete al conseguir el sexto recuerdo después de que llegue el tren. La prueba de reglas distingue cinco de seis y pasó tras reproducir el fallo.
- La captura en cada encuentro con ambos ajustes de sustos, la lluvia bajo techo, las capas de música y los tres finales.

**Hecho cuando:** se termina dos veces sin bloqueos, una con cada sistema de control.

## Paso 2. Que vaya fluido

**Objetivo abierto.** Medición local de la escena con Godot 4.8 D3D12, RTX 4060 Laptop, pantalla completa 1920 × 1080. Tiempo entre finales de dibujo, 120 fotogramas por vista después de 55 de calentamiento. Cámara del menú y saltos de depuración a 241, 845 y 1124 m, sin actualizar la progresión durante la muestra. No mide tiempo exclusivo de GPU ni una partida en movimiento. Ver build/qa/native.gd, native.log y native.jpg.

| Vista | Media ms | P95 ms | Media ms con MSAA 2× y sombras a 100/60 m |
|---|---:|---:|---:|
| Menú | 30,44 | 33,37 | 20,90 |
| Arrozales | 24,17 | 33,55 | 28,08 |
| Calle | 33,33 | 33,65 | 33,33 |
| Santuario | 36,15 | 33,42 | 33,33 |

Mantener los valores originales. La variante no alcanza el objetivo y el fundido del menú aún se ve en su captura del arrozal. Repetir con tiempos de espera iguales, registrar CPU, GPU y presentación por separado y comprobar el motivo de la concentración en 33,3 ms. Revisar también el rectángulo claro de la fachada izquierda de la calle en native_calle.jpg.

1. Medir en cuatro sitios: menú, arrozales mirando al puente, calle de las campanas y patio del santuario. En el visor son los que más dibujan, con casi mil llamadas y más de un millón y medio de triángulos.
2. Si no llega a 60 fps en un PC medio, por este orden: distancia de sombras, densidad de hierba, árboles cercanos, oclusión con rebote y resolución interna.
3. Comprobar el primer minuto: el viaje no puede dar tirones por compilación de shaders.

**Hecho cuando:** 16,6 ms o menos a 1080p en los cuatro sitios.

## Paso 3. Que dé miedo y enganche

Propuestas de puesta en escena que aún hay que probar con jugadores. Mantener el viaje inicial, reservar el tono frío para el Revisor y evitar quitar el control durante una huida.

| Tramo | Próxima intervención | Cómo saber si funciona |
|---|---|---|
| Tren y estación | Tras los dos golpes del asiento, dejar en la estación una pareja de marcas a la misma distancia sobre un billete. | El jugador mira el billete y vuelve a mirar el asiento sin que lo indique un objetivo. |
| Arrozales y puente | Romper la recta entre los metros 324 y 484 con una zona de mantenimiento, una caña abandonada y el ruido del tren bajo el tablero. | La mirada busca la vía. La bici puede pasar y volver a la calzada por los dos lados. |
| Pueblo y casa | Repetir la melodía de las campanas desde una habitación cerrada. La última nota se interrumpe al abrir. Reservar un plano breve de la silla para después de la visita. | La gente duda antes de abrir y sabe dónde esconderse. La escena no tapa la salida. |
| Santuario y túnel | Probar el sonido de la perforadora a espaldas del jugador antes de la barrera. Separarlo del sonido que confirma la solución. | Con subtítulos y sustos suaves sigue siendo posible anticipar el peligro. |
| Andén del mar | Recuperar el encuadre del primer asiento al mostrar la segunda mano. Permitir omitir planos vistos al repetir. | Quien juega entiende qué cambió y llega a elegir con el control recuperado. |

Revisar las casas desde el reverso, los encuentros de tejados y paredes, los bajos del tren y los bordes de la vía a un metro. Comparar el coste de las caras y de las sombras por distancia antes de simplificar modelos. Con lluvia, medir desde fuera, bajo alero y dentro del baño.


1. Ajustar al Revisor con `F3`: velocidad, vista y oído. Tiene que alcanzarte a veces y nunca parecer injusto.
2. Sustituir por grabaciones los sonidos marcados con prioridad alta en `game/04`.
3. Observar una primera ronda de **cinco personas sin ayudar**. Apuntar dónde se paran, dónde corren y qué cuentan al final. Para comprobar el objetivo de diez, repetir con otras cinco y registrar la versión probada por cada grupo.

**Hecho cuando:** ocho de diez terminan y seis cuentan la historia con sus palabras.

## Paso 4. Demo y ficha de Steam

- **La demo termina en el puente**, con el tren hundiéndose en el mar. Dura unos 20 minutos, estimados, y deja la pregunta en el aire.
- **Tráiler de 45 segundos:** sol en el vagón → arrozal → los espantapájaros se han girado → silencio → el tren por el agua → clic, clic → «Su billete, por favor».
- Ficha pública varios meses antes. Festival de junio de 2027 con la demo ya probada.

## Paso 5. Revisor en Blender

El encargo completo, con orden, límites y texto para el agente, está en `game/07_REVISOR_EN_BLENDER.md`. Lo que más miedo añade es repintar la cara y las manos, sin cambiar la forma de las manos.

Con el mismo método, Mio y la criatura ganan con párpados que se mueven, respiración y una postura propia al esperar. Su fuente es `tools/world/people.mjs`.

**Hecho cuando:** de frente y a 40 cm no se nota que lo hizo un programa.

## Paso 6. Voces, pulido y lanzamiento

Voces en los dos idiomas, logros (`game/steam/logros.md`), Steam Deck, lista de `docs/09` y publicación.

---

## Lo que más mejoraría el juego

Ordenado por lo que aporta frente a lo que cuesta.

| Mejora | Por qué | Esfuerzo |
|---|---|---|
| Escuchar todo con cascos y ajustar volúmenes | Falta comprobar la mezcla durante una partida completa | Bajo |
| Grabaciones CC0 de cigarras, mar, tren y pasos | Es lo que más se nota sintetizado | Medio |
| Un hablante nativo por idioma | Las traducciones no las ha revisado nadie. Dudas anotadas abajo | Medio |
| Instrumentos mejores para la música | Los MIDI ya están; cambia mucho con un buen piano | Medio |
| El Revisor esculpido y pintado en Blender (`07`) | Es la cara del juego | Alto |
| Cinco voces: Mio, el Revisor, la megafonía, la niñez y el protagonista | La megafonía y él ganan muchísimo | Medio |
| Vecinos de fondo que se marchan en el capítulo 3 | Ver irse al pueblo da más soledad que encontrarlo vacío | Medio |
| Una segunda visita suya, en la escuela, solo en partidas repetidas | Que quien repite no se fíe de ningún sitio | Medio |
| Activar los logros | Los iconos y la lista ya están. Falta la cuenta de Steam y un complemento | Bajo |
| Voces en español e inglés | La hoja de grabación está lista | Alto |

## Traducciones que debe mirar un nativo

- **Japonés:** el trato a la tía (澪ちゃん o 澪) y la lectura de 海島, que conviene rotular como うみしま.
- **Chino y coreano:** han elegido tía materna (小姨, 이모). En coreano, 풍경 significa también «paisaje».
- **Alemán y portugués:** la onomatopeya del picabilletes y «granizado» en cada lengua.
- **Francés e italiano:** los juegos con *poinçonner* y *obliterare* en la megafonía.
- **Megafonía y Revisor, en todas:** tienen que sonar a aviso de estación, muy correctos y sin emoción (`vo.*.pa*`, `vo.ch6.visit_*`, `note.seat.body`).
- **Todas:** `chapter.3.title`, `clue.count_*` dentro de `journal.p3.body`, y los finales.

## Qué engancha y qué vende

**Primeros cinco minutos.** Una carta de alguien que desapareció, un vagón precioso, una mano que se suelta a oscuras y alguien sentado enfrente que ya no está. Si ahí no hay curiosidad, lo demás da igual: es lo primero que hay que probar con gente.

**Una imagen que se comparte.** El Revisor de pie en una vía sobre el mar, con el tren detrás. Va en la cápsula, en el tráiler y en el final de la demo.

**Algo que comentar.** El tercer final no se anuncia, solo se insinúa: «Hay más de una forma de despedirse». Que lo encuentren y lo cuenten.

**Bueno para directos.** Estatuas que se mueven cuando no miras, un sonido que avisa y una hora de duración, que cabe en una emisión.

**Cuentas con los pies en el suelo.** Con 10.000 deseados a 7 $, la primera semana ronda las 1.500 copias y unos 5.000 $ limpios; el primer año suele multiplicar eso por tres o por cinco. Para comprar una casa harían falta decenas de miles de copias, algo que consiguen muy pocos juegos. Lo que está en nuestra mano es tener una imagen que pare el dedo, una demo que se termine y muchos meses de ficha abierta. Un primer juego bien hecho vale también como público y experiencia para el segundo. *(Cálculo orientativo con los datos de `docs/09`.)*

---

## Comprobación final

- [ ] Partida completa por cada final y en los dos idiomas.
- [ ] Una vuelta de 360° por zona sin parpadeos.
- [ ] Teclado y mando; 16:9, 16:10 y 21:9.
- [ ] Guardar y continuar en los 14 puntos.
- [ ] Diez reinicios seguidos sin que crezcan nodos ni memoria.
- [ ] Captura en gris de cada capítulo.
- [ ] Versión exportada en una carpeta limpia y en otro equipo.
- [ ] `CREDITS.md` y declaración de IA al día.
- [ ] Tareas abiertas revisadas contra las 58 referencias y los casos descritos sin imagen.
- [ ] Entrega con evidencias, tiempos por fotograma y lista explícita de bloqueos y pruebas pendientes.

## Prompt para el siguiente agente

Continúa el desarrollo de Summer Tide en este repositorio. Tu objetivo es entregarme un juego de misterio y terror psicológico con acabado profesional, jugable de principio a fin y preparado para una evaluación de lanzamiento en Windows. Trabaja sobre el proyecto real y conserva los cambios existentes.

Lee AGENTS.md, carga primero la skill router y sigue el flujo de Godot del proyecto. Lee game/00_GDD_RESUMEN.md y game/06_ROADMAP_FASES_Y_QA.md completos. El 06 es tu encargo y contiene las 58 capturas, los fallos, las propuestas, las rutas de prueba y los criterios de cierre. Consulta las fichas 01–05, 07 y las referencias visuales de cada área antes de modificarla. No necesitas el chat anterior.

Consulta el estado de TEL y OBJ y repítelos en una partida normal. Continúa con caídas, colisiones, vallado, diálogos, gata y guardados. Después recorre los ocho capítulos y corrige todos los P1, incluidos tren, estaciones, casas, materiales, mobiliario, manos, posturas, espejos, inventario, sellos, audio, interfaz y cinemáticas. Busca cada defecto también fuera de la captura original. Resuelve la causa común y comprueba el resultado en movimiento.

Trabaja el miedo desde la anticipación, el sonido y las decisiones del jugador. Haz que las apariciones y capturas del Revisor sean creíbles y justas. Prueba por separado las variantes del tren, el regreso nocturno en bici, los asientos, los reflejos y la persecución en vagoneta. Integra las que refuercen la historia de Mio y explica qué descartas y por qué. Conserva los tres finales, la accesibilidad y la identidad visual del viaje. Evalúa las técnicas de P2 con comparaciones de imagen y rendimiento.

Avanza por bloques verificables hasta completar el encargo. Ejecuta las pruebas del proyecto, compara capturas antes y después y valida en Godot lo que dependa de cámara, física, audio o ritmo. Actualiza el roadmap después de cada bloque con resultados y pendientes. Respeta las restricciones de permisos del proyecto.

Entrégame el proyecto actualizado, la versión jugable de Windows cuando sea posible, las evidencias antes y después, los resultados de partidas, guardados, finales y rendimiento a 1080p con objetivo de 60 FPS. Indica qué sigue abierto, qué depende de medios externos y qué impide publicar. Si algo queda bloqueado, continúa con el resto y deja el siguiente paso reproducible. Solo da por verificado lo que hayas comprobado.
