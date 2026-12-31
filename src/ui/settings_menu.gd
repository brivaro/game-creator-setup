class_name SettingsPanel
extends PanelContainer
## Panel de ajustes: idioma, dificultad, volúmenes, controles y accesibilidad.

signal closed

const SECTIONS: Array[String] = ["game", "video", "audio", "input", "access"]
var _tabs: Array[Button] = []
var _pages: Array[VBoxContainer] = []
var _first: Array[Control] = []
var _scroll: ScrollContainer
var _heading: Label
var _active: int = 0
var _difficulty_note: Label
var _built: bool = false
var _title_lbl: Label
var _back_btn: Button
var _bound_labels: Array[Array] = []
var _bound_checks: Array[Array] = []
var _bound_choices: Array[Array] = []

func _ready() -> void:
	if not _built:
		_build_ui()
	_refresh_labels()

func _build_ui() -> void:
	_built = true
	custom_minimum_size = Vector2(1110, 690)
	var panel := UIThemeFactory._stylebox(Color("101d2bf9"), Color("d4bd9270"), 1, 8, 40, 30)
	panel.border_width_top = 3
	add_theme_stylebox_override("panel", panel)
	var frame := VBoxContainer.new()
	frame.add_theme_constant_override("separation", 20)
	add_child(frame)
	var header := HBoxContainer.new()
	frame.add_child(header)
	_title_lbl = Label.new()
	_title_lbl.add_theme_font_override("font", UIThemeFactory.display_font())
	_title_lbl.add_theme_font_size_override("font_size", 40)
	_title_lbl.size_flags_horizontal = SIZE_EXPAND_FILL
	header.add_child(_title_lbl)
	var signature := Label.new()
	signature.text = Localization.tr_key("ui.title")
	signature.add_theme_font_override("font", UIThemeFactory.serif_body_font())
	signature.add_theme_font_size_override("font_size", 23)
	signature.modulate = Color("e2be8b")
	header.add_child(signature)
	_separator(frame)
	var body := HBoxContainer.new()
	body.size_flags_vertical = SIZE_EXPAND_FILL
	body.add_theme_constant_override("separation", 32)
	frame.add_child(body)
	var navigation := VBoxContainer.new()
	navigation.custom_minimum_size.x = 248.0
	navigation.add_theme_constant_override("separation", 9)
	body.add_child(navigation)
	var divider := ColorRect.new()
	divider.color = Color("dac49b40")
	divider.custom_minimum_size.x = 1.0
	body.add_child(divider)
	var content := VBoxContainer.new()
	content.size_flags_horizontal = SIZE_EXPAND_FILL
	content.add_theme_constant_override("separation", 18)
	body.add_child(content)
	_heading = Label.new()
	_heading.add_theme_font_override("font", UIThemeFactory.display_font())
	_heading.add_theme_font_size_override("font_size", 30)
	_heading.add_theme_color_override("font_color", Color("f5cd91"))
	content.add_child(_heading)
	_scroll = ScrollContainer.new()
	_scroll.size_flags_vertical = SIZE_EXPAND_FILL
	_scroll.follow_focus = true
	_scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	content.add_child(_scroll)
	var inset := MarginContainer.new()
	inset.size_flags_horizontal = SIZE_EXPAND_FILL
	inset.add_theme_constant_override("margin_right", 40)
	inset.add_theme_constant_override("margin_left", 4)
	inset.add_theme_constant_override("margin_top", 6)
	inset.add_theme_constant_override("margin_bottom", 8)
	_scroll.add_child(inset)
	for index in SECTIONS.size():
		var tab := Button.new()
		tab.alignment = HORIZONTAL_ALIGNMENT_LEFT
		tab.custom_minimum_size.y = 56.0
		tab.toggle_mode = true
		tab.add_theme_font_size_override("font_size", 21)
		var base := UIThemeFactory._stylebox(Color.TRANSPARENT, Color.TRANSPARENT, 0, 3, 18, 8)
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
		navigation.add_child(tab)
		var page := VBoxContainer.new()
		page.add_theme_constant_override("separation", 16)
		inset.add_child(page)
		_pages.append(page)
	var vb := _pages[0]
	var codes := Localization.locales()
	var names: Array[String] = []
	for code: String in codes:
		names.append(str(Localization.NAMES[code]))
	_add_choice(vb, "ui.settings.language", names, codes.find(Localization.current_locale), func(i: int) -> void:
		Localization.set_locale(str(codes[i]))
		_refresh_labels()
	)
	_add_choice(vb, "ui.settings.difficulty", ["ui.difficulty.gentle", "ui.difficulty.normal", "ui.difficulty.last_train"], GameState.difficulty, func(i: int) -> void:
		GameState.difficulty = i
		_refresh_difficulty()
		EventBus.settings_changed.emit()
	)

	_difficulty_note = Label.new()
	_difficulty_note.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_difficulty_note.modulate = Color("c2d0d5")
	_difficulty_note.add_theme_font_size_override("font_size", 19)
	_difficulty_note.add_theme_constant_override("line_spacing", 6)
	_separator(vb)
	vb.add_child(_difficulty_note)
	vb = _pages[2]
	for pair: Array in [
		["ui.settings.master", "Master"],
		["ui.settings.music", "Music"],
		["ui.settings.sfx", "SFX"],
		["ui.settings.ambience", "Ambience"],
		["ui.settings.ui", "UI"],
	]:
		var key: String = pair[0]
		var bus_name: String = pair[1]
		_add_slider(vb, key, 0.0, 1.0, 0.01, float(GameState.bus_volumes.get(bus_name, 0.85)), func(v: float) -> void:
			GameState.bus_volumes[bus_name] = v
			AudioManager.apply_bus_volumes()
			EventBus.settings_changed.emit()
		)

	vb = _pages[3]
	_add_slider(vb, "ui.settings.sensitivity", 0.3, 2.5, 0.05, GameState.mouse_sensitivity, func(v: float) -> void:
		GameState.mouse_sensitivity = v
		EventBus.settings_changed.emit()
	)
	_add_slider(_pages[4], "ui.settings.head_bob", 0.0, 1.0, 0.05, GameState.head_bob_scale, func(v: float) -> void:
		GameState.head_bob_scale = v
		EventBus.settings_changed.emit()
	)
	_add_slider(_pages[4], "ui.settings.screen_shake", 0.0, 1.0, 0.05, GameState.screen_shake_scale, func(v: float) -> void:
		GameState.screen_shake_scale = v
		EventBus.settings_changed.emit()
	)

	_add_slider(_pages[1], "ui.settings.brightness", 0.7, 1.6, 0.05, GameState.brightness, func(v: float) -> void:
		GameState.brightness = v
		EventBus.settings_changed.emit()
	)

	vb = _pages[3]
	_add_check(vb, "ui.settings.invert_y", GameState.invert_y, func(on: bool) -> void:
		GameState.invert_y = on
		EventBus.settings_changed.emit()
	)
	_add_check(vb, "ui.settings.hold_crouch", GameState.hold_crouch, func(on: bool) -> void:
		GameState.hold_crouch = on
		EventBus.settings_changed.emit()
	)
	_add_check(vb, "ui.settings.hold_lean", GameState.hold_lean, func(on: bool) -> void:
		GameState.hold_lean = on
		EventBus.settings_changed.emit()
	)
	_add_check(vb, "ui.settings.hold_sprint", GameState.hold_sprint, func(on: bool) -> void:
		GameState.hold_sprint = on
		EventBus.settings_changed.emit()
	)
	_add_check(_pages[4], "ui.settings.subtitles", GameState.subtitles_enabled, func(on: bool) -> void:
		GameState.subtitles_enabled = on
		EventBus.settings_changed.emit()
	)
	_add_check(_pages[4], "ui.settings.high_contrast", GameState.high_contrast_hints, func(on: bool) -> void:
		GameState.high_contrast_hints = on
		EventBus.settings_changed.emit()
	)
	_add_check(_pages[4], "ui.settings.diary_slowmo", GameState.diary_slowmo, func(on: bool) -> void:
		GameState.diary_slowmo = on
		EventBus.settings_changed.emit()
	)
	_add_check(_pages[4], "ui.settings.full_scares", GameState.full_scares, func(on: bool) -> void:
		GameState.full_scares = on
		EventBus.settings_changed.emit()
	)
	_add_check(_pages[1], "ui.settings.fullscreen", DisplayServer.window_get_mode() == DisplayServer.WINDOW_MODE_FULLSCREEN, func(on: bool) -> void:
		DisplayServer.window_set_mode(DisplayServer.WINDOW_MODE_FULLSCREEN if on else DisplayServer.WINDOW_MODE_WINDOWED)
		EventBus.settings_changed.emit()
	)

	_back_btn = Button.new()
	_back_btn.pressed.connect(func() -> void:
		AudioManager.play_ui("click")
		closed.emit()
	)
	_separator(frame)
	var footer := HBoxContainer.new()
	frame.add_child(footer)
	var saved := Label.new()
	saved.modulate = Color("bdc7cc")
	saved.size_flags_horizontal = SIZE_EXPAND_FILL
	_bound_labels.append([saved, "ui.section.auto"])
	footer.add_child(saved)
	_back_btn.custom_minimum_size.x = 188.0
	footer.add_child(_back_btn)
	for i in _pages.size():
		var first := _pages[i].get_child(0) as Control
		if first is HBoxContainer:
			first = first.get_child(1) as Control
		_first.append(first)
		_tabs[i].focus_neighbor_right = _tabs[i].get_path_to(first)
		for widget in _pages[i].find_children("*", "Control", true, false):
			var control := widget as Control
			if control.focus_mode != FOCUS_NONE:
				control.focus_neighbor_left = control.get_path_to(_tabs[i])
	_select(0)

