class_name CoastalBackdrop
extends Node3D
## 360-degree coastal terrain, headlands, forested mountain ridges, distant islands,
## grounded village terraces with deep stone foundation plinths (ZERO floating houses!),
## multi-tiered stylized tree silhouettes (NO traffic-cone mountains!), and coastal lighthouse.

const GLB_HOUSE: PackedScene = preload("res://assets/models/modular_kit/kawara_house_module.glb")
const GLB_CEDAR: PackedScene = preload("res://assets/models/modular_kit/cedar_tree_stylized.glb")

func build(pbr: PBRLibrary) -> void:
	var hill_mat := pbr.get_mat("grass", Color(0.70, 0.84, 0.66), Vector3(0.05, 0.05, 0.05), 0.94, 0.0, 0.85, true)
	var rock_mat := pbr.get_mat("sand", Color(0.60, 0.56, 0.50), Vector3(0.06, 0.06, 0.06), 0.92, 0.0, 1.0, true)
	var forest_mat := pbr.get_mat("forest", Color(0.44, 0.56, 0.42), Vector3(0.04, 0.04, 0.04), 0.95, 0.0, 0.9, true)
	var stone_mat := pbr.get_mat("cobble", Color(0.78, 0.76, 0.72), Vector3(0.35, 0.35, 0.35), 0.88, 0.0, 1.1, true)
	var white_mat := pbr.get_mat("concrete", Color(0.95, 0.94, 0.90), Vector3(0.25, 0.25, 0.25), 0.65, 0.05, 0.5, true)
	var red_mat := StandardMaterial3D.new()
	red_mat.albedo_color = Color(0.78, 0.20, 0.16)
	red_mat.roughness = 0.55

	# 1. Sweeping continuous landward coastal mountain range (-X side covering full Ch1->Ch5 corridor)
	_build_ridge_mesh("LandwardMountains", Vector3(-128.0, -2.5, -20.0), Vector2(180.0, 680.0), 42, 74, 42.0, 101, hill_mat, false)
	# Closer rolling foothill skirt right behind Ch1 coast, Ch2 rice terraces & Ch3 village
	_build_ridge_mesh("FoothillSkirt", Vector3(-56.0, -1.2, -10.0), Vector2(58.0, 520.0), 22, 56, 14.0, 202, hill_mat, true)

	# 2. Northern headland behind Ch5 + lighthouse
	_build_ridge_mesh("NorthHeadland", Vector3(28.0, -2.5, -285.0), Vector2(290.0, 120.0), 36, 20, 32.0, 303, forest_mat, false)
	_build_lighthouse(Vector3(105.0, 11.5, -262.0), white_mat, red_mat)

	# 3. Southern coastal headland framing behind the Ch1 tunnel origin (z=236 -> mountain at z=290!)
	_build_ridge_mesh("SouthHeadland", Vector3(-18.0, -2.5, 290.0), Vector2(280.0, 120.0), 32, 18, 30.0, 404, forest_mat, false)

	# 4. Distant bay islands across +X sea horizon
	_build_ridge_mesh("BayIsland_A", Vector3(245.0, -2.8, -58.0), Vector2(95.0, 125.0), 18, 20, 24.0, 505, rock_mat, false)
	_build_ridge_mesh("BayIsland_B", Vector3(225.0, -2.8, -172.0), Vector2(115.0, 95.0), 18, 18, 30.0, 606, forest_mat, false)
	_build_ridge_mesh("BayIsland_C", Vector3(238.0, -2.8, 52.0), Vector2(85.0, 100.0), 16, 18, 18.0, 707, forest_mat, false)

	# 5. Real multi-tiered stylized rounded forest canopy clusters (NO giant cones!)
	_build_distant_tree_canopy(Color(0.16, 0.30, 0.16), Color(0.24, 0.20, 0.14))

	# 6. Grounded coastal village houses seated on deep stone retaining plinths (ZERO floating!)
	var village_root := Node3D.new()
	village_root.name = "DistantVillage"
	add_child(village_root)
	var village_spots: Array[Array] = [
		[-30.0, -22.0, 90.0],
		[-32.5, -31.0, 82.0],
		[-30.5, -48.0, 95.0],
		[-34.0, -61.0, 88.0],
		[-28.5, -75.0, 92.0],
		[-33.0, -88.0, 86.0],
		[-26.5, 8.0, 94.0],
		[-31.0, -5.0, 84.0],
	]
	for i in village_spots.size():
		var vx: float = float(village_spots[i][0])
		var vz: float = float(village_spots[i][1])
		var vy: float = sample_foothill_height(vx, vz)
		# Deep stone retaining foundation sunk 6m below house so it NEVER floats on any angle!
		var plinth := MeshInstance3D.new()
		plinth.name = "HousePlinth_%d" % i
		var pb := BoxMesh.new()
		pb.size = Vector3(6.8, 6.4, 6.8)
		plinth.mesh = pb
		plinth.material_override = stone_mat
		plinth.position = Vector3(vx, vy - 2.95, vz)
		plinth.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		village_root.add_child(plinth)

		var h := GLB_HOUSE.instantiate() as Node3D
		h.name = "SlopeHouse_%d" % i
		h.position = Vector3(vx, vy + 0.22, vz)
		h.rotation_degrees = Vector3(0.0, float(village_spots[i][2]), 0.0)
		h.scale = Vector3(1.12, 1.12, 1.12)
		_disable_shadows(h)
		village_root.add_child(h)

	# 7. Distant harbor buoys
	var buoy_red := StandardMaterial3D.new()
	buoy_red.albedo_color = Color(0.86, 0.22, 0.18)
	buoy_red.emission_enabled = true
	buoy_red.emission = Color(1.0, 0.28, 0.18)
	buoy_red.emission_energy_multiplier = 1.6
	for b_pos in [
		Vector3(24.0, -0.55, -214.0),
		Vector3(46.0, -0.55, -192.0),
		Vector3(38.0, -0.55, -42.0),
	]:
		var b := MeshInstance3D.new()
		var cyl := CylinderMesh.new()
		cyl.top_radius = 0.28
		cyl.bottom_radius = 0.42
		cyl.height = 1.25
		b.mesh = cyl
		b.material_override = buoy_red
		b.position = b_pos
		b.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		add_child(b)

