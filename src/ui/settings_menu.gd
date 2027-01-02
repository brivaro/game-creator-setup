class_name SettingsPanel
extends PanelContainer
## Panel de ajustes: partida, imagen, sonido, controles y accesibilidad. Todo se aplica al momento y se guarda.
## Se maneja entero con mando o teclado: arriba y abajo recorren, izquierda y derecha cambian, LB/RB cambian de sección.

signal closed

const SECTIONS: Array[String] = ["game", "video", "audio", "input", "access"]
const QUALITY_KEYS: Array[String] = ["ui.quality.low", "ui.quality.medium", "ui.quality.high", "ui.quality.ultra"]
const FPS_CAPS: Array[int] = [0, 30, 60, 90, 120, 144, 165, 240]
const SCALES: Array[float] = [0.0, 1.0, 0.85, 0.77, 0.67, 0.59, 0.5]
const HOLDS: Array[String] = ["invert_y", "hold_crouch", "hold_lean", "hold_sprint"]
const TEXT_COLOR := Color("f5cd91")

var _tabs: Array[Button] = []
var _pages: Array[VBoxContainer] = []
var _first: Array[Control] = []
## Controles con foco de cada página, de arriba abajo.
var _order: Array[Array] = []
var _scroll: ScrollContainer
var _heading: Label
var _active: int = 0
var _difficulty_note: Label
var _built: bool = false
var _title_lbl: Label
var _back_btn: Button
var _restore_btn: Button
var _notice: Label
var _notice_key: String = "ui.section.auto"
var _notice_args: Dictionary = {}
var _bound_labels: Array[Array] = []
## Por control: nombre del ajuste → función que lo pone al día con el estado.
var _syncers: Array[Callable] = []
## Botón, acción y hueco de cada asignación.
var _binds: Array[Dictionary] = []
var _capture: Dictionary = {}
var _swatch: Control
var _sample: Label
var _sample_box: PanelContainer
var _row_plain: StyleBoxFlat
var _row_lit: StyleBoxFlat

func _ready() -> void:
	if not _built:
		_build_ui()
	# Al recibir su ancho, el texto del pie deja de ocupar una línea por letra.
	# Volver al mínimo definitivo sin perder el centro del panel.
	grow_vertical = GROW_DIRECTION_BOTH
	grow_horizontal = GROW_DIRECTION_BOTH
	minimum_size_changed.connect(reset_size)
	visibility_changed.connect(func() -> void:
		if not visible:
			_end_capture()
		_set_notice("ui.section.auto")
	)
	_refresh_labels()

