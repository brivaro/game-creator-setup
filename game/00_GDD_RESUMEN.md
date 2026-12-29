# 00 — GDD Resumen (`Summer Tide` / *codename:* `SummerTide`)

## 1. Ficha Ejecutiva
- **Título:** **`Summer Tide`** *(en inglés; traducción literal de "Marea de Verano", con soporte de idioma interno ES/EN — editable antes de la ficha de Steam si surge otro nombre).*
- **Género:** Aventura narrativa / exploración y misterio en 1.ª persona con puzzles ambientales y sigilo puntual.
- **Estructura y duración:** **Lineal escénica por capítulos** (5 zonas consecutivas sin backtracking de hub abierto), **45–90 minutos**.
- **Progresión temporal:** **Mediodía luminoso → Tarde cálida / Atardecer → Noche cerrada de suspense → Amanecer**.
- **Plataformas objetivo:** PC — **Windows primero (Steam + itch.io)**; Linux / Steam Deck opcional después. Soporte completo teclado/ratón y mando.
- **Licencias / Motor:** Godot 4.8-stable (MIT, 0 royalties), 0 € de presupuesto en herramientas durante el prototipo.

## 2. Premisa y Fantasía (*MDA Framework*)
- **Aesthetics (sensación objetivo):** Nostalgia veraniega intensa y soleada que deriva progresivamente en inquietud liminal, vulnerabilidad y tensión táctil en la oscuridad.
- **Premisa narrativa:** Recibes una carta urgente de un familiar cercano que desapareció en un pequeño pueblo costero rural japonés. Llegas en un tren de cercanías pegado al mar leyendo su diario y sus viejas postales. El pueblo está casi vacío, pero lleno de huellas recientes de vida. A través de los **monólogos internos del protagonista** (v1: **textos y subtítulos ES/EN**; voz grabada o IA local opcional más adelante), notas manuscritas y anomalías ambientales, reconstruyes qué ocurrió antes del último tren de la noche.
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
- [x] **F0** — Setup local (Godot `4.8-stable` + Git LFS + `uv` + `godot-ai v4.6.7` + Blender `5.3.1` + `blender` MCP) y moodboard inicial (20 refs) en `game/refs/`.
- [ ] **F1** — Prototipo Jugable / Graybox Cap. 1–2 (`Arcade`, ≤8 pasadas): Tren + Apeadero + Cruce + Escalera + controlador 3C + diario básico + F3 debug. *(Base construida y checks headless OK; falta validación visual/manual).*
- [ ] **F2** — Vertical Slice (1 puzzle completo + transición día/noche + prueba de farolillo y 1 amenaza puntual en graybox + shader de agua con cáusticas). *(Base construida; falta pasada visual + *grayscale check*).*
- [x] **F3** — Kit modular japonés en **Blender 5.3.1** + follaje `MultiMeshInstance3D` + materiales PBR reales (**14 sets CC0 Poly Haven + 12 sets procedurales**). *(19 GLB unidos por material + `PBRLibrary` triplanar).*
- [x] **F4** — Construcción completa de los 5 capítulos lineales ampliados (~245 m + puente 56 m), terreno costero 360° (`CoastalBackdrop`), escalera de peldaños reales, todos los puzzles, checkpoints y menú inicial 3D vivo (`MenuDiorama`).
- [x] **F5** — Guion final ES/EN (v1 **textos + subtítulos**; VO opcional después), 5 buses audio con **24 WAVs Foley multi-banda (6 superficies × 4)**, pools polifónicos, música adaptativa, UI *Anti-AI-Slop* (OFL: `Shippori Mincho` + `Noto Sans`) y accesibilidad.
- [ ] **F6** — QA (10 reinicios, profiling gama media, mando completo, *grayscale check*), `CREDITS.md` (+ Steam Sección 3 si se añade VO IA), export **Windows primero (Steam + itch.io)**.