func sample_foothill_height(world_x: float, world_z: float) -> float:
	var center := Vector3(-56.0, -1.2, -10.0)
	var size := Vector2(58.0, 520.0)
	var peak_h: float = 14.0
	var px: float = world_x - center.x
	var pz: float = world_z - center.z
	var tx: float = clampf(px / size.x + 0.5, 0.0, 1.0)
	var tz: float = clampf(pz / size.y + 0.5, 0.0, 1.0)
	var edge_z: float = sin(tz * PI)
	var edge_x: float = clampf(pow(maxf(1.0 - tx, 0.0), 0.78) * sin(clampf(tx * 1.15, 0.0, 1.0) * PI), 0.0, 1.0)
	var f1: float = sin(px * 0.041 + 202.0) * cos(pz * 0.029 - 202.0 * 0.4)
	var f2: float = sin(px * 0.092 - pz * 0.061 + 202.0 * 1.7) * 0.45
	var f3: float = cos(px * 0.19 + pz * 0.15 + 202.0 * 0.9) * 0.18
	var noise: float = clampf(0.55 + (f1 + f2 + f3) * 0.34, 0.12, 1.25)
	return center.y + peak_h * edge_x * edge_z * noise

func _build_ridge_mesh(
	node_name: String,
	center: Vector3,
	size: Vector2,
	sub_x: int,
	sub_z: int,
	peak_h: float,
	seed_val: int,
	mat: Material,
	slope_west: bool
) -> void:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)

	var verts: Array[Vector3] = []
	var uvs: Array[Vector2] = []
	for iz in (sub_z + 1):
		var tz: float = float(iz) / float(sub_z)
		var pz: float = (tz - 0.5) * size.y
		var edge_z: float = sin(tz * PI)
		for ix in (sub_x + 1):
			var tx: float = float(ix) / float(sub_x)
			var px: float = (tx - 0.5) * size.x
			var edge_x: float = pow(maxf(sin(tx * PI), 0.0), 0.72)
			if slope_west:
				edge_x = clampf(pow(maxf(1.0 - tx, 0.0), 0.78) * sin(clampf(tx * 1.15, 0.0, 1.0) * PI), 0.0, 1.0)
			var f1: float = sin(px * 0.041 + float(seed_val)) * cos(pz * 0.029 - float(seed_val) * 0.4)
			var f2: float = sin(px * 0.092 - pz * 0.061 + float(seed_val) * 1.7) * 0.45
			var f3: float = cos(px * 0.19 + pz * 0.15 + float(seed_val) * 0.9) * 0.18
			var noise: float = clampf(0.55 + (f1 + f2 + f3) * 0.34, 0.12, 1.25)
			var py: float = peak_h * edge_x * edge_z * noise
			verts.append(Vector3(px, py, pz))
			uvs.append(Vector2(tx * 6.0, tz * 6.0))

	var stride: int = sub_x + 1
	for iz in sub_z:
		for ix in sub_x:
			var i0: int = iz * stride + ix
			var i1: int = i0 + 1
			var i2: int = i0 + stride
			var i3: int = i2 + 1
			st.set_uv(uvs[i0]); st.add_vertex(verts[i0])
			st.set_uv(uvs[i1]); st.add_vertex(verts[i1])
			st.set_uv(uvs[i2]); st.add_vertex(verts[i2])
			st.set_uv(uvs[i1]); st.add_vertex(verts[i1])
			st.set_uv(uvs[i3]); st.add_vertex(verts[i3])
			st.set_uv(uvs[i2]); st.add_vertex(verts[i2])

	st.generate_normals()
	var mi := MeshInstance3D.new()
	mi.name = node_name
	mi.mesh = st.commit()
	mi.material_override = mat
	mi.position = center
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(mi)

