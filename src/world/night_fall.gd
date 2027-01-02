class_name NightFall
extends Node3D
## La noche de la cosecha. Al cruzar la verja alguien te tumba de un golpe; despiertas en la casona, de noche y con siete años.
## Dirige el golpe, el despertar, la visita, el gateo, la carretera y la vuelta del día, y reanuda donde se guardó.
## Todo lo que cuelga de este nodo es «de la noche»: solo actúa mientras dura (GameState.off_duty).

const EYE_PROP: String = "res://assets/world/props/farm_eye.glb"
const PRINT: String = "res://assets/world/props/print_bare.glb"
## Lo que se aparta él, tumbado en el suelo, para verle solo los pies y el bajo del abrigo.
const FEET_SIDE_M: float = 1.9
const FEET_TO_M: float = 1.25
const FLOOR_LOOK: float = 0.29

@export var wake_head: Vector3
@export var stand_at: Vector3
@export var stand_yaw: float = 0.0
@export var door_at: Vector3
@export var overhead: Vector3
@export var creaks: PackedVector3Array = PackedVector3Array()
@export var wet_trail: PackedVector3Array = PackedVector3Array()
@export var slits: PackedVector3Array = PackedVector3Array()
## Recorrido del gateo bajo la tarima.
@export var crawl: PackedVector3Array = PackedVector3Array()
## Giro del asidero en cada uno de sus sitios.
@export var handle_turns: PackedVector3Array = PackedVector3Array()
@export var eye_at: Vector3
@export var eye_yaw: float = 0.0
@export var exit_at: Vector3
@export var exit_yaw: float = 0.0
@export var road: PackedVector3Array = PackedVector3Array()
@export var gate_at: Vector3
@export var gate_yaw: float = 0.0

var _player: PlayerController
var _tod: TimeOfDay
var _lids := Eyelids.new()
var _him: Conductor
var _chaser: NightChaser
var _busy: bool = false
var _creak_in: float = 0.0
var _slit: int = -1
var _eye_seen: bool = false
var _runner_in: float = 2.0
var _runner_near: bool = false
var _steps_in: float = 0.0
var _steps_left: int = 0

func _enter_tree() -> void:
	add_to_group("night_fall")
	for node in find_children("*", "", true, false):
		node.add_to_group("night")

func setup(player: PlayerController, tod: TimeOfDay) -> void:
	_player = player
	_tod = tod
	add_child(_lids)
	_him = get_node("ConductorFarm") as Conductor
	var handle := get_node("HatchHandle") as Node3D
	handle.rotation_degrees = handle_turns[RunVariation.pick("spot_HatchHandle", handle_turns.size())]
	EventBus.story_event.connect(_on_event)
	EventBus.flag_set.connect(_on_flag)
	_show_night(GameState.is_harvest_night())

# --- El golpe -----------------------------------------------------------------------

func _on_event(event: String) -> void:
	match event:
		"night_fall":
			if not _busy:
				_knock_out()
		"night_gate":
			if not _busy:
				_dawn()
		"night_overhead":
			_steps_left = 2
			_steps_in = 0.6

func _knock_out() -> void:
	_busy = true
	if _player.riding():
		_player.riding().leave()
	_player.set_cinematic(true)
	var eye := _player.camera_rig.camera
	var behind := eye.global_basis.z
	behind = Vector3(behind.x, 0.0, behind.z).normalized()
	AudioManager.hush(11.0)
	AudioManager.play_at("punch", eye.global_position + behind * 1.1, 14.0)
	await _wait(1.0)
	AudioManager.play_at("straw", eye.global_position + behind * 0.9, 12.0)
	await _wait(0.55)
	var cam := _own_camera(eye)
	if GameState.full_scares:
		await _fall_down(cam, behind)
	else:
		await _lids.move_to(0.0, 1.4)
	GameState.set_flag("night_fall")
	await _wait(1.3)
	_enter_house()
	await _wake_up(cam)
	SaveSystem.save_game()
	_busy = false

