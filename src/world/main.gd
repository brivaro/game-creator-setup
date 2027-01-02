extends Node3D
## Raíz única del juego. El menú, el viaje y la historia ocurren en el mismo mundo, sin pantallas de carga:
## MENU -> INTRO (la cámara entra por la ventanilla) -> RIDE -> WALK -> ENDING.

enum Phase { MENU, INTRO, RIDE, WALK, ENDING }

const TOD_CATCHUP_MPS: float = 5.0
const SEAT_POS: Vector3 = Vector3(-0.92, 0.0, 0.9)
const SEAT_YAW: float = -90.0
const FALL_Y: float = -4.0
const SEA_STOP_X: float = 795.9
const MIO_PLATFORM := Vector3(804.8, 2.35, -214.1)
const MIO_WINDOW := Vector3(800.4, 2.35, -214.2)
## Asiento de cada viajero en el vagón, en el orden de GameState.LOST. El del jugador queda libre en los dos bancos.
const RIDER_SEATS: Array[Vector3] = [Vector3(0.94, 0.0, 0.05), Vector3(-0.94, 0.0, -1.0), Vector3(0.94, 0.0, -0.95), Vector3(0.94, 0.0, -1.85), Vector3(-0.94, 0.0, -2.1)]
## Por dónde se aleja cada uno al bajar: de su puerta al amanecer, sin pasar por donde está él.
const WALK_OFF: Array[Array] = [
	[Vector3(799.8, 2.35, -215.9), Vector3(800.4, 2.35, -214.6), Vector3(812.0, 2.35, -213.2)],
	[Vector3(792.0, 2.35, -215.9), Vector3(793.2, 2.35, -215.5), Vector3(811.5, 2.35, -215.0)],
	[Vector3(799.8, 2.35, -215.9), Vector3(800.2, 2.35, -213.6), Vector3(811.8, 2.35, -212.2)],
	[Vector3(792.0, 2.35, -215.9), Vector3(793.4, 2.35, -215.2), Vector3(811.0, 2.35, -214.1)],
	[Vector3(799.8, 2.35, -215.9), Vector3(800.8, 2.35, -215.2), Vector3(812.2, 2.35, -214.5)],
]
const WALK_OFF_GAP: Array[float] = [1.8, 1.2, 2.2, 1.6, 0.0]
## El vagón de la mañana: desde dónde arranca y dónde va Mio.
const MORNING_FROM_M: float = 30.0
const MORNING_MIO := Vector3(0.94, 0.0, 0.95)

@onready var world: Node3D = $World
@onready var player: PlayerController = $Player
@onready var tod: TimeOfDay = $TimeOfDay
@onready var hud: Hud = $HUD
@onready var pause_menu: CanvasLayer = $PauseMenu
@onready var menu: MenuOverlay = $MenuOverlay

var data: WorldData
var phase: Phase = Phase.MENU
var train: TrainRig

var _director: IntroDirector
var _track: PackedVector3Array
var _tod_m: float = 0.0
var _ride_marks: Dictionary = {}
var _tunnel_figure: ConductorFigure
var _ghost: TrainRig
var _crossing := CrossingSignal.new()
var _mirage: TrainRig
var _sea_train: TrainRig
var _final_figure: ConductorFigure
var _catch_scene: CatchScene
var _weather: Weather
var _jumping: bool = false
var _objects: ObjectsPanel
var _night: NightFall

func _enter_tree() -> void:
	# Los puzles y las pistas deben leer la misma semilla desde el primer instante.
	if SceneFlow.boot_mode == "menu":
		GameState.reset_run()

func _ready() -> void:
	get_tree().paused = false
	GameState.in_gameplay = false
	GameState.reset_transient()
	WorldMaterials.apply(world)
	# Los límites invisibles paran el cuerpo, pero no la mano, la vista ni las piedras.
	for body in world.find_children("col_limite*", "StaticBody3D", true, false):
		(body as StaticBody3D).collision_layer = Tuning.LIMIT_LAYER
	add_child(_crossing)
	_crossing.setup($World/Arrozales/BarWest, $World/Arrozales/BarEast)
	data = WorldData.new()
	tod.setup(data)
	_apply_graphics()
	EventBus.settings_changed.connect(_apply_graphics)
	add_child(FpsCounter.new())
	_weather = Weather.new()
	add_child(_weather)
	_weather.setup(tod, data)
	_night = get_tree().get_first_node_in_group("night_fall") as NightFall
	_night.setup(player, tod)
	_track = WorldData.to_path(data.raw["track"])
	train = _new_train(_track, "Train")
	_furnish_train()
	if OS.is_debug_build():
		add_child(DebugTools.new(self))

	EventBus.debug_waypoint_requested.connect(_debug_jump)
	EventBus.player_caught.connect(_on_caught)
	_catch_scene = CatchScene.new()
	add_child(_catch_scene)
	EventBus.story_event.connect(_on_story_event)
	EventBus.flag_set.connect(_on_flag)
	EventBus.memory_found.connect(_on_memory_found)
	EventBus.ending_chosen.connect(_on_ending)
	menu.new_game.connect(_begin_new_game)
	menu.resume_game.connect(_begin_saved_game)

	AudioManager.reset_run()
	AudioManager.set_progress(-0.5)
	if SceneFlow.boot_mode == "continue":
		SceneFlow.boot_mode = "menu"
		_enter_walk_from_save()
	else:
		_enter_menu()
	SceneFlow.fade_in(1.6)

