# 05 — Niveles Lineales, IA de Amenaza Puntual y Progresión

## 1. Métricas Espaciales Base (Escala `1u = 1m`)
- Altura de jugador: `1.72 m` (agachado `1.05 m`) · Ancho cápsula: `0.6 m`.
- Ancho mínimo pasillo/callejón: `2.4 m` (con `lean` y zonas de ocultación lateral `>= 1.2 m`).
- Escalera anime: peldaño `0.18 m` alto × `0.30 m` fondo (colisionador en rampa suave para movimiento fluido sin enganches).
- Altura puertas correderas: `2.05 m` · Postes/farolas: `3.5–5.0 m` · Techo vagón tren: `2.3 m`.

## 2. Estructura Lineal de 5 Capítulos (45–90 min)
1. **Capítulo 1 — *El Tren Costero* (Mediodía · 5–8 min · FTUE 0–30 s)**
   - *Visual:* Interior del tren bordeando el mar turquesa (referencia *Enoden*), pasando sobre calles y puentes.
   - *Objetivo:* Leer la carta y primeras páginas del diario sentado. Enseña mirar, zoom, abrir diario y girar página sin texto de tutorial. Transición: llegada al apeadero.
2. **Capítulo 2 — *El Apeadero, el Cruce y el Puente* (Mediodía intenso · 12–15 min)**
   - *Visual:* Sol vertical, arrozales verdes con `MultiMesh`, paso a nivel con barreras amarillas/negras, puente blanco largo sobre agua cristalina con cáusticas (referencia *Tsunoshima*), primera máquina expendedora y canal de agua.
   - *Puzzle 1 (*Kishotenketsu*):* Obtener la moneda/ficha del diario y los horarios de la estación para interactuar con la expendedora y activar el paso hacia la ladera del pueblo.
3. **Capítulo 3 — *La Escalera y la Calle de las Campanas* (Tarde cálida → Atardecer · 15–20 min)**
   - *Visual:* Escalera empinada con barandillas rojas y cielo de cúmulos (referencia *Suga Shrine*/Onomichi), calle tradicional empedrada de madera/teja, banderines de hielo raspado, buzón rojo, espejos convexos y campanas *furin*.
   - *Puzzle 2:* Observar anomalías usando el diario y los espejos convexos + secuencia de sonido de las campanas *furin* para abrir el acceso al santuario mientras cae el sol. *Semilla de suspense:* algo se mueve en un espejo y no está al girarte.
4. **Capítulo 4 — *El Santuario de los Cedros* (Atardecer → Noche cerrada · 15–25 min)**
   - *Visual:* Sendero oscuro entre cedros gigantes, faroles de piedra cálidos `~2700K` vs azul profundo, niebla baja (referencia *Koyasan*/pagoda nocturna).
   - *Amenaza puntual #1 + Puzzle 3:* Primera secuencia real de **sigilo** combinada con **farolillo (`F`)**: encender/alinear 3 faroles correctos del santuario según el diario mientras esquivas a una silueta vigilante ocultándote tras muros/faroles apagados.
5. **Capítulo 5 — *Estación Costera y Vías Sumergidas* (Noche profunda → Amanecer · 12–20 min)**
   - *Visual:* Apeadero vacío con fluorescente frío frente al mar negro y vías que se hunden directamente en el agua con reflejos húmedos (referencia *Shimonada*).
   - *Clímax:* Cruzar el tramo final coordinando la barrera ferroviaria, el sonido del tren fantasma/real y el farolillo frente a la última presencia puntual; comparación final con la última hoja del diario del familiar. Cierre emocional + amanecer + créditos.

## 3. IA de Amenaza Puntual (Simple, Justa y Determinista)
- **Máquina de estados (`StateMachine` sobre `NavigationRegion3D`):**
  1. `PATROL`: recorre puntos fijos con linterna/aura fría sutil y paso audible (nunca embosca en silencio).
  2. `SUSPECT`: se detiene y gira hacia el ruido o luz cálida; sube medidor diegético (sonido grave + leve viñeta).
  3. `INVESTIGATE`: camina al último punto donde vio el farolillo o escuchó un trote (`Shift`).
  4. `PURSUIT / CAPTURE`: persecución corta justa (con *mercy frames* / margen de escape a cobertura). Si atrapa → *fade* rápido y **reinicio instantáneo en el checkpoint del capítulo** (sin pantalla de carga lenta ni frustración).
- **Factores de detección (`config/tuning.gd`):** distancia × cono frontal × multiplicador de farolillo encendido (`×2.1`) × postura (`agachado ×0.5`) × movimiento (`trote ×1.8`).
- **Puntos de ocultación (`HideSpot`):** nichos de callejón, casetas, muros de piedra y sombras bajo escaleras marcados por affordances naturales.

## 4. Guardado y Checkpoints
- Autoguardado automático al iniciar cada capítulo y tras resolver cada puzzle (`user://save_v1.json`, versión de esquema incluida).
- Menú de título ofrece `Continuar` si existe partida válida y `Nueva partida`. Opción `Reiniciar desde checkpoint` dentro de Pausa.