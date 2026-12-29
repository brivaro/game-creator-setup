class_name SettingsPanel
extends PanelContainer
## Panel de ajustes: idioma, dificultad, volúmenes, controles y accesibilidad.

signal closed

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
	custom_minimum_size = Vector2(560, 520)
	var scroll := ScrollContainer.new()
	scroll.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	add_child(scroll)

	var vb := VBoxContainer.new()
	vb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	vb.add_theme_constant_override("separation", 10)
	scroll.add_child(vb)

	_title_lbl = Label.new()
	_title_lbl.add_theme_font_size_override("font_size", 24)
	_title_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	vb.add_child(_title_lbl)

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
		EventBus.settings_changed.emit()
	)

	# 5 Audio Bus Sliders
	for pair in [
		["ui.settings.master", "Master"],
		["ui.settings.music", "Music"],
		["ui.settings.sfx", "SFX"],
		["ui.settings.ambience", "Ambience"],
		["ui.settings.ui", "UI"],
	]:
		var key: String = pair[0]
		var bus_name: String = pair[1]
		_add_slider(vb, key, 0.0, 1.0, 0.05, float(GameState.bus_volumes.get(bus_name, 0.85)), func(v: float) -> void:
			GameState.bus_volumes[bus_name] = v
			AudioManager.apply_bus_volumes()
			EventBus.settings_changed.emit()
		)

	# Controls & Accessibility Sliders
	_add_slider(vb, "ui.settings.sensitivity", 0.3, 2.5, 0.05, GameState.mouse_sensitivity, func(v: float) -> void:
		GameState.mouse_sensitivity = v
		EventBus.settings_changed.emit()
	)
	_add_slider(vb, "ui.settings.head_bob", 0.0, 1.0, 0.05, GameState.head_bob_scale, func(v: float) -> void:
		GameState.head_bob_scale = v
		EventBus.settings_changed.emit()
	)
	_add_slider(vb, "ui.settings.screen_shake", 0.0, 1.0, 0.05, GameState.screen_shake_scale, func(v: float) -> void:
		GameState.screen_shake_scale = v
		EventBus.settings_changed.emit()
	)

	_add_slider(vb, "ui.settings.brightness", 0.7, 1.6, 0.05, GameState.brightness, func(v: float) -> void:
		GameState.brightness = v
		EventBus.settings_changed.emit()
	)

	# Toggles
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
	_add_check(vb, "ui.settings.subtitles", GameState.subtitles_enabled, func(on: bool) -> void:
		GameState.subtitles_enabled = on
		EventBus.settings_changed.emit()
	)
	_add_check(vb, "ui.settings.high_contrast", GameState.high_contrast_hints, func(on: bool) -> void:
		GameState.high_contrast_hints = on
		EventBus.settings_changed.emit()
	)
	_add_check(vb, "ui.settings.diary_slowmo", GameState.diary_slowmo, func(on: bool) -> void:
		GameState.diary_slowmo = on
		EventBus.settings_changed.emit()
	)
	_add_check(vb, "ui.settings.full_scares", GameState.full_scares, func(on: bool) -> void:
		GameState.full_scares = on
		EventBus.settings_changed.emit()
	)
	_add_check(vb, "ui.settings.fullscreen", DisplayServer.window_get_mode() == DisplayServer.WINDOW_MODE_FULLSCREEN, func(on: bool) -> void:
		DisplayServer.window_set_mode(DisplayServer.WINDOW_MODE_FULLSCREEN if on else DisplayServer.WINDOW_MODE_WINDOWED)
	)

	_back_btn = Button.new()
	_back_btn.pressed.connect(func() -> void:
		AudioManager.play_ui("click")
		closed.emit()
	)
	vb.add_child(_back_btn)

func focus_first() -> void:
	if _back_btn:
		_back_btn.grab_focus()

func _refresh_labels() -> void:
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
	var lbl := Label.new()
	lbl.text = Localization.tr_key(label_key)
	lbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_bound_labels.append([lbl, label_key])
	var button := OptionButton.new()
	button.custom_minimum_size = Vector2(230, 0)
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
	var lbl := Label.new()
	lbl.text = Localization.tr_key(label_key)
	lbl.custom_minimum_size = Vector2(240, 0)
	lbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_bound_labels.append([lbl, label_key])
	var slider := HSlider.new()
	slider.min_value = min_v
	slider.max_value = max_v
	slider.step = step_v
	slider.value = current
	slider.custom_minimum_size = Vector2(180, 24)
	slider.value_changed.connect(on_change)
	row.add_child(lbl)
	row.add_child(slider)
	parent.add_child(row)

func _add_check(parent: VBoxContainer, label_key: String, initial: bool, on_toggle: Callable) -> void:
	var cb := CheckButton.new()
	cb.text = Localization.tr_key(label_key)
	cb.button_pressed = initial
	cb.toggled.connect(on_toggle)
	_bound_checks.append([cb, label_key])
	parent.add_child(cb)