func _apply_graphics() -> void:
	Graphics.apply(get_viewport(), tod.sun, tod.moon, tod.world_env.environment)
	Graphics.apply_detail(world)
	get_tree().call_group("scatter", "apply_quality")
	Tuning.camera_fov_base = float(GameState.graphics.get("fov", 70.0))
	# En pausa la cámara no se actualiza sola: el campo de visión tiene que verse al cambiarlo.
	if GameState.is_paused:
		player.camera_rig.camera.fov = Tuning.camera_fov_base

func _enter_menu() -> void:
	phase = Phase.MENU
	player.set_cinematic(true)
	player.global_position = Vector3(20.6, 4.3, 12.0)
	hud.visible = false
	Input.mouse_mode = Input.MOUSE_MODE_VISIBLE
	tod.set_progress(0.0)
	_director = IntroDirector.new()
	add_child(_director)
	_director.show_menu(train)
	menu.open()

func _begin_new_game() -> void:
	SaveSystem.delete_save()
	phase = Phase.INTRO
	Input.mouse_mode = Input.MOUSE_MODE_CAPTURED
	menu.close()
	await _director.fly_into(train, SEAT_POS + Vector3(0.0, CameraRig.SEATED_EYE_M, 0.0), SEAT_YAW)
	_director.queue_free()
	player.sit_in(train, SEAT_POS, SEAT_YAW)
	player.camera_rig.camera.make_current()
	player.set_cinematic(false)
	hud.visible = true
	GameState.in_gameplay = true
	phase = Phase.RIDE
	train.depart(7.6, train.metres_at(float((data.raw["train"] as Dictionary)["stop_z"])))
	train.arrived.connect(_on_arrived, CONNECT_ONE_SHOT)
	# Diferido: el aviso sale en mitad del movimiento del jugador y aquí se le cambia de padre.
	train.player_left.connect(_on_player_left, CONNECT_ONE_SHOT | CONNECT_DEFERRED)
	EventBus.chapter_changed.emit(1, "chapter.1.title")
	await get_tree().create_timer(Tuning.LETTER_DELAY_SEC, false).timeout
	while phase == Phase.RIDE and GameState.blocks_player():
		await get_tree().process_frame
	if phase == Phase.RIDE and not GameState.has_flag("read_letter"):
		EventBus.note_opened.emit("note.letter")

func _begin_saved_game() -> void:
	SceneFlow.fade_through(func() -> void:
		if not SaveSystem.load_game():
			return
		# Los objetos del mundo leen las banderas al crearse: se recarga para que arranquen en su estado.
		SceneFlow.boot_mode = "continue"
		get_tree().reload_current_scene()
	)

func _enter_walk_from_save() -> void:
	menu.close()
	train.queue_free()
	train = null
	hud.visible = true
	Input.mouse_mode = Input.MOUSE_MODE_CAPTURED
	GameState.in_gameplay = true
	phase = Phase.WALK
	_place_at_checkpoint()
	if GameState.has_flag("last_train"):
		_start_sea_train(GameState.has_flag("train_waiting"))
	player.camera_rig.camera.make_current()
	EventBus.chapter_changed.emit(GameState.current_chapter, _chapter_key(GameState.current_chapter))

# --- Viaje en tren ----------------------------------------------------------------

func _new_train(path: PackedVector3Array, node_name: String) -> TrainRig:
	var rig := TrainRig.new()
	rig.name = node_name
	add_child(rig)
	rig.setup(path)
	return rig

