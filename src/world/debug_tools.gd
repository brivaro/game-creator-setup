class_name DebugTools
extends Node
## Lo que hacen el panel F3 y las teclas 1 a 0: ir a cualquier sitio, bici, vuelo, objetos, hora, Revisor, escenas y apuntar fallos.
## main.gd lo crea solo en compilaciones de desarrollo. Las órdenes llegan por EventBus.debug_command.

## Solo responden después de abrir F3 una vez.
const KEYS: Dictionary = {KEY_1: "bike", KEY_2: "fly", KEY_3: "go_look", KEY_4: "next_place", KEY_5: "pace", KEY_6: "immune", KEY_7: "unseen", KEY_8: "freeze", KEY_9: "note", KEY_0: "checkpoint"}
const PACES: Array[float] = [1.0, 2.0, 4.0]
const NIGHT_FLAGS: Array[String] = ["trigger_NightFallZone", "night_fall", "night_over", "night_out", "farm_visit", "farm_lattice_open", "hatch_open", "hatch_handle", "lost_kokeshi"]
const DOOR_FLAGS: Array[String] = ["station_open", "field_open", "crossing_open", "keeper_open", "works_hatch", "ice_open", "school_gate", "alley_open", "back_open", "lanterns_done", "bell_rung", "signal_open"]
const MEMORIES: int = 6
const LOOK_M: float = 600.0
## Junto a la verja de la casa de Mio.
const GATE_M: float = 932.0
## Phase.WALK de main.gd.
const WALKING: int = 3
## Metros antes del cruce donde cae el golpe de la noche.
const KNOCK_BACK_M: float = 32.0

var main: Node
var player: PlayerController
var _base: Dictionary = {}
var _flight := DebugFlight.new()
var _back: Array[Dictionary] = []
var _place: int = -1
var _keys_on: bool = false

func _init(game: Node) -> void:
	main = game

func _ready() -> void:
	name = "DebugTools"
	player = main.get("player") as PlayerController
	add_child(_flight)
	_base = {"walk": Tuning.walk_speed_mps, "crouch": Tuning.crouch_speed_mps, "sprint": Tuning.sprint_speed_mps, "bike": Tuning.bike_speed_mps, "accel": Tuning.bike_accel_mps2}
	EventBus.debug_overlay_toggled.connect(func(_on: bool) -> void: _keys_on = true)
	EventBus.debug_command.connect(run)
	# Los trucos siguen puestos al recargar el mundo; el ritmo hay que volver a aplicarlo.
	_set_pace(float(GameState.debug.get("pace", 1.0)))

func _unhandled_key_input(event: InputEvent) -> void:
	var key := event as InputEventKey
	if _keys_on and key.pressed and not key.echo and KEYS.has(key.physical_keycode):
		run(str(KEYS[key.physical_keycode]), null)

func _physics_process(_delta: float) -> void:
	if GameState.debug.has("stamina"):
		player._stamina = Tuning.stamina_max

func run(id: String, value: Variant) -> void:
	match id:
		"bike": _bike()
		"fly": _fly()
		"go_look": _go_look()
		"go_place": _go_place(int(value))
		"next_place": _go_place(_place + 1)
		"go_metres": _go_metres(float(value))
		"go_back": _go_back()
		"checkpoint": _go_checkpoint()
		"pace": _set_pace(PACES[(PACES.find(float(GameState.debug.get("pace", 1.0))) + 1) % PACES.size()] if value == null else float(value))
		"immune": _toggle(id, "Invencible")
		"unseen": _toggle(id, "Invisible para el Revisor")
		"stamina": _toggle(id, "Aguante infinito")
		"freeze":
			_toggle(id, "Revisor congelado")
			for node in get_tree().get_nodes_in_group("conductor"):
				node.process_mode = Node.PROCESS_MODE_DISABLED if GameState.debug.has("freeze") else Node.PROCESS_MODE_INHERIT
		"child": player.set_child(bool(value))
		"give_items": _give_items()
		"give_lost": _give_all("lost_", GameState.LOST, "Los cinco objetos perdidos")
		"give_memories": _give_memories()
		"open_doors": _give_all("", DOOR_FLAGS, "Puertas, verjas y barreras abiertas")
		"flag": _set_flag(str(value))
		"difficulty": GameState.difficulty = int(value)
		"seed": _reseed(int(value))
		"save":
			SaveSystem.save_game()
			_say("Guardado en «%s»" % GameState.checkpoint_id)
		"time": _time(str(value))
		"rain": _rain(float(value))
		"clock": Engine.time_scale = float(value)
		"view": get_viewport().debug_draw = int(value) as Viewport.DebugDraw
		"hud": (main.get("hud") as CanvasLayer).visible = bool(value)
		"music": AudioServer.set_bus_mute(AudioServer.get_bus_index("Music"), not bool(value))
		"bring", "chase", "search", "sleep": _conductor(id)
		"catch": _catch(int(value))
		"night": _night(bool(value))
		"visit": _visit()
		"banquet": _banquet()
		"finale": _finale(str(value))
		"note": _note("" if value == null else str(value))
		"copy":
			DisplayServer.clipboard_set(describe())
			_say("Copiado: " + describe())

