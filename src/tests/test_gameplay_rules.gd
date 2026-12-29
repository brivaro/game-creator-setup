extends SceneTree
## Reglas de juego sin pantalla: textos completos, partida guardada, puzzles y recorrido.
## Uso: godot --headless --path . --script res://src/tests/test_gameplay_rules.gd

var _failures: int = 0
var _state: Node
var _text: Node

func _initialize() -> void:
	await process_frame
	_state = root.get_node("GameState")
	_text = root.get_node("Localization")
	_test_texts()
	_test_save_round_trip()
	await _test_switch_puzzle()
	await _test_sequence_puzzle()
	_test_route()
	_test_conductor_body()
	_test_variation()
	print("Gameplay Rules Results: %d failed" % _failures)
	quit(1 if _failures > 0 else 0)

func _check(ok: bool, message: String) -> void:
	if not ok:
		_failures += 1
		push_error("FAIL: " + message)

func _test_texts() -> void:
	var file := FileAccess.open("res://config/i18n/strings.csv", FileAccess.READ)
	var columns := file.get_csv_line().size()
	while not file.eof_reached():
		var row := file.get_csv_line()
		if row.size() > 1:
			_check(row.size() == columns and not Array(row).has(""), "Texto incompleto: " + row[0])

func _test_save_round_trip() -> void:
	_state.call("reset_run")
	_state.call("set_flag", "station_open")
	_state.call("find_memory", 3)
	_state.set("checkpoint_id", "puente")
	_state.set("progress_m", 412.5)
	var saved: Dictionary = JSON.parse_string(JSON.stringify(_state.call("to_save_dict"))) as Dictionary
	_state.call("reset_run")
	_check(not bool(_state.call("has_flag", "station_open")), "reset_run borra las banderas")
	_state.call("apply_save_dict", saved)
	_check(bool(_state.call("has_flag", "station_open")), "La partida guardada conserva las banderas")
	_check((_state.get("memories") as Array).has(3), "La partida guardada conserva los recuerdos")
	_check(str(_state.get("checkpoint_id")) == "puente" and is_equal_approx(float(_state.get("progress_m")), 412.5), "La partida guardada conserva el punto y los metros")
	_state.call("reset_run")

func _test_switch_puzzle() -> void:
	var puzzle := SwitchPuzzle.new()
	puzzle.solution = PackedInt32Array([1, 0, 1])
	puzzle.start = PackedInt32Array([0, 1, 0])
	puzzle.sets_flag = "test_levers"
	for i in 3:
		puzzle.add_child(SwitchLever.new())
	root.add_child(puzzle)
	await process_frame
	(puzzle.get_child(0) as SwitchLever).interact(null)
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
	root.add_child(puzzle)
	await process_frame
	for i: int in [2, 0, 1, 2, 0, 3]:
		(puzzle.get_child(i) as SequenceButton).interact(null)
	_check(not bool(_state.call("has_flag", "test_song")), "Un fallo reinicia la canción")
	(puzzle.get_child(1) as SequenceButton).interact(null)
	_check(bool(_state.call("has_flag", "test_song")), "La canción correcta abre la verja")
	puzzle.free()

## El cuerpo del Revisor se importa con todos sus huesos y cada pose mueve lo que debe.
func _test_conductor_body() -> void:
	var figure := ConductorFigure.build()
	root.add_child(figure)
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

func _test_route() -> void:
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
