class_name Apparition
extends Node3D
## Aparición guionizada del Revisor: una sombra tras el papel, una figura en el torii. No persigue.

@export var flag: String = ""
@export var travel: Vector3 = Vector3.ZERO
@export var duration: float = 6.0
## Aplasta la figura en X para convertirla en silueta sobre una pared de papel.
@export var flat_axis_x: float = 1.0
@export var vanish_when_close: float = 0.0
@export var vo_lines: PackedStringArray = PackedStringArray()
@export var end_vo: PackedStringArray = PackedStringArray()
@export var sfx: String = ""
## Postura fija; vacía, anda si se desplaza y espera si no.
@export var pose: String = ""
## Camina a la altura del jugador: avanza por travel lo mismo que él y se para cuando él se para.
@export var pace: bool = false

const STEP_EVERY: float = 0.86

var _figure: ConductorFigure
var _time: float = 0.0
var _step_in: float = 0.0
var _along: float = 0.0

func _ready() -> void:
	set_physics_process(false)
	EventBus.flag_set.connect(func(name_: String) -> void:
		if name_ == flag:
			_start()
	)

func _start() -> void:
	AudioManager.play_at(sfx if not sfx.is_empty() else "punch", global_position, 24.0)
	_step_in = STEP_EVERY
	await get_tree().create_timer(0.48, false).timeout
	_figure = ConductorFigure.build(1, is_equal_approx(flat_axis_x, 1.0))
	add_child(_figure)
	_figure.hold(pose)
	_figure.reveal()
	_figure.scale.x = flat_axis_x
	if travel.length() > 0.1:
		var yaw := atan2(-travel.x, -travel.z)
		_figure.basis = Basis(Vector3.UP, yaw).scaled(Vector3(flat_axis_x, 1.0, 1.0))
	for line in vo_lines:
		EventBus.vo_line_requested.emit("speaker.protagonist", line)
	set_physics_process(true)

func _physics_process(delta: float) -> void:
	if GameState.blocks_player():
		return
	_time += delta
	var speed := travel.length() / duration
	if pace:
		speed = _keep_pace(delta)
	else:
		_figure.position = travel * clampf(_time / duration, 0.0, 1.0)
	_figure.animate(delta, speed, 0.15)
	if speed > 0.05 and not sfx.is_empty():
		_step_in -= delta
		if _step_in <= 0.0:
			_step_in = STEP_EVERY
			AudioManager.play_at(sfx, _figure.global_position, 16.0)
	var camera := get_viewport().get_camera_3d()
	if camera and is_equal_approx(flat_axis_x, 1.0):
		_figure.watch(camera.global_position)
	if pace and _along >= travel.length() - 0.3:
		_time = duration
	var too_close := vanish_when_close > 0.0 and camera != null and camera.global_position.distance_to(_figure.global_position) < vanish_when_close
	if _time >= duration or too_close:
		set_physics_process(false)
		_figure.vanish(1.2)
		for line in end_vo:
			EventBus.vo_line_requested.emit("speaker.conductor", line)

func _keep_pace(delta: float) -> float:
	var player := get_tree().get_first_node_in_group("player") as Node3D
	if player == null:
		return 0.0
	var length := travel.length()
	var wanted := clampf((player.global_position - global_position).dot(travel) / length, _along, length)
	var before := _along
	_along = move_toward(_along, wanted, Tuning.PACE_MAX_MPS * delta)
	_figure.position = travel * (_along / length)
	return (_along - before) / delta
