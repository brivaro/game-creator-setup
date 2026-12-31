class_name GuideCat
extends Node3D
## La gata del pueblo es la ayuda del juego: espera junto a lo siguiente que hay que hacer y, si te atascas,
## camina hasta la pista. Se eriza cuando el Revisor anda cerca.

const PROP: String = "res://assets/world/props/%s.glb"
var winding_key: Node3D
var _route := PackedVector3Array()
var _waypoint: int = 0
var _feet := RayCast3D.new()
var _clearance := ShapeCast3D.new()
var _pet_left: float = 0.0

var _stops: Array[Dictionary] = []
var _index: int = -1
var _body: Node3D
var _head: Node3D
var _legs: Array[Node3D] = []
var _walk_to: Vector3
var _walking: bool = false
var _relocating: bool = false
var _phase: float = 0.0
var _near_time: float = 0.0
var _meow_in: float = 6.0
var _threat: float = 0.0
var _touch: Interactable

func setup(stops: Array) -> void:
	for item: Variant in stops:
		_stops.append(item as Dictionary)
	_body = Node3D.new()
	add_child(_body)
	_piece("cat_body", _body, Vector3.ZERO)
	_head = _piece("cat_head", _body, Vector3(0.0, 0.285, -0.185))
	for offset: Vector3 in [Vector3(-0.042, 0.19, -0.11), Vector3(0.042, 0.19, -0.11), Vector3(-0.046, 0.19, 0.10), Vector3(0.046, 0.19, 0.10)]:
		_legs.append(_piece("cat_leg", _body, offset))
	_feet.enabled = false
	_feet.target_position = Vector3.DOWN * (Tuning.CAT_STEP_M * 2.0)
	add_child(_feet)
	_clearance.enabled = false
	var volume := SphereShape3D.new()
	volume.radius = Tuning.CAT_RADIUS_M
	_clearance.shape = volume
	_clearance.max_results = 1
	add_child(_clearance)
	_touch = Interactable.new()
	_touch.action_key = "ui.action.pet"
	_touch.sfx = "purr"
	_touch.used.connect(_pet)
	var shape := CollisionShape3D.new()
	var box := BoxShape3D.new()
	box.size = Vector3(0.45, 0.6, 0.6)
	shape.shape = box
	shape.position.y = 0.25
	_touch.add_child(shape)
	add_child(_touch)
	EventBus.threat_changed.connect(func(level: float, _s: String) -> void: _threat = level)
	EventBus.flag_set.connect(func(_f: String) -> void: _choose_stop())
	_choose_stop()

func _choose_stop() -> void:
	# Si se omitió una pista opcional, manda el último hito alcanzado.
	var next := 0
	for i in range(_stops.size() - 2, -1, -1):
		if GameState.has_flag(str(_stops[i]["until"])):
			next = i + 1
			break
	if next != _index:
		_relocating = _index != -1
		if not _relocating:
			global_position = WorldData.to_vec3(_stops[next]["p"])
		_index = next
		_near_time = 0.0
		_walking = false

func _pet(_who: Interactable) -> void:
	_pet_left = Tuning.CAT_PET_SEC
	_touch.enabled = false

func _physics_process(delta: float) -> void:
	if _pet_left > 0.0:
		_pet_left = maxf(0.0, _pet_left - delta)
		_touch.enabled = _pet_left == 0.0
		_head.rotation.z = sin(PI * _pet_left / Tuning.CAT_PET_SEC) * 0.36
	var camera := get_viewport().get_camera_3d()
	if camera == null or _index < 0:
		return
	var stop := _stops[_index]
	var home := WorldData.to_vec3(stop["p"])
	var dist := camera.global_position.distance_to(global_position)
	# Cambia de sitio solo cuando nadie puede verla desaparecer.
	if _relocating:
		var seen := camera.is_position_in_frustum(global_position)
		var home_seen := camera.is_position_in_frustum(home)
		if seen or home_seen:
			_animate(delta, camera, dist)
			return
		global_position = home
		reset_physics_interpolation()
		_relocating = false
		dist = camera.global_position.distance_to(home)
	if dist < 14.0 and GameState.in_gameplay and not GameState.blocks_player():
		_near_time += delta
		_meow_in -= delta
		if stop.has("to") and _near_time > Tuning.CAT_STUCK_SEC and not _walking and global_position.distance_to(home) < 0.6:
			_walking = true
			_route = WorldData.to_path(stop.get("via", []))
			if stop.until == "key_wind" and winding_key:
				_approach_key()
			else:
				_route.append(WorldData.to_vec3(stop["to"]))
			_waypoint = 0
			_walk_to = _route[0]
			_meow_in = randf_range(16.0, 28.0)
			AudioManager.play_at("meow", global_position, 18.0)
		elif _meow_in <= 0.0:
			_meow_in = randf_range(16.0, 28.0)
			AudioManager.play_at("hiss" if _threat > 0.4 else "meow", global_position, 14.0)
	_animate(delta, camera, dist)

