class_name ChapterBuilder
extends Node3D
## Modular graybox builder for Proyecto Marea de Verano (Chapters 1 -> 5, 1u = 1m).
## Uses exact spatial metrics (1.72m player, >=2.4m corridors, smooth stair ramps, 2.3m train ceiling).
## In Phase 3, replace each graybox prop call with normalized Blender 5.2 LTS GLBs.

const WATER_SHADER: Shader = preload("res://assets/shaders/water_caustics.gdshader")
const ANOMALY_SCENE: PackedScene = preload("res://src/stealth/anomaly.tscn")

const GLB_TORII: PackedScene = preload("res://assets/models/modular_kit/torii_gate.glb")
const GLB_TORO: PackedScene = preload("res://assets/models/modular_kit/stone_lantern_toro.glb")
const GLB_MAILBOX: PackedScene = preload("res://assets/models/modular_kit/japanese_mailbox_red.glb")
const GLB_VENDING: PackedScene = preload("res://assets/models/modular_kit/vending_machine_shiokaze.glb")
const GLB_CROSSING: PackedScene = preload("res://assets/models/modular_kit/crossing_gate_module.glb")
const GLB_MIRROR: PackedScene = preload("res://assets/models/modular_kit/convex_mirror_corner.glb")
const GLB_FURIN: PackedScene = preload("res://assets/models/modular_kit/furin_chime.glb")
const GLB_BENCH: PackedScene = preload("res://assets/models/modular_kit/station_bench_wood.glb")
const GLB_JIZO: PackedScene = preload("res://assets/models/modular_kit/jizo_statue_alcove.glb")
const GLB_TETRAPOD: PackedScene = preload("res://assets/models/modular_kit/coastal_tetrapod.glb")
const GLB_POLE: PackedScene = preload("res://assets/models/modular_kit/utility_pole_rural.glb")
const GLB_SHRINE_WALL: PackedScene = preload("res://assets/models/modular_kit/shrine_wall_module.glb")
const GLB_HOUSE: PackedScene = preload("res://assets/models/modular_kit/kawara_house_module.glb")
const GLB_CEDAR: PackedScene = preload("res://assets/models/modular_kit/cedar_tree_stylized.glb")
const GLB_BIKE: PackedScene = preload("res://assets/models/modular_kit/mamachari_bike.glb")
const GLB_NOREN: PackedScene = preload("res://assets/models/modular_kit/noren_curtain.glb")
const GLB_HIGANBANA: PackedScene = preload("res://assets/models/modular_kit/higanbana_cluster.glb")

var water_material: ShaderMaterial
var practical_lights_root: Node3D
var chapter_spawns: Dictionary = {}
var chapter_roots: Dictionary = {}
var anomaly_ch4: AnomalyAI
var ambient_vfx: AmbientVFX
var _coastal_land_group: Node3D

var _mat_asphalt: StandardMaterial3D
var _mat_cobble: StandardMaterial3D
var _mat_gravel: StandardMaterial3D
var _mat_wood: StandardMaterial3D
var _mat_metal: StandardMaterial3D
var _mat_stucco: StandardMaterial3D
var _mat_vermilion: StandardMaterial3D
var _mat_yellow: StandardMaterial3D
var _mat_black_stripe: StandardMaterial3D
var _mat_dark_wood: StandardMaterial3D
var _mat_white_bridge: StandardMaterial3D
var _mat_cedar_bark: StandardMaterial3D
var _mat_cedar_leaf: StandardMaterial3D
var _mat_sand: StandardMaterial3D
var _mat_glass: StandardMaterial3D

func build_world() -> void:
	_init_materials()
	practical_lights_root = Node3D.new()
	practical_lights_root.name = "PracticalLights"
	add_child(practical_lights_root)

	ambient_vfx = AmbientVFX.new()
	ambient_vfx.name = "AmbientVFX"
	add_child(ambient_vfx)

	var train_scenery := TrainScenery.new()
	train_scenery.name = "Ch1_TrainScenery"
	train_scenery.position = Vector3(0.0, 0.0, 17.5)
	add_child(train_scenery)

	_build_ocean_and_seabed()
	_build_ch1_train()
	_build_ch2_station_crossing_bridge()
	_build_ch3_stairs_and_chime_street()
	_build_ch4_cedar_sanctuary()
	_build_ch5_submerged_tracks()

func _init_materials() -> void:
	_mat_asphalt = _make_mat(Color(0.28, 0.30, 0.33), 0.86, 0.0)
	_mat_cobble = _make_mat(Color(0.42, 0.41, 0.39), 0.78, 0.0)
	_mat_gravel = _make_mat(Color(0.38, 0.35, 0.30), 0.94, 0.0)
	_mat_wood = _make_mat(Color(0.46, 0.31, 0.19), 0.72, 0.0)
	_mat_dark_wood = _make_mat(Color(0.18, 0.13, 0.10), 0.82, 0.0)
	_mat_metal = _make_mat(Color(0.56, 0.60, 0.64), 0.42, 0.72)
	_mat_stucco = _make_mat(Color(0.86, 0.83, 0.76), 0.88, 0.0)
	_mat_vermilion = _make_mat(Color(0.82, 0.19, 0.14), 0.48, 0.05)
	_mat_yellow = _make_mat(Color(0.94, 0.78, 0.16), 0.46, 0.15)
	_mat_black_stripe = _make_mat(Color(0.08, 0.08, 0.09), 0.56, 0.25)
	_mat_white_bridge = _make_mat(Color(0.91, 0.92, 0.93), 0.52, 0.10)
	_mat_cedar_bark = _make_mat(Color(0.16, 0.12, 0.09), 0.92, 0.0)
	_mat_cedar_leaf = _make_mat(Color(0.08, 0.18, 0.11), 0.86, 0.0)
	_mat_sand = _make_mat(Color(0.76, 0.71, 0.56), 0.92, 0.0)
	_mat_glass = _make_mat(Color(0.72, 0.88, 0.96, 0.28), 0.12, 0.1)
	_mat_glass.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA

func _make_mat(color: Color, roughness: float, metallic: float) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = color
	m.roughness = roughness
	m.metallic = metallic
	return m

func _build_ocean_and_seabed() -> void:
	# Shallow sloped seabed extending well past both sides of Ch5 submerged tracks
	var bed := _add_box(self, "Seabed", Vector3(110.0, -3.2, -60.0), Vector3(300.0, 0.6, 260.0), _mat_sand, false)
	bed.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF

	# Landward coastal hillside embankment strictly outside Ch2 platform/road (visible Ch.1-3 only)
	_coastal_land_group = Node3D.new()
	_coastal_land_group.name = "CoastalLandGroup"
	add_child(_coastal_land_group)
	var land_mat := _make_mat(Color(0.22, 0.36, 0.16), 0.94, 0.0)
	# Main meadow strip x=[-35, -7] below platform top y=0.0 so ZERO clipping/z-fighting
	var embankment := _add_box(_coastal_land_group, "LandEmbankment", Vector3(-21.0, -0.52, 0.0), Vector3(28.0, 0.9, 64.0), land_mat, false)
	embankment.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	# Narrow land shoulder directly beside the Ch1 moving poles (z=[10.8, 28.0], x=[-7, -1.6])
	var train_shoulder := _add_box(_coastal_land_group, "TrainLandShoulder", Vector3(-4.3, -0.52, 19.4), Vector3(5.4, 0.9, 17.2), land_mat, false)
	train_shoulder.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF

	water_material = ShaderMaterial.new()
	water_material.shader = WATER_SHADER
	var plane := PlaneMesh.new()
	plane.size = Vector2(320.0, 280.0)
	plane.subdivide_width = 64
	plane.subdivide_depth = 64
	var water := MeshInstance3D.new()
	water.name = "CoastalOcean"
	water.mesh = plane
	water.material_override = water_material
	water.position = Vector3(110.0, -0.75, -60.0)
	water.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(water)

