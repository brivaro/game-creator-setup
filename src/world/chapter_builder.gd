class_name ChapterBuilder
extends Node3D
## Complete 5-chapter world builder for Summer Tide (1u = 1m).
## Uses real CC0 1K Poly Haven PBR textures via PBRLibrary (triplanar-mapped),
## 360-degree CoastalBackdrop terrain/mountains/lighthouse/islands (zero horizon voids),
## expanded ~260m linear route + 56m coastal bridge, real stepped stone stairs,
## irrigation canal, terraced rice paddies, and rich environmental storytelling.

const WATER_SHADER: Shader = preload("res://assets/shaders/water_caustics.gdshader")
const PUDDLE_SHADER: Shader = preload("res://assets/shaders/puddle_soft.gdshader")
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
var train_rig: TrainRig
var _pbr: PBRLibrary
var _coastal_land_group: Node3D
var _train_scenery: TrainScenery
var _backdrop: CoastalBackdrop

var _mat_asphalt: StandardMaterial3D
var _mat_wet_asphalt: StandardMaterial3D
var _mat_cobble: StandardMaterial3D
var _mat_gravel: StandardMaterial3D
var _mat_wood: StandardMaterial3D
var _mat_dark_wood: StandardMaterial3D
var _mat_metal: StandardMaterial3D
var _mat_rail_steel: StandardMaterial3D
var _mat_corrugated: StandardMaterial3D
var _mat_stucco: StandardMaterial3D
var _mat_roof: StandardMaterial3D
var _mat_grass: StandardMaterial3D
var _mat_forest: StandardMaterial3D
var _mat_bark: StandardMaterial3D
var _mat_vermilion: StandardMaterial3D
var _mat_yellow: StandardMaterial3D
var _mat_black_stripe: StandardMaterial3D
var _mat_white_bridge: StandardMaterial3D
var _mat_sand: StandardMaterial3D
var _mat_glass: StandardMaterial3D
var _mat_shoji_glow: StandardMaterial3D

func build_world() -> void:
	_pbr = PBRLibrary.new()
	_init_materials()

	practical_lights_root = Node3D.new()
	practical_lights_root.name = "PracticalLights"
	add_child(practical_lights_root)

	ambient_vfx = AmbientVFX.new()
	ambient_vfx.name = "AmbientVFX"
	add_child(ambient_vfx)

	_backdrop = CoastalBackdrop.new()
	_backdrop.name = "CoastalBackdrop360"
	add_child(_backdrop)
	_backdrop.build(_pbr)

	_train_scenery = TrainScenery.new()
	_train_scenery.name = "Ch1_TrainScenery"
	_train_scenery.position = Vector3.ZERO
	add_child(_train_scenery)

	_build_ocean_and_seabed()
	_build_ch1_train()
	_build_ch2_station_crossing_bridge()
	_build_ch3_stairs_and_chime_street()
	_build_ch4_cedar_sanctuary()
	_build_ch5_submerged_tracks()

func _init_materials() -> void:
	_mat_asphalt = _pbr.get_mat("asphalt", Color(0.84, 0.86, 0.90), Vector3(0.28, 0.28, 0.28), 0.86, 0.0, 1.0, true)
	_mat_wet_asphalt = _pbr.make_wet_asphalt(Vector3(0.30, 0.30, 0.30))
	_mat_cobble = _pbr.get_mat("cobble", Color(0.92, 0.90, 0.86), Vector3(0.42, 0.42, 0.42), 0.80, 0.0, 1.35, true)
	_mat_gravel = _pbr.get_mat("gravel", Color(0.88, 0.84, 0.78), Vector3(0.45, 0.45, 0.45), 0.94, 0.0, 1.25, true)
	_mat_wood = _pbr.get_mat("wood", Color(0.94, 0.88, 0.80), Vector3(0.48, 0.48, 0.48), 0.78, 0.0, 1.1, true)
	_mat_dark_wood = _pbr.get_mat("dark_wood", Color(0.76, 0.70, 0.64), Vector3(0.50, 0.50, 0.50), 0.82, 0.0, 1.1, true)
	_mat_metal = _pbr.make_smooth_steel(Color(0.56, 0.60, 0.66), 0.34, 0.72)
	_mat_rail_steel = _pbr.make_rail_steel()
	_mat_corrugated = _pbr.get_mat("concrete", Color(0.84, 0.85, 0.86), Vector3(0.22, 0.22, 0.22), 0.68, 0.12, 0.55, true)
	_mat_stucco = _pbr.get_mat("stucco", Color(0.96, 0.94, 0.89), Vector3(0.32, 0.32, 0.32), 0.88, 0.0, 0.85, true)
	_mat_roof = _pbr.get_mat("roof", Color(0.78, 0.82, 0.88), Vector3(0.42, 0.42, 0.42), 0.54, 0.08, 1.3, true)
	_mat_grass = _pbr.get_mat("grass", Color(0.82, 0.96, 0.74), Vector3(0.14, 0.14, 0.14), 0.94, 0.0, 1.0, true)
	_mat_forest = _pbr.get_mat("forest", Color(0.68, 0.78, 0.62), Vector3(0.18, 0.18, 0.18), 0.95, 0.0, 1.1, true)
	_mat_bark = _pbr.get_mat("bark", Color(0.72, 0.62, 0.54), Vector3(0.42, 0.42, 0.42), 0.92, 0.0, 1.3, true)
	_mat_white_bridge = _pbr.get_mat("concrete", Color(0.97, 0.97, 0.96), Vector3(0.24, 0.24, 0.24), 0.62, 0.06, 0.75, true)
	_mat_sand = _pbr.get_mat("sand", Color(0.94, 0.90, 0.78), Vector3(0.12, 0.12, 0.12), 0.92, 0.0, 0.9, true)

	_mat_vermilion = _make_mat(Color(0.80, 0.17, 0.12), 0.46, 0.08)
	_mat_yellow = _make_mat(Color(0.94, 0.78, 0.16), 0.46, 0.14)
	_mat_black_stripe = _make_mat(Color(0.08, 0.08, 0.09), 0.56, 0.22)
	_mat_glass = _make_mat(Color(0.72, 0.88, 0.96, 0.22), 0.08, 0.12)
	_mat_glass.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	_mat_shoji_glow = StandardMaterial3D.new()
	_mat_shoji_glow.albedo_color = Color(1.0, 0.86, 0.60)
	_mat_shoji_glow.emission_enabled = true
	_mat_shoji_glow.emission = Color(1.0, 0.72, 0.34)
	_mat_shoji_glow.emission_energy_multiplier = 1.65

func _make_mat(color: Color, roughness: float, metallic: float) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = color
	m.roughness = roughness
	m.metallic = metallic
	return m

func _build_ocean_and_seabed() -> void:
	# Vast seabed and coastal ocean stretching to the horizon behind all islands
	var bed := _add_box(self, "Seabed", Vector3(140.0, -3.2, -100.0), Vector3(720.0, 0.6, 680.0), _mat_sand, false)
	bed.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF

	_coastal_land_group = Node3D.new()
	_coastal_land_group.name = "CoastalLandGroup"
	add_child(_coastal_land_group)
	# Continuous grassy meadow ground beneath Ch2-Ch3 landward side (y_top=-0.06, zero clipping!)
	var emb := _add_box(_coastal_land_group, "LandEmbankment", Vector3(-34.0, -0.52, -42.0), Vector3(54.0, 0.92, 118.0), _mat_grass, false)
	emb.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF

	water_material = ShaderMaterial.new()
	water_material.shader = WATER_SHADER
	var plane := PlaneMesh.new()
	plane.size = Vector2(740.0, 700.0)
	plane.subdivide_width = 80
	plane.subdivide_depth = 80
	var water := MeshInstance3D.new()
	water.name = "CoastalOcean"
	water.mesh = plane
	water.material_override = water_material
	water.position = Vector3(140.0, -0.75, -100.0)
	water.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(water)

