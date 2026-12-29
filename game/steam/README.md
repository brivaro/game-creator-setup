# Material para Steam

## Qué hay

- `screenshots/`: 20 imágenes de 1920 × 1080.
- `logros.md`: los once logros, sus iconos y cómo activarlos.
- `capsules/`: la imagen principal en los tamaños de la tienda y la biblioteca. **Van sin título**, para ponerlo encima con la letra del juego (Shippori Mincho Bold).

**Úsalas como borrador.** Están hechas con el visor del proyecto, no con el juego en marcha. Steam pide capturas del juego real: repítelas en Godot desde los mismos sitios. Las de cápsula sí pueden ser ilustraciones.

Steamworks confirma 920 × 430 para la cabecera y 462 × 174 para la cápsula pequeña. Los demás tamaños salen de guías de terceros: compruébalos en la pestaña de recursos gráficos antes de subirlos.

Para rehacerlas:

```bash
node tools/world/build.mjs
node tools/world/preview/gallery.mjs steam
```

## Orden recomendado

1. `shot_07_sea_train` · 2. `shot_12_closet` · 3. `shot_03_bike` · 4. `shot_20_caught` · 5. `shot_13_maze` · 6. `shot_10_bath` · 7. `shot_01_train` · 8. `shot_15_tickets` · 9. `shot_16_niche` · 10. `shot_09_street`

La primera decide casi todo: es la que sale al pasar el ratón.

## Textos

**Descripción corta (español)**
> Vuelves a la isla donde tu tía desapareció hace diecisiete veranos, la única noche del año en que el pueblo entero se marcha. No enciendas luces. No cojas el teléfono. No respondas si te piden el billete.

**Short description (English)**
> You return to the island where your aunt vanished seventeen summers ago, on the one night of the year the whole village leaves. Light no lamps. Answer no phones. Don't reply if you're asked for your ticket.

**Etiquetas:** Terror psicológico, Primera persona, Atmosférico, Misterio, Narrativo, Puzles, Sigilo, Simulador de paseos, Un jugador, Final múltiple, Anime.

**Idiomas de la ficha:** español, inglés, francés, alemán, italiano, portugués de Brasil, japonés, chino simplificado y coreano.

## Tráiler (45 segundos)

| Segundo | Imagen | Sonido |
|---|---|---|
| 0–5 | Sol en el vagón vacío. Túnel. Al volver la luz, alguien enfrente | Traqueteo. Ni una palabra |
| 5–12 | En bici entre arrozales y por el puente | `fields` y el timbre |
| 12–17 | Los espantapájaros se han girado | La música falla una nota |
| 17–24 | Puente. Callan las cigarras. El tren sale del mar | Silencio, campana, tren |
| 24–31 | Altavoz del pueblo. Vapor del baño, una figura cruza | «Falta un viajero. Lleva un cuaderno» |
| 31–37 | Desde dentro del armario: se asoma | Respiración. Clic, clic |
| 37–40 | Vagoneta en el túnel, él detrás | `hunt_high` |
| 40–42 | Las dos manos se cierran sobre la cámara. Corte a negro | El grito |
| 42–45 | Título sobre el mar rosa | Cuatro campanas |
