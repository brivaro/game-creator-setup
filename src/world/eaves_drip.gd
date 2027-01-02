class_name EavesDrip
extends Node3D
## Goterones del borde de los tejados: caen de la punta de cada teja mientras llueve y un buen rato después.
## Los aleros salen del generador (world.json), así que solo gotea donde hay un tejado de verdad.

const SLOTS: int = 16
const GRAVITY: float = 9.8

## Agua que queda arriba, de 0 a 1. La pone Weather.
var wet: float = 0.0

var _eaves: Array[PackedVector3Array] = []
var _near: PackedInt32Array = PackedInt32Array()
var _search_in: float = 0.0
var _next_in: float = 0.0
var _drops: Array[Dictionary] = []
var _ray := PhysicsRayQueryParameters3D.new()

func setup(data: WorldData) -> void:
	for item: Variant in data.raw.get("eaves", []) as Array:
		var e := item as Array
		_eaves.append(PackedVector3Array([Vector3(e[0], e[1], e[2]), Vector3(e[3], e[4], e[5])]))
	_ray.collision_mask = 1
	var bead := SphereMesh.new()
	bead.radius = 0.006
	bead.height = 0.034
	bead.radial_segments = 6
	bead.rings = 3
	bead.material = _water(0.55)
	var ring := TorusMesh.new()
	ring.inner_radius = 0.030
	ring.outer_radius = 0.036
	ring.rings = 14
	ring.ring_segments = 3
	for i in SLOTS:
		var drop := _piece(bead)
		var splash := _piece(ring)
		splash.material_override = _water(0.45)
		_drops.append({"drop": drop, "ring": splash, "from": Vector3.ZERO, "floor": 0.0, "t": -1.0, "age": -1.0})

func _piece(mesh: Mesh) -> MeshInstance3D:
	var node := MeshInstance3D.new()
	node.mesh = mesh
	node.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	node.visible = false
	add_child(node)
	return node

func _water(alpha: float) -> StandardMaterial3D:
	var mat := StandardMaterial3D.new()
	mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	mat.albedo_color = Color(0.86, 0.93, 1.0, alpha)
	return mat

func _physics_process(delta: float) -> void:
	_fall(delta)
	if wet < 0.02 or _eaves.is_empty():
		return
	var camera := get_viewport().get_camera_3d()
	if camera == null:
		return
	_search_in -= delta
	if _search_in <= 0.0:
		_search_in = Tuning.EAVES_SEARCH_SEC
		_near.clear()
		for i in _eaves.size():
			if Geometry3D.get_closest_point_to_segment(camera.global_position, _eaves[i][0], _eaves[i][1]).distance_to(camera.global_position) < Tuning.EAVES_REACH_M:
				_near.append(i)
	_next_in -= delta
	if _next_in > 0.0 or _near.is_empty():
		return
	_next_in = randf_range(0.03, 0.16) / maxf(wet, 0.05)
	_let_go(camera.global_position)

func _let_go(ear: Vector3) -> void:
	for slot in _drops:
		if float(slot["t"]) >= 0.0 or float(slot["age"]) >= 0.0:
			continue
		var eave := _eaves[_near[randi() % _near.size()]]
		var length := eave[0].distance_to(eave[1])
		# Las tejas acaban cada treinta centímetros.
		var along := (floorf(randf() * length / 0.30) + 0.5) * 0.30
		var from := eave[0].move_toward(eave[1], minf(along, length))
		if from.distance_to(ear) > Tuning.EAVES_REACH_M:
			return
		_ray.from = from
		_ray.to = from + Vector3.DOWN * 9.0
		var hit := get_world_3d().direct_space_state.intersect_ray(_ray)
		if hit.is_empty():
			return
		slot["from"] = from
		# Salta de un alero a otro: que la interpolación no dibuje el trayecto.
		var drop := slot["drop"] as MeshInstance3D
		drop.global_position = from
		drop.reset_physics_interpolation()
		slot["floor"] = (hit["position"] as Vector3).y
		slot["t"] = 0.0
		return

func _fall(delta: float) -> void:
	for slot in _drops:
		var drop := slot["drop"] as MeshInstance3D
		var ring := slot["ring"] as MeshInstance3D
		if float(slot["t"]) >= 0.0:
			slot["t"] = float(slot["t"]) + delta
			var from := slot["from"] as Vector3
			var y := from.y - 0.5 * GRAVITY * float(slot["t"]) ** 2
			drop.visible = true
			drop.global_position = Vector3(from.x, maxf(y, float(slot["floor"])), from.z)
			if y <= float(slot["floor"]):
				drop.visible = false
				slot["t"] = -1.0
				slot["age"] = 0.0
				ring.global_position = Vector3(from.x, float(slot["floor"]) + 0.012, from.z)
				ring.reset_physics_interpolation()
				if randf() < 0.34:
					AudioManager.play_at("drip", ring.global_position, 6.0)
		if float(slot["age"]) >= 0.0:
			slot["age"] = float(slot["age"]) + delta
			var k := float(slot["age"]) / 0.34
			ring.visible = k < 1.0
			ring.scale = Vector3.ONE * lerpf(0.4, 2.3, k)
			(ring.material_override as StandardMaterial3D).albedo_color.a = 0.45 * (1.0 - k)
			if k >= 1.0:
				slot["age"] = -1.0
