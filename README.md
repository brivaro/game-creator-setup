# Kit para crear videojuegos con IA

Este repositorio tiene dos partes:

- **Un kit reutilizable** para hacer juegos con agentes de IA: `docs/`, `.agents/skills/` y esta guía.
- **Un juego hecho con él:** *Summer Tide*, aventura de misterio en Godot 4.8. Su documentación está en `game/` y se empieza por `game/00_GDD_RESUMEN.md`.

| Quiero… | Voy a… |
|---|---|
| Abrir y probar *Summer Tide* | [Probar el juego](#probar-summer-tide) |
| Empezar un juego nuevo | [Empezar un juego](#empezar-un-juego-nuevo) |
| Saber qué falta por hacer | `game/06_ROADMAP_FASES_Y_QA.md` |
| Mejorar al Revisor en Blender | `game/07_REVISOR_EN_BLENDER.md` |
| Reutilizar sellos, iconos y arte propio | `game/arte/` |

---

## Guías

| Guía | Para qué |
|---|---|
| `docs/01` | Pedir luz, materiales, agua, cielo y vegetación con palabras exactas |
| `docs/02` | Trabajar con Claude Code y otros agentes, y qué instalar por motor |
| `docs/03` | Elegir motor según el juego |
| `docs/04` | Estilos, controles, animación, interfaz, rendimiento y fallos típicos |
| `docs/05` | Plantilla de reglas para el agente |
| `docs/06` | Skills: las que hay, las que conviene añadir y cómo revisarlas |
| `docs/07` | Mundos continuos, sin parpadeos y comprobables |
| `docs/08` | Historia, tensión, puzles y sonido |
| `docs/09` | Publicar en Steam e itch.io, con datos |
| `docs/10` | Criaturas que dan miedo: diseño, escultura, movimiento y dosis |

---

## Probar Summer Tide

En el PC con Godot 4.8 y Git LFS:

```bash
git lfs pull
godot --headless --path . --import
godot --path .
```

Las comprobaciones sin ventana están en `game/01_ARQUITECTURA_Y_STACK.md`. Para cambiar el mundo hace falta Node 22:

```bash
node tools/world/build.mjs
node tools/world/check.mjs
```

---

## Empezar un juego nuevo

### 1. Preparar la carpeta

1. Copia el kit a una carpeta nueva, sin `game/`, `src/`, `assets/` ni `config/`, y fuera de OneDrive, Dropbox o iCloud.
2. Conserva `tools/world/` solo si harás un mundo 3D generado: `lib.mjs`, `kit.mjs`, `check.mjs` y el visor se aprovechan casi enteros.
3. `git init` y `git lfs install`. Añade el `.gitignore` de tu motor.
4. Crea `game/refs/` con **entre 4 y 10 imágenes**. Escribe al lado qué tomar de cada una: «el color de esta», «el suelo de aquella». Es lo que más mejora el resultado.
5. Copia la plantilla de `docs/05` como `AGENTS.md`, y un `CLAUDE.md` que solo diga `@AGENTS.md`.

### 2. La entrevista

Pega esto como primer mensaje:

> *Lee `README.md`, `docs/01` a `docs/10` y las imágenes de `game/refs/`. No escribas código todavía.*
>
> *Actúa como director creativo y entrevístame con las preguntas del README, bloque a bloque, cinco como mucho cada vez. En cada pregunta dame dos o tres opciones concretas y tu recomendación, para poder contestar «elige tú». Si una respuesta es vaga, no la aceptes: repregunta con un ejemplo. Si dos respuestas se contradicen, dímelo.*
>
> *Al terminar, resume el juego en diez líneas, dime los tres mayores riesgos y espera mi visto bueno. Después crea los documentos de `game/` y rellena `AGENTS.md`.*

Una respuesta vale si alguien que no te conoce podría construir algo con ella.

#### Bloque 1. La idea

| Pregunta | Por qué se pregunta | Floja → útil |
|---|---|---|
| ¿Qué siente quien juega al terminar? | Decide todo lo demás | «Que mole» → «alivio y un poco de pena» |
| ¿Qué hace el 80 % del tiempo? | Es lo que hay que clavar primero | «Explorar» → «comparar dibujos con sitios reales» |
| ¿Qué tiene que no haya visto antes? | Sin esto no se recuerda | «Es muy bonito» → «la luz te deja ver y te delata» |
| ¿Cuál es la imagen que alguien compartiría? | Será la portada y el tráiler | «El protagonista» → «un tren que cruza el mar» |
| ¿Qué dos juegos gustan a tu público, y qué harás distinto? | Sitúa precio y expectativas | «Todos» → dos títulos y una diferencia |

#### Bloque 2. El tamaño

| Pregunta | Por qué | Floja → útil |
|---|---|---|
| ¿Cuánto dura una partida? | Fija la cantidad de contenido | «Lo que haga falta» → «una hora» |
| ¿Cuántos lugares distintos hay y cuánto se tarda en cruzarlos? | Evita mundos vacíos | «Un pueblo» → «siete zonas de 100 a 200 m» |
| ¿Qué **no** tendrá? | Lo que más proyectos salva | «Ya veremos» → lista cerrada |
| ¿Qué horas tienes a la semana y hasta cuándo? | Ajusta el plan a la realidad | «Muchas» → «diez, hasta junio» |
| Si solo quedara un nivel, ¿cuál sería? | Es lo primero que se construye | «El primero» → «el puente» |

#### Bloque 3. Mundo e historia

| Pregunta | Por qué | Floja → útil |
|---|---|---|
| ¿Quién soy, qué me falta y por qué hoy? | Da motivo para avanzar | «Un detective» → «vuelvo porque hoy se marcha todo el pueblo» |
| ¿Qué creo al llegar y qué era verdad? | Ahí está la historia | «Hay un secreto» → «los dibujos no eran suyos: son míos» |
| ¿Qué regla tiene este lugar? | Hace el mundo reconocible | «Es misterioso» → «no respondas si te piden el billete» |
| ¿Es un mundo continuo o por niveles? ¿Qué tapa cada cambio? | Evita saltos y cosas que aparecen | «Continuo» → «un túnel, una puerta, la noche» |
| ¿Qué se mueve cuando no hago nada? | Un mundo quieto parece roto | «Hay animales» → «gaviotas que levantan el vuelo a tu paso» |

#### Bloque 4. Reto

| Pregunta | Por qué | Floja → útil |
|---|---|---|
| ¿Qué puede salir mal y qué pierdo? | Sin riesgo no hay tensión | «Mueres» → «vuelves cerca, sin repetir puzles» |
| ¿Cómo aprendo cada mecánica sin leer? | Los tutoriales se saltan | «Un texto» → «la primera puerta solo se abre mirando» |
| ¿Qué pasa si me atasco? | La gente abandona ahí | «Hay pistas» → «a los 75 segundos una gata va hasta la pista» |
| ¿Cómo sube y baja la tensión? | Todo intenso cansa | «Cada vez más» → «calma, grieta, calma, persecución, refugio» |
| ¿Por qué se jugaría otra vez? | Boca a boca y reseñas | «Es rejugable» → «hay un final que casi nadie ve» |

#### Bloque 5. Aspecto y sonido

| Pregunta | Por qué | Floja → útil |
|---|---|---|
| De cada referencia, ¿qué tomo y qué no? | Impide mezclar estilos | «Así» → «el color sí, el nivel de detalle no» |
| ¿Qué color se reserva para lo importante? | El jugador aprende a leerlo | «Colorido» → «el verde frío es solo del enemigo» |
| ¿Qué hora y qué tiempo hace en cada parte? | Es media atmósfera | «De día y de noche» → «la tarde avanza con los pasos» |
| ¿Qué tres sonidos lo definen? | El oído hace la mitad | «Música épica» → «cigarras, campana, clic, clic» |
| ¿Qué se verá de cerca, a un metro? | Ahí se nota lo barato | «Todo» → «manos, farol y suelo» |

#### Bloque 6. Técnica y comprobación

| Pregunta | Por qué | Floja → útil |
|---|---|---|
| ¿Dónde se juega primero y en qué equipo mínimo? | Fija el presupuesto | «En PC» → «1080p a 60 en una gráfica media» |
| ¿Qué hay instalado, con versión exacta? | Evita código para otra versión | «Godot» → «4.8-stable» |
| ¿Cómo sabrá el agente, sin ti, que algo funciona? | Es lo que más reduce errores | «Lo probaré yo» → «validador, capturas y pruebas sin ventana» |
| ¿Qué se genera por código y qué se hace a mano? | Marca el ritmo de trabajo | «Todo con IA» → «mundo por código, personaje a mano» |
| ¿Quién consigue sonido, voces y licencias? | Siempre se queda para el final | «Ya se verá» → un nombre y una fecha |

#### Bloque 7. Público

| Pregunta | Por qué | Floja → útil |
|---|---|---|
| ¿Quién lo compra y dónde lo descubre? | Orienta tráiler y ficha | «Gamers» → «quien ve juegos de miedo en directo» |
| ¿Dónde termina la demo? | Es la mejor publicidad | «Tras el primer nivel» → «justo cuando el tren se hunde» |
| ¿Qué precio y qué idiomas? | Cambia ingresos y alcance | «Barato» → «6,99 €, dos idiomas y ficha en seis» |
| ¿Quiénes son las cinco primeras personas que lo probarán? | Sin nombres no ocurre | «Amigos» → cinco nombres |
| ¿Qué resultado te haría continuar o parar? | Protege tu tiempo | «Que guste» → «6 de 10 terminan la demo» |

### 3. Los documentos

Siete ficheros cortos que describen el juego **como es ahora**. El historial lo guarda Git.

| Fichero | Responde a |
|---|---|
| `00_GDD_RESUMEN.md` | Qué es, qué se siente, qué no tendrá y qué hay que demostrar. Una página |
| `01_ARQUITECTURA_Y_STACK.md` | Versiones, carpetas, comandos y presupuesto |
| `02_DIRECCION_ARTE_Y_SHADERS.md` | Color y luz por zona, materiales, interfaz |
| `03_3C_MECANICAS_Y_GAME_FEEL.md` | Controles, números y orden en que se aprende |
| `04_ASSETS_ANIMACION_Y_AUDIO.md` | De dónde sale cada recurso, licencia y qué falta |
| `05_NIVELES_IA_Y_PROGRESION.md` | Historia, zonas, enemigo, pistas y finales |
| `06_ROADMAP_FASES_Y_QA.md` | Qué está hecho, qué no se ha probado y qué va después |

Los de `game/` en este repositorio sirven de ejemplo.

### 4. Las fases

Una fase por sesión, con commit al empezar y al acabar. **No pases a la siguiente sin cumplir la condición.**

| Fase | Se construye | Condición para seguir |
|---|---|---|
| **1. Comprobar** | Arranque, validador, capturas automáticas y pruebas sin ventana | El agente detecta solo un fallo puesto a propósito |
| **2. Jugar en gris** | El verbo principal, con cajas, y reinicio inmediato | Apetece repetirlo sin gráficos |
| **3. Un minuto perfecto** | Una zona pequeña con arte, luz, sonido y un puzle finales | Alguien de fuera dice «quiero más» |
| **4. El recorrido entero** | Todo el mundo, sencillo, de principio a fin | Se termina y el repaso cada 40 m no muestra tramos vacíos |
| **5. Contenido** | Historia, puzles, enemigo, vida y finales | Cinco personas terminan sin ayuda |
| **6. Acabado** | Sonido, interfaz, mando, accesibilidad e idiomas | Nada de fábrica a la vista |
| **7. Rendimiento y fallos** | Medir, optimizar, intentar romperlo | Presupuesto cumplido en el equipo mínimo |
| **8. Lanzar** | Ficha, tráiler, demo y versión final | Lista de `docs/09` completa |

Las fases 1 y 3 son las que más gente se salta y las que más tiempo ahorran.

**Petición para arrancar una fase:**

> *Lee `AGENTS.md`, `game/00` y `game/06`. Vamos con la fase N. Dime qué vas a construir, cómo comprobarás que funciona y qué puede salir mal. Cuando esté, enséñame capturas a la altura de los ojos, el resultado de las comprobaciones y la lista de lo que no has podido probar.*

**Petición para revisar lo hecho:**

> *Recorre el juego como alguien que lo abre por primera vez. Dame, por tramo, dónde me pierdo, dónde me aburro y dónde está vacío, ordenado por lo que más daño hace. Propón una sola mejora por tramo, que cuente algo.*

### 5. Reglas que ahorran semanas

1. Primero la comprobación, luego el contenido.
2. Una causa antes que un parche. Quien no sabe por qué falla, lo arregla dos veces.
3. Todo lo que se añade cuenta algo o se quita.
4. Nada aparece, desaparece ni cambia de golpe a la vista del jugador.
5. Mira desde los ojos del jugador, no desde arriba.
6. El sonido entra pronto, aunque sea provisional.
7. Enséñalo antes de que te parezca listo.
8. Pregunta siempre qué no se ha probado.