func _build_ui() -> void:
	_built = true
	custom_minimum_size = Vector2(1200, 696)
	var panel := UIThemeFactory._stylebox(Color("101d2bf9"), Color("d4bd9270"), 1, 8, 34, 22)
	panel.border_width_top = 3
	add_theme_stylebox_override("panel", panel)
	_row_plain = UIThemeFactory._stylebox(Color.TRANSPARENT, Color.TRANSPARENT, 0, 4, 10, 2)
	_row_plain.shadow_size = 0
	_row_lit = _row_plain.duplicate() as StyleBoxFlat
	_row_lit.bg_color = Color(0.93, 0.75, 0.45, 0.14)
	_row_lit.border_color = Color("ec7558")
	_row_lit.border_width_left = 3
	var frame := VBoxContainer.new()
	frame.add_theme_constant_override("separation", 12)
	add_child(frame)
	var header := HBoxContainer.new()
	frame.add_child(header)
	_title_lbl = _text(38, header)
	_title_lbl.add_theme_font_override("font", UIThemeFactory.display_font())
	_title_lbl.size_flags_horizontal = SIZE_EXPAND_FILL
	var signature := _text(22, header)
	signature.text = Localization.tr_key("ui.title")
	signature.add_theme_font_override("font", UIThemeFactory.serif_body_font())
	signature.modulate = Color("e2be8b")
	_separator(frame)
	var body := HBoxContainer.new()
	body.size_flags_vertical = SIZE_EXPAND_FILL
	body.add_theme_constant_override("separation", 26)
	frame.add_child(body)
	var navigation := VBoxContainer.new()
	navigation.custom_minimum_size.x = 240.0
	navigation.add_theme_constant_override("separation", 8)
	body.add_child(navigation)
	var divider := ColorRect.new()
	divider.color = Color("dac49b40")
	divider.custom_minimum_size.x = 1.0
	body.add_child(divider)
	var content := VBoxContainer.new()
	content.size_flags_horizontal = SIZE_EXPAND_FILL
	content.add_theme_constant_override("separation", 10)
	body.add_child(content)
	_heading = _text(28, content)
	_heading.add_theme_font_override("font", UIThemeFactory.display_font())
	_heading.add_theme_color_override("font_color", TEXT_COLOR)
	_scroll = ScrollContainer.new()
	_scroll.size_flags_vertical = SIZE_EXPAND_FILL
	_scroll.follow_focus = true
	_scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	content.add_child(_scroll)
	var inset := MarginContainer.new()
	inset.size_flags_horizontal = SIZE_EXPAND_FILL
	inset.add_theme_constant_override("margin_right", 20)
	inset.add_theme_constant_override("margin_bottom", 8)
	_scroll.add_child(inset)
	for index in SECTIONS.size():
		_add_tab(navigation, index)
		var page := VBoxContainer.new()
		page.add_theme_constant_override("separation", 6)
		inset.add_child(page)
		_pages.append(page)
		_order.append([])
	var hint := _text(16, navigation)
	hint.text = "LB  RB  ·  Q  E"
	hint.modulate = Color("8fa0ac")
	hint.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_build_game()
	_build_video()
	_build_audio()
	_build_controls()
	_build_access()

	_separator(frame)
	var footer := HBoxContainer.new()
	footer.add_theme_constant_override("separation", 20)
	frame.add_child(footer)
	_notice = _text(17, footer)
	_notice.size.x = 700.0
	_notice.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_notice.size_flags_horizontal = SIZE_EXPAND_FILL
	_back_btn = Button.new()
	_back_btn.custom_minimum_size.x = 200.0
	_back_btn.pressed.connect(func() -> void:
		AudioManager.play_ui("click")
		closed.emit()
	)
	footer.add_child(_back_btn)
	_wire_focus()
	_select(0)

func _add_tab(parent: VBoxContainer, index: int) -> void:
	var tab := Button.new()
	tab.alignment = HORIZONTAL_ALIGNMENT_LEFT
	tab.custom_minimum_size.y = 52.0
	tab.toggle_mode = true
	tab.add_theme_font_size_override("font_size", 20)
	var base := UIThemeFactory._stylebox(Color.TRANSPARENT, Color.TRANSPARENT, 0, 3, 16, 6)
	base.shadow_size = 0
	var selected := base.duplicate() as StyleBoxFlat
	selected.bg_color = Color("263749")
	selected.border_color = Color("ec7558")
	selected.border_width_left = 4
	var focus := base.duplicate() as StyleBoxFlat
	focus.border_color = Color("e4c28e")
	focus.set_border_width_all(2)
	tab.add_theme_stylebox_override("normal", base)
	tab.add_theme_stylebox_override("focus", focus)
	for state: String in ["pressed", "hover", "hover_pressed"]:
		tab.add_theme_stylebox_override(state, selected)
	tab.pressed.connect(func() -> void:
		_select(index)
		AudioManager.play_ui("click")
		if InputGlyph.using_pad:
			_first[index].grab_focus()
	)
	tab.focus_entered.connect(func() -> void: _select(index))
	_tabs.append(tab)
	parent.add_child(tab)

# --- Páginas ------------------------------------------------------------------------

func _build_game() -> void:
	var codes := Localization.locales()
	var names: Array[String] = []
	for code: String in codes:
		names.append(str(Localization.NAMES[code]))
	_add_stepper(0, "ui.settings.language", names, func() -> int: return codes.find(Localization.current_locale), func(i: int) -> void:
		Localization.set_locale(str(codes[i]))
		_refresh_labels()
	)
	_add_stepper(0, "ui.settings.difficulty", ["ui.difficulty.gentle", "ui.difficulty.normal", "ui.difficulty.last_train"], func() -> int: return GameState.difficulty, func(i: int) -> void:
		GameState.difficulty = i
		_apply_change()
	)
	_separator(_pages[0])
	_difficulty_note = _text(18, _pages[0])
	_difficulty_note.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_difficulty_note.modulate = Color("c2d0d5")

