class_name VendingMachine
extends Interactable
## Coastal Japanese vending machine (fictional Shiokaze beverages).
## Requires the railway token from the timetable board to release the red stair key.

@export var gate_to_unlock: Node3D

func _ready() -> void:
	action_key = "ui.action.use_vending"
	one_shot = false
	super._ready()

func _on_interacted(_player: Node3D) -> void:
	if GameState.has_stair_key:
		return
	if not GameState.has_station_token:
		EventBus.vo_line_requested.emit("speaker.protagonist", "vo.ch2.vending_hint", 4.5)
		return
	GameState.has_stair_key = true
	one_shot = true
	_used = true
	set_focused(false)
	AudioManager.play_coin()
	EventBus.camera_shake_requested.emit(0.14)
	GameState.unlock_clue("vending_opened", "clue.vending_opened")
	EventBus.puzzle_progress_changed.emit("ch2_vending", 2, 2)
	EventBus.vo_line_requested.emit("speaker.protagonist", "vo.ch2.vending_solved", 4.8)
	if gate_to_unlock and gate_to_unlock.has_method("unlock"):
		gate_to_unlock.call("unlock")
