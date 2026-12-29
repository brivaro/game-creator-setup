class_name MenuDiorama
extends Node3D
## Live sunlit 3D turquoise coastal cove diorama for the Main Menu.
## Fixes ALL floating geometry: stone terrace foundation beneath kawara house sunk into islet,
## height-sampled grass blades hugging the curved mound, clean rounded shoreline,
## unobstructed red-and-white lighthouse, tapered fishing boat, and passing Shiokaze train.

const WATER_SHADER: Shader = preload("res://assets/shaders/water_caustics.gdshader")
const SKY_SHADER: Shader = preload("res://assets/shaders/sky_stylized.gdshader")
const GRASS_SHADER: Shader = preload("res://assets/shaders/grass_blades.gdshader")

const GLB_TORII: PackedScene = preload("res://assets/models/modular_kit/torii_gate.glb")
const GLB_HOUSE: PackedScene = preload("res://assets/models/modular_kit/kawara_house_module.glb")
const GLB_CEDAR: PackedScene = preload("res://assets/models/modular_kit/cedar_tree_stylized.glb")
const GLB_TETRAPOD: PackedScene = preload("res://assets/models/modular_kit/coastal_tetrapod.glb")
const GLB_TORO: PackedScene = preload("res://assets/models/modular_kit/stone_lantern_toro.glb")
const GLB_HIGANBANA: PackedScene = preload("res://assets/models/modular_kit/higanbana_cluster.glb")

const ISLET_CENTER := Vector3(14.5, -0.95, -4.5)
const ISLET_SIZE := Vector2(26.0, 22.0)
const ISLET_PEAK := 5.4

var _camera: Camera3D
var _boat: Node3D
var _train: Node3D
var _t: float = 0.0
var _base_cam_pos := Vector3(-11.0, 5.4, 21.5)
var _look_target := Vector3(11.5, 2.8, -16.0)

func _ready() -> void:
	var pbr := PBRLibrary.new()
	_build_environment()
	_build_ocean_and_shoal(pbr)
	_build_cove_terrain(pbr)
	_build_landmarks(pbr)
	_build_particles()

	_camera = Camera3D.new()
	_camera.name = "MenuCamera"
	_camera.fov = 46.0
	_camera.far = 650.0
	_camera.position = _base_cam_pos
	_camera.current = true
	add_child(_camera)
	_camera.look_at(_look_target, Vector3.UP)

func _process(delta: float) -> void:
	_t += delta
	var vp := get_viewport()
	var m_norm := Vector2.ZERO
	if vp:
		var sz := vp.get_visible_rect().size
		if sz.x > 1.0 and sz.y > 1.0:
			m_norm = (vp.get_mouse_position() / sz) - Vector2(0.5, 0.5)
	if _camera:
		var drift := Vector3(
			sin(_t * 0.22) * 1.25 + m_norm.x * 1.65,
			sin(_t * 0.31) * 0.32 - m_norm.y * 0.65,
			cos(_t * 0.18) * 0.9
		)
		_camera.position = _base_cam_pos + drift
		_camera.look_at(_look_target + Vector3(m_norm.x * 1.5, -m_norm.y * 0.8, 0.0), Vector3.UP)

	if _boat:
		_boat.position.y = -0.28 + sin(_t * 1.65) * 0.12
		_boat.rotation.z = sin(_t * 1.35) * 0.05
		_boat.rotation.x = cos(_t * 1.1) * 0.028

	if _train:
		_train.position.x = fmod(_t * 7.8 + 26.0, 118.0) - 52.0

func _sample_islet_y(world_x: float, world_z: float) -> float:
	var px := world_x - ISLET_CENTER.x
	var pz := world_z - ISLET_CENTER.z
	var tx := clampf(px / ISLET_SIZE.x + 0.5, 0.0, 1.0)
	var tz := clampf(pz / ISLET_SIZE.y + 0.5, 0.0, 1.0)
	var falloff := pow(maxf(sin(tx * PI) * sin(tz * PI), 0.0), 0.65)
	var n := 0.72 + 0.28 * sin(px * 0.14 + 11.0) * cos(pz * 0.12 - 11.0 * 0.5) + 0.14 * sin(px * 0.31 - pz * 0.24)
	return ISLET_CENTER.y + ISLET_PEAK * falloff * clampf(n, 0.25, 1.3)

