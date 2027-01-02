class_name HouseVisit
extends Node3D
## La visita. Al coger el farolillo, él entra en casa de Mio: se sienta a la mesa, busca, deja un billete y se va por el jardín.
## Si te ve se acerca, al perderte vuelve a su recorrido.

@export var start_flag: String = ""
@export var end_flag: String = ""
@export var seat_flag: String = ""
## Puntos del recorrido en coordenadas del mundo y lo que hace al llegar a cada uno.
@export var path: PackedVector3Array = PackedVector3Array()
@export var acts: PackedStringArray = PackedStringArray()
## Hacia dónde está el escondite: ahí mira cuando busca.
@export var closet: Vector3 = Vector3.ZERO

const SPEED_MPS: float = 1.15
const DELAY_SEC: float = 4.5
const SIGHT_M: float = 7.5
const EYE: Vector3 = Vector3(0.0, 1.8, 0.0)
## Cuánto dura cada parada.
const PAUSE: Dictionary = {"sit": 5.2, "door": 1.5, "peer": 4.6, "offer": 2.4, "bow": 2.2, "listen": 2.4, "exit": 0.4}
const POSE: Dictionary = {"sit": "seiza", "door": "door", "peer": "peer", "offer": "offer", "bow": "bow", "listen": "listen", "exit": "door"}

var _figure: ConductorFigure
var _attempt: int = 0
var _step: int = 0
var _wait: float = 0.0
var _seen: float = 0.0
var _approach: bool = false
var _return_to: Vector3
var _returning: bool = false
var _click_in: float = 1.0
var _player: PlayerController
## El registro del armario contigo dentro.
var _close: CloseCall

func _ready() -> void:
	add_to_group("conductor")
	set_physics_process(false)
	EventBus.flag_set.connect(func(flag: String) -> void:
		if flag == start_flag:
			_begin()
	)
	if GameState.has_flag(start_flag) and not GameState.has_flag(end_flag):
		_begin.call_deferred()

func figure() -> ConductorFigure:
	return _figure

func _begin() -> void:
	if GameState.has_flag(end_flag):
		return
	_attempt += 1
	var attempt := _attempt
	AudioManager.force_music("hunt")
	await get_tree().create_timer(DELAY_SEC, false).timeout
	if attempt != _attempt or not is_inside_tree() or _figure or GameState.has_flag(end_flag):
		return
	_player = get_tree().get_first_node_in_group("player") as PlayerController
	# No entra mientras estés en la puerta: nadie le ve aparecer.
	while attempt == _attempt and is_inside_tree() and (GameState.blocks_player() or _player.is_cinematic() or _player.global_position.distance_to(path[0]) < 4.5):
		await get_tree().create_timer(0.4, false).timeout
	if attempt != _attempt or not is_inside_tree() or _figure or GameState.has_flag(end_flag):
		return
	AudioManager.play_at("door", path[0], 24.0)
	EventBus.vo_line_requested.emit("speaker.protagonist", "vo.ch6.hide")
	EventBus.hint_requested.emit("ui.hint.closet", "lantern_toggle", 9.0)
	_figure = ConductorFigure.build()
	_figure.audible = true
	add_child(_figure)
	_step = 0
	_wait = 0.0
	_seen = 0.0
	_approach = false
	_returning = false
	_close = null
	_figure.global_position = path[0]
	_figure.reveal()
	set_physics_process(true)
	await get_tree().create_timer(2.6, false).timeout
	if attempt == _attempt and _figure:
		EventBus.vo_line_requested.emit("speaker.conductor", "vo.ch6.visit_1")

## Tras atraparte, se retira y la visita vuelve a empezar cuando entras otra vez.
func reset_patrol() -> void:
	if GameState.has_flag(end_flag) or not GameState.has_flag(start_flag):
		return
	_stop()
	_begin()

func _stop() -> void:
	set_physics_process(false)
	if _close:
		_close.cancel()
	_close = null
	if _figure:
		_figure.queue_free()
		_figure = null
	EventBus.threat_changed.emit(0.0, "ASLEEP")

func _physics_process(delta: float) -> void:
	if GameState.blocks_player() or _player.is_cinematic():
		return
	if _close:
		_tick_close(delta)
		return
	var before := _figure.global_position
	var act := acts[_step]
	var goal := _return_to if _returning else path[_step]
	if _approach:
		_figure.hold("")
	elif before.distance_to(goal) > 0.12:
		var dir := goal - before
		_figure.rotation.y = lerp_angle(_figure.rotation.y, atan2(-dir.x, -dir.z), minf(delta * 4.0, 1.0))
		_figure.global_position = before.move_toward(goal, SPEED_MPS * delta)
		_figure.hold("")
	elif _returning:
		_returning = false
	else:
		_pause(act, delta)
	if _figure == null:
		return
	_figure.animate(delta, Tuning.VISIT_APPROACH_MPS if _approach else before.distance_to(_figure.global_position) / delta, 0.35)
	_click_in -= delta
	if _click_in <= 0.0:
		_click_in = 2.8
		AudioManager.play_at("punch", _figure.global_position + EYE, 20.0)
		_figure.click()
	_look_for_player(delta)