func _build_ch1_train() -> void:
	chapter_spawns[1] = {"pos": Vector3(0.0, 0.25, 22.0), "yaw": 0.0, "tod": "midday", "title": "chapter.1.title"}

	var train := TrainRig.new()
	train.name = "Ch1_CoastalTrain"
	train.position = Vector3(0.0, 0.0, 17.5)
	add_child(train)
	chapter_roots[1] = train

	# Carriage interior: 3.0m wide x 11.0m long x 2.35m tall (no overlapping ceiling/glass faces)
	_add_box(train, "TrainFloor", Vector3(0.0, -0.15, 0.0), Vector3(3.0, 0.3, 11.0), _mat_wood, true)
	_add_surface_zone(train, "TrainSurface", Vector3(0.0, 0.1, 0.0), Vector3(2.8, 0.4, 10.6), "madera_hueca", false)
	_add_box(train, "TrainCeiling", Vector3(0.0, 2.48, 0.0), Vector3(3.1, 0.18, 11.0), _mat_stucco, true)
	# Rear wall
	_add_box(train, "TrainBack", Vector3(0.0, 1.2, 5.4), Vector3(3.0, 2.4, 0.2), _mat_stucco, true)
	# Left wall (landward)
	_add_box(train, "TrainWallLeftLow", Vector3(-1.45, 0.55, 0.0), Vector3(0.15, 1.1, 11.0), _mat_dark_wood, true)
	_add_box(train, "TrainWallLeftTop", Vector3(-1.45, 2.13, 0.0), Vector3(0.15, 0.52, 11.0), _mat_stucco, true)
	# Right wall (panoramic sea window — flush glass pane between y=1.10 and y=1.87)
	_add_box(train, "TrainWallRightLow", Vector3(1.45, 0.55, 0.0), Vector3(0.15, 1.1, 11.0), _mat_dark_wood, true)
	var right_glass := _add_box(train, "TrainWallRightGlass", Vector3(1.45, 1.485, 0.0), Vector3(0.03, 0.77, 10.4), _mat_glass, true)
	right_glass.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	_add_box(train, "TrainWallRightTop", Vector3(1.45, 2.13, 0.0), Vector3(0.15, 0.52, 11.0), _mat_stucco, true)
	# Front bulkhead framing the exit door so player cannot walk off the train nose
	_add_box(train, "TrainFrontWallL", Vector3(-1.05, 1.2, -5.3), Vector3(0.85, 2.4, 0.2), _mat_stucco, true)
	_add_box(train, "TrainFrontWallR", Vector3(1.05, 1.2, -5.3), Vector3(0.85, 2.4, 0.2), _mat_stucco, true)
	_add_box(train, "TrainFrontWallTop", Vector3(0.0, 2.25, -5.3), Vector3(1.3, 0.35, 0.2), _mat_stucco, true)
	# Green commuter bench accents (subtle low contrast seats)
	var seat_mat := _make_mat(Color(0.22, 0.42, 0.28), 0.85, 0.0)
	_add_box(train, "SeatLeft", Vector3(-1.05, 0.28, 1.0), Vector3(0.55, 0.42, 6.2), seat_mat, true)
	_add_box(train, "SeatRight", Vector3(1.05, 0.28, 1.0), Vector3(0.55, 0.42, 6.2), seat_mat, true)
	# Early FTUE examinable postcard on the left green seat (teaches LMB/A inside first 15 s)
	_spawn_lore_note(
		train,
		"Ch1_SeatPostcard",
		Vector3(-1.02, 0.52, 2.2),
		Vector3(0.32, 0.03, 0.22),
		_mat_stucco,
		"ch1_postcard",
		"clue.ch1_postcard",
		"vo.ch1.postcard",
		1
	)

	# Door frame & Chapter 1 -> 2 transition gate at front of train (solid collider stops fall-through)
	var gate_mesh := _add_box(train, "DoorFrame", Vector3(0.0, 1.05, -5.3), Vector3(1.25, 2.1, 0.16), _mat_vermilion, true)
	var gate := ChapterGate.new()
	gate.name = "Gate_Ch1_To_Ch2"
	gate.position = Vector3(0.0, 1.05, -5.12)
	gate.target_chapter = 2
	gate.target_spawn_id = "ch2_station"
	gate.target_title_key = "chapter.2.title"
	gate.target_time_of_day = "midday"
	gate.vo_on_enter_key = "vo.ch2.arrive"
	gate.locked = false
	gate.barrier_mesh = gate_mesh
	gate.highlight_mesh = gate_mesh
	_add_area_box(gate, Vector3(1.4, 2.1, 0.9))
	train.add_child(gate)

