# 09 — Qué probar

Lista corta para comprobar tú mismo que todo está y funciona. Marca cada casilla. El detalle y los porqués están en la [guía completa](08_GUIA_COMPLETA.md).

**Antes de empezar**
1. Importa el proyecto: `godot --headless --path . --import`. Ábrelo y mira que la consola no dé errores en rojo.
2. Pulsa **F3** en el juego (solo en el editor o en una exportación de depuración). Tiene seis pestañas:

| Pestaña | Para qué |
|---|---|
| **Ir a** | Capítulo, 36 sitios con nombre, un metro concreto, a donde miras, volver atrás |
| **Moverse** | Bici en cualquier parte, volar atravesando paredes, velocidad ×2 y ×4, aguante infinito, tamaño de niño |
| **Partida** | Dar objetos, recuerdos y lo perdido; abrir puertas; lanzar el golpe, la casona, la visita, la mesa puesta y los cuatro finales; dificultad, semilla y banderas |
| **Revisor** | Invencible, invisible, congelarlo, traerlo, que te persiga, que registre tu escondite y ver cada captura |
| **Imagen** | Hora, lluvia, velocidad del tiempo, vistas de depuración, grises, ocultar interfaz, quitar la música |
| **Fallos** | Apuntar lo que veas |

3. Con F3 abierto una vez, las teclas funcionan también con el panel cerrado: **1** bici · **2** volar · **3** ir a donde miras · **4** sitio siguiente · **5** velocidad · **6** invencible · **7** invisible · **8** congelar al Revisor · **9** apuntar fallo · **0** punto de guardado.
4. **Si algo falla, pulsa 9.** Guarda una foto y dónde estabas, hacia dónde mirabas y el estado de la partida en `build/fallos/` del proyecto. Pásame esa carpeta y voy directo al sitio.

**Para verlo todo deprisa**: F3, **7** (invisible) y ve pulsando **4**: te lleva por los 36 sitios en orden.

**Soluciones de la primera partida**

| Puzle | Solución |
|---|---|
| Candado de la verja | **3 · 5 · 2** |
| Palancas del paso a nivel | **Arriba, abajo, arriba** |
| Canción de las campanas | **Hoja, ola, sol, flor** |
| Barrera del túnel | **Piedra** a la marca y **silbato** cuando llegue |
| Palancas del mar | **Abajo, arriba, abajo** |

## 1. Partida normal, de principio a fin

### Tren (cap. 1)
- [ ] El menú aparece con música y la cámara entra en el vagón sin cortes.
- [ ] La carta se abre sola y se cierra. Te levantas al moverte.
- [ ] Mapa, maleta y billete infantil responden. Al coger el billete lo puedes girar.
- [ ] Sello del tren en la mesa del extremo.
- [ ] `I` abre **Objetos** directamente, sin pasar por la pausa. `I` o `Esc` lo cierra.
- [ ] Mirando abajo se ve el cuerpo, sin huecos en el cuello.
- [ ] Túnel: la mano de Mio resbala y **otra mano sube de lo negro y te coge la muñeca**. Ningún brazo cortado. Después, el Revisor enfrente.

### Umishima (0 a 37 m)
- [ ] Llave de cuerda → reloj → llave de la estación → puerta. Sello en el vestíbulo.
- [ ] Recuerdo 1 en el andén (3 m).
- [ ] La gata se deja acariciar, ronronea y te guía si tardas.
- [ ] La bici: subir, pedalear, timbre, dejarla y volver a encontrarla donde estaba.

### Arrozales (37 a 326 m)
- [ ] Moneda en la máquina de la granja (113 m). Sello (70 m). Recuerdo 2 (178 m).
- [ ] La arboleda del altar (160 a 200 m): sombra de verdad y las cigarras callan.
- [ ] Los espantapájaros se arriman a la cuerda cuando no los miras, y se les ve la cara.
- [ ] Candado: 3 · 5 · 2. La verja se abre.