# ==============================================================================
# CHAPTER 1 — EL TREN COSTERO (Enoden green/cream livery + warm oak interior!)
# ==============================================================================
func _build_ch1_train() -> void:
	chapter_spawns[1] = {"pos": Vector3(0.0, 0.0, 6.0), "yaw": 0.0, "tod": "midday", "title": "chapter.1.title"}

	var train := TrainRig.new()
	train.name = "Ch1_CoastalTrain"
	train.position = Vector3(0.0, 0.0, 214.0)
	train_rig = train
	add_child(train)
	chapter_roots[1] = train

	var L: float = 16.0
	var half_l: float = L * 0.5

	# Enoden-inspired Coastal Train materials (matching user reference!)
	var ext_green := _make_mat(Color(0.07, 0.44, 0.25), 0.38, 0.14)
	var ext_cream := _make_mat(Color(0.95, 0.89, 0.68), 0.42, 0.08)
	var ext_stripe := _make_mat(Color(0.86, 0.78, 0.46), 0.40, 0.10)
	var int_cream := _make_mat(Color(0.96, 0.93, 0.84), 0.68, 0.0)
	var oak_floor := _pbr.get_mat("wood", Color(1.0, 0.84, 0.60), Vector3(0.52, 0.52, 0.52), 0.52, 0.0, 0.65, true)
	var seat_emerald := _make_mat(Color(0.11, 0.39, 0.22), 0.86, 0.0)
	var brass_mat := _make_mat(Color(0.84, 0.68, 0.28), 0.30, 0.78)
	var chrome_mat := _pbr.make_smooth_steel(Color(0.80, 0.83, 0.86), 0.22, 0.85)
	var roof_mat := _make_mat(Color(0.62, 0.66, 0.68), 0.54, 0.22)
	var bogie_mat := _make_mat(Color(0.14, 0.15, 0.17), 0.68, 0.55)
	var lamp_glow := StandardMaterial3D.new()
	lamp_glow.albedo_color = Color(1.0, 0.97, 0.88)
	lamp_glow.emission_enabled = true
	lamp_glow.emission = Color(1.0, 0.93, 0.76)
	lamp_glow.emission_energy_multiplier = 2.0

	# Interior warm honey-oak wood floor & bright cream ceiling
	_add_box(train, "TrainFloor", Vector3(0.0, -0.15, 0.0), Vector3(3.05, 0.30, L), oak_floor, true)
	_add_surface_zone(train, "TrainSurface", Vector3(0.0, 0.1, 0.0), Vector3(2.85, 0.4, L - 0.4), "madera_hueca", false)
	_add_box(train, "TrainCeiling", Vector3(0.0, 2.46, 0.0), Vector3(3.10, 0.14, L), int_cream, true)

	# Exterior green & cream Enoden-style shell + rooftop AC pod + diamond pantograph!
	_add_box(train, "ExtRoofCap", Vector3(0.0, 2.60, 0.0), Vector3(3.26, 0.16, L + 0.18), ext_green, false)
	_add_box(train, "ExtRoofDeck", Vector3(0.0, 2.74, 0.0), Vector3(2.55, 0.14, L - 1.2), roof_mat, false)
	_add_box(train, "ExtACPod", Vector3(0.0, 2.94, 0.8), Vector3(1.55, 0.30, 3.8), roof_mat, false)
	# Simple crisp pantograph diamond on roof front
	for sx in [-0.45, 0.45]:
		var pa := _add_box(train, "PantL_%d" % int(sx * 10), Vector3(sx, 3.32, -4.6), Vector3(0.04, 1.05, 0.04), bogie_mat, false)
		pa.rotation_degrees = Vector3(32.0, 0.0, 0.0)
		var pb := _add_box(train, "PantR_%d" % int(sx * 10), Vector3(sx, 3.32, -3.6), Vector3(0.04, 1.05, 0.04), bogie_mat, false)
		pb.rotation_degrees = Vector3(-32.0, 0.0, 0.0)
	_add_box(train, "PantBar", Vector3(0.0, 3.82, -4.1), Vector3(1.35, 0.05, 0.08), bogie_mat, false)

	# Dual steel under-frame bogies with round wheel axles
	for bz in [-5.0, 5.0]:
		_add_box(train, "Bogie_%d" % int(bz), Vector3(0.0, -0.34, bz), Vector3(2.1, 0.24, 2.6), bogie_mat, false)

	# Side walls: warm cream interior, iconic Enoden green/cream exterior livery (ZERO coplanar overlap!)
	for side_s in [-1.0, 1.0]:
		var tag := "L" if side_s < 0.0 else "R"
		_add_box(train, "ExtWallLow_%s" % tag, Vector3(side_s * 1.56, 0.53, 0.0), Vector3(0.08, 1.06, L), ext_green, false)
		_add_box(train, "ExtStripe_%s" % tag, Vector3(side_s * 1.612, 0.90, 0.0), Vector3(0.022, 0.14, L), ext_stripe, false)
		_add_box(train, "ExtBandTop_%s" % tag, Vector3(side_s * 1.56, 2.20, 0.0), Vector3(0.08, 0.58, L), ext_cream, false)
		_add_box(train, "IntWallLow_%s" % tag, Vector3(side_s * 1.46, 0.53, 0.0), Vector3(0.10, 1.06, L - 0.38), int_cream, true)
		_add_box(train, "IntWallTop_%s" % tag, Vector3(side_s * 1.46, 2.155, 0.0), Vector3(0.10, 0.47, L - 0.38), int_cream, true)
		var glass := _add_box(train, "Glass_%s" % tag, Vector3(side_s * 1.49, 1.49, 0.0), Vector3(0.03, 0.86, L - 0.42), _mat_glass, true)
		glass.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		for mz in [-6.0, -3.6, -1.2, 1.2, 3.6, 6.0]:
			_add_box(train, "Mullion_%s_%d" % [tag, int(mz * 10)], Vector3(side_s * 1.45, 1.49, mz), Vector3(0.09, 0.86, 0.14), chrome_mat, false)

	# Rear wall (green/cream exterior, warm cream interior, disjoint Z planes!)
	_add_box(train, "TrainBackExt", Vector3(0.0, 0.53, half_l + 0.06), Vector3(3.16, 1.06, 0.12), ext_green, false)
	_add_box(train, "TrainBackExtTop", Vector3(0.0, 1.795, half_l + 0.06), Vector3(3.16, 1.47, 0.12), ext_cream, false)
	_add_box(train, "TrainBack", Vector3(0.0, 1.195, half_l - 0.10), Vector3(2.96, 2.39, 0.18), int_cream, true)

	# Overhead brushed-chrome handrails, luggage racks & BRASS yellow commuter grab rings!
	_add_box(train, "RailL", Vector3(-0.76, 1.98, 0.0), Vector3(0.04, 0.04, L - 0.56), chrome_mat, false)
	_add_box(train, "RailR", Vector3(0.76, 1.98, 0.0), Vector3(0.04, 0.04, L - 0.56), chrome_mat, false)
	_add_box(train, "RackL", Vector3(-1.24, 1.90, 0.5), Vector3(0.32, 0.04, L - 3.0), chrome_mat, false)
	_add_box(train, "RackR", Vector3(1.24, 1.90, 0.5), Vector3(0.32, 0.04, L - 3.0), chrome_mat, false)
	for i in 7:
		var sz: float = -5.2 + float(i) * 1.75
		for sx in [-0.76, 0.76]:
			var pivot := Node3D.new()
			pivot.name = "Strap_%d_%d" % [i, int(sx * 10)]
			pivot.position = Vector3(sx, 1.96, sz)
			var cord := _add_box(pivot, "Cord", Vector3(0.0, -0.14, 0.0), Vector3(0.025, 0.24, 0.025), brass_mat, false)
			cord.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
			var ring := MeshInstance3D.new()
			var tor := TorusMesh.new()
			tor.inner_radius = 0.050
			tor.outer_radius = 0.068
			tor.rings = 10
			tor.ring_segments = 14
			ring.mesh = tor
			ring.material_override = brass_mat
			ring.position = Vector3(0.0, -0.30, 0.0)
			ring.rotation_degrees = Vector3(90.0, 0.0, 0.0)
			ring.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
			pivot.add_child(ring)
			train.add_child(pivot)
			train.strap_pivots.append(pivot)

	# Hanging coastal route-map placards tucked high so front station sightline stays 100% clear
	var placard_mat := _make_mat(Color(0.95, 0.94, 0.88), 0.78, 0.0)
	for az in [-3.0, 1.8]:
		_add_box(train, "AdBoard_%d" % int(az * 10), Vector3(0.0, 2.22, az), Vector3(1.10, 0.20, 0.04), placard_mat, false)
		_add_box(train, "AdFrame_%d" % int(az * 10), Vector3(0.0, 2.22, az), Vector3(1.16, 0.26, 0.02), chrome_mat, false)

	# Warm sunlit interior bounce fill lights (brings out honey-oak floor & warm cream ceiling!)
	for lz in [-3.2, 3.2]:
		var il := OmniLight3D.new()
		il.position = Vector3(0.0, 2.18, lz)
		il.light_color = Color(1.0, 0.90, 0.72)
		il.light_energy = 0.85
		il.omni_range = 8.5
		il.omni_attenuation = 1.2
		train.add_child(il)

	# Twin warm ceiling light diffusers running the full carriage length
	for lx in [-0.52, 0.52]:
		for lz in [-4.8, 0.0, 4.8]:
			var fixture := _add_box(train, "CeilLight_%d_%d" % [int(lx * 10), int(lz * 10)], Vector3(lx, 2.365, lz), Vector3(0.18, 0.04, 2.8), lamp_glow, false)
			fixture.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF

	# Front nose bulkhead — mathematically DISJOINT butt joints (ZERO coplanar Z-fighting!)
	# Opening: x=[-0.58, +0.58], y=[0.00, 2.04], bulkhead z=[-8.02, -7.82]
	_add_box(train, "FrontLowL", Vector3(-1.03, 0.53, -half_l + 0.08), Vector3(0.90, 1.06, 0.20), ext_green, true)
	_add_box(train, "FrontLowR", Vector3(1.03, 0.53, -half_l + 0.08), Vector3(0.90, 1.06, 0.20), ext_green, true)
	_add_box(train, "FrontPillarL", Vector3(-1.36, 1.55, -half_l + 0.08), Vector3(0.24, 0.98, 0.20), ext_cream, true)
	_add_box(train, "FrontPillarR", Vector3(1.36, 1.55, -half_l + 0.08), Vector3(0.24, 0.98, 0.20), ext_cream, true)
	_add_box(train, "FrontDoorSideL", Vector3(-0.65, 1.55, -half_l + 0.08), Vector3(0.14, 0.98, 0.20), ext_cream, true)
	_add_box(train, "FrontDoorSideR", Vector3(0.65, 1.55, -half_l + 0.08), Vector3(0.14, 0.98, 0.20), ext_cream, true)
	_add_box(train, "TrainFrontWallTop", Vector3(0.0, 2.215, -half_l + 0.08), Vector3(2.96, 0.35, 0.20), ext_cream, true)
	# Twin classic front headlights cleanly proud of outer nose (-8.02)
	for hx in [-0.95, 0.95]:
		_add_box(train, "Headlight_%d" % int(hx * 10), Vector3(hx, 0.44, -half_l - 0.07), Vector3(0.24, 0.20, 0.08), lamp_glow, false)

	# Plush emerald commuter benches + brushed chrome vertical grab poles
	_add_box(train, "SeatLeft", Vector3(-1.12, 0.28, 1.4), Vector3(0.62, 0.42, 9.6), seat_emerald, true)
	_add_box(train, "SeatLeftBack", Vector3(-1.36, 0.68, 1.4), Vector3(0.10, 0.56, 9.6), seat_emerald, false)
	_add_box(train, "SeatRight", Vector3(1.12, 0.28, 1.4), Vector3(0.62, 0.42, 9.6), seat_emerald, true)
	_add_box(train, "SeatRightBack", Vector3(1.36, 0.68, 1.4), Vector3(0.10, 0.56, 9.6), seat_emerald, false)
	for pz in [-3.4, 1.4, 6.2]:
		_add_box(train, "PoleL_%d" % int(pz * 10), Vector3(-0.78, 1.19, pz), Vector3(0.045, 2.38, 0.045), chrome_mat, false)
		_add_box(train, "PoleR_%d" % int(pz * 10), Vector3(0.78, 1.19, pz), Vector3(0.045, 2.38, 0.045), chrome_mat, false)

	# Early FTUE examinable postcard on left green seat
	_spawn_lore_note(
		train, "Ch1_SeatPostcard", Vector3(-1.02, 0.505, 4.4), Vector3(0.32, 0.02, 0.22),
		_mat_stucco, "ch1_postcard", "clue.ch1_postcard", "vo.ch1.postcard", 1
	)

	# Recessed framed sliding glass door INSIDE opening (z=[-7.95, -7.85], ZERO coplanar faces!)
	_add_box(train, "DoorFrameL", Vector3(-0.53, 1.02, -half_l + 0.10), Vector3(0.10, 2.04, 0.10), chrome_mat, true)
	_add_box(train, "DoorFrameR", Vector3(0.53, 1.02, -half_l + 0.10), Vector3(0.10, 2.04, 0.10), chrome_mat, true)
	_add_box(train, "DoorFrameTop", Vector3(0.0, 1.99, -half_l + 0.10), Vector3(0.96, 0.10, 0.10), chrome_mat, true)
	_add_box(train, "DoorFrameLow", Vector3(0.0, 0.49, -half_l + 0.10), Vector3(0.96, 0.96, 0.07), int_cream, true)
	var gate_glass := _add_box(train, "DoorFrameGlass", Vector3(0.0, 1.455, -half_l + 0.10), Vector3(0.96, 0.97, 0.03), _mat_glass, true)
	gate_glass.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	var gate_mesh := _add_box(train, "DoorHandle", Vector3(0.36, 1.04, -half_l + 0.17), Vector3(0.05, 0.24, 0.05), brass_mat, false)
	var gate := ChapterGate.new()
	gate.name = "Gate_Ch1_To_Ch2"
	gate.position = Vector3(0.0, 1.05, -half_l + 0.34)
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