func _build_environment() -> void:
	var sky_mat := ShaderMaterial.new()
	sky_mat.shader = SKY_SHADER
	sky_mat.set_shader_parameter("top_color", Color(0.03, 0.30, 0.88))
	sky_mat.set_shader_parameter("horizon_color", Color(0.46, 0.88, 1.0))
	sky_mat.set_shader_parameter("cloud_color", Color(1.0, 0.99, 0.97))
	sky_mat.set_shader_parameter("cloud_coverage", 0.42)
	sky_mat.set_shader_parameter("star_intensity", 0.0)
	sky_mat.set_shader_parameter("sun_dir", Vector3(0.45, 0.54, -0.71).normalized())

	var sky := Sky.new()
	sky.sky_material = sky_mat

	var env := Environment.new()
	env.background_mode = Environment.BG_SKY
	env.sky = sky
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = Color(0.42, 0.72, 0.95)
	env.ambient_light_energy = 0.56
	env.tonemap_mode = Environment.TONE_MAPPER_AGX
	env.tonemap_exposure = 1.08
	env.adjustment_enabled = true
	env.adjustment_saturation = 1.18
	env.adjustment_contrast = 1.06
	env.ssao_enabled = true
	env.glow_enabled = true
	env.glow_intensity = 0.32
	env.glow_bloom = 0.10
	env.glow_hdr_threshold = 1.25
	env.fog_enabled = true
	env.fog_light_color = Color(0.54, 0.86, 0.99)
	env.fog_density = 0.0012
	env.fog_sky_affect = 0.06

	var we := WorldEnvironment.new()
	we.environment = env
	add_child(we)

	var sun := DirectionalLight3D.new()
	sun.rotation_degrees = Vector3(-40.0, -138.0, 0.0)
	sun.light_color = Color(1.0, 0.96, 0.86)
	sun.light_energy = 2.45
	sun.shadow_enabled = true
	add_child(sun)

func _build_ocean_and_shoal(pbr: PBRLibrary) -> void:
	var sand_mat := pbr.get_mat("sand", Color(1.0, 0.94, 0.76), Vector3(0.08, 0.08, 0.08), 0.92, 0.0, 0.65, true)
	var bed := _add_box("LagoonSandbed", Vector3(20.0, -1.75, -35.0), Vector3(420.0, 0.6, 360.0), sand_mat)
	bed.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	var shoal := MeshInstance3D.new()
	var sc := CylinderMesh.new()
	sc.top_radius = 12.5
	sc.bottom_radius = 24.0
	sc.height = 1.25
	shoal.mesh = sc
	shoal.material_override = sand_mat
	shoal.position = Vector3(14.0, -1.25, -4.5)
	shoal.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(shoal)

	var water_mat := ShaderMaterial.new()
	water_mat.shader = WATER_SHADER
	water_mat.set_shader_parameter("shallow_color", Color(0.04, 0.86, 0.82))
	water_mat.set_shader_parameter("deep_color", Color(0.01, 0.24, 0.62))
	water_mat.set_shader_parameter("foam_color", Color(0.97, 0.99, 1.0))
	water_mat.set_shader_parameter("caustics_strength", 1.05)
	water_mat.set_shader_parameter("absorption_depth", 3.2)
	water_mat.set_shader_parameter("foam_distance", 0.95)
	water_mat.set_shader_parameter("wave_speed", 0.44)

	var plane := PlaneMesh.new()
	plane.size = Vector2(560.0, 520.0)
	plane.subdivide_width = 80
	plane.subdivide_depth = 80
	var water := MeshInstance3D.new()
	water.name = "TurquoiseLagoon"
	water.mesh = plane
	water.material_override = water_mat
	water.position = Vector3(20.0, -0.45, -75.0)
	water.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(water)

