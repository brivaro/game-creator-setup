---
name: procedural-props
description: "Modelar por código objetos y mobiliario que aguantan la mirada a un metro: botellas, cajas, herramientas, muebles, plantas, letreros. Usar al crear o mejorar decorado, cuando algo parezca de juguete o una caja lisa, cuando un objeto se vaya a coger y girar en la mano, o para vestir una sala con cosas que cuenten quién vivió ahí."
---

# Objetos con forma de verdad

Nada de cajas de colores. Cada objeto se reconoce por su silueta, tiene una medida real y está gastado donde se toca.

## Antes de modelar

1. Mira en `tools/world/clutter.mjs`, `lost.mjs`, `details.mjs` y `kit.mjs`: quizá ya existe.
2. Apunta tres medidas reales. Una botella de ramune mide 19 cm; una caja de sake, 30 × 30 × 27.
3. Decide qué lo delata a contraluz (el cuello estrangulado, el asa, la boca) y qué cuenta (una etiqueta a medio despegar, una zapatilla del revés).

## Cómo se construye

| Forma | Función |
|---|---|
| Revolución: botellas, cubos, cuencos | `lathe` con perfil de 8 a 14 puntos, con canto, cuello y base |
| Piezas con canto que recoge luz | `bbox`, no `box`, a menos de dos metros |
| Asas, tubos, cuerdas, ramas | `tube` con radio variable |
| Canales, molduras, bordillos | `sweep` |
| Tela y hojas | `quad` con `tess`; `cloth_*` y `leaf_*` ya se mueven con el viento |
| Letras | `write` de `glyphs.mjs`, siempre con sentido y sin marcas |

- Varía con `rng(semilla)`: tono, giro, nivel del líquido, una tabla más alta. Dos objetos iguales juntos delatan al generador.
- Un grupo cuenta algo: tres botellas vacías junto a un banco y una llena.
- Apoya de verdad: `support.mjs` avisa de lo que flota. Una planta nace de su tierra, con tallo.
- Lo que se coge se registra en `props.mjs`; lo fijo se llama desde su zona.
- Colisión sencilla con `solid` si estorba el paso.

## Mirar

```js
import { studio } from '../tools/world/preview/studio.mjs'; import * as C from '../tools/world/clutter.mjs';
await studio([['ramune', (k) => C.ramune(k), 0.2], ['cubo', (k) => C.bucket(k, { water: 1 }), 0.35, 40]], 'build/shots/piezas', 4);
```

Mira la hoja y pregunta: ¿se sabe qué es sin el nombre?, ¿parece usado?, ¿hay aristas perfectas?, ¿se ve por dentro lo que debería verse? Después colócalo y míralo otra vez en su sitio y con su luz.
