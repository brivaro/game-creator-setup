# 08 — Historia, tensión y puzles en juegos narrativos

Guía para juegos en primera persona de exploración, misterio y miedo sin combate. Sirve para pedir historia y diseño a una IA sin recibir algo genérico.

---

## 8.1. Una historia que cabe en una frase

Antes del guion, responde a esto en una línea cada una:

1. **Quién soy y qué me falta.**
2. **Qué me trae aquí hoy**, y por qué no puedo dejarlo para mañana.
3. **Qué creo al llegar** y **qué era verdad.** La distancia entre las dos es la historia.
4. **Qué regla tiene este lugar.** Una sola, que se pueda romper.
5. **Qué elijo al final** y qué pierdo en cada opción.

Si la verdad final no cambia el sentido de algo que el jugador ya vio, no es un giro: es información.

**Siembra y cosecha.** Cada revelación necesita dos pistas anteriores a la vista. Haz una tabla: revelación, primera pista, segunda pista, momento. Si una fila queda vacía, falta algo por colocar.

## 8.2. Contar sin parar al jugador

| Medio | Para qué sirve | Límite |
|---|---|---|
| Objeto en su sitio | Contar lo que pasó hace un rato: té templado, ventilador encendido | Se entiende sin texto |
| Frase del protagonista | Reaccionar o dudar. Nunca describir lo que ya se ve | Menos de 4 segundos |
| Nota o cartel | Una regla, un dato para un puzle, una voz distinta | Menos de 60 palabras |
| Cuaderno | Memoria y brújula: vuelve a él quien se pierde | Una idea por página |
| Radio, teléfono, megafonía | Una voz que no responde | Pocas veces |

Escribe los diálogos en voz alta. Quita la primera palabra de cada frase y mira si sobra. Un personaje que lo explica todo no da miedo ni pena.

**Más diálogo no es más texto seguido.** Repártelo: una línea al tocar algo, otra veinte metros después, un silencio donde el jugador espera otra.

## 8.3. La curva: calma, grieta, amenaza, alivio

- **La calma es la mitad del miedo.** Un lugar bonito y vivo crea algo que perder. Dale tiempo real antes de la primera grieta.
- **Primera grieta:** algo pequeño y comprobable que está mal. Se puede volver a mirar.
- **Escalera de amenaza:** se intuye, se ve lejos, se ve cerca, habla, persigue. No te saltes peldaños.
- **Después de un pico, un refugio.** Un sitio donde se sabe que no puede entrar.
- **El silencio es un sonido.** Quitar las cigarras asusta más que añadir un golpe.
- **Una voz que cuenta atrás.** Avisos públicos, radio o cartas que saben cada vez más del jugador. Cuestan una frase y cosen la historia entera.
- **La misma escena dos veces.** Enséñala al principio con una lectura y al final con la contraria. Es la revelación más barata y la que más se comenta.
- **Mirar desde un escondite** da más miedo que correr: la amenaza actúa, y tú solo puedes mirar.

### El perseguidor

- **Una silueta que se reconoce en negro**, un sonido propio y una regla que el jugador pueda aprender.
- **Se le oye antes de verle**, siempre. La sorpresa barata gasta la confianza.
- **Quiere algo concreto.** «Matar» aburre; «pedirte el billete» inquieta.
- **Es justo.** Da margen, no aparece a la espalda y al atrapar devuelve cerca, sin repetir puzles.
- **Aparece menos de lo que se espera.** Cada aparición enseña algo nuevo sobre él.
- Ofrece una dificultad **tranquila**: la historia entera sin que pueda atraparte.
- **Mide cuándo empieza el peligro.** Haz una lista de sucesos con su metro o su minuto. Si nada puede hacerte daño hasta pasada la mitad, adelanta un encuentro.

El diseño y el movimiento de la criatura están en `10`.

**Que parezca listo sin hacer trampas.** Cuatro piezas sencillas dan más que una IA compleja:

1. **Memoria corta:** recuerda dónde te encontró y qué truco repites.
2. **Regulador de tensión:** se acerca si llevas rato a salvo y se retira si lleva rato encima. Lo mandas a una zona, nunca a tu posición exacta.
3. **Un cambio que se oye:** cada estado tiene su sonido, y el silencio es uno de ellos.
4. **Ayuda invisible:** tras varias derrotas seguidas, afloja un poco.

**El susto fuerte** funciona si lo provoca un error del jugador, dura poco, varía y se puede suavizar en ajustes. Si salta porque sí, cansa.

### Herramientas del jugador