# ==============================================================================
# CHAPTER 2 — APEADERO, CANAL, ARROZALES ESCALONADOS, CRUCE Y PUENTE BLANCO
# ==============================================================================
func _build_ch2_station_crossing_bridge() -> void:
	chapter_spawns[2] = {"pos": Vector3(0.0, 0.25, 13.5), "yaw": 0.0, "tod": "midday", "title": "chapter.2.title"}

	var root := Node3D.new()
	root.name = "Ch2_StationCrossingBridge"
	add_child(root)
	chapter_roots[2] = root

	# Extended station platform (z=[2.0, 15.0]) with tactile yellow safety strip
	_add_box(root, "Platform", Vector3(0.0, -0.25, 8.5), Vector3(12.0, 0.5, 13.0), _mat_white_bridge, true)
	_add_box(root, "TactileLine", Vector3(4.2, 0.015, 8.5), Vector3(0.45, 0.03, 12.2), _mat_yellow, false)
	_add_surface_zone(root, "PlatformSurface", Vector3(0.0, 0.1, 8.5), Vector3(11.8, 0.4, 12.8), "metal_estacion", false)
	_add_invisible_wall(root, "Ch2_GuardSouth", Vector3(0.0, 1.2, 15.1), Vector3(12.4, 2.6, 0.4))
	_add_invisible_wall(root, "Ch2_GuardPlatWest", Vector3(-6.1, 1.2, 8.5), Vector3(0.4, 2.6, 13.2))
	_add_invisible_wall(root, "Ch2_GuardPlatEast", Vector3(6.1, 1.2, 8.5), Vector3(0.4, 2.6, 13.2))

	# Corrugated station canopy with painted steel supports & hanging round clock
	_add_box(root, "StationCanopy", Vector3(-3.3, 3.35, 8.2), Vector3(4.6, 0.16, 11.2), _mat_corrugated, true)
	_add_box(root, "CanopyFascia", Vector3(-1.02, 3.30, 8.2), Vector3(0.14, 0.28, 11.2), _mat_vermilion, false)
	for cz in [3.8, 8.2, 12.6]:
		_add_box(root, "CanopyPost_%d" % int(cz * 10), Vector3(-4.8, 1.65, cz), Vector3(0.22, 3.3, 0.22), _mat_vermilion, true)
	_build_station_clock(root, Vector3(-1.45, 2.85, 6.2))

	# Coastal street z=[-39.0, 2.0] (41m long!)
	_add_box(root, "CoastalRoad", Vector3(0.0, -0.25, -18.5), Vector3(14.0, 0.5, 41.0), _mat_asphalt, true)
	_add_surface_zone(root, "RoadSurface", Vector3(0.0, 0.1, -18.5), Vector3(13.8, 0.4, 40.8), "asfalto", false)
	# Subtle painted road edge lines
	_add_box(root, "RoadLineW", Vector3(-5.8, 0.012, -18.5), Vector3(0.16, 0.02, 39.0), _mat_white_bridge, false)
	_add_box(root, "RoadLineE", Vector3(5.8, 0.012, -18.5), Vector3(0.16, 0.02, 16.0), _mat_white_bridge, false)
	_add_invisible_wall(root, "Ch2_GuardRoadWest", Vector3(-7.1, 1.2, -18.5), Vector3(0.4, 2.6, 41.4))
	# Split East guardrail cleanly around white coastal bridge mouth (z=[-25.8, -20.2])
	_add_invisible_wall(root, "Ch2_GuardRoadEastS", Vector3(7.1, 1.2, -9.1), Vector3(0.4, 2.6, 22.2))
	_add_invisible_wall(root, "Ch2_GuardRoadEastN", Vector3(7.1, 1.2, -32.4), Vector3(0.4, 2.6, 13.2))

	# Railway corridor at z=-8.5: continuous gravel bed, wooden sleepers ALL the way across & weathered iron rails!
	var rail_z: float = -8.5
	_add_box(root, "RailBed", Vector3(0.0, -0.20, rail_z), Vector3(114.0, 0.44, 3.6), _mat_gravel, true)
	_add_box(root, "CrossingPlankBed", Vector3(0.0, -0.005, rail_z), Vector3(13.8, 0.03, 3.2), _mat_wood, false)
	_add_surface_zone(root, "RailSurface", Vector3(0.0, 0.12, rail_z), Vector3(26.0, 0.4, 3.4), "grava_via", false)
	_add_box(root, "RailA", Vector3(0.0, 0.075, rail_z + 0.72), Vector3(114.0, 0.10, 0.10), _mat_rail_steel, false)
	_add_box(root, "RailB", Vector3(0.0, 0.075, rail_z - 0.72), Vector3(114.0, 0.10, 0.10), _mat_rail_steel, false)
	for si in range(-38, 39):
		var sx_pos: float = float(si) * 0.90
		var sleeper := _add_box(root, "Sleeper_%d" % si, Vector3(sx_pos, 0.022, rail_z), Vector3(0.24, 0.048, 2.24), _mat_dark_wood, false)
		sleeper.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	# West (-X hillside): real concrete tunnel portal carved into the mountain!
	# East (+X sea side): continuous white concrete railway viaduct piers extending toward the headland!
	_build_rail_tunnel_portal(root, "TunnelWest", Vector3(-34.5, 0.0, rail_z), 1.0)
	for vi in 5:
		var vx: float = 16.0 + float(vi) * 11.0
		_add_box(root, "RailViaductPier_%d" % vi, Vector3(vx, -1.65, rail_z), Vector3(1.2, 3.1, 3.2), _mat_white_bridge, false)

	# Crystal-clear irrigation canal running beside the western edge (env_02!)
	_add_box(root, "CanalBankOuter", Vector3(-11.4, -0.35, -18.5), Vector3(0.65, 0.85, 42.0), _mat_white_bridge, false)
	_add_box(root, "CanalBed", Vector3(-9.3, -0.78, -18.5), Vector3(4.2, 0.24, 42.0), _mat_sand, false)
	var canal_plane := PlaneMesh.new()
	canal_plane.size = Vector2(4.0, 41.0)
	var canal_water := MeshInstance3D.new()
	canal_water.name = "IrrigationCanalWater"
	canal_water.mesh = canal_plane
	canal_water.material_override = water_material
	canal_water.position = Vector3(-9.3, -0.22, -18.5)
	canal_water.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	root.add_child(canal_water)

	# 3-tier terraced rice paddies anchored DEEP into the ground (ZERO floating green slabs!)
	# Each terrace keeps lush grassy top + cobblestone tanada retaining wall reaching y=-1.0
	var terraces: Array[Array] = [
		[Vector3(-19.5, 0.08, 3.0), Vector2(14.0, 14.0), 520],
		[Vector3(-23.0, 0.78, -23.0), Vector2(20.0, 22.0), 820],
		[Vector3(-34.0, 1.88, -23.0), Vector2(16.0, 26.0), 680],
	]
	for ti in terraces.size():
		var t_top: Vector3 = terraces[ti][0] as Vector3
		var ts: Vector2 = terraces[ti][1] as Vector2
		var tc: int = int(terraces[ti][2])
		var wall_h: float = t_top.y - (-1.0)
		var wall := _add_box(root, "RiceWall_%d" % ti, Vector3(t_top.x, -1.0 + wall_h * 0.5 - 0.04, t_top.z), Vector3(ts.x + 1.4, wall_h, ts.y + 1.4), _mat_cobble, false)
		wall.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		var top_cap := _add_box(root, "RiceTerrace_%d" % ti, Vector3(t_top.x, t_top.y - 0.06, t_top.z), Vector3(ts.x + 1.1, 0.14, ts.y + 1.1), _mat_grass, false)
		top_cap.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		var grass := GrassField.new()
		grass.name = "RicePaddy_Tier_%d" % ti
		grass.position = Vector3(t_top.x, t_top.y, t_top.z)
		grass.area_size = ts
		grass.blade_count = tc
		root.add_child(grass)

	# Iconic 56m white coastal bridge (Tsunoshima reference) with OPEN scenic steel guardrails
	# (replaced solid opaque red walls so the glistening turquoise sea shines right through!)
	_add_box(root, "WhiteBridgeDeck", Vector3(35.0, -0.275, -23.0), Vector3(56.0, 0.55, 5.6), _mat_white_bridge, true)
	for side_z in [-25.62, -20.38]:
		var s_tag := "N" if side_z < -23.0 else "S"
		_add_box(root, "BridgeCurb_%s" % s_tag, Vector3(35.0, 0.14, side_z), Vector3(56.0, 0.28, 0.28), _mat_white_bridge, true)
		_add_invisible_wall(root, "BridgeCol_%s" % s_tag, Vector3(35.0, 0.65, side_z), Vector3(56.0, 1.3, 0.24))
		_add_box(root, "BridgeTopRail_%s" % s_tag, Vector3(35.0, 1.02, side_z), Vector3(56.0, 0.08, 0.09), _mat_white_bridge, false)
		_add_box(root, "BridgeMidRail_%s" % s_tag, Vector3(35.0, 0.62, side_z), Vector3(56.0, 0.055, 0.065), _mat_metal, false)
		for bi in 21:
			var bx_pos: float = 7.2 + float(bi) * 2.78
			_add_box(root, "BridgePost_%s_%d" % [s_tag, bi], Vector3(bx_pos, 0.62, side_z), Vector3(0.085, 0.84, 0.085), _mat_white_bridge, false)
	# Open end balustrade overlooking the bay
	_add_box(root, "BridgeEndCurb", Vector3(62.85, 0.14, -23.0), Vector3(0.28, 0.28, 5.5), _mat_white_bridge, true)
	_add_invisible_wall(root, "BridgeEndCol", Vector3(62.85, 0.65, -23.0), Vector3(0.24, 1.3, 5.5))
	_add_box(root, "BridgeEndTopRail", Vector3(62.85, 1.02, -23.0), Vector3(0.09, 0.08, 5.4), _mat_white_bridge, false)
	_add_box(root, "BridgeEndMidRail", Vector3(62.85, 0.62, -23.0), Vector3(0.065, 0.055, 5.4), _mat_metal, false)
	for epz in [-25.6, -24.3, -23.0, -21.7, -20.4]:
		_add_box(root, "BridgeEndPost_%d" % int(absf(epz * 10)), Vector3(62.85, 0.62, epz), Vector3(0.085, 0.84, 0.085), _mat_white_bridge, false)
	for i in 6:
		_add_box(root, "BridgePier_%d" % i, Vector3(13.0 + float(i) * 10.0, -2.0, -23.0), Vector3(1.2, 3.6, 4.8), _mat_white_bridge, true)

	# Passing Shiokaze train + twin synchronized crossing gates
	var passing_train := PassingTrain.new()
	passing_train.name = "ShiokazePassingTrain"
	passing_train.crossing_z = rail_z
	root.add_child(passing_train)
	_build_crossing_gate_side(root, "CrossingGate", Vector3(3.4, 0.0, rail_z + 1.95), 0.0, passing_train)
	_build_crossing_gate_side(root, "CrossingGateNorth", Vector3(-3.4, 0.0, rail_z - 1.95), 180.0, null)

	# Village edge houses, bikes, utility poles, sagging overhead wires, tetrapods & station props
	_add_lamp_post(root, Vector3(-4.2, 0.0, 1.2), Color(1.0, 0.78, 0.48), 2.2, 10.0)
	_add_lamp_post(root, Vector3(4.6, 0.0, -29.0), Color(1.0, 0.78, 0.48), 2.2, 10.0)
	_disable_shadows_recursive(_spawn_glb(root, GLB_BENCH, "StationBench", Vector3(-3.6, 0.0, 8.8), Vector3(0.0, 90.0, 0.0)))
	_disable_shadows_recursive(_spawn_glb(root, GLB_BENCH, "BridgeOverlookBench", Vector3(32.0, 0.0, -24.6), Vector3.ZERO))
	_disable_shadows_recursive(_spawn_glb(root, GLB_POLE, "UtilityPole_Ch2_A", Vector3(-6.2, 0.0, -1.5), Vector3.ZERO))
	_disable_shadows_recursive(_spawn_glb(root, GLB_POLE, "UtilityPole_Ch2_B", Vector3(-6.2, 0.0, -18.0), Vector3.ZERO))
	_disable_shadows_recursive(_spawn_glb(root, GLB_POLE, "UtilityPole_Ch2_C", Vector3(-6.2, 0.0, -34.5), Vector3.ZERO))
	_add_sagging_wires(root, Vector3(-6.2, 6.72, -1.5), Vector3(-6.2, 6.72, -18.0))
	_add_sagging_wires(root, Vector3(-6.2, 6.72, -18.0), Vector3(-6.2, 6.72, -34.5))

	# Small coastal houses along far western edge to frame the station
	_disable_shadows_recursive(_spawn_glb(root, GLB_HOUSE, "StationHouse_A", Vector3(-16.5, -0.05, -26.5), Vector3(0.0, 90.0, 0.0)))
	_disable_shadows_recursive(_spawn_glb(root, GLB_HOUSE, "StationHouse_B", Vector3(-16.5, -0.05, -33.5), Vector3(0.0, 90.0, 0.0)))
	_disable_shadows_recursive(_spawn_glb(root, GLB_CEDAR, "CoastalPine_A", Vector3(-13.8, -0.05, 11.2), Vector3(0.0, 22.0, 0.0), Vector3(1.1, 1.1, 1.1)))
	_disable_shadows_recursive(_spawn_glb(root, GLB_CEDAR, "CoastalPine_B", Vector3(-14.2, -0.05, -14.2), Vector3(0.0, 74.0, 0.0), Vector3(0.95, 1.05, 0.95)))

	_disable_shadows_recursive(_spawn_glb(root, GLB_BIKE, "MamachariBike_Ch2", Vector3(4.4, 0.0, -29.8), Vector3(0.0, -32.0, 0.0)))
	_spawn_lore_note(
		root, "Ch2_BikeNote", Vector3(4.4, 0.92, -29.8), Vector3(0.28, 0.22, 0.14),
		_mat_yellow, "ch2_bike", "clue.ch2_bike", "vo.ch2.bike_note", 2
	)
	for i in 9:
		_disable_shadows_recursive(_spawn_glb(root, GLB_TETRAPOD, "Tetrapod_Ch2_%d" % i, Vector3(8.2 + float(i % 2) * 1.45, -0.78, 12.0 - float(i) * 3.2), Vector3(0.0, float(i) * 47.0, 0.0)))

	# Puzzle 1 Gate: traditional Japanese wooden slatted sliding gate with iron lock (slides open!)
	var stair_barrier := _build_wooden_slatted_gate(root, "StairGateBarrier", Vector3(0.0, 0.0, -38.8), 3.4, 2.25, false)
	_add_invisible_wall(root, "Ch2_GateFlankW", Vector3(-4.4, 1.3, -38.8), Vector3(5.4, 2.6, 0.4))
	_add_invisible_wall(root, "Ch2_GateFlankE", Vector3(4.4, 1.3, -38.8), Vector3(5.4, 2.6, 0.4))
	var stair_gate := ChapterGate.new()
	stair_gate.name = "Gate_Ch2_To_Ch3"
	stair_gate.position = Vector3(0.0, 1.1, -38.4)
	stair_gate.target_chapter = 3
	stair_gate.target_spawn_id = "ch3_stairs"
	stair_gate.target_title_key = "chapter.3.title"
	stair_gate.target_time_of_day = "dusk"
	stair_gate.vo_on_enter_key = "vo.ch3.dusk_shift"
	stair_gate.locked = true
	stair_gate.is_sliding_gate = true
	stair_gate.barrier_mesh = stair_barrier
	_add_area_box(stair_gate, Vector3(3.6, 2.2, 1.0))
	root.add_child(stair_gate)

	# Timetable board + brass token (north side of crossing)
	_add_box(root, "TimetableBoard", Vector3(-4.4, 1.15, -14.8), Vector3(1.3, 2.3, 0.22), _mat_dark_wood, true)
	var token_mesh := _add_box(root, "TokenMesh", Vector3(-4.4, 1.35, -14.65), Vector3(0.24, 0.24, 0.08), _mat_yellow, false)
	var token := TokenPickup.new()
	token.name = "StationToken"
	token.position = Vector3(-4.4, 1.35, -14.55)
	token.highlight_mesh = token_mesh
	_add_area_box(token, Vector3(0.95, 1.2, 0.95))
	root.add_child(token)

	# Vending Machine (fictional Shiokaze beverages)
	var vend_glb := _spawn_glb(root, GLB_VENDING, "VendingMachineGLB", Vector3(3.8, 0.0, -32.2), Vector3.ZERO)
	var vend_mesh := vend_glb.find_child("Cabinet", true, false) as MeshInstance3D
	_add_invisible_wall(root, "VendingCollider", Vector3(3.8, 1.0, -32.2), Vector3(1.22, 2.0, 0.84))
	var vend := VendingMachine.new()
	vend.name = "VendingMachine"
	vend.position = Vector3(3.8, 1.05, -31.8)
	vend.gate_to_unlock = stair_gate
	vend.highlight_mesh = vend_mesh
	_add_area_box(vend, Vector3(1.6, 2.2, 1.3))
	root.add_child(vend)
	_add_practical_light(Vector3(3.8, 1.3, -31.2), Color(0.88, 0.96, 1.0), 1.9, 7.5)