### La noche de la cosecha
- [ ] Al cruzar la verja: silencio, clic a la espalda, caes, y se ven unos pies mojados. Nada más que los pies.
- [ ] Despiertas con dos parpadeos. Todo queda alto y andas más despacio.
- [ ] Kokeshi en el segundo futón. Puertas atrancadas. Trampilla: «Le falta el asidero».
- [ ] Desván: por el ventanuco se ve venir una luz fría. Coges el asidero y **él entra**.
- [ ] Ronda abajo, se agacha en las puertas, mira escalera arriba y no sube.
- [ ] Un escondite funciona si estás agachado y quieto. El armario del futón tiene puerta de tablas.
- [ ] La trampilla suena y viene. Bajo la tarima se cuela su luz. No puedes levantarte allí abajo.
- [ ] Un ojo por la rendija.
- [ ] Fuera: la bici, algo corre a tu lado, los espantapájaros giran la cabeza, él detrás.
- [ ] Al tocar la verja vuelve el día y tu altura. Pisadas pequeñas en el asfalto.
- [ ] Cierra el juego a mitad de la noche y continúa: sigues en la casona con lo que llevabas.

### Cruce y puente (290 a 697 m)
- [ ] Palancas: arriba, abajo, arriba. Pasa un tren con alguien de pie.
- [ ] Puente viejo de hierro, obras con lonas, feria abandonada. Cada tramo es distinto.
- [ ] Telescopio con la moneda (515 m): alguien se cuadra. Sello. Recuerdo 3.
- [ ] Un tren sale del mar y pasa bajo tus pies.
- [ ] *Opcional.* Portezuela de las obras (490 m) → pasarela → cuarto del guarda → **reloj de bolsillo**. Los pasos de arriba se paran si te paras.

### Isla: puerto, escalera y calle (697 a 934 m)
- [ ] *Opcional.* Lonja (725 m): cámara de hielo, la puerta se cierra, dos clics, palanca. Un chubasquero de más al salir.
- [ ] *Opcional.* Escuela (735 m): pasillo, sala de música, **armónica**. Arranca el metrónomo. Salida por el patio.
- [ ] La pelota baja la escalera botando en cada peldaño, suena en cada bote y rueda hasta pararse en el rellano.
- [ ] Teléfono (843 m). Heladería: sello y amuleto. Estudio: diecisiete fotos. Espejo (891 m): él detrás, solo en el espejo.
- [ ] Baño (893 m): coges la campanilla y él entra. Escóndete entre el vapor o en el armario de las toallas, y cierra.
- [ ] *Opcional.* Cerrojo de la trasera → callejón → **fiambrera** junto a la caldera → salida a la escalera.
- [ ] Recuerdo 4 (910 m). Cuelga la campanilla. Canción: hoja, ola, sol, flor.

### Casa de Mio (934 a 969 m)
- [ ] Ceras → cerillas → farolillo. Sello. Silbato junto a la puerta del jardín. Recuerdo 5.
- [ ] Diecisiete regalos en el armario. Arroz caliente.
- [ ] Al coger el farolillo él entra: apaga, armario, **cierra la puerta**, agachado. Se le ve a tiras por las rendijas.
- [ ] Uñas por las tablas, se arrodilla, abre despacio y te pasa la mano por la cara. Quieto: cierra y se va. Repítelo moviéndote: te coge.
- [ ] Al irse, el farolillo ya no enciende y la puerta de la entrada se abre de golpe.

### Laberinto y santuario (969 a 1.241 m)
- [ ] La portilla del bambú no se abre sin vela. Un cabo encendido deja leer el letrero.
- [ ] **La mesa puesta** (876 m): se oye gente cenando desde lejos y se calla de golpe al acercarte. Doce sitios, once comensales de paja.
- [ ] Al coger las velas se apaga todo y te miran todos. Viene él: siéntate en el sitio libre, agachado.
- [ ] De vuelta en la verja deja de seguirte. Con las velas, el farolillo enciende y la portilla se abre.
- [ ] La hora no avanza mientras vuelves a la calle.
- [ ] Tres faroles. Cada uno lo atrae. Los jizos miran al siguiente.
- [ ] **Persecución de lejos: cruje, se dobla y corre a cuatro patas.** A tres metros se levanta.
- [ ] Muñecas colgadas, mesa para dos, pozo. **Peineta** en un callejón sin salida (1.059 m).
- [ ] Campana (1.118 m), sello, recuerdo 6. En el santuario no entra.

### Túnel y mar (1.241 a 1.406 m)
- [ ] Depósito (1.290 m): cada objeto en su bandeja. Se para un reloj por cada uno. Con los cinco, silencio.
- [ ] Barrera: piedra y silbato. Vagoneta.
- [ ] Sello de la estación del mar. Palancas: abajo, arriba, abajo. Llega el tren.
- [ ] La mano otra vez: ahora se abre la pequeña y va hacia la suya.

