class_name Weather
extends Node3D
## Chaparrón de verano. Cuánto llueve depende de los metros andados, así que entra y se va andando.
## Las gotas siguen a la cámara y chocan con el escenario: bajo un tejado no llueve.

const AREA := Vector3(15.0, 0.2, 15.0)
const HEIGHT_M: float = 9.0
const WET_MATERIALS: Array[String] = ["cobble", "stone", "stone_cut", "slab", "gravel", "concrete", "concrete_old", "concrete_white", "roof", "roof_red", "wood_grey", "line_paint"]
const ROOF_MASK: int = 1
const RING: Shader = preload("res://assets/shaders/world/rain_ring.gdshader")

var level: float = 0.0

var _tod: TimeOfDay
var _drops: GPUParticles3D
var _splash: GPUParticles3D
var _floor: GPUParticlesCollisionHeightField3D
var _dry: Array[Dictionary] = []
var _road := WorldMaterials.get_material("asphalt") as ShaderMaterial
var _thunder_in: float = 14.0
var _covered: bool = false
var _wet_now: float = -1.0
var _moisture: float = 0.0
var _roof_in: float = 0.0
var _roof_ray := PhysicsRayQueryParameters3D.new()
var _eaves: EavesDrip

func setup(tod: TimeOfDay, data: WorldData) -> void:
	_tod = tod
	_eaves = EavesDrip.new()
	add_child(_eaves)
	_eaves.setup(data)
	_splash = _make_splash()
	_drops = _make_drops()
	_drops.sub_emitter = _drops.get_path_to(_splash)
	_floor = GPUParticlesCollisionHeightField3D.new()
	_floor.size = Vector3(34.0, 24.0, 34.0)
	_floor.resolution = GPUParticlesCollisionHeightField3D.RESOLUTION_512
	_floor.update_mode = GPUParticlesCollisionHeightField3D.UPDATE_MODE_WHEN_MOVED
	_floor.visible = false
	add_child(_floor)
	for id in WET_MATERIALS:
		var mat := WorldMaterials.get_material(id) as StandardMaterial3D
		if mat:
			_dry.append({"mat": mat, "rough": mat.roughness, "color": mat.albedo_color})

func set_progress(metres: float) -> void:
	level = float(GameState.debug.get("rain", RunVariation.rain_at(metres)))
	_tod.rain = level

func _dry_ground(delta: float) -> void:
	_moisture = maxf(level, _moisture - delta / Tuning.DRY_SECONDS)
	var wet := _moisture
	if absf(wet - _wet_now) >= 0.004 or (wet == 0.0 and _wet_now != wet):
		_wet_now = wet
		if _road:
			_road.set_shader_parameter("wetness", wet)
		for item in _dry:
			var mat := item["mat"] as StandardMaterial3D
			mat.roughness = float(item["rough"]) * (1.0 - 0.72 * wet)
			mat.albedo_color = (item["color"] as Color).darkened(0.42 * wet)

func _exit_tree() -> void:
	if _road:
		_road.set_shader_parameter("wetness", 0.0)
	# Los materiales son recursos compartidos: se devuelven secos.
	for item in _dry:
		var mat := item["mat"] as StandardMaterial3D
		mat.roughness = float(item["rough"])
		mat.albedo_color = item["color"] as Color

func _physics_process(delta: float) -> void:
	_dry_ground(delta)
	# El tejado sigue goteando mucho después de que el suelo empiece a secarse.
	_eaves.wet = maxf(level, _eaves.wet - delta / Tuning.EAVES_DRY_SEC)
	var raining := level > 0.02
	_drops.emitting = raining
	_floor.visible = raining
	if not raining:
		_roof_in = 0.0
		AudioManager.set_rain(0.0, false)
		return
	var camera := get_viewport().get_camera_3d()
	if camera == null:
		return
	var eye := camera.global_position
	var ahead := -camera.global_basis.z
	ahead.y = 0.0
	_drops.global_position = eye + ahead.normalized() * 5.0 + Vector3.UP * HEIGHT_M
	_drops.amount_ratio = level
	# El mapa de alturas solo se rehace al cambiar de casilla.
	_floor.global_position = Vector3(snappedf(eye.x, 6.0), snappedf(eye.y, 2.0) + 4.0, snappedf(eye.z, 6.0))
	_roof_in -= delta
	if _roof_in <= 0.0:
		_roof_in = Tuning.ROOF_INTERVAL
		_roof_ray.from = eye
		_roof_ray.to = eye + Vector3.UP * 12.0
		_roof_ray.collision_mask = ROOF_MASK
		_covered = not get_world_3d().direct_space_state.intersect_ray(_roof_ray).is_empty()
	AudioManager.set_rain(level, _covered)
	_thunder_in -= delta
	if _thunder_in <= 0.0 and level > 0.7:
		_thunder_in = randf_range(16.0, 34.0)
		AudioManager.play_at("thunder", eye + Vector3(randf_range(-60.0, 60.0), 40.0, randf_range(-60.0, 60.0)), 200.0)

