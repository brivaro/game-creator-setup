---
name: procedural-audio
description: "Crear sonidos del juego por síntesis, sin grabaciones ni dependencias: golpes, crujidos, cerrojos, pasos, ambientes en bucle y sonidos fijos en un sitio. Usar cuando una acción no suene, cuando un lugar esté mudo, cuando un sonido se repita o canse, o para que el miedo se oiga antes de verse."
---

# Sonido por capas

`tools/world/audio.mjs` escribe WAV de 32 kHz en `assets/world/audio/`. Un sonido creíble son tres capas: el golpe (`hit`, `thump`), el roce (`sweep`, ruido filtrado con `BP`) y el sitio (`reverb`).

```bash
node tools/world/audio.mjs '^(bolt|creak)$' && node tools/world/check_audio.mjs
```

- **Golpes:** `thump` da peso, `hit` da material. Madera, 250 a 900 Hz; hierro, 900 a 4000 con cola larga; vidrio, parciales de 2600 Hz en adelante.
- **Crujidos:** `groan` suelta la cuerda a tirones. Despacio y grave asusta más.
- **Ritmo irregular:** desplaza cada golpe unos milisegundos y cambia su fuerza.
- **Bucles:** nombre `loop_`, `amb_` o `mus_`, generados con `seamless`. Los `loop_` se colocan en el mundo con `hum()` en `story.mjs`: un fuego, unos relojes, una gotera.
- **Uno solo:** `AudioManager.play_at(nombre, sitio, alcance)`. Se apaga con la distancia.

## Para que dé miedo

- Se oye antes de verse, y desde donde está.
- El silencio se prepara: baja el ambiente, espera y deja un solo ruido pequeño.
- Un sonido cotidiano fuera de lugar pesa más que un grito: una lavadora que arranca, una tecla de piano.
- No repitas el mismo susto sonoro. Si ya ha salido, usa otro o calla.

`check_audio` mide saturación, costuras y cortes. Si suena bien lo decide una persona con cascos: dilo.