## Con alguien dentro del armario, asomarse es abrirlo. Después sigue su recorrido.
func _tick_close(delta: float) -> void:
	var result := _close.tick(delta)
	_figure.animate(delta, 0.0, 0.5)
	EventBus.threat_changed.emit(_close.dread(), "CLOSE")
	if result == CloseCall.Result.GOING:
		return
	_close = null
	_step += 1
	_wait = 0.0
	if result == CloseCall.Result.FOUND:
		_catch()
	else:
		EventBus.vo_line_requested.emit("speaker.conductor", "vo.ch6.closet")

func _spot_taken() -> HideSpot:
	for node in get_tree().get_nodes_in_group("hide_spots"):
		var spot := node as HideSpot
		if spot.has_player() and spot.global_position.distance_to(_figure.global_position) < Tuning.CLOSE_CALL_RANGE_M:
			return spot
	return null

func _catch() -> void:
	if GameState.is_gentle():
		EventBus.vo_answer_requested.emit("speaker.conductor", "vo.caught")
		return
	GameState.recent_catches += 1
	EventBus.player_caught.emit(self)

func _pause(act: String, delta: float) -> void:
	if act == "peer" and _wait <= 0.0:
		var spot := _spot_taken()
		if spot and not GameState.lantern_on and CloseCall.fits(_figure, _player, spot.door):
			_close = CloseCall.new(_figure, _figure, _player, spot.door)
			EventBus.hint_requested.emit("ui.hint.still", "", 6.0)
			return
	if act == "peer" or act == "bow" or act == "listen":
		var dir := closet - _figure.global_position
		_figure.rotation.y = lerp_angle(_figure.rotation.y, atan2(-dir.x, -dir.z), minf(delta * 3.0, 1.0))
		_figure.watch(closet)
	else:
		_figure.stop_watching()
	if POSE.has(act):
		_figure.hold(str(POSE[act]), 3.2)
	if _wait <= 0.0:
		match act:
			"peer":
				AudioManager.play_at("con_breath", _figure.global_position + EYE, 10.0)
			"offer":
				AudioManager.play_at("paper", _figure.global_position)
				GameState.set_flag(seat_flag)
				EventBus.vo_line_requested.emit("speaker.conductor", "vo.ch6.visit_2")
			"exit":
				GameState.set_flag(end_flag)
	_wait += delta
	if _wait < float(PAUSE.get(act, 0.0)):
		return
	_wait = 0.0
	_step += 1
	if _step >= path.size():
		AudioManager.force_music("")
		_stop()

func _look_for_player(delta: float) -> void:
	var camera := _player.camera_rig.camera.global_position
	var to := camera - _figure.global_position
	var covered := GameState.debug.has("unseen") or GameState.is_hidden and _player.is_crouched() and not GameState.lantern_on
	if GameState.is_hidden and not covered:
		var spot := _spot_taken()
		covered = spot != null and spot.door != null and spot.door.is_shut()
	var sees := false
	if not covered and to.length() < SIGHT_M and not GameState.has_flag(end_flag):
		var query := PhysicsRayQueryParameters3D.create(_figure.global_position + EYE, camera, 1)
		sees = get_world_3d().direct_space_state.intersect_ray(query).is_empty()
	_seen = clampf(_seen + delta * (1.1 if sees else -0.6), 0.0, 1.0)
	if sees:
		_figure.watch(camera)
	EventBus.threat_changed.emit(_seen, "SUSPECT" if sees else "LISTEN")
	if not sees:
		if _approach:
			_approach = false
			_returning = true
			_figure.stop_watching()
		return
	if _seen >= 1.0 and not _returning:
		var target := _player.global_position
		var feet := _figure.global_position
		if feet.distance_to(target) > Tuning.conductor_reach_m:
			# No atraviesa la mesa ni el armario para llegar a un rostro visible.
			target.y = feet.y
			var chest := Vector3.UP * 0.65
			var ray := PhysicsRayQueryParameters3D.create(feet + chest, target + chest, 1)
			var blocked := not get_world_3d().direct_space_state.intersect_ray(ray).is_empty()
			if _approach:
				ray.from = _return_to + chest
				blocked = blocked or feet.distance_to(_return_to) >= Tuning.VISIT_APPROACH_LIMIT_M or not get_world_3d().direct_space_state.intersect_ray(ray).is_empty()
			if blocked:
				_seen = 0.0
				_returning = _approach
				_approach = false
				return
			if not _approach:
				_return_to = feet
				_approach = true
			var dir := target - feet
			_figure.rotation.y = lerp_angle(_figure.rotation.y, atan2(-dir.x, -dir.z), minf(delta * 6.0, 1.0))
			_figure.global_position = feet.move_toward(target, Tuning.VISIT_APPROACH_MPS * delta)
			return
		_seen = 0.0
		_returning = _approach
		_approach = false
		_catch()

## Un ruido en el armario antes de que le toque: va a mirarlo ya.
func notice(at: Vector3) -> void:
	var peek := acts.find("peer")
	if _figure and _close == null and _step < peek and _figure.global_position.distance_to(at) < Tuning.CLOSE_CALL_RANGE_M and at.distance_to(closet) < 2.5:
		_wait = 0.0
		_step = peek

# Órdenes del grupo «conductor» que a él, de visita, no le afectan.

func hear_pebble(_at: Vector3, _from: Vector3) -> void:
	pass

func hear_handcar(_at: Vector3) -> void:
	pass

func see_bait(_bait: DroppedLantern) -> void:
	pass

func obey_whistle(_from: Vector3) -> void:
	pass
