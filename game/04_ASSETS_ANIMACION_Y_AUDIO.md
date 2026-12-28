# 04 — Assets 3D, Animación, VFX y Audio

## 1. Kit Modular Japonés (Blender 5.3.1 → GLB normalizado)
*Regla obligatoria de exportación:* `1u = 1m`, escala aplicada `(1,1,1)`, pivote en base/pies, `-Z` forward / `Y-up`, colisiones simples (cajas/cápsulas/convex), nombres *case-exact*. Todo diseño de carteles/trenes/productos es **ficticio** (inspirado estéticamente en Japón costero).

- **Infraestructura modular:** tramos rectos/curvos de carretera costera, paso a nivel con barreras amarillas/negras y luces rojas, raíles en tierra + viaducto + tramo sumergido en mar, puente largo blanco modular sobre agua, escaleras de piedra (2 m / 4 m) + barandillas metálicas rojas/oxidadas.
- **Arquitectura modular:** fachadas y esquinas tradicionales (madera oscura, estuco blanco, tejas *kawara*), marquesina de apeadero rural, pequeña tienda con toldo y banderín ficticio de hielo raspado, muros de piedra musgosa, *torii* (piedra desgastada y madera bermellón), santuario pequeño / pabellón de cedros.
- **Props héroe e interactuables:** vagón completo de tren costero (interior con asientos, ventanas correderas, agarraderas y vista exterior), máquinas expendedoras (versión día + versión nocturna anómala), buzón cilíndrico rojo, campanas de cristal *furin* con tiras de papel, espejos convexos de esquina, señales ficticias (stop, paso a nivel, velocidad en cuesta), farolas de piedra y calle, **farolillo de papel**, **diario y carta física en mano**.
- **Vegetación:** briznas de arroz/hierba para `MultiMeshInstance3D`, pinos costeros y cedros altos (siluetas limpias + tarjetas de rama con *alpha* recortado y *backlit translucency*), flores rojas estilo *higanbana* en el terraplén del atardecer.

## 2. Animación
- **Jugador (1.ª persona):** rig ligero de manos/props (diario, carta, farolillo balanceándose con inercia de muelle secundario, llave/moneda).
- **Entorno vivo:** barreras de cruce bajando/subiendo, tren pasando en bucle/eventos, campanas *furin* y ropa tendida moviéndose con ruido de viento, rueda de agua girando, peces simples en canal, nubes lentas.
- **Amenaza puntual (Cap. 4–5):** silueta estilizada/espectral de proporciones humanas alargadas u oscuras (mantiene el misterio y simplifica el *rigging* facial): animaciones `idle_sway`, `patrol_walk`, `investigate_turn`, `alert_approach` con *cross-fade* 0.15 s y *telegraphing* sonoro/luminoso claro antes de perseguir.

## 3. VFX (`GPUParticles3D` y `Trail3D`)
- Motas de polvo/polen iluminadas al sol (Cap. 1–3).
- Hojas/pétalos arrastrados por brisa costera.
- Ondas concéntricas y gotas al caminar por agua somera o canal.
- Luciérnagas tenues y niebla marina baja a ras de suelo (Cap. 4–5).
- Parpadeo eléctrico sutil del tubo fluorescente del apeadero y halo HDR controlado en faroles/vidrieras.

## 4. Arquitectura de Audio (5 Buses en dB)
1. **`Master`** (control maestro + limitador suave).
2. **`Music`** (minimalista: piano distante/acordes ambientales al inicio y cierre; silencio estratégico en suspense).
3. **`SFX`** (pasos ×6 superficies ×3+ variantes, barrera ferroviaria, paso del tren, papel del diario, moneda/expendedora, campanas *furin*, puertas correderas, latido/respiración táctica).
4. **`Ambience`** (cigarras intensas de mediodía → viento/olas al atardecer → silencio inquietante + zumbido fluorescente + crujidos de madera de noche).
5. **`UI`** (clic de papel/madera suave en `hover`/`pressed`).
- **Sidechain ducking:** reduce ligeramente `Ambience` y `Music` cuando entra el **monólogo del protagonista (VO)** o un *audio cue* de puzzle/amenaza.

## 5. Plan de Guion y Voces ES / EN (0 € en prototipo)
- **v1 (Fases 1–6):** Solo **textos y subtítulos** con etiqueta de hablante (`Protagonista` / `Nota del Diario` / `Altavoz estación`) cargados desde `res://config/i18n/strings.csv`.
- **Hoja de grabación / TTS exportable (opcional post-v1):** ejecutar `python3 tools/export_vo_script.py` → actualiza `game/GUION_VO_ES_EN.md` con las 14 líneas ES/EN, tono, duración y ruta `assets/audio/vo/{lang}/{id}.ogg`.
- **Opcional post-v1 / Fase 5+:** Añadir voces del protagonista en **ES y EN** (grabadas o con IA local de **licencia comercial verificada**). **Si se usa voz IA, registrar exactamente en `CREDITS.md` y declarar en Steam Sección 3 (*Pre-Generated AI Content*).**

## 6. Lista Concreta de Audio CC0 y Fuentes OFL (Fase 5)
*Formato objetivo:* `OGG Vorbis` 48 kHz (`SFX`/`VO` mono, `Ambience`/`Music` estéreo), silencios recortados (<40 ms).
- **Pasos (`assets/audio/sfx/steps/` — 3+ variantes por superficie):** `wood_01..03`, `gravel_01..03`, `stone_01..03`, `concrete_01..03`, `shallow_water_01..03`, `tatami_or_floor_01..03`.
- **Interacciones y entorno (`assets/audio/sfx/`):** `train_clatter_loop.ogg`, `crossing_bell_loop.ogg`, `coin_insert.ogg`, `vending_drop.ogg`, `key_pickup.ogg`, `furin_chime_01..03.ogg`, `diary_open.ogg`, `diary_flip_01..02.ogg`, `lantern_toggle.ogg`, `stone_lantern_ignite.ogg`, `heartbeat_loop.ogg`, `anomaly_telegraph.ogg`.
- **Ambientes (`assets/audio/ambience/`):** `midday_cicadas_waves.ogg`, `dusk_wind_harbor.ogg`, `night_cedar_silence.ogg`, `fluorescent_hum_loop.ogg`, `dawn_shoreline_calm.ogg`.
- **Música (`assets/audio/music/`):** `theme_coastal_piano.ogg` (intro/cierre), `tension_drone_low.ogg` (Cap. 4, muy sutil).
- **Fuentes SIL OFL 1.1 sugeridas (soporte completo ES/tildes + EN):**
  - **Títulos / Display:** *Shippori Mincho* o *Cormorant Garamond* (elegancia editorial nostálgica).
  - **HUD / Subtítulos:** *Noto Sans* o *DM Sans* (lectura nítida en alto contraste).
  - **Diario de campo:** *Klee One* o *Newsreader* (trazo humano / cuaderno impreso).

## 7. Estado del Generador Headless Blender (`tools/blender/build_modular_kit.py`)
Actualmente genera **12 GLB normalizados** (`--only nombre1,nombre2` disponible): `torii_gate`, `stone_lantern_toro`, `japanese_mailbox_red`, `vending_machine_shiokaze`, `crossing_gate_module`, `convex_mirror_corner`, `furin_chime`, `station_bench_wood`, `jizo_statue_alcove`, `coastal_tetrapod`, `utility_pole_rural` y `shrine_wall_module`.