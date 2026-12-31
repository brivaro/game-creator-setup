class_name ChalkBoard
extends Node3D
## Pizarra en la que alguien escribe cuando no la miras. Los hijos son los dibujos, en orden.

@export var wake_flag: String = ""
@export var vo_lines: PackedStringArray = PackedStringArray()

const NEAR_M: float = 11.0
const AWAY_SEC: float = 1.6

var _shown: int = 1
var _away: float = 0.0

func _ready() -> void:
	for i in get_child_count():
		(get_child(i) as Node3D).visible = i < _shown

func _process(delta: float) -> void:
	if _shown >= get_child_count() or not GameState.in_gameplay or not GameState.has_flag(wake_flag):
		return
	var camera := get_viewport().get_camera_3d()
	if camera == null or camera.global_position.distance_to(global_position) > NEAR_M:
		return
	if camera.is_position_in_frustum(global_position):
		_away = 0.0
		return
	_away += delta
	if _away > AWAY_SEC:
		_away = -4.0
		(get_child(_shown) as Node3D).visible = true
		AudioManager.play_at("chalk", global_position, 12.0)
		if _shown - 1 < vo_lines.size():
			_say_when_seen(vo_lines[_shown - 1])
		_shown += 1

func _say_when_seen(line: String) -> void:
	var heard := "heard_" + line
	if GameState.has_flag(heard):
		return
	while is_inside_tree():
		await get_tree().create_timer(0.3, false).timeout
		var camera := get_viewport().get_camera_3d()
		if camera and camera.is_position_in_frustum(global_position):
			GameState.set_flag(heard)
			EventBus.vo_line_requested.emit("speaker.protagonist", line)
			return
