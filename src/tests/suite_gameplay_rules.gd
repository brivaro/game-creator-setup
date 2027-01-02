extends Node
## Reglas de juego sin pantalla: textos completos, partida guardada, puzzles y recorrido.
## Uso: godot --headless --path . --script res://src/tests/test_gameplay_rules.gd

var _failures: int = 0
var _state: Node
var _text: Node

func run() -> int:
	await get_tree().process_frame
	_state = get_tree().root.get_node("GameState")
	_text = get_tree().root.get_node("Localization")
	_test_texts()
	_test_save_round_trip()
	await _test_switch_puzzle()
	await _test_sequence_puzzle()
	_test_route()
	_test_audio_between_runs()
	_test_story_return()
	await _test_curb()
	_test_conductor_body()
	_test_shadow_twins()
	_test_fair_return()
	_test_close_call()
	_test_variation()
	_test_crossing()
	await _test_scope()
	await _test_last_platform()
	_test_voices()
	return _failures

func _test_crossing() -> void:
	var signal_post := CrossingSignal.new()
	add_child(signal_post)
	var west := FlagMover.new()
	var east := FlagMover.new()
	signal_post.add_child(west)
	signal_post.add_child(east)
	signal_post.setup(west, east)
	var single := AudioManager.stream("crossing_bell") as AudioStreamWAV
	_check(single.loop_mode == AudioStreamWAV.LOOP_DISABLED, "El aviso del túnel termina solo")
	var loop := signal_post._bell.stream as AudioStreamWAV
	_check(loop.loop_mode == AudioStreamWAV.LOOP_FORWARD and loop.loop_end == roundi(loop.mix_rate * 8.8), "Campana del cruce sin pausa entre ciclos")
	signal_post.start()
	for phase in [0, 1, -1]:
		if phase == -1:
			signal_post.stop()
		else:
			signal_post._light(phase)
		for i in 4:
			var lamp := signal_post._lamps[i].material_override as StandardMaterial3D
			_check(lamp.emission_enabled == (phase == i % 2), "Alternancia y apagado en ambos accesos")
	_check(not signal_post._bell.playing, "Vía libre sin campana")
	signal_post.queue_free()

func _test_scope() -> void:
	var tree := get_tree()
	var scene := Node3D.new()
	tree.root.add_child(scene)
	tree.current_scene = scene
	var player := (load("res://src/player/player.tscn") as PackedScene).instantiate() as PlayerController
	scene.add_child(player)
	var telescope := Telescope.new()
	telescope.requires_flag = "coin"
	telescope.sfx = "coin"
	telescope.look_target = Vector3(20.4, 5.35, 4)
	scene.add_child(telescope)
	GameState.reset_run()
	telescope.interact(player)
	_check(not player.is_cinematic(), "Sin moneda no se inicia el visor")
	GameState.set_flag("coin")
	telescope.interact(player)
	var lens := get_viewport().get_camera_3d()
	telescope.interact(player)
	_check(lens == get_viewport().get_camera_3d() and lens.near >= 1.0, "Visor único y libre de carcasa")
	tree.paused = true
	Engine.time_scale = 20.0
	await tree.create_timer(8.0).timeout
	_check(player.is_cinematic() and not GameState.has_flag("scope_used"), "La pausa congela la mirada")
	tree.paused = false
	await tree.create_timer(8.5).timeout
	Engine.time_scale = 1.0
	_check(not player.is_cinematic() and player.camera_rig.camera.current and telescope._figure == null, "El visor devuelve el control y retira la figura")
	_check(GameState.has_flag("scope_used"), "Se gasta una moneda")
	GameState.apply_save_dict(GameState.to_save_dict())
	var again := Telescope.new()
	again.requires_flag = "coin"
	again.look_target = telescope.look_target
	scene.add_child(again)
	again.interact(player)
	_check(player.is_cinematic() and again._figure == null, "Al cargar se observa el andén vacío")
	player.cancel_scope()
	player.cancel_scope()
	_check(player.camera_rig.camera.current and not player.is_cinematic(), "Cancelar dos veces devuelve el control")
	scene.free()
	GameState.reset_run()

