class_name Tuning
extends RefCounted
## Todos los números de juego: movimiento, cámara, farolillo, sigilo. El panel F3 los ajusta en vivo.

# --- Spatial Metrics (1u = 1m) ---
const PLAYER_STAND_HEIGHT_M: float = 1.72
const PLAYER_CROUCH_HEIGHT_M: float = 1.05
const PLAYER_CAPSULE_RADIUS_M: float = 0.30
const BIKE_LIMIT_RADIUS_M: float = 14.0
const BIKE_FOLLOW_RAD: float = 0.45
const BIKE_LOOK_BACK_RAD: float = 0.92
const DIAL_TRAVEL_M: float = 0.018
const DIAL_SETTLE_SEC: float = 0.14
const MAX_STEP_M: float = 0.30
## Capa de los muros invisibles que cierran el mapa.
const LIMIT_LAYER: int = 1 << 7
const OBJECTS_HINT_SEC: float = 6.0
const INSPECT_MOUSE: float = 0.009
## Examinar piezas: distancias de la cámara, paso de la rueda, velocidad del zoom y giro solo tras unos segundos quieto.
const INSPECT_FAR: float = 3.0
const INSPECT_NEAR: float = 1.55
const INSPECT_WIDE: float = 3.9
const INSPECT_STEP: float = 0.22
const INSPECT_ZOOM_SPEED: float = 2.2
const INSPECT_KEY_SPEED: float = 2.2
const INSPECT_IDLE_SEC: float = 2.5
const INSPECT_IDLE_SPIN: float = 0.3
## Cuánto hay que inclinar un stick o apretar un gatillo para asignarlo.
const BIND_AXIS: float = 0.7
## Subtítulos: pequeño, normal, grande y enorme.
const SUBTITLE_PX: Array[int] = [18, 22, 28, 34]
const FOV_MIN: float = 60.0
const FOV_MAX: float = 95.0
const ENDING_LOOK_SEC: float = 1.8
const ENDING_TURN_SEC: float = 3.6
const ENDING_MIO_FOV: float = 36.0
const ENDING_WINDOW_FOV: float = 54.0
const CROSSING_BEAT_SEC: float = 0.44
const CROSSING_BEATS: int = 20
const CROSSING_FEET_M: float = 1.15
const CROSSING_CLEAR_M: float = 13.0
const CROSSING_EMISSION: float = 4.0
const LETTER_DELAY_SEC: float = 7.4
const REVEAL_SEC: float = 0.85
const LANTERN_DROP_M: float = 0.70
const LANTERN_CLEARANCE_M: float = 0.14
const VISIT_APPROACH_LIMIT_M: float = 3.8
const VISIT_APPROACH_MPS: float = 1.65
## Cuando busca justo donde estás (close_call.gd): escucha, abre la puerta si la hay, alarga la mano, la deja a un palmo y se va.
const CLOSE_CALL_LISTEN_SEC: float = 2.4
const CLOSE_CALL_OPEN_SEC: float = 3.6
const CLOSE_CALL_REACH_SEC: float = 2.8
const CLOSE_CALL_HOLD_SEC: float = 1.9
const CLOSE_CALL_BACK_SEC: float = 2.2
const CLOSE_CALL_GRACE_SEC: float = 1.1
## Lo que abre la puerta (de 0 a 1), dónde se planta, hasta dónde se acerca la mano y desde qué distancia puede empezar.
const CLOSE_CALL_GAP: float = 0.62
const CLOSE_CALL_DOOR_M: float = 0.66
const CLOSE_CALL_STAND_M: float = 1.05
const CLOSE_CALL_TOUCH_M: float = 0.24
const CLOSE_CALL_RANGE_M: float = 4.5
## Más deprisa que esto es moverse. Y segundos entre un registro así y el siguiente.
const CLOSE_CALL_STILL_MPS: float = 0.22
const CLOSE_CALL_REST_SEC: float = 75.0
const SLAT_DOOR_SEC: float = 0.9
## La mesa puesta (night_street.gd): velas, a qué distancia se callan y lo que tardan en apagarse.
const STREET_LAMP_M: float = 4.5
const STREET_LAMP_ENERGY: float = 0.55
const STREET_HUSH_M: float = 15.0
const STREET_HUSH_SEC: float = 6.0
const STREET_BLOW_SEC: float = 1.1
## Desde que se apaga todo hasta que él va derecho a la mesa.
const STREET_SEARCH_SEC: float = 6.0
const SCOPE_SECONDS: float = 7.5
const SCOPE_NEAR_M: float = 2.0
const SCOPE_FOV: float = 5.5
const SCOPE_ZOOM_SEC: float = 1.6
const CAT_WALK_MPS: float = 1.5
const CAT_STUCK_SEC: float = 75.0
const CAT_STEP_M: float = 0.24
const CAT_KEY_DISTANCE_M: float = 1.18
const CAT_RADIUS_M: float = 0.16
const CAT_PET_SEC: float = 2.4
## Gata: ángulo que mece la cola sentada y al latigazo, cada cuánto lo da, giro de las orejas,
## parpadeo lento, respiración y cada cuánto se lame la pata o se estira.
const CAT_TAIL_SWAY_DEG: float = 16.0
const CAT_TAIL_LASH_DEG: float = 42.0
const CAT_TAIL_SEC: float = 3.6
const CAT_LASH_MIN_SEC: float = 5.0
const CAT_LASH_MAX_SEC: float = 12.0
const CAT_LASH_SEC: float = 0.7
const CAT_EAR_DEG: float = 24.0
const CAT_EAR_BACK_DEG: float = 62.0
const CAT_BLINK_SEC: float = 0.55
const CAT_BREATH_SEC: float = 1.6
const CAT_IDLE_MIN_SEC: float = 14.0
const CAT_IDLE_MAX_SEC: float = 30.0
const CAT_LICK_SEC: float = 3.2
const CAT_STRETCH_SEC: float = 2.6
## Figuras quietas (LivingFigure): a qué distancia se mueven; respiración, balanceo de peso, cabeceo;
## desde dónde te miran, cuánto giran y en qué arco; y parpadeo.
const LIFE_WAKE_M: float = 18.0
const LIFE_BREATH_SEC: float = 4.2
const LIFE_BREATH_SCALE: float = 0.022
const LIFE_SWAY_SEC: float = 11.0
const LIFE_SWAY_DEG: float = 0.55
const LIFE_NOD_DEG: float = 0.8
const LIFE_LOOK_M: float = 5.0
const LIFE_LOOK_DEG: float = 22.0
const LIFE_LOOK_ARC_DEG: float = 115.0
const LIFE_LOOK_SPEED: float = 1.2
const LIFE_BLINK_MIN_SEC: float = 2.2
const LIFE_BLINK_MAX_SEC: float = 6.5
const LIFE_BLINK_SEC: float = 0.14
const PACE_MAX_MPS: float = 2.9
## Espantapájaros: a menos de esto no se atreven, lo que descansan entre paso y paso, desde dónde se oye la paja y desde dónde se les descubre.
const CREEP_MIN_M: float = 7.0
const CREEP_REST_SEC: float = 2.6
const CREEP_HEARD_M: float = 24.0
const CREEP_SEEN_M: float = 13.0
const SOUND_SPOT_CHECK_SEC: float = 0.4
## Dos veces el mismo sonido en menos de esto es un fallo. Lo que apaga una pared, y cada cuánto se mide el eco del sitio.
const SOUND_STACK_SEC: float = 0.07
const WALL_DB: float = 7.0
const WALL_HZ: float = 700.0
const OPEN_AIR_HZ: float = 9000.0
const ROOM_CHECK_SEC: float = 0.7
const ROOM_REACH_M: float = 14.0
## El abrigo empapado: cuánto pesa, cuánto se frena solo, cuánto lo arrastra el aire, la brisa y desde dónde se calcula de verdad.
const COAT_GRAVITY: float = 9.8
const COAT_DAMP: float = 1.9
const COAT_AIR: float = 1.1
const COAT_WIND: Vector3 = Vector3(0.55, 0.0, 0.35)
const COAT_NEAR_M: float = 26.0
const LAMP_CHAIN_M: float = 0.19
const LAMP_DAMP: float = 2.6
## Lo que baja la cadera y dobla el tronco para pasar por una puerta.
const STOOP_DROP_M: float = 0.20
const STOOP_LEAN: float = 0.95
## La noche de la cosecha: a cuánto se acercan los pies, ventaja en la carretera y lo que corre él de cerca y de lejos.
const NIGHT_FEET_MPS: float = 0.95
const NIGHT_HEAD_START_SEC: float = 9.0
const NIGHT_WHITE_IN_SEC: float = 0.48
const NIGHT_WHITE_OUT_SEC: float = 2.2
const NIGHT_TRAIL_SPACING_M: float = 0.30
const NIGHT_TRAIL_CAPACITY: int = 4096
const NIGHT_CHASE_NEAR_MPS: float = 2.5
const NIGHT_CHASE_FAR_MPS: float = 4.3
const NIGHT_CRAWL_GAP_M: float = 15.0
const NIGHT_GENTLE_GAP_M: float = 5.0
const NIGHT_RUNNER_SEC: float = 2.1
## Espantapájaros de la noche: desde dónde vuelven la cabeza y a qué velocidad.
const NIGHT_STARE_M: float = 13.0
const NIGHT_STARE_RPS: float = 0.7
## Punto del recorrido cuyo ambiente se oye esa noche.
const NIGHT_AMBIENCE_M: float = 1010.0
## Lo que tarda en echarse a cuatro apoyos o en levantarse.
const BEAST_FOLD_SEC: float = 0.55
## Lo que tarda en soltarse una mano del abrigo, y lo que pierde él con cada una.
const GRIP_RELEASE_RATE: float = 0.35
const LOST_EASE: float = 0.03
## Depósito: vaivén de los péndulos y hasta dónde se mueven; lo que tarda en pararse un reloj tras devolver algo, lo que tarda
## después en oírse el aliento y desde dónde, el silencio con el último, y cuánto tarda él en acercarse cuando entras.
const DEPOT_PENDULUM_DEG: float = 11.0
const DEPOT_CLOCK_ACTIVE_M: float = 24.0
const DEPOT_CLOCK_STOP_SEC: float = 1.2
const DEPOT_BREATH_SEC: float = 1.6
const DEPOT_BREATH_REACH_M: float = 48.0
const DEPOT_HUSH_SEC: float = 8.0
const DEPOT_VISIT_SEC: float = 3.0
## Último final: lo que tarda en secarse una pisada y la luz de lo que llevan en la mano.
const PRINT_DRY_SEC: float = 9.0
const PRINT_LIGHT: Color = Color(1.0, 0.74, 0.42, 0.55)
## Silencio entre dos veces la misma pieza, en segundos (mínimo y máximo). Lo que no está aquí suena mientras dure su escena.
const MUSIC_REST: Dictionary = {
	"theme": Vector2(40.0, 70.0), "fields": Vector2(95.0, 160.0), "dusk": Vector2(90.0, 150.0), "house": Vector2(130.0, 210.0),
	"shrine": Vector2(70.0, 110.0), "sea": Vector2(80.0, 130.0), "harvest": Vector2(60.0, 110.0),
}
const AUDIO_DRAIN_SEC: float = 0.20
## Respiro antes de repetir una respuesta, y cuánto espera una frase cuando ya te has ido de su sitio.
const VO_REPEAT_SEC: float = 14.0
const VO_PATIENCE_SEC: float = 9.0
const VO_PATIENCE_M: float = 20.0
const STAMP_TRAVEL: float = 72.0
const STAMP_SPEED: float = 240.0
const TURN_SECONDS: float = 0.42
const DRY_SECONDS: float = 9.0
const ROOF_INTERVAL: float = 0.12
## Goteo de los aleros: cada cuánto se buscan, hasta dónde y cuánto tardan en escurrir.
const EAVES_SEARCH_SEC: float = 0.6
const EAVES_REACH_M: float = 13.0
const EAVES_DRY_SEC: float = 95.0

