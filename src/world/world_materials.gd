class_name WorldMaterials
extends RefCounted
## Enlaza por nombre los materiales de los GLB generados con assets/materials/*.tres.
## La importación ya los enlaza; esto cubre los modelos cuyo .import no se haya reprocesado.

const DIR: String = "res://assets/materials/"

static var _cache: Dictionary = {}

static func apply(root: Node) -> void:
	if root is MeshInstance3D:
		_fix_mesh((root as MeshInstance3D).mesh)
	for node in root.find_children("*", "MeshInstance3D", true, false):
		var item := node as MeshInstance3D
		_fix_mesh(item.mesh)
		# Un cristal proyecta sombra opaca si no se le dice lo contrario: el sol debe atravesarlo.
		if String(item.name).begins_with("glass"):
			item.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		elif String(item.name).begins_with("shade_"):
			_cast_for_twin(item)

## «shade_x» es la sombra de «geometry_x» en una sola malla: la da ella y la visible deja de darla.
static func _cast_for_twin(shade: MeshInstance3D) -> void:
	shade.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_SHADOWS_ONLY
	var lit := shade.get_parent().get_node_or_null(String(shade.name).replace("shade_", "geometry_")) as MeshInstance3D
	if lit:
		lit.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF

static func _fix_mesh(mesh: Mesh) -> void:
	if mesh == null:
		return
	for i in mesh.get_surface_count():
		var current := mesh.surface_get_material(i)
		if current == null or current.resource_path.begins_with(DIR):
			continue
		var wanted := get_material(current.resource_name)
		if wanted:
			mesh.surface_set_material(i, wanted)

static func get_material(mat_name: String) -> Material:
	if not _cache.has(mat_name):
		var path := DIR + mat_name + ".tres"
		_cache[mat_name] = load(path) if ResourceLoader.exists(path) else null
	return _cache[mat_name] as Material

## Primera malla de una escena importada, con sus materiales enlazados.
static func mesh_of(scene_path: String) -> Mesh:
	var inst := (load(scene_path) as PackedScene).instantiate()
	apply(inst)
	var found: Mesh = null
	for node in inst.find_children("*", "MeshInstance3D", true, false):
		found = (node as MeshInstance3D).mesh
		break
	inst.free()
	return found
