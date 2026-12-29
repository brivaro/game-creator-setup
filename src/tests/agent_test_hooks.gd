class_name AgentTestHooks
extends Node
## Ayudas deterministas para pruebas automáticas: saltar de capítulo y andar solo.

static func jump_to_chapter(chapter_index: int) -> void:
	EventBus.debug_waypoint_requested.emit(chapter_index)

static func walk_player_forward(tree: SceneTree, active: bool) -> void:
	var player := tree.get_first_node_in_group("player") as PlayerController
	if player:
		player.set_scripted_move(Vector2(0.0, -1.0) if active else Vector2.ZERO)