# ==============================================================================
# CHAPTER 3 — ESCALERA REAL DE PIEDRA + MIRADOR + CALLE DE LAS CAMPANAS
# ==============================================================================
func _build_ch3_stairs_and_chime_street() -> void:
	chapter_spawns[3] = {"pos": Vector3(0.0, 0.25, -39.8), "yaw": 0.0, "tod": "dusk", "title": "chapter.3.title"}

	var root := Node3D.new()
	root.name = "Ch3_StairsAndChimeStreet"
	add_child(root)
	chapter_roots[3] = root

	# Landing flush with Ch2 road at z=-39.0
	_add_box(root, "StairLanding", Vector3(0.0, -0.25, -39.9), Vector3(7.0, 0.5, 1.8), _mat_cobble, true)
	_add_invisible_wall(root, "Ch3_GuardLandingL", Vector3(-3.6, 1.2, -39.9), Vector3(0.4, 2.6, 2.2))
	_add_invisible_wall(root, "Ch3_GuardLandingR", Vector3(3.6, 1.2, -39.9), Vector3(0.4, 2.6, 2.2))
	_add_invisible_wall(root, "Ch3_GuardLandingBack", Vector3(0.0, 1.2, -38.9), Vector3(7.2, 2.6, 0.3))

	# Flight 1: 16 REAL stone steps + smooth invisible collision ramp underneath
	_build_stepped_flight(root, "StairFlight1", -40.8, -50.4, 0.0, 3.0, 4.4, 16)
	# Mid-stair scenic overlook landing (z=[-50.4, -54.0], y_top=3.0)
	_add_box(root, "MidStairLanding", Vector3(0.0, 2.75, -52.2), Vector3(7.2, 0.5, 3.6), _mat_cobble, true)
	_add_invisible_wall(root, "Ch3_MidGuardL", Vector3(-3.7, 4.1, -52.2), Vector3(0.4, 2.8, 4.0))
	_add_invisible_wall(root, "Ch3_MidGuardR", Vector3(3.7, 4.1, -52.2), Vector3(0.4, 2.8, 4.0))
	_disable_shadows_recursive(_spawn_glb(root, GLB_BENCH, "MidStairBench", Vector3(-2.6, 3.0, -52.2), Vector3(0.0, 90.0, 0.0)))
	_add_lamp_post(root, Vector3(2.8, 3.0, -52.2), Color(1.0, 0.68, 0.32), 2.4, 10.5)
	# Flight 2: 16 REAL stone steps climbing to Chime Street (y=6.0)
	_build_stepped_flight(root, "StairFlight2", -54.0, -63.6, 3.0, 6.0, 4.4, 16)

	# Hillside terrace slopes beside staircase + perched kawara houses framing the Torii (env_03!)
	for sz in [-45.5, -52.2, -59.0]:
		var sy: float = 0.2 if sz > -49.0 else (2.4 if sz > -55.0 else 4.6)
		_add_box(root, "RetainBankL_%d" % int(absf(sz)), Vector3(-6.4, sy * 0.5, sz), Vector3(6.4, sy + 2.4, 7.6), _mat_cobble, false)
		_add_box(root, "RetainBankR_%d" % int(absf(sz)), Vector3(6.4, sy * 0.5, sz), Vector3(6.4, sy + 2.4, 7.6), _mat_cobble, false)
		_disable_shadows_recursive(_spawn_glb(root, GLB_HOUSE, "StairHouseL_%d" % int(absf(sz)), Vector3(-6.8, sy + 1.2, sz), Vector3(0.0, 90.0, 0.0)))
		_disable_shadows_recursive(_spawn_glb(root, GLB_HOUSE, "StairHouseR_%d" % int(absf(sz)), Vector3(6.8, sy + 1.2, sz), Vector3(0.0, -90.0, 0.0)))
	_disable_shadows_recursive(_spawn_glb(root, GLB_POLE, "UtilityPole_StairA", Vector3(3.4, 0.0, -42.5), Vector3.ZERO))
	_disable_shadows_recursive(_spawn_glb(root, GLB_POLE, "UtilityPole_StairB", Vector3(-3.6, 3.0, -53.4), Vector3.ZERO))
	_add_sagging_wires(root, Vector3(3.4, 6.72, -42.5), Vector3(-3.6, 9.72, -53.4))

	# Expanded Cobble Chime Alley (z=[-63.6, -101.6], 38m long, y_top=6.0)
	_add_box(root, "ChimeHillTerrace", Vector3(0.0, 2.82, -82.6), Vector3(36.0, 6.20, 42.0), _mat_forest, false)
	_add_box(root, "ChimeCurbL", Vector3(-6.6, 5.96, -82.6), Vector3(2.8, 0.08, 38.0), _mat_cobble, false)
	_add_box(root, "ChimeCurbR", Vector3(6.6, 5.96, -82.6), Vector3(2.8, 0.08, 38.0), _mat_cobble, false)
	_add_box(root, "ChimeStreetFloor", Vector3(0.0, 5.75, -82.6), Vector3(11.0, 0.5, 38.0), _mat_cobble, true)
	_add_surface_zone(root, "ChimeStreetSurface", Vector3(0.0, 6.1, -82.6), Vector3(10.8, 0.4, 37.8), "adoquin", false)
	# Organic soft-edged feathered rain puddles along the dusk cobble street (NO black rectangular mats!)
	var puddle_mat := ShaderMaterial.new()
	puddle_mat.shader = PUDDLE_SHADER
	for pz in [-70.5, -81.0, -91.5]:
		var pm := PlaneMesh.new()
		pm.size = Vector2(3.2, 4.4)
		var puddle := MeshInstance3D.new()
		puddle.name = "SoftPuddle_%d" % int(absf(pz))
		puddle.mesh = pm
		puddle.material_override = puddle_mat
		puddle.position = Vector3(sin(pz) * 1.2, 6.008, pz)
		puddle.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		root.add_child(puddle)

	_add_invisible_wall(root, "Ch3_StreetGuardW", Vector3(-5.6, 7.4, -82.6), Vector3(0.4, 2.8, 38.4))
	_add_invisible_wall(root, "Ch3_StreetGuardE", Vector3(5.6, 7.4, -82.6), Vector3(0.4, 2.8, 38.4))
	_add_invisible_wall(root, "Ch3_StreetSouthW", Vector3(-3.9, 7.4, -63.7), Vector3(3.4, 2.8, 0.4))
	_add_invisible_wall(root, "Ch3_StreetSouthE", Vector3(3.9, 7.4, -63.7), Vector3(3.4, 2.8, 0.4))

	# Dense traditional kawara houses along BOTH sides (removed floating yellow Shoji boxes that overlapped windows!)
	for hz in [-67.5, -73.8, -80.1, -86.4, -92.7]:
		_disable_shadows_recursive(_spawn_glb(root, GLB_HOUSE, "HouseLeft_%d" % int(absf(hz * 10)), Vector3(-6.8, 6.0, hz), Vector3(0.0, 90.0, 0.0)))
		_disable_shadows_recursive(_spawn_glb(root, GLB_HOUSE, "HouseRight_%d" % int(absf(hz * 10)), Vector3(6.8, 6.0, hz), Vector3(0.0, -90.0, 0.0)))
	# Secondary upper village roof row seated on deep stone retaining plinths (ZERO floating!)
	for uz in [-70.5, -83.0, -94.0]:
		_add_box(root, "BackPlinthL_%d" % int(absf(uz)), Vector3(-14.5, 5.2, uz), Vector3(7.2, 6.2, 6.2), _mat_cobble, false)
		_disable_shadows_recursive(_spawn_glb(root, GLB_HOUSE, "BackHouseL_%d" % int(absf(uz)), Vector3(-14.5, 8.2, uz), Vector3(0.0, 86.0, 0.0)))
		_disable_shadows_recursive(_spawn_glb(root, GLB_CEDAR, "AlleyTreeR_%d" % int(absf(uz)), Vector3(12.2, 6.0, uz), Vector3(0.0, float(absf(uz)) * 2.1, 0.0), Vector3(1.15, 1.25, 1.15)))

	# Indigo noren doorway curtain + shaved-ice receipt clue + parked mamachari bikes + mailbox
	_disable_shadows_recursive(_spawn_glb(root, GLB_NOREN, "NorenCurtain_Ch3", Vector3(4.45, 7.35, -80.1), Vector3(0.0, -90.0, 0.0)))
	_spawn_lore_note(
		root, "Ch3_NorenNote", Vector3(4.15, 6.95, -80.1), Vector3(0.24, 0.28, 0.08),
		_mat_stucco, "ch3_noren", "clue.ch3_noren", "vo.ch3.noren_note", 3
	)
	_disable_shadows_recursive(_spawn_glb(root, GLB_BIKE, "MamachariBike_Ch3", Vector3(-3.8, 6.0, -75.2), Vector3(0.0, 96.0, 0.0)))
	_disable_shadows_recursive(_spawn_glb(root, GLB_MAILBOX, "RedMailboxGLB", Vector3(-2.7, 6.0, -82.0), Vector3.ZERO))
	_add_invisible_wall(root, "MailboxCollider", Vector3(-2.7, 6.62, -82.0), Vector3(0.55, 1.25, 0.55))

	# Warm street lanterns casting pools onto wet cobble
	for lp in [Vector3(2.8, 6.0, -68.5), Vector3(-2.8, 6.0, -78.5), Vector3(2.8, 6.0, -90.5)]:
		_add_lamp_post(root, lp, Color(1.0, 0.72, 0.36), 2.6, 11.0)

	# Torii Gate Ch.3 -> Ch.4: sacred lattice shrine gate with rope seal & paper shide (slides open!)
	_build_torii(root, Vector3(0.0, 6.0, -100.8))
	var ch4_barrier := _build_wooden_slatted_gate(root, "SanctuaryBarrier", Vector3(0.0, 6.0, -100.8), 3.4, 2.25, true)
	_add_invisible_wall(root, "Ch3_GateFlankW", Vector3(-3.7, 7.4, -100.8), Vector3(4.0, 2.8, 0.4))
	_add_invisible_wall(root, "Ch3_GateFlankE", Vector3(3.7, 7.4, -100.8), Vector3(4.0, 2.8, 0.4))
	var ch4_gate := ChapterGate.new()
	ch4_gate.name = "Gate_Ch3_To_Ch4"
	ch4_gate.position = Vector3(0.0, 7.1, -100.4)
	ch4_gate.target_chapter = 4
	ch4_gate.target_spawn_id = "ch4_sanctuary"
	ch4_gate.target_title_key = "chapter.4.title"
	ch4_gate.target_time_of_day = "night"
	ch4_gate.vo_on_enter_key = "vo.ch4.night_warning"
	ch4_gate.locked = true
	ch4_gate.is_sliding_gate = true
	ch4_gate.barrier_mesh = ch4_barrier
	_add_area_box(ch4_gate, Vector3(3.4, 2.2, 1.0))
	root.add_child(ch4_gate)

	# Puzzle 2: 3 Furin Chimes (sea -> mailbox -> mirror)
	_spawn_furin(root, "Furin_Sea", Vector3(2.9, 7.55, -69.5), 0, 1.0, ch4_gate)
	_spawn_furin(root, "Furin_Mailbox", Vector3(-2.4, 7.55, -82.8), 1, 1.19, ch4_gate)
	_spawn_furin(root, "Furin_Mirror", Vector3(2.7, 7.55, -94.2), 2, 1.38, ch4_gate)

	# Convex Mirror Suspense Seed
	var mirror_glb := _spawn_glb(root, GLB_MIRROR, "ConvexMirrorGLB", Vector3(2.75, 6.0, -95.4), Vector3(0.0, -26.0, 0.0))
	var mirror_mesh := mirror_glb.find_child("ConvexFace", true, false) as MeshInstance3D
	var ghost := _add_box(root, "MirrorGhost", Vector3(-1.4, 7.15, -95.8), Vector3(0.55, 2.05, 0.35), _make_mat(Color(0.04, 0.06, 0.08), 0.9, 0.0), false)
	var mseed := MirrorSeed.new()
	mseed.name = "ConvexMirrorTrigger"
	mseed.position = Vector3(2.6, 7.4, -95.0)
	mseed.highlight_mesh = mirror_mesh
	mseed.ghost_silhouette = ghost
	_add_area_box(mseed, Vector3(1.5, 1.8, 1.4))
	root.add_child(mseed)

