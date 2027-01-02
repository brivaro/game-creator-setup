# Logros de Steam

Doce logros, uno por sello y uno por final. El juego ya los guarda en `user://profile_v1.json`, así que solo falta avisar a Steam.

| Identificador | Icono | Se consigue |
|---|---|---|
| `STAMP_TRAIN` | `train` | Sellar en el tren |
| `STAMP_STATION` | `station` | Sellar en la estación |
| `STAMP_FIELDS` | `fields` | Sellar en los arrozales |
| `STAMP_BRIDGE` | `bridge` | Sellar en el mirador |
| `STAMP_CHIMES` | `chimes` | Sellar en la heladería |
| `STAMP_HOUSE` | `house` | Sellar en casa de Mio |
| `STAMP_SHRINE` | `shrine` | Sellar en el santuario |
| `STAMP_SEA` | `sea` | Sellar en la estación del mar |
| `END_GIVE` | `end_give` | Entregar el billete |
| `END_BOARD` | `end_board` | Subir al tren |
| `END_ASK` | `end_ask` | Pedirle el suyo. **Oculto** |
| `END_HOME` | `end_home` | Subir con todos al primer tren de la mañana. **Oculto** |

- **Iconos:** `game/arte/logros/`, en color y sin conseguir (`_bloqueado`).
- **Nombres en los nueve idiomas:** las claves `stamp.*` y `ui.finale.title_*` de `config/i18n/strings.csv`.

## Cómo se activan

1. Paga la cuota de Steamworks y crea la aplicación. Te dan un número.
2. En Steamworks, *Estadísticas y logros*: crea los doce con esos identificadores, sube los iconos y publica los cambios.
3. Añade al proyecto **GodotSteam**, gratuito y de código abierto, en su versión para Godot 4.8. Es una instalación: se decide antes, y se apunta en `CREDITS.md`.
4. Crea `src/core/steam_link.gd` como autoload. Al arrancar, inicia Steam; si no está, no hace nada. Al recibir `EventBus.stamp_collected` y `EventBus.ending_chosen`, desbloquea el logro. Al iniciar, repasa `Profile` y desbloquea lo que ya se tuviera.
5. Prueba con la cuenta del proyecto y borra los logros de prueba antes de publicar.

El juego tiene que funcionar igual sin Steam, porque también sale en itch.io.
