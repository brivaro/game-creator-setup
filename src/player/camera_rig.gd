class_name CameraRig
extends Node3D
## First-person camera rig handling lean (Q/E), crouch height smoothing, head-bob,
## focus zoom (RMB/LT), sprint FOV kick, and trauma-based screen shake.

@onready var camera: Camera3D = $Camera3D
@onready var lantern_rig: LanternRig = $Camera3D/LanternRig

var _pitch_rad: float = 0.0
var _current_lean: float = 0.0
var _target_lean: float = 0.0
var _current_eye_y: float = 1.58
var _bob_timer: float = 0.0
var _last_step_sin: float = 0.0
var _trauma: float = 0.0
var _last_look_delta: Vector2 = Vector2.ZERO
var _is_focusing: bool = false

func _ready() -> void:
	if camera:
		camera.fov = Tuning.camera_fov_base
		camera.current = true
	EventBus.camera_shake_requested.connect(add_trauma)

func add_trauma(amount: float) -> void:
	_trauma = clampf(_trauma + amount, 0.0, 1.0)

func apply_look(yaw_rad: float, pitch_rad: float, raw_delta: Vector2) -> void:
	_pitch_rad = clampf(pitch_rad, deg_to_rad(-Tuning.pitch_limit_deg), deg_to_rad(Tuning.pitch_limit_deg))
	_last_look_delta = raw_delta
	if camera:
		camera.rotation.x = _pitch_rad
	# Yaw is applied by parent PlayerController around Y axis (passed for lantern sway).
	var _unused_yaw: float = yaw_rad

func update_rig(
	delta: float,
	horiz_speed: float,
	is_grounded: bool,
	is_crouched: bool,
	is_sprinting: bool,
	is_on_stairs: bool,
	lean_input: float,
	focus_pressed: bool,
	surface_name: StringName
) -> void:
	_is_focusing = focus_pressed
	var target_eye_y: float = (Tuning.PLAYER_CROUCH_HEIGHT_M if is_crouched else Tuning.PLAYER_STAND_HEIGHT_M) - Tuning.EYE_OFFSET_FROM_TOP_M
	_current_eye_y = lerpf(_current_eye_y, target_eye_y, minf(delta * Tuning.crouch_smooth, 1.0))

	_target_lean = lean_input
	_current_lean = lerpf(_current_lean, _target_lean, minf(delta * Tuning.lean_smooth, 1.0))

	# Head-bob & step cadence signal
	var bob_y: float = 0.0
	var bob_x: float = 0.0
	if is_grounded and horiz_speed > 0.25:
		var freq: float = Tuning.head_bob_freq_walk
		if is_crouched:
			freq = Tuning.head_bob_freq_crouch
		elif is_sprinting:
			freq = Tuning.head_bob_freq_sprint
		if is_on_stairs:
			freq *= Tuning.head_bob_freq_stair_mult
		_bob_timer += delta * freq
		var s: float = sin(_bob_timer)
		var amp: float = Tuning.head_bob_amplitude * GameState.head_bob_scale * (1.35 if is_sprinting else (0.55 if is_crouched else 1.0))
		bob_y = absf(s) * amp * -1.0
		bob_x = cos(_bob_timer * 0.5) * amp * 0.55
		# Emit footstep at bottom crossing
		if _last_step_sin >= 0.0 and s < 0.0:
			var intensity: float = 1.0 if is_sprinting else (0.38 if is_crouched else 0.72)
			EventBus.step_taken.emit(surface_name, intensity)
		_last_step_sin = s
	else:
		_bob_timer = 0.0
		_last_step_sin = 0.0

	# Trauma-based screen shake scaled by accessibility slider
	_trauma = maxf(0.0, _trauma - delta * Tuning.trauma_decay_per_sec)
	var shake_pow: float = _trauma * _trauma * GameState.screen_shake_scale
	var shake_roll: float = sin(Time.get_ticks_msec() * 0.037) * Tuning.screen_shake_max * shake_pow
	var shake_y: float = cos(Time.get_ticks_msec() * 0.043) * Tuning.screen_shake_max * 0.5 * shake_pow

	position = Vector3(_current_lean * Tuning.lean_offset_m + bob_x, _current_eye_y + bob_y + shake_y, 0.0)
	rotation.z = -deg_to_rad(Tuning.lean_angle_deg) * _current_lean + shake_roll

	if camera:
		var target_fov: float = Tuning.camera_fov_base
		if _is_focusing:
			target_fov = Tuning.camera_fov_focus
		elif is_sprinting and horiz_speed > 2.8:
			target_fov += Tuning.camera_fov_sprint_kick
		camera.fov = lerpf(camera.fov, target_fov, minf(delta * Tuning.fov_smooth, 1.0))

	if lantern_rig:
		lantern_rig.update_sway(delta, horiz_speed, _last_look_delta)
	_last_look_delta = Vector2.ZERO
