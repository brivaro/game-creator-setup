extends CanvasLayer
## Panel F3 (solo en compilaciones de desarrollo): métricas y botones para probar el juego. Lo que hace cada orden está en debug_tools.gd.

const GRAYSCALE_SHADER: Shader = preload("res://assets/shaders/grayscale_check.gdshader")
const TIMES: Dictionary = {"La del camino": "", "Tren": "ride", "Mediodía": "noon", "Tarde": "afternoon", "Dorada": "golden", "Ocaso": "dusk", "Azul": "blue", "Noche": "night", "Madrugada": "late", "Cosecha": "harvest", "Alba": "dawn"}
const KEYS_HELP: String = "1 bici · 2 volar · 3 ir a donde miras · 4 sitio siguiente · 5 velocidad\n6 invencible · 7 invisible · 8 congelar al Revisor · 9 apuntar fallo · 0 punto de guardado"
const WIDTH: float = 560.0
const TAB_HEIGHT: float = 430.0
const SAID_SEC: float = 4.0

var _panel: PanelContainer
var _metrics_lbl: Label
var _said: Label
var _gray_rect: ColorRect
var _tabs: TabContainer
## Interruptores que también se cambian con una tecla: orden de debug_tools.gd y su botón.
var _switches: Dictionary = {}
var _said_left: float = 0.0
var _metrics_on: bool = false

func _ready() -> void:
	_build_ui()
	EventBus.debug_overlay_toggled.connect(_show)
	EventBus.debug_said.connect(_on_said)

func _show(on: bool) -> void:
	# Los sitios salen de los datos del mundo, que aún no están cuando se crea la capa.
	if on and _tabs.get_child_count() == 0:
		_build_tabs()
	_panel.visible = on
	_refresh()

func _on_said(text: String) -> void:
	_said.text = text
	_said.visible = true
	_said_left = SAID_SEC
	_refresh()

func _refresh() -> void:
	for id: String in _switches:
		(_switches[id] as CheckButton).set_pressed_no_signal(GameState.debug.has(id))

func _process(delta: float) -> void:
	if _said_left > 0.0:
		_said_left -= delta
		_said.visible = _said_left > 0.0
	_metrics_lbl.visible = _panel.visible or _metrics_on
	if not _metrics_lbl.visible:
		return
	var tools := get_tree().root.find_child("DebugTools", true, false) as DebugTools
	_metrics_lbl.text = "%d FPS · %d llamadas · %.1f M triángulos · %d MB de vídeo\n%s\n%s · %s" % [
		int(Performance.get_monitor(Performance.TIME_FPS)),
		int(Performance.get_monitor(Performance.RENDER_TOTAL_DRAW_CALLS_IN_FRAME)),
		Performance.get_monitor(Performance.RENDER_TOTAL_PRIMITIVES_IN_FRAME) / 1e6,
		int(Performance.get_monitor(Performance.RENDER_VIDEO_MEM_USED) / 1048576.0),
		tools.describe() if tools else "",
		GameState.checkpoint_id if not GameState.checkpoint_id.is_empty() else "sin punto de guardado",
		_nearest_conductor(),
	]

func _nearest_conductor() -> String:
	var camera := get_viewport().get_camera_3d()
	var best := INF
	var text := "ningún Revisor despierto"
	for node in get_tree().get_nodes_in_group("conductor"):
		if camera and node is Conductor and (node as Conductor).is_awake():
			var gap := (node as Conductor).global_position.distance_to(camera.global_position)
			if gap < best:
				best = gap
				text = "Revisor a %.0f m, %s%s" % [gap, str(Conductor.State.keys()[(node as Conductor)._state]).to_lower(), " · escondido" if GameState.is_hidden else ""]
	return text

# --- Piezas ---------------------------------------------------------------------------

func _build_ui() -> void:
	_gray_rect = ColorRect.new()
	_gray_rect.visible = false
	_gray_rect.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_gray_rect.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	var gmat := ShaderMaterial.new()
	gmat.shader = GRAYSCALE_SHADER
	_gray_rect.material = gmat
	add_child(_gray_rect)

	var column := VBoxContainer.new()
	column.theme = UIThemeFactory.create_theme()
	column.add_theme_constant_override("separation", 6)
	column.position = Vector2(20, 40)
	column.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(column)
	_metrics_lbl = _label(15)
	_metrics_lbl.visible = false
	column.add_child(_metrics_lbl)
	_said = _label(17)
	_said.visible = false
	column.add_child(_said)
	_panel = PanelContainer.new()
	_panel.custom_minimum_size = Vector2(WIDTH, 0)
	_panel.visible = false
	column.add_child(_panel)
	var body := VBoxContainer.new()
	_panel.add_child(body)
	var help := _label(14)
	help.text = KEYS_HELP
	body.add_child(help)
	_tabs = TabContainer.new()
	_tabs.custom_minimum_size = Vector2(WIDTH, TAB_HEIGHT)
	_tabs.add_theme_font_size_override("font_size", 15)
	body.add_child(_tabs)

