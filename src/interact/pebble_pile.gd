class_name PebblePile
extends Interactable
## Montón de piedras: llena el bolsillo. La primera vez enseña a lanzarlas.

func can_interact() -> bool:
	return GameState.pebbles < Tuning.pebble_max and super.can_interact()

func _on_used(_player: Node3D) -> void:
	GameState.pebbles = Tuning.pebble_max
	EventBus.tools_changed.emit()
	AudioManager.play_at("pebble_hit", global_position)
	EventBus.hint_requested.emit("ui.hint.pebble", "throw_pebble", 7.0)