# ==============================================================================
# CHAPTER 4 — SANTUARIO DE LOS CEDROS (Expanded 62m x 26m forest stealth)
# ==============================================================================
func _build_ch4_cedar_sanctuary() -> void:
	chapter_spawns[4] = {"pos": Vector3(0.0, 6.25, -103.5), "yaw": 0.0, "tod": "night", "title": "chapter.4.title"}

	var root := Node3D.new()
	root.name = "Ch4_CedarSanctuary"
	add_child(root)
	chapter_roots[4] = root

	# Wide mossy gravel courtyard (26m x 62m) with central wet flagstone path
	_add_box(root, "SanctuaryFloor", Vector3(0.0, 5.75, -132.6), Vector3(26.0, 0.5, 62.0), _mat_gravel, true)
	_add_surface_zone(root, "SanctuarySurface", Vector3(0.0, 6.1, -132.6), Vector3(25.6, 0.4, 61.6), "grava_via", false)
	_add_box(root, "ShrineCenterPath", Vector3(0.0, 6.012, -132.6), Vector3(3.6, 0.03, 58.0), _mat_cobble, false)
	# Outer mossy forest floor skirt so zero void shows between cedar trunks
	_add_box(root, "ForestSkirtFloor", Vector3(0.0, 5.52, -132.6), Vector3(68.0, 0.4, 82.0), _mat_forest, false)

	_add_box(root, "WallWest", Vector3(-12.6, 7.6, -132.6), Vector3(0.9, 3.6, 62.0), _mat_cobble, true)
	_add_box(root, "WallEast", Vector3(12.6, 7.6, -132.6), Vector3(0.9, 3.6, 62.0), _mat_cobble, true)
	_add_box(root, "WallSouthBackL", Vector3(-7.6, 7.6, -101.6), Vector3(10.8, 3.6, 0.7), _mat_cobble, true)
	_add_box(root, "WallSouthBackR", Vector3(7.6, 7.6, -101.6), Vector3(10.8, 3.6, 0.7), _mat_cobble, true)
	_add_invisible_wall(root, "Ch4_GuardSouthDoor", Vector3(0.0, 7.4, -101.4), Vector3(4.0, 2.8, 0.3))

	# Wooden temizuya water basin pavilion (env_05!)
	_build_temizuya(root, Vector3(5.2, 6.0, -108.5))

	# Distant elevated Honden shrine main hall silhouette weenie (mood_07!)
	_build_honden_silhouette(root, Vector3(0.0, 6.0, -166.5))

	# 4 Jizo cover alcoves creating branching left/right stealth routes
	_build_cover_alcove(root, "CoverA", Vector3(-4.8, 6.0, -114.5))
	_build_cover_alcove(root, "CoverB", Vector3(4.8, 6.0, -126.5))
	_build_cover_alcove(root, "CoverC", Vector3(-4.8, 6.0, -139.0))
	_build_cover_alcove(root, "CoverD", Vector3(4.8, 6.0, -150.5))
	_spawn_lore_note(
		root, "Ch4_JizoPlaque", Vector3(-4.8, 6.85, -113.55), Vector3(0.36, 0.24, 0.08),
		_mat_wood, "ch4_plaque", "clue.ch4_plaque", "vo.ch4.jizo_plaque", 4
	)

	# Dense double ring of towering stylized cedar trees enclosing all 4 sides
	for side in [-1.0, 1.0]:
		for i in 10:
			var z: float = -105.0 - float(i) * 6.0
			var x1: float = side * 10.6
			var x2: float = side * 15.8
			var s1: float = 0.95 + float(i % 3) * 0.16
			var s2: float = 1.15 + float((i + 1) % 3) * 0.18
			_disable_shadows_recursive(_spawn_glb(root, GLB_CEDAR, "CedarIn_%d_%d" % [int(side), i], Vector3(x1, 6.0, z), Vector3(0.0, float(i) * 53.0, 0.0), Vector3(s1, s1, s1)))
			_disable_shadows_recursive(_spawn_glb(root, GLB_CEDAR, "CedarOut_%d_%d" % [int(side), i], Vector3(x2, 5.8, z + 2.4), Vector3(0.0, float(i) * 77.0, 0.0), Vector3(s2, s2, s2)))
			_add_invisible_wall(root, "CedarCol_%d_%d" % [int(side), i], Vector3(x1, 8.0, z), Vector3(1.1, 4.4, 1.1))

	# Gate Ch.4 -> Ch.5: heavy dark-timber shrine exit gate flanked by stone posts (slides open!)
	var ch5_barrier := _build_wooden_slatted_gate(root, "PierGateBarrier", Vector3(0.0, 6.0, -162.8), 3.6, 2.35, true)
	_add_invisible_wall(root, "Ch4_GateFlankW", Vector3(-7.4, 7.4, -162.8), Vector3(11.2, 2.8, 0.4))
	_add_invisible_wall(root, "Ch4_GateFlankE", Vector3(7.4, 7.4, -162.8), Vector3(11.2, 2.8, 0.4))
	var ch5_gate := ChapterGate.new()
	ch5_gate.name = "Gate_Ch4_To_Ch5"
	ch5_gate.position = Vector3(0.0, 7.1, -162.3)
	ch5_gate.target_chapter = 5
	ch5_gate.target_spawn_id = "ch5_tracks"
	ch5_gate.target_title_key = "chapter.5.title"
	ch5_gate.target_time_of_day = "night"
	ch5_gate.vo_on_enter_key = "vo.ch5.tracks"
	ch5_gate.locked = true
	ch5_gate.is_sliding_gate = true
	ch5_gate.barrier_mesh = ch5_barrier
	_add_area_box(ch5_gate, Vector3(3.6, 2.2, 1.0))
	root.add_child(ch5_gate)

	# 3 interactive Stone Lantern objectives placed across left/right stealth lanes
	_spawn_stone_lantern(root, "StoneLantern_1", Vector3(-8.4, 6.0, -116.5), ch5_gate)
	_spawn_stone_lantern(root, "StoneLantern_2", Vector3(8.4, 6.0, -134.5), ch5_gate)
	_spawn_stone_lantern(root, "StoneLantern_3", Vector3(-7.8, 6.0, -153.5), ch5_gate)
	# Entry warm guiding toro beacon
	_add_practical_light(Vector3(0.0, 7.6, -106.5), Color(1.0, 0.72, 0.34), 2.1, 10.5)

	# Articulated nocturnal AnomalyAI patrolling wide sanctuary circuit
	anomaly_ch4 = ANOMALY_SCENE.instantiate() as AnomalyAI
	anomaly_ch4.name = "Anomaly_Sanctuary"
	anomaly_ch4.position = Vector3(0.0, 6.0, -124.0)
	anomaly_ch4.patrol_points = [
		Vector3(0.0, 6.0, -116.0),
		Vector3(3.2, 6.0, -131.0),
		Vector3(-2.6, 6.0, -146.0),
		Vector3(2.8, 6.0, -154.0),
		Vector3(-2.4, 6.0, -133.0),
	]
	anomaly_ch4.set_active(false)
	root.add_child(anomaly_ch4)