func _test_last_platform() -> void:
	var scene := load(SceneFlow.WORLD_PATH) as PackedScene
	for waiting: bool in [false, true]:
		var flags := ["last_train", "key_wind", "station_open", "field_open", "crossing_open", "crossing_passed"]
		if waiting:
			flags.append("train_waiting")
		GameState.apply_save_dict({"chapter": 8, "checkpoint": "andenmar", "flags": flags})
		SceneFlow.boot_mode = "continue"
		var game := scene.instantiate()
		get_tree().root.add_child(game)
		var east := game.get_node("World/Arrozales/BarEast") as FlagMover
		_check(east._amount > 0.99, "Continuar sin tren libera el camino a la moneda")
		var guide := game.find_child("GuideCat", true, false) as GuideCat
		_check(guide._stops[guide._index].until == "ending", "La gata espera en el andén al continuar")
		GameState.flags.erase("last_train")
		guide._choose_stop()
		_check(guide._stops[guide._index].until == "scope_used", "Omitir la moneda no inmoviliza a la gata en la granja")
		GameState.set_flag("phone_rings")
		_check(guide._stops[guide._index].until == "furin_gold", "La gata sigue al pueblo aunque se omita el visor")
		if waiting:
			var ask := game.find_child("FinalChoice", true, false).get_node("Ask") as Interactable
			for i in range(1, GameState.MEMORY_TOTAL):
				GameState.find_memory(i)
			_check(not ask.enabled, "Cinco recuerdos no desbloquean el tercer final")
			GameState.find_memory(GameState.MEMORY_TOTAL)
			_check(ask.enabled, "El sexto recuerdo desbloquea el tercer final tras volver al andén")
		var train := game.get_node_or_null("SeaTrain") as TrainRig
		_check(train != null, "Continuar debe reconstruir el tren del mar")
		_check((game.get("_final_figure") != null) == waiting, "El Revisor espera solo después de llegar")
		if train:
			_check(bool(train.get("_doors_open")) == waiting, "Las puertas coinciden con la llegada")
		if not waiting:
			await get_tree().physics_frame
			await get_tree().physics_frame
			_test_cat(game)
			GameState.checkpoint_id = "cruce"
			GameState.set_flag("crossing_passed")
			game.call("_place_at_checkpoint")
			var player := game.get_node("Player") as PlayerController
			var barrier := game.get_node("World/Arrozales/BarEast") as Node3D
			_check(player.global_position.x > barrier.global_position.x, "Reiniciar al este de la barrera ya cerrada")
		game.free()
	GameState.reset_run()
	GameState.in_gameplay = false

func _test_cat(game: Node) -> void:
	var cat := game.find_child("GuideCat", true, false) as GuideCat
	var camera := (game.get_node("Player") as PlayerController).camera_rig.camera
	GameState.in_gameplay = true
	var key := game.get_node("World/Apeadero/WindingKey") as Interactable
	var spots := key.other_spots.duplicate()
	spots.append(key.global_position)
	for spot in spots:
		key.global_position = spot
		cat._index = 0
		cat._relocating = false
		cat._walking = false
		cat.global_position = WorldData.to_vec3(cat._stops[0].p)
		camera.global_position = cat.global_position + Vector3.UP
		cat._near_time = Tuning.CAT_STUCK_SEC
		for step in 1600:
			cat._physics_process(1.0 / 60.0)
			if not cat._walking:
				break
		var gap := cat.global_position - spot
		_check(Vector2(gap.x, gap.z).length() < 1.3, "Gata en %s lejos de la llave %s" % [cat.global_position, spot])
	for i in cat._stops.size():
		var stop := cat._stops[i]
		if not stop.has("to") or stop.until == "key_wind":
			continue
		cat._index = i
		cat._relocating = false
		cat._walking = false
		cat.global_position = WorldData.to_vec3(stop.p)
		camera.global_position = cat.global_position + Vector3.UP
		cat._near_time = Tuning.CAT_STUCK_SEC
		for step in 2400:
			cat._physics_process(1.0 / 60.0)
			if not cat._walking:
				break
		var goal := WorldData.to_vec3(stop.to)
		_check(cat.global_position.distance_to(goal) < 0.35, "Gata %s detenida en %s hacia %s" % [stop.until, cat.global_position, cat._walk_to])

