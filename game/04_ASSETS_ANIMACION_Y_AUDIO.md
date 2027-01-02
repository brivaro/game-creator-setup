# 04 — Recursos, animación y sonido

## De dónde sale cada cosa

| Recurso | Origen | Dónde |
|---|---|---|
| Terreno, casas, tren, objetos, plantas, animales | Generador propio | `tools/world/` → `assets/world/` |
| Texturas de superficie | Poly Haven, CC0 | `assets/textures/pbr_cc0/` |
| Guijarros, agua, cáusticas, nubes, hojas, billetes y azulejos | Generador propio | `assets/world/tex/` |
| Láminas del cuaderno | Vistas del juego pasadas a acuarela | `assets/world/diary/` |
| Ambientes y efectos | Síntesis propia | `assets/world/audio/` |
| Música | Composición propia, en partitura editable y MIDI | `tools/world/music.mjs`, `game/music/` |
| Sellos del menú | Dibujo propio por código | `assets/world/stamps/` |
| Pasos | Síntesis propia, seis superficies con cuatro variantes | `assets/audio/sfx/steps/` |
| Letras | Shippori Mincho y Noto Sans, OFL. Respaldo japonés con Shippori Mincho Medium, chino y coreano con fuentes del sistema | `assets/fonts/` |

**Medidas:** 1 unidad es 1 metro, +Y arriba, −Z al norte. Las piezas apoyan en su base. Las colisiones son cajas simples o suelo fijo.

**Sin uso ahora:** `assets/models/modular_kit/`, `assets/textures/pbr/`, `tools/blender/` y `tools/generate_pbr_textures.py`. Se pueden borrar cuando se confirme que no se quieren para otra cosa.

## Lo que se mueve

- **Viento:** copas, hierba, arroz, cortinas, coladas, tiras de fiesta y billetes, todo con la misma ráfaga.
- **Paso a nivel**. Las cuatro lentes de `crossing_signal.gd` alternan cada 0,44 s siguiendo la campana 3D. Su ciclo de veinte golpes es independiente del sonido puntual de la señal del túnel.
- **Máquinas:** tren con puertas, agarraderas y vaivén; barreras; noria; molinillos que se paran si te acercas.
- **Animales:** gaviotas en el aire y en la barandilla, garzas, cuervos, cangrejos, carpas, libélulas, luciérnagas y la gata.
- **El Revisor:** esqueleto de 88 huesos y poses que se mezclan. Anda con peso sobre la pierna mala y sin que los pies patinen. El abrigo empapado, el farol y los billetes se mueven por física propia. Arrastra una pierna, te sigue con la cabeza, le crujen las vértebras, corre a cuatro patas, se agacha bajo los dinteles, registra, se cuadra y hace reverencias.
- **Capturas:** cuatro, según cómo te pille: de frente, por la espalda, desde dentro del abrigo y desde encima. Un solo plano, sin cortes.
- **Recuerdo de la mano:** a oscuras, la mano de Mio y la tuya se sueltan, y una tercera sube de lo negro y te agarra. Se ve dos veces, y la segunda cambia el sentido de la primera.
- **Sustos del mundo:** un almiar que se cae, una mano entre el bambú, una pelota que baja sola la escalera, luces que se apagan hacia ti, pasos arriba, una maleta que se vuelca, él en el flash del estudio.
- **Manos de quien juega:** en el manillar y con el farolillo, que tiene inercia y baja al agacharse. Medidas de persona: el dedo medio ocupa la mitad de la mano. Los dedos largos son solo del Revisor.
- **Mio, la criatura y los cinco viajeros:** respiran, parpadean, cargan el peso y vuelven un poco la cabeza cuando te acercas (`living_figure.gd`).
- **La gata:** mueve cola y orejas, parpadea, se estira, se lava, arquea el lomo al acariciarla y se eriza cuando él anda cerca.
- **Tu figura:** la ven los espejos y el modo foto. De niño, la de tus siete años.
- **Agua del techo:** tras la lluvia, los aleros gotean donde cae el agua de verdad.

## Sonido

Cinco buses: general, música, efectos, ambiente e interfaz. El ambiente cambia con los metros recorridos y baja cuando alguien habla.

**La música es la excepción.** El sitio suena por sí solo: insectos, viento, agua y madera. Cada pieza suena una vez al entrar en su tramo y calla entre uno y tres minutos y medio antes de volver (`Tuning.MUSIC_REST`). Si él anda cerca, callan primero las cigarras y la música, y ese hueco es el aviso. La persecución entra por capas y se apaga despacio al quedar a salvo. El depósito no tiene música: solo relojes. Antes de añadir una pieza, probar el sitio en silencio.

| Sonido | Estado | Qué conviene hacer |
|---|---|---|
| Campanas, reloj, cerraduras, palancas, monedas, papel, picabilletes, teléfono, radio | Sintetizado, correcto para el juego | Escuchar y ajustar volúmenes |
| Pasos | Sintetizados | Sustituir por grabados: es lo que más se oye |
| Cigarras y grillos | Sintetizados | **Grabación CC0, prioridad alta** |
| Olas, viento, puerto | Sintetizados | **Grabación CC0, prioridad alta** |
| Tren por dentro y por fuera | Sintetizado | **Grabación CC0, prioridad alta** |
| Gaviotas, cuervos, gata | Sintetizados | Grabación CC0, prioridad media |
| Música: compuesta para el juego, con persecución por capas | Compuesta y sintetizada | Escucharla. Si gusta la composición pero no el sonido, abrir el MIDI con instrumentos mejores |
| Lluvia, trueno, grito, silbato, piedras, carracas, sello, pelota, risa | Sintetizados | Escuchar y ajustar volúmenes |
| Megafonía, bici, vagoneta, tiza, soplido, pasos mojados y vértebras | Sintetizados | Escuchar. La voz del altavoz es un murmullo a propósito: el texto va en el subtítulo |
| Voces | Sin grabar: el juego funciona con subtítulos | Última fase. Hoja lista en `GUION_VO_ES_EN.md` |

**Quién hace qué.** La IA puede sintetizar, recortar, igualar volúmenes y enlazar ficheros. Buscar grabaciones, escucharlas y decidir es trabajo de una persona con cascos. Sitios con material CC0: Freesound (filtra por *Creative Commons 0*), Sonniss GDC y Pixabay; lee la licencia de cada fichero.

**Cómo cambiar uno:** se deja el fichero nuevo con el mismo nombre en `assets/world/audio/` y se quita ese nombre de `audio.mjs`, para que no lo vuelva a generar. Se apunta en `CREDITS.md`.

**Voces:** `assets/audio/vo/<es|en>/<clave>.ogg`. Suenan en cuanto existen.

## Formato

WAV a 32 kHz para lo sintetizado, 44,1 o 48 kHz para lo grabado, y OGG para las voces. Menos de 40 ms de silencio al principio. Tres variantes o más en lo que se repite.

## Recursos de primera persona y gato

Las piezas de ropa y calzado se generan en props.mjs con el prefijo travel_. TravelBody las articula en ejecución. La inspección reutiliza los modelos del mundo en un SubViewport que se libera al cerrar.

El maullido y el ronroneo son sintéticos. audio.mjs integra la frecuencia para conservar la fase al cambiar de tono. GuideCat sigue puntos de paso en la estación y la granja, comprueba el apoyo y el espacio en cada paso físico y espera ante un obstáculo. La caricia inclina la cabeza y tiene un intervalo de 2,4 s. Para la mezcla final sigue pendiente comparar con una grabación autorizada.