# ==============================================================================
# CHAPTER 5 — SENDERO COSTERO Y VÍAS SUMERGIDAS (Shimonada night -> dawn)
# ==============================================================================
func _build_ch5_submerged_tracks() -> void:
	chapter_spawns[5] = {"pos": Vector3(0.0, 6.25, -165.0), "yaw": 0.0, "tod": "night", "title": "chapter.5.title"}

	var root := Node3D.new()
	root.name = "Ch5_SubmergedTracks"
	add_child(root)
	chapter_roots[5] = root

	# Long scenic coastal descent (28m flush math: z=-163.6 y=6.0 -> z=-191.6 y=-0.15)
	var pier_z0: float = -163.6
	var pier_z1: float = -191.6
	var pier_y0: float = 6.00
	var pier_y1: float = -0.15
	var slope_len: float = absf(pier_z1 - pier_z0)
	var slope_drop: float = pier_y0 - pier_y1
	var slope_diag: float = sqrt(slope_len * slope_len + slope_drop * slope_drop)
	var pier_thick: float = 0.42
	var pitch: float = -atan2(slope_drop, slope_len)
	var pier_mid := Vector3(0.0, (pier_y0 + pier_y1) * 0.5, (pier_z0 + pier_z1) * 0.5)
	var pier_center := pier_mid - Vector3(0.0, cos(pitch), sin(pitch)) * (pier_thick * 0.5)
	var ramp := _add_box(root, "PierRamp", pier_center, Vector3(6.8, pier_thick, slope_diag + 0.16), _mat_cobble, true)
	ramp.rotation.x = pitch
	# Solid concrete seawall foundation supporting the entire coastal ramp down into seabed (ZERO floating!)
	for sw_i in 7:
		var t_sw: float = (float(sw_i) + 0.5) / 7.0
		var z_sw: float = lerpf(pier_z0, pier_z1, t_sw)
		var y_top: float = lerpf(pier_y0, pier_y1, t_sw)
		var wall_h: float = maxf(y_top - (-2.8), 1.0)
		_add_box(root, "RampSeawall_%d" % sw_i, Vector3(0.0, y_top - wall_h * 0.5 - 0.12, z_sw), Vector3(7.1, wall_h, 4.25), _mat_white_bridge, false)
	# Visible coastal steel guardrail along the sea side (+X) of the descent
	var r_rail := _add_box(root, "PierRampRailE", pier_mid + Vector3(3.28, 0.92, 0.0), Vector3(0.09, 0.09, slope_diag), _mat_metal, false)
	r_rail.rotation.x = pitch
	_add_invisible_wall(root, "Ch5_GuardBack", Vector3(0.0, 7.2, -163.4), Vector3(7.4, 2.6, 0.3))
	_add_invisible_wall(root, "Ch5_GuardRampL", Vector3(-3.5, 3.6, -177.6), Vector3(0.3, 7.6, 28.4))
	_add_invisible_wall(root, "Ch5_GuardRampR", Vector3(3.5, 3.6, -177.6), Vector3(0.3, 7.6, 28.4))
	# Warm low coastal trail bollards guiding the descent
	for bi in 4:
		var bt: float = (float(bi) + 0.4) / 4.0
		var bz: float = lerpf(pier_z0, pier_z1, bt)
		var by: float = lerpf(pier_y0, pier_y1, bt)
		_add_lamp_post(root, Vector3(-3.0, by, bz), Color(1.0, 0.72, 0.38), 1.6, 8.5)

	# Shimonada-style weathered coastal platform with WET LOW-ROUGHNESS PBR reflections (env_06!)
	_add_box(root, "EndPlatform", Vector3(0.0, -0.40, -203.1), Vector3(10.5, 0.50, 23.0), _mat_wet_asphalt, true)
	_add_invisible_wall(root, "Ch5_GuardEndL", Vector3(-5.35, 1.0, -203.1), Vector3(0.3, 2.8, 23.4))
	_add_invisible_wall(root, "Ch5_GuardEndR", Vector3(5.35, 1.0, -203.1), Vector3(0.3, 2.8, 23.4))
	_add_invisible_wall(root, "Ch5_GuardEndNorth", Vector3(0.0, 1.0, -214.7), Vector3(11.0, 2.8, 0.3))
	_add_surface_zone(root, "ShallowTrackSurface", Vector3(0.0, -0.1, -205.5), Vector3(10.0, 0.4, 18.0), "agua_somera", false)

	# Rusted corrugated canopy + steel posts + hanging clock + wooden bench + final clue
	_add_box(root, "EndCanopy", Vector3(-3.1, 2.95, -200.5), Vector3(3.6, 0.16, 8.2), _mat_corrugated, true)
	_add_box(root, "EndCanopyPostA", Vector3(-4.55, 1.40, -196.8), Vector3(0.18, 3.10, 0.18), _mat_metal, true)
	_add_box(root, "EndCanopyPostB", Vector3(-4.55, 1.40, -204.2), Vector3(0.18, 3.10, 0.18), _mat_metal, true)
	_build_station_clock(root, Vector3(-1.8, 2.55, -197.2))
	_disable_shadows_recursive(_spawn_glb(root, GLB_BENCH, "EndBench", Vector3(-3.6, -0.15, -200.5), Vector3(0.0, 90.0, 0.0)))
	_spawn_lore_note(
		root, "Ch5_BenchNote", Vector3(-3.6, 0.34, -200.5), Vector3(0.24, 0.018, 0.18),
		_mat_stucco, "ch5_note", "clue.ch5_note", "vo.ch5.bench_note", 5
	)
	for i in 7:
		_disable_shadows_recursive(_spawn_glb(root, GLB_TETRAPOD, "Tetrapod_Ch5_%d" % i, Vector3(7.4 + float(i % 2) * 1.5, -0.78, -196.0 - float(i) * 3.1), Vector3(0.0, float(i) * 53.0, 0.0)))

	# Moored wooden fishing boat silhouette floating softly beside the cove
	_build_fishing_boat(root, Vector3(16.5, -0.55, -207.0))

	# Dawn transition trigger as player arrives onto the quiet platform
	var dawn_trig := Area3D.new()
	dawn_trig.name = "Ch5_DawnTransitionTrigger"
	dawn_trig.position = Vector3(0.0, 0.9, -195.8)
	dawn_trig.collision_layer = 0
	dawn_trig.collision_mask = 2
	_add_area_box(dawn_trig, Vector3(10.0, 2.6, 1.8))
	dawn_trig.body_entered.connect(func(body: Node3D) -> void:
		if body.is_in_group("player") and GameState.current_chapter == 5:
			EventBus.time_of_day_requested.emit("dawn", false)
	)
	root.add_child(dawn_trig)

	var fluo := _add_practical_light(Vector3(-2.8, 2.62, -200.5), Color(0.68, 0.92, 1.0), 2.1, 11.5)
	if ambient_vfx:
		ambient_vfx.bind_fluorescent_light(fluo)

	# Submerged weathered steel rails + wooden sleepers disappearing into turquoise dawn water
	_add_box(root, "SubmergedRailA", Vector3(-0.75, -0.14, -214.0), Vector3(0.14, 0.12, 34.0), _mat_rail_steel, false)
	_add_box(root, "SubmergedRailB", Vector3(0.75, -0.14, -214.0), Vector3(0.14, 0.12, 34.0), _mat_rail_steel, false)
	for si in 14:
		var sl := _add_box(root, "SubSleeper_%d" % si, Vector3(0.0, -0.22 - float(si) * 0.035, -201.0 - float(si) * 2.1), Vector3(2.2, 0.08, 0.24), _mat_dark_wood, false)
		sl.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF

	var dawn_marker := _add_box(root, "DawnMarker", Vector3(0.0, 0.95, -213.4), Vector3(2.2, 1.9, 0.2), _mat_yellow, false)
	var finale_gate := ChapterGate.new()
	finale_gate.name = "Gate_Finale_Dawn"
	finale_gate.position = Vector3(0.0, 0.95, -212.8)
	finale_gate.target_chapter = 5
	finale_gate.target_spawn_id = "ch5_tracks"
	finale_gate.target_title_key = "chapter.5.title"
	finale_gate.locked = false
	finale_gate.triggers_finale = true
	finale_gate.barrier_mesh = dawn_marker
	finale_gate.highlight_mesh = dawn_marker
	_add_area_box(finale_gate, Vector3(3.0, 2.4, 1.8))
	root.add_child(finale_gate)