## La vista cae de lado al asfalto. Unos pies descalzos y mojados se acercan y se paran.
func _fall_down(cam: Camera3D, behind: Vector3) -> void:
	AudioManager.play_ui("knockout")
	var from := cam.global_transform
	var ground := _player.global_position
	# Al ras del asfalto y mirando un poco al suelo: del que llega solo entran los pies y el bajo del abrigo.
	var down := Transform3D(Basis.looking_at(-behind + Vector3.DOWN * FLOOR_LOOK, Vector3.UP) * Basis(Vector3.BACK, 1.38), ground - behind * 0.45 + Vector3.UP * 0.14)
	var tw := cam.create_tween().set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_IN)
	tw.tween_method(func(weight: float) -> void: cam.global_transform = from.interpolate_with(down, weight), 0.0, 1.0, 0.46)
	tw.tween_callback(func() -> void: AudioManager.play_at("thud", ground, 12.0))
	_lids.move_to(0.72, 0.5)
	await tw.finished
	cam.create_tween().tween_property(cam, "fov", 40.0, 2.6).set_trans(Tween.TRANS_SINE)
	await _wait(0.5)
	var feet := ConductorFigure.build()
	feet.audible = true
	add_child(feet)
	feet.hold("")
	var stop := ground - behind * (0.45 + FEET_TO_M)
	var start := stop + behind.cross(Vector3.UP) * FEET_SIDE_M - behind * 0.5
	feet.global_position = start
	feet.rotation.y = atan2(start.x - stop.x, start.z - stop.z)
	_lids.move_to(0.46, 2.6)
	var t := 0.0
	var seconds := start.distance_to(stop) / Tuning.NIGHT_FEET_MPS
	while t < seconds + 1.1:
		if get_tree().paused:
			await get_tree().process_frame
			continue
		var delta := get_process_delta_time()
		t += delta
		var before := feet.global_position
		feet.global_position = start.lerp(stop, minf(t / seconds, 1.0))
		# Al llegar se vuelve hacia ti.
		if t > seconds:
			feet.rotation.y = lerp_angle(feet.rotation.y, atan2(-behind.x, -behind.z), minf(delta * 4.0, 1.0))
		feet.animate(delta, before.distance_to(feet.global_position) / maxf(delta, 0.0001), 0.2)
		await get_tree().process_frame
	feet.click()
	AudioManager.play_at("punch", feet.global_position + Vector3.UP, 14.0)
	await _lids.move_to(0.0, 0.7)
	feet.queue_free()

# --- La casa ------------------------------------------------------------------------

## Pone la noche, la estatura y el sitio. Siempre a oscuras.
func _enter_house() -> void:
	_player.set_child(true)
	_player.teleport_to(stand_at, stand_yaw)
	_tod.blend_to("harvest", 0.05)
	AudioManager.force_music("harvest")
	_show_night(true)

func _wake_up(cam: Camera3D) -> void:
	var yaw := deg_to_rad(stand_yaw)
	cam.fov = _player.camera_rig.camera.fov
	var lying := Transform3D(Basis.from_euler(Vector3(1.22, yaw, 0.10)), wake_head + Vector3.UP * 0.10)
	var sitting := Transform3D(Basis.from_euler(Vector3(0.06, yaw - 0.5, 0.0)), wake_head.lerp(stand_at, 0.35) + Vector3.UP * 0.62)
	cam.global_transform = lying
	await _lids.move_to(0.30, 1.5)
	await _lids.move_to(0.0, 0.5)
	await _wait(0.6)
	await _lids.move_to(0.52, 1.1)
	await _lids.move_to(0.12, 0.22)
	await _lids.move_to(1.0, 0.9)
	_say("vo.night.wake_1")
	await _wait(2.2)
	AudioManager.play_at("creak", stand_at, 9.0)
	await _glide(cam, sitting, 1.5)
	await _wait(0.7)
	await _glide(cam, _player.camera_rig.camera.global_transform, 1.5)
	_player.camera_rig.camera.make_current()
	cam.queue_free()
	_player.set_cinematic(false)
	_say("vo.night.wake_2")

## Coloca al jugador donde toca según lo conseguido: al cargar, al ser atrapado o al reiniciar.
func place() -> void:
	_end_chase()
	_enter_house()
	if GameState.has_flag("night_out"):
		_player.teleport_to(exit_at, exit_yaw)
		_start_chase()
	_slit = -1
	_busy = false

func _on_flag(flag: String) -> void:
	if not GameState.is_harvest_night():
		return
	match flag:
		"hatch_handle":
			_visit()
		"hatch_open":
			SaveSystem.save_game()
		"night_out":
			SaveSystem.save_game()
			_start_chase()

