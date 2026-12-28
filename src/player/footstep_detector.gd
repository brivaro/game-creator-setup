class_name FootstepDetector
extends RayCast3D
## Detects surface material and stair state directly beneath the player capsule.

var current_surface: StringName = &"asfalto"
var on_stairs: bool = false

func _ready() -> void:
	enabled = true
	collide_with_areas = true
	collide_with_bodies = true
	collision_mask = 9 # layer 1 (world) + layer 4 (surface)
	target_position = Vector3(0.0, -1.35, 0.0)

func poll_surface() -> void:
	force_raycast_update()
	on_stairs = false
	if not is_colliding():
		return
	var col: Object = get_collider()
	if col is SurfaceTag:
		var tag := col as SurfaceTag
		current_surface = StringName(tag.surface_name)
		on_stairs = tag.is_stairs
	elif col is Node and (col as Node).has_meta("surface_type"):
		current_surface = StringName(str((col as Node).get_meta("surface_type")))
		on_stairs = bool((col as Node).get_meta("is_stairs", false))