# ==============================================================================
# HELPERS — REAL STEPS, WIRES, CLOCK, TEMIZUYA, HONDEN, BOAT, GATES
# ==============================================================================
func _build_stepped_flight(parent: Node3D, node_name: String, z0: float, z1: float, y0: float, y1: float, width: float, steps: int) -> void:
	var run: float = absf(z1 - z0)
	var rise: float = y1 - y0
	var diag: float = sqrt(run * run + rise * rise)
	var pitch: float = atan2(rise, run)
	var mid := Vector3(0.0, (y0 + y1) * 0.5, (z0 + z1) * 0.5)

	# Smooth invisible collision ramp so walking feels heavy & silky (zero step snag!)
	var col_body := StaticBody3D.new()
	col_body.name = node_name + "_SmoothCol"
	col_body.position = mid - Vector3(0.0, cos(pitch), sin(pitch)) * 0.16
	col_body.rotation.x = pitch
	col_body.collision_layer = 1
	col_body.collision_mask = 0
	var cs := CollisionShape3D.new()
	var bx := BoxShape3D.new()
	bx.size = Vector3(width, 0.32, diag + 0.10)
	cs.shape = bx
	col_body.add_child(cs)
	parent.add_child(col_body)
	_add_surface_zone(parent, node_name + "_Surface", mid + Vector3(0.0, 0.5, 0.0), Vector3(width - 0.2, 2.8, run), "adoquin", true)

	# Real beveled stone treads & risers + side stringers
	var step_rise: float = rise / float(steps)
	var step_run: float = run / float(steps)
	for i in steps:
		var t_z: float = lerpf(z0, z1, (float(i) + 0.5) / float(steps))
		var t_y: float = y0 + float(i) * step_rise
		var tread := _add_box(parent, "%s_Step_%d" % [node_name, i], Vector3(0.0, t_y + step_rise * 0.5, t_z), Vector3(width, step_rise, step_run + 0.04), _mat_cobble, false)
		tread.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		if i % 4 == 1:
			_disable_shadows_recursive(_spawn_glb(parent, GLB_HIGANBANA, "%s_HigL_%d" % [node_name, i], Vector3(-width * 0.44, t_y + step_rise, t_z), Vector3(0.0, float(i) * 41.0, 0.0)))
			_disable_shadows_recursive(_spawn_glb(parent, GLB_HIGANBANA, "%s_HigR_%d" % [node_name, i], Vector3(width * 0.44, t_y + step_rise, t_z), Vector3(0.0, float(i) * 73.0, 0.0)))

	# Vermilion handrails + stanchion posts + invisible safety rails
	var rail_l := _add_box(parent, node_name + "_RailL", mid + Vector3(-width * 0.5 + 0.06, 0.92, 0.0), Vector3(0.10, 0.10, diag + 0.3), _mat_vermilion, true)
	rail_l.rotation.x = pitch
	var rail_r := _add_box(parent, node_name + "_RailR", mid + Vector3(width * 0.5 - 0.06, 0.92, 0.0), Vector3(0.10, 0.10, diag + 0.3), _mat_vermilion, true)
	rail_r.rotation.x = pitch
	for p in [0.0, 0.33, 0.66, 1.0]:
		var pz: float = lerpf(z0, z1, p)
		var py: float = lerpf(y0, y1, p)
		_add_box(parent, "%s_PostL_%d" % [node_name, int(p * 10)], Vector3(-width * 0.5 + 0.06, py + 0.46, pz), Vector3(0.08, 0.92, 0.08), _mat_vermilion, false)
		_add_box(parent, "%s_PostR_%d" % [node_name, int(p * 10)], Vector3(width * 0.5 - 0.06, py + 0.46, pz), Vector3(0.08, 0.92, 0.08), _mat_vermilion, false)
	_add_invisible_wall(parent, node_name + "_GuardL", mid + Vector3(-width * 0.5 - 0.18, 1.2, 0.0), Vector3(0.3, 6.2, run + 0.8))
	_add_invisible_wall(parent, node_name + "_GuardR", mid + Vector3(width * 0.5 + 0.18, 1.2, 0.0), Vector3(0.3, 6.2, run + 0.8))

func _add_sagging_wires(parent: Node3D, a: Vector3, b: Vector3) -> void:
	var segs: int = 6
	for ox in [-0.65, 0.0, 0.65]:
		for i in segs:
			var t0: float = float(i) / float(segs)
			var t1: float = float(i + 1) / float(segs)
			var p0: Vector3 = a.lerp(b, t0) + Vector3(ox, -sin(t0 * PI) * 0.65, 0.0)
			var p1: Vector3 = a.lerp(b, t1) + Vector3(ox, -sin(t1 * PI) * 0.65, 0.0)
			var mid: Vector3 = (p0 + p1) * 0.5
			var seg_len: float = p0.distance_to(p1)
			var w := _add_box(parent, "WireSeg", mid, Vector3(0.024, 0.024, seg_len), _mat_black_stripe, false)
			w.look_at(p1, Vector3.UP)
			w.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF

func _build_wooden_slatted_gate(parent: Node3D, node_name: String, base_pos: Vector3, width: float, height: float, with_shimenawa: bool) -> Node3D:
	# Authentic Japanese dark-timber sliding lattice gate with cross-beams, iron latch,
	# optional sacred shimenawa rope + white shide paper talismans. Slides open when unlocked!
	var grp := Node3D.new()
	grp.name = node_name
	grp.position = base_pos
	var half_w: float = width * 0.5

	# Static flanking stone/timber gate posts stay grounded even after gate slides away
	_add_box(parent, node_name + "_PostL", base_pos + Vector3(-half_w - 0.16, height * 0.54, 0.0), Vector3(0.28, height * 1.08, 0.30), _mat_cobble, true)
	_add_box(parent, node_name + "_PostR", base_pos + Vector3(half_w + 0.16, height * 0.54, 0.0), Vector3(0.28, height * 1.08, 0.30), _mat_cobble, true)

	# Horizontal top & bottom rails + middle lock rail
	_add_box(grp, "TopRail", Vector3(0.0, height - 0.10, 0.0), Vector3(width, 0.16, 0.16), _mat_dark_wood, false)
	_add_box(grp, "MidRail", Vector3(0.0, height * 0.48, 0.0), Vector3(width, 0.12, 0.14), _mat_dark_wood, false)
	_add_box(grp, "BotRail", Vector3(0.0, 0.12, 0.0), Vector3(width, 0.18, 0.16), _mat_dark_wood, false)
	# Vertical wooden lattice slats allowing tantalizing peek into the next chapter!
	var slat_count: int = 13
	for si in slat_count:
		var sx: float = lerpf(-half_w + 0.14, half_w - 0.14, float(si) / float(slat_count - 1))
		_add_box(grp, "Slat_%d" % si, Vector3(sx, height * 0.5, 0.0), Vector3(0.075, height - 0.14, 0.08), _mat_wood, false)
	# Solid brass/iron sliding lock bar in the center
	_add_box(grp, "IronLatch", Vector3(0.0, height * 0.48, 0.10), Vector3(0.54, 0.09, 0.06), _mat_yellow, false)

	if with_shimenawa:
		# Sacred braided rope + white zigzag shide paper strips sealing the shrine gate
		var rope_mat := _make_mat(Color(0.76, 0.64, 0.38), 0.92, 0.0)
		var paper_mat := _make_mat(Color(0.97, 0.95, 0.90), 0.85, 0.0)
		_add_box(grp, "Shimenawa", Vector3(0.0, height * 0.72, 0.12), Vector3(width - 0.2, 0.11, 0.11), rope_mat, false)
		for pi in [-0.95, -0.32, 0.32, 0.95]:
			_add_box(grp, "Shide_%d" % int(pi * 100), Vector3(pi, height * 0.58, 0.14), Vector3(0.10, 0.28, 0.02), paper_mat, false)

	# Full collider belonging to the sliding gate so unlocking cleanly clears the passage
	_add_invisible_wall(grp, "GateCollider", Vector3(0.0, height * 0.5, 0.0), Vector3(width, height, 0.28))
	parent.add_child(grp)
	return grp

