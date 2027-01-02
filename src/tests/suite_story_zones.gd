extends Node
## Cruza los volúmenes del mundo por ambos lados sin cargar la simulación de los capítulos.
var _player: PlayerController
var _heard: Array[String] = []
var _events: Array[String] = []
var _failed: int = 0

func run() -> int:
	_player = (load("res://src/player/player.tscn") as PackedScene).instantiate() as PlayerController
	add_child(_player)
	_player.set_physics_process(false)
	EventBus.vo_line_requested.connect(func(_speaker: String, key: String) -> void: _heard.append(key))
	EventBus.story_event.connect(func(key: String) -> void: _events.append(key))
	GameState.reset_run()
	GameState.in_gameplay = true
	var ids: Dictionary = {}
	var world := (load("res://src/world/world.tscn") as PackedScene).instantiate()
	for region in world.get_children():
		for node in region.get_children():
			var zone := node as StoryTrigger
			if not zone:
				continue
			var key := zone._done_flag()
			if ids.has(key):
				push_error("Identificador de zona repetido: " + key)
				_failed += 1
			ids[key] = true
			await _cross(zone.duplicate() as StoryTrigger)
	world.free()
	Engine.time_scale = 4.0
	await _test_pause()
	Engine.time_scale = 1.0
	print("Zonas comprobadas: ", ids.size())
	return _failed + int(ids.is_empty())

func _test_pause() -> void:
	var visit := HouseVisit.new()
	visit.start_flag = "test_visit"
	visit.end_flag = "test_exit"
	visit.path = PackedVector3Array([Vector3.ZERO, Vector3.RIGHT])
	visit.acts = PackedStringArray(["sit", "exit"])
	add_child(visit)
	_player.teleport_to(Vector3.RIGHT * 12.0, 0)
	_player.set_cinematic(true)
	GameState.set_flag(visit.start_flag)
	await get_tree().create_timer(4.7).timeout
	visit.reset_patrol()
	await get_tree().create_timer(4.7).timeout
	var radio := RadioSet.new()
	radio.vo_lines = PackedStringArray(["vo.ch6.radio_1"])
	radio.wake_flag = "test_radio"
	add_child(radio)
	_heard.clear()
	_player.set_cinematic(false)
	GameState.set_flag(radio.wake_flag)
	var phone := PhoneBooth.new()
	phone.sets_flag = "phone_answered"
	add_child(phone)
	GameState.set_flag("phone_rings")
	phone.interact(_player)
	get_tree().paused = true
	await get_tree().create_timer(9.4).timeout
	if visit.figure() or not _heard.is_empty() or phone.can_interact():
		push_error("La visita o la radio avanzaron en pausa")
		_failed += 1
	get_tree().paused = false
	await get_tree().create_timer(0.65).timeout
	if visit.get_child_count() != 1 or _heard.count("vo.ch6.hide") != 1:
		push_error("Reinicio con visitas simultáneas")
		_failed += 1
	await get_tree().create_timer(8.7).timeout
	if _heard.count("vo.ch6.radio_1") != 1:
		push_error("La radio no se reanudó una sola vez")
		_failed += 1
	if not phone.can_interact():
		push_error("La melodía debe poder repetirse después de terminar")
		_failed += 1
	phone.free()
	visit.free()
	radio.free()

func _cross(zone: StoryTrigger) -> void:
	var shape := zone.get_node("Shape") as CollisionShape3D
	var width := (shape.shape as BoxShape3D).size.x
	var middle := zone.transform * shape.position - Vector3.UP * 0.85
	var offset := zone.basis.x * (width * 0.5 + 2.0)
	_heard.clear()
	_events.clear()
	GameState.flags.erase(zone.unless_flag)
	GameState.set_flag(zone.requires_flag)
	for cycle in 2:
		_player.teleport_to(middle - offset, 0)
		add_child(zone)
		for pass_index in (6 if cycle == 0 else 1):
			await _place(middle, zone.needs_look_at)
			await _place(middle + offset * (1 if pass_index % 2 == 0 else -1))
		remove_child(zone)
		if cycle == 0:
			var restored := zone.duplicate() as StoryTrigger
			zone.free()
			zone = restored
			GameState.apply_save_dict(GameState.to_save_dict())
			GameState.in_gameplay = true
	var expected := [] if zone.event.is_empty() else [zone.event]
	if _heard != Array(zone.vo_lines) or _events != expected or not GameState.has_flag(zone._done_flag()):
		push_error("%s: voces %s, sucesos %s" % [zone.name, _heard, _events])
		_failed += 1
	zone.free()

func _place(pos: Vector3, target: Vector3 = Vector3.ZERO) -> void:
	_player.teleport_to(pos, 0)
	if target != Vector3.ZERO:
		var dir := (target - _player.camera_rig.camera.global_position).normalized()
		_player._set_look(atan2(-dir.x, -dir.z), asin(dir.y))
	for i in 3:
		await get_tree().physics_frame