func _build_video() -> void:
	var quality: Array[String] = QUALITY_KEYS.duplicate()
	quality.append("ui.quality.custom")
	var levels: Array = Tuning.QUALITY.keys()
	levels.append(Graphics.CUSTOM)
	_add_stepper(1, "ui.settings.quality", quality, func() -> int: return levels.find(str(GameState.graphics["quality"])), func(i: int) -> void:
		Graphics.set_quality(str(levels[i]))
		_apply_change()
	)
	_add_stepper(1, "ui.settings.window", ["ui.window.windowed", "ui.window.borderless", "ui.window.exclusive"], func() -> int: return Graphics.WINDOW_MODES.find(str(GameState.graphics["window"])), func(i: int) -> void:
		GameState.graphics["window"] = Graphics.WINDOW_MODES[i]
		Graphics.set_window_mode(Graphics.WINDOW_MODES[i])
		_apply_change()
	)
	var caps: Array[String] = []
	for cap in FPS_CAPS:
		caps.append("ui.settings.unlimited" if cap == 0 else str(cap))
	_add_stepper(1, "ui.settings.fps_cap", caps, func() -> int: return maxi(FPS_CAPS.find(int(GameState.graphics["fps_cap"])), 0), func(i: int) -> void:
		GameState.graphics["fps_cap"] = FPS_CAPS[i]
		_apply_change()
	)
	_add_check(1, "ui.settings.vsync", func() -> bool: return bool(GameState.graphics["vsync"]), func(on: bool) -> void:
		GameState.graphics["vsync"] = on
		_apply_change()
	)
	var scales: Array[String] = []
	for value in SCALES:
		scales.append("ui.settings.auto" if value == 0.0 else "%d %%" % roundi(value * 100.0))
	_add_stepper(1, "ui.settings.scale", scales, _scale_index, func(i: int) -> void:
		Graphics.set_scale(SCALES[i])
		_apply_change()
	)
	_add_group("ui.settings.aa", "aa", ["ui.aa.off", "SMAA", "MSAA 2× + SMAA", "MSAA 4× + SMAA"])
	_add_group("ui.settings.shadows", "shadows", QUALITY_KEYS)
	_add_group("ui.settings.vegetation", "vegetation", QUALITY_KEYS.slice(0, 3))
	_add_group("ui.settings.distance", "distance", QUALITY_KEYS)
	_add_group("ui.settings.reflections", "reflections", QUALITY_KEYS.slice(0, 3))
	_add_group("ui.settings.fog", "fog", ["ui.fog.simple", "ui.fog.normal", "ui.fog.volumetric"])
	var set_fov := func(v: float) -> void:
		GameState.graphics["fov"] = v
		_apply_change()
	_add_slider(1, "ui.settings.fov", Tuning.FOV_MIN, Tuning.FOV_MAX, 1.0, func() -> float: return float(GameState.graphics["fov"]), set_fov, "%d°", 1.0)
	_add_slider(1, "ui.settings.brightness", 0.7, 1.6, 0.05, func() -> float: return GameState.brightness, func(v: float) -> void:
		GameState.brightness = v
		_apply_change()
	)
	# Imagen de referencia: tres toriis casi negros sobre negro.
	_swatch = Control.new()
	_swatch.custom_minimum_size = Vector2(0, 104)
	_swatch.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_swatch.draw.connect(_draw_swatch)
	_pages[1].add_child(_swatch)
	var caption := _text(16, _pages[1])
	caption.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	caption.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	caption.modulate = Color("a9b8c2")
	_bound_labels.append([caption, "ui.settings.brightness_hint"])
	_add_check(1, "ui.settings.show_fps", func() -> bool: return bool(GameState.graphics["show_fps"]), func(on: bool) -> void:
		GameState.graphics["show_fps"] = on
		_apply_change()
	)

func _scale_index() -> int:
	var now := float(GameState.graphics["scale"])
	for i in SCALES.size():
		if is_equal_approx(SCALES[i], now):
			return i
	return 0

func _add_group(label_key: String, group: String, options: Array) -> void:
	var texts: Array[String] = []
	for option: Variant in options:
		texts.append(str(option))
	_add_stepper(1, label_key, texts, func() -> int: return Graphics.choice(group), func(i: int) -> void:
		Graphics.set_choice(group, i)
		_apply_change()
	)