func _build_lighthouse(pos: Vector3, white_mat: Material, red_mat: Material) -> void:
	var lh := Node3D.new()
	lh.name = "CoastalLighthouse"
	lh.position = pos
	var tower := MeshInstance3D.new()
	var tc := CylinderMesh.new()
	tc.top_radius = 1.6
	tc.bottom_radius = 2.8
	tc.height = 16.0
	tower.mesh = tc
	tower.material_override = white_mat
	tower.position = Vector3(0.0, 8.0, 0.0)
	tower.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	lh.add_child(tower)

	var cap := MeshInstance3D.new()
	var cc := CylinderMesh.new()
	cc.top_radius = 0.2
	cc.bottom_radius = 1.9
	cc.height = 2.4
	cap.mesh = cc
	cap.material_override = red_mat
	cap.position = Vector3(0.0, 18.2, 0.0)
	cap.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	lh.add_child(cap)

	var beacon_mat := StandardMaterial3D.new()
	beacon_mat.albedo_color = Color(1.0, 0.92, 0.65)
	beacon_mat.emission_enabled = true
	beacon_mat.emission = Color(1.0, 0.85, 0.45)
	beacon_mat.emission_energy_multiplier = 4.2
	var lamp := MeshInstance3D.new()
	var ls := SphereMesh.new()
	ls.radius = 1.25
	ls.height = 2.2
	lamp.mesh = ls
	lamp.material_override = beacon_mat
	lamp.position = Vector3(0.0, 16.5, 0.0)
	lamp.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	lh.add_child(lamp)
	add_child(lh)

