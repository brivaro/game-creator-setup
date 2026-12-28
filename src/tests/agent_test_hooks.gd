class_name AgentTestHooks
extends Node
## Deterministic test helpers for automated playtest scripts (waypoint jump + scripted walk + reset).

static func jump_to_chapter(chapter_index: int) -> void:
	EventBus.debug_waypoint_requested.emit(chapter_index)

static func set_time_of_day(preset_id: String, instant: bool = true) -> void:
	EventBus.time_of_day_requested.emit(preset_id, instant)

static func walk_player_forward(tree: SceneTree, active: bool) -> void:
	var player := tree.get_first_node_in_group("player") as PlayerController
	if player:
		player.set_scripted_move(Vector2(0.0, -1.0) if active else Vector2.ZERO)

static func reset_run() -> void:
	GameState.reset_run()
	EventBus.debug_waypoint_requested.emit(1)