func _build_audio() -> void:
	for pair: Array in [
		["ui.settings.master", "Master"],
		["ui.settings.music", "Music"],
		["ui.settings.sfx", "SFX"],
		["ui.settings.ambience", "Ambience"],
		["ui.settings.ui", "UI"],
	]:
		var key: String = pair[0]
		var bus_name: String = pair[1]
		_add_slider(2, key, 0.0, 1.0, 0.01, func() -> float: return float(GameState.bus_volumes.get(bus_name, 0.85)), func(v: float) -> void:
			GameState.bus_volumes[bus_name] = v
			AudioManager.apply_bus_volumes()
			_apply_change()
		)

func _build_controls() -> void:
	_add_slider(3, "ui.settings.sensitivity", 0.3, 2.5, 0.05, func() -> float: return GameState.mouse_sensitivity, func(v: float) -> void:
		GameState.mouse_sensitivity = v
		_apply_change()
	)
	for id: String in HOLDS:
		_add_check(3, "ui.settings." + id, func() -> bool: return bool(GameState.get(id)), func(on: bool) -> void:
			GameState.set(id, on)
			_apply_change()
		)
	_separator(_pages[3])
	var head := _bind_row("ui.bind.title")
	for key: String in ["ui.bind.keyboard", "ui.bind.pad"]:
		var column := _text(16, head)
		column.custom_minimum_size.x = 214.0
		column.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		column.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		column.modulate = TEXT_COLOR
		_bound_labels.append([column, key])
	for action: String in InputBindings.ACTIONS:
		var row := _bind_row("ui.bind." + action)
		for slot: String in InputBindings.SLOTS:
			var button := _bind_button(row)
			button.pressed.connect(_start_capture.bind(action, slot, button))
			_watch_focus(button, row.get_parent() as PanelContainer)
			_binds.append({"button": button, "action": action, "slot": slot})
			_order[3].append(button)
	var fixed := _bind_row("ui.bind.pause")
	for text: String in ["Esc", "Start"]:
		var button := _bind_button(fixed)
		button.text = text
		button.disabled = true
		button.focus_mode = Control.FOCUS_NONE
	_restore_btn = Button.new()
	_restore_btn.custom_minimum_size = Vector2(340, 46)
	_restore_btn.size_flags_horizontal = Control.SIZE_SHRINK_END
	_restore_btn.pressed.connect(func() -> void:
		AudioManager.play_ui("click")
		InputBindings.apply({})
		_apply_change()
		_set_notice("ui.bind.restored")
	)
	_pages[3].add_child(_restore_btn)
	_order[3].append(_restore_btn)

func _build_access() -> void:
	_add_check(4, "ui.settings.subtitles", func() -> bool: return GameState.subtitles_enabled, func(on: bool) -> void:
		GameState.subtitles_enabled = on
		_apply_change()
	)
	_add_stepper(4, "ui.settings.subtitle_size", ["ui.size.small", "ui.size.normal", "ui.size.large", "ui.size.huge"], func() -> int: return GameState.subtitle_size, func(i: int) -> void:
		GameState.subtitle_size = i
		_apply_change()
	)
	_add_stepper(4, "ui.settings.subtitle_bg", ["ui.bg.none", "ui.bg.soft", "ui.bg.solid"], func() -> int: return GameState.subtitle_bg, func(i: int) -> void:
		GameState.subtitle_bg = i
		_apply_change()
	)
	var stage := PanelContainer.new()
	var ground := UIThemeFactory._stylebox(Color("5b6f78"), Color.TRANSPARENT, 0, 4, 16, 12)
	stage.add_theme_stylebox_override("panel", ground)
	_pages[4].add_child(stage)
	_sample_box = PanelContainer.new()
	stage.add_child(_sample_box)
	_sample = _text(22, _sample_box)
	_sample.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_sample.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_sample.add_theme_color_override("font_outline_color", Color(0.01, 0.02, 0.04, 1.0))
	_bound_labels.append([_sample, "ui.settings.subtitle_sample"])
	_add_check(4, "ui.settings.high_contrast", func() -> bool: return GameState.high_contrast_hints, func(on: bool) -> void:
		GameState.high_contrast_hints = on
		_apply_change()
	)
	_add_slider(4, "ui.settings.head_bob", 0.0, 1.0, 0.05, func() -> float: return GameState.head_bob_scale, func(v: float) -> void:
		GameState.head_bob_scale = v
		_apply_change()
	)
	_add_slider(4, "ui.settings.screen_shake", 0.0, 1.0, 0.05, func() -> float: return GameState.screen_shake_scale, func(v: float) -> void:
		GameState.screen_shake_scale = v
		_apply_change()
	)
	_add_check(4, "ui.settings.diary_slowmo", func() -> bool: return GameState.diary_slowmo, func(on: bool) -> void:
		GameState.diary_slowmo = on
		_apply_change()
	)
	_add_check(4, "ui.settings.full_scares", func() -> bool: return GameState.full_scares, func(on: bool) -> void:
		GameState.full_scares = on
		_apply_change()
	)