func _say(text: String) -> void:
	EventBus.debug_said.emit(text)

func _toggle(id: String, label: String) -> void:
	if GameState.debug.has(id):
		GameState.debug.erase(id)
	else:
		GameState.debug[id] = true
	_say("%s: %s" % [label, "sí" if GameState.debug.has(id) else "no"])

# --- Moverse -------------------------------------------------------------------------

## Sale del menú o del tren si hace falta: todo lo demás ocurre andando.
func _on_foot() -> void:
	if int(main.get("phase")) != WALKING:
		main.call("_debug_jump", 2)

func _bike() -> void:
	_on_foot()
	if player.riding():
		player.riding().leave()
		return
	var bike: Bicycle = null
	for node in get_tree().root.find_children("*", "Area3D", true, false):
		if node is Bicycle and not GameState.off_duty(node):
			bike = node as Bicycle
	if bike == null:
		bike = get_tree().get_first_node_in_group("day_bike") as Bicycle
	bike.limits = PackedVector3Array()
	bike.global_position = player.global_position
	bike.global_rotation = Vector3(0.0, player.look_yaw(), 0.0)
	bike.board(player)
	_say("En bici, sin límites. Otra vez 1 para bajar")

func _fly() -> void:
	_on_foot()
	if player.riding():
		player.riding().leave()
		return
	_flight.board(player)
	_say("Volando: inclinarse sube y baja, correr acelera. Otra vez 2 para aterrizar")

func _set_pace(times: float) -> void:
	if times == 1.0:
		GameState.debug.erase("pace")
	else:
		GameState.debug["pace"] = times
	Tuning.walk_speed_mps = float(_base["walk"]) * times
	Tuning.crouch_speed_mps = float(_base["crouch"]) * times
	Tuning.sprint_speed_mps = float(_base["sprint"]) * times
	Tuning.bike_speed_mps = float(_base["bike"]) * times
	Tuning.bike_accel_mps2 = float(_base["accel"]) * times
	_say("Velocidad ×%d" % int(times))

# --- Ir a ----------------------------------------------------------------------------

func places() -> Array:
	return (main.get("data") as WorldData).raw["places"] as Array

func _go(at: Vector3, yaw_deg: float, metres: float) -> void:
	_on_foot()
	player.cancel_scope()
	_back.append({"at": player.global_position, "yaw": rad_to_deg(player.look_yaw()), "s": GameState.progress_m})
	if _back.size() > 20:
		_back.remove_at(0)
	main.call("debug_place", at + Vector3.UP * 0.1, yaw_deg, metres)

func _go_place(index: int) -> void:
	var all := places()
	_place = posmod(index, all.size())
	var place := all[_place] as Dictionary
	var metres := float(place["s"])
	# Lo de los capítulos anteriores se da por hecho, para que nada bloquee el sitio.
	var chapter := 1
	for item in (main.get("data") as WorldData).chapters:
		if metres >= float(item["s"]):
			chapter = int(item["n"])
	if GameState.current_chapter < chapter:
		main.call("_debug_jump", chapter)
	_go(_floor_under(WorldData.to_vec3(place["p"])), float(place["yaw"]), metres)
	_say("%d. %s" % [_place + 1, place["name"]])

## El suelo que hay debajo de un punto a la altura de las manos.
func _floor_under(at: Vector3) -> Vector3:
	var query := PhysicsRayQueryParameters3D.create(at + Vector3.UP * 0.3, at + Vector3.DOWN * 3.0, 1)
	var hit := player.get_world_3d().direct_space_state.intersect_ray(query)
	return at if hit.is_empty() else hit["position"] as Vector3

func _go_metres(metres: float) -> void:
	var data := main.get("data") as WorldData
	var i := clampi(data.route_s.bsearch(metres), 0, data.route.size() - 2)
	var ahead := data.route[i + 1] - data.route[i]
	_go(data.route[i], rad_to_deg(atan2(-ahead.x, -ahead.z)), data.route_s[i])

func _go_look() -> void:
	var hit := _aim()
	if hit.is_empty():
		_say("Ahí no hay nada donde pisar")
		return
	var at := hit["position"] as Vector3
	var away := hit["normal"] as Vector3
	if away.y < 0.5:
		at += Vector3(away.x, 0.0, away.z) * 0.5
	_go(at, rad_to_deg(player.look_yaw()), GameState.progress_m)

