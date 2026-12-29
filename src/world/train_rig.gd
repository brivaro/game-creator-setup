class_name TrainRig
extends Node3D
## REAL moving Enoden-inspired Coastal Train carriage for Chapter 1!
## Travels 190m along the scenic sea coast (start_z=214 -> stop_z=24) at 6.2 m/s (~34 s ride!).
## Player is reparented as a direct child of TrainRig so the entire carriage + player + camera
## share ONE single interpolated transform (ZERO double-object ghosting, ZERO sliding textures).

@export var sway_enabled: bool = true
@export var start_z: float = 214.0
@export var stop_z: float = 24.0
@export var cruise_speed_mps: float = 6.2

var strap_pivots: Array[Node3D] = []
var _base_x: float = 0.0
var _t: float = 0.0
var _arrived: bool = false
var _started_audio: bool = false
var _audio_timer: float = 0.0
var _joint_timer: float = 0.0

func _ready() -> void:
	process_physics_priority = -10
	physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_ON
	_base_x = position.x
	position.z = start_z
	reset_physics_interpolation()

func reset_ride() -> void:
	position.x = _base_x
	position.z = start_z
	_arrived = false
	_t = 0.0
	_audio_timer = 0.0
	_joint_timer = 0.0
	_started_audio = false
	reset_physics_interpolation()

func is_arrived() -> bool:
	return _arrived

func _physics_process(delta: float) -> void:
	if not sway_enabled or GameState.current_chapter != 1:
		return
	_t += delta

	var speed: float = 0.0
	if not _arrived:
		if not _started_audio:
			_started_audio = true
			AudioManager.play_train_pass()
			_audio_timer = 4.6
		else:
			_audio_timer -= delta
			if _audio_timer <= 0.0 and position.z - stop_z > 14.0:
				AudioManager.play_train_pass()
				_audio_timer = 5.4

		var remaining: float = maxf(position.z - stop_z, 0.0)
		var brake_factor: float = clampf(remaining / 30.0, 0.0, 1.0)
		speed = lerpf(1.2, cruise_speed_mps, sqrt(brake_factor))
		if remaining <= 0.14:
			position.z = stop_z
			_arrived = true
			speed = 0.0
			EventBus.camera_shake_requested.emit(0.07)
			EventBus.vo_line_requested.emit("speaker.station", "vo.ch1.arrived", 4.8)
		else:
			position.z -= speed * delta

		_joint_timer += delta * speed
		if _joint_timer >= 11.0:
			_joint_timer = 0.0
			EventBus.camera_shake_requested.emit(0.032)

	position.x = _base_x

	var sway_amp: float = clampf(speed / cruise_speed_mps, 0.0, 1.0)
	var strap_amp: float = 0.025 + 0.13 * sway_amp
	var brake_tilt: float = -0.10 if (not _arrived and position.z - stop_z < 26.0) else 0.0
	for i in strap_pivots.size():
		var sp := strap_pivots[i]
		if sp:
			sp.rotation.z = sin(_t * 2.2 + float(i) * 0.42) * strap_amp
			sp.rotation.x = brake_tilt + cos(_t * 1.6 + float(i) * 0.35) * 0.04 * sway_amp