func _build_cove_terrain(pbr: PBRLibrary) -> void:
	var grass_mat := pbr.get_mat("grass", Color(0.68, 0.94, 0.56), Vector3(0.09, 0.09, 0.09), 0.92, 0.0, 1.0, true)
	var rock_mat := pbr.get_mat("sand", Color(0.66, 0.60, 0.52), Vector3(0.14, 0.14, 0.14), 0.90, 0.0, 1.2, true)
	var forest_mat := pbr.get_mat("forest", Color(0.46, 0.72, 0.44), Vector3(0.05, 0.05, 0.05), 0.94, 0.0, 1.0, true)

	_build_island("HeroIslet", ISLET_CENTER, ISLET_SIZE, 28, 28, ISLET_PEAK, 11, grass_mat)
	for ri in 12:
		var ang := float(ri) * (TAU / 12.0) + 0.15
		var rad_x := 11.4 + sin(float(ri) * 2.3) * 1.4
		var rad_z := 9.2 + cos(float(ri) * 1.9) * 1.2
		var b := MeshInstance3D.new()
		var sp := SphereMesh.new()
		sp.radial_segments = 8
		sp.rings = 5
		sp.radius = 1.6 + float(ri % 3) * 0.65
		sp.height = 1.9 + float(ri % 2) * 0.8
		b.mesh = sp
		b.material_override = rock_mat
		b.position = Vector3(ISLET_CENTER.x + cos(ang) * rad_x, -0.25 + float(ri % 2) * 0.22, ISLET_CENTER.z + sin(ang) * rad_z)
		b.scale = Vector3(1.35, 0.72, 1.1)
		b.rotation_degrees = Vector3(float(ri) * 11.0, float(ri) * 43.0, float(ri) * 7.0)
		b.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		add_child(b)

	_build_island("MidHeadland", Vector3(44.0, -1.6, -54.0), Vector2(72.0, 44.0), 28, 20, 17.0, 22, forest_mat)
	_build_island("FarIslandRidge", Vector3(18.0, -2.2, -138.0), Vector2(185.0, 76.0), 34, 18, 35.0, 33, forest_mat)
	_build_island("LeftCrag", Vector3(-68.0, -2.0, -112.0), Vector2(85.0, 62.0), 20, 18, 24.0, 44, rock_mat)

	# Height-sampled grass hugging the exact curved surface of HeroIslet (ZERO floating grass!)
	_build_grounded_islet_grass()

func _build_grounded_islet_grass() -> void:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var w: float = 0.045
	var h: float = 0.56
	st.set_uv(Vector2(0.0, 0.0)); st.add_vertex(Vector3(-w, 0.0, 0.0))
	st.set_uv(Vector2(1.0, 0.0)); st.add_vertex(Vector3(w, 0.0, 0.0))
	st.set_uv(Vector2(0.5, 1.0)); st.add_vertex(Vector3(0.0, h, 0.06))
	st.generate_normals()
	var blade := st.commit()
	var gm := ShaderMaterial.new()
	gm.shader = GRASS_SHADER
	blade.surface_set_material(0, gm)

	var mm := MultiMesh.new()
	mm.transform_format = MultiMesh.TRANSFORM_3D
	mm.mesh = blade
	var count: int = 750
	mm.instance_count = count
	var rng := RandomNumberGenerator.new()
	rng.seed = 9090
	var idx: int = 0
	for _i in count * 2:
		if idx >= count:
			break
		var px := ISLET_CENTER.x + rng.randf_range(-8.8, 8.8)
		var pz := ISLET_CENTER.z + rng.randf_range(-7.2, 7.2)
		var py := _sample_islet_y(px, pz)
		if py < 0.35:
			continue
		var sc := rng.randf_range(0.75, 1.35)
		var b := Basis.IDENTITY.scaled(Vector3(sc, sc, sc)).rotated(Vector3.UP, rng.randf_range(0.0, TAU))
		mm.set_instance_transform(idx, Transform3D(b, Vector3(px, py - 0.08, pz)))
		idx += 1
	mm.visible_instance_count = idx

	var mmi := MultiMeshInstance3D.new()
	mmi.name = "GroundedIsletGrass"
	mmi.multimesh = mm
	mmi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(mmi)

