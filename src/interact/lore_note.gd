class_name LoreNote
extends Interactable
## Papel, libro o cartel que se abre a pantalla para leerlo.

@export var note_key: String = ""
@export var after_vo: PackedStringArray = PackedStringArray()

func _on_used(_player: Node3D) -> void:
	AudioManager.play_ui("paper")
	EventBus.note_opened.emit(note_key)
	for line in after_vo:
		EventBus.vo_line_requested.emit("speaker.protagonist", line)
