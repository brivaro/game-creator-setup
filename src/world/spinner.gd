class_name Spinner
extends Node3D
## Pieza que gira sola: molinillos y noria. Con shy_m se detiene mientras el jugador está cerca.

@export var axis: Vector3 = Vector3.BACK
@export var turns_per_sec: float = 0.5
@export var shy_m: float = 0.0

const ACTIVE_M: float = 70.0

var _speed: float = 0.0
var _visual: Node3D

func _ready() -> void:
	physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF
	_visual = get_node("Visual") as Node3D
	_speed = turns_per_sec
	_visual.rotate_object_local(axis, randf() * TAU)

func _process(delta: float) -> void:
	var camera := get_viewport().get_camera_3d()
	if camera == null:
		return
	var distance := camera.global_position.distance_to(global_position)
	if distance > ACTIVE_M:
		return
	_speed = move_toward(_speed, 0.0 if distance < shy_m else turns_per_sec, delta * turns_per_sec * 1.5)
	_visual.rotate_object_local(axis, _speed * TAU * delta)