## Cámara de hielo de la lonja: cuánto hay que estar dentro para que se cierre, lo que tarda la puerta,
## cuándo suenan los dos chasquidos y lo que tarda en ceder la palanca.
const ICE_LINGER_SEC: float = 1.4
const ICE_DOOR_SEC: float = 2.4
const ICE_CLICK_SEC: float = 4.6
const ICE_CLICK_GAP_SEC: float = 2.3
const ICE_LEVER_SEC: float = 1.1
const ICE_LIGHT_ENERGY: float = 1.0
const ICE_LIGHT_RANGE_M: float = 5.5
## El chubasquero de más: distancia a la que se mira de cerca, a la que se da por pasado y a la que falta.
const ICE_COAT_LOOK_M: float = 2.6
const ICE_COAT_PASS_M: float = 3.2
const ICE_COAT_GONE_M: float = 3.8
const ICE_DRIP_SEC: float = 0.95
const EYE_OFFSET_FROM_TOP_M: float = 0.14
## Por encima de esta altura de ojos, el modo foto te enseña de pie.
const PHOTO_UPRIGHT_EYE_M: float = 1.40
## Con siete años: estatura, anchura, lo que se encoge agachado y el paso, respecto al adulto.
const CHILD_STATURE: float = 0.70
const CHILD_GIRTH: float = 0.72
const CHILD_CROUCH: float = 0.93
const CHILD_PACE: float = 0.84