func _build_ch2_station_crossing_bridge() -> void:
	chapter_spawns[2] = {"pos": Vector3(0.0, 0.25, 9.2), "yaw": 0.0, "tod": "midday", "title": "chapter.2.title"}

	var root := Node3D.new()
	root.name = "Ch2_StationCrossingBridge"
	add_child(root)
	chapter_roots[2] = root

	# Platform floor (metal_estacion, flush butt-joint with CoastalRoad at z=-2.0)
	_add_box(root, "Platform", Vector3(0.0, -0.25, 4.25), Vector3(11.0, 0.5, 12.5), _mat_metal, true)
	_add_surface_zone(root, "PlatformSurface", Vector3(0.0, 0.1, 4.25), Vector3(10.8, 0.4, 12.3), "metal_estacion", false)
	_add_invisible_wall(root, "Ch2_GuardSouth", Vector3(0.0, 1.2, 10.6), Vector3(11.4, 2.6, 0.4))
	_add_invisible_wall(root, "Ch2_GuardPlatWest", Vector3(-5.6, 1.2, 4.25), Vector3(0.4, 2.6, 12.8))
	_add_invisible_wall(root, "Ch2_GuardPlatEast", Vector3(5.6, 1.2, 4.25), Vector3(0.4, 2.6, 12.8))
	_add_invisible_wall(root, "Ch2_GuardRoadWest", Vector3(-7.1, 1.2, -13.0), Vector3(0.4, 2.6, 22.4))
	# Split East guardrail around the white coastal bridge mouth (z=[-16.6, -11.4]) so players can walk out onto it!
	_add_invisible_wall(root, "Ch2_GuardRoadEastS", Vector3(7.1, 1.2, -6.7), Vector3(0.4, 2.6, 9.4))
	_add_invisible_wall(root, "Ch2_GuardRoadEastN", Vector3(7.1, 1.2, -20.3), Vector3(0.4, 2.6, 7.4))
	_add_box(root, "StationCanopy", Vector3(-3.2, 3.3, 4.5), Vector3(4.0, 0.2, 9.5), _mat_white_bridge, true)
	_add_box(root, "CanopyPostA", Vector3(-4.5, 1.6, 1.2), Vector3(0.22, 3.2, 0.22), _mat_vermilion, true)
	_add_box(root, "CanopyPostB", Vector3(-4.5, 1.6, 7.8), Vector3(0.22, 3.2, 0.22), _mat_vermilion, true)
	# Coastal street leading north (-Z)
	_add_box(root, "CoastalRoad", Vector3(0.0, -0.25, -13.0), Vector3(14.0, 0.5, 22.0), _mat_asphalt, true)
	_add_surface_zone(root, "RoadSurface", Vector3(0.0, 0.1, -13.0), Vector3(13.8, 0.4, 21.8), "asfalto", false)
	# Continuous railway corridor (80m long so passing Shiokaze train rides real tracks end-to-end)
	_add_box(root, "RailBed", Vector3(0.0, -0.24, -6.5), Vector3(80.0, 0.48, 3.6), _mat_gravel, true)
	_add_surface_zone(root, "RailSurface", Vector3(0.0, 0.12, -6.5), Vector3(24.0, 0.4, 3.2), "grava_via", false)
	_add_box(root, "RailA", Vector3(0.0, 0.04, -5.8), Vector3(80.0, 0.08, 0.14), _mat_metal, false)
	_add_box(root, "RailB", Vector3(0.0, 0.04, -7.2), Vector3(80.0, 0.08, 0.14), _mat_metal, false)

	# Stylized MultiMesh rice paddies split cleanly north & south of the railway corridor (zero grass on tracks!)
	var rice_mat := _make_mat(Color(0.20, 0.34, 0.14), 0.92, 0.0)
	var rice_south := _add_box(root, "RiceGroundSouth", Vector3(-20.5, -0.35, 1.0), Vector3(24.0, 0.5, 9.6), rice_mat, true)
	rice_south.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	var grass_s := GrassField.new()
	grass_s.name = "RicePaddy_South"
	grass_s.position = Vector3(-20.5, -0.06, 1.0)
	grass_s.area_size = Vector2(22.0, 8.6)
	grass_s.blade_count = 650
	root.add_child(grass_s)

	var rice_north := _add_box(root, "RiceGroundNorth", Vector3(-20.5, -0.35, -16.8), Vector3(24.0, 0.5, 15.0), rice_mat, true)
	rice_north.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	var grass_n := GrassField.new()
	grass_n.name = "RicePaddy_North"
	grass_n.position = Vector3(-20.5, -0.06, -16.8)
	grass_n.area_size = Vector2(22.0, 14.0)
	grass_n.blade_count = 950
	root.add_child(grass_n)

	# Iconic white coastal bridge butt-joined flush to CoastalRoad at x=+7.0 (ZERO overlap / z-fighting)
	_add_box(root, "WhiteBridgeDeck", Vector3(33.0, -0.275, -14.0), Vector3(52.0, 0.55, 5.2), _mat_white_bridge, true)
	_add_box(root, "BridgeRailNorth", Vector3(33.0, 0.55, -16.4), Vector3(52.0, 0.9, 0.18), _mat_vermilion, true)
	_add_box(root, "BridgeRailSouth", Vector3(33.0, 0.55, -11.6), Vector3(52.0, 0.9, 0.18), _mat_vermilion, true)
	_add_box(root, "BridgeEndRail", Vector3(58.8, 0.55, -14.0), Vector3(0.22, 1.0, 5.0), _mat_vermilion, true)
	for i in 5:
		_add_box(root, "BridgePier_%d" % i, Vector3(13.0 + float(i) * 11.0, -2.0, -14.0), Vector3(1.1, 3.6, 4.4), _mat_white_bridge, true)

	# Twin synchronized Crossing Gates (South at z=-4.6 + North at z=-8.4) sharing exact GLB materials
	var passing_train := PassingTrain.new()
	passing_train.name = "ShiokazePassingTrain"
	root.add_child(passing_train)
	_build_crossing_gate_side(root, "CrossingGate", Vector3(3.4, 0.0, -4.6), 0.0, passing_train)
	_build_crossing_gate_side(root, "CrossingGateNorth", Vector3(-3.4, 0.0, -8.4), 180.0, null)

	# Practical warm station lamp + Phase 3 props (bench, utility poles, bike, overhead wires, tetrapods)
	_add_lamp_post(root, Vector3(-3.8, 0.0, -1.5), Color(1.0, 0.78, 0.48), 2.2, 9.5)
	_disable_shadows_recursive(_spawn_glb(root, GLB_BENCH, "StationBench", Vector3(-3.6, 0.0, 5.4), Vector3(0.0, 90.0, 0.0)))
	_disable_shadows_recursive(_spawn_glb(root, GLB_POLE, "UtilityPole_Ch2_A", Vector3(-5.8, 0.0, -2.2), Vector3.ZERO))
	_disable_shadows_recursive(_spawn_glb(root, GLB_POLE, "UtilityPole_Ch2_B", Vector3(-5.8, 0.0, -14.8), Vector3.ZERO))
	# Overhead coastal power wires connecting the two utility poles (Shinkai leading lines)
	for wx in [-6.55, -5.80, -5.05]:
		var wire := _add_box(root, "PowerWire_%d" % int(absf(wx * 100.0)), Vector3(wx, 6.72, -8.5), Vector3(0.025, 0.025, 12.6), _mat_black_stripe, false)
		wire.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	# Mamachari bicycle parked near station vending machine + lore note
	_disable_shadows_recursive(_spawn_glb(root, GLB_BIKE, "MamachariBike_Ch2", Vector3(4.5, 0.0, -16.6), Vector3(0.0, -32.0, 0.0)))
	_spawn_lore_note(
		root,
		"Ch2_BikeNote",
		Vector3(4.5, 0.92, -16.6),
		Vector3(0.28, 0.22, 0.14),
		_mat_yellow,
		"ch2_bike",
		"clue.ch2_bike",
		"vo.ch2.bike_note",
		2
	)
	for i in 5:
		_disable_shadows_recursive(_spawn_glb(root, GLB_TETRAPOD, "Tetrapod_Ch2_%d" % i, Vector3(7.6 + float(i % 2) * 1.4, -0.78, 5.5 - float(i) * 3.1), Vector3(0.0, float(i) * 47.0, 0.0)))

	# Puzzle 1 Gate (locked until VendingMachine gives Stair Key) + flanking walls preventing bypass
	var stair_barrier := _add_box(root, "StairGateBarrier", Vector3(0.0, 1.1, -23.6), Vector3(3.2, 2.2, 0.22), _mat_vermilion, true)
	_add_invisible_wall(root, "Ch2_GateFlankW", Vector3(-4.3, 1.3, -23.6), Vector3(5.4, 2.6, 0.4))
	_add_invisible_wall(root, "Ch2_GateFlankE", Vector3(4.3, 1.3, -23.6), Vector3(5.4, 2.6, 0.4))
	var stair_gate := ChapterGate.new()
	stair_gate.name = "Gate_Ch2_To_Ch3"
	stair_gate.position = Vector3(0.0, 1.1, -23.2)
	stair_gate.target_chapter = 3
	stair_gate.target_spawn_id = "ch3_stairs"
	stair_gate.target_title_key = "chapter.3.title"
	stair_gate.target_time_of_day = "dusk"
	stair_gate.vo_on_enter_key = "vo.ch3.dusk_shift"
	stair_gate.locked = true
	stair_gate.barrier_mesh = stair_barrier
	stair_gate.highlight_mesh = stair_barrier
	_add_area_box(stair_gate, Vector3(3.4, 2.2, 1.0))
	root.add_child(stair_gate)

	# Timetable Board + Brass Token Pickup (shifted clear of north crossing gate mast)
	_add_box(root, "TimetableBoard", Vector3(-4.2, 1.15, -11.2), Vector3(1.2, 2.3, 0.2), _mat_dark_wood, true)
	var token_mesh := _add_box(root, "TokenMesh", Vector3(-4.2, 1.35, -11.05), Vector3(0.24, 0.24, 0.08), _mat_yellow, false)
	var token := TokenPickup.new()
	token.name = "StationToken"
	token.position = Vector3(-4.2, 1.35, -10.95)
	token.highlight_mesh = token_mesh
	_add_area_box(token, Vector3(0.9, 1.1, 0.9))
	root.add_child(token)

	# Vending Machine (fictional Shiokaze beverages — Blender GLB + invisible collider/highlight)
	var vend_glb := _spawn_glb(root, GLB_VENDING, "VendingMachineGLB", Vector3(3.4, 0.0, -18.5), Vector3.ZERO)
	var vend_mesh := vend_glb.find_child("Cabinet", true, false) as MeshInstance3D
	_add_invisible_wall(root, "VendingCollider", Vector3(3.4, 1.0, -18.5), Vector3(1.22, 2.0, 0.84))
	var vend := VendingMachine.new()
	vend.name = "VendingMachine"
	vend.position = Vector3(3.4, 1.05, -18.1)
	vend.gate_to_unlock = stair_gate
	vend.highlight_mesh = vend_mesh
	_add_area_box(vend, Vector3(1.6, 2.2, 1.3))
	root.add_child(vend)
	_add_practical_light(Vector3(3.4, 1.3, -17.6), Color(0.88, 0.96, 1.0), 1.8, 7.0)