func _make_drops() -> GPUParticles3D:
	var out := GPUParticles3D.new()
	out.amount = 3200
	out.lifetime = 1.15
	out.preprocess = 1.0
	out.emitting = false
	out.visibility_aabb = AABB(Vector3(-18.0, -26.0, -18.0), Vector3(36.0, 30.0, 36.0))
	out.collision_base_size = 0.02
	out.transform_align = GPUParticles3D.TRANSFORM_ALIGN_Y_TO_VELOCITY
	var move := ParticleProcessMaterial.new()
	move.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_BOX
	move.emission_box_extents = AREA
	move.direction = Vector3(0.10, -1.0, 0.04)
	move.spread = 1.5
	move.initial_velocity_min = 13.0
	move.initial_velocity_max = 16.0
	move.gravity = Vector3(0.0, -4.0, 0.0)
	move.collision_mode = ParticleProcessMaterial.COLLISION_HIDE_ON_CONTACT
	move.sub_emitter_mode = ParticleProcessMaterial.SUB_EMITTER_AT_COLLISION
	move.sub_emitter_amount_at_collision = 1
	out.process_material = move
	var streak := QuadMesh.new()
	streak.size = Vector2(0.007, 0.42)
	streak.material = _drop_material(Color(0.82, 0.90, 1.0, 0.26), BaseMaterial3D.BILLBOARD_FIXED_Y)
	out.draw_pass_1 = streak
	add_child(out)
	return out

func _make_splash() -> GPUParticles3D:
	var out := GPUParticles3D.new()
	out.amount = 1400
	out.lifetime = 0.22
	out.emitting = false
	out.visibility_aabb = AABB(Vector3(-600.0, -60.0, -600.0), Vector3(1600.0, 160.0, 1600.0))
	var move := ParticleProcessMaterial.new()
	move.gravity = Vector3.ZERO
	move.scale_min = 0.5
	move.scale_max = 1.2
	out.process_material = move
	var ring := TorusMesh.new()
	ring.inner_radius = 0.022
	ring.outer_radius = 0.030
	ring.rings = 10
	ring.ring_segments = 3
	var mat := ShaderMaterial.new()
	mat.shader = RING
	# Tres gotas en la misma superficie del aro. Solo se reserva al crear la lluvia.
	var source := ring.get_mesh_arrays()
	var points: PackedVector3Array = source[Mesh.ARRAY_VERTEX]
	var indices: PackedInt32Array = source[Mesh.ARRAY_INDEX]
	for i in 3:
		var first := points.size()
		for corner in [Vector3(-0.003, 0, -0.002), Vector3(0.003, 0, -0.002), Vector3(0, 0, 0.003), Vector3(0, 0.011, 0)]:
			points.append(Vector3(float(i + 1), 0, 0) + corner)
		for index: int in [0, 1, 2, 0, 3, 1, 1, 3, 2, 2, 3, 0]:
			indices.append(first + index)
	var arrays := []
	arrays.resize(Mesh.ARRAY_MAX)
	arrays[Mesh.ARRAY_VERTEX] = points
	arrays[Mesh.ARRAY_INDEX] = indices
	var splash := ArrayMesh.new()
	splash.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arrays)
	splash.surface_set_material(0, mat)
	splash.custom_aabb = AABB(Vector3(-0.12, -0.01, -0.12), Vector3(0.24, 0.12, 0.24))
	out.draw_pass_1 = splash
	add_child(out)
	return out

func _drop_material(color: Color, billboard: BaseMaterial3D.BillboardMode) -> StandardMaterial3D:
	var mat := StandardMaterial3D.new()
	mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	mat.albedo_color = color
	mat.billboard_mode = billboard
	mat.billboard_keep_scale = true
	return mat