func _label(size: int) -> Label:
	var label := Label.new()
	label.add_theme_font_size_override("font_size", size)
	label.add_theme_color_override("font_outline_color", Color(0.0, 0.0, 0.0, 0.85))
	label.add_theme_constant_override("outline_size", 5)
	label.mouse_filter = Control.MOUSE_FILTER_IGNORE
	return label

func _tab(title: String) -> VBoxContainer:
	var scroll := ScrollContainer.new()
	scroll.name = title
	scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	var box := VBoxContainer.new()
	box.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	box.add_theme_constant_override("separation", 7)
	scroll.add_child(box)
	_tabs.add_child(scroll)
	return box

func _row(parent: Control, title: String = "") -> HFlowContainer:
	if not title.is_empty():
		var label := _label(14)
		label.text = title
		parent.add_child(label)
	var row := HFlowContainer.new()
	row.add_theme_constant_override("h_separation", 5)
	row.add_theme_constant_override("v_separation", 5)
	parent.add_child(row)
	return row

func _button(parent: Control, text: String, act: Callable) -> void:
	var button := Button.new()
	button.text = text
	button.add_theme_font_size_override("font_size", 14)
	# Sin foco, el teclado sigue moviendo al jugador después de pulsarlo.
	button.focus_mode = Control.FOCUS_NONE
	button.pressed.connect(act)
	parent.add_child(button)

func _order(parent: Control, text: String, id: String, value: Variant = null) -> void:
	_button(parent, text, func() -> void: EventBus.debug_command.emit(id, value))

func _switch(parent: Control, text: String, on: bool, act: Callable) -> CheckButton:
	var check := CheckButton.new()
	check.text = text
	check.add_theme_font_size_override("font_size", 14)
	check.focus_mode = Control.FOCUS_NONE
	check.button_pressed = on
	check.toggled.connect(act)
	parent.add_child(check)
	return check

## Interruptor de un truco que guarda GameState.debug.
func _trick(parent: Control, text: String, id: String) -> void:
	_switches[id] = _switch(parent, text, GameState.debug.has(id), func(_on: bool) -> void: EventBus.debug_command.emit(id, null))

func _slider(parent: Control, text: String, from: float, to: float, step: float, value: float, act: Callable) -> void:
	var row := HBoxContainer.new()
	var label := _label(14)
	label.text = text
	label.custom_minimum_size = Vector2(170, 0)
	row.add_child(label)
	var slider := HSlider.new()
	slider.min_value = from
	slider.max_value = to
	slider.step = step
	slider.value = value
	slider.focus_mode = Control.FOCUS_NONE
	slider.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	slider.value_changed.connect(act)
	row.add_child(slider)
	parent.add_child(row)

## Campo de texto con su botón; al usarlo suelta el teclado.
func _field(parent: Control, hint: String, text: String, act: Callable) -> void:
	var field := LineEdit.new()
	field.placeholder_text = hint
	field.custom_minimum_size = Vector2(230, 0)
	field.add_theme_font_size_override("font_size", 14)
	var send := func() -> void:
		field.release_focus()
		act.call(field.text)
	field.text_submitted.connect(func(_text: String) -> void: send.call())
	parent.add_child(field)
	_button(parent, text, send)

# --- Pestañas -------------------------------------------------------------------------

func _build_tabs() -> void:
	_build_go(_tab("Ir a"))
	_build_move(_tab("Moverse"))
	_build_run(_tab("Partida"))
	_build_conductor(_tab("Revisor"))
	_build_look(_tab("Imagen"))
	_build_notes(_tab("Fallos"))

func _build_go(box: VBoxContainer) -> void:
	var chapters := _row(box, "Capítulo, con lo anterior hecho")
	for i in range(1, GameState.CHAPTER_COUNT + 1):
		_button(chapters, " %d " % i, func() -> void: EventBus.debug_waypoint_requested.emit(i))
	var moves := _row(box)
	_order(moves, "A donde miro (3)", "go_look")
	_order(moves, "Volver a donde estaba", "go_back")
	_order(moves, "Punto de guardado (0)", "checkpoint")
	_field(_row(box), "metro del recorrido: 0 a 1406", "Ir", func(text: String) -> void: EventBus.debug_command.emit("go_metres", text.to_float()))
	var spots := _row(box, "Sitios, con su hora (4: el siguiente)")
	var places := WorldData.new().raw["places"] as Array
	for i in places.size():
		_order(spots, str((places[i] as Dictionary)["name"]), "go_place", i)

func _build_move(box: VBoxContainer) -> void:
	var rides := _row(box)
	_order(rides, "Bici aquí mismo (1)", "bike")
	_order(rides, "Volar y atravesar paredes (2)", "fly")
	var paces := _row(box, "Velocidad a pie y en bici (5)")
	for times in DebugTools.PACES:
		_order(paces, "×%d" % int(times), "pace", times)
	_trick(box, "Aguante infinito", "stamina")
	_switch(box, "Tamaño de siete años", false, func(on: bool) -> void: EventBus.debug_command.emit("child", on))
	_slider(box, "Inclinarse", 5.0, 28.0, 1.0, Tuning.lean_angle_deg, func(v: float) -> void: Tuning.lean_angle_deg = v)
	_slider(box, "Alcance del farolillo", 2.0, 14.0, 0.5, Tuning.lantern_range_m, func(v: float) -> void: Tuning.lantern_range_m = v)