func _select(index: int) -> void:
	_active = index
	for i in _pages.size():
		_tabs[i].set_pressed_no_signal(i == index)
		_pages[i].visible = i == index
	_heading.text = Localization.tr_key("ui.section." + SECTIONS[index])
	_scroll.scroll_vertical = 0

func _separator(parent: VBoxContainer) -> void:
	var line := ColorRect.new()
	line.color = Color("dac49b55")
	line.custom_minimum_size.y = 1.0
	parent.add_child(line)

func _input(event: InputEvent) -> void:
	if is_visible_in_tree() and event.is_action_pressed("pause"):
		get_viewport().set_input_as_handled()
		_back_btn.pressed.emit()

func focus_first() -> void:
	_tabs[_active].grab_focus()

func _refresh_difficulty() -> void:
	_difficulty_note.text = Localization.tr_key("ui.challenge.%d" % GameState.difficulty)

func _refresh_labels() -> void:
	_refresh_difficulty()
	for i in _tabs.size():
		_tabs[i].text = Localization.tr_key("ui.section." + SECTIONS[i])
	_select(_active)
	if _title_lbl:
		_title_lbl.text = Localization.tr_key("ui.settings.title")
	if _back_btn:
		_back_btn.text = Localization.tr_key("ui.settings.back")
	for entry in _bound_labels:
		var lbl := entry[0] as Label
		if lbl:
			lbl.text = Localization.tr_key(str(entry[1]))
	for entry in _bound_checks:
		var cb := entry[0] as CheckButton
		if cb:
			cb.text = Localization.tr_key(str(entry[1]))
	for entry in _bound_choices:
		var button := entry[0] as OptionButton
		var items := entry[1] as Array
		for i in items.size():
			button.set_item_text(i, Localization.tr_key(str(items[i])))