# --- Calidad gráfica ---
## shadow_m y splits: alcance y cascadas del sol. detail: cuánto más lejos se ven las piezas pequeñas. density: hierba. msaa: 0, 1 (2x) o 2 (4x).
const QUALITY_DEFAULT: String = "high"
## Lado en píxeles del espejo de la calle según los reflejos.
const MIRROR_PX: Array[int] = [256, 512, 1024]
## Niebla: perspectiva aérea y dispersión del sol (como en main.tscn) y la volumétrica.
const FOG_AERIAL: float = 0.35
const FOG_SUN_SCATTER: float = 0.12
const VOLUMETRIC_DENSITY: float = 0.01
const VOLUMETRIC_LENGTH_M: float = 48.0
## Suelos y muros con relieve por paralaje (heightmap). «relief» lo enciende en cada calidad.
const RELIEF_MATERIALS: Array[String] = ["cobble", "stone", "gravel", "gravel_white"]
const QUALITY: Dictionary = {
	"low": {"shadow_m": 60, "splits": 2, "shadow_px": 2048, "lamp_shadow_px": 1024, "soft": 1, "blend": false, "msaa": 0, "smaa": true, "scale": 0.67, "ssao": false, "ssao_quality": 0, "detail": 0.5, "growth": 1, "density": 0.45, "occlusion": true, "reflections": 0, "fog": 0, "relief": false},
	"medium": {"shadow_m": 90, "splits": 2, "shadow_px": 3072, "lamp_shadow_px": 2048, "soft": 2, "blend": false, "msaa": 0, "smaa": true, "scale": 0.85, "ssao": true, "ssao_quality": 0, "detail": 0.75, "growth": 1, "density": 0.7, "occlusion": true, "reflections": 1, "fog": 1, "relief": false},
	"high": {"shadow_m": 120, "splits": 4, "shadow_px": 4096, "lamp_shadow_px": 2048, "soft": 2, "blend": true, "msaa": 1, "smaa": true, "scale": 1.0, "ssao": true, "ssao_quality": 1, "detail": 1.0, "growth": 1, "density": 1.0, "occlusion": true, "reflections": 1, "fog": 1, "relief": true},
	"ultra": {"shadow_m": 190, "splits": 4, "shadow_px": 6144, "lamp_shadow_px": 4096, "soft": 3, "blend": true, "msaa": 2, "smaa": true, "scale": 1.0, "ssao": true, "ssao_quality": 2, "detail": 1.6, "growth": 1, "density": 1.0, "occlusion": true, "reflections": 1, "fog": 1, "relief": true},
}