func _check(ok: bool, message: String) -> void:
	if not ok:
		_failures += 1
		push_error("FAIL: " + message)

func _test_texts() -> void:
	var file := FileAccess.open("res://config/i18n/strings.csv", FileAccess.READ)
	var languages := file.get_csv_line()
	var columns := languages.size()
	var imported := Localization.duplicate() as Node
	imported.call("_load_imported")
	while not file.eof_reached():
		var row := file.get_csv_line()
		if row.size() > 1:
			_check(row.size() == columns and not Array(row).has(""), "Texto incompleto: " + row[0])

			for i in range(1, mini(row.size(), columns)):
				var msg := str(imported.call("_message", languages[i], row[0]))
				_check(msg == row[i].c_unescape(), "Traducción importada " + languages[i] + " " + row[0])
	imported.free()

func _test_save_round_trip() -> void:
	_state.call("reset_run")
	_state.call("set_flag", "station_open")
	_state.call("find_memory", 3)
	_state.set("checkpoint_id", "puente")
	_state.set("progress_m", 412.5)
	_state.set("run_seconds", 754.0)
	_state.set("run_catches", 2)
	GameState.add_lit("maze")
	var snapshot := GameState.to_save_dict()
	var saved: Dictionary = JSON.parse_string(JSON.stringify(_state.call("to_save_dict"))) as Dictionary
	_state.call("reset_run")
	_check(not bool(_state.call("has_flag", "station_open")), "reset_run borra las banderas")
	_state.call("apply_save_dict", snapshot)
	_check(GameState.memories.has(3) and GameState.lit_groups.get("maze", 0) == 1, "La copia en memoria conserva recuerdos y faroles")
	_state.call("apply_save_dict", saved)
	_check(bool(_state.call("has_flag", "station_open")), "La partida guardada conserva las banderas")
	_check((_state.get("memories") as Array).has(3), "La partida guardada conserva los recuerdos")
	_check(str(_state.get("checkpoint_id")) == "puente" and is_equal_approx(float(_state.get("progress_m")), 412.5), "La partida guardada conserva el punto y los metros")
	_check(is_equal_approx(GameState.run_seconds, 754.0) and GameState.run_catches == 2, "La partida guardada conserva el tiempo y las capturas")
	_state.call("reset_run")
	_state.set("run_index", 0)

func _test_switch_puzzle() -> void:
	var puzzle := SwitchPuzzle.new()
	puzzle.solution = PackedInt32Array([1, 0, 1])
	puzzle.start = PackedInt32Array([0, 1, 0])
	puzzle.sets_flag = "test_levers"
	for i in 3:
		puzzle.add_child(SwitchLever.new())
	get_tree().root.add_child(puzzle)
	await get_tree().process_frame
	var first := puzzle.get_child(0) as SwitchLever
	first.interact(null)
	(puzzle.get_child(1) as SwitchLever).interact(null)
	_check(not bool(_state.call("has_flag", "test_levers")), "Dos palancas de tres no abren")
	(puzzle.get_child(2) as SwitchLever).interact(null)
	_check(bool(_state.call("has_flag", "test_levers")), "La combinación correcta abre")
	puzzle.free()

func _test_sequence_puzzle() -> void:
	var puzzle := SequencePuzzle.new()
	puzzle.sets_flag = "test_song"
	for i in 4:
		var button := SequenceButton.new()
		button.index = i
		puzzle.add_child(button)
	get_tree().root.add_child(puzzle)
	await get_tree().process_frame
	for i: int in [2, 0, 1, 2, 0, 3]:
		(puzzle.get_child(i) as SequenceButton).interact(null)
	_check(not bool(_state.call("has_flag", "test_song")), "Un fallo reinicia la canción")
	(puzzle.get_child(1) as SequenceButton).interact(null)
	_check(bool(_state.call("has_flag", "test_song")), "La canción correcta abre la verja")
	puzzle.free()