func _build_ch3_stairs_and_chime_street() -> void:
	chapter_spawns[3] = {"pos": Vector3(0.0, 0.25, -24.8), "yaw": 0.0, "tod": "dusk", "title": "chapter.3.title"}

	var root := Node3D.new()
	root.name = "Ch3_StairsAndChimeStreet"
	add_child(root)
	chapter_roots[3] = root

	# Landing slab flush butt-joined to Ch2 CoastalRoad at z=-24.0 (zero coplanar overlap)
	_add_box(root, "StairLanding", Vector3(0.0, -0.25, -24.8), Vector3(6.5, 0.5, 1.6), _mat_cobble, true)
	_add_invisible_wall(root, "Ch3_GuardLandingL", Vector3(-3.3, 1.2, -24.8), Vector3(0.4, 2.6, 2.0))
	_add_invisible_wall(root, "Ch3_GuardLandingR", Vector3(3.3, 1.2, -24.8), Vector3(0.4, 2.6, 2.0))
	_add_invisible_wall(root, "Ch3_GuardLandingBack", Vector3(0.0, 1.2, -23.9), Vector3(6.8, 2.6, 0.3))
	# Steep staircase ramp: exact flush math from (z=-25.6, y=0.0) to (z=-37.0, y=4.2)
	var stair_z0: float = -25.6
	var stair_z1: float = -37.0
	var stair_y0: float = 0.0
	var stair_y1: float = 4.2
	var stair_run: float = absf(stair_z1 - stair_z0)
	var stair_rise: float = stair_y1 - stair_y0
	var stair_len: float = sqrt(stair_run * stair_run + stair_rise * stair_rise)
	var stair_thick: float = 0.35
	var ramp_slope: float = atan2(stair_rise, stair_run)
	var stair_mid := Vector3(0.0, (stair_y0 + stair_y1) * 0.5, (stair_z0 + stair_z1) * 0.5)
	var stair_center := stair_mid - Vector3(0.0, cos(ramp_slope), sin(ramp_slope)) * (stair_thick * 0.5) - Vector3(0.0, 0.02, 0.0)
	var ramp := _add_box(root, "StairRamp", stair_center, Vector3(4.0, stair_thick, stair_len + 0.02), _mat_cobble, true)
	ramp.rotation.x = ramp_slope
	_add_surface_zone(root, "StairSurface", stair_mid + Vector3(0.0, 0.5, 0.0), Vector3(3.8, 3.0, stair_run), "adoquin", true)

	# Vermilion handrails flanking the stairs (Suga Shrine reference) + invisible side walls
	var rail_l := _add_box(root, "StairRailL", stair_mid + Vector3(-1.95, 0.90, 0.0), Vector3(0.12, 0.12, stair_len + 0.4), _mat_vermilion, true)
	rail_l.rotation.x = ramp_slope
	var rail_r := _add_box(root, "StairRailR", stair_mid + Vector3(1.95, 0.90, 0.0), Vector3(0.12, 0.12, stair_len + 0.4), _mat_vermilion, true)
	rail_r.rotation.x = ramp_slope
	_add_invisible_wall(root, "Ch3_GuardStairL", stair_mid + Vector3(-2.15, 1.2, 0.0), Vector3(0.3, 6.2, stair_run + 0.8))
	_add_invisible_wall(root, "Ch3_GuardStairR", stair_mid + Vector3(2.15, 1.2, 0.0), Vector3(0.3, 6.2, stair_run + 0.8))

	# Hillside terrace recessed 0.08m BELOW ChimeStreetFloor (y_top=4.12 vs 4.20 -> ZERO z-fighting!)
	var hill_mat := _make_mat(Color(0.24, 0.27, 0.21), 0.94, 0.0)
	_add_box(root, "ChimeHillTerrace", Vector3(0.0, 1.77, -48.5), Vector3(24.0, 4.7, 25.0), hill_mat, false)
	# Matching raised foundation curbs beneath the left/right house rows (x=±6.2) so houses sit flush at y=4.20
	_add_box(root, "ChimeCurbL", Vector3(-6.2, 4.16, -48.0), Vector3(2.4, 0.08, 22.0), _mat_cobble, false)
	_add_box(root, "ChimeCurbR", Vector3(6.2, 4.16, -48.0), Vector3(2.4, 0.08, 22.0), _mat_cobble, false)
	_add_box(root, "ChimeStreetFloor", Vector3(0.0, 3.95, -48.0), Vector3(10.0, 0.5, 22.0), _mat_cobble, true)
	_add_surface_zone(root, "ChimeStreetSurface", Vector3(0.0, 4.3, -48.0), Vector3(9.8, 0.4, 21.8), "adoquin", false)
	_add_invisible_wall(root, "Ch3_StreetGuardW", Vector3(-5.1, 5.6, -48.0), Vector3(0.4, 2.8, 22.4))
	_add_invisible_wall(root, "Ch3_StreetGuardE", Vector3(5.1, 5.6, -48.0), Vector3(0.4, 2.8, 22.4))
	_add_invisible_wall(root, "Ch3_StreetSouthW", Vector3(-3.55, 5.6, -37.1), Vector3(3.1, 2.8, 0.4))
	_add_invisible_wall(root, "Ch3_StreetSouthE", Vector3(3.55, 5.6, -37.1), Vector3(3.1, 2.8, 0.4))
	# Red spider lily clusters (higanbana) lining both sides of the stair climb (env_03)
	for s_i in 4:
		var t_s: float = (float(s_i) + 0.5) / 4.0
		var hz_s: float = lerpf(stair_z0, stair_z1, t_s)
		var hy_s: float = lerpf(stair_y0, stair_y1, t_s)
		_disable_shadows_recursive(_spawn_glb(root, GLB_HIGANBANA, "HiganbanaL_%d" % s_i, Vector3(-1.55, hy_s, hz_s), Vector3(0.0, float(s_i) * 41.0, 0.0)))
		_disable_shadows_recursive(_spawn_glb(root, GLB_HIGANBANA, "HiganbanaR_%d" % s_i, Vector3(1.55, hy_s, hz_s), Vector3(0.0, float(s_i) * 73.0, 0.0)))
	# Traditional kawara machiya facades set slightly wider so eaves never clip mirror/props
	for hz in [-40.5, -46.5, -52.5]:
		_disable_shadows_recursive(_spawn_glb(root, GLB_HOUSE, "HouseLeft_%d" % int(absf(hz)), Vector3(-6.2, 4.2, hz), Vector3(0.0, 90.0, 0.0)))
		_disable_shadows_recursive(_spawn_glb(root, GLB_HOUSE, "HouseRight_%d" % int(absf(hz)), Vector3(6.2, 4.2, hz), Vector3(0.0, -90.0, 0.0)))
	# Indigo noren doorway curtain + shaved-ice receipt clue + parked mamachari bike (env_04)
	_disable_shadows_recursive(_spawn_glb(root, GLB_NOREN, "NorenCurtain_Ch3", Vector3(4.05, 5.55, -46.5), Vector3(0.0, -90.0, 0.0)))
	_spawn_lore_note(
		root,
		"Ch3_NorenNote",
		Vector3(3.75, 5.15, -46.5),
		Vector3(0.24, 0.28, 0.08),
		_mat_stucco,
		"ch3_noren",
		"clue.ch3_noren",
		"vo.ch3.noren_note",
		3
	)
	_disable_shadows_recursive(_spawn_glb(root, GLB_BIKE, "MamachariBike_Ch3", Vector3(-3.3, 4.2, -43.0), Vector3(0.0, 96.0, 0.0)))
	# Red cylindrical mailbox landmark (Blender GLB) + utility pole framing stairs
	_disable_shadows_recursive(_spawn_glb(root, GLB_MAILBOX, "RedMailboxGLB", Vector3(-2.4, 4.2, -46.0), Vector3.ZERO))
	_add_invisible_wall(root, "MailboxCollider", Vector3(-2.4, 4.82, -46.0), Vector3(0.55, 1.25, 0.55))
	_disable_shadows_recursive(_spawn_glb(root, GLB_POLE, "UtilityPole_Ch3", Vector3(3.2, 0.0, -27.2), Vector3.ZERO))

	# Practical warm street lanterns for dusk transition
	_add_lamp_post(root, Vector3(2.4, 4.2, -40.5), Color(1.0, 0.72, 0.36), 2.5, 10.0)
	_add_lamp_post(root, Vector3(-2.4, 4.2, -52.5), Color(1.0, 0.72, 0.36), 2.5, 10.0)

	# Gate Ch.3 -> Ch.4 (Torii Sanctuary entrance) + flanking walls preventing bypass
	_build_torii(root, Vector3(0.0, 4.2, -57.8))
	var ch4_barrier := _add_box(root, "SanctuaryBarrier", Vector3(0.0, 5.3, -57.8), Vector3(3.4, 2.2, 0.22), _mat_vermilion, true)
	_add_invisible_wall(root, "Ch3_GateFlankW", Vector3(-3.45, 5.6, -57.8), Vector3(3.5, 2.8, 0.4))
	_add_invisible_wall(root, "Ch3_GateFlankE", Vector3(3.45, 5.6, -57.8), Vector3(3.5, 2.8, 0.4))
	var ch4_gate := ChapterGate.new()
	ch4_gate.name = "Gate_Ch3_To_Ch4"
	ch4_gate.position = Vector3(0.0, 5.3, -57.4)
	ch4_gate.target_chapter = 4
	ch4_gate.target_spawn_id = "ch4_sanctuary"
	ch4_gate.target_title_key = "chapter.4.title"
	ch4_gate.target_time_of_day = "night"
	ch4_gate.vo_on_enter_key = "vo.ch4.night_warning"
	ch4_gate.locked = true
	ch4_gate.barrier_mesh = ch4_barrier
	ch4_gate.highlight_mesh = ch4_barrier
	_add_area_box(ch4_gate, Vector3(3.4, 2.2, 1.0))
	root.add_child(ch4_gate)

	# Puzzle 2: 3 Furin Chimes (ordered: sea=+X first, mailbox=-X second, mirror=far third)
	_spawn_furin(root, "Furin_Sea", Vector3(2.6, 5.75, -40.2), 0, 1.0, ch4_gate)
	_spawn_furin(root, "Furin_Mailbox", Vector3(-2.2, 5.75, -46.8), 1, 1.19, ch4_gate)
	_spawn_furin(root, "Furin_Mirror", Vector3(2.4, 5.75, -53.2), 2, 1.38, ch4_gate)

	# Convex Mirror Suspense Seed (smooth shaded Blender GLB pulled clear of house eaves)
	var mirror_glb := _spawn_glb(root, GLB_MIRROR, "ConvexMirrorGLB", Vector3(2.38, 4.2, -54.4), Vector3(0.0, -26.0, 0.0))
	var mirror_mesh := mirror_glb.find_child("ConvexFace", true, false) as MeshInstance3D
	var ghost := _add_box(root, "MirrorGhost", Vector3(-1.4, 5.35, -54.8), Vector3(0.55, 2.05, 0.35), _make_mat(Color(0.04, 0.06, 0.08), 0.9, 0.0), false)
	var mseed := MirrorSeed.new()
	mseed.name = "ConvexMirrorTrigger"
	mseed.position = Vector3(2.25, 5.6, -54.0)
	mseed.highlight_mesh = mirror_mesh
	mseed.ghost_silhouette = ghost
	_add_area_box(mseed, Vector3(1.5, 1.8, 1.4))
	root.add_child(mseed)

