extends CanvasLayer
## Dev-only F3 Debug Overlay: FPS, draw calls, node count, chapter jump,
## time-of-day preview (Midday/Dusk/Night/Dawn), AI cone toggle, and live Tuning sliders.

const GRAYSCALE_SHADER: Shader = preload("res://assets/shaders/grayscale_check.gdshader")

var _panel: PanelContainer
var _metrics_lbl: Label
var _gray_rect: ColorRect

func _ready() -> void:
	visible = false
	_build_ui()
	EventBus.debug_overlay_toggled.connect(func(show: bool) -> void:
		visible = show
	)

func _process(_delta: float) -> void:
	if not visible or _metrics_lbl == null:
		return
	var fps: float = Performance.get_monitor(Performance.TIME_FPS)
	var draw_calls: float = Performance.get_monitor(Performance.RENDER_TOTAL_DRAW_CALLS_IN_FRAME)
	var nodes: float = Performance.get_monitor(Performance.OBJECT_NODE_COUNT)
	_metrics_lbl.text = "FPS: %d | DrawCalls: %d | Nodes: %d | Ch: %d" % [int(fps), int(draw_calls), int(nodes), GameState.current_chapter]

func _build_ui() -> void:
	_gray_rect = ColorRect.new()
	_gray_rect.visible = false
	_gray_rect.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_gray_rect.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	var gmat := ShaderMaterial.new()
	gmat.shader = GRAYSCALE_SHADER
	_gray_rect.material = gmat
	add_child(_gray_rect)

	_panel = PanelContainer.new()
	_panel.theme = UIThemeFactory.create_theme()
	_panel.position = Vector2(20, 68)
	_panel.custom_minimum_size = Vector2(360, 0)
	add_child(_panel)

	var vb := VBoxContainer.new()
	vb.add_theme_constant_override("separation", 8)
	_panel.add_child(vb)

	var title := Label.new()
	title.text = "DEBUG [F3] — SummerTide"
	vb.add_child(title)

	_metrics_lbl = Label.new()
	vb.add_child(_metrics_lbl)

	# Chapter Jump buttons
	var ch_row := HBoxContainer.new()
	for i in range(1, 6):
		var ch_idx: int = i
		var b := Button.new()
		b.text = "Ch%d" % ch_idx
		b.pressed.connect(func() -> void: EventBus.debug_waypoint_requested.emit(ch_idx))
		ch_row.add_child(b)
	vb.add_child(ch_row)

	# Time-of-day preview buttons
	var tod_row := HBoxContainer.new()
	for preset in ["midday", "dusk", "night", "dawn"]:
		var pid: String = preset
		var b := Button.new()
		b.text = pid.capitalize()
		b.pressed.connect(func() -> void: EventBus.time_of_day_requested.emit(pid, true))
		tod_row.add_child(b)
	vb.add_child(tod_row)

	# Stealth AI visibility cone toggle
	var cone_cb := CheckButton.new()
	cone_cb.text = "Show Anomaly Detection Cone"
	cone_cb.button_pressed = GameState.debug_show_cones
	cone_cb.toggled.connect(func(on: bool) -> void:
		GameState.debug_show_cones = on
		EventBus.debug_cones_toggled.emit(on)
	)
	vb.add_child(cone_cb)

	# Mandatory Grayscale Value Check toggle
	var gray_cb := CheckButton.new()
	gray_cb.text = "Grayscale Value Check"
	gray_cb.button_pressed = false
	gray_cb.toggled.connect(func(on: bool) -> void:
		if _gray_rect:
			_gray_rect.visible = on
	)
	vb.add_child(gray_cb)

	# Reset run button
	var reset_btn := Button.new()
	reset_btn.text = "Reset Run (Ch1)"
	reset_btn.pressed.connect(func() -> void:
		AgentTestHooks.reset_run()
	)
	vb.add_child(reset_btn)

	# Live tuning sliders
	_add_tuning_slider(vb, "Walk Speed", 1.2, 5.0, 0.1, Tuning.walk_speed_mps, func(v: float) -> void: Tuning.walk_speed_mps = v)
	_add_tuning_slider(vb, "Lantern Range", 2.0, 14.0, 0.5, Tuning.lantern_range_m, func(v: float) -> void: Tuning.lantern_range_m = v)
	_add_tuning_slider(vb, "Lean Angle", 5.0, 28.0, 1.0, Tuning.lean_angle_deg, func(v: float) -> void: Tuning.lean_angle_deg = v)

func _add_tuning_slider(parent: VBoxContainer, label_txt: String, min_v: float, max_v: float, step_v: float, val: float, cb: Callable) -> void:
	var row := HBoxContainer.new()
	var lbl := Label.new()
	lbl.text = label_txt
	lbl.custom_minimum_size = Vector2(140, 0)
	var sl := HSlider.new()
	sl.min_value = min_v
	sl.max_value = max_v
	sl.step = step_v
	sl.value = val
	sl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	sl.value_changed.connect(cb)
	row.add_child(lbl)
	row.add_child(sl)
	parent.add_child(row)