func _go_back() -> void:
	if _back.is_empty():
		return
	var last := _back.pop_back() as Dictionary
	main.call("debug_place", last["at"], last["yaw"], last["s"])

func _go_checkpoint() -> void:
	_on_foot()
	main.call("respawn", true)

func _aim() -> Dictionary:
	var eye := player.camera_rig.camera.global_transform
	return player.get_world_3d().direct_space_state.intersect_ray(PhysicsRayQueryParameters3D.create(eye.origin, eye.origin - eye.basis.z * LOOK_M, 1))

# --- Partida -------------------------------------------------------------------------

func _give_all(prefix: String, ids: Array[String], label: String) -> void:
	_on_foot()
	for id in ids:
		GameState.set_flag(prefix + id)
	_say(label)

func _give_items() -> void:
	# El farolillo despierta la visita a la casa, y las velas, la calle de noche: se dan por pasadas.
	GameState.set_flag("street_left")
	GameState.set_flag("visit_over")
	GameState.pebbles = Tuning.pebble_max
	_on_foot()
	for flag: String in ObjectsPanel.FLAGS:
		GameState.set_flag(flag)
	_say("Todos los objetos")

func _give_memories() -> void:
	for id in range(1, MEMORIES + 1):
		GameState.find_memory(id)
	GameState.unlock_page(GameState.PAGE_COUNT)
	_say("Los %d recuerdos y todas las páginas" % MEMORIES)

## «nombre» la pone y «-nombre» la quita.
func _set_flag(text: String) -> void:
	if text.begins_with("-"):
		GameState.flags.erase(text.substr(1))
	else:
		GameState.set_flag(text)
	_say("Bandera %s" % text)

## Otra partida con esa semilla, en el mismo punto de guardado. La 0 es la primera partida, la canónica.
func _reseed(number: int) -> void:
	if GameState.checkpoint_id.is_empty():
		_say("Baja antes del tren: la semilla se cambia desde un punto de guardado")
		return
	GameState.run_index = mini(number, 1)
	GameState.run_seed = number
	SaveSystem.save_game()
	SceneFlow.reload_world("continue")

# --- Hora y tiempo -------------------------------------------------------------------

func _time(preset: String) -> void:
	if preset.is_empty():
		(main.get("tod") as TimeOfDay).release()
	else:
		EventBus.debug_time_requested.emit(preset)

## Menos de cero: la que toca en ese tramo.
func _rain(level: float) -> void:
	if level < 0.0:
		GameState.debug.erase("rain")
	else:
		GameState.debug["rain"] = level

# --- Revisor y escenas ---------------------------------------------------------------

func _conductor(order: String) -> void:
	_on_foot()
	var him: Conductor = null
	var at := Vector3.ZERO
	var best := 45.0
	for node in get_tree().get_nodes_in_group("conductor"):
		if node is Conductor and not GameState.off_duty(node):
			var graph := (node as Conductor)._astar
			var near := graph.get_point_position(graph.get_closest_point(player.global_position))
			if near.distance_to(player.global_position) < best:
				best = near.distance_to(player.global_position)
				him = node as Conductor
	if him == null:
		_say("Aquí no tiene camino. Prueba en el baño, el laberinto, el túnel o la casona de noche")
		return
	if order == "sleep":
		him._enter(Conductor.State.ASLEEP)
		him._fade_out()
		return
	# El punto de su camino más cercano que no quede encima del jugador.
	best = INF
	for id in him._astar.get_point_ids():
		var point := him._astar.get_point_position(id)
		var gap := point.distance_to(player.global_position)
		if gap > 4.5 and gap < best:
			best = gap
			at = point
	GameState.flags.erase(him.stop_flag)
	him._waking = false
	him._enter(Conductor.State.PATROL)
	GameState.set_flag(him.active_flag)
	him._waking = false
	him._mercy = 0.0
	him._close_rest = 0.0
	him.global_position = at
	him.reset_physics_interpolation()
	him._figure.set_dissolve(0.0)
	him.visible = true
	him.set_physics_process(true)
	him._face(player.global_position, 1.0)
	him._last_seen = player.global_position
	match order:
		"chase":
			him._alert = 1.0
			him._enter(Conductor.State.PURSUIT)
		"search":
			him._enter(Conductor.State.SEARCH)
	_say("El Revisor, a %.0f m" % best)

func _catch(way: int) -> void:
	_on_foot()
	if player.is_cinematic():
		return
	player.set_cinematic(true)
	var eye := player.camera_rig.camera
	var ahead := Vector3(-eye.global_basis.z.x, 0.0, -eye.global_basis.z.z).normalized()
	var figure := ConductorFigure.build()
	main.add_child(figure)
	figure.global_position = player.global_position + ahead * 2.4
	figure.rotation.y = atan2(ahead.x, ahead.z)
	var scene := main.get("_catch_scene") as CatchScene
	await scene.play_way(way, eye, figure, player.global_position.y)
	figure.queue_free()
	player.set_cinematic(false)
	scene.release()