func _build_run(box: VBoxContainer) -> void:
	var gifts := _row(box, "Dar")
	_order(gifts, "Objetos", "give_items")
	_order(gifts, "Objetos perdidos", "give_lost")
	_order(gifts, "Recuerdos y páginas", "give_memories")
	_order(gifts, "Abrir todas las puertas", "open_doors")
	var scenes := _row(box, "Escenas")
	_order(scenes, "El golpe", "night", false)
	_order(scenes, "Despertar en la casona", "night", true)
	_order(scenes, "La visita a la casa", "visit")
	_order(scenes, "La mesa puesta", "banquet")
	_order(scenes, "Andén final con el tren", "finale", "")
	var ends := _row(box, "Finales")
	for pair: Array in [["Dar", "give"], ["Subir", "board"], ["Preguntar", "ask"], ["A casa", "home"]]:
		_order(ends, str(pair[0]), "finale", pair[1])
	var levels := _row(box, "Dificultad")
	for pair: Array in [["Tranquila", 0], ["Normal", 1], ["Difícil", 2]]:
		_order(levels, str(pair[0]), "difficulty", pair[1])
	_field(_row(box, "Semilla: cambia claves, lluvia y carácter del Revisor. 0 es la primera partida"), "número", "Recargar con ella", func(text: String) -> void: EventBus.debug_command.emit("seed", text.to_int()))
	_field(_row(box, "Bandera: «nombre» la pone, «-nombre» la quita"), "bandera", "Aplicar", func(text: String) -> void: EventBus.debug_command.emit("flag", text))
	_order(_row(box), "Guardar ahora", "save")

func _build_conductor(box: VBoxContainer) -> void:
	_trick(box, "Invencible (6)", "immune")
	_trick(box, "Invisible para él (7)", "unseen")
	_trick(box, "Congelado (8)", "freeze")
	_switch(box, "Ver lo que ve", GameState.debug_show_cones, func(on: bool) -> void:
		GameState.debug_show_cones = on
		EventBus.debug_cones_toggled.emit(on)
	)
	var orders := _row(box, "El más cercano: baño, laberinto, túnel o casona de noche")
	_order(orders, "Traerlo", "bring")
	_order(orders, "Que me persiga", "chase")
	_order(orders, "Que registre mi escondite", "search")
	_order(orders, "Que se vaya", "sleep")
	var ways := _row(box, "Ver una captura")
	for pair: Array in [["De frente", CatchScene.Way.FRONT], ["Por la espalda", CatchScene.Way.BEHIND], ["Dentro del abrigo", CatchScene.Way.UNDER], ["A cuatro patas", CatchScene.Way.OVER]]:
		_order(ways, str(pair[0]), "catch", pair[1])

func _build_look(box: VBoxContainer) -> void:
	var hours := _row(box, "Hora")
	for title: String in TIMES:
		_order(hours, title, "time", TIMES[title])
	var rains := _row(box, "Lluvia")
	for pair: Array in [["La que toca", -1.0], ["Nada", 0.0], ["Fina", 0.35], ["Chaparrón", 1.0]]:
		_order(rains, str(pair[0]), "rain", pair[1])
	var clocks := _row(box, "El tiempo corre")
	for speed: float in [0.1, 0.25, 1.0, 3.0]:
		_order(clocks, "×" + str(speed), "clock", speed)
	var views := _row(box, "Vista")
	for pair: Array in [["Normal", Viewport.DEBUG_DRAW_DISABLED], ["Sin luces", Viewport.DEBUG_DRAW_UNSHADED], ["Solo luces", Viewport.DEBUG_DRAW_LIGHTING], ["Sobredibujado", Viewport.DEBUG_DRAW_OVERDRAW], ["Normales", Viewport.DEBUG_DRAW_NORMAL_BUFFER]]:
		_order(views, str(pair[0]), "view", pair[1])
	_switch(box, "Valores en gris", false, func(on: bool) -> void: _gray_rect.visible = on)
	_switch(box, "Interfaz del juego", true, func(on: bool) -> void: EventBus.debug_command.emit("hud", on))
	_switch(box, "Música", true, func(on: bool) -> void: EventBus.debug_command.emit("music", on))
	_switch(box, "Datos en pantalla con el panel cerrado", _metrics_on, func(on: bool) -> void: _metrics_on = on)

func _build_notes(box: VBoxContainer) -> void:
	_field(_row(box, "Guarda una foto, dónde estás, hacia dónde miras y el estado de la partida (9: sin escribir nada)"), "qué has visto", "Apuntar", func(text: String) -> void: EventBus.debug_command.emit("note", text))
	_order(_row(box), "Copiar dónde estoy", "copy")
