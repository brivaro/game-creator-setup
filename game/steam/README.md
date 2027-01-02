# Material para Steam

## Qué hay

- `screenshots/`: 28 imágenes de 1920 × 1080, en el orden del viaje.
- `logros.md`: los doce logros, sus iconos y cómo activarlos.
- `capsules/`: la imagen principal en los tamaños de la tienda y la biblioteca: él contra la luna de la cosecha, con los espantapájaros mirando. **Van sin título**, para ponerlo encima con la letra del juego (Shippori Mincho Bold). En las apaisadas el hueco queda a la derecha.

**Úsalas como borrador.** Están hechas con el visor del proyecto, no con el juego en marcha. Steam pide capturas del juego real: repítelas en Godot desde los mismos sitios. Las de cápsula sí pueden ser ilustraciones.

Steamworks confirma 920 × 430 para la cabecera y 462 × 174 para la cápsula pequeña. Los demás tamaños salen de guías de terceros: compruébalos en la pestaña de recursos gráficos antes de subirlos.

Para rehacerlas:

```bash
node tools/world/build.mjs
node tools/world/preview/gallery.mjs steam
```

`python3 pack_project.py pack fresh` y `pack source` también las rehacen.

## Orden recomendado

1. `night_road` · 2. `sea_train` · 3. `closet` · 4. `bike` · 5. `stalk` · 6. `bath` · 7. `train` · 8. `night_house` · 9. `tickets` · 10. `street`

La primera decide casi todo: es la que sale al pasar el ratón. Alterna sol y noche: el contraste es lo que no tiene ningún otro. No subas `depot` ni nada del cuarto final.

## Textos

**Descripción corta (español)**
> Vuelves a la isla donde tu tía desapareció hace diecisiete veranos, la única noche del año en que el pueblo entero se marcha. No enciendas luces. No cojas el teléfono. No respondas si te piden el billete.

**Short description (English)**
> You return to the island where your aunt vanished seventeen summers ago, on the one night of the year the whole village leaves. Light no lamps. Answer no phones. Don't reply if you're asked for your ticket.

**Lo que promete, en cuatro líneas (español)**
> - Un pueblo entero sin cortes ni pantallas de carga, de la tarde al amanecer.
> - Un solo perseguidor que escucha, aprende dónde te escondes y de lejos corre a cuatro patas.
> - Sitios a los que nadie te manda ir, cinco objetos que devolver y cuatro finales.
> - Música y sonidos propios: puedes emitirlo sin reclamaciones.

**Etiquetas:** Terror psicológico, Primera persona, Atmosférico, Misterio, Narrativo, Puzles, Sigilo, Simulador de paseos, Un jugador, Final múltiple, Anime.

**Idiomas de la ficha:** español, inglés, francés, alemán, italiano, portugués de Brasil, japonés, chino simplificado y coreano.

## Tráiler (45 segundos)

| Segundo | Imagen | Sonido |
|---|---|---|
| 0–5 | Sol en el vagón vacío. Túnel. Una mano sube de lo negro | Traqueteo. Ni una palabra |
| 5–11 | En bici entre arrozales y por el puente | `fields` y el timbre |
| 11–16 | Los espantapájaros se han arrimado a la cuerda | La música falla una nota |
| 16–22 | El golpe. De lado en el asfalto, unos pies que se paran | Un pitido, y nada |
| 22–27 | Callan las cigarras. El tren sale del mar | Silencio, campana, tren |
| 27–33 | Desde dentro del armario: se asoma | Respiración. Clic, clic |
| 33–39 | Te ve. Se dobla y corre a cuatro patas | `hunt_high` |
| 39–41 | Las dos manos se cierran sobre la cámara. Corte a negro | El grito |
| 41–45 | Título sobre el mar rosa | «Su billete, por favor» |