func _build_distant_tree_canopy(leaf_color: Color, trunk_color: Color) -> void:
	# Organic stylized layered broad-leaf / coastal pine crowns (ZERO ugly grey traffic cones!)
	var leaf_mat := StandardMaterial3D.new()
	leaf_mat.albedo_color = leaf_color
	leaf_mat.roughness = 0.88
	var trunk_mat := StandardMaterial3D.new()
	trunk_mat.albedo_color = trunk_color
	trunk_mat.roughness = 0.92

	var crown_mesh := SphereMesh.new()
	crown_mesh.radius = 2.9
	crown_mesh.height = 4.4
	crown_mesh.radial_segments = 9
	crown_mesh.rings = 5

	var trunk_mesh := CylinderMesh.new()
	trunk_mesh.top_radius = 0.34
	trunk_mesh.bottom_radius = 0.52
	trunk_mesh.height = 7.5
	trunk_mesh.radial_segments = 6

	var total_trees: int = 135
	var mm_crown := MultiMesh.new()
	mm_crown.transform_format = MultiMesh.TRANSFORM_3D
	mm_crown.mesh = crown_mesh
	mm_crown.instance_count = total_trees * 2

	var mm_trunk := MultiMesh.new()
	mm_trunk.transform_format = MultiMesh.TRANSFORM_3D
	mm_trunk.mesh = trunk_mesh
	mm_trunk.instance_count = total_trees

	var rng := RandomNumberGenerator.new()
	rng.seed = 4242
	for i in total_trees:
		var px: float
		var pz: float
		var py: float
		if i < 95:
			px = rng.randf_range(-80.0, -28.0)
			pz = rng.randf_range(-215.0, 225.0)
			py = sample_foothill_height(px, pz) - 1.2
		elif i < 118:
			px = rng.randf_range(-35.0, 108.0)
			pz = rng.randf_range(-268.0, -242.0)
			py = rng.randf_range(3.5, 11.0)
		else:
			px = rng.randf_range(-52.0, 38.0)
			pz = rng.randf_range(246.0, 282.0)
			py = rng.randf_range(3.0, 10.0)
		var sc: float = rng.randf_range(0.85, 1.48)
		var yaw: float = rng.randf_range(0.0, TAU)
		# Trunk sunk deep into terrain so zero floating trees
		var tb := Basis.IDENTITY.scaled(Vector3(sc, sc, sc)).rotated(Vector3.UP, yaw)
		mm_trunk.set_instance_transform(i, Transform3D(tb, Vector3(px, py + 2.1 * sc, pz)))
		# Lower wide foliage cluster + upper offset cluster for natural silhouette
		var c1 := Basis.IDENTITY.scaled(Vector3(sc * 1.15, sc * 0.92, sc * 1.15)).rotated(Vector3.UP, yaw)
		mm_crown.set_instance_transform(i * 2, Transform3D(c1, Vector3(px, py + 5.2 * sc, pz)))
		var c2 := Basis.IDENTITY.scaled(Vector3(sc * 0.85, sc * 0.88, sc * 0.85)).rotated(Vector3.UP, yaw + 1.1)
		mm_crown.set_instance_transform(i * 2 + 1, Transform3D(c2, Vector3(px + rng.randf_range(-0.9, 0.9) * sc, py + 7.2 * sc, pz + rng.randf_range(-0.9, 0.9) * sc)))

	var mmi_c := MultiMeshInstance3D.new()
	mmi_c.name = "DistantForestCrowns"
	mmi_c.multimesh = mm_crown
	mmi_c.material_override = leaf_mat
	mmi_c.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(mmi_c)

	var mmi_t := MultiMeshInstance3D.new()
	mmi_t.name = "DistantForestTrunks"
	mmi_t.multimesh = mm_trunk
	mmi_t.material_override = trunk_mat
	mmi_t.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(mmi_t)

func _disable_shadows(node: Node3D) -> void:
	if node is GeometryInstance3D:
		(node as GeometryInstance3D).cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	for c in node.find_children("*", "GeometryInstance3D", true, false):
		(c as GeometryInstance3D).cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