func _build_landmarks(pbr: PBRLibrary) -> void:
	var white_mat := pbr.get_mat("concrete", Color(0.99, 0.98, 0.96), Vector3(0.25, 0.25, 0.25), 0.56, 0.06, 0.7, true)
	var stone_mat := pbr.get_mat("cobble", Color(0.84, 0.80, 0.76), Vector3(0.45, 0.45, 0.45), 0.88, 0.0, 1.1, true)
	var red_mat := StandardMaterial3D.new()
	red_mat.albedo_color = Color(0.86, 0.20, 0.14)
	red_mat.roughness = 0.44
	var wood_mat := pbr.get_mat("wood", Color(0.76, 0.56, 0.36), Vector3(0.5, 0.5, 0.5), 0.78, 0.0, 1.0, true)
	var glow_warm := _simple_mat(Color(1.0, 0.92, 0.68), 0.2, 0.0, Color(1.0, 0.80, 0.42), 2.4)

	# Bermellon Torii standing firmly in shallow turquoise lagoon water
	_spawn_glb(GLB_TORII, "MenuTorii", Vector3(-0.3, -0.58, 4.2), Vector3(0.0, -28.0, 0.0), Vector3(1.26, 1.26, 1.26))
	var toro_y := _sample_islet_y(6.8, 3.4) - 0.15
	_spawn_glb(GLB_TORO, "MenuToroA", Vector3(6.8, toro_y, 3.4), Vector3(0.0, -22.0, 0.0), Vector3(1.1, 1.1, 1.1))

	# Traditional kawara house seated on a DEEP STONE RETAINING FOUNDATION sunk into the islet (ZERO gap!)
	var hx := 15.6
	var hz := -4.6
	var hy := _sample_islet_y(hx, hz) - 0.15
	var plinth := _add_box("MenuHousePlinth", Vector3(hx, hy - 2.35, hz), Vector3(7.4, 4.8, 6.2), stone_mat)
	plinth.rotation_degrees = Vector3(0.0, -62.0, 0.0)
	_spawn_glb(GLB_HOUSE, "MenuHouse", Vector3(hx, hy + 0.04, hz), Vector3(0.0, -62.0, 0.0), Vector3(1.18, 1.18, 1.18))

	# Grounded stylized cedars & higanbana using exact islet surface height
	var tree_spots: Array[Array] = [
		[21.2, -5.8, 1.12, 12.0],
		[19.6, -0.8, 0.94, 66.0],
		[10.8, -8.8, 1.22, 134.0],
		[16.2, -10.5, 0.98, 210.0],
	]
	for i in tree_spots.size():
		var tx: float = float(tree_spots[i][0])
		var tz: float = float(tree_spots[i][1])
		var sc: float = float(tree_spots[i][2])
		var ty: float = _sample_islet_y(tx, tz) - 0.35
		_spawn_glb(GLB_CEDAR, "MenuTree_%d" % i, Vector3(tx, ty, tz), Vector3(0.0, float(tree_spots[i][3]), 0.0), Vector3(sc, sc, sc))
	for hi in 6:
		var fx := 8.5 + float(hi) * 1.45
		var fz := 1.2 - float(hi) * 0.7
		var fy := _sample_islet_y(fx, fz) - 0.06
		_spawn_glb(GLB_HIGANBANA, "MenuHig_%d" % hi, Vector3(fx, fy, fz), Vector3(0.0, float(hi) * 55.0, 0.0))

	for i in 5:
		_spawn_glb(GLB_TETRAPOD, "MenuTetra_%d" % i, Vector3(9.4 + float(i) * 1.95, -0.58, 6.0 - float(i % 2) * 1.3), Vector3(0.0, float(i) * 49.0, 0.0), Vector3(1.15, 1.15, 1.15))

	# Sweeping coastal white bridge + passing Shiokaze train
	_add_box("MenuBridgeDeck", Vector3(8.0, 2.6, -34.0), Vector3(130.0, 0.85, 4.6), white_mat)
	_add_box("MenuBridgeRailA", Vector3(8.0, 3.4, -36.1), Vector3(130.0, 0.85, 0.2), red_mat)
	_add_box("MenuBridgeRailB", Vector3(8.0, 3.4, -31.9), Vector3(130.0, 0.85, 0.2), red_mat)
	for pi in 9:
		_add_box("MenuPier_%d" % pi, Vector3(-44.0 + float(pi) * 14.0, -0.2, -34.0), Vector3(1.3, 5.2, 4.0), white_mat)

	_train = Node3D.new()
	_train.name = "MenuShiokazeTrain"
	_train.position = Vector3(-16.0, 3.15, -34.0)
	var cream := _simple_mat(Color(0.96, 0.93, 0.84), 0.42, 0.1)
	var teal := _simple_mat(Color(0.06, 0.54, 0.50), 0.36, 0.16)
	for ci in 2:
		var cx: float = float(ci) * -11.4
		_add_box_on(_train, "CarBody_%d" % ci, Vector3(cx, 1.35, 0.0), Vector3(10.8, 2.3, 2.4), cream)
		_add_box_on(_train, "CarBand_%d" % ci, Vector3(cx, 0.72, 0.0), Vector3(10.84, 0.54, 2.44), teal)
		_add_box_on(_train, "CarWin_%d" % ci, Vector3(cx, 1.66, 0.0), Vector3(9.4, 0.82, 2.46), glow_warm)
	add_child(_train)

	# Red-and-white coastal lighthouse clearly silhouetted on the right headland
	var lh := Node3D.new()
	lh.position = Vector3(53.5, 11.2, -49.0)
	var tower := MeshInstance3D.new()
	var tc := CylinderMesh.new()
	tc.top_radius = 1.4
	tc.bottom_radius = 2.4
	tc.height = 16.0
	tower.mesh = tc
	tower.material_override = white_mat
	tower.position = Vector3(0.0, 8.0, 0.0)
	lh.add_child(tower)
	var cap := MeshInstance3D.new()
	var cc := CylinderMesh.new()
	cc.top_radius = 0.25
	cc.bottom_radius = 1.7
	cc.height = 2.5
	cap.mesh = cc
	cap.material_override = red_mat
	cap.position = Vector3(0.0, 17.4, 0.0)
	lh.add_child(cap)
	var beacon := MeshInstance3D.new()
	var bs := SphereMesh.new()
	bs.radius = 1.15
	bs.height = 2.0
	beacon.mesh = bs
	beacon.material_override = _simple_mat(Color(1.0, 0.94, 0.65), 0.1, 0.0, Color(1.0, 0.88, 0.45), 4.5)
	beacon.position = Vector3(0.0, 15.8, 0.0)
	lh.add_child(beacon)
	add_child(lh)

	# Tapered wooden coastal fishing boat with cabin window, mast & warm bow lantern
	_boat = Node3D.new()
	_boat.name = "MenuFishingBoat"
	_boat.position = Vector3(-1.4, -0.28, 9.2)
	_boat.rotation_degrees = Vector3(0.0, 38.0, 0.0)
	var hull_m := _build_boat_hull_mesh()
	var hull_mi := MeshInstance3D.new()
	hull_mi.mesh = hull_m
	hull_mi.material_override = wood_mat
	_boat.add_child(hull_mi)
	_add_box_on(_boat, "Gunwale", Vector3(0.0, 0.34, 0.2), Vector3(1.52, 0.10, 3.0), red_mat)
	_add_box_on(_boat, "Deck", Vector3(0.0, 0.24, 0.15), Vector3(1.38, 0.08, 2.8), white_mat)
	_add_box_on(_boat, "Cabin", Vector3(0.0, 0.72, -0.45), Vector3(1.06, 0.82, 1.3), white_mat)
	_add_box_on(_boat, "CabinRoof", Vector3(0.0, 1.16, -0.45), Vector3(1.22, 0.10, 1.52), red_mat)
	_add_box_on(_boat, "CabinWin", Vector3(0.0, 0.80, 0.22), Vector3(0.82, 0.38, 0.06), glow_warm)
	var mast := MeshInstance3D.new()
	var mc := CylinderMesh.new()
	mc.top_radius = 0.03
	mc.bottom_radius = 0.045
	mc.height = 1.9
	mast.mesh = mc
	mast.material_override = wood_mat
	mast.position = Vector3(0.0, 1.15, 0.95)
	_boat.add_child(mast)
	var lantern := MeshInstance3D.new()
	var ls := SphereMesh.new()
	ls.radius = 0.12
	ls.height = 0.24
	lantern.mesh = ls
	lantern.material_override = glow_warm
	lantern.position = Vector3(0.0, 1.85, 1.25)
	_boat.add_child(lantern)
	add_child(_boat)