func _build_ch4_cedar_sanctuary() -> void:
	chapter_spawns[4] = {"pos": Vector3(0.0, 4.45, -59.5), "yaw": 0.0, "tod": "night", "title": "chapter.4.title"}

	var root := Node3D.new()
	root.name = "Ch4_CedarSanctuary"
	add_child(root)
	chapter_roots[4] = root

	# Wide stealth courtyard (18m x 33m, flush butt-joined to ChimeStreetFloor at z=-59.0)
	_add_box(root, "SanctuaryFloor", Vector3(0.0, 3.95, -75.5), Vector3(18.0, 0.5, 33.0), _mat_gravel, true)
	_add_surface_zone(root, "SanctuarySurface", Vector3(0.0, 4.3, -75.5), Vector3(17.6, 0.4, 32.6), "grava_via", false)
	# Outer stone boundary walls (split rear wall leaves Torii entrance x=[-1.8, +1.8] open into Ch4)
	_add_box(root, "WallWest", Vector3(-8.8, 5.6, -75.5), Vector3(0.8, 3.2, 33.0), _mat_cobble, true)
	_add_box(root, "WallEast", Vector3(8.8, 5.6, -75.5), Vector3(0.8, 3.2, 33.0), _mat_cobble, true)
	_add_box(root, "WallSouthBackL", Vector3(-5.5, 5.6, -58.9), Vector3(7.4, 3.2, 0.6), _mat_cobble, true)
	_add_box(root, "WallSouthBackR", Vector3(5.5, 5.6, -58.9), Vector3(7.4, 3.2, 0.6), _mat_cobble, true)
	_add_invisible_wall(root, "Ch4_GuardSouthDoor", Vector3(0.0, 5.4, -58.6), Vector3(3.8, 2.8, 0.3))

	# Cover walls + natural HideSpots + offering plaque lore clue
	_build_cover_alcove(root, "CoverA", Vector3(-3.6, 4.2, -67.5))
	_build_cover_alcove(root, "CoverB", Vector3(3.6, 4.2, -74.5))
	_build_cover_alcove(root, "CoverC", Vector3(-3.6, 4.2, -82.0))
	_spawn_lore_note(
		root,
		"Ch4_JizoPlaque",
		Vector3(-3.6, 5.05, -66.55),
		Vector3(0.36, 0.24, 0.08),
		_mat_wood,
		"ch4_plaque",
		"clue.ch4_plaque",
		"vo.ch4.jizo_plaque",
		4
	)

	# Giant stylized Japanese cedar trees (sugi) framing the sanctuary (Koyasan mood)
	for side in [-1.0, 1.0]:
		for i in 5:
			var z: float = -62.0 - float(i) * 6.5
			var x: float = side * 7.4
			var s: float = 0.92 + float((i + (1 if side > 0 else 0)) % 3) * 0.14
			_disable_shadows_recursive(_spawn_glb(root, GLB_CEDAR, "Cedar_%d_%d" % [int(side), i], Vector3(x, 4.2, z), Vector3(0.0, float(i) * 53.0, 0.0), Vector3(s, s, s)))
			_add_invisible_wall(root, "CedarCol_%d_%d" % [int(side), i], Vector3(x, 6.2, z), Vector3(1.0, 4.2, 1.0))

	# Gate Ch.4 -> Ch.5 (unlocked after lighting 3 stone lanterns) + flanking walls preventing bypass
	var ch5_barrier := _add_box(root, "PierGateBarrier", Vector3(0.0, 5.3, -91.5), Vector3(3.4, 2.2, 0.22), _mat_vermilion, true)
	_add_invisible_wall(root, "Ch4_GateFlankW", Vector3(-5.35, 5.6, -91.5), Vector3(7.3, 2.8, 0.4))
	_add_invisible_wall(root, "Ch4_GateFlankE", Vector3(5.35, 5.6, -91.5), Vector3(7.3, 2.8, 0.4))
	var ch5_gate := ChapterGate.new()
	ch5_gate.name = "Gate_Ch4_To_Ch5"
	ch5_gate.position = Vector3(0.0, 5.3, -91.0)
	ch5_gate.target_chapter = 5
	ch5_gate.target_spawn_id = "ch5_tracks"
	ch5_gate.target_title_key = "chapter.5.title"
	ch5_gate.target_time_of_day = "night"
	ch5_gate.vo_on_enter_key = "vo.ch5.tracks"
	ch5_gate.locked = true
	ch5_gate.barrier_mesh = ch5_barrier
	ch5_gate.highlight_mesh = ch5_barrier
	_add_area_box(ch5_gate, Vector3(3.4, 2.2, 1.0))
	root.add_child(ch5_gate)

	# 3 Stone Lantern objectives
	_spawn_stone_lantern(root, "StoneLantern_1", Vector3(-6.2, 4.2, -66.0), ch5_gate)
	_spawn_stone_lantern(root, "StoneLantern_2", Vector3(6.2, 4.2, -75.0), ch5_gate)
	_spawn_stone_lantern(root, "StoneLantern_3", Vector3(-5.8, 4.2, -85.5), ch5_gate)

	# Punctual AnomalyAI patrolling center sanctuary
	anomaly_ch4 = ANOMALY_SCENE.instantiate() as AnomalyAI
	anomaly_ch4.name = "Anomaly_Sanctuary"
	anomaly_ch4.position = Vector3(0.0, 4.2, -72.0)
	anomaly_ch4.patrol_points = [
		Vector3(0.0, 4.2, -66.0),
		Vector3(2.2, 4.2, -75.0),
		Vector3(-1.8, 4.2, -84.0),
		Vector3(1.8, 4.2, -75.0),
	]
	anomaly_ch4.set_active(false)
	root.add_child(anomaly_ch4)

