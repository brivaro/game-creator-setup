class_name GazeStatue
extends Node3D
## Figura que solo se mueve cuando no la miras.
## "player": se gira hacia ti (espantapájaros). "objective": mira al siguiente farol (jizos del laberinto).

@export var mode: String = "player"
@export var wake_flag: String = ""
@export var group_id: String = ""

const CHECK_EVERY: float = 0.35
const MAX_DIST: float = 70.0

var _in: float = 0.0

func _process(delta: float) -> void:
	_in -= delta
	if _in > 0.0 or not GameState.in_gameplay or not GameState.has_flag(wake_flag):
		return
	_in = CHECK_EVERY + randf() * 0.2
	var camera := get_viewport().get_camera_3d()
	if camera == null or camera.global_position.distance_to(global_position) > MAX_DIST:
		return
	if camera.is_position_in_frustum(global_position + Vector3(0.0, 1.2, 0.0)):
		return
	var target := camera.global_position
	if mode == "objective":
		var found: Node3D = null
		for node in get_tree().get_nodes_in_group("stone_lanterns"):
			var lantern := node as StoneLantern
			if not lantern.is_lit() and (found == null or lantern.global_position.distance_to(global_position) < found.global_position.distance_to(global_position)):
				found = lantern
		if found == null:
			return
		target = found.global_position
	var dir := target - global_position
	rotation.y = atan2(dir.x, dir.z)
