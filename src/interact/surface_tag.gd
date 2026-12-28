class_name SurfaceTag
extends Area3D
## Marks floor zones with one of the 6 coastal Japanese footstep surfaces:
## asfalto, adoquin, grava_via, madera_hueca, metal_estacion, agua_somera.

@export_enum("asfalto", "adoquin", "grava_via", "madera_hueca", "metal_estacion", "agua_somera")
var surface_name: String = "asfalto"

@export var is_stairs: bool = false

func _ready() -> void:
	collision_layer = 8
	collision_mask = 0
	monitoring = false
	monitorable = true