**Toda herramienta de sigilo merece un puzle.** Si solo sirve para escapar, mucha gente no la usa nunca. Ponle una puerta que la necesite.

Dale dos o tres, cada una con precio: distraer pero gastar, parar pero delatarse, salvarse una sola vez. Que salgan de la historia: el silbato de la jefa de estación manda sobre un revisor.

## 8.4. Puzles que pertenecen al sitio

Un buen puzle se resuelve mirando el lugar, no probando combinaciones.

1. **Meta visible.** Se ve lo que está cerrado antes de encontrar cómo abrirlo.
2. **La regla está cerca**, pero en otra forma: un dibujo, un orden, un número de cosas.
3. **Una idea por puzle.** La segunda vez, la misma idea con un giro.
4. **Respuesta inmediata** a cada intento: sonido, movimiento o las dos cosas.
5. **El fallo no castiga**: reinicia el intento y ya está.
6. **Dos pistas distintas** para cada solución, y ninguna depende solo del color ni solo del oído.

**Laberintos.** Pocos pasillos sin salida, varias vueltas que conectan, referencias altas visibles y un sonido que oriente. Lo que asusta es decidir, no perderse diez minutos.

**Ayudas en tres escalones:** el lugar señala (luz, líneas, un animal que espera); el personaje lo comenta; al cabo de un rato, la ayuda va hasta la pista. Mide el tiempo sin avanzar, no los fallos.

### Vehículos en un juego pequeño

Una bici o una vagoneta rompen el ritmo de andar, pero encogen el mapa. Dales un tramo propio, una velocidad parecida a correr y un final que pertenezca al sitio: una escalera, un cartel, un tope de vía. Que se pueda volver a por ellos. Los raíles son el vehículo más fácil de acotar.

## 8.5. Vida sin personajes

Un mundo sin gente no puede estar quieto. Reparte tres capas: algo grande y lento (nubes, mareas, un tren lejano), algo mediano que cruza (aves, un gato, ropa al viento) y algo pequeño al lado del camino (cangrejos, peces, libélulas). Los animales reaccionan: se apartan, miran o callan. Su silencio avisa.

## 8.6. Sonido, por orden de importancia

1. **Pasos** según el suelo. Es lo que más se oye en todo el juego.
2. **Ambiente** por zona y hora, con fundidos largos y sin bucle que se note.
3. **Sonidos con significado**: pista, éxito, peligro. Cada uno distinto y siempre el mismo.
4. **Música** poca, en los momentos que se quieren recordar.
5. **Voces** al final. El juego funciona primero con subtítulos.

La síntesis por código sirve para campanas, zumbidos, clics y alarmas. Las cigarras, las olas, las aves, el tren y el piano ganan mucho con grabaciones reales con licencia CC0 o comprada. Cada fichero va a `CREDITS.md` el mismo día que entra.

**Música por capas.** Compón la persecución en dos o tres pistas de igual duración que suenan siempre a la vez y abre o cierra su volumen según el peligro. No se notan los cambios y nunca se descuadran. Que suba deprisa y baje despacio. Escríbela en un formato legible y exporta MIDI, para que una persona pueda retocarla. No uses ni versiones una canción ajena sin licencia: analiza su pulso, tono y densidad, y escribe otra con ese carácter.

## 8.7. Que la segunda partida sea otra

- La primera, siempre igual: así se puede probar y contar. Las demás salen de una semilla guardada con la partida.
- Cambia soluciones, sitios de los objetos, tiempo, sustos y carácter del enemigo. Pista y solución salen del mismo dato.
- Que la historia lo sepa: unas pocas frases distintas valen más que cien combinaciones.
- Algo que se conserve a la vista desde el menú: sellos, fotos, finales vistos.
- Una prueba automática recorre cientos de semillas y comprueba que todas se pueden resolver.

## 8.8. Finales

- Ofrece dos o tres finales con sentido propio, sin uno «bueno» y uno «malo».
- La elección se hace con un gesto dentro del mundo, no en un menú.
- Termina con claridad y enseña algo que cambie según lo jugado. En juegos cortos, un final que se entiende como final evita muchas devoluciones.

## 8.9. Peticiones que funcionan

> *"Give me five one-line premises for this place. For each: what the player believes, what is true, the single rule of the place, and what is lost in each ending. Mark which clichés each one leans on."*

> *"Audit the script: list each reveal with its two earlier plants and where the player sees them. Then cut every line that describes something already on screen."*

> *"List the threat's appearances in order. For each: distance, what the player can do, what new thing they learn, and how they hear it first. Remove any appearance that teaches nothing."*