## Con el asidero en la mano se oye abajo el cerrojo, la puerta y su voz.
func _visit() -> void:
	await _wait(1.5)
	AudioManager.play_at("bolt", door_at, 30.0)
	await _wait(1.3)
	GameState.set_flag("farm_visit")
	_wet_floor()
	await _wait(2.2)
	EventBus.vo_line_requested.emit("speaker.conductor", "vo.night.visit_1")

## Su rastro por la tarima, desde la puerta. Lo deja mientras estás arriba.
func _wet_floor() -> void:
	for i in range(1, wet_trail.size()):
		var ahead := (wet_trail[i] - wet_trail[i - 1])
		for n in 2:
			var mark := (load(PRINT) as PackedScene).instantiate() as Node3D
			add_child(mark)
			WorldMaterials.apply(mark)
			mark.add_to_group("night")
			mark.global_position = wet_trail[i - 1].lerp(wet_trail[i], 0.5 * float(n)) + ahead.cross(Vector3.UP).normalized() * (0.09 if n == 0 else -0.09)
			mark.rotation.y = atan2(-ahead.x, -ahead.z)
			mark.scale = Vector3(-1.5 if n == 0 else 1.5, 1.0, 1.6)

func _physics_process(delta: float) -> void:
	if _player == null or not GameState.is_harvest_night() or _busy or GameState.blocks_player() or _player.is_cinematic():
		return
	_creak_in -= delta
	var here := _player.global_position
	if GameState.has_flag("night_out"):
		_tick_road(delta, here)
		return
	if _steps_left > 0 and not GameState.has_flag("farm_visit"):
		_steps_in -= delta
		if _steps_in <= 0.0:
			_steps_left -= 1
			_steps_in = 3.4
			AudioManager.play_at("steps_above", overhead, 22.0)
	if _creak_in <= 0.0 and _player.velocity.length() > 0.6 and not _player.is_crouched():
		for board in creaks:
			if Vector2(board.x - here.x, board.z - here.z).length() < 0.42 and absf(board.y - here.y) < 0.5:
				_creak_in = 4.0
				AudioManager.play_at("creak_long" if _player.is_sprinting_now() else "creak", board, 20.0)
				get_tree().call_group("conductor", "notice", board)
	if _is_under(here):
		_tick_crawl(here)

# --- Bajo la tarima --------------------------------------------------------------------

func _is_under(here: Vector3) -> bool:
	if not GameState.has_flag("hatch_open") or here.y > slits[0].y - 0.5:
		return false
	for i in range(1, crawl.size()):
		if Geometry3D.get_closest_point_to_segment(here, crawl[i - 1], crawl[i]).distance_to(here) < 1.1:
			return true
	return false

## Su farol pasa por las rendijas de encima, tabla a tabla, siguiendo el ruido que haces.
func _tick_crawl(here: Vector3) -> void:
	var lamp := _him.figure().lamp
	lamp.shadow_enabled = true
	for i in slits.size():
		if i > _slit and Vector2(slits[i].x - here.x, slits[i].z - here.z).length() < 0.9:
			_slit = i
			AudioManager.play_at("crawl", here, 7.0)
			_him.notice(slits[mini(i + 1, slits.size() - 1)])
			return
	if not _eye_seen and _slit >= slits.size() - 2 and here.distance_to(eye_at) < 1.9:
		_eye_seen = true
		_peep()

## Cuando ya parece que ha pasado, alguien mira por una rendija.
func _peep() -> void:
	AudioManager.hush(3.5)
	await _wait(0.9)
	var eye := (load(EYE_PROP) as PackedScene).instantiate() as Node3D
	add_child(eye)
	WorldMaterials.apply(eye)
	eye.global_position = eye_at
	eye.rotation.y = deg_to_rad(eye_yaw)
	eye.scale.y = 0.04
	AudioManager.play_at("con_breath", eye_at, 8.0)
	var lid := eye.create_tween()
	lid.tween_property(eye, "scale:y", 1.0, 0.5).set_trans(Tween.TRANS_SINE)
	lid.tween_interval(1.5)
	lid.tween_property(eye, "scale:y", 0.04, 0.09)
	lid.tween_callback(eye.queue_free)
	await _wait(0.45)
	if GameState.full_scares:
		AudioManager.play_ui("sting")
		EventBus.camera_shake_requested.emit(0.3)

# --- La carretera -----------------------------------------------------------------------

