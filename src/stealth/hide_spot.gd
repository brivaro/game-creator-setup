class_name HideSpot
extends Area3D
## Natural hiding alcove (stone walls, alley recesses, under-stair shadows).
## Marked by physical shadow/cover affordances, not neon floating boxes.

func _ready() -> void:
	collision_layer = 32
	collision_mask = 2
	monitoring = true
	monitorable = true
	body_entered.connect(_on_body_entered)
	body_exited.connect(_on_body_exited)

func _on_body_entered(body: Node3D) -> void:
	if body.is_in_group("player"):
		GameState.is_hidden = true
		EventBus.hide_state_changed.emit(true)

func _on_body_exited(body: Node3D) -> void:
	if body.is_in_group("player"):
		GameState.is_hidden = false
		EventBus.hide_state_changed.emit(false)