# --- Piezas ---------------------------------------------------------------------------

func _text(size_px: int, parent: Node) -> Label:
	var label := Label.new()
	label.add_theme_font_size_override("font_size", size_px)
	label.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	parent.add_child(label)
	return label

func _separator(parent: VBoxContainer) -> void:
	var line := ColorRect.new()
	line.color = Color("dac49b55")
	line.custom_minimum_size.y = 1.0
	parent.add_child(line)

## Fila con su texto a la izquierda; se ilumina mientras alguno de sus controles tiene el foco.
func _row(page: int, label_key: String) -> HBoxContainer:
	var frame := PanelContainer.new()
	frame.add_theme_stylebox_override("panel", _row_plain)
	_pages[page].add_child(frame)
	var row := HBoxContainer.new()
	row.custom_minimum_size.y = 46.0
	row.add_theme_constant_override("separation", 10)
	frame.add_child(row)
	var label := _text(19, row)
	label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	label.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_bound_labels.append([label, label_key])
	return row

func _bind_row(label_key: String) -> HBoxContainer:
	var row := _row(3, label_key)
	row.custom_minimum_size.y = 40.0
	return row

func _bind_button(row: HBoxContainer) -> Button:
	var button := Button.new()
	button.custom_minimum_size = Vector2(214, 40)
	button.clip_text = true
	button.add_theme_font_size_override("font_size", 17)
	row.add_child(button)
	return button

func _watch_focus(control: Control, frame: PanelContainer) -> void:
	control.focus_entered.connect(func() -> void:
		frame.add_theme_stylebox_override("panel", _row_lit)
		AudioManager.play_ui("hover")
	)
	control.focus_exited.connect(func() -> void: frame.add_theme_stylebox_override("panel", _row_plain))

func _place(page: int, row: HBoxContainer, control: Control) -> void:
	row.add_child(control)
	_watch_focus(control, row.get_parent() as PanelContainer)
	_order[page].append(control)

## Las opciones que empiezan por «ui.» se traducen.
func _add_stepper(page: int, label_key: String, options: Array[String], read: Callable, write: Callable) -> void:
	var stepper := ChoiceStepper.new()
	_place(page, _row(page, label_key), stepper)
	stepper.picked.connect(func(i: int) -> void:
		AudioManager.play_ui("click")
		write.call(i)
	)
	_syncers.append(func() -> void:
		var texts: Array[String] = []
		for option in options:
			texts.append(Localization.tr_key(option) if option.begins_with("ui.") else option)
		stepper.show_options(texts, int(read.call()))
	)

func _add_slider(page: int, label_key: String, min_v: float, max_v: float, step_v: float, read: Callable, write: Callable, shown: String = "%d %%", factor: float = 100.0) -> void:
	var row := _row(page, label_key)
	var slider := HSlider.new()
	slider.min_value = min_v
	slider.max_value = max_v
	slider.step = step_v
	slider.value = float(read.call())
	slider.custom_minimum_size = Vector2(254, 32)
	slider.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	var rail := UIThemeFactory._stylebox(Color("475667"), Color.TRANSPARENT, 0, 3, 0, 3)
	rail.shadow_size = 0
	var fill := rail.duplicate() as StyleBoxFlat
	fill.bg_color = Color("e0b883")
	slider.add_theme_stylebox_override("slider", rail)
	slider.add_theme_stylebox_override("grabber_area", fill)
	slider.add_theme_stylebox_override("grabber_area_highlight", fill)
	_place(page, row, slider)
	var value := _text(18, row)
	value.custom_minimum_size.x = 76.0
	value.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
	value.add_theme_color_override("font_color", TEXT_COLOR)
	var show_value := func(v: float) -> void: value.text = shown % roundi(v * factor)
	slider.value_changed.connect(show_value)
	slider.value_changed.connect(write)
	show_value.call(slider.value)
	_syncers.append(func() -> void:
		slider.set_value_no_signal(float(read.call()))
		show_value.call(slider.value)
	)