# --- 3C Movement (Heavy, grounded first-person) ---
static var walk_speed_mps: float = 2.6
static var crouch_speed_mps: float = 1.35
static var sprint_speed_mps: float = 4.4
static var accel_rate: float = 7.5
static var decel_rate: float = 9.0
static var stair_speed_mult: float = 0.82
static var gravity_mps2: float = 16.0
static var stamina_max: float = 100.0
static var stamina_drain_per_sec: float = 28.0
static var stamina_regen_per_sec: float = 18.0
static var stamina_exhaust_threshold: float = 15.0

# --- Camera, Lean & Head-bob ---
static var camera_fov_base: float = 70.0
static var camera_fov_focus: float = 50.0
static var camera_fov_sprint_kick: float = 3.0
static var fov_smooth: float = 8.0
static var lean_angle_deg: float = 15.0
static var lean_offset_m: float = 0.35
static var lean_smooth: float = 10.0
static var crouch_smooth: float = 9.0
static var head_bob_amplitude: float = 0.035
static var head_bob_freq_walk: float = 7.8
static var head_bob_freq_crouch: float = 5.4
static var head_bob_freq_sprint: float = 11.2
static var head_bob_freq_stair_mult: float = 1.18
static var screen_shake_max: float = 0.04
static var trauma_decay_per_sec: float = 1.8
static var look_sensitivity_mouse: float = 0.0022
static var look_sensitivity_pad: float = 2.2
static var pad_deadzone: float = 0.18
static var pitch_limit_deg: float = 82.0

