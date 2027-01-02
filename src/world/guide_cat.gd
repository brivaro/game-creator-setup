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
var _tail: Node3D
var _ears: Array[Node3D] = []
var _lids: Node3D
var _hump: Node3D
var _clock: float = 0.0
var _lash_in: float = 4.0
var _lash_left: float = 0.0
var _flick_in: float = 2.0
var _flick_left: float = 0.0
var _flick_ear: int = 0
var _blink_in: float = 3.0
var _blink_left: float = 0.0
## Lo que hace sentada cuando se aburre: "lick", "stretch" o nada.
var _idle: StringName = &""
var _idle_in: float = 8.0
var _idle_left: float = 0.0
var _idle_total: float = 1.0
var _menace: Node3D
var _menace_in: float = 0.0

func setup(stops: Array) -> void:
	for item: Variant in stops:
		_stops.append(item as Dictionary)
	_body = Node3D.new()
	add_child(_body)
	_piece("cat_body", _body, Vector3.ZERO)
	_head = _piece("cat_head", _body, Vector3(0.0, 0.285, -0.185))
	for offset: Vector3 in [Vector3(-0.042, 0.19, -0.11), Vector3(0.042, 0.19, -0.11), Vector3(-0.046, 0.19, 0.10), Vector3(0.046, 0.19, 0.10)]:
		_legs.append(_piece("cat_leg", _body, offset))
	_tail = _piece("cat_tail", _body, Vector3(0.0, 0.228, 0.135))
	_ears = [_piece("cat_ear_l", _head, Vector3(-0.036, 0.046, 0.004)), _piece("cat_ear_r", _head, Vector3(0.036, 0.046, 0.004))]
	_lids = _piece("cat_lids", _head, Vector3(0.0, 0.006, 0.0))
	_lids.visible = false
	_hump = _piece("cat_hump", _body, Vector3(0.0, 0.205, 0.02))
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
	var alarm := smoothstep(0.3, 0.6, _threat)
	var moving := _walking and _pet_left <= 0.0
	_clock += delta
	_idle_tick(delta, moving or alarm > 0.0 or _pet_left > 0.0, dist)
	_fidget(delta, alarm, moving)
	if moving:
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
	# Sentada: lomo inclinado, patas traseras recogidas y la mirada en ti. Erizada, en pie y con las patas tiesas.
	var calm := _threat < 0.4
	var pitch := 0.42 if calm else 0.0
	var height := -0.035 if calm else 0.035
	var front := -0.42 if calm else 0.0
	var rear := 0.75 if calm else 0.0
	var idle_weight := _idle_weight()
	var paw := front
	if _idle == &"stretch":
		pitch = lerpf(pitch, -0.24, idle_weight)
		height = lerpf(height, -0.045, idle_weight)
		front = lerpf(front, 1.1, idle_weight)
		rear = lerpf(rear, 0.55, idle_weight)
		paw = front
	elif _idle == &"lick":
		paw = lerpf(front, 1.62 + 0.12 * sin(_clock * 9.0), idle_weight)
	_body.rotation.x = lerpf(_body.rotation.x, pitch, blend)
	_body.position.y = lerpf(_body.position.y, height, blend)
	_body.scale.y = 1.0 + 0.016 * sin(_clock * TAU / Tuning.CAT_BREATH_SEC) + 0.08 * alarm
	for i in 4:
		var aim := rear if i >= 2 else (paw if i == 1 else front)
		_legs[i].rotation.x = lerpf(_legs[i].rotation.x, aim, blend)
	if _idle == &"lick":
		_head.rotation.y = lerp_angle(_head.rotation.y, -0.24 * idle_weight, blend)
		_head.rotation.x = lerpf(_head.rotation.x, (-0.42 + 0.13 * sin(_clock * 9.0)) * idle_weight - _body.rotation.x, blend)
	elif _idle == &"stretch":
		_head.rotation.y = lerp_angle(_head.rotation.y, 0.0, blend)
		_head.rotation.x = lerpf(_head.rotation.x, 0.45 * idle_weight, blend)
	elif dist < 12.0 or alarm > 0.0:
		var target := camera.global_position
		if alarm > 0.0 and _menace != null and is_instance_valid(_menace):
			target = _menace.global_position + Vector3.UP * 1.4
		var to := target - global_position
		var yaw := wrapf(atan2(-to.x, -to.z) - rotation.y, -PI, PI)
		if absf(yaw) > 1.2:
			rotation.y = lerp_angle(rotation.y, atan2(-to.x, -to.z), blend * 0.3)
		_head.rotation.y = lerp_angle(_head.rotation.y, clampf(yaw, -1.1, 1.1), blend)
		_head.rotation.x = lerpf(_head.rotation.x, clampf(atan2(to.y - 0.3, Vector2(to.x, to.z).length()), -0.2, 0.7) - _body.rotation.x, blend)

