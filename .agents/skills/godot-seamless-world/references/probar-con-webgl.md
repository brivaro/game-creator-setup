# Probar y mirar sin abrir Godot

El visor de `tools/world/preview/` carga el mundo generado en Chrome sin ventana y ejecuta los mismos `.gdshader` del juego, traducidos a WebGL2. Con él se construye, se comprueba y se fotografía en segundos.

**Es la forma normal de trabajar aquí.** Los servidores MCP de Godot y de Blender se dejan para lo que solo ellos pueden responder: cada paso suyo es una llamada con su respuesta, y aquí una orden devuelve una hoja con nueve cámaras.

## Qué usar para cada pregunta

| Pregunta | Herramienta | Tiempo en el Mac de desarrollo |
|---|---|---|
| ¿Cómo queda esto? | Un guion en `build/` con `stage.mjs` | 3 a 10 s, más 10 s si hay que generar |
| ¿Está todo bien? Una sola orden, con una foto de cada aviso | `node tools/world/prove.mjs --photos` | 2 min |
| ¿Hay algo a medias: postes colgando, ventanas cortadas, caras que faltan? | `node tools/world/carpentry.mjs` | 20 s |
| ¿Parpadea algo? | `node tools/world/flicker.mjs [zona]` | 2 a 60 s |
| ¿Falta suelo, hay muros en el camino? | `node tools/world/check.mjs` | 8 s |
| ¿Qué línea de código crea esto? | `node tools/world/who.mjs x y z` | 2 s |
| ¿Se entra, se alcanza, flota algo? | `node tools/world/reach.mjs` | 2 s |
| ¿Se cae alguien, se sale del mapa o se queda encerrado? | `node tools/world/flood.mjs` | 5 s |
| ¿Hay esquinas, postes, cables o matas en el aire? | `node tools/world/support.mjs [zona]` | 1 a 15 s |
| ¿Funciona la partida entera? | `node tools/gdsim/campaign.mjs <extension_api.json>` | 20 s |
| ¿Cómo es esta pieza suelta? | `studio()` en `preview/studio.mjs` | 3 s |
| ¿Dónde está vacío el recorrido? | `node tools/world/preview/walk.mjs 40` | 2 s |
| ¿Cuándo empieza el peligro? | `node tools/world/timeline.mjs` | 1 s |
| ¿Compilan los scripts y cuadran las escenas? | `python3 tools/gdcheck.py <extension_api.json>` | 2 s |
| ¿Están los textos en todos los idiomas? | `python3 tools/check_strings.py` | 1 s |
| ¿Hay sonidos rotos? | `node tools/world/check_audio.mjs` | 1 s |
| ¿Cómo se siente, va fluido, suena bien, colisiona en movimiento? | **Godot**, jugando | — |

`extension_api.json` se saca con `godot --dump-extension-api`, o de godot-cpp en la versión fijada.

## El ciclo

1. **Cambia la fuente** en `tools/world/*.mjs` o en `assets/shaders/`.
2. **Genera:** `node tools/world/build.mjs --fast`. Un cambio solo de shader no necesita generar.
3. **Fotografía** lo que has tocado con un guion de usar y tirar (abajo). Mira **una sola imagen**, la hoja.
4. **Corrige** y vuelve al 2. Dos o tres vueltas por cosa.
5. **Comprueba** todo a la vez, después de generar sin `--fast` (la oclusión solo se hornea ahí):

```bash
node tools/world/build.mjs && node tools/world/prove.mjs --photos
```

6. **Rehaz las imágenes** del proyecto si ha cambiado algo visible: `node tools/world/preview/gallery.mjs`.

## Un guion de usar y tirar

`build/` está fuera de Git: escribe ahí lo que necesites, por ejemplo `build/mira.mjs`, y ejecútalo desde la raíz con `node build/mira.mjs`.

```js
import { render, scene, cam, onRoad, bridge, shop, bath, revisor, light, COLD } from '../tools/world/preview/stage.mjs';

await render([
  // nombre, ojo, hacia dónde mira, hora, campo de visión
  scene(cam('camino', onRoad(96), onRoad(108, 1.4), ['noon'], 74)),
  // dos horas mezcladas; en noche, lantern: 1 enciende el farolillo; rain va de 0 a 1
  scene(cam('calle', onRoad(840), onRoad(856), ['dusk', 'blue', 0.5], 74, { rain: 0.8 })),
  // coordenadas del edificio: x, altura, z
  scene(cam('barandilla', bridge(147, [0, 1.6, -0.6]), bridge(150, [0, 1.1, -3.1]), ['golden'], 50)),
  // con el Revisor en una pose y una luz añadida
  scene(cam('vapor', bath([2.6, 1.55, -3.5]), bath([-0.9, 1.35, -8]), ['dusk'], 76), revisor(bath([-1, 0.32, -6.1]), 0, 'walk0'), { lights: [light(bath([-1, 1.4, -6]), 5, COLD, 0.6)] }),
], 'build/shots/mira', { sheet: 2 });
```