## El cuerpo del Revisor se importa con todos sus huesos y cada pose mueve lo que debe.
## Tras una captura en el túnel, el punto guardado queda a pocos metros de su sitio: tiene que reaparecer lejos.
func _test_fair_return() -> void:
	var data := WorldData.new()
	var player := (load("res://src/player/player.tscn") as PackedScene).instantiate() as PlayerController
	add_child(player)
	player.global_position = WorldData.to_vec3(data.checkpoint("tunel")["pos"])
	var points := WorldData.to_path(((data.raw["graphs"] as Dictionary)["tunnel"] as Dictionary)["points"])
	var conductor := Conductor.new()
	conductor.graph_id = "tunnel"
	conductor.active_flag = "test_tunnel_on"
	conductor.position = points[0]
	add_child(conductor)
	conductor._player = player
	conductor.reset_patrol()
	_check(conductor.global_position.distance_to(player.global_position) >= Tuning.RESPAWN_CLEAR_M, "El Revisor reaparece encima de quien acaba de volver")
	# El túnel baja: en cuesta persigue igual que en llano.
	player.set_physics_process(false)
	player.global_position = points[4]
	conductor.global_position = points[0].lerp(points[1], 0.3)
	conductor._face(player.global_position, 1.0)
	GameState.in_gameplay = true
	GameState.lantern_on = true
	conductor.set_physics_process(false)
	conductor._mercy = 0.0
	conductor._alert = 1.0
	conductor._last_seen = player.global_position
	conductor._enter(Conductor.State.PURSUIT)
	var gap := conductor.global_position.distance_to(player.global_position)
	for i in 120:
		conductor._physics_process(1.0 / 60.0)
	_check(conductor.global_position.distance_to(player.global_position) < gap - 4.0, "El Revisor no avanza persiguiendo cuesta abajo")
	GameState.in_gameplay = false
	GameState.lantern_on = false
	conductor.free()
	player.free()

## Con la mano a un palmo: quieto y a oscuras se va; un paso o una luz y te ha encontrado.
func _test_close_call() -> void:
	var player := (load("res://src/player/player.tscn") as PackedScene).instantiate() as PlayerController
	add_child(player)
	player.set_physics_process(false)
	player.global_position = Vector3(0.0, 0.0, -0.5)
	var room := Node3D.new()
	add_child(room)
	var spot := HideSpot.new()
	spot.name = "Spot"
	room.add_child(spot)
	var door := SlatDoor.new()
	door.slide = Vector3(-0.8, 0.0, 0.0)
	door.spot = "Spot"
	room.add_child(door)
	door._link()
	_check(spot.door == door, "La puerta no encuentra su escondite")
	_check(not door.is_shut() and is_equal_approx(door.position.x, -0.8), "La puerta no empieza abierta")
	door._place(0.0)
	_check(door.is_shut() and door.action_key == SlatDoor.OPEN_KEY, "Cerrada, el aviso no ofrece abrirla")
	var safe := _close_call(player, door, func(time: float) -> void:
		player.velocity.x = 1.0 if time < Tuning.CLOSE_CALL_LISTEN_SEC else 0.0
	)
	_check(safe == CloseCall.Result.OVER, "Te atrapa antes de empezar a abrir el armario")
	door._place(0.0)
	var resisted := _close_call(player, door, func(time: float) -> void:
		if time > Tuning.CLOSE_CALL_LISTEN_SEC + Tuning.CLOSE_CALL_OPEN_SEC:
			if door.openness() > 0.5:
				door._on_used(player)
				door._place(0.0)
			player.velocity.x = 1.0
	)
	_check(resisted == CloseCall.Result.OVER, "Volver a cerrar el armario no interrumpe el registro")
	for shut: bool in [true, false]:
		door._place(0.0 if shut else 1.0)
		_check(_close_call(player, door, func(_time: float) -> void: pass) == CloseCall.Result.OVER, "Quieto y a oscuras, te encuentra igual")
		door._place(0.0 if shut else 1.0)
		_check(_close_call(player, door, func(time: float) -> void: player.velocity.x = 1.5 if time > 4.0 else 0.0) == CloseCall.Result.FOUND, "Te mueves delante de él y no te encuentra")
		door._place(0.0 if shut else 1.0)
		_check(_close_call(player, door, func(time: float) -> void: GameState.lantern_on = time > 5.0) == CloseCall.Result.FOUND, "Enciendes la luz delante de él y no te encuentra")
	GameState.is_hidden = false
	room.free()
	player.free()

