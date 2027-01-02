class_name FootstepDetector
extends RayCast3D
## Lee la superficie bajo los pies. Las colisiones del mundo se llaman col_<superficie>.

const SURFACES: Array[String] = ["asfalto", "adoquin", "grava_via", "madera_hueca", "metal_estacion", "agua_somera", "hierba", "tatami", "madera_vieja", "tierra"]

var current_surface: StringName = &"asfalto"

func _ready() -> void:
	enabled = true
	collide_with_areas = false
	collision_mask = 1
	target_position = Vector3(0.0, -1.35, 0.0)

func poll_surface() -> void:
	force_raycast_update()
	if not is_colliding():
		return
	var body := get_collider() as Node
	if body == null:
		return
	for surface in SURFACES:
		if String(body.name).begins_with("col_" + surface):
			current_surface = StringName(surface)
			return