Guarda cada foto y las junta en `build/shots/mira/_hoja.jpg`, con su nombre. `sheet` son las columnas.

- **Horas:** `ride`, `noon`, `afternoon`, `golden`, `dusk`, `blue`, `night`, `late`, `dawn`.
- **Colocar cosas:** `onRoad(metros, altura, lado)`, `bridge(x, [a lo largo, alto, ancho])`, `shop(casa, …)`, `bath(…)`, `school(…)`, `rail(índice, …)`. `prop(nombre, matriz)` añade cualquier objeto de `assets/world/props/`.
- **Poses del Revisor:** las de `POSES`, en `conductor.mjs`. `portrait()` hace un retrato en el patio.
- **Añadir un edificio nuevo:** exporta en `stage.mjs` su función de coordenadas, como `bath`.
- **Muchas imágenes ya hechas:** `node tools/world/preview/shot.mjs <carpeta> --sheet --cols=4` las junta en una hoja.

## Cómo mirar

- **Desde los ojos del jugador:** 1,6 m de alto y campo de 70 a 78. Una vista aérea engaña.
- **Tres distancias por cosa:** de lejos, al llegar y a un metro.
- **La geometría, a mediodía.** Un sitio de noche se revisa con `['noon']` y luego con su hora real.
- **Hacia atrás y hacia los lados,** no solo hacia donde se anda.
- **Pregunta en cada foto:** qué flota, qué atraviesa, qué parece de juguete, qué está vacío, qué no se lee.
- Compara con `game/refs/`. Di lo que ves con franqueza, también lo que no convence.
- Si algo sale raro en una sola foto, sospecha primero de la cámara: suele estar dentro de una pared.

## Gastar poco

- Una hoja de nueve cámaras en vez de nueve imágenes. A 1920 px de ancho se distinguen los detalles; si uno importa, abre esa foto suelta.
- Junta en una orden los pasos seguidos: generar, fotografiar y comprobar.
- Lanza en paralelo lo que no dependa entre sí. `render()` ya reparte hasta cuatro páginas a la vez.
- Filtra la salida: `| tail -1`, `| grep FALLO`.
- Calcula en vez de mirar cuando se pueda. Distancias, huecos y alcances se miden con un guion y no necesitan foto.

## Un fallo encontrado, una comprobación nueva

Cuando alguien encuentra un fallo a ojo, busca la regla que lo habría cazado y añádela a `check.mjs` o `reach.mjs`. Unas flores que flotaban junto al puente dieron la prueba de «nada flota», que encontró además un cartel separado de su pared.

Después **haz fallar la prueba a propósito**: levanta un objeto 30 cm, ejecuta, confirma que lo señala y deshaz el cambio.

## Lo que el visor no enseña

- Lo que crean los scripts al arrancar: luz de la señal, farolillo en el suelo, partículas, texto, interfaz. Tampoco los recuerdos, que están ocultos a propósito.
- Oclusión en pantalla, luz con rebote, suavizado, niebla volumétrica y brillo de Godot. Los colores se parecen; no son idénticos.
- Movimiento. Se ven poses y horas sueltas, no transiciones.
- Rendimiento real. El número de llamadas y triángulos que imprime `shot.mjs` sirve para comparar dos versiones.

Di siempre qué se ha visto aquí y qué queda por ver en Godot.

## Añadir un shader al visor

En `viewer.html`: su nombre en las dos listas de shaders, sus texturas en `SAMP` y, si tiene parámetros por material, una línea en `surf`. Funcionan `VERTEX`, `NORMAL`, `UV`, `UV2`, `COLOR`, `TIME`, `EMISSION`, `BACKLIGHT`, `ALPHA_SCISSOR_THRESHOLD`, `unshaded` y `blend_add`. No hay `NORMAL_MAP`, `light()` ni `SCREEN_TEXTURE`: el relieve se hace con derivadas, como en `con_flesh.gdshader`.

## Si no arranca

- «No encuentro Chrome»: define `CHROME` con la ruta del ejecutable.
- «El visor no termina de cargar»: falta generar, o un shader no compila. El mensaje trae la línea.
- Node 22 o posterior. No hace falta instalar nada más.