func _build_ch5_submerged_tracks() -> void:
	chapter_spawns[5] = {"pos": Vector3(0.0, 4.45, -93.2), "yaw": 0.0, "tod": "night", "title": "chapter.5.title"}

	var root := Node3D.new()
	root.name = "Ch5_SubmergedTracks"
	add_child(root)
	chapter_roots[5] = root

	# Flush descent from sanctuary (z=-92.0, y=4.20) to seaside submerged tracks (z=-108.0, y=-0.15)
	var pier_z0: float = -92.0
	var pier_z1: float = -108.0
	var pier_y0: float = 4.20
	var pier_y1: float = -0.15
	var slope_len: float = absf(pier_z1 - pier_z0)
	var slope_drop: float = pier_y0 - pier_y1
	var slope_diag: float = sqrt(slope_len * slope_len + slope_drop * slope_drop)
	var pier_thick: float = 0.40
	var pitch: float = -atan2(slope_drop, slope_len)
	var pier_mid := Vector3(0.0, (pier_y0 + pier_y1) * 0.5, (pier_z0 + pier_z1) * 0.5)
	var pier_center := pier_mid - Vector3(0.0, cos(pitch), sin(pitch)) * (pier_thick * 0.5)
	var ramp := _add_box(root, "PierRamp", pier_center, Vector3(6.5, pier_thick, slope_diag + 0.16), _mat_asphalt, true)
	ramp.rotation.x = pitch
	_add_invisible_wall(root, "Ch5_GuardBack", Vector3(0.0, 5.4, -91.9), Vector3(7.0, 2.6, 0.3))
	_add_invisible_wall(root, "Ch5_GuardRampL", Vector3(-3.35, 2.6, -100.0), Vector3(0.3, 6.2, 16.4))
	_add_invisible_wall(root, "Ch5_GuardRampR", Vector3(3.35, 2.6, -100.0), Vector3(0.3, 6.2, 16.4))

	# Shimonada-style lonely platform by the dark sea
	_add_box(root, "EndPlatform", Vector3(0.0, -0.4, -116.0), Vector3(8.5, 0.5, 16.0), _mat_asphalt, true)
	_add_invisible_wall(root, "Ch5_GuardEndL", Vector3(-4.35, 1.0, -116.0), Vector3(0.3, 2.8, 16.4))
	_add_invisible_wall(root, "Ch5_GuardEndR", Vector3(4.35, 1.0, -116.0), Vector3(0.3, 2.8, 16.4))
	_add_invisible_wall(root, "Ch5_GuardEndNorth", Vector3(0.0, 1.0, -124.1), Vector3(9.0, 2.8, 0.3))
	_add_surface_zone(root, "ShallowTrackSurface", Vector3(0.0, -0.1, -118.0), Vector3(8.2, 0.4, 14.0), "agua_somera", false)
	# Solitary cool fluorescent canopy light (with grounded support posts + bench + tetrapods)
	_add_box(root, "EndCanopy", Vector3(-2.6, 2.8, -113.0), Vector3(3.0, 0.16, 6.2), _mat_white_bridge, true)
	_add_box(root, "EndCanopyPostA", Vector3(-3.85, 1.32, -110.3), Vector3(0.18, 2.95, 0.18), _mat_metal, true)
	_add_box(root, "EndCanopyPostB", Vector3(-3.85, 1.32, -115.7), Vector3(0.18, 2.95, 0.18), _mat_metal, true)
	_disable_shadows_recursive(_spawn_glb(root, GLB_BENCH, "EndBench", Vector3(-3.2, -0.15, -113.0), Vector3(0.0, 90.0, 0.0)))
	_spawn_lore_note(
		root,
		"Ch5_BenchNote",
		Vector3(-2.95, 0.42, -113.0),
		Vector3(0.26, 0.04, 0.22),
		_mat_stucco,
		"ch5_note",
		"clue.ch5_note",
		"vo.ch5.bench_note",
		5
	)
	for i in 4:
		_disable_shadows_recursive(_spawn_glb(root, GLB_TETRAPOD, "Tetrapod_Ch5_%d" % i, Vector3(6.2 + float(i % 2) * 1.4, -0.78, -111.5 - float(i) * 3.0), Vector3(0.0, float(i) * 53.0, 0.0)))
	# Subtle atmospheric dawn preview trigger as player steps onto the submerged-track platform
	var dawn_trig := Area3D.new()
	dawn_trig.name = "Ch5_DawnTransitionTrigger"
	dawn_trig.position = Vector3(0.0, 0.9, -111.5)
	dawn_trig.collision_layer = 0
	dawn_trig.collision_mask = 2
	_add_area_box(dawn_trig, Vector3(8.0, 2.6, 1.5))
	dawn_trig.body_entered.connect(func(body: Node3D) -> void:
		if body.is_in_group("player") and GameState.current_chapter == 5:
			EventBus.time_of_day_requested.emit("dawn", false)
	)
	root.add_child(dawn_trig)
	var fluo := _add_practical_light(Vector3(-2.4, 2.5, -113.0), Color(0.68, 0.92, 1.0), 2.0, 10.5)
	if ambient_vfx:
		ambient_vfx.bind_fluorescent_light(fluo)

	# Submerged rails slipping straight into the coastal water
	_add_box(root, "SubmergedRailA", Vector3(-0.7, -0.12, -121.0), Vector3(0.14, 0.12, 22.0), _mat_metal, false)
	_add_box(root, "SubmergedRailB", Vector3(0.7, -0.12, -121.0), Vector3(0.14, 0.12, 22.0), _mat_metal, false)

	# Final Dawn Interaction Gate at water's edge
	var dawn_marker := _add_box(root, "DawnMarker", Vector3(0.0, 0.95, -122.8), Vector3(2.2, 1.9, 0.2), _mat_yellow, false)
	var finale_gate := ChapterGate.new()
	finale_gate.name = "Gate_Finale_Dawn"
	finale_gate.position = Vector3(0.0, 0.95, -122.2)
	finale_gate.target_chapter = 5
	finale_gate.target_spawn_id = "ch5_tracks"
	finale_gate.target_title_key = "chapter.5.title"
	finale_gate.locked = false
	finale_gate.triggers_finale = true
	finale_gate.barrier_mesh = dawn_marker
	finale_gate.highlight_mesh = dawn_marker
	_add_area_box(finale_gate, Vector3(2.8, 2.4, 1.6))
	root.add_child(finale_gate)

