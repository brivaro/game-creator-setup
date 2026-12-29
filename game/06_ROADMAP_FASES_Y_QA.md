# 06 — Estado y hoja de ruta

## Dónde estamos

El juego está **construido de principio a fin**: menú, viaje, ocho capítulos, puzles, el Revisor con esqueleto y gestos, bici, vagoneta, escuela, baño público, tres finales, partidas que cambian, sellos, modo foto, guardado, nueve idiomas, efectos y música propia. Se ha construido y comprobado en un equipo sin Godot. **El siguiente paso es abrirlo en Godot, y hasta entonces no se puede decir que funcione.**

| Comprobado sin motor | Sin comprobar |
|---|---|
| Mundo sin caras coplanares, suelo y paso libre en todo el recorrido, laberinto resoluble | Importación y arranque en Godot 4.8 |
| 77 scripts y 17 escenas contra la API oficial de 4.8 | Las pruebas de `src/tests/` |
| Se entra y se sale de la escuela, el baño y el armario; la ronda del Revisor y la vagoneta no chocan con nada | Que el Revisor se mueva como en las imágenes: las poses se han visto, el movimiento no |
| Aspecto, con un visor que ejecuta los mismos shaders | Fotogramas por segundo y memoria |
| Textos completos en los nueve idiomas | Sensación al andar, esconderse y huir; si las traducciones suenan naturales |
| Ficheros de sonido sin saturar y con bucles cerrados | Cómo suenan: no los ha escuchado nadie |

---

## Paso 1. Que arranque (primera sesión en el PC)

1. Llevar el proyecto. Con Git: `git lfs pull`. Con el script: `python pack_project.py unpack <carpeta con las partes> <carpeta del proyecto anterior>`; la segunda carpeta hace falta porque las fuentes y los pasos viajan como punteros. Si avisa de que faltan ficheros, no sigas: sin las fuentes, la interfaz no carga. Después, abrir el proyecto y esperar a que importe.
2. Ejecutar los cinco comandos de Godot de `game/01`. Corregir lo que salga antes de tocar nada más.
3. Jugar entero en dificultad **tranquila** y apuntar con el panel `F3` dónde falla algo (muestra los metros).
4. Repasar en especial, por orden de aparición:
   - El recuerdo de la mano en el túnel del tren y quién se sienta enfrente.
   - La bici: subir, girar, bajar, dejarla en el mirador, volver con ella y guardar y cargar la partida.
   - El tren de la línea vieja bajo el puente.
   - Las sillas y la pizarra de la escuela.
   - El baño: que entre cuando estás al fondo, que la radio lo atraiga y que se pueda salir.
   - La visita a casa de Mio: que dé tiempo a llegar al armario y que no vea a quien está agachado y a oscuras.
   - El farolillo en el suelo: que acuda y lo apague.
   - La barrera del túnel con piedra y con silbato, y la vagoneta: que casi te coja y no te coja.
   - Las tres capturas, la lluvia bajo techo, las capas de música y los tres finales.

**Hecho cuando:** se termina dos veces sin bloqueos, una con cada mando.

## Paso 2. Que vaya fluido

1. Medir en cuatro sitios: menú, arrozales mirando al puente, calle de las campanas y patio del santuario. En el visor son los que más dibujan, con casi mil llamadas y más de un millón y medio de triángulos.
2. Si no llega a 60 fps en un PC medio, por este orden: distancia de sombras, densidad de hierba, árboles cercanos, oclusión con rebote y resolución interna.
3. Comprobar el primer minuto: el viaje no puede dar tirones por compilación de shaders.

**Hecho cuando:** 16,6 ms o menos a 1080p en los cuatro sitios.

## Paso 3. Que dé miedo y enganche

1. Ajustar al Revisor con `F3`: velocidad, vista y oído. Tiene que alcanzarte a veces y nunca parecer injusto.
2. Sustituir por grabaciones los sonidos marcados con prioridad alta en `game/04`.
3. Grabar la partida de **cinco personas sin ayudar**. Apuntar dónde se paran, dónde corren y qué cuentan al final.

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
| Escuchar todo con cascos y ajustar volúmenes | Nadie ha oído todavía ni los efectos ni la música | Bajo |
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
