class_name TrainScenery
extends Node3D
## 100% STATIC extended 230m scenic coastal railway corridor for Chapter 1!
## Features:
## - Real weathered iron-steel rails resting on 240+ MultiMesh wooden sleepers (1 draw call!)
## - Sealed gravel ballast bed flush with the concrete seawall (ZERO water gap!)
## - Seaside steel mesh guardrail + wet tetrapod breakwater clusters
## - Landward meadow trees, coastal houses, utility poles & overhead catenary wires
## - Concrete tunnel portal at the far south origin so the train begins inside a real world

const GLB_TETRAPOD: PackedScene = preload("res://assets/models/modular_kit/coastal_tetrapod.glb")
const GLB_HOUSE: PackedScene = preload("res://assets/models/modular_kit/kawara_house_module.glb")

@export var z_min_world: float = 15.0   # meets Ch.2 platform south edge cleanly (ZERO overhang!)
@export var z_max_world: float = 236.0  # past Ch.1 train start (214.0)

func _ready() -> void:
	# Positioned at world origin so coordinates match ChapterBuilder cleanly
	position = Vector3.ZERO
	var pbr := PBRLibrary.new()
	var pole_mat := pbr.get_mat("concrete", Color(0.68, 0.67, 0.64), Vector3(0.5, 0.5, 0.5), 0.88, 0.0, 0.6, true)
	var bar_mat := pbr.make_smooth_steel(Color(0.46, 0.50, 0.54), 0.45, 0.62)
	var rail_mat := pbr.make_rail_steel()
	var wall_mat := pbr.get_mat("concrete", Color(0.84, 0.83, 0.80), Vector3(0.25, 0.25, 0.25), 0.86, 0.0, 0.7, true)
	var gravel_mat := pbr.get_mat("gravel", Color(0.82, 0.78, 0.72), Vector3(0.45, 0.45, 0.45), 0.94, 0.0, 1.0, true)
	var sleeper_mat := pbr.get_mat("dark_wood", Color(0.60, 0.52, 0.44), Vector3(0.6, 0.6, 0.6), 0.90, 0.0, 0.9, true)
	var grass_mat := pbr.get_mat("grass", Color(0.80, 0.94, 0.72), Vector3(0.14, 0.14, 0.14), 0.94, 0.0, 0.9, true)
	var leaf_mat := StandardMaterial3D.new()
	leaf_mat.albedo_color = Color(0.18, 0.36, 0.16)
	leaf_mat.roughness = 0.88
	var trunk_mat := pbr.get_mat("dark_wood", Color(0.62, 0.52, 0.42), Vector3(0.5, 0.5, 0.5), 0.90, 0.0, 0.8, true)
	var wire_mat := StandardMaterial3D.new()
	wire_mat.albedo_color = Color(0.10, 0.11, 0.12)
	wire_mat.roughness = 0.6

	var len_z: float = z_max_world - z_min_world
	var mid_z: float = (z_min_world + z_max_world) * 0.5

	# Wide continuous gravel ballast bed overlapping seawall & meadow (ZERO water sliver gap!)
	var rail_bed := _box(Vector3(0.0, -0.35, mid_z), Vector3(5.6, 0.46, len_z), gravel_mat)
	rail_bed.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF

	# Real weathered steel rails (dark oxidized gunmetal, NOT sky-blue!)
	for rx in [-0.72, 0.72]:
		var rail := _box(Vector3(rx, -0.07, mid_z), Vector3(0.11, 0.12, len_z), rail_mat)
		rail.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF

	# Continuous wooden sleepers (traviesas) along the ENTIRE 224m corridor in 1 MultiMesh draw call!
	var sl_box := BoxMesh.new()
	sl_box.size = Vector3(2.25, 0.08, 0.24)
	var mm_sl := MultiMesh.new()
	mm_sl.transform_format = MultiMesh.TRANSFORM_3D
	mm_sl.mesh = sl_box
	var sl_count: int = int(len_z / 0.90)
	mm_sl.instance_count = sl_count
	for i in sl_count:
		var sz: float = z_min_world + 0.5 + float(i) * 0.90
		mm_sl.set_instance_transform(i, Transform3D(Basis.IDENTITY, Vector3(0.0, -0.10, sz)))
	var mmi_sl := MultiMeshInstance3D.new()
	mmi_sl.name = "Ch1_SleepersMultiMesh"
	mmi_sl.multimesh = mm_sl
	mmi_sl.material_override = sleeper_mat
	mmi_sl.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(mmi_sl)

	# Continuous coastal embankment landward (-X) running all the way past the tunnel
	var meadow := _box(Vector3(-28.0, -0.52, mid_z), Vector3(52.0, 0.92, len_z + 30.0), grass_mat)
	meadow.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF

	# Continuous concrete seawall tucked tightly flush against rail_bed (+X) + open steel coastal railing
	var seawall := _box(Vector3(2.95, -0.55, mid_z), Vector3(1.5, 1.35, len_z), wall_mat)
	seawall.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	# Top concrete coping curb + twin slim brushed steel rails ending cleanly on a post at z_min_world
	var curb := _box(Vector3(3.32, 0.16, mid_z), Vector3(0.28, 0.14, len_z), wall_mat)
	curb.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	for ry in [0.56, 0.96]:
		var gr := _box(Vector3(3.32, ry, mid_z), Vector3(0.06, 0.06, len_z), bar_mat)
		gr.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	# Evenly spaced stanchion posts from exact z_min_world to z_max_world (ZERO floating rail ends!)
	var post_z: float = z_min_world + 0.05
	while post_z <= z_max_world:
		var gp := _box(Vector3(3.32, 0.56, post_z), Vector3(0.08, 0.88, 0.08), bar_mat)
		gp.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		post_z += 4.5
	var end_post := _box(Vector3(3.32, 0.56, z_max_world - 0.05), Vector3(0.08, 0.88, 0.08), bar_mat)
	end_post.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF

	# Static grounded poles, tetrapods, organic coastal trees & seaside houses across entire corridor
	var pole_step: float = 14.0
	var count: int = int(len_z / pole_step)
	var z_first: float = z_min_world + 6.0
	var z_last: float = z_first + float(count - 1) * pole_step
	var wire_len: float = z_last - z_first
	var wire_mid: float = (z_first + z_last) * 0.5

	# Overhead catenary & side power wires strictly spanning pole-to-pole (ZERO floating ends in sky!)
	var wire := _box(Vector3(0.0, 4.75, wire_mid), Vector3(0.03, 0.03, wire_len), wire_mat)
	wire.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	var side_wire := _box(Vector3(4.4, 4.75, wire_mid), Vector3(0.03, 0.03, wire_len), wire_mat)
	side_wire.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	# Cross-arms supporting the center catenary wire at the first & last poles
	for end_z in [z_first, z_last]:
		var span := _box(Vector3(2.2, 4.75, end_z), Vector3(4.4, 0.09, 0.09), bar_mat)
		span.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF

	for i in count:
		var z_pos: float = z_first + float(i) * pole_step
		add_child(_make_pole(pole_mat, bar_mat, Vector3(4.4, 2.5, z_pos)))
		add_child(_make_pole(pole_mat, bar_mat, Vector3(-4.4, 2.5, z_pos)))

		var tetra := GLB_TETRAPOD.instantiate() as Node3D
		tetra.position = Vector3(5.6 + float(i % 2) * 1.1, -0.82, z_pos + 2.0)
		tetra.rotation_degrees = Vector3(0.0, float(i) * 58.0, 0.0)
		tetra.scale = Vector3(1.18, 1.18, 1.18)
		_disable_shadows(tetra)
		add_child(tetra)

		var tree := _make_organic_tree(leaf_mat, trunk_mat, Vector3(-9.5 - float(i % 3) * 2.2, -0.25, z_pos - 1.5), 0.9 + float(i % 3) * 0.24)
		add_child(tree)

		# Scattered grounded coastal machiya houses along landward side during the long scenic ride
		if i % 3 == 1 and z_pos > 36.0 and z_pos < 210.0:
			var h := GLB_HOUSE.instantiate() as Node3D
			h.position = Vector3(-11.5, -0.08, z_pos + 3.0)
			h.rotation_degrees = Vector3(0.0, 90.0, 0.0)
			h.scale = Vector3(1.08, 1.08, 1.08)
			_disable_shadows(h)
			add_child(h)

	# Concrete tunnel portal framing the distant south origin (no void behind the train!)
	var dark_mat := StandardMaterial3D.new()
	dark_mat.albedo_color = Color(0.02, 0.03, 0.05)
	_box(Vector3(-2.6, 2.2, z_max_world), Vector3(1.8, 4.8, 2.4), wall_mat)
	_box(Vector3(2.6, 2.2, z_max_world), Vector3(1.8, 4.8, 2.4), wall_mat)
	_box(Vector3(0.0, 4.3, z_max_world), Vector3(7.0, 1.4, 2.6), wall_mat)
	_box(Vector3(0.0, 1.9, z_max_world + 1.2), Vector3(3.8, 3.8, 0.6), dark_mat)
	_box(Vector3(0.0, 2.4, z_max_world + 5.5), Vector3(16.0, 6.2, 9.0), grass_mat)