func _build_boat_hull_mesh() -> ArrayMesh:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var b_stern_l := Vector3(-0.62, -0.28, -1.55)
	var b_stern_r := Vector3(0.62, -0.28, -1.55)
	var t_stern_l := Vector3(-0.78, 0.34, -1.60)
	var t_stern_r := Vector3(0.78, 0.34, -1.60)
	var b_mid_l := Vector3(-0.68, -0.28, 0.65)
	var b_mid_r := Vector3(0.68, -0.28, 0.65)
	var t_mid_l := Vector3(-0.82, 0.34, 0.72)
	var t_mid_r := Vector3(0.82, 0.34, 0.72)
	var b_bow := Vector3(0.0, -0.14, 2.15)
	var t_bow := Vector3(0.0, 0.46, 2.38)
	var quads := [
		[t_stern_l, t_mid_l, b_mid_l, b_stern_l],
		[t_mid_r, t_stern_r, b_stern_r, b_mid_r],
		[t_mid_l, t_bow, b_bow, b_mid_l],
		[t_bow, t_mid_r, b_mid_r, b_bow],
		[t_stern_r, t_stern_l, b_stern_l, b_stern_r],
		[t_stern_l, t_stern_r, t_mid_r, t_mid_l],
		[t_mid_l, t_mid_r, t_bow, t_bow],
	]
	for q in quads:
		st.add_vertex(q[0]); st.add_vertex(q[1]); st.add_vertex(q[2])
		st.add_vertex(q[0]); st.add_vertex(q[2]); st.add_vertex(q[3])
	st.generate_normals()
	return st.commit()

