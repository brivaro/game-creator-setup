class_name ScatterField
extends Node3D
## Vegetación y piezas repetidas en MultiMesh por celdas (assets/world/scatter.json).
## Cada planta tiene varios niveles de detalle. El relevo lo hace el shader planta a planta; aquí solo se descartan celdas enteras.

const DATA_PATH: String = "res://assets/world/scatter.json"
const MODEL_PATH: String = "res://assets/world/models/%s.glb"
## Lo que se puede ralear sin que cambie el sitio.
const THIN: Array[String] = ["grass_a", "grass_b", "rice", "pebbles", "higanbana"]

var _thin: Array[MultiMesh] = []
var _ranged: Array[Dictionary] = []

func _ready() -> void:
	add_to_group("scatter")
	var data: Dictionary = (load(DATA_PATH) as JSON).data as Dictionary
	for item: Variant in data["models"] as Array:
		var model := item as Dictionary
		var floats := Marshalls.base64_to_raw(str(model["data"])).to_float32_array()
		for level: Variant in model["levels"] as Array:
			_build(level as Dictionary, floats, THIN.has(str(model["model"])))
	apply_quality()

func _build(level: Dictionary, floats: PackedFloat32Array, thin: bool) -> void:
	var mesh := WorldMaterials.mesh_of(MODEL_PATH % str(level["model"]))
	var parent := Node3D.new()
	parent.name = str(level["model"])
	add_child(parent)
	for item: Variant in level["cells"] as Array:
		var cell := item as Array
		var first := int(cell[0])
		var count := int(cell[1])
		var mm := MultiMesh.new()
		mm.transform_format = MultiMesh.TRANSFORM_3D
		mm.mesh = mesh
		mm.instance_count = count
		mm.buffer = floats.slice(first * 12, (first + count) * 12)
		var node := MultiMeshInstance3D.new()
		node.multimesh = mm
		node.physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF
		node.gi_mode = GeometryInstance3D.GI_MODE_DISABLED
		node.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		if str(level["shadow"]) == "only":
			node.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_SHADOWS_ONLY
		elif bool(level["shadow"]):
			node.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
		if level.has("lod"):
			var lod := level["lod"] as Array
			node.set_instance_shader_parameter(&"lod", Vector2(float(lod[0]) if float(lod[0]) > 0.0 else -100.0, float(lod[1])))
		parent.add_child(node)
		if thin:
			_thin.append(mm)
		_ranged.append({"node": node, "begin": float(level["begin"]), "end": float(level["end"])})

## Densidad de la hierba y alcance de las celdas según la calidad elegida.
func apply_quality() -> void:
	var quality := Graphics.level()
	for mm in _thin:
		mm.visible_instance_count = maxi(1, roundi(mm.instance_count * float(quality["density"])))
	for item in _ranged:
		var node := item["node"] as MultiMeshInstance3D
		node.visibility_range_begin = float(item["begin"])
		node.visibility_range_end = float(item["end"])
		node.visibility_range_end_margin = 2.0
