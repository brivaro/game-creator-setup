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
| Letras | Shippori Mincho y Noto Sans, OFL | `assets/fonts/` |

**Medidas:** 1 unidad es 1 metro, +Y arriba, −Z al norte. Las piezas apoyan en su base. Las colisiones son cajas simples o suelo fijo.

**Sin uso ahora:** `assets/models/modular_kit/`, `assets/textures/pbr/`, `tools/blender/` y `tools/generate_pbr_textures.py`. Se pueden borrar cuando se confirme que no se quieren para otra cosa.

## Lo que se mueve

- **Viento:** copas, hierba, arroz, cortinas, coladas, tiras de fiesta y billetes, todo con la misma ráfaga.
- **Máquinas:** tren con puertas, agarraderas y vaivén; barreras; noria; molinillos que se paran si te acercas.
- **Animales:** gaviotas en el aire y en la barandilla, garzas, cuervos, cangrejos, carpas, libélulas, luciérnagas y la gata.
- **El Revisor:** esqueleto de 88 huesos y 21 poses que se mezclan. Arrastra una pierna, te sigue con la cabeza sin mover el cuerpo, le crujen las vértebras, tamborilea con los dedos y el farol le cuelga a plomo. Escucha, se endereza cuando sospecha, se asoma a los escondites, se cuadra y hace reverencias.
- **Capturas:** abre los brazos, se queda quieto y te coge la cabeza con las dos manos. El billete de la boca se levanta. Luego, tres finales que se turnan: te devora, te pica la pantalla o te hace trizas.
- **Recuerdo de la mano:** a oscuras, la mano de Mio y la tuya. Se ve dos veces, y la segunda cambia el sentido de la primera.
- **Sustos del mundo:** un almiar que se cae, una mano entre el bambú, una pelota que baja sola la escalera, luces que se apagan hacia ti, pasos arriba, una maleta que se vuelca, él en el flash del estudio.
- **Manos de quien juega:** en el manillar y con el farolillo, que tiene inercia y baja al agacharse. Medidas de persona: el dedo medio ocupa la mitad de la mano. Los dedos largos son solo del Revisor.
- **Mio y la criatura:** figuras quietas. Se ven en los finales, en el recuerdo del santuario y en el cuaderno.

## Sonido

Cinco buses: general, música, efectos, ambiente e interfaz. El ambiente cambia con los metros recorridos y baja cuando alguien habla.

| Sonido | Estado | Qué conviene hacer |
|---|---|---|
| Campanas, reloj, cerraduras, palancas, monedas, papel, picabilletes, teléfono, radio | Sintetizado, correcto para el juego | Escuchar y ajustar volúmenes |
| Pasos | Sintetizados | Sustituir por grabados: es lo que más se oye |
| Cigarras y grillos | Sintetizados | **Grabación CC0, prioridad alta** |
| Olas, viento, puerto | Sintetizados | **Grabación CC0, prioridad alta** |
| Tren por dentro y por fuera | Sintetizado | **Grabación CC0, prioridad alta** |
| Gaviotas, cuervos, gata | Sintetizados | Grabación CC0, prioridad media |
| Música: trece piezas, con persecución por capas | Compuesta y sintetizada | Escucharla. Si gusta la composición pero no el sonido, abrir el MIDI con instrumentos mejores |
| Lluvia, trueno, grito, silbato, piedras, carracas, sello, pelota, risa | Sintetizados | Escuchar y ajustar volúmenes |
| Megafonía, bici, vagoneta, tiza, soplido, pasos mojados y vértebras | Sintetizados | Escuchar. La voz del altavoz es un murmullo a propósito: el texto va en el subtítulo |
| Voces | Sin grabar: el juego funciona con subtítulos | Última fase. Hoja lista en `GUION_VO_ES_EN.md` |

**Quién hace qué.** La IA puede sintetizar, recortar, igualar volúmenes y enlazar ficheros. Buscar grabaciones, escucharlas y decidir es trabajo de una persona con cascos. Sitios con material CC0: Freesound (filtra por *Creative Commons 0*), Sonniss GDC y Pixabay; lee la licencia de cada fichero.

**Cómo cambiar uno:** se deja el fichero nuevo con el mismo nombre en `assets/world/audio/` y se quita ese nombre de `audio.mjs`, para que no lo vuelva a generar. Se apunta en `CREDITS.md`.

**Voces:** `assets/audio/vo/<es|en>/<clave>.ogg`. Suenan en cuanto existen.

## Formato

WAV a 32 kHz para lo sintetizado, 44,1 o 48 kHz para lo grabado, y OGG para las voces. Menos de 40 ms de silencio al principio. Tres variantes o más en lo que se repite.
