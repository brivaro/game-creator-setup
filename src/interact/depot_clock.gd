class_name DepotClock
extends Node3D
## Péndulo de un reloj del depósito. Anda hasta que se devuelve lo de su viajero, o hasta que no queda ninguno a bordo.

## Bandera que para este reloj; vacía, solo se para con todos.
@export var stop_flag: String = ""
@export var all_flag: String = "lost_all"
@export var period_sec: float = 1.0
@export var phase: float = 0.0

var _time: float = 0.0
var _swing: float = 0.0
var _stop_in: float = -1.0

func _ready() -> void:
	physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF
	if _stopped_by(all_flag) or _stopped_by(stop_flag):
		set_process(false)
		return
	_swing = deg_to_rad(Tuning.DEPOT_PENDULUM_DEG)
	EventBus.flag_set.connect(_on_flag)

func _process(delta: float) -> void:
	if _stop_in >= 0.0:
		_stop_in -= delta
		if _stop_in < 0.0:
			# Se para de golpe, con el péndulo a plomo.
			rotation.z = 0.0
			set_process(false)
			AudioManager.play_at("light_off", global_position, 8.0)
			return
	var camera := get_viewport().get_camera_3d()
	if camera == null or camera.global_position.distance_to(global_position) > Tuning.DEPOT_CLOCK_ACTIVE_M:
		return
	_time += delta
	rotation.z = sin((_time / period_sec + phase) * TAU) * _swing

func _stopped_by(flag: String) -> bool:
	return not flag.is_empty() and GameState.has_flag(flag)

func _on_flag(name_: String) -> void:
	if name_ == all_flag or name_ == stop_flag:
		if _stop_in < 0.0:
			_stop_in = Tuning.DEPOT_CLOCK_STOP_SEC
