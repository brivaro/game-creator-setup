extends SceneTree
## Mide el juego de verdad: recorre puntos fijos de los ocho capítulos con cada calidad y escribe una tabla.
## Uso (con ventana, en el equipo de destino): godot --path . --script res://src/tests/benchmark.gd
## Opciones tras «--»: solo una calidad (-- high). Resultado en user://benchmark.md y en la consola.

const STOPS: Array[float] = [6.0, 60.0, 130.0, 180.0, 250.0, 340.0, 480.0, 620.0, 715.0, 790.0, 845.0, 880.0, 945.0, 1000.0, 1044.0, 1110.0, 1190.0, 1280.0, 1380.0]
const WARM_FRAMES: int = 40
const FRAMES: int = 90

func _initialize() -> void:
	_run.call_deferred()

func _run() -> void:
	var wanted := OS.get_cmdline_user_args()
	var levels: Array = wanted if not wanted.is_empty() else Tuning.QUALITY.keys()
	var game := (load("res://src/world/main.tscn") as PackedScene).instantiate()
	root.add_child(game)
	current_scene = game
	await process_frame
	game.call("_debug_jump", 3)
	var state := root.get_node("GameState")
	var settings := state.get("graphics") as Dictionary
	settings["vsync"] = false
	settings["fps_cap"] = 0
	var player := game.get_node("Player") as PlayerController
	player.set_cinematic(true)
	var data := WorldData.new()
	var rows: Array[String] = ["# Rendimiento medido", "", "%s · %s · %d × %d" % [RenderingServer.get_video_adapter_name(), OS.get_name(), DisplayServer.window_get_size().x, DisplayServer.window_get_size().y], "", "| Calidad | m | Media | Peor 1 % | Llamadas | Triángulos |", "|---|---|---|---|---|---|"]
	for id: Variant in levels:
		settings["quality"] = str(id)
		root.get_node("EventBus").emit_signal("settings_changed")
		var total := 0.0
		for metres in STOPS:
			var at := _point(data, metres)
			var ahead := _point(data, metres + 6.0)
			state.set("progress_m", metres)
			player.teleport_to(at, rad_to_deg(atan2(at.x - ahead.x, at.z - ahead.z)))
			for i in WARM_FRAMES:
				await process_frame
			var times: Array[float] = []
			for i in FRAMES:
				var start := Time.get_ticks_usec()
				await process_frame
				times.append(float(Time.get_ticks_usec() - start) / 1000.0)
			times.sort()
			var mean := 0.0
			for t in times:
				mean += t / FRAMES
			total += mean
			rows.append("| %s | %d | %.0f | %.0f | %d | %.2f M |" % [id, metres, 1000.0 / mean, 1000.0 / times[FRAMES - 1 - int(FRAMES / 100.0)], RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME), RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_PRIMITIVES_IN_FRAME) / 1.0e6])
		rows.append("| **%s** | todos | **%.0f** | | | |" % [id, 1000.0 * STOPS.size() / total])
	var text := "\n".join(rows) + "\n"
	var file := FileAccess.open("user://benchmark.md", FileAccess.WRITE)
	file.store_string(text)
	file.close()
	print(text)
	print("Guardado en ", ProjectSettings.globalize_path("user://benchmark.md"))
	quit()

func _point(data: WorldData, metres: float) -> Vector3:
	var i := clampi(data.route_s.bsearch(metres), 1, data.route.size() - 1)
	return data.route[i - 1].lerp(data.route[i], (metres - data.route_s[i - 1]) / maxf(0.01, data.route_s[i] - data.route_s[i - 1])) + Vector3.UP * 0.1