func _build_particles() -> void:
	var p := GPUParticles3D.new()
	p.position = Vector3(8.0, 4.5, -4.0)
	p.amount = 64
	p.lifetime = 6.5
	p.preprocess = 3.0
	p.visibility_aabb = AABB(Vector3(-30, -10, -30), Vector3(60, 20, 60))
	var pm := ParticleProcessMaterial.new()
	pm.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_BOX
	pm.emission_box_extents = Vector3(22.0, 6.0, 18.0)
	pm.direction = Vector3(1.0, 0.15, 0.0)
	pm.spread = 35.0
	pm.initial_velocity_min = 0.25
	pm.initial_velocity_max = 0.65
	pm.gravity = Vector3(0.0, 0.02, 0.0)
	p.process_material = pm

	var sp := SphereMesh.new()
	sp.radius = 0.055
	sp.height = 0.11
	var m := StandardMaterial3D.new()
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	m.albedo_color = Color(1.0, 0.96, 0.80, 0.78)
	m.emission_enabled = true
	m.emission = Color(1.0, 0.94, 0.72)
	m.emission_energy_multiplier = 2.0
	m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	sp.material = m
	p.draw_pass_1 = sp
	add_child(p)

func _build_island(node_name: String, center: Vector3, size: Vector2, sx: int, sz: int, peak: float, seed_v: int, mat: Material) -> void:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var verts: Array[Vector3] = []
	var uvs: Array[Vector2] = []
	for iz in (sz + 1):
		var tz := float(iz) / float(sz)
		var pz := (tz - 0.5) * size.y
		var ez := sin(tz * PI)
		for ix in (sx + 1):
			var tx := float(ix) / float(sx)
			var px := (tx - 0.5) * size.x
			var ex := sin(tx * PI)
			var falloff := pow(maxf(ex * ez, 0.0), 0.65)
			var n := 0.72 + 0.28 * sin(px * 0.14 + seed_v) * cos(pz * 0.12 - seed_v * 0.5) + 0.14 * sin(px * 0.31 - pz * 0.24)
			verts.append(Vector3(px, peak * falloff * clampf(n, 0.25, 1.3), pz))
			uvs.append(Vector2(tx * 4.0, tz * 4.0))
	var st_w := sx + 1
	for iz in sz:
		for ix in sx:
			var i0 := iz * st_w + ix
			var i1 := i0 + 1
			var i2 := i0 + st_w
			var i3 := i2 + 1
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

func _spawn_glb(scene: PackedScene, node_name: String, pos: Vector3, rot_deg: Vector3, scale_v: Vector3 = Vector3.ONE) -> void:
	var inst := scene.instantiate() as Node3D
	inst.name = node_name
	inst.position = pos
	inst.rotation_degrees = rot_deg
	inst.scale = scale_v
	for c in inst.find_children("*", "GeometryInstance3D", true, false):
		(c as GeometryInstance3D).cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(inst)

func _add_box(node_name: String, pos: Vector3, sz: Vector3, mat: Material) -> MeshInstance3D:
	return _add_box_on(self, node_name, pos, sz, mat)

func _add_box_on(parent: Node3D, node_name: String, pos: Vector3, sz: Vector3, mat: Material) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	mi.name = node_name
	var b := BoxMesh.new()
	b.size = sz
	mi.mesh = b
	mi.material_override = mat
	mi.position = pos
	parent.add_child(mi)
	return mi

func _simple_mat(col: Color, rough: float, met: float, em: Color = Color.BLACK, em_e: float = 0.0) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = col
	m.roughness = rough
	m.metallic = met
	if em_e > 0.0:
		m.emission_enabled = true
		m.emission = em
		m.emission_energy_multiplier = em_e
	return m