## Cuánto está metida en el gesto: entra y sale sin tirones.
func _idle_weight() -> float:
	if _idle == &"":
		return 0.0
	return smoothstep(0.0, 0.6, minf(_idle_total - _idle_left, _idle_left))

func _idle_tick(delta: float, busy: bool, dist: float) -> void:
	if busy:
		_idle = &""
		return
	if _idle != &"":
		_idle_left -= delta
		if _idle_left <= 0.0:
			_idle = &""
		return
	if dist > 14.0:
		return
	_idle_in -= delta
	if _idle_in <= 0.0:
		_idle_in = randf_range(Tuning.CAT_IDLE_MIN_SEC, Tuning.CAT_IDLE_MAX_SEC)
		_idle = &"lick" if randf() < 0.65 else &"stretch"
		_idle_total = Tuning.CAT_LICK_SEC if _idle == &"lick" else Tuning.CAT_STRETCH_SEC
		_idle_left = _idle_total

# Cola, orejas, párpados y lomo: lo que nunca se está quieto.
func _fidget(delta: float, alarm: float, moving: bool) -> void:
	var blend := minf(delta * 5.0, 1.0)
	# La cola se mece y de vez en cuando da un latigazo.
	_lash_in -= delta
	if _lash_in <= 0.0:
		_lash_in = randf_range(Tuning.CAT_LASH_MIN_SEC, Tuning.CAT_LASH_MAX_SEC)
		_lash_left = Tuning.CAT_LASH_SEC
	_lash_left = maxf(0.0, _lash_left - delta)
	var done := 1.0 - _lash_left / Tuning.CAT_LASH_SEC
	var lash := sin(PI * done) * sin(TAU * 1.5 * done) * deg_to_rad(Tuning.CAT_TAIL_LASH_DEG)
	var sway := sin(_clock * TAU / Tuning.CAT_TAIL_SEC) * deg_to_rad(Tuning.CAT_TAIL_SWAY_DEG)
	# Sentada la arrastra por el suelo; andando y erizada, en alto.
	var raised := moving or alarm > 0.0 or _idle == &"stretch"
	_tail.rotation.x = lerpf(_tail.rotation.x, (-0.15 if alarm > 0.0 else 0.15) if raised else 1.5, blend)
	_tail.rotation.y = 0.0 if raised else sway + lash
	_tail.rotation.z = (sway * 0.5 + lash) if raised else 0.0
	var puff := 1.0 + 0.7 * alarm
	_tail.scale = Vector3(puff, 1.0 + 0.15 * alarm, puff)
	# El lomo sale de dentro del cuerpo al arquearse.
	_hump.position.y = lerpf(_hump.position.y, 0.205 + 0.046 * alarm, blend)
	_flick_in -= delta
	if _flick_in <= 0.0:
		_flick_in = randf_range(1.5, 6.0)
		_flick_left = 0.3
		_flick_ear = randi() % 2
	_flick_left = maxf(0.0, _flick_left - delta)
	var back := deg_to_rad(Tuning.CAT_EAR_BACK_DEG) * maxf(alarm, 0.3 if _idle == &"stretch" or _pet_left > 0.0 else 0.0)
	for i in 2:
		_ears[i].rotation.x = lerpf(_ears[i].rotation.x, back, blend)
		var turn := sin(PI * _flick_left / 0.3) if i == _flick_ear else 0.0
		_ears[i].rotation.y = turn * deg_to_rad(Tuning.CAT_EAR_DEG) * (-1.0 if i == 0 else 1.0)
	_blink(delta, alarm)
	_find_menace(delta, alarm)

# Parpadeo lento; mientras la acarician entorna los ojos y erizada no los cierra.
func _blink(delta: float, alarm: float) -> void:
	var shut := 0.0
	if alarm <= 0.0:
		_blink_in -= delta
		if _blink_in <= 0.0:
			_blink_in = randf_range(3.0, 7.0)
			_blink_left = Tuning.CAT_BLINK_SEC
		_blink_left = maxf(0.0, _blink_left - delta)
		shut = sin(PI * _blink_left / Tuning.CAT_BLINK_SEC)
		if _pet_left > 0.0 or _idle == &"lick":
			shut = 1.0
	_lids.visible = shut > 0.05
	_lids.scale.y = clampf(shut, 0.05, 1.0)

func _find_menace(delta: float, alarm: float) -> void:
	_menace_in -= delta
	if alarm <= 0.0 or _menace_in > 0.0:
		return
	_menace_in = 0.5
	_menace = null
	var nearest := 40.0
	for node: Node in get_tree().get_nodes_in_group("conductor"):
		var other := node as Node3D
		if other != null and other.is_visible_in_tree():
			var gap := global_position.distance_to(other.global_position)
			if gap < nearest:
				nearest = gap
				_menace = other

func _piece(prop: String, parent: Node3D, pos: Vector3) -> Node3D:
	var node := (load(PROP % prop) as PackedScene).instantiate() as Node3D
	node.position = pos
	parent.add_child(node)
	WorldMaterials.apply(node)
	return node