func _furnish_train() -> void:
	_train_item("RouteMap", Vector3(0.70, 1.52, -5.66), Vector3(0.6, 0.6, 0.3), ["vo.ch1.map"], "")
	_train_item("Rack", Vector3(-1.05, 1.98, 1.6), Vector3(0.6, 0.5, 1.4), ["vo.ch1.rack"], "suitcase")
	var ticket := _train_item("ChildTicket", Vector3(-0.98, 0.475, 0.35), Vector3(0.45, 0.35, 0.45), ["vo.ch1.ticket_1", "vo.ch1.ticket_2"], "ticket")
	ticket.action_key = "ui.action.take"
	ticket.sets_flag = "ticket"
	ticket.hide_on_use = true
	ticket.item_key = "item.ticket"
	var stamp := StampStand.new()
	stamp.name = "StampTrain"
	stamp.stamp_id = "train"
	stamp.action_key = "ui.action.stamp"
	_place_train_item(stamp, Vector3(0.62, 0.0, -5.30), Vector3(0.7, 1.4, 0.7), "stamp_stand")

func _train_item(item_name: String, pos: Vector3, box: Vector3, lines: Array[String], prop: String) -> Interactable:
	var item := Interactable.new()
	item.name = item_name
	item.vo_lines = PackedStringArray(lines)
	_place_train_item(item, pos, box, prop)
	return item

func _place_train_item(item: Interactable, pos: Vector3, box: Vector3, prop: String) -> void:
	item.position = pos
	var shape := CollisionShape3D.new()
	var box_shape := BoxShape3D.new()
	box_shape.size = box
	shape.shape = box_shape
	if prop == "stamp_stand":
		shape.position.y = 0.9
		item.scale = Vector3.ONE * 0.82
	item.add_child(shape)
	if not prop.is_empty():
		var visual := (load("res://assets/world/props/%s.glb" % prop) as PackedScene).instantiate() as Node3D
		visual.name = "Visual"
		if prop == "suitcase":
			visual.rotation.y = PI * 0.5
			visual.scale = Vector3.ONE * 0.85
			visual.position.y = -0.07
		item.add_child(visual)
		WorldMaterials.apply(visual)
	train.add_child(item)

func _tick_ride() -> void:
	var z := train.global_position.z
	var tunnel := (data.raw["train"] as Dictionary)["tunnel"] as Array
	if _mark("seat", GameState.has_flag("read_letter")):
		_say(["vo.ch1.seat_1", "vo.ch1.seat_2", "vo.ch1.seat_3"])
		EventBus.hint_requested.emit("ui.hint.diary", "diary_toggle", 7.0)
	if _mark("tunnel_in", z < float(tunnel[0]) - 6.0):
		_tunnel_figure = ConductorFigure.build()
		_tunnel_figure.pose_now("sit")
		# Enfrente de ti, en el mismo banco corrido, con la cara vuelta.
		var seat_z := -2.3 if player.position.z > -0.6 else 2.3
		_tunnel_figure.position = Vector3(0.94, -0.02, seat_z)
		_tunnel_figure.rotation.y = PI * 0.5
		_tunnel_figure.visible = false
		_tunnel_figure.carrier = train
		train.add_child(_tunnel_figure)
		train.set_blackout(1.0)
		_remember_hand()
	if _tunnel_figure and _tunnel_figure.visible:
		if player.position.distance_to(_tunnel_figure.position) < 1.5:
			_dismiss_passenger()
		else:
			_tunnel_figure.watch(player.camera_rig.camera.global_position)
			_tunnel_figure.animate(get_physics_process_delta_time(), 0.0, 0.15)
	if _mark("tunnel_out", z < float(tunnel[1]) + 14.0):
		_dismiss_passenger()
		train.set_blackout(0.0)
		_say(["vo.ch1.after_tunnel"])
	if _mark("torii", z < 395.0):
		_say(["vo.ch1.torii"])
	if _mark("station", z < 105.0):
		for line: String in ["vo.ch1.station_1", "vo.ch1.station_2"]:
			EventBus.vo_line_requested.emit("speaker.station", line)

## A oscuras vuelve el recuerdo de la mano. Cuando la luz parpadea otra vez, el asiento de enfrente está ocupado.
func _dismiss_passenger() -> void:
	if not _tunnel_figure:
		return
	var passenger := _tunnel_figure
	_tunnel_figure = null
	var fade := passenger.create_tween()
	fade.tween_method(passenger.set_dissolve, 0.0, 1.0, 0.38)
	fade.tween_callback(passenger.queue_free)

