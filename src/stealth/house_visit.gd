class_name HouseVisit
extends Node3D
## La visita. Al coger el farolillo, él entra en casa de Mio: se sienta a la mesa, busca, deja un billete y se va por el jardín.
## No persigue. Pero si te ve fuera del armario, o con la luz encendida, te atrapa.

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
var _step: int = 0
var _wait: float = 0.0
var _seen: float = 0.0
var _click_in: float = 1.0
var _player: PlayerController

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
	AudioManager.force_music("hunt")
	await get_tree().create_timer(DELAY_SEC).timeout
	if not is_inside_tree() or _figure or GameState.has_flag(end_flag):
		return
	_player = get_tree().get_first_node_in_group("player") as PlayerController
	# No entra mientras estés en la puerta: nadie le ve aparecer.
	while is_inside_tree() and (not GameState.in_gameplay or _player.is_cinematic() or _player.global_position.distance_to(path[0]) < 4.5):
		await get_tree().create_timer(0.4).timeout
	if not is_inside_tree():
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
	_figure.global_position = path[0]
	set_physics_process(true)
	await get_tree().create_timer(2.6).timeout
	if _figure:
		EventBus.vo_line_requested.emit("speaker.conductor", "vo.ch6.visit_1")

## Tras atraparte, se retira y la visita vuelve a empezar cuando entras otra vez.
func reset_patrol() -> void:
	if GameState.has_flag(end_flag) or not GameState.has_flag(start_flag):
		return
	_stop()
	_begin()

func _stop() -> void:
	set_physics_process(false)
	if _figure:
		_figure.queue_free()
		_figure = null
	EventBus.threat_changed.emit(0.0, "ASLEEP")

func _physics_process(delta: float) -> void:
	if GameState.blocks_player() or _player.is_cinematic():
		return
	var before := _figure.global_position
	var act := acts[_step]
	if before.distance_to(path[_step]) > 0.12:
		var dir := path[_step] - before
		_figure.rotation.y = lerp_angle(_figure.rotation.y, atan2(-dir.x, -dir.z), minf(delta * 4.0, 1.0))
		_figure.global_position = before.move_toward(path[_step], SPEED_MPS * delta)
		_figure.hold("")
	else:
		_pause(act, delta)
	if _figure == null:
		return
	_figure.animate(delta, before.distance_to(_figure.global_position) / delta, 0.35)
	_click_in -= delta
	if _click_in <= 0.0:
		_click_in = 2.8
		AudioManager.play_at("punch", _figure.global_position + EYE, 20.0)
		_figure.click()
	_look_for_player(delta)

func _pause(act: String, delta: float) -> void:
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
	var covered := GameState.is_hidden and _player.is_crouched() and not GameState.lantern_on
	var sees := false
	if not covered and to.length() < SIGHT_M and not GameState.has_flag(end_flag):
		var query := PhysicsRayQueryParameters3D.create(_figure.global_position + EYE, camera, 1)
		sees = get_world_3d().direct_space_state.intersect_ray(query).is_empty()
	_seen = clampf(_seen + delta * (1.1 if sees else -0.6), 0.0, 1.0)
	if sees:
		_figure.watch(camera)
	EventBus.threat_changed.emit(_seen, "SUSPECT" if sees else "LISTEN")
	if _seen >= 1.0:
		_seen = 0.0
		if GameState.is_gentle():
			EventBus.vo_line_requested.emit("speaker.conductor", "vo.caught")
			return
		GameState.recent_catches += 1
		EventBus.player_caught.emit(self)

# Órdenes del grupo «conductor» que a él, de visita, no le afectan.
func notice(_at: Vector3) -> void:
	pass

func hear_pebble(_at: Vector3, _from: Vector3) -> void:
	pass

func hear_handcar(_at: Vector3) -> void:
	pass

func see_bait(_bait: DroppedLantern) -> void:
	pass

func obey_whistle(_from: Vector3) -> void:
	pass
