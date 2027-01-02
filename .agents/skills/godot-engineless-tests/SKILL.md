---
name: godot-engineless-tests
description: "Ejecutar los scripts reales de Godot (GDScript) en Node, sin el motor: suites del proyecto, una campaña completa jugada por un robot del menú a cada final y guiones cortos para probar una mecánica. Usar cuando cambie código de juego, banderas, disparadores, puertas, la IA del perseguidor o el orden de la historia, cuando Godot no esté instalado, o antes de decir que una partida se puede terminar."
---

# Jugar sin motor

`tools/gdsim/` traduce cada `.gd` a JavaScript y lo ejecuta sobre un árbol de nodos, señales, animaciones, físicas de cápsula y rayos, y las escenas `.tscn` del proyecto. Corre a cientos de veces la velocidad real.

```bash
API=build/api/extension_api-4-8.json          # godot --dump-extension-api, o de godot-cpp en la versión fijada
python3 tools/gdcheck.py $API                 # tipos, métodos y nodos que no existen
node tools/gdsim/run.mjs $API gameplay_rules story_zones
node tools/gdsim/campaign.mjs $API --end=give # también board, ask y home; --seed=N, --diff=0..2, --voices y las rutas --under --market --school --back
```

La campaña se reparte en cinco tramos a la vez y avisa de atascos, objetos que no se alcanzan, esperas que no acaban, frases repetidas y errores de script. Un final solo cuenta si se registra en el perfil.

## Cuándo usar qué

| Cambio | Prueba |
|---|---|
| Un script | `gdcheck.py` y la suite que lo cubra |
| Una bandera, un disparador o una puerta | El tramo de campaña: `--part=N` |
| Un camino o una sala opcional | Una opción nueva en `campaign.mjs`, como `--back` |
| Una regla de juego | Un caso en `src/tests/` que falle al quitar la regla |

## Un guion de usar y tirar

```js
import { boot, frame, tap, A } from '../tools/gdsim/engine.mjs'; import { Bot, open } from '../tools/gdsim/player.mjs';
const { tree, root } = boot(process.cwd(), 'build/api/extension_api-4-8.json'); await frame(1);
const game = await open(tree, root), bot = new Bot(game, console.log);
game._debug_jump(5); await frame(5); await bot.clear();      // capítulo, como F3
await bot.nav([499.1, 24.86, -398.6]); await bot.use('Calle/LostBento'); console.log(A.GameState.has_flag('lost_bento'));
```

`go` va en línea recta, `nav` rodea obstáculos, `route` sigue los metros del recorrido, `use` mira y toca con el rayo real, `until` espera una condición con límite.

## Ver una cinemática o un personaje en movimiento

`tools/world/preview/motion.mjs` ejecuta el GDScript del personaje, anota dónde queda cada hueso en varios instantes y se lo da al visor:

```bash
node tools/world/preview/motion.mjs --check              # a 30, 60 y 144 pasos/s: nada explota, el abrigo no atraviesa, los pies no patinan
node tools/world/preview/motion.mjs girar --fov=30       # una tira: andar, parar, girar, correr, bajar, levantarse
node tools/world/preview/motion.mjs --catch=espalda      # una captura entera, desde los ojos del jugador
node tools/world/preview/night.mjs golpe                 # escenas guiadas: golpe, carretera, visita, armario o mesa, con sus párpados y su cámara
```

`night.mjs` es el ejemplo para copiar. Con el mismo truco se fotografía cualquier escena guiada: abre el juego con `open()`, dispara el suceso, y en cada paso guarda la cámara activa y las matrices de lo que se mueve; luego `render()` de `stage.mjs` con `solo: true` en cada escena. Así se ven, sin motor, una mano que no llega, una cámara que se da la vuelta o una cabeza que tapa el plano.

## Reglas

- **Juega también con otras semillas y en difícil** (`--seed=7 --diff=2`). En la primera partida al robot no le atrapan nunca, y los fallos de reaparición y de persecución no se ven. Cuenta las capturas de cada tramo: más de seis es que algo es injusto, o que el robot no se esconde.
- Los fallos del robot no son del juego hasta comprobarlo: mira la coordenada con `what.mjs`.
- Si el motor emulado no tiene una clase o un método, añádelo en `engine.mjs` con el comportamiento de la documentación, no con un apaño para que pase.
- Una prueba nueva se demuestra quitando lo que protege.

## Lo que no cubre

Imagen, sonido, rendimiento, maquetación de la interfaz, Jolt y mando físico. Di siempre «comprobado en simulación» y deja apuntado lo que falta ver en Godot.