func _remember_hand() -> void:
	player.set_cinematic(true)
	await HandMemory.play(player.camera_rig.camera, false)
	player.set_cinematic(false)
	if _tunnel_figure == null:
		return
	# El ruido sale del asiento vacío antes de que vuelva la luz.
	AudioManager.hush(3.0)
	AudioManager.play_at("punch", _tunnel_figure.global_position + Vector3.UP, 20.0)
	await get_tree().create_timer(0.85, false).timeout
	if not is_instance_valid(_tunnel_figure):
		return
	AudioManager.play_at("punch", _tunnel_figure.global_position + Vector3.UP, 20.0)
	await get_tree().create_timer(0.45, false).timeout
	if not is_instance_valid(_tunnel_figure):
		return
	if player.position.distance_to(_tunnel_figure.position) < 1.8:
		_tunnel_figure.position.z = -_tunnel_figure.position.z
	_tunnel_figure.reveal()
	train.set_blackout(0.80)
	if GameState.full_scares:
		AudioManager.play_ui("sting")
	_say(["vo.ch1.tunnel"])

func _on_arrived() -> void:
	train.set_doors(true)
	GameState.unlock_page(2)

func _on_player_left() -> void:
	player.leave_train(self)
	phase = Phase.WALK
	GameState.checkpoint_id = "anden"
	GameState.set_flag("ticket")
	SaveSystem.save_game()
	await get_tree().create_timer(5.0, false).timeout
	if train == null:
		return
	train.set_doors(false)
	await get_tree().create_timer(1.6, false).timeout
	if train:
		train.depart(13.0)
		_say(["vo.ch2.train_leaves"])

# --- Recorrido a pie ----------------------------------------------------------------

func _physics_process(delta: float) -> void:
	if phase != Phase.MENU:
		GameState.run_seconds += delta
	match phase:
		Phase.MENU, Phase.INTRO:
			_director.tick(delta)
		Phase.RIDE:
			_tick_ride()
			# El tema de Mio acompaña hasta el túnel; al salir ya no está.
			var tunnel := (data.raw["train"] as Dictionary)["tunnel"] as Array
			AudioManager.set_progress(-0.5 if train.global_position.z > float(tunnel[0]) + 40.0 else 0.0)
		Phase.WALK:
			_tick_walk(delta)
	if phase == Phase.WALK and train and train.global_position.z < -452.0:
		train.queue_free()
		train = null
	if _mirage:
		if _mark("mirage_under", _mirage.global_position.z < -276.0):
			EventBus.camera_shake_requested.emit(0.45)
		if _mirage.global_position.y < -3.6:
			_mirage.queue_free()
			_mirage = null
	if _ghost and _ghost.global_position.z < _crossing.global_position.z - Tuning.CROSSING_CLEAR_M:
		_crossing.stop()
	if _ghost and _ghost.global_position.z < -452.0:
		_ghost.queue_free()
		_ghost = null
	if _final_figure:
		_final_figure.watch(player.camera_rig.camera.global_position)
		_final_figure.animate(delta, 0.0, 0.0)

func _tick_walk(delta: float) -> void:
	if player.global_position.y < FALL_Y:
		respawn(true)
		return
	if GameState.is_harvest_night():
		_weather.set_progress(0.0)
		AudioManager.set_progress(Tuning.NIGHT_AMBIENCE_M)
		return
	var here := data.project(player.global_position, GameState.progress_m)
	GameState.progress_m = maxf(GameState.progress_m, here)
	_tod_m = move_toward(_tod_m, GameState.progress_m, TOD_CATCHUP_MPS * delta)
	_weather.set_progress(_tod_m)
	tod.set_progress(_tod_m)
	AudioManager.set_progress(GameState.progress_m)
	for chapter in data.chapters:
		var n := int(chapter["n"])
		if n > GameState.current_chapter and GameState.progress_m >= float(chapter["s"]):
			GameState.current_chapter = n
			GameState.unlock_page(mini(n, 8))
			EventBus.chapter_changed.emit(n, str(chapter["key"]))
	var current_order := _checkpoint_order(GameState.checkpoint_id)
	for cp in data.checkpoints:
		if GameState.progress_m >= float(cp["s"]) and _checkpoint_order(str(cp["id"])) > current_order:
			GameState.checkpoint_id = str(cp["id"])
			GameState.recent_catches = 0
			SaveSystem.save_game()

func _checkpoint_order(id: String) -> int:
	for i in data.checkpoints.size():
		if str(data.checkpoints[i]["id"]) == id:
			return i
	return -1

func _on_caught(who: Node3D) -> void:
	if phase != Phase.WALK or player.is_cinematic():
		return
	if GameState.debug.has("immune"):
		EventBus.debug_said.emit("Te habría cogido aquí")
		get_tree().call_group("conductor", "reset_patrol")
		return
	GameState.run_catches += 1
	player.set_cinematic(true)
	await _catch_scene.play(player, who.call("figure") as ConductorFigure)
	_place_at_checkpoint()
	get_tree().call_group("conductor", "reset_patrol")
	player.set_cinematic(false)
	_catch_scene.release()

