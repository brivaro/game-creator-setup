class_name SwitchPuzzle
extends Node3D
## Conjunto de SwitchLever que se resuelve al coincidir con la solución.

@export var solution: PackedInt32Array = PackedInt32Array()
## Si se indica, la solución sale de RunVariation y cambia entre partidas.
@export var variant_id: String = ""
@export var start: PackedInt32Array = PackedInt32Array()
@export var sets_flag: String = ""
@export var hide_on_solve: bool = false
@export var hint_vo: String = ""
@export var solved_vo: PackedStringArray = PackedStringArray()

var _levers: Array[SwitchLever] = []
var _hinted: bool = false

func _ready() -> void:
	if not variant_id.is_empty():
		solution = RunVariation.solution(variant_id)
	var solved := GameState.has_flag(sets_flag)
	for child in get_children():
		if child is SwitchLever:
			var lever := child as SwitchLever
			var index := _levers.size()
			_levers.append(lever)
			if solved:
				lever.set_state(solution[index])
			elif index < start.size():
				lever.set_state(start[index])
			lever.moved.connect(_check)
	if solved:
		_finish()

func _check() -> void:
	if not _hinted and not hint_vo.is_empty():
		_hinted = true
		EventBus.vo_line_requested.emit("speaker.protagonist", hint_vo)
	for i in _levers.size():
		if _levers[i].state != solution[i]:
			return
	AudioManager.play_at("unlock", global_position)
	AudioManager.play_ui("mus_solved")
	for line in solved_vo:
		EventBus.vo_line_requested.emit("speaker.protagonist", line)
	_finish()
	GameState.set_flag(sets_flag)

func _finish() -> void:
	for lever in _levers:
		lever.enabled = false
	if hide_on_solve:
		visible = false