func _build_cover_alcove(parent: Node3D, node_name: String, pos: Vector3) -> void:
	_spawn_glb(parent, GLB_SHRINE_WALL, node_name + "_WallGLB", pos, Vector3.ZERO, Vector3(1.4, 1.42, 1.2))
	_add_invisible_wall(parent, node_name + "_Wall", pos + Vector3(0.0, 1.15, 0.0), Vector3(2.8, 2.3, 0.55))
	_spawn_glb(parent, GLB_JIZO, node_name + "_Jizo", pos + Vector3(0.0, 0.0, 0.65), Vector3.ZERO)
	var hide := HideSpot.new()
	hide.name = node_name + "_HideSpot"
	hide.position = pos + Vector3(0.0, 1.0, 1.05)
	_add_area_box(hide, Vector3(2.4, 2.0, 1.4))
	parent.add_child(hide)

func _spawn_furin(parent: Node3D, node_name: String, pos: Vector3, order: int, pitch: float, gate: Node3D) -> void:
	var f_glb := _spawn_glb(parent, GLB_FURIN, node_name + "_GLB", pos - Vector3(0.0, 1.15, 0.0), Vector3.ZERO, Vector3(2.0, 2.0, 2.0))
	var bell := f_glb.find_child("GlassDome", true, false) as MeshInstance3D
	var furin := FurinChime.new()
	furin.name = node_name
	furin.position = pos
	furin.required_order = order
	furin.pitch_mult = pitch
	furin.gate_to_unlock = gate
	furin.highlight_mesh = bell
	_add_area_box(furin, Vector3(0.9, 1.4, 0.9))
	parent.add_child(furin)

func _spawn_stone_lantern(parent: Node3D, node_name: String, pos: Vector3, gate: Node3D) -> void:
	var toro_glb := _spawn_glb(parent, GLB_TORO, node_name + "_GLB", pos, Vector3.ZERO, Vector3(1.15, 1.15, 1.15))
	_add_invisible_wall(parent, node_name + "_Base", pos + Vector3(0.0, 0.85, 0.0), Vector3(0.75, 1.7, 0.75))
	var flame := toro_glb.find_child("Firebox", true, false) as MeshInstance3D
	var light := OmniLight3D.new()
	light.position = pos + Vector3(0.0, 1.42, 0.0)
	light.light_color = Color(1.0, 0.72, 0.34)
	light.light_energy = 0.0
	light.omni_range = 9.0
	light.visible = false
	parent.add_child(light)

	var sl := StoneLantern.new()
	sl.name = node_name
	sl.position = pos + Vector3(0.0, 1.25, 0.0)
	sl.flame_light = light
	sl.flame_mesh = flame
	sl.gate_to_unlock = gate
	sl.highlight_mesh = flame
	_add_area_box(sl, Vector3(1.4, 2.0, 1.4))
	parent.add_child(sl)

func _build_torii(parent: Node3D, pos: Vector3) -> void:
	_spawn_glb(parent, GLB_TORII, "ToriiGateGLB", pos, Vector3.ZERO)
	_add_invisible_wall(parent, "ToriiPillarL", pos + Vector3(-2.0, 2.1, 0.0), Vector3(0.42, 4.2, 0.42))
	_add_invisible_wall(parent, "ToriiPillarR", pos + Vector3(2.0, 2.1, 0.0), Vector3(0.42, 4.2, 0.42))

func set_visible_for_chapter(active_ch: int) -> void:
	# Show active chapter + immediate next chapter for clean doorway sightlines while keeping draw calls low.
	for ch_key in chapter_roots.keys():
		var idx: int = int(ch_key)
		var node := chapter_roots[ch_key] as Node3D
		if node:
			node.visible = (idx == active_ch or idx == active_ch + 1)
	if _coastal_land_group:
		_coastal_land_group.visible = (active_ch <= 3)

