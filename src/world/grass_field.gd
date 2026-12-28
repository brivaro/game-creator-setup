class_name GrassField
extends MultiMeshInstance3D
## Procedural instanced curved grass/rice blades with jittered grid placement
## and Voronoi-like clumping so nearby blades share height, lean, and tone.
## Follows docs/01 §1.3 (zero crossed billboard cards).

@export var area_size: Vector2 = Vector2(22.0, 26.0)
@export var blade_count: int = 1600
@export var blade_height_min: float = 0.45
@export var blade_height_max: float = 0.95
@export var clump_cell_size: float = 2.8
@export var seed_value: int = 42

const GRASS_SHADER: Shader = preload("res://assets/shaders/grass_blades.gdshader")

func _ready() -> void:
	cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	_build_field()

func _build_field() -> void:
	var rng := RandomNumberGenerator.new()
	rng.seed = seed_value

	var blade_mesh := _create_curved_blade_mesh()
	var mat := ShaderMaterial.new()
	mat.shader = GRASS_SHADER
	blade_mesh.surface_set_material(0, mat)

	var mm := MultiMesh.new()
	mm.transform_format = MultiMesh.TRANSFORM_3D
	mm.use_custom_data = true
	mm.instance_count = blade_count
	mm.mesh = blade_mesh

	var cols: int = maxi(1, int(sqrt(float(blade_count) * (area_size.x / maxf(area_size.y, 0.1)))))
	var rows: int = maxi(1, int(ceil(float(blade_count) / float(cols))))
	var cell_x: float = area_size.x / float(cols)
	var cell_z: float = area_size.y / float(rows)

	var placed: int = 0
	for r in rows:
		for c in cols:
			if placed >= blade_count:
				break
			var x: float = -area_size.x * 0.5 + (float(c) + rng.randf_range(0.12, 0.88)) * cell_x
			var z: float = -area_size.y * 0.5 + (float(r) + rng.randf_range(0.12, 0.88)) * cell_z
			# Voronoi-like clump key per macro cell
			var cx: int = int(floor(x / clump_cell_size))
			var cz: int = int(floor(z / clump_cell_size))
			var clump_h: float = fposmod(sin(float(cx) * 12.9898 + float(cz) * 78.233) * 43758.5453, 1.0)
			var h: float = lerpf(blade_height_min, blade_height_max, clump_h) * rng.randf_range(0.84, 1.16)
			var yaw: float = clump_h * TAU + rng.randf_range(-0.65, 0.65)
			var tilt: float = rng.randf_range(-0.18, 0.18)
			var basis := Basis.from_euler(Vector3(tilt, yaw, 0.0)).scaled(Vector3(1.0, h, 1.0))
			mm.set_instance_transform(placed, Transform3D(basis, Vector3(x, 0.0, z)))
			mm.set_instance_custom_data(placed, Color(clump_h, rng.randf(), 0.0, 1.0))
			placed += 1

	mm.visible_instance_count = placed
	multimesh = mm

func _create_curved_blade_mesh() -> ArrayMesh:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var segments: int = 4
	var base_w: float = 0.055
	for i in segments:
		var t0: float = float(i) / float(segments)
		var t1: float = float(i + 1) / float(segments)
		var w0: float = base_w * (1.0 - t0 * 0.92)
		var w1: float = base_w * (1.0 - t1 * 0.98)
		var z0: float = t0 * t0 * 0.16
		var z1: float = t1 * t1 * 0.16

		var p00 := Vector3(-w0, t0, z0)
		var p10 := Vector3(w0, t0, z0)
		var p01 := Vector3(-w1, t1, z1)
		var p11 := Vector3(w1, t1, z1)

		var n := Vector3(0.0, 0.25, 1.0).normalized()
		st.set_normal(n)
		st.add_vertex(p00)
		st.set_normal(n)
		st.add_vertex(p10)
		st.set_normal(n)
		st.add_vertex(p01)

		st.set_normal(n)
		st.add_vertex(p10)
		st.set_normal(n)
		st.add_vertex(p11)
		st.set_normal(n)
		st.add_vertex(p01)

	return st.commit()