func _box(pos: Vector3, sz: Vector3, mat: Material) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	var b := BoxMesh.new()
	b.size = sz
	mi.mesh = b
	mi.material_override = mat
	mi.position = pos
	add_child(mi)
	return mi

func _make_organic_tree(leaf_mat: Material, trunk_mat: Material, pos: Vector3, sc: float) -> Node3D:
	var g := Node3D.new()
	g.position = pos
	g.scale = Vector3(sc, sc, sc)
	var trunk := MeshInstance3D.new()
	var tc := CylinderMesh.new()
	tc.top_radius = 0.24
	tc.bottom_radius = 0.36
	tc.height = 4.2
	tc.radial_segments = 8
	trunk.mesh = tc
	trunk.material_override = trunk_mat
	trunk.position = Vector3(0.0, 1.9, 0.0)
	trunk.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	g.add_child(trunk)
	for info in [[Vector3(0.0, 4.4, 0.0), 1.85], [Vector3(0.9, 3.8, 0.4), 1.35], [Vector3(-0.85, 3.9, -0.35), 1.4]]:
		var c := MeshInstance3D.new()
		var sp := SphereMesh.new()
		sp.radius = float(info[1])
		sp.height = float(info[1]) * 1.55
		sp.radial_segments = 9
		sp.rings = 5
		c.mesh = sp
		c.material_override = leaf_mat
		c.position = info[0] as Vector3
		c.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		g.add_child(c)
	return g

func _make_pole(pole_mat: Material, bar_mat: Material, pos: Vector3) -> Node3D:
	var grp := Node3D.new()
	grp.position = pos
	var p := MeshInstance3D.new()
	var c := CylinderMesh.new()
	c.top_radius = 0.11
	c.bottom_radius = 0.16
	c.height = 6.2
	c.radial_segments = 10
	p.mesh = c
	p.material_override = pole_mat
	p.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	grp.add_child(p)

	var cross := MeshInstance3D.new()
	var cb := BoxMesh.new()
	cb.size = Vector3(1.65, 0.11, 0.11)
	cross.mesh = cb
	cross.material_override = bar_mat
	cross.position = Vector3(0.0, 2.25, 0.0)
	cross.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	grp.add_child(cross)
	return grp

func _disable_shadows(node: Node3D) -> void:
	if node is GeometryInstance3D:
		(node as GeometryInstance3D).cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	for ch in node.find_children("*", "GeometryInstance3D", true, false):
		(ch as GeometryInstance3D).cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
