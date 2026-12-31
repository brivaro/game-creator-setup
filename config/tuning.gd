class_name Tuning
extends RefCounted
## Todos los números de juego: movimiento, cámara, farolillo, sigilo. El panel F3 los ajusta en vivo.

# --- Spatial Metrics (1u = 1m) ---
const PLAYER_STAND_HEIGHT_M: float = 1.72
const PLAYER_CROUCH_HEIGHT_M: float = 1.05
const PLAYER_CAPSULE_RADIUS_M: float = 0.30
const BIKE_LIMIT_RADIUS_M: float = 14.0
const MAX_STEP_M: float = 0.30
const OBJECTS_HINT_SEC: float = 6.0
const INSPECT_MOUSE: float = 0.009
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
const AUDIO_DRAIN_SEC: float = 0.20
const VO_REPEAT_SEC: float = 6.0
const STAMP_TRAVEL: float = 72.0
const STAMP_SPEED: float = 240.0
const TURN_SECONDS: float = 0.42
const DRY_SECONDS: float = 9.0
const ROOF_INTERVAL: float = 0.12
const EYE_OFFSET_FROM_TOP_M: float = 0.14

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