func _build_rail_tunnel_portal(parent: Node3D, node_name: String, pos: Vector3, dir_x: float) -> void:
	# Concrete tunnel portal + dark recessed bore + grassy berm so PassingTrain enters/exits cleanly
	var dark_mat := _make_mat(Color(0.02, 0.03, 0.05), 0.98, 0.0)
	_add_box(parent, node_name + "_WallL", pos + Vector3(0.0, 2.1, -2.5), Vector3(1.4, 4.4, 1.8), _mat_white_bridge, false)
	_add_box(parent, node_name + "_WallR", pos + Vector3(0.0, 2.1, 2.5), Vector3(1.4, 4.4, 1.8), _mat_white_bridge, false)
	_add_box(parent, node_name + "_Lintel", pos + Vector3(0.0, 4.05, 0.0), Vector3(1.5, 1.25, 6.8), _mat_white_bridge, false)
	_add_box(parent, node_name + "_DarkVoid", pos + Vector3(-dir_x * 1.1, 1.8, 0.0), Vector3(0.4, 3.6, 3.6), dark_mat, false)
	_add_box(parent, node_name + "_Berm", pos + Vector3(-dir_x * 4.5, 2.2, 0.0), Vector3(8.5, 5.2, 11.0), _mat_grass, false)

func _build_station_clock(parent: Node3D, pos: Vector3) -> void:
	var face := MeshInstance3D.new()
	var cyl := CylinderMesh.new()
	cyl.top_radius = 0.34
	cyl.bottom_radius = 0.34
	cyl.height = 0.08
	face.mesh = cyl
	face.material_override = _mat_white_bridge
	face.position = pos
	face.rotation_degrees = Vector3(0.0, 0.0, 90.0)
	face.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	parent.add_child(face)
	_add_box(parent, "ClockHandH", pos + Vector3(0.055, 0.06, 0.0), Vector3(0.02, 0.16, 0.03), _mat_black_stripe, false)
	_add_box(parent, "ClockHandM", pos + Vector3(0.055, 0.02, 0.08), Vector3(0.02, 0.03, 0.22), _mat_black_stripe, false)

func _build_temizuya(parent: Node3D, pos: Vector3) -> void:
	_add_box(parent, "TemizuyaBasin", pos + Vector3(0.0, 0.45, 0.0), Vector3(1.8, 0.9, 1.0), _mat_cobble, true)
	for px in [-0.95, 0.95]:
		for pz in [-0.65, 0.65]:
			_add_box(parent, "TemiPost", pos + Vector3(px, 1.35, pz), Vector3(0.16, 2.7, 0.16), _mat_dark_wood, false)
	_add_box(parent, "TemiRoof", pos + Vector3(0.0, 2.72, 0.0), Vector3(2.6, 0.22, 2.0), _mat_roof, false)
	var water := MeshInstance3D.new()
	var pm := PlaneMesh.new()
	pm.size = Vector2(1.4, 0.65)
	water.mesh = pm
	water.material_override = water_material
	water.position = pos + Vector3(0.0, 0.92, 0.0)
	water.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	parent.add_child(water)

func _build_honden_silhouette(parent: Node3D, pos: Vector3) -> void:
	_add_box(parent, "HondenBase", pos + Vector3(0.0, 1.6, 0.0), Vector3(11.0, 3.2, 6.2), _mat_cobble, false)
	_add_box(parent, "HondenHall", pos + Vector3(0.0, 5.2, 0.0), Vector3(8.4, 4.2, 4.6), _mat_dark_wood, false)
	_add_box(parent, "HondenGlow", pos + Vector3(0.0, 5.1, 2.34), Vector3(2.6, 2.2, 0.08), _mat_shoji_glow, false)
	_add_box(parent, "HondenRoof", pos + Vector3(0.0, 7.8, 0.0), Vector3(10.8, 1.2, 6.2), _mat_roof, false)
	_add_practical_light(pos + Vector3(0.0, 5.0, 4.0), Color(1.0, 0.72, 0.34), 2.2, 13.0)

func _build_fishing_boat(parent: Node3D, pos: Vector3) -> void:
	var hull := _add_box(parent, "FishingBoatHull", pos, Vector3(2.3, 0.95, 5.6), _mat_dark_wood, false)
	hull.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	var cabin := _add_box(parent, "FishingBoatCabin", pos + Vector3(0.0, 0.85, -0.5), Vector3(1.5, 1.05, 1.9), _mat_white_bridge, false)
	cabin.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	_add_box(parent, "FishingBoatLamp", pos + Vector3(0.0, 1.55, 0.1), Vector3(0.22, 0.22, 0.22), _mat_shoji_glow, false)

func _build_cover_alcove(parent: Node3D, node_name: String, pos: Vector3) -> void:
	_spawn_glb(parent, GLB_SHRINE_WALL, node_name + "_WallGLB", pos, Vector3.ZERO, Vector3(1.4, 1.42, 1.2))
	_add_invisible_wall(parent, node_name + "_Wall", pos + Vector3(0.0, 1.15, 0.0), Vector3(2.8, 2.3, 0.55))
	_spawn_glb(parent, GLB_JIZO, node_name + "_Jizo", pos + Vector3(0.0, 0.0, 0.65), Vector3.ZERO)
	var hide := HideSpot.new()
	hide.name = node_name + "_HideSpot"
	hide.position = pos + Vector3(0.0, 1.0, 1.05)
	_add_area_box(hide, Vector3(2.6, 2.0, 1.6))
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
	_add_area_box(furin, Vector3(0.95, 1.4, 0.95))
	parent.add_child(furin)

func _spawn_stone_lantern(parent: Node3D, node_name: String, pos: Vector3, gate: Node3D) -> void:
	var toro_glb := _spawn_glb(parent, GLB_TORO, node_name + "_GLB", pos, Vector3.ZERO, Vector3(1.15, 1.15, 1.15))
	_add_invisible_wall(parent, node_name + "_Base", pos + Vector3(0.0, 0.85, 0.0), Vector3(0.75, 1.7, 0.75))
	var flame := toro_glb.find_child("Firebox", true, false) as MeshInstance3D
	var light := OmniLight3D.new()
	light.position = pos + Vector3(0.0, 1.42, 0.0)
	light.light_color = Color(1.0, 0.72, 0.34)
	light.light_energy = 0.0
	light.omni_range = 10.5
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
	# Keep PREVIOUS + CURRENT + NEXT chapters visible so turning around NEVER shows an empty void!
	for ch_key in chapter_roots.keys():
		var idx: int = int(ch_key)
		var node := chapter_roots[ch_key] as Node3D
		if node:
			node.visible = (idx >= active_ch - 1 and idx <= active_ch + 1)
	if _coastal_land_group:
		_coastal_land_group.visible = (active_ch <= 4)
	if _train_scenery:
		_train_scenery.visible = (active_ch <= 2)

func _build_crossing_gate_side(root: Node3D, node_name: String, pos: Vector3, yaw_deg: float, passing_train_ref: PassingTrain) -> void:
	var xgate := CrossingGate.new()
	xgate.name = node_name
	xgate.position = pos
	xgate.rotation_degrees.y = yaw_deg
	var mast_glb := _spawn_glb(xgate, GLB_CROSSING, "CrossingMastGLB", Vector3.ZERO, Vector3.ZERO)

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

	_add_box(xgate, "LeftPost", Vector3(-6.8, 1.05, 0.0), Vector3(0.18, 2.1, 0.18), yellow_mat, true)
	# Slim realistic steel pipe guardrails starting cleanly clear of the yellow crossing box
	_add_invisible_wall(xgate, "FenceW_Col", Vector3(-8.6, 0.65, 0.0), Vector3(3.6, 1.3, 0.18))
	_add_invisible_wall(xgate, "FenceE_Col", Vector3(2.2, 0.65, 0.0), Vector3(3.0, 1.3, 0.18))
	for ry in [0.55, 1.08]:
		_add_box(xgate, "FenceWRail_%d" % int(ry * 10), Vector3(-8.6, ry, 0.0), Vector3(3.6, 0.06, 0.06), _mat_metal, false)
		_add_box(xgate, "FenceERail_%d" % int(ry * 10), Vector3(2.2, ry, 0.0), Vector3(3.0, 0.06, 0.06), _mat_metal, false)
	for px in [-10.3, -8.6, -6.9, 0.72, 2.2, 3.6]:
		_add_box(xgate, "FencePost_%d" % int((px + 20.0) * 10), Vector3(px, 0.58, 0.0), Vector3(0.07, 1.16, 0.07), _mat_metal, false)

	var pivot := Node3D.new()
	pivot.name = "BarPivot"
	pivot.position = Vector3(0.0, 1.20, 0.0)
	var seg_count: int = 12
	var seg_w: float = 6.8 / float(seg_count)
	for s_i in seg_count:
		var sx: float = -seg_w * (float(s_i) + 0.5)
		_add_box(pivot, "BarSeg_%d" % s_i, Vector3(sx, 0.0, 0.0), Vector3(seg_w, 0.16, 0.12), yellow_mat if s_i % 2 == 0 else black_mat, false)
	pivot.rotation_degrees.z = -78.0
	xgate.add_child(pivot)
	xgate.bar_pivot = pivot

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
