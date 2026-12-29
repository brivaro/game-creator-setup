class_name GuideCat
extends Node3D
## La gata del pueblo es la ayuda del juego: espera junto a lo siguiente que hay que hacer y, si te atascas,
## camina hasta la pista. Se eriza cuando el Revisor anda cerca.

const PROP: String = "res://assets/world/props/%s.glb"
const WALK_MPS: float = 1.5
const STUCK_SEC: float = 75.0
const RELOCATE_M: float = 26.0

var _stops: Array[Dictionary] = []
var _index: int = -1
var _body: Node3D
var _head: Node3D
var _legs: Array[Node3D] = []
var _walk_to: Vector3
var _walking: bool = false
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
	_touch = Interactable.new()
	_touch.action_key = "ui.action.pet"
	_touch.sfx = "purr"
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
	var next := _stops.size() - 1
	for i in _stops.size():
		if not GameState.has_flag(str(_stops[i]["until"])):
			next = i
			break
	if next != _index:
		_index = next
		_near_time = 0.0
		_walking = false

func _process(delta: float) -> void:
	var camera := get_viewport().get_camera_3d()
	if camera == null or _index < 0:
		return
	var stop := _stops[_index]
	var home := WorldData.to_vec3(stop["p"])
	var dist := camera.global_position.distance_to(global_position)
	# Cambia de sitio solo cuando nadie puede verla desaparecer.
	if not _walking and global_position.distance_to(home) > 0.5 and _near_time <= 0.0:
		var seen := camera.is_position_in_frustum(global_position) and dist < 90.0
		var home_seen := camera.is_position_in_frustum(home) and camera.global_position.distance_to(home) < RELOCATE_M
		if not seen and not home_seen:
			global_position = home
			dist = camera.global_position.distance_to(home)
	if dist < 14.0 and GameState.in_gameplay and not GameState.blocks_player():
		_near_time += delta
		_meow_in -= delta
		if _meow_in <= 0.0:
			_meow_in = randf_range(16.0, 28.0)
			AudioManager.play_at("hiss" if _threat > 0.4 else "meow", global_position, 14.0)
		if stop.has("to") and _near_time > STUCK_SEC and not _walking and global_position.distance_to(home) < 0.6:
			_walking = true
			_walk_to = WorldData.to_vec3(stop["to"])
			AudioManager.play_at("meow", global_position, 18.0)
	_animate(delta, camera, dist)

func _animate(delta: float, camera: Camera3D, dist: float) -> void:
	var blend := minf(delta * 6.0, 1.0)
	if _walking:
		var dir := _walk_to - global_position
		if dir.length() < 0.15:
			_walking = false
		else:
			global_position = global_position.move_toward(_walk_to, WALK_MPS * delta)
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
