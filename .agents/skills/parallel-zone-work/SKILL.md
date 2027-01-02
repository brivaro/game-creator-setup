---
name: parallel-zone-work
description: "Repartir el desarrollo del juego entre varios agentes a la vez sin que se pisen: una copia del proyecto por zona o sistema, turnos para generar y fotografiar, y unión a tres bandas al acabar. Usar cuando haya dos o más zonas, sistemas o revisiones independientes, o cuando una tarea larga bloquee al resto."
---

# Varias manos, un mundo

```bash
W=<carpeta temporal fuera del proyecto>
node tools/work/zone.mjs new $W puente granja sonido      # una copia por tarea y la base común
cd $W/puente && node tools/work/zone.mjs turn $W -- "node tools/world/build.mjs --fast && node build/mira.mjs"
cd <proyecto> && node tools/work/zone.mjs merge $W puente  # trae la fuente; lo que choca queda en build/merge
```

Después de unir se genera el mundo una vez, se pasan todos los validadores y se juega la campaña.

## Cómo repartir

- Una tarea, un dueño y unos ficheros. La zona nueva vive en su módulo (`alley.mjs`, `farm.mjs`) y solo añade una llamada en `regions.mjs` y una sección propia en `story.mjs`.
- Lo que comparten todos (piezas del kit, banderas, textos, reglas) se decide y se escribe antes de copiar.
- Cada encargo dice: qué tiene que sentir quien juega, dónde va en coordenadas, qué ficheros toca y cuáles no, qué claves de texto usa, qué comprobaciones debe pasar y qué debe devolver.
- Textos nuevos en un fichero aparte y `python3 tools/add_strings.py`. Números en `config/tuning.gd` bajo un título propio.

## Qué modelo para cada cosa

- **Construir una zona, conectar un módulo, corregir una lista de avisos, revisar código:** un modelo mediano con una chuleta de una página (kit, coordenadas, órdenes, cómo se sabe terminado). Rinde igual y gasta varias veces menos.
- **Diseñar el sistema, la lógica delicada, unir copias y decidir qué se queda:** el modelo principal, en la conversación.
- Entre tres y seis agentes a la vez, cada uno con una tarea cerrada. Catorce a máximo esfuerzo agotan una ventana de uso en media hora y dejan todo a medias.
- Pide que cada copia genere y valide en todo momento: si se corta a mitad, lo hecho se une igual.
- La chuleta dice qué no leer. Los documentos largos y los ficheros de líneas enormes son donde se va el gasto.

## Mientras trabajan

- Generar, fotografiar y jugar la campaña van siempre con `turn`: cuatro a la vez, para no ahogar el equipo.
- Cada agente mira sus fotos y corrige antes de entregar. Entrega rutas, lo que ha comprobado y lo que no.
- Otro agente revisa con la intención de romperlo: entra por donde no toca, vuelve atrás, carga una partida a medias.

## Al unir

1. De una en una, empezando por la que toca piezas comunes.
2. Las listas que crecen por los dos lados (imports, `PROPS`, `CLASSES`, signos, tramos de campaña) las une solas `union.py`. En las líneas larguísimas del generador dos cambios distintos chocan sin pisarse: `python3 tools/work/tokens.py base nuestro suyo salida` las une palabra a palabra. El resto de choques, leyendo las dos intenciones. Si dos tareas cambian la misma línea, gana la que entiende el motivo de la otra.
3. Genera, valida y juega. Solo entonces une la siguiente.
