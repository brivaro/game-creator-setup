class_name SequencePuzzle
extends Node3D
## Canción de las campanas: hay que hacerlas sonar en orden. Un fallo solo reinicia la canción.

## El orden sale de RunVariation: es la misma canción que suena por el teléfono y que cuenta el cuaderno.
var order: PackedInt32Array = PackedInt32Array()

@export var sets_flag: String = ""
@export var wrong_vo: String = ""
@export var solved_vo: PackedStringArray = PackedStringArray()

var _step: int = 0
var _fails: int = 0

func _ready() -> void:
	order = RunVariation.solution("song")
	for child in get_children():
		if child is SequenceButton:
			(child as SequenceButton).rung.connect(_on_rung)

func _on_rung(index: int) -> void:
	if GameState.has_flag(sets_flag):
		return
	if order[_step] == index:
		_step += 1
		if _step == order.size():
			AudioManager.play_at("unlock", global_position)
			AudioManager.play_ui("mus_solved")
			for line in solved_vo:
				EventBus.vo_line_requested.emit("speaker.protagonist", line)
			GameState.set_flag(sets_flag)
		return
	_step = 1 if order[0] == index else 0
	_fails += 1
	if _fails % 3 == 1:
		EventBus.vo_answer_requested.emit("speaker.protagonist", wrong_vo)