func _build_crossing_gate_side(root: Node3D, node_name: String, pos: Vector3, yaw_deg: float, passing_train_ref: PassingTrain) -> void:
	var xgate := CrossingGate.new()
	xgate.name = node_name
	xgate.position = pos
	xgate.rotation_degrees.y = yaw_deg
	var mast_glb := _spawn_glb(xgate, GLB_CROSSING, "CrossingMastGLB", Vector3.ZERO, Vector3.ZERO)

	# Extract EXACT Blender-exported glTF materials so bar stripes match the mast 100% identically
	var yellow_mat: Material = _mat_yellow
	var black_mat: Material = _mat_black_stripe
	for mi_node in mast_glb.find_children("*", "MeshInstance3D", true, false):
		var mi := mi_node as MeshInstance3D
		if mi.mesh:
			for s in mi.mesh.get_surface_count():
				var sm := mi.mesh.surface_get_material(s)
				if sm:
					if "Yellow" in sm.resource_name:
						yellow_mat = sm
					elif "Black" in sm.resource_name:
						black_mat = sm

	_add_box(xgate, "LeftPost", Vector3(-6.8, 1.05, 0.0), Vector3(0.20, 2.1, 0.20), yellow_mat, true)
	# Fixed shoulder fences matching outer road edges 1:1 on this side of the tracks
	_add_box(xgate, "FenceW", Vector3(-8.6, 0.65, 0.0), Vector3(3.6, 1.3, 0.16), _mat_metal, true)
	_add_box(xgate, "FenceE", Vector3(1.8, 0.65, 0.0), Vector3(3.6, 1.3, 0.16), _mat_metal, true)

	var pivot := Node3D.new()
	pivot.name = "BarPivot"
	pivot.position = Vector3(0.0, 1.20, 0.0)
	var seg_count: int = 12
	var bar_total_w: float = 6.8
	var seg_w: float = bar_total_w / float(seg_count)
	for s_i in seg_count:
		var sx: float = -seg_w * (float(s_i) + 0.5)
		var smat: Material = yellow_mat if s_i % 2 == 0 else black_mat
		_add_box(pivot, "BarSeg_%d" % s_i, Vector3(sx, 0.0, 0.0), Vector3(seg_w, 0.16, 0.12), smat, false)
	pivot.rotation_degrees.z = -78.0
	xgate.add_child(pivot)
	xgate.bar_pivot = pivot

	# Full-height dynamic blocker active while gate is lowered (stops standing & crouched players)
	var blocker_body := StaticBody3D.new()
	blocker_body.name = "BlockerBody"
	blocker_body.position = Vector3(-3.4, 1.15, 0.0)
	blocker_body.collision_layer = 1
	blocker_body.collision_mask = 0
	var blocker_col := CollisionShape3D.new()
	blocker_col.name = "BlockerShape"
	var blocker_box := BoxShape3D.new()
	blocker_box.size = Vector3(6.8, 2.3, 0.32)
	blocker_col.shape = blocker_box
	blocker_col.disabled = true
	blocker_body.add_child(blocker_col)
	xgate.add_child(blocker_body)
	xgate.blocker_shape = blocker_col

	# Red warning bulbs facing outward toward approaching players on this side
	var bulb_mesh := SphereMesh.new()
	bulb_mesh.radius = 0.13
	bulb_mesh.height = 0.26
	var bulb_a := MeshInstance3D.new()
	bulb_a.name = "RedBulbA"
	bulb_a.mesh = bulb_mesh
	bulb_a.position = Vector3(-0.22, 2.15, 0.14)
	xgate.add_child(bulb_a)
	var bulb_b := MeshInstance3D.new()
	bulb_b.name = "RedBulbB"
	bulb_b.mesh = bulb_mesh
	bulb_b.position = Vector3(0.22, 2.15, 0.14)
	xgate.add_child(bulb_b)
	var rla := OmniLight3D.new()
	rla.position = Vector3(-0.22, 2.15, 0.32)
	rla.light_color = Color(1.0, 0.15, 0.12)
	rla.omni_range = 5.0
	rla.light_energy = 0.0
	rla.visible = false
	xgate.add_child(rla)
	var rlb := OmniLight3D.new()
	rlb.position = Vector3(0.22, 2.15, 0.32)
	rlb.light_color = Color(1.0, 0.15, 0.12)
	rlb.omni_range = 5.0
	rlb.light_energy = 0.0
	rlb.visible = false
	xgate.add_child(rlb)
	xgate.red_light_a = rla
	xgate.red_light_b = rlb
	xgate.red_bulb_a = bulb_a
	xgate.red_bulb_b = bulb_b
	xgate.passing_train = passing_train_ref
	root.add_child(xgate)

func _spawn_lore_note(parent: Node3D, node_name: String, pos: Vector3, size: Vector3, mat: Material, clue_id: String, clue_key: String, vo_key: String, unlock_page: int) -> void:
	var note_mesh := _add_box(parent, node_name + "_Mesh", pos, size, mat, false)
	note_mesh.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	var note := LoreNote.new()
	note.name = node_name
	note.position = pos
	note.clue_id = clue_id
	note.clue_key = clue_key
	note.vo_key = vo_key
	note.unlock_diary_page = unlock_page
	note.highlight_mesh = note_mesh
	_add_area_box(note, Vector3(maxf(size.x * 2.4, 0.75), maxf(size.y * 2.4, 0.75), maxf(size.z * 2.4, 0.75)))
	parent.add_child(note)

func _disable_shadows_recursive(node: Node3D) -> void:
	if node is GeometryInstance3D:
		(node as GeometryInstance3D).cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	for child in node.find_children("*", "GeometryInstance3D", true, false):
		(child as GeometryInstance3D).cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF

func _spawn_glb(parent: Node3D, scene: PackedScene, node_name: String, pos: Vector3, rot_deg: Vector3, scale_vec: Vector3 = Vector3.ONE) -> Node3D:
	var inst := scene.instantiate() as Node3D
	inst.name = node_name
	inst.position = pos
	inst.rotation_degrees = rot_deg
	inst.scale = scale_vec
	parent.add_child(inst)
	return inst

func _add_lamp_post(parent: Node3D, pos: Vector3, color: Color, energy: float, rng: float) -> void:
	_add_box(parent, "LampPost", pos + Vector3(0.0, 1.85, 0.0), Vector3(0.14, 3.7, 0.14), _mat_dark_wood, true)
	var bulb := _add_box(parent, "LampBulb", pos + Vector3(0.0, 3.75, 0.0), Vector3(0.32, 0.32, 0.32), _make_mat(color, 0.4, 0.0), false)
	bulb.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	_add_practical_light(pos + Vector3(0.0, 3.55, 0.0), color, energy, rng)

func _add_practical_light(pos: Vector3, color: Color, energy: float, rng: float) -> OmniLight3D:
	var light := OmniLight3D.new()
	light.position = pos
	light.light_color = color
	light.light_energy = energy
	light.omni_range = rng
	light.omni_attenuation = 1.65
	light.set_meta("base_energy", energy)
	practical_lights_root.add_child(light)
	return light

func _add_box(parent: Node3D, node_name: String, pos: Vector3, size: Vector3, mat: Material, with_collision: bool) -> MeshInstance3D:
	var mesh_inst := MeshInstance3D.new()
	mesh_inst.name = node_name
	var box := BoxMesh.new()
	box.size = size
	mesh_inst.mesh = box
	mesh_inst.material_override = mat
	mesh_inst.position = pos
	parent.add_child(mesh_inst)

	if with_collision:
		var body := StaticBody3D.new()
		body.collision_layer = 1
		body.collision_mask = 0
		var col := CollisionShape3D.new()
		var shape := BoxShape3D.new()
		shape.size = size
		col.shape = shape
		body.add_child(col)
		mesh_inst.add_child(body)
	return mesh_inst

func _add_invisible_wall(parent: Node3D, node_name: String, pos: Vector3, size: Vector3) -> void:
	var body := StaticBody3D.new()
	body.name = node_name
	body.position = pos
	body.collision_layer = 1
	body.collision_mask = 0
	var col := CollisionShape3D.new()
	var shape := BoxShape3D.new()
	shape.size = size
	col.shape = shape
	body.add_child(col)
	parent.add_child(body)

func _add_surface_zone(parent: Node3D, node_name: String, pos: Vector3, size: Vector3, surface_name: String, stairs: bool) -> void:
	var tag := SurfaceTag.new()
	tag.name = node_name
	tag.position = pos
	tag.surface_name = surface_name
	tag.is_stairs = stairs
	_add_area_box(tag, size)
	parent.add_child(tag)

func _add_area_box(area: Area3D, size: Vector3) -> void:
	var col := CollisionShape3D.new()
	var shape := BoxShape3D.new()
	shape.size = size
	col.shape = shape
	area.add_child(col)
