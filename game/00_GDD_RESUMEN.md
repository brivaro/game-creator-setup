# 00 — GDD Resumen (`Proyecto Marea de Verano` / `SummerTide`)

## 1. Ficha Ejecutiva
- **Título provisional:** Proyecto Marea de Verano (*codename:* `SummerTide`) — *título comercial pendiente*.
- **Género:** Aventura narrativa / exploración y misterio en 1.ª persona con puzzles ambientales y sigilo puntual.
- **Estructura y duración:** **Lineal escénica por capítulos** (5 zonas consecutivas sin backtracking de hub abierto), **45–90 minutos**.
- **Progresión temporal:** **Mediodía luminoso → Tarde cálida / Atardecer → Noche cerrada de suspense → Amanecer**.
- **Plataformas objetivo:** PC (Steam + itch.io), soporte completo teclado/ratón y mando.
- **Licencias / Motor:** Godot 4.8-stable (MIT, 0 royalties), 0 € de presupuesto en herramientas durante el prototipo.

## 2. Premisa y Fantasía (*MDA Framework*)
- **Aesthetics (sensación objetivo):** Nostalgia veraniega intensa y soleada que deriva progresivamente en inquietud liminal, vulnerabilidad y tensión táctil en la oscuridad.
- **Premisa narrativa:** Recibes una carta urgente de un familiar cercano que desapareció en un pequeño pueblo costero rural japonés. Llegas en un tren de cercanías pegado al mar leyendo su diario y sus viejas postales. El pueblo está casi vacío, pero lleno de huellas recientes de vida. A través de los **monólogos internos del protagonista** (voz ES/EN en fase de producción), notas manuscritas y anomalías ambientales, reconstruyes qué ocurrió antes del último tren de la noche.
- **Población del mundo:** Pueblo mayormente desierto (huellas cotidianas: ropa tendida, radios, ventiladores, agua corriendo, bicicletas). Sin NPCs interactivos con caras complejas; el protagonismo recae en la voz interior del jugador y la atmósfera.

## 3. Core Verbs & Core Loop (3 Bucles Anidados)
- **Verbos principales:** Caminar con peso / Asomarse / Agacharse · Examinar el entorno · Consultar el Diario/Carta para comparar el pasado con el presente · Gestionar el **farolillo de papel cálido (`F`)** · Esconderse/evadir amenazas puntuales de noche.
- **Micro-loop (segundos):** Avanzar con cadencia física, asomarse en esquinas, escuchar el material bajo los pies y los sonidos del pueblo, sacar el diario y comparar pistas visuales.
- **Core-loop (minutos):** Llegar a una escena lineal, identificar el *weenie* (objetivo visible), descifrar el puzzle ambiental cotidiano (expendedora, campanas *furin*, espejos, faroles, horario de cruce) y — en los capítulos nocturnos — coordinar luz apagada/encendida y sigilo para avanzar.
- **Macro-loop (sesión):** 5 capítulos lineales que escalan desde la maravilla costera soleada (Cap. 1–2), la transición inquietante de tarde (Cap. 3), el sigilo nocturno entre cedros (Cap. 4) y el clímax en las vías sumergidas (Cap. 5).

## 4. Riskiest Assumption (Hipótesis a validar primero en Graybox)
> *«¿Se siente genuinamente inmersivo, táctil y tenso avanzar en 1.ª persona pesada por un escenario costero japonés resolviendo puzzles cotidianos y alternando un farolillo cálido frente a una amenaza puntual de noche, sin combate ni jump-scares baratos?»*

## 5. Non-goals (Anti-Scope Creep)
- Sin combate ni armas · Sin crafting, recolección masiva ni inventario RPG · Sin hub abierto gigante con backtracking · Sin multitudes de NPCs ni sincronización labial · Sin multijugador · Sin ray tracing · Sin *jump-scares* estridentes · Sin herramientas ni APIs de pago en el prototipo · Sin marcas/logotipos reales japoneses.

## 6. Checklist Maestro de Fases
- [ ] **F0** — Setup local (Godot 4.8 + Git LFS + `uv` + `godot-ai` v4) y moodboard en `game/refs/`.
- [ ] **F1** — Prototipo Jugable / Graybox Cap. 1–2 (`Arcade`, ≤8 pasadas): Tren + Apeadero + Cruce + Escalera + controlador 3C + diario básico + F3 debug.
- [ ] **F2** — Vertical Slice (1 puzzle completo + transición día/noche + prueba de farolillo y 1 amenaza puntual en graybox + shader de agua con cáusticas).
- [ ] **F3** — Kit modular japonés en Blender 5.2 LTS + follaje `MultiMeshInstance3D` + materiales PBR estilizados.
- [ ] **F4** — Construcción completa de los 5 capítulos lineales, todos los puzzles, checkpoints y final.
- [ ] **F5** — Guion final ES/EN + subtítulos/VO local, 5 buses audio, SFX por superficie, música adaptativa, UI *Anti-AI-Slop* y accesibilidad.
- [ ] **F6** — QA (10 reinicios, profiling gama media, mando completo, *grayscale check*), `CREDITS.md` + Steam Sección 3, export Windows/Linux (Steam + itch.io).