# La mesa del vestíbulo se alcanza sin cruzar la puerta de la oficina.
func _approach_key() -> void:
	var key := winding_key.global_position
	var entrance := _route[0]
	var lobby := key.z > entrance.z
	if lobby:
		_route.resize(1)
	var aisle := _route[-1]
	_route.append(Vector3(key.x, aisle.y, aisle.z))
	var offset := -Tuning.CAT_KEY_DISTANCE_M if lobby else Tuning.CAT_KEY_DISTANCE_M
	_route.append(Vector3(key.x, aisle.y, key.z + offset))

# Comprueba apoyo y espacio antes de cada paso, también con puertas en movimiento.
func _advance(delta: float) -> bool:
	var next := global_position.move_toward(Vector3(_walk_to.x, global_position.y, _walk_to.z), Tuning.CAT_WALK_MPS * delta)
	_feet.global_position = next + Vector3.UP * Tuning.CAT_STEP_M
	_feet.force_raycast_update()
	if not _feet.is_colliding() or _feet.get_collision_normal().y < 0.7:
		return false
	next.y = _feet.get_collision_point().y
	_clearance.global_position = global_position + Vector3.UP * (Tuning.CAT_RADIUS_M + Tuning.CAT_STEP_M)
	_clearance.target_position = to_local(next)
	_clearance.force_shapecast_update()
	if _clearance.is_colliding():
		return false
	global_position = next
	return true

func _animate(delta: float, camera: Camera3D, dist: float) -> void:
	var blend := minf(delta * 6.0, 1.0)
	if _walking and _pet_left <= 0.0:
		var dir := _walk_to - global_position
		if Vector2(dir.x, dir.z).length() < 0.05:
			_waypoint += 1
			_walking = _waypoint < _route.size()
			if _walking:
				_walk_to = _route[_waypoint]
		elif _advance(delta):
			rotation.y = lerp_angle(rotation.y, atan2(-dir.x, -dir.z), blend)
			_phase += delta * 11.0
			for i in 4:
				_legs[i].rotation.x = sin(_phase + (PI if i == 1 or i == 2 else 0.0)) * 0.55
			_body.rotation.x = lerpf(_body.rotation.x, 0.0, blend)
			_body.position.y = 0.0
			return
	# Sentada: lomo inclinado, patas traseras recogidas y la mirada en ti.
	_body.rotation.x = lerpf(_body.rotation.x, 0.42 if _threat < 0.4 else 0.0, blend)
	_body.position.y = lerpf(_body.position.y, -0.035 if _threat < 0.4 else 0.03, blend)
	_body.scale.y = 1.0 + 0.012 * sin(Time.get_ticks_msec() * 0.0042) + 0.18 * smoothstep(0.3, 0.8, _threat)
	for i in 4:
		_legs[i].rotation.x = lerpf(_legs[i].rotation.x, -0.42 if i < 2 else 0.75, blend)
	if dist < 12.0:
		var to := camera.global_position - global_position
		var yaw := wrapf(atan2(-to.x, -to.z) - rotation.y, -PI, PI)
		if absf(yaw) > 1.2:
			rotation.y = lerp_angle(rotation.y, atan2(-to.x, -to.z), blend * 0.3)
		_head.rotation.y = lerp_angle(_head.rotation.y, clampf(yaw, -1.1, 1.1), blend)
		_head.rotation.x = lerpf(_head.rotation.x, clampf(atan2(to.y - 0.3, Vector2(to.x, to.z).length()), -0.2, 0.7) - _body.rotation.x, blend)

func _piece(prop: String, parent: Node3D, pos: Vector3) -> Node3D:
	var node := (load(PROP % prop) as PackedScene).instantiate() as Node3D
	node.position = pos
	parent.add_child(node)
	WorldMaterials.apply(node)
	return node
