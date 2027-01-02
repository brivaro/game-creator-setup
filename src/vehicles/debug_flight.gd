class_name DebugFlight
extends Vehicle
## Volar y atravesar paredes, solo para probar: se va a donde se mira. Inclinarse a los lados sube y baja, y correr acelera.

const SPEED_MPS: float = 9.0
const FAST_MPS: float = 38.0
const GROUND_M: float = 400.0

func drive(player: PlayerController, input: Vector2, delta: float) -> void:
	var view := player.camera_rig.camera.global_basis
	var dir := view * Vector3(input.x, 0.0, input.y) + Vector3.UP * Input.get_axis("lean_left", "lean_right")
	player.velocity = Vector3.ZERO
	player.global_position += dir.limit_length(1.0) * (FAST_MPS if Input.is_action_pressed("sprint") else SPEED_MPS) * delta

## Deja al jugador en el suelo que tenga debajo; si no hay, donde está.
func _left(player: PlayerController) -> void:
	if player == null:
		return
	var from := player.global_position + Vector3.UP * 0.5
	var hit := player.get_world_3d().direct_space_state.intersect_ray(PhysicsRayQueryParameters3D.create(from, from + Vector3.DOWN * GROUND_M, 1))
	if not hit.is_empty():
		player.teleport_to((hit["position"] as Vector3) + Vector3.UP * 0.05, rad_to_deg(player.look_yaw()))
