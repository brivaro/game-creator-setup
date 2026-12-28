class_name Tuning
extends RefCounted
## Centralized gameplay, camera, lantern, stealth, and spatial metrics tuning.
## All scripts read from GameState.tuning (an instance or static copy) so F3 sliders
## can tweak values live with zero magic numbers scattered in src/.

# --- Spatial Metrics (1u = 1m) ---
const PLAYER_STAND_HEIGHT_M: float = 1.72
const PLAYER_CROUCH_HEIGHT_M: float = 1.05
const PLAYER_CAPSULE_RADIUS_M: float = 0.30
const EYE_OFFSET_FROM_TOP_M: float = 0.14
const MIN_CORRIDOR_WIDTH_M: float = 2.40
const STAIR_STEP_RISE_M: float = 0.18
const STAIR_STEP_RUN_M: float = 0.30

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
static var lantern_energy: float = 2.1
static var lantern_range_m: float = 8.0
static var lantern_color: Color = Color(1.0, 0.72, 0.38, 1.0)
static var lantern_stealth_mult: float = 2.1
static var lantern_sway_amount: float = 0.045
static var lantern_sway_smooth: float = 8.5

# --- Punctual Anomaly AI ---
static var anomaly_patrol_speed_mps: float = 1.55
static var anomaly_investigate_speed_mps: float = 2.15
static var anomaly_pursuit_speed_mps: float = 3.25
static var anomaly_base_detect_range_m: float = 8.5
static var anomaly_cone_half_angle_deg: float = 42.0
static var anomaly_hearing_sprint_m: float = 9.0
static var anomaly_hearing_walk_m: float = 3.6
static var anomaly_hearing_crouch_m: float = 1.0
static var anomaly_crouch_vis_mult: float = 0.50
static var anomaly_sprint_vis_mult: float = 1.80
static var anomaly_hidespot_vis_mult: float = 0.18
static var anomaly_alert_rise_per_sec: float = 0.85
static var anomaly_alert_decay_per_sec: float = 0.42
static var anomaly_suspect_threshold: float = 0.35
static var anomaly_pursuit_threshold: float = 0.85
static var anomaly_capture_distance_m: float = 1.35
static var anomaly_mercy_invuln_sec: float = 1.4
static var anomaly_investigate_wait_sec: float = 3.5

# --- Audio / Feedback ---
static var sfx_pitch_jitter: float = 0.09
static var sfx_volume_jitter_db: float = 1.2
static var ducking_ambience_db: float = -7.0
static var ducking_music_db: float = -6.0
static var ducking_fade_sec: float = 0.35

# --- Time-of-Day Transition ---
static var tod_blend_duration_sec: float = 2.4
static var chapter_fade_sec: float = 0.55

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
	lantern_energy = 2.1
	lantern_range_m = 8.0
	lantern_stealth_mult = 2.1
	screen_shake_max = 0.04