## 2. Los cuatro finales

| | Cómo llegar rápido | Qué se toca | Tiene que pasar |
|---|---|---|---|
| [ ] | F3 → 8, sin coleccionables | «Entregar el billete» | Él se va, Mio en el andén. Página y sello |
| [ ] | Igual | «Subir al tren» | Te sientas con los que siguen dentro. Mio en la ventana |
| [ ] | Con los 6 recuerdos | «Pedirle el suyo» | Él se baja. Queda su farol |
| [ ] | Con los 6 recuerdos y los 5 objetos devueltos | «Que bajen todos», **segunda puerta** del tren | Pisadas mojadas que aparecen solas, el vagón de la mañana con siete personas y una gorra en la rejilla |

- [ ] La última página suma recuerdos, objetos, duración del viaje y veces que te alcanzó.
- [ ] El cuaderno del menú guarda los cuatro sellos de final.
- [ ] Tras un final, el menú vuelve a tener música y una partida nueva empieza limpia.

## 3. Que te atrape

Son cuatro escenas distintas y no se repite la misma dos veces seguidas. En dificultad normal:
- [ ] **De frente**: te sujeta la cabeza.
- [ ] **Por la espalda**, mirando a otro lado: mano en el hombro, clic al oído, te gira.
- [ ] **Agachado o escondido**: las manos del abrigo te meten dentro.
- [ ] **A cuatro patas**: se te pone encima.
- [ ] Vuelves al último guardado sin perder nada, y él no está encima. Pruébalo sobre todo en el **túnel viejo**: déjate coger dos veces seguidas.
- [ ] En el túnel, que hace cuesta, te persigue sin quedarse atascado.
- [ ] En **tranquilo** no te atrapa: pica, se inclina y se va.
- [ ] Con **sustos suaves** no hay gritos ni caídas.

## 4. Lo que solo se ve en movimiento

Es lo que más falta hace mirar en Godot, porque aquí se ha comprobado con cálculo y fotos.
- [ ] Adoquín, muros de piedra, vías y grava en calidad alta: las juntas se hunden y las piedras no nadan al moverte. Si se ven del revés (juntas hacia fuera), es un interruptor: `heightmap_flip_texture`.
- [ ] Ninguna textura parpadea al girar despacio en cada zona: calle, casas, túnel, interiores.
- [ ] Nada flota ni está a medias: vallas, postes, esquinas de casas en cuesta, hierba, cables, muebles, tejados mirados desde abajo.
- [ ] El abrigo del Revisor pesa, se retrasa al girar y sigue cuando se para. Los pies no patinan.
- [ ] No te caes ni te sales del mapa en ningún borde.
- [ ] Ninguna frase se repite ni llega tarde.
- [ ] La lluvia gotea de los aleros y hace ondas.
- [ ] La música suena una vez y luego deja silencio. De noche manda el sitio.
- [ ] Fotogramas (F3): a 60 en calidad media, y en alta si tu tarjeta da para ello. Mira sobre todo la feria del puente, la calle y el laberinto. Medida automática: `godot --path . --script res://src/tests/benchmark.gd`.
- [ ] Modo foto (pausa): figura entera por los cuatro lados, de pie y en cuclillas; en la bici, con cabeza y brazos; de noche en la casona, con siete años.
- [ ] Aviso de «foto guardada»: no enseña tu nombre ni tus carpetas.
- [ ] Sombras de casas y trastos en su sitio: las da una malla aparte, y en Godot hay que ver que no falta ni sobra ninguna.

## 5. Ajustes y mando

- [ ] Calidad, modo de ventana, campo de visión, FSR y límite de fotogramas se aplican al momento y se conservan al reiniciar.
- [ ] Reasignar una tecla y un botón. Si ya estaba en uso, se intercambian. Los avisos en pantalla enseñan la nueva.
- [ ] Subtítulos en cuatro tamaños y tres fondos. Los nueve idiomas sin textos cortados.
- [ ] Un capítulo entero solo con mando, Objetos y cuaderno incluidos.

## 6. Segunda partida

- [ ] Cambian el candado, las palancas, la canción, los faroles y el sitio de algunos objetos, y las pistas escritas dicen los nuevos.
- [ ] El protagonista comenta que ya ha estado aquí.

Lo que encuentres, a la tabla «Por dónde vamos» de [06](06_ROADMAP_FASES_Y_QA.md), con los metros.