func _start_chase() -> void:
	_end_chase()
	_chaser = NightChaser.new()
	_chaser.add_to_group("night")
	_chaser.record(exit_at)
	var mine := _chaser
	await _wait(Tuning.NIGHT_HEAD_START_SEC)
	if mine != _chaser or not GameState.is_harvest_night():
		mine.free()
		return
	AudioManager.play_at("runner", road[0], 24.0)
	_chaser.position = to_local(road[0])
	add_child(_chaser)
	_chaser.start(road, _player)

func _end_chase() -> void:
	if is_instance_valid(_chaser) and _chaser.is_inside_tree():
		_chaser.queue_free()
	_chaser = null

## Algo corre por el arrozal a tu altura. Si paras, para; y los espantapájaros vuelven la cabeza.
func _tick_road(delta: float, here: Vector3) -> void:
	if _chaser and not _chaser.is_inside_tree():
		_chaser.record(here)
	_runner_in -= delta
	var fast := Vector2(_player.velocity.x, _player.velocity.z).length() > 1.4
	if fast and _runner_in <= 0.0:
		_runner_in = Tuning.NIGHT_RUNNER_SEC
		var aside := Basis(Vector3.UP, _player.look_yaw()) * Vector3(7.5, 0.3, -1.5)
		AudioManager.play_at("runner", here + aside, 20.0)
		if not _runner_near:
			_runner_near = true
			_say("vo.night.runner")
	for node in get_children():
		if not String(node.name).begins_with("NightScarecrow"):
			continue
		var crow := node as Node3D
		var to := here - crow.global_position
		if to.length() < Tuning.NIGHT_STARE_M:
			if not crow.has_meta("heard"):
				crow.set_meta("heard", true)
				AudioManager.play_at("straw", crow.global_position + Vector3.UP, 22.0)
			crow.rotation.y = rotate_toward(crow.rotation.y, atan2(to.x, to.z), delta * Tuning.NIGHT_STARE_RPS)

## La verja: luz blanca, todas las cigarras de golpe y la altura de siempre.
func _dawn() -> void:
	_busy = true
	_player.set_cinematic(true)
	if _player.riding():
		_player.riding().abandon()
	_end_chase()
	var white := ColorRect.new()
	white.color = Color(1.0, 0.98, 0.92, 0.0)
	white.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(white)
	white.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	AudioManager.play_ui("catch_breath")
	var tw := white.create_tween()
	tw.tween_property(white, "color:a", 1.0, Tuning.NIGHT_WHITE_IN_SEC).set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN_OUT)
	await tw.finished
	GameState.set_flag("night_over")
	_player.set_child(false)
	_player.teleport_to(gate_at, gate_yaw)
	_player.reset_physics_interpolation()
	_show_night(false)
	_tod.release()
	AudioManager.force_music("")
	EventBus.threat_changed.emit(0.0, "ASLEEP")
	await _wait(0.5)
	var clear := white.create_tween()
	clear.tween_property(white, "color:a", 0.0, Tuning.NIGHT_WHITE_OUT_SEC).set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN_OUT)
	clear.tween_callback(white.queue_free)
	# Al recuperar el control ya se distingue la carretera.
	await _wait(Tuning.NIGHT_WHITE_OUT_SEC * 0.5)
	_player.set_cinematic(false)
	_say("vo.night.day_1")
	if GameState.has_flag("lost_kokeshi"):
		_say("vo.night.day_2")
	SaveSystem.save_game()
	_busy = false

# --- Piezas ---------------------------------------------------------------------------

func _show_night(on: bool) -> void:
	for node in get_children():
		if node is Node3D and not node is Interactable and not node is Conductor:
			(node as Node3D).visible = on
	get_tree().call_group("day_bike", "set_visible", not on)

func _own_camera(eye: Camera3D) -> Camera3D:
	var cam := Camera3D.new()
	add_child(cam)
	cam.cull_mask = eye.cull_mask
	cam.fov = eye.fov
	cam.near = 0.02
	cam.physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF
	cam.global_transform = eye.global_transform
	cam.make_current()
	return cam

func _glide(cam: Camera3D, to: Transform3D, seconds: float) -> void:
	var from := cam.global_transform
	var tw := cam.create_tween().set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN_OUT)
	tw.tween_method(func(t: float) -> void: cam.global_transform = from.interpolate_with(to, t), 0.0, 1.0, seconds)
	await tw.finished

func _say(key: String) -> void:
	EventBus.vo_line_requested.emit("speaker.protagonist", key)

func _wait(seconds: float) -> Signal:
	return get_tree().create_timer(seconds, false).timeout
