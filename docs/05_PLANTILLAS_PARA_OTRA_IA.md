# DOCUMENTO 5 — `05_PLANTILLAS_PARA_OTRA_IA.md`
## Copia estos dos archivos en cada juego nuevo (el «cerebro» listo para pegar)

### 5.1. Plantilla `CLAUDE.md` / `AGENTS.md` (raíz del proyecto — mantener < 200 líneas)
```markdown
# Project Rules — [NOMBRE DEL JUEGO]

For any game-development task, load the `router` skill first and follow the skill it points to.

...
```

### 5.2. Playbook de Prompts por Fases (pasa esto a la IA cuando arranques un juego nuevo)
**Nunca pidas el juego entero en 1 prompt gigante** (termina en «AI slop» difícil de arreglar). Ejecuta estas **6 fases en orden** en la misma sesión (o apoyándote en `/game-loop` con el diario activo):

1. **Fase 1 — Vertical Slice en *Graybox* (solo diversión y controles):**
   > *"Lee `CLAUDE.md` y los docs en `docs/`. Antes de añadir arte final, construye un graybox jugable centrado únicamente en [MECÁNICA PRINCIPAL]. Expón todos los parámetros de control en `config/tuning` (coyote time, jump buffer, fall gravity, aceleración/fricción, cámara). Añade un botón de reinicio instantáneo (1 tecla) y un modo de prueba/captura. Ejecuta el juego, pruébalo y dime qué falla antes de pasar al arte."*
2. **Fase 2 — *Game Feel* / Juice (que se sienta increíble todavía en cubos):**
   > *"Sin cambiar el arte todavía, aplica una pasada de `game-feel`: hit-stop (40–60ms) en impactos fuertes, trauma-based screen shake exponencial con slider, knockback, hit-flash de 2 frames, eased tweens, squash & stretch / FOV kick, polvo/partículas en aterrizajes y estela (`Trail3D` / ribbon) en [acción]. Verifica que no rompe la respuesta de entrada."*
3. **Fase 3 — Dirección Visual y Shaders (el truco de los vídeos 1, 4, 5 y 6):**
   > *"Aplica el estilo visual [NOMBRE DEL PRESET] manteniendo la regla 60-30-10 de color y separación figura-fondo. Añade: `procedural noise`, `normal mapping`, `roughness map`, `ambient occlusion`, `soft directional shadows`, `fresnel rim light`, `subsurface scattering` en [telas/alas/hojas], `water caustics` y reflejo optimizado si hay agua, niebla atmosférica/volumétrica ligera, `emissive bloom` selectivo y `ACES filmic tone mapping`. Saca capturas desde 3 ángulos (cerca, gameplay, plano general) y corrige cualquier superficie plana o demasiado oscura."*
4. **Fase 4 — Assets Modulares, Animaciones y VFX:**
   > *"Sustituye el graybox de [lista prioritaria de props/enemigos] respetando el presupuesto de triángulos y texturas (1024–2048px, pivote en la base, colisión simple). Configura el AnimationTree/Animator con Blend Trees, cross-fades de 0.15s, IK de pies si aplica y animation events para disparar hitbox/VFX/SFX en el frame exacto. Integra [Effekseer / Niagara / GPUParticles3D] con pooling."*
5. **Fase 5 — Audio y UI/UX Pulida:**
   > *"Configura buses de audio (Master/Music/SFX/Ambience/UI en dB), sidechain ducking y variación de pitch (±8%) en efectos repetitivos. Crea la lista exacta de `.wav/.ogg` necesarios (sin silencio inicial) para [ElevenLabs SFX / Stable Audio / Daydream] o enlázalos si ya están en `assets/audio/`. Ajusta el HUD con safe areas, anclajes responsive, navegación con mando y transiciones suaves."*
6. **Fase 6 — Optimización y QA Adversarial:**
   > *"Mide primero (CPU-bound vs GPU-bound, draw calls, VRAM, GC spikes, shader stutter) con una escena de estrés. Aplica solo las optimizaciones con mayor impacto (instancing, LOD/HLOD, occlusion culling, pooling, compresión KTX2/BC7, precarga de shaders). Después intenta romper el juego (saltar checkpoints, spam de reinicio, colisiones a alta velocidad/CCD, bordes de mapa), corrige los fallos encontrados y vuelve a verificar en una build limpia."*