# --- Interaction ---
static var interact_ray_m: float = 2.6

# --- Warm Paper Lantern (F) & Stealth ---
static var lantern_energy: float = 2.3
static var lantern_range_m: float = 9.5
static var lantern_color: Color = Color(1.0, 0.72, 0.38, 1.0)
static var lantern_stealth_mult: float = 2.1

# --- El Revisor ---
static var conductor_patrol_mps: float = 1.45
static var conductor_investigate_mps: float = 2.0
static var conductor_pursuit_mps: float = 3.1
static var conductor_sight_m: float = 8.5
static var conductor_cone_deg: float = 44.0
static var conductor_hear_sprint_m: float = 11.0
static var conductor_hear_walk_m: float = 4.0
static var conductor_hear_crouch_m: float = 1.0
static var conductor_crouch_mult: float = 0.55
static var conductor_sprint_mult: float = 1.5
static var conductor_hidden_mult: float = 0.2
static var conductor_alert_rise: float = 0.75
static var conductor_alert_fall: float = 0.32
static var conductor_suspect_at: float = 0.32
static var conductor_pursuit_at: float = 0.85
static var conductor_reach_m: float = 1.15
static var conductor_mercy_sec: float = 4.0
## Tras atraparte, reaparece al menos a esta distancia de ti si el sitio da para ello.
const RESPAWN_CLEAR_M: float = 18.0
static var conductor_search_sec: float = 2.2
static var conductor_listen_sec: float = 4.5
static var conductor_glow_m: float = 13.0
## Cuánto se queda quieto si te paras, y a qué distancia lo hace.
static var conductor_echo_sec: float = 2.4
static var conductor_echo_m: float = 15.0
## Lo que dura su reverencia antes de retirarse.
static var conductor_bow_sec: float = 1.6
## Lo que tarda en examinar un ruido, y lo que corre detrás de la vagoneta.
static var conductor_inspect_sec: float = 2.0
static var conductor_rush_mps: float = 4.9
## Con más desnivel que esto está en otra altura: no llega en línea recta ni te coge.
static var conductor_storey_m: float = 0.65
## Pendiente máxima que cuenta como el mismo suelo (el túnel baja 0,11 m por metro).
const CONDUCTOR_SLOPE: float = 0.14
## Persiguiendo de lejos corre a cuatro apoyos: desde qué distancia, tras cuánto, hasta dónde, a qué velocidad y lo que frena al levantarse.
static var conductor_beast_from_m: float = 7.5
static var conductor_beast_after_sec: float = 0.7
static var conductor_beast_until_m: float = 3.4
static var conductor_beast_mps: float = 3.9
static var conductor_rise_mult: float = 0.55
## Lo que tarda en recomponerse el uniforme cuando te pierde.
static var conductor_tidy_sec: float = 1.6
## A qué distancia ve un farolillo dejado en el suelo.
static var bait_range_m: float = 17.0

static var bike_speed_mps: float = 4.6
static var bike_accel_mps2: float = 2.1
static var bike_coast_mps2: float = 0.7
static var bike_brake_mps2: float = 5.0
static var bike_turn_rps: float = 1.25
static var handcar_speed_mps: float = 5.4
static var handcar_accel_mps2: float = 1.5
static var conductor_search_radius_m: float = 11.0
static var rain_hearing_mult: float = 0.55
## Segundos cerca del jugador antes de retirarse, distancia que cuenta como cerca y segundos lejos antes de volver.
static var director_push_sec: float = 42.0
static var director_near_m: float = 11.0
static var director_quiet_sec: float = 32.0

