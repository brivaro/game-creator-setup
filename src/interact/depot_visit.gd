class_name DepotVisit
extends Area3D
## La primera vez que entras en el depósito mientras te sigue, el Revisor se acerca por el túnel: su luz y su
## silueta pasan por el cristal esmerilado. No entra: su camino va por el eje de la vía.

## Punto del eje del túnel frente al cristal.
@export var window_at: Vector3 = Vector3.ZERO

const DONE: String = "depot_visited"

func _ready() -> void:
	collision_layer = 0
	collision_mask = 2
	if not GameState.has_flag(DONE):
		body_entered.connect(_on_body_entered)

func _on_body_entered(body: Node3D) -> void:
	if not body is PlayerController or GameState.has_flag(DONE):
		return
	if not GameState.has_flag("tunnel_chase") or GameState.has_flag("tunnel_left"):
		return
	GameState.set_flag(DONE)
	await get_tree().create_timer(Tuning.DEPOT_VISIT_SEC, false).timeout
	get_tree().call_group("conductor", "notice", window_at)