## El golpe junto a la verja o, con awake, despertar ya en la casona.
func _night(awake: bool) -> void:
	main.call("_debug_jump", 3)
	for flag in NIGHT_FLAGS:
		GameState.flags.erase(flag)
	GameState.set_flag("field_open")
	_go_metres(float((main.get("data") as WorldData).checkpoint("cruce")["s"]) - KNOCK_BACK_M)
	if awake:
		GameState.set_flag("trigger_NightFallZone")
		GameState.set_flag("night_fall")
		(main.get("_night") as NightFall).place()
	else:
		EventBus.story_event.emit("night_fall")

## La visita a la casa, desde que entra por la puerta. Te deja delante del armario.
func _visit() -> void:
	main.call("_debug_jump", 6)
	GameState.flags.erase("visit_over")
	for place: Dictionary in places():
		if str(place["name"]) == "Armario de Mio":
			_go(_floor_under(WorldData.to_vec3(place["p"])), float(place["yaw"]), float(place["s"]))
	if GameState.has_flag("has_lantern"):
		get_tree().call_group("conductor", "reset_patrol")
	else:
		GameState.set_flag("has_lantern")

## La calle con la mesa puesta, desde la verja de Mio y sin vela.
func _banquet() -> void:
	main.call("_debug_jump", 6)
	for flag: String in ["street_hush", "street_dark", "street_left", "candles"]:
		GameState.flags.erase(flag)
	GameState.set_flag("has_lantern")
	GameState.set_flag("visit_over")
	_go_metres(GATE_M)
	player.turn(PI)
	_say("Sin vela: la mesa está calle abajo")

## El andén del final con el tren esperando y las cuatro salidas posibles. kind elige una sin pasar por la mano.
func _finale(kind: String) -> void:
	main.call("_debug_jump", 8)
	_give_memories()
	_give_all("lost_", GameState.LOST, "El final, con todo")
	if not GameState.has_flag("last_train"):
		GameState.flags["last_train"] = true
		main.call("_start_sea_train", true)
		GameState.set_flag("train_waiting")
	_go_place(places().size() - 1)
	if not kind.is_empty():
		await get_tree().create_timer(1.0, false).timeout
		EventBus.ending_chosen.emit(kind)

# --- Apuntar fallos ------------------------------------------------------------------

func describe() -> String:
	var at := player.global_position
	return "s=%.0f  (%.2f, %.2f, %.2f)  mira %.0f°  cap %d" % [GameState.progress_m, at.x, at.y, at.z, rad_to_deg(player.look_yaw()), GameState.current_chapter]

## Desde el editor, en el propio proyecto; exportado, en la carpeta de datos del usuario.
func folder() -> String:
	return ProjectSettings.globalize_path("res://build/fallos" if OS.has_feature("editor") else "user://fallos")

## Foto sin paneles y una línea con todo lo necesario para volver a ese punto.
func _note(text: String) -> void:
	var overlay := main.get_node("DebugOverlay") as CanvasLayer
	overlay.visible = false
	await RenderingServer.frame_post_draw
	var image := get_viewport().get_texture().get_image()
	overlay.visible = true
	DirAccess.make_dir_recursive_absolute(folder())
	var stamp := Time.get_datetime_string_from_system().replace(":", "-")
	image.save_jpg("%s/%s.jpg" % [folder(), stamp], 0.9)
	var eye := player.camera_rig.camera.global_position
	var aim := _aim()
	var seen: Variant = null
	if not aim.is_empty():
		seen = _round(aim["position"] as Vector3)
	var line := {"foto": stamp + ".jpg", "nota": text, "ojos": _round(eye), "mira_a": seen, "s": snappedf(GameState.progress_m, 0.1), "capitulo": GameState.current_chapter, "punto": GameState.checkpoint_id, "semilla": [GameState.run_index, GameState.run_seed], "dificultad": GameState.difficulty, "fps": Engine.get_frames_per_second(), "banderas": GameState.flags.keys()}
	var path := folder() + "/fallos.jsonl"
	var file := FileAccess.open(path, FileAccess.READ_WRITE if FileAccess.file_exists(path) else FileAccess.WRITE)
	file.seek_end()
	file.store_line(JSON.stringify(line))
	file.close()
	_say("Apuntado en %s" % path)

func _round(v: Vector3) -> Array[float]:
	return [snappedf(v.x, 0.01), snappedf(v.y, 0.01), snappedf(v.z, 0.01)]