# --- Herramientas ---
static var pebble_max: int = 5
static var pebble_throw_mps: float = 11.0
static var pebble_noise_m: float = 20.0
static var whistle_range_m: float = 24.0
static var whistle_hold_sec: float = 4.5
static var whistle_cooldown_sec: float = 45.0
static var amulet_mercy_sec: float = 9.0

# --- Pasos en el tablero (bajo el puente) ---
const STEPS_SIDE_M: float = 5.0        # cerca del eje, en planta, se está debajo
const STEPS_UNDER_M: float = 1.5       # y a esta hondura bajo la calzada
const STEPS_BEHIND_M: float = 4.0
const STEPS_MOVING_MPS: float = 0.35
const STEPS_STRIDE_M: float = 0.74
const STEPS_LATE_SEC: float = 0.75     # lo que tarda el paso de más
const STEPS_REACH_M: float = 14.0
const STEPS_SLOW_MPS: float = 1.25
const STEPS_ONWARD_M: float = 9.0      # cuánto sigue de largo antes de volver
const STEPS_LINGER_SEC: float = 5.0
const STEPS_ROOM_SIDE_M: float = 1.7   # desde este lateral se está dentro del cuarto
const STEPS_DOOR_M: float = 7.0        # distancia a la que la puerta se puede cerrar sola
const STEPS_DOOR_LOOK: float = 0.35    # coseno: por debajo, la puerta queda fuera de la vista
const STEPS_DUST: int = 16
const STEPS_LIGHT_M: float = 7.0
const STEPS_LIGHT_SEC: float = 3.2
const STEPS_LIGHT_ENERGY: float = 2.4

# --- Audio / Feedback ---
static var ducking_ambience_db: float = -7.0


static func reset_defaults() -> void:
	walk_speed_mps = 2.6
	crouch_speed_mps = 1.35
	sprint_speed_mps = 4.4
	accel_rate = 7.5
	decel_rate = 9.0
	stair_speed_mult = 0.82
	camera_fov_base = 70.0
	camera_fov_focus = 50.0
	lean_angle_deg = 15.0
	lean_offset_m = 0.35
	head_bob_amplitude = 0.035
	lantern_energy = 2.3
	lantern_range_m = 9.5
	lantern_stealth_mult = 2.1
	screen_shake_max = 0.04

## Sala de música: hasta dónde se cuenta un retrato como visto, cuánto se inclina y cuánto baja la mirada.
const PORTRAIT_SEEN_M: float = 7.0
const PORTRAIT_TILT_DEG: float = 15.0
const PORTRAIT_GAZE_M: float = 0.014
const PORTRAIT_LINE_SEC: float = 0.9
## Metrónomo: segundos por golpe y lo que oscila la varilla.
const METRONOME_BEAT_SEC: float = 0.75
const METRONOME_SWING_DEG: float = 30.0
## Piano: silencio antes de la tecla y giro de la tapa al cerrarse.
const PIANO_KEY_DELAY_SEC: float = 1.2
const PIANO_LID_DEG: float = 100.0
## La sala se actualiza solo con el jugador a esta distancia de la escuela.
const MUSIC_ROOM_WAKE_M: float = 30.0

## Altura sobre el mar del reflejo de las ventanas del tren.
const SEA_GLINT_HEIGHT_M: float = 0.085
## Arboleda del altar: metros en los que las cigarras se apagan al entrar, hojas que caen, a qué altura
## nacen dentro de la copa, a cuánto caen y a qué distancia se mueven.
const GROVE_FADE_M: float = 13.0
const GROVE_LEAVES: int = 70
const GROVE_CANOPY_M: float = 7.0
const GROVE_LEAF_FALL_M_S: float = 0.55
const GROVE_ACTIVE_M: float = 70.0

## Pelota de la escalera: caída mínima entre dos muestras (m) para que un bote suene.
const BALL_BOUNCE_DROP: float = 0.012