func respawn(quiet: bool) -> void:
	player.cancel_scope()
	if phase != Phase.WALK:
		return
	player.set_cinematic(true)
	SceneFlow.fade_through(func() -> void:
		_place_at_checkpoint()
		get_tree().call_group("conductor", "reset_patrol")
		player.set_cinematic(false)
	, 0.25 if quiet else 0.55)

func _place_at_checkpoint() -> void:
	var cp := data.checkpoint(GameState.checkpoint_id)
	if player.riding():
		player.riding().abandon()
	player.camera_rig.lantern_rig.recover()
	if player.get_parent() != self:
		player.reparent(self, false)
	if GameState.is_harvest_night():
		_night.place()
		return
	var spawn := WorldData.to_vec3(cp["pos"]) + Vector3.UP * 0.1
	var yaw := float(cp["yaw"])
	# La barrera vuelve a cerrarse antes del siguiente punto de guardado.
	if GameState.checkpoint_id == "cruce" and GameState.has_flag("crossing_passed"):
		spawn = ($World/Arrozales/CrossingPassed as Area3D).global_position - Vector3.UP * Tuning.CROSSING_FEET_M
		yaw = -90.0
	player.teleport_to(spawn, yaw)
	_tod_m = maxf(GameState.progress_m, float(cp["s"]))
	GameState.progress_m = _tod_m
	_weather.set_progress(_tod_m)
	tod.set_progress(_tod_m)

func restart_checkpoint() -> void:
	toggle_pause()
	respawn(true)

func _chapter_key(n: int) -> String:
	return "chapter.%d.title" % n

# --- Sucesos -----------------------------------------------------------------------

func _on_story_event(event: String) -> void:
	match event:
		"ghost_train":
			_crossing.start()
			_ghost = _new_train(_track, "GhostTrain")
			var rider := ConductorFigure.build()
			rider.pose_now("rise")
			rider.position = Vector3(0.62, 0.0, -1.0)
			rider.rotation.y = -PI * 0.5
			_ghost.add_child(rider)
			_ghost.place(_ghost.metres_at(150.0))
			_ghost.depart(18.0)
			_ghost.speed = 18.0
		"sea_crossing":
			# Un tren sale del mar por la línea vieja, pasa bajo los pies del jugador y se hunde al otro lado.
			_mirage = _new_train(WorldData.to_path(data.raw["mirage_track"]), "MirageTrain")
			_mirage.place(12.0)
			_mirage.depart(19.0)
			_mirage.speed = 19.0
		"bell_1742":
			AudioManager.hush(7.0)
			AudioManager.play_at("shrine_bell", player.global_position + Vector3(-40.0, 6.0, 10.0), 120.0)

func _on_memory_found(_id: int) -> void:
	if phase == Phase.WALK and get_tree().current_scene == self and not GameState.checkpoint_id.is_empty():
		SaveSystem.save_game()

func _on_flag(flag: String) -> void:
	if flag == "last_train":
		_start_sea_train(false)
	if phase == Phase.WALK and not _jumping and not GameState.checkpoint_id.is_empty():
		match flag:
			"station_open", "coin", "field_open", "crossing_open", "scope_used", "song_done", "visit_over", "candles", "lanterns_done", "bell_rung", "signal_open", "last_train", "train_waiting":
				SaveSystem.save_game()

func _start_sea_train(waiting: bool) -> void:
	_sea_train = _new_train(WorldData.to_path(data.raw["sea_track"]), "SeaTrain")
	SeaGlints.dress(_sea_train)
	var stop := _sea_train.metres_at(SEA_STOP_X, true)
	if waiting:
		_sea_train.cruise = 0.0
		_sea_train.place(stop)
		_show_final_figure(true)
		return
	_sea_train.place(0.0)
	_sea_train.arrived.connect(_on_sea_train_arrived, CONNECT_ONE_SHOT)
	_sea_train.depart(11.0, stop)

func _show_final_figure(restored: bool) -> void:
	_sea_train.set_doors(true)
	# Los que no han recuperado lo suyo siguen dentro.
	for i in GameState.LOST.size():
		if not GameState.has_flag("back_" + GameState.LOST[i]):
			_seat_rider(_sea_train, i)
	tod.blend_to("dawn", 0.1 if restored else 46.0)
	_final_figure = ConductorFigure.build()
	_final_figure.pose_now("offer")
	add_child(_final_figure)
	_final_figure.global_position = Vector3(797.4, 2.35, -214.6)
	_final_figure.rotation.y = PI

