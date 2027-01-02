class_name CameraRig
extends Node3D
## Cámara en primera persona con peso: asomarse, agacharse, balanceo al andar, respiración,
## inclinación al girar, golpe al aterrizar, enfoque y sacudida.

@onready var camera: Camera3D = $Camera3D
@onready var lantern_rig: LanternRig = $Camera3D/LanternRig

var _pitch_rad: float = 0.0
var _current_lean: float = 0.0
var _target_lean: float = 0.0
var _current_eye_y: float = 1.58
var _bob_timer: float = 0.0
var _breath_timer: float = 0.0
var _last_step_sin: float = 0.0
var _was_grounded: bool = true
var _landing_dip: float = 0.0
var _turn_bank: float = 0.0
var _trauma: float = 0.0
var _last_look_delta: Vector2 = Vector2.ZERO
var _is_focusing: bool = false
var _seated: bool = false
var _fixed_eye_m: float = 0.0
var _stature: float = 1.0

const SEATED_EYE_M: float = 1.16

func _ready() -> void:
	if camera:
		camera.fov = Tuning.camera_fov_base
		camera.current = true
	EventBus.camera_shake_requested.connect(add_trauma)

func add_trauma(amount: float) -> void:
	_trauma = clampf(_trauma + amount, 0.0, 1.0)

func set_pitch(pitch_rad: float) -> void:
	_pitch_rad = pitch_rad
	camera.rotation.x = _pitch_rad

## Giro de la mirada en radianes: inclina la cámara y balancea el farolillo.
func add_look_sway(delta_rad: Vector2) -> void:
	_last_look_delta = delta_rad * 450.0

func set_seated(on: bool) -> void:
	_seated = on
	if on:
		_current_eye_y = SEATED_EYE_M
		position = Vector3.UP * SEATED_EYE_M
		camera.fov = Tuning.camera_fov_base
		reset_physics_interpolation()

## Altura de ojos impuesta por un vehículo; 0 la devuelve a la de siempre.
func set_eye(height_m: float) -> void:
	_fixed_eye_m = height_m

## Estatura del que mira. Coloca los ojos sin transición: solo a oscuras.
func set_stature(amount: float) -> void:
	_stature = amount
	_current_eye_y = _eye_of(false)
	position = Vector3.UP * _current_eye_y

func _eye_of(low: bool) -> float:
	if low:
		return Tuning.PLAYER_CROUCH_HEIGHT_M * minf(1.0, _stature * Tuning.CHILD_CROUCH) - Tuning.EYE_OFFSET_FROM_TOP_M
	return Tuning.PLAYER_STAND_HEIGHT_M * _stature - Tuning.EYE_OFFSET_FROM_TOP_M

func absorb_step(height: float) -> void:
	_current_eye_y -= height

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
	var target_eye_y: float = _eye_of(is_crouched)
	if _seated:
		target_eye_y = SEATED_EYE_M
	elif _fixed_eye_m > 0.0:
		target_eye_y = _fixed_eye_m
	_current_eye_y = lerpf(_current_eye_y, target_eye_y, minf(delta * (3.2 if _current_eye_y < target_eye_y else Tuning.crouch_smooth), 1.0))

	_target_lean = lean_input
	_current_lean = lerpf(_current_lean, _target_lean, minf(delta * Tuning.lean_smooth, 1.0))

	# Landing impact dip + step thud feedback
	if is_grounded and not _was_grounded:
		_landing_dip = 0.085 * GameState.head_bob_scale
		EventBus.step_taken.emit(surface_name, 0.92)
	_was_grounded = is_grounded
	_landing_dip = lerpf(_landing_dip, 0.0, minf(delta * 9.5, 1.0))

	# Idle breathing sway (steadies gently when focusing/zooming)
	var breath_mult: float = (0.35 if focus_pressed else 1.0) * GameState.head_bob_scale
	_breath_timer += delta * (2.6 if is_sprinting else 1.35)
	var breath_y: float = sin(_breath_timer) * 0.008 * breath_mult
	var breath_roll: float = cos(_breath_timer * 0.5) * 0.003 * breath_mult

	# Subtle camera bank when turning horizontally
	var target_bank: float = clampf(-_last_look_delta.x * 0.0014, -0.028, 0.028) * GameState.head_bob_scale
	_turn_bank = lerpf(_turn_bank, target_bank, minf(delta * 8.0, 1.0))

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
		bob_y = -absf(s) * amp
		bob_x = cos(_bob_timer * 0.5) * amp * 0.58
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

	position = Vector3(_current_lean * Tuning.lean_offset_m + bob_x, _current_eye_y + bob_y + breath_y - _landing_dip + shake_y, 0.0)
	rotation.z = -deg_to_rad(Tuning.lean_angle_deg) * _current_lean + _turn_bank + breath_roll + shake_roll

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
