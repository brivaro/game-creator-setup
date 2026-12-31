extends Node3D
## Vegetación y piezas repetidas en MultiMesh por celdas (assets/world/scatter.json).
## Los árboles lejanos relevan a los cercanos con un fundido; la hierba encoge en su shader.

const DATA_PATH: String = "res://assets/world/scatter.json"
const MODEL_PATH: String = "res://assets/world/models/%s.glb"
const FADE_M: float = 14.0

func _ready() -> void:
	var data: Dictionary = (load(DATA_PATH) as JSON).data as Dictionary
	for item: Variant in data["models"] as Array:
		var model := item as Dictionary
		var floats := Marshalls.base64_to_raw(str(model["data"])).to_float32_array()
		var has_far := model.has("far")
		_build(str(model["model"]), model["range"] as Array, floats, model["cells"] as Array, bool(model["shadow"]), 0.0 if has_far else float(model["radius"]))
		if has_far:
			_build(str(model["far"]), model["far_range"] as Array, floats, model["cells"] as Array, false, 0.0)

func _build(model_name: String, view_range: Array, floats: PackedFloat32Array, cells: Array, shadow: bool, cell_radius: float) -> void:
	var mesh := WorldMaterials.mesh_of(MODEL_PATH % model_name)
	var parent := Node3D.new()
	parent.name = model_name
	add_child(parent)
	for item: Variant in cells:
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
		node.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON if shadow else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		# El relevo entra durante la salida de la copa cercana.
		node.visibility_range_begin = maxf(0.0, float(view_range[0]) - FADE_M)
		node.visibility_range_begin_margin = FADE_M if float(view_range[0]) > 0.0 else 0.0
		# El alcance se mide al centro de la celda: sin relevo lejano se le suma su radio.
		node.visibility_range_end = float(view_range[1]) + cell_radius
		node.visibility_range_end_margin = FADE_M
		node.visibility_range_fade_mode = GeometryInstance3D.VISIBILITY_RANGE_FADE_SELF
		parent.add_child(node)