func _add_check(page: int, label_key: String, read: Callable, write: Callable) -> void:
	var row := _row(page, label_key)
	var check := CheckButton.new()
	check.button_pressed = bool(read.call())
	check.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	_place(page, row, check)
	check.toggled.connect(func(on: bool) -> void:
		AudioManager.play_ui("click")
		write.call(on)
	)
	_syncers.append(func() -> void: check.set_pressed_no_signal(bool(read.call())))

## Vecinos de foco: arriba y abajo siguen el orden de la página; a la izquierda se vuelve a la sección.
## En la tabla de teclas, arriba y abajo se quedan en la misma columna.
func _wire_focus() -> void:
	for page in _pages.size():
		var order := _order[page]
		var tab := _tabs[page]
		_first.append(order[0] as Control)
		tab.focus_neighbor_right = tab.get_path_to(order[0] as Control)
		for i in order.size():
			var control := order[i] as Control
			control.focus_neighbor_left = control.get_path_to(tab)
			control.focus_neighbor_right = control.get_path_to(control)
			var above := i - 1
			var below := i + 1
			var bind := _bind_of(control)
			if not bind.is_empty():
				var is_key: bool = bind["slot"] == InputBindings.KEY_SLOT
				var other := order[i + 1 if is_key else i - 1] as Control
				if is_key:
					control.focus_neighbor_right = control.get_path_to(other)
				else:
					control.focus_neighbor_left = control.get_path_to(other)
				above = i - 2
				below = i + 2
				if _bind_of(order[above] as Control).is_empty():
					above = i - 1 if is_key else i - 2
				if below >= order.size() or _bind_of(order[below] as Control).is_empty():
					below = i + 2 if is_key else i + 1
			elif i > 0 and not _bind_of(order[i - 1] as Control).is_empty():
				above = i - 2
			control.focus_neighbor_top = control.get_path_to(order[above] as Control if above >= 0 else tab)
			control.focus_neighbor_bottom = control.get_path_to(order[below] as Control if below < order.size() else _back_btn)

func _bind_of(control: Control) -> Dictionary:
	for bind in _binds:
		if bind["button"] == control:
			return bind
	return {}

func _draw_swatch() -> void:
	var size_px := _swatch.size
	_swatch.draw_rect(Rect2(Vector2.ZERO, size_px), Color.BLACK)
	var levels: Array[float] = [0.045, 0.10, 0.20]
	for i in levels.size():
		var grey := clampf(levels[i] * pow(GameState.brightness, 2.2), 0.0, 1.0)
		var ink := Color(grey, grey, grey * 1.08)
		var x := size_px.x * (0.25 + 0.25 * i) - 38.0
		# Dos columnas, el dintel y el travesaño.
		for bar: Rect2 in [Rect2(x + 10, 30, 9, 62), Rect2(x + 57, 30, 9, 62), Rect2(x - 4, 18, 84, 11), Rect2(x + 4, 42, 68, 7)]:
			_swatch.draw_rect(bar, ink)

# --- Asignación de controles ------------------------------------------------------------

func _start_capture(action: String, slot: String, button: Button) -> void:
	_end_capture()
	_capture = {"action": action, "slot": slot, "button": button}
	button.text = Localization.tr_key("ui.bind.press")
	_set_notice("ui.bind.cancel_hint")
	AudioManager.play_ui("click")

func _end_capture() -> void:
	if _capture.is_empty():
		return
	_capture = {}
	_refresh_binds()

func _feed_capture(event: InputEvent) -> void:
	if event is InputEventMouseMotion:
		return
	get_viewport().set_input_as_handled()
	var slot := str(_capture["slot"])
	var pad := event as InputEventJoypadButton
	var click := event as InputEventMouseButton
	if event.is_action_pressed("pause") \
			or (slot == InputBindings.KEY_SLOT and pad != null and pad.pressed and pad.button_index == JOY_BUTTON_B) \
			or (slot == InputBindings.PAD_SLOT and click != null and click.pressed) \
			or (event is InputEventKey and (event as InputEventKey).physical_keycode == KEY_ESCAPE):
		_end_capture()
		_set_notice("ui.section.auto")
		return
	var chosen := InputBindings.capture(event, slot)
	if chosen == null:
		return
	var action := str(_capture["action"])
	var clashes := InputBindings.rebind(action, chosen)
	_end_capture()
	if clashes.is_empty():
		_set_notice("ui.section.auto")
	else:
		_set_notice("ui.bind.clash", {"key": InputGlyph.name_of(chosen), "other": "ui.bind." + clashes[0]})
	AudioManager.play_ui("click")
	_apply_change()

