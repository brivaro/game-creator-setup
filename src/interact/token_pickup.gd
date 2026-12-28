class_name TokenPickup
extends Interactable
## Brass railway token tucked into the crossing timetable board (Chapter 2 puzzle start).

func _ready() -> void:
	action_key = "ui.action.take_coin"
	one_shot = true
	super._ready()

func _on_interacted(_player: Node3D) -> void:
	GameState.has_station_token = true
	AudioManager.play_coin()
	GameState.unlock_clue("coin_found", "clue.coin_found")
	EventBus.puzzle_progress_changed.emit("ch2_vending", 1, 2)
	if highlight_mesh:
		highlight_mesh.visible = false