func _on_sea_train_arrived() -> void:
	_show_final_figure(false)
	for line: String in ["vo.ch8.conductor_1", "vo.ch8.conductor_2"]:
		EventBus.vo_line_requested.emit("speaker.conductor", line)
	# Antes de elegir, la mano otra vez. Ahora se ve quién soltó a quién.
	await get_tree().create_timer(7.5, false).timeout
	await HandMemory.play(player.camera_rig.camera, true)
	_say(["vo.ch8.choose"])
	GameState.unlock_page(9)
	GameState.set_flag("train_waiting")

func _on_ending(kind: String) -> void:
	if phase != Phase.WALK:
		return
	phase = Phase.ENDING
	player.set_cinematic(true)
	if kind != "board":
		_look_at_platform(_final_figure.global_position + Vector3.UP * 1.45, Tuning.ENDING_LOOK_SEC, Tuning.camera_fov_base)
	GameState.ending = kind
	GameState.set_flag("ending")
	# En el último final la música espera al vagón de la mañana.
	AudioManager.play_music("" if kind == "home" else "end_" + kind)
	match kind:
		"give":
			await _ending_give()
		"ask":
			await _ending_ask()
		"home":
			await _ending_home()
		_:
			await _ending_board()
	GameState.in_gameplay = false
	Input.mouse_mode = Input.MOUSE_MODE_VISIBLE
	SaveSystem.delete_save()
	Profile.finish_run(kind)
	hud.show_finale(kind)

func _look_at_platform(point: Vector3, seconds: float, fov: float) -> void:
	var camera := player.camera_rig.camera
	var direction := camera.global_position.direction_to(point)
	var rig := player.camera_rig.global_basis.orthonormalized()
	var target := (rig.inverse() * Basis.looking_at(direction)).get_rotation_quaternion()
	var pan := camera.create_tween().set_parallel(true).set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN_OUT)
	pan.tween_property(camera, "quaternion", target, seconds)
	pan.tween_property(camera, "fov", fov, seconds)

func _reveal_mio() -> void:
	_leave_on_platform("mio", MIO_PLATFORM, PI * 0.5)
	_look_at_platform(MIO_PLATFORM + Vector3.UP * 1.15, Tuning.ENDING_TURN_SEC, Tuning.ENDING_MIO_FOV)

func _ending_give() -> void:
	AudioManager.play_at("punch", _final_figure.global_position, 20.0)
	_say(["vo.end.give_1"])
	EventBus.vo_line_requested.emit("speaker.conductor", "vo.end.give_2")
	_final_figure.click()
	_final_figure.hold("bow", 2.0)
	await get_tree().create_timer(6.0, false).timeout
	var leaving := _final_figure
	_final_figure = null
	leaving.vanish(2.4)
	_sea_train.set_doors(false)
	await get_tree().create_timer(2.0, false).timeout
	_sea_train.reverse = true
	_sea_train.depart(9.0)
	_reveal_mio()
	await get_tree().create_timer(9.0, false).timeout
	EventBus.vo_line_requested.emit("speaker.mio", "vo.end.give_3")
	_say(["vo.end.give_4"])
	await get_tree().create_timer(15.0, false).timeout

## Final de los seis recuerdos: se le pide el billete a él, que nunca pudo bajarse.
func _ending_ask() -> void:
	_say(["vo.end.ask_1"])
	await get_tree().create_timer(4.5, false).timeout
	AudioManager.hush(5.0)
	for line: String in ["vo.end.ask_2", "vo.end.ask_3"]:
		EventBus.vo_line_requested.emit("speaker.conductor", line)
	_final_figure.hold("rise", 0.8)
	await get_tree().create_timer(6.0, false).timeout
	_final_figure.hold("bow", 0.9)
	await get_tree().create_timer(3.0, false).timeout
	var leaving := _final_figure
	_final_figure = null
	_leave_on_platform("con_lamp", leaving.global_position + Vector3(0.45, 0.262, 0.0), 0.4)
	leaving.vanish(5.0)
	AudioManager.play_at("shrine_bell", leaving.global_position, 60.0)
	await get_tree().create_timer(5.5, false).timeout
	_sea_train.set_doors(false)
	await get_tree().create_timer(1.6, false).timeout
	_sea_train.reverse = true
	_sea_train.depart(7.0)
	_reveal_mio()
	await get_tree().create_timer(10.0, false).timeout
	EventBus.vo_line_requested.emit("speaker.mio", "vo.end.ask_4")
	_say(["vo.end.ask_5"])
	await get_tree().create_timer(15.0, false).timeout