func _close_call(player: PlayerController, door: SlatDoor, act: Callable) -> int:
	var figure := ConductorFigure.build()
	add_child(figure)
	figure.global_position = Vector3(0.0, 0.0, 2.5)
	player.velocity = Vector3.ZERO
	GameState.lantern_on = false
	GameState.is_hidden = true
	var check := CloseCall.new(figure, figure, player, door)
	var closed := door.is_shut()
	var result: int = CloseCall.Result.GOING
	var time: float = 0.0
	while result == CloseCall.Result.GOING and time < 30.0:
		time += 0.05
		# Este bucle no avanza los tweens de física. Reproduce el recorrido de la hoja.
		if closed and time > Tuning.CLOSE_CALL_LISTEN_SEC and time < Tuning.CLOSE_CALL_LISTEN_SEC + Tuning.CLOSE_CALL_OPEN_SEC:
			door._place(Tuning.CLOSE_CALL_GAP * (time - Tuning.CLOSE_CALL_LISTEN_SEC) / Tuning.CLOSE_CALL_OPEN_SEC)
		act.call(time)
		result = check.tick(0.05)
	GameState.lantern_on = false
	figure.free()
	return result

## La malla «shade_» da la sombra de su trozo y la visible deja de darla; una sin gemela la sigue dando.
func _test_shadow_twins() -> void:
	var zone := Node3D.new()
	var made: Dictionary = {}
	for id: String in ["geometry_g_0_0", "shade_g_0_0", "geometry_x_1_0_r400"]:
		var piece := MeshInstance3D.new()
		piece.name = id
		piece.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
		zone.add_child(piece)
		made[id] = piece
	add_child(zone)
	WorldMaterials.apply(zone)
	_check((made["shade_g_0_0"] as MeshInstance3D).cast_shadow == GeometryInstance3D.SHADOW_CASTING_SETTING_SHADOWS_ONLY, "La malla de sombra solo da sombra")
	_check((made["geometry_g_0_0"] as MeshInstance3D).cast_shadow == GeometryInstance3D.SHADOW_CASTING_SETTING_OFF, "La visible con gemela no da sombra")
	_check((made["geometry_x_1_0_r400"] as MeshInstance3D).cast_shadow == GeometryInstance3D.SHADOW_CASTING_SETTING_ON, "La visible sin gemela conserva su sombra")
	zone.free()

func _test_conductor_body() -> void:
	var figure := ConductorFigure.build()
	get_tree().root.add_child(figure)
	var skeleton := figure.find_children("*", "Skeleton3D", true, false)[0] as Skeleton3D
	var bones := (JSON.parse_string(FileAccess.get_file_as_string(ConductorFigure.DATA)) as Dictionary)["bones"] as Array
	for bone: String in bones:
		_check(skeleton.find_bone(bone) >= 0, "Falta el hueso %s" % bone)
	figure.pose_now("idle")
	var stooped := figure.face_position().y
	figure.pose_now("rise")
	_check(figure.face_position().y > stooped + 0.2, "Al sospechar se endereza")
	figure.pose_now("seiza")
	_check(figure.face_position().y < 1.6, "A la mesa se arrodilla")
	figure.free()

## El sonido sobrevive al cambio de escena: un final o una noche a medias no pueden dejar muda ni ajena la partida siguiente.
func _test_audio_between_runs() -> void:
	for left: String in ["end_give", "harvest"]:
		if left == "harvest":
			AudioManager.force_music(left)
		else:
			AudioManager.play_music(left)
		EventBus.threat_changed.emit(0.9, "PURSUIT")
		AudioManager.reset_run()
		AudioManager.set_progress(-0.5)
		_check(str(AudioManager.get("_music_now")) == "theme", "Tras «%s», el menú recupera su música" % left)
	_check(is_zero_approx(float(AudioManager.get("_threat"))), "El miedo de la partida anterior no pasa a la nueva")
	AudioManager.reset_run()

