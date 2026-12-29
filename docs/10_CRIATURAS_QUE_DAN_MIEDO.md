# 10 — Criaturas que dan miedo

Cómo diseñar, construir y dosificar un perseguidor, y hasta dónde llega cada técnica. Sirve para cualquier motor.

## 10.1. Qué asusta

El miedo no está en que sea feo. Está en que **casi** sea una persona y se comporte con un propósito.

| Recurso | Por qué funciona | Ejemplo |
|---|---|---|
| Proporción equivocada | El ojo mide cuerpos sin querer | Cuello largo, manos hasta la rodilla, cabeza pequeña |
| Una regla rota | Un solo gesto imposible basta | La cabeza gira sin que gire el cuerpo |
| Cortesía | No sabes cuándo se acabará | Hace una reverencia sin dejar de mirarte |
| Algo tapado | Imaginas peor de lo que se modela | Un papel sobre la boca |
| Mirada que responde | Te convierte en el tema | Si te paras, se para |
| Señales de otros | Ya le pasó a alguien | Manos dentro del abrigo |

**Lo desagradable** sale de materiales que reconoces en el sitio equivocado: papel mojado sobre piel, dientes donde hay encía, uñas demasiado largas. La sangre asusta menos.

## 10.2. Dosificar

1. **Silueta** a contraluz.
2. **Espalda** o parte del cuerpo.
3. **Manos** y sonido propio.
4. **Encuentro** en el que puedes esconderte y mirar.
5. **La cara**, entera, solo si te atrapa.

Si la cara se ve en el primer minuto, el resto del juego la explica.

Que esté **de verdad** antes de la mitad de la partida. Las apariciones que no pueden hacerte nada dejan de asustar a la tercera.

## 10.3. Construirla

| Técnica | Llega hasta | Cuándo |
|---|---|---|
| Piezas sueltas con giros por código | Un muñeco. Sirve de lejos | Prototipo |
| **Escultura por campos de distancia** (formas que se funden) | Cuerpos orgánicos creíbles en penumbra. Sin poros ni expresión | Sin programa 3D, o para iterar rápido |
| Escultura a mano y texturas pintadas | Primer plano | La cara del juego |
| Modelo base con licencia clara, muy cambiado | Primer plano, antes | Si no esculpes. Revisa la licencia y aléjate del original |

**Piezas sueltas y rígidas se notan siempre.** Desde el primer día, un esqueleto: codos, muñecas, dedos con tres falanges, cuello en dos tramos y mandíbula.

**Campos de distancia, en cuatro reglas:**
- Funde formas con un radio pequeño y resta para los huecos: cuencas, mejillas, fosas.
- El ruido va dentro de la forma, no en la textura, para que las sombras lo lean.
- La oclusión se calcula con la propia forma: es barata y muy fina.
- Guarda la posición en reposo en las UV. Si el grano sale de la posición deformada, resbala al moverse.

## 10.4. Moverla

- **Poses, no ciclos.** Quince o veinte posturas claras, mezcladas con suavidad, dan más carácter que tres animaciones largas.
- **Cada estado se reconoce en negro:** escuchar, sospechar, buscar, perseguir.
- **Asimetría.** Arrastra una pierna, un hombro más bajo.
- **Quietud.** Lo más inquietante es que no haga nada y siga mirándote.
- **Encima de la pose, vida:** respiración, un tic cada pocos segundos, dedos, ropa que llega tarde, objetos que cuelgan a plomo.
- **Los pies no patinan:** la fase del paso sale de los metros recorridos, no del tiempo.
- **Comparte las poses** entre el motor y el visor: lo que ves en la prueba es lo que se mueve en el juego.

## 10.5. El momento en que te atrapa

1. **Pausa.** Abre los brazos y espera medio segundo. Ahí está el miedo.
2. **Contacto en primera persona.** Las manos se cierran a los lados de la cámara.
3. **La cara**, con una luz pequeña desde abajo.
4. **Corte** antes de que dé tiempo a estudiarla.

Menos de tres segundos en total, con varias versiones y una opción suave.

## 10.6. Que sea parte del puzle

Un enemigo que además es **la llave** obliga a acercarse a lo que da miedo: una puerta que solo se abre si él está en su sitio, un interruptor que solo él puede pisar. Tiene que haber un hueco desde el que esperar y dos maneras de lograrlo.

## 10.7. Comprobar

- [ ] La silueta se reconoce en negro y a tamaño pequeño.
- [ ] Se le oye antes de verle.
- [ ] De lejos y de noche se ve menos de lo que hay.
- [ ] Ningún brazo atraviesa el cuerpo en las posturas extremas.
- [ ] La captura, vista diez veces, sigue sin aburrir ni dar risa.
- [ ] Alguien que no conoce el juego dice qué quiere el personaje.

## 10.8. Peticiones que funcionan

> *"Design a pursuer from this one-line motive: [motive]. Give me the silhouette, one broken human rule, one polite gesture, one hidden thing, and the order in which the player discovers each."*

> *"Sculpt it with signed distance functions, skin it to a skeleton with finger and jaw bones, and export the poses as data the engine and the previewer both read. Show me face, hands, profile and full body in night light before animating."*

> *"Rate this creature honestly from the captures: what looks like a toy, what reads as procedural, and the three changes with the most effect on fear."*