## Final de los seis recuerdos y los cinco objetos devueltos: bajan todos, y él el último.
func _ending_home() -> void:
	_say(["vo.end.home_1"])
	await _wait(4.0)
	_final_figure.hold("rise", 0.7)
	_sea_train.warm_up(5.0, 3.0)
	await _wait(2.4)
	_look_at_platform(Vector3(800.0, MIO_PLATFORM.y + 0.1, -214.4), Tuning.ENDING_TURN_SEC, 56.0)
	for i in GameState.LOST.size():
		var trail := FootTrail.new()
		add_child(trail)
		trail.walk(GameState.LOST[i], PackedVector3Array(WALK_OFF[i]))
		await _wait(WALK_OFF_GAP[i])
	await _wait(6.5)
	_look_at_platform(_final_figure.global_position + Vector3.UP * 1.6, 2.2, 46.0)
	_final_figure.hold("salute", 1.4)
	await _wait(3.0)
	EventBus.vo_line_requested.emit("speaker.conductor", "vo.end.home_2")
	await _wait(3.8)
	_final_figure.hold("bow", 0.9)
	create_tween().tween_property(_final_figure.lamp, "light_color", Tuning.lantern_color, 2.4)
	await _wait(3.2)
	var leaving := _final_figure
	_final_figure = null
	leaving.vanish(5.0)
	AudioManager.play_at("shrine_bell", leaving.global_position, 60.0)
	await _wait(4.2)
	_sea_train.set_doors(false)
	_reveal_mio()
	await _wait(5.0)
	EventBus.vo_line_requested.emit("speaker.mio", "vo.end.home_3")
	await _wait(5.5)
	SceneFlow.fade_through(_board_morning_train, 1.6, 2.4, 0.5)
	await _wait(7.0)
	# La ventana, los cinco, la gorra que nadie reclama, y Mio.
	for stop: Array in [[Vector3(0.94, 1.0, -0.9), 5.0, 56.0, 6.5], [Vector3(1.05, 2.0, -0.5), 2.6, 46.0, 4.6], [MORNING_MIO + Vector3(0.0, 1.12, 0.0), 3.2, 44.0, 3.6]]:
		_look_at_platform(train.to_global(stop[0] as Vector3), float(stop[1]), float(stop[2]))
		await _wait(float(stop[3]))
	EventBus.vo_line_requested.emit("speaker.mio", "vo.end.home_4")
	await _wait(3.4)
	_look_at_platform(train.to_global(Vector3(4.0, 1.15, 2.4)), 4.0, 52.0)
	await _wait(9.0)

## La línea de siempre, de mañana y en marcha. Van siete.
func _board_morning_train() -> void:
	_sea_train.queue_free()
	_sea_train = null
	train = _new_train(_track, "Train")
	train.place(MORNING_FROM_M)
	train.speed = 7.6
	train.depart(7.6)
	for i in GameState.LOST.size():
		_seat_rider(train, i)
	_put_aboard(train, "mio_sit", MORNING_MIO, PI * 0.5)
	_put_aboard(train, "con_cap", Vector3(1.05, 2.0, -0.5), PI * 0.35)
	player.sit_in(train, SEAT_POS, SEAT_YAW)
	var camera := player.camera_rig.camera
	camera.quaternion = Quaternion.IDENTITY
	camera.fov = 62.0
	tod.blend_to("ride", 0.05)
	AudioManager.set_progress(-0.5)
	AudioManager.play_music("end_home")

func _seat_rider(rig: TrainRig, index: int) -> void:
	var seat := RIDER_SEATS[index]
	_put_aboard(rig, "rider_" + GameState.LOST[index], seat, signf(seat.x) * PI * 0.5)

func _put_aboard(rig: TrainRig, prop: String, pos: Vector3, yaw: float) -> void:
	var node := (load("res://assets/world/props/%s.glb" % prop) as PackedScene).instantiate() as Node3D
	rig.add_child(node)
	WorldMaterials.apply(node)
	node.position = pos
	node.rotation.y = yaw
	LivingFigure.wake(node)

func _wait(seconds: float) -> Signal:
	return get_tree().create_timer(seconds, false).timeout

func _leave_on_platform(prop: String, pos: Vector3, yaw: float) -> void:
	var node := (load("res://assets/world/props/%s.glb" % prop) as PackedScene).instantiate() as Node3D
	add_child(node)
	WorldMaterials.apply(node)
	node.global_position = pos
	node.rotation.y = yaw
	LivingFigure.wake(node)

func _ending_board() -> void:
	_say(["vo.end.board_1"])
	SceneFlow.fade_through(func() -> void:
		# Desde el asiento opuesto se ve a Mio por la ventanilla al arrancar.
		player.sit_in(_sea_train, Vector3(-SEAT_POS.x, 0.0, SEAT_POS.z), -SEAT_YAW)
		player.camera_rig.camera.fov = Tuning.ENDING_WINDOW_FOV
		_leave_on_platform("mio", MIO_WINDOW, 0.0)
		_sea_train.set_doors(false)
		_sea_train.reverse = true
		_sea_train.depart(8.0)
	, 0.8, 1.4)
	await get_tree().create_timer(12.0, false).timeout
	_say(["vo.end.board_2", "vo.end.board_3"])
	await get_tree().create_timer(16.0, false).timeout

