class_name SeaGlints
extends Node3D
## Lo que se ve del tren del mar desde fuera: los cristales encendidos, que van con el vagón,
## y su reflejo, que va pegado al agua aunque la vía se hunda.

const WINDOWS: PackedScene = preload("res://assets/world/props/sea_windows.glb")
const GLINTS: PackedScene = preload("res://assets/world/props/sea_glints.glb")


static func dress(car: Node3D) -> void:
	var windows := WINDOWS.instantiate() as Node3D
	car.add_child(windows)
	WorldMaterials.apply(windows)
	var glints := SeaGlints.new()
	glints.add_child(GLINTS.instantiate())
	car.add_child(glints)
	WorldMaterials.apply(glints)


func _ready() -> void:
	top_level = true
	physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF
	_follow()


func _process(_delta: float) -> void:
	_follow()


func _follow() -> void:
	var car := get_parent() as Node3D
	var at := car.get_global_transform_interpolated()
	global_transform = Transform3D(Basis(Vector3.UP, at.basis.get_euler().y), Vector3(at.origin.x, Tuning.SEA_GLINT_HEIGHT_M, at.origin.z))