func _refresh_binds() -> void:
	for bind in _binds:
		(bind["button"] as Button).text = InputGlyph.for_slot(str(bind["action"]), str(bind["slot"]))

# --- Navegación y textos ---------------------------------------------------------------

func _select(index: int) -> void:
	_active = index
	_end_capture()
	for i in _pages.size():
		_tabs[i].set_pressed_no_signal(i == index)
		_pages[i].visible = i == index
	_heading.text = Localization.tr_key("ui.section." + SECTIONS[index])
	_scroll.scroll_vertical = 0
	var order := _order[index]
	if _back_btn and not order.is_empty():
		_back_btn.focus_neighbor_top = _back_btn.get_path_to(order[order.size() - 1] as Control)

func _input(event: InputEvent) -> void:
	if not is_visible_in_tree():
		return
	InputGlyph.note_event(event)
	if not _capture.is_empty():
		_feed_capture(event)
		return
	var pad := event as InputEventJoypadButton
	var key := event as InputEventKey
	var turn := 0
	if (pad != null and pad.pressed and pad.button_index == JOY_BUTTON_LEFT_SHOULDER) or (key != null and key.pressed and not key.echo and key.physical_keycode in [KEY_Q, KEY_PAGEUP]):
		turn = -1
	elif (pad != null and pad.pressed and pad.button_index == JOY_BUTTON_RIGHT_SHOULDER) or (key != null and key.pressed and not key.echo and key.physical_keycode in [KEY_E, KEY_PAGEDOWN]):
		turn = 1
	if turn != 0:
		get_viewport().set_input_as_handled()
		_select(posmod(_active + turn, SECTIONS.size()))
		_first[_active].grab_focus()
		AudioManager.play_ui("click")
		return
	var back := event.is_action_pressed("pause")
	var cancel := event.is_action_pressed("ui_cancel") or (pad != null and pad.pressed and pad.button_index == JOY_BUTTON_B)
	if not back and not cancel:
		return
	get_viewport().set_input_as_handled()
	var owner_now := get_viewport().gui_get_focus_owner()
	# «B» sale primero a la lista de secciones y después del panel.
	if not back and owner_now != null and _order[_active].has(owner_now):
		_tabs[_active].grab_focus()
	else:
		_back_btn.pressed.emit()

func focus_first() -> void:
	_sync()
	_tabs[_active].grab_focus()

func _apply_change() -> void:
	EventBus.settings_changed.emit()
	_sync()

## Pone cada control al día: elegir una calidad cambia varios a la vez.
func _sync() -> void:
	for syncer in _syncers:
		syncer.call()
	_refresh_binds()
	_difficulty_note.text = Localization.tr_key("ui.challenge.%d" % GameState.difficulty)
	_swatch.queue_redraw()
	var size_px: int = Tuning.SUBTITLE_PX[GameState.subtitle_size]
	_sample.add_theme_font_size_override("font_size", size_px)
	_sample.add_theme_constant_override("outline_size", 6 if GameState.subtitle_bg == 0 else 0)
	_sample_box.add_theme_stylebox_override("panel", UIThemeFactory.subtitle_box(GameState.subtitle_bg))

func _set_notice(key: String, args: Dictionary = {}) -> void:
	_notice_key = key
	_notice_args = args
	_draw_notice()

func _draw_notice() -> void:
	if _notice == null:
		return
	var args := _notice_args.duplicate()
	if args.has("other"):
		args["other"] = Localization.tr_key(str(args["other"]))
	_notice.text = Localization.tr_key(_notice_key, args)
	_notice.modulate = Color("bdc7cc") if _notice_key == "ui.section.auto" else TEXT_COLOR

func _refresh_labels() -> void:
	for i in _tabs.size():
		_tabs[i].text = Localization.tr_key("ui.section." + SECTIONS[i])
	_heading.text = Localization.tr_key("ui.section." + SECTIONS[_active])
	_title_lbl.text = Localization.tr_key("ui.settings.title")
	_back_btn.text = Localization.tr_key("ui.settings.back")
	_restore_btn.text = Localization.tr_key("ui.bind.restore")
	for entry in _bound_labels:
		(entry[0] as Label).text = Localization.tr_key(str(entry[1]))
	_draw_notice()
	_sync()