func _test_story_return() -> void:
	GameState.reset_run()
	GameState.in_gameplay = true
	var lines: Array[String] = []
	var collect := func(_speaker: String, key: String) -> void: lines.append(key)
	EventBus.vo_line_requested.connect(collect)
	for pass_index in 2:
		var trigger := StoryTrigger.new()
		trigger.name = "StationReturn"
		trigger.vo_lines = PackedStringArray(["vo.ch2.arrive"])
		add_child(trigger)
		for crossing in 6:
			trigger._physics_process(1.0 / 60.0)
		trigger.free()
		GameState.apply_save_dict(GameState.to_save_dict())
		GameState.in_gameplay = true
	EventBus.vo_line_requested.disconnect(collect)
	_check(lines == ["vo.ch2.arrive"], "Volver al andén y cargar conserva la frase única")
	GameState.reset_run()
	GameState.in_gameplay = false

func _test_route() -> void:
	# Volver a la calle desde la entrada del laberinto no adelanta la hora.
	var back := WorldData.new()
	var gate_s := float(back.checkpoint("laberinto")["s"])
	for cp: String in ["calle", "puerto"]:
		_check(back.project(WorldData.to_vec3(back.checkpoint(cp)["pos"]), gate_s) <= gate_s, "Volver a «%s» adelanta la hora" % cp)
	var data := WorldData.new()
	var s := 0.0
	for p in data.route:
		s = data.project(p, s)
	_check(absf(s - data.route_s[data.route_s.size() - 1]) < 2.0, "Recorrer la línea llega al final sin saltos")

## Cada partida tiene que poder resolverse: soluciones válidas, distintas de la posición inicial y con sus pistas escritas.
func _test_variation() -> void:
	var before := int(_state.get("run_index"))
	for seed_value in 300:
		_state.set("run_index", 1)
		_state.set("run_seed", seed_value * 7919 + 13)
		var lock := Array(RunVariation.solution("lock"))
		lock.sort()
		_check(lock == [2, 3, 5], "La cerradura usa las tres cuentas del camino")
		_check(RunVariation.solution("crossing") != PackedInt32Array([0, 1, 0]), "Las palancas del cruce no empiezan resueltas")
		_check(RunVariation.solution("sea") != PackedInt32Array([1, 0, 1]), "Las palancas del mar no empiezan resueltas")
		var song := Array(RunVariation.solution("song"))
		song.sort()
		_check(song == [0, 1, 2, 3], "La canción usa las cuatro campanas")
		var lanterns := RunVariation.maze_lanterns()
		_check(lanterns.size() == 3 and lanterns[0] != lanterns[1] and lanterns[1] != lanterns[2] and lanterns[0] != lanterns[2], "El laberinto tiene tres faroles distintos")
		for key: String in ["journal.p3.body", "journal.p5.body", "note.levers.body"]:
			_check(not (_text.call("tr_key", key, RunVariation.text_args()) as String).contains("{"), "Pista sin rellenar en " + key)
	_state.set("run_index", 0)
	_check(RunVariation.solution("lock") == PackedInt32Array([3, 5, 2]), "La primera partida es siempre la misma")
	_state.set("run_index", before)

