# 02 — Dirección de arte

## La idea

Verano japonés de anime con materiales reales: colores limpios y valientes, luz creíble y objetos usados. Ni foto ni dibujo plano. Las referencias están en `refs/REFERENCIAS.md` y las capturas del estado actual, en `refs/05_visor/`.

## Color por tramo

| Tramo | 60 % | 30 % | 10 %, lo que hay que mirar |
|---|---|---|---|
| Tren y mediodía | Azul de cielo y mar, verde arroz | Asfalto, madera oscura, crema | Rojo: buzón, tejado, señales, torii |
| Tarde | Oro y melocotón | Piedra, teja, madera cálida | Bermellón de barandillas y flores |
| Anochecer | Malva y ámbar | Siluetas de aleros y cables | Ventanas encendidas |
| Noche | Azul profundo | Bambú, cedro, piedra | Faroles cálidos; **verde azulado, solo del Revisor** |
| Amanecer | Rosa y lavanda | Agua, hormigón | El sol |

El verde azulado frío no se usa en nada más. Cuando aparece, es él.

## La luz

- **Una hora por metro.** Nueve ajustes (`ride`, `noon`, `afternoon`, `golden`, `dusk`, `blue`, `night`, `late`, `dawn`) se mezclan a lo largo del camino. La **noche de la cosecha** (`harvest`) va aparte: luna grande y naranja, cielo pardo y farolillos cálidos.
- **Tren:** el sol cruza las ventanas y cae en el suelo y los asientos verdes, con haces suaves y polvo. El cristal va aparte y no proyecta sombra.
- **Noche:** sin farolillo solo se intuyen siluetas; con él se ven unos nueve metros. Los faroles son islas. El brillo se ajusta en el menú.
- **Lluvia:** se aplica encima de cualquier hora: cielo cerrado, sol velado, suelos mojados y más niebla. Entra y se va andando. En la primera partida cae entre el puerto y la escalera, y escampa arriba, con el sol en el mar.

## Shaders (`assets/shaders/world/`)

| Shader | Qué hace |
|---|---|
| `terrain` | Hierba, tierra, roca, arena y grava que compiten por altura; cáusticas en el fondo |
| `water` | Color por profundidad, olas, espuma, camino de sol |
| `sky` | Degradado, cúmulos iluminados por el sol de cada hora, cirros, estrellas y luna |
| `foliage`, `grass`, `paddy` | Viento por ráfagas, luz a través de la hoja y fundido con la distancia |
| `con_flesh`, `con_paper`, `conductor` | Piel, billetes y lana del Revisor, siempre mojados. Guardan la posición en reposo en las UV para que el grano no resbale |
| `steam` | Vapor del baño |
| `cloth` | Cortinas, coladas, tiras de fiesta y billetes que mueve la misma ráfaga que a los árboles |
| `conductor` | Tela que absorbe la luz, borde frío y cara de papel |
| `memory_ghost` | El objeto que falta, dibujado en el aire como acuarela |
| `convex_mirror`, `light_shaft` | Espejos de curva y haces de luz |

## Suelos y caminos

- Un camino es una curva y un cruce es una sola forma. Nada de cintas superpuestas.
- **Santuario:** losas irregulares con canto y junta sobre guijarros claros, pasos sueltos hacia la pagoda y el tablón.
- **Puerto y calle:** adoquín con bordillo. **Monte:** grava con piedras sueltas en el borde. **Campo:** asfalto agrietado.

## Relieve

El adoquín, los muros de piedra, el balasto de las vías, la grava de los caminos y la del santuario llevan paralaje con oclusión en calidad alta y ultra: las juntas y los huecos se hunden y las piedras de delante los tapan. La altura del adoquín sale de su mapa de normales con `relief.mjs`; la de la grava la escribe `textures.mjs`. La profundidad en metros está en `materials.mjs` (`relief`). Solo ahí: en madera, estuco o tela no aporta, y los tejados y las losas ya tienen forma de verdad.

## Contra el parpadeo

Dos caras en el mismo plano parpadean. `planes.mjs` las separa 1,2 mm al construir y `flicker.mjs` lo demuestra en todo el mundo y en cualquier orientación: «nada parpadea». Además, todas las texturas 3D llevan mipmaps y compresión, y el detalle se apaga con la distancia. El motivo de cada regla está en `docs/07`.

## Interfaz

- **Letra:** Shippori Mincho para títulos y cuaderno; Noto Sans para lo demás.
- **Material:** papel crema, tinta sepia y un único rojo de sello.
- **Poca y diegética:** cuaderno, notas y farolillo están en las manos. El HUD solo muestra una acción, un subtítulo o un aviso.
- **Láminas del cuaderno:** son vistas reales del mundo pasadas a acuarela, con el objeto que falta en el sitio. Se rehacen con un comando cuando cambia el escenario.

## Antes de dar por buena una zona

1. Tres capturas a la altura de los ojos y una en gris.
2. Se entiende adónde ir sin leer nada.
3. Hay algo que se mueve, algo usado y algo raro.
4. Una vuelta lenta de 360° sin parpadeos.

## Lectura sobre el paisaje

El encuadre del menú conserva el tren y la línea del mar. Un degradado oscuro detrás del título y las opciones protege la lectura al pasar junto a los árboles. En ajustes, el azul tinta separa los controles del paisaje. Una marca lateral y un contorno independiente distinguen la sección elegida y el foco.

En los arrozales, los postes y la cuerda siguen los límites del camino, respetando los accesos. La silueta lejana del árbol grande usa su propia malla. Revisar la transición también en movimiento desde el tren.
