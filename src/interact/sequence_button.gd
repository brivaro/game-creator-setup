class_name SequenceButton
extends Interactable
## Campanilla que suena con su propia nota. El orden lo juzga su SequencePuzzle, que es su padre.

@export var index: int = 0

signal rung(button_index: int)

func _ready() -> void:
	swing = true
	super._ready()

func _process(_delta: float) -> void:
	# Brisa: el papelito nunca está del todo quieto.
	if _tween == null or not _tween.is_valid():
		var visual := get_node_or_null("Visual") as Node3D
		if visual:
			visual.rotation.z = sin(Time.get_ticks_msec() * 0.0013 + float(index) * 1.7) * 0.05

func _on_used(_player: Node3D) -> void:
	AudioManager.play_note(index, global_position)
	rung.emit(index)