## Lista de opciones. Los elementos que son claves de texto se traducen.
func _add_choice(parent: VBoxContainer, label_key: String, items: Array[String], selected: int, on_pick: Callable) -> void:
	var row := HBoxContainer.new()
	row.custom_minimum_size.y = 46.0
	row.add_theme_constant_override("separation", 10)
	var lbl := Label.new()
	lbl.add_theme_font_size_override("font_size", 19)
	lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	lbl.text = Localization.tr_key(label_key)
	lbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_bound_labels.append([lbl, label_key])
	var button := OptionButton.new()
	button.custom_minimum_size = Vector2(298, 48)
	button.add_theme_font_size_override("font_size", 19)
	for item in items:
		button.add_item(Localization.tr_key(item))
	button.select(maxi(selected, 0))
	button.item_selected.connect(func(i: int) -> void:
		AudioManager.play_ui("click")
		on_pick.call(i)
	)
	_bound_choices.append([button, items])
	row.add_child(lbl)
	row.add_child(button)
	parent.add_child(row)

func _add_slider(parent: VBoxContainer, label_key: String, min_v: float, max_v: float, step_v: float, current: float, on_change: Callable) -> void:
	var row := HBoxContainer.new()
	row.custom_minimum_size.y = 46.0
	row.add_theme_constant_override("separation", 10)
	var lbl := Label.new()
	lbl.add_theme_font_size_override("font_size", 19)
	lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	lbl.text = Localization.tr_key(label_key)
	lbl.custom_minimum_size = Vector2(240, 0)
	lbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_bound_labels.append([lbl, label_key])
	var slider := HSlider.new()
	slider.min_value = min_v
	slider.max_value = max_v
	slider.step = step_v
	slider.value = current
	slider.custom_minimum_size = Vector2(248, 32)
	var rail := UIThemeFactory._stylebox(Color("475667"), Color.TRANSPARENT, 0, 3, 0, 3)
	rail.shadow_size = 0
	var fill := rail.duplicate() as StyleBoxFlat
	fill.bg_color = Color("e0b883")
	slider.add_theme_stylebox_override("slider", rail)
	slider.add_theme_stylebox_override("grabber_area", fill)
	slider.add_theme_stylebox_override("grabber_area_highlight", fill)
	slider.value_changed.connect(on_change)
	row.add_child(lbl)
	row.add_child(slider)
	var value := Label.new()
	value.custom_minimum_size.x = 78.0
	value.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
	value.add_theme_color_override("font_color", Color("f5cd91"))
	var show_value := func(v: float) -> void: value.text = "%d %%" % roundi(v * 100.0)
	slider.value_changed.connect(show_value)
	show_value.call(slider.value)
	row.add_child(value)
	parent.add_child(row)

func _add_check(parent: VBoxContainer, label_key: String, initial: bool, on_toggle: Callable) -> void:
	var cb := CheckButton.new()
	cb.custom_minimum_size.y = 42.0
	cb.add_theme_font_size_override("font_size", 19)
	cb.text = Localization.tr_key(label_key)
	cb.button_pressed = initial
	cb.toggled.connect(on_toggle)
	_bound_checks.append([cb, label_key])
	parent.add_child(cb)