func _test_curb() -> void:
	var floor_body := StaticBody3D.new()
	add_child(floor_body)
	var player := (load("res://src/player/player.tscn") as PackedScene).instantiate() as PlayerController
	add_child(player)
	GameState.in_gameplay = true
	for shape_rect: Rect2 in [Rect2(-6, -1, 12, 1), Rect2(-4, 0, 4, 0.24), Rect2(-5, 0, 1, 1.8)]:
		var shape := CollisionShape3D.new()
		var box := BoxShape3D.new()
		box.size = Vector3(6, shape_rect.size.y, shape_rect.size.x)
		shape.shape = box
		shape.position = Vector3(0, shape_rect.get_center().y, shape_rect.get_center().x)
		floor_body.add_child(shape)
	player.teleport_to(Vector3(0, 0.04, 1), 0.0)
	player.set_scripted_move(Vector2.UP)
	for i in 155:
		await get_tree().physics_frame
	_check(player.position.z < -3.4 and player.position.y > 0.23, "Subir el bordillo de 24 cm: %s" % player.position)
	_check(player.position.z > -4.0, "El muro alto sigue cerrando el paso")
	var bait := DroppedLantern.new()
	player.set_scripted_move(Vector2.ZERO)
	add_child(bait)
	bait.position = Vector3(0, 0, -5.3)
	player.camera_rig.camera.look_at(bait.position + Vector3.UP * 0.3)
	await get_tree().physics_frame
	player._poll_interactable()
	_check(player._focused != bait, "La pared tapa el farolillo")
	bait.position = Vector3(0, 0.24, -2.6)
	player.camera_rig.camera.look_at(bait.position + Vector3.UP * 0.3)
	await get_tree().physics_frame
	player._poll_interactable()
	_check(player._focused == bait, "Se puede recoger el farolillo del lado libre")
	bait.interact(player)
	_check(not bait.can_interact(), "Una sola recogida del farolillo")
	bait.free()
	GameState.in_gameplay = false
	var train := TrainRig.new()
	add_child(train)
	train.set_physics_process(false)
	player.sit_in(train, Vector3(-0.92, 0, 0.9), -90.0)
	_check(is_equal_approx(player.camera_rig.position.y, CameraRig.SEATED_EYE_M), "Salto al tomar el control de la cámara")
	GameState.in_gameplay = true
	await get_tree().physics_frame
	var facing := player._body.global_basis
	player.turn(0.8)
	await get_tree().physics_frame
	_check(player._body.global_basis.is_equal_approx(facing), "El cuerpo sentado debe seguir el banco")
	EventBus.photo_mode_changed.emit(true)
	_check(player._body._whole == null and player._body._skull.visible, "El modo foto conserva la postura de quien está sentado")
	EventBus.photo_mode_changed.emit(false)
	player._body._stance = "stand"
	EventBus.photo_mode_changed.emit(true)
	_check(player._body._whole != null and not player._body._skull.visible, "El modo foto enseña la figura entera")
	EventBus.photo_mode_changed.emit(false)
	_check(player._body._whole == null and player._body._skull.visible, "Al salir del modo foto vuelve el cuerpo en primera persona")
	GameState.in_gameplay = false
	player.free()
	train.free()
	floor_body.free()

## Turno de palabra: la historia se dice una vez, las respuestas se repiten con respiro y lo que llega tarde se calla.
func _test_voices() -> void:
	GameState.reset_run()
	var here := Vector3.ZERO
	var queue := VoiceQueue.new()
	queue.tell("speaker.protagonist", "a", here)
	_check(queue.tick(0.1, here).get("key") == "a", "La frase de la historia suena")
	queue.speak_for(2.0)
	queue.tell("speaker.protagonist", "a", here)
	_check(queue.is_empty(), "Una frase que suena no se vuelve a pedir")
	queue.tick(3.0, here)
	GameState.apply_save_dict(GameState.to_save_dict())
	queue.tell("speaker.protagonist", "a", here)
	_check(queue.is_empty(), "Una frase dicha no se repite ni después de cargar")
	queue.answer("speaker.protagonist", "puerta", here)
	_check(queue.tick(0.1, here).get("key") == "puerta", "La respuesta suena al momento")
	queue.speak_for(1.0)
	queue.tick(1.5, here)
	queue.answer("speaker.protagonist", "puerta", here)
	_check(queue.is_empty(), "Insistir no raya la respuesta")
	queue.tick(Tuning.VO_REPEAT_SEC, here)
	queue.answer("speaker.protagonist", "puerta", here)
	_check(queue.size() == 1, "Pasado el respiro, la respuesta vuelve")
	queue.flush()
	queue.tell("speaker.protagonist", "larga", here)
	queue.tick(0.1, here)
	queue.speak_for(Tuning.VO_PATIENCE_SEC + 1.0)
	queue._frame = -1
	queue.tell("speaker.protagonist", "lugar", here)
	_check(queue.tick(Tuning.VO_PATIENCE_SEC + 2.0, here + Vector3.RIGHT * (Tuning.VO_PATIENCE_M + 5.0)).is_empty(), "Una frase que se quedó atrás se calla")
	_check(not GameState.said.has("lugar"), "Lo que no se dijo no cuenta como dicho")
	queue._frame = -1
	queue.tell("speaker.protagonist", "comentario", here)
	queue._frame = -1
	queue.tell("speaker.mio", "mio", here)
	_check(queue.tick(0.1, here).get("key") == "mio", "Mio pasa delante de un comentario")
	GameState.reset_run()
