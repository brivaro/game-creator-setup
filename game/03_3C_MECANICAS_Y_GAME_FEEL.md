# 03 — 3C (Cámara, Personaje, Controles), Diario y Game Feel

## 1. Sensación Física: 1.ª Persona Pesada y Táctica
Queremos **presencia corporal real** (no una cámara flotante de *walking sim* ni un movimiento torpe):
- Aceleración e inercia amortiguadas (se nota el arranque y el frenado al caminar).
- **Cadencia en escaleras:** velocidad y ritmo de paso ligeramente distintos al subir/bajar escaleras empinadas.
- **Agacharse (`C`/`Ctrl`)** reduce ruido de pasos y silueta frente a amenazas; **trote corto (`Shift`)** gasta estamina en calles/escaleras y eleva el ruido.
- **Asomarse (`Q`/`E`)** inclina cámara + cuerpo ~15° para espiar esquinas, espejos convexos y patios sin exponerse.
- **Enfocar / Zoom (`Clic derecho`)** cierra FOV ligeramente para leer señales japonesas, campanas o detalles lejanos.

## 2. Mapa de Controles (Sin conflictos + Mando completo)
| Acción | Teclado / Ratón | Mando (Xbox/PS) | Accesibilidad |
|---|---|---|---|
| Moverse | `WASD` | Stick Izq. | Deadzone ajustable |
| Mirar | Ratón | Stick Der. | Sensibilidad + Invertir Y |
| Asomarse (Lean izq./der.) | `Q` / `E` | `LB` / `RB` | Hold / Toggle |
| Interactuar / Examinar | `Clic izquierdo` | `A` / Cruz | — |
| Enfocar / Zoom | `Clic derecho` | `LT` / `L2` | Hold / Toggle |
| Farolillo cálido (on/off) | `F` | `X` / Cuadrado | — |
| Diario / Carta del familiar | `Tab` | `Y` / Triángulo | — |
| Agacharse (sigilo) | `C` o `Ctrl` | `B` / Círculo | Hold / Toggle |
| Trote corto | `Shift` | `L3` | Hold / Toggle |
| Pausa | `Esc` | `Start` / Menu | — |
| Debug Dev *(solo dev)* | `F3` | — | — |

## 3. El Diario / Carta (UI Diegética Principal)
- Es un objeto físico sostenido en mano (baja la mirada o ábrelo con `Tab` en tiempo real; nunca pausa bruscamente si estás bajo peligro nocturno — aunque sí existe opción accesible de ralentización leve en ajustes si fuera necesario).
- Contiene: **la carta inicial del familiar**, **mapa dibujado a mano**, **postales/bocetos antiguos** para comparar con el entorno real y **notas recolectadas**.
- **Mecánica de contraste:** algunas páginas muestran el pueblo *como era antes*; cuando algo difiere al anochecer (un símbolo ausente, un farol de más, una hora equivocada), el protagonista reacciona con un breve monólogo interno y se desbloquea una pista/paso.

## 4. El Farolillo Cálido (`F`) y Tensión de Sigilo
- **Función estética:** fuente de luz *practical* cálida (`~2700K`), radio corto y caída cuadrática suave para conservar la atmósfera nocturna (jamás un foco LED plano).
- **Función táctica (riesgo-recompensa):** llevarlo encendido ilumina cerraduras, notas y suelos mojados, pero **duplica la distancia a la que te detecta la amenaza puntual** en Cap. 4 y Cap. 5. Apagarlo te funde con la sombra y baja el pulso, dejándote guiarte solo por farolas fijas y sonidos.

## 5. Valores Iniciales de Tuning (`res://config/tuning.gd`)
*(Ajustables en tiempo real con `F3`; nunca hardcodeados en scripts.)*
- `walk_speed_mps = 2.6` · `crouch_speed_mps = 1.35` · `sprint_speed_mps = 4.4`
- `accel_rate = 7.5` · `decel_rate = 9.0` · `stair_speed_mult = 0.82`
- `camera_fov_base = 70.0` · `camera_fov_focus = 50.0` · `camera_fov_sprint_kick = 3.0`
- `lean_angle_deg = 15.0` · `lean_offset_m = 0.35` · `lean_smooth = 10.0`
- `head_bob_amplitude = 0.035` *(multiplicado por slider accesibilidad 0.0–1.0)*
- `lantern_energy = 1.6` · `lantern_range_m = 6.5` · `lantern_stealth_mult = 2.1`
- `interact_ray_m = 2.6` · `crouch_height_m = 1.05` · `stand_height_m = 1.72`
- `screen_shake_max = 0.04` *(multiplicado por slider 0.0–1.0)*

## 6. Feedback (*Juice* Diegético)
- **Pasos por superficie:** Raycast/área inferior detecta `asfalto`, `adoquin`, `grava_via`, `madera_hueca`, `metal_estacion`, `agua_somera` → **3+ variantes SFX** con ±5–12% *pitch/volume*, más micro-ondulación en el agua y polvo sutil en grava.
- **Acciones:** pasar página del diario (animación + sonido de papel), expendedora (moneda + mecánico + lata rodando + neón), campanas `furin` (oscilación física + tintineo cristal), estado de peligro puntual (respiración del protagonista + leve viñeta y caída grave en `Ambience`, nunca *jump-scare* estridente).