# --- Utilidades ---------------------------------------------------------------------

func _say(lines: Array[String]) -> void:
	for line in lines:
		EventBus.vo_line_requested.emit("speaker.protagonist", line)

func _mark(id: String, condition: bool) -> bool:
	if _ride_marks.has(id) or not condition:
		return false
	_ride_marks[id] = true
	return true

func _unhandled_input(event: InputEvent) -> void:
	if event.is_action_pressed("debug_toggle") and OS.is_debug_build():
		GameState.debug_visible = not GameState.debug_visible
		EventBus.debug_overlay_toggled.emit(GameState.debug_visible)
		_sync_mouse()
	elif event.is_action_pressed("pause") and (phase == Phase.RIDE or phase == Phase.WALK):
		if GameState.note_open or GameState.diary_open:
			return
		toggle_pause()
	elif event.is_action_pressed("objects") and can_open_objects():
		get_viewport().set_input_as_handled()
		open_objects()

## Solo andando o viajando: nunca a la vez que una nota, el cuaderno, la pausa o una escena sin control.
func can_open_objects() -> bool:
	return (phase == Phase.RIDE or phase == Phase.WALK) and _objects == null and not GameState.blocks_player() and not player.is_cinematic()

func open_objects() -> void:
	GameState.objects_open = true
	get_tree().paused = true
	hud.visible = false
	_objects = ObjectsPanel.new()
	_objects.closed.connect(_close_objects)
	add_child(_objects)
	_sync_mouse()

func _close_objects() -> void:
	_objects.queue_free()
	_objects = null
	GameState.objects_open = false
	get_tree().paused = false
	hud.visible = true
	_sync_mouse()

func toggle_pause() -> void:
	GameState.is_paused = not GameState.is_paused
	get_tree().paused = GameState.is_paused
	hud.visible = not GameState.is_paused
	pause_menu.call("set_open", GameState.is_paused)
	_sync_mouse()

func _sync_mouse() -> void:
	var free_mouse := GameState.is_paused or GameState.objects_open or GameState.debug_visible or not GameState.in_gameplay
	Input.mouse_mode = Input.MOUSE_MODE_VISIBLE if free_mouse else Input.MOUSE_MODE_CAPTURED

## Salto de capítulo del panel F3: activa todo lo anterior y coloca en su punto de guardado.
func _debug_jump(chapter: int) -> void:
	player.cancel_scope()
	var ids: Array[String] = ["anden", "anden", "camino", "puente", "puerto", "casa", "jardin", "tunel"]
	var flags: Array[String] = ["ticket", "station_open", "field_open", "crossing_open", "song_done", "has_lantern", "lanterns_done", "bell_rung"]
	if phase == Phase.MENU:
		menu.close()
		_director.queue_free()
		player.set_cinematic(false)
		player.camera_rig.camera.make_current()
		hud.visible = true
		GameState.in_gameplay = true
	if train:
		if player.is_on_train():
			player.leave_train(self)
		train.queue_free()
		train = null
	phase = Phase.WALK
	_jumping = true
	# La visita a la casa ya ha pasado: si no, empezaría estando en el laberinto o en el túnel.
	if chapter > 6:
		for flag: String in ["street_hush", "street_dark", "street_left", "candles", "visit_over"]:
			GameState.set_flag(flag)
	for i: int in [0, 1, 1, 4, 4, 5, 6, 8][chapter - 1]:
		GameState.set_flag(flags[i])
	if chapter > 3:
		for flag: String in ["trigger_NightFallZone", "night_over", "night_fall"]:
			GameState.set_flag(flag)
	_jumping = false
	GameState.current_chapter = chapter
	GameState.progress_m = 0.0
	GameState.unlock_page(chapter)
	GameState.checkpoint_id = ids[chapter - 1]
	_place_at_checkpoint()
	EventBus.chapter_changed.emit(chapter, _chapter_key(chapter))

## Coloca al jugador en cualquier punto con la hora que corresponde a ese metro del recorrido.
func debug_place(at: Vector3, yaw_deg: float, metres: float) -> void:
	if player.riding():
		player.riding().abandon()
	player.camera_rig.lantern_rig.recover()
	player.teleport_to(at, yaw_deg)
	GameState.progress_m = metres
	_tod_m = metres
	_weather.set_progress(metres)
	tod.set_progress(metres)
