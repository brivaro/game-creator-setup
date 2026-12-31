class_name MenuOverlay
extends CanvasLayer
## Menú principal: texto sobre el mundo en marcha. Al empezar se desvanece y la cámara sigue sin cortes.

signal new_game()
signal resume_game()

var _root: Control
var _column: VBoxContainer
var _subtitle: Label
var _warning: Label
var _buttons: Dictionary = {}
var _settings: SettingsPanel
var _confirming: bool = false
var _book: StampBook

func _ready() -> void:
	_root = Control.new()
	_root.theme = UIThemeFactory.create_theme()
	add_child(_root)
	_root.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	var scrim := TextureRect.new()
	var gradient := Gradient.new()
	gradient.offsets = PackedFloat32Array([0.0, 0.44, 0.68, 1.0])
	gradient.colors = PackedColorArray([Color(0.025, 0.062, 0.10, 0.85), Color(0.03, 0.07, 0.105, 0.72), Color(0.03, 0.09, 0.13, 0.40), Color(0.04, 0.10, 0.15, 0.0)])
	var ramp := GradientTexture2D.new()
	ramp.gradient = gradient
	scrim.texture = ramp
	scrim.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	_root.add_child(scrim)
	scrim.set_anchors_and_offsets_preset(Control.PRESET_LEFT_WIDE)
	scrim.offset_right = 1100.0
	scrim.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_column = VBoxContainer.new()
	_root.add_child(_column)
	_column.set_anchors_preset(Control.PRESET_CENTER_LEFT)
	_column.offset_left = 120.0
	_column.offset_right = 760.0
	_column.offset_top = -300.0
	_column.offset_bottom = 300.0
	_column.alignment = BoxContainer.ALIGNMENT_CENTER
	_column.add_theme_constant_override("separation", 6)

	var title := Label.new()
	title.text = Localization.tr_key("ui.title")
	title.add_theme_font_override("font", UIThemeFactory.display_font())
	title.add_theme_font_size_override("font_size", 92)
	_column.add_child(title)
	_subtitle = Label.new()
	_subtitle.add_theme_font_override("font", UIThemeFactory.serif_body_font())
	_subtitle.add_theme_font_size_override("font_size", 24)
	_subtitle.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_subtitle.add_theme_constant_override("line_spacing", 4)
	_column.add_child(_subtitle)
	var gap := Control.new()
	gap.custom_minimum_size = Vector2(0.0, 38.0)
	_column.add_child(gap)
	_add_button("continue", "ui.menu.continue", func() -> void: resume_game.emit())
	_add_button("play", "ui.menu.play", _on_play)
	_add_button("settings", "ui.menu.settings", _open_settings)
	_add_button("quit", "ui.menu.quit", SceneFlow.quit_game)
	_warning = Label.new()
	_warning.add_theme_font_size_override("font_size", 16)
	_warning.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_warning.custom_minimum_size = Vector2(420.0, 48.0)
	_column.add_child(_warning)

	# El cuaderno está siempre a la vista en cuanto hay algo que enseñar.
	if Profile.has_anything():
		_book = StampBook.new()
		_root.add_child(_book)
		_book.set_anchors_preset(Control.PRESET_CENTER_RIGHT)
		_book.offset_left = -StampBook.SHEET.x - 130.0
		_book.offset_right = -130.0
		_book.offset_top = -StampBook.SHEET.y * 0.5
		_book.offset_bottom = StampBook.SHEET.y * 0.5

	_settings = SettingsPanel.new()
	_settings.visible = false
	_root.add_child(_settings)
	_settings.set_anchors_and_offsets_preset(Control.PRESET_CENTER)
	_settings.closed.connect(func() -> void:
		_settings.visible = false
		_column.visible = true
		if _book:
			_book.visible = true
		(_buttons["settings"] as Button).grab_focus()
	)
	EventBus.settings_changed.connect(_refresh)
	visible = false

func open() -> void:
	visible = true
	_confirming = false
	_refresh()
	_root.modulate.a = 0.0
	create_tween().tween_property(_root, "modulate:a", 1.0, 1.8).set_delay(0.6)
	(_buttons["continue" if SaveSystem.has_save() else "play"] as Button).grab_focus()

func close() -> void:
	if not visible:
		return
	for key: String in _buttons:
		(_buttons[key] as Button).disabled = true
	var tw := create_tween()
	tw.tween_property(_root, "modulate:a", 0.0, 1.6)
	tw.tween_callback(func() -> void: visible = false)

func _input(event: InputEvent) -> void:
	if visible and _confirming and event.is_action_pressed("pause"):
		_confirming = false
		_refresh()
		get_viewport().set_input_as_handled()

func _on_play() -> void:
	# Con partida guardada pide una segunda pulsación antes de borrarla.
	if SaveSystem.has_save() and not _confirming:
		_confirming = true
		_warning.text = Localization.tr_key("ui.menu.confirm")
		return
	new_game.emit()

func _open_settings() -> void:
	_confirming = false
	_refresh()
	_column.visible = false
	if _book:
		_book.visible = false
	_settings.visible = true
	_settings.focus_first()

func _refresh() -> void:
	_subtitle.text = Localization.tr_key("ui.subtitle")
	_warning.text = Localization.tr_key("ui.menu.confirm") if _confirming else ""
	for key: String in _buttons:
		(_buttons[key] as Button).text = Localization.tr_key("ui.menu." + key)
	(_buttons["continue"] as Button).visible = SaveSystem.has_save()

func _add_button(key: String, _text_key: String, action: Callable) -> void:
	var button := Button.new()
	button.alignment = HORIZONTAL_ALIGNMENT_LEFT
	button.size_flags_horizontal = Control.SIZE_SHRINK_BEGIN
	button.custom_minimum_size = Vector2(320.0, 0.0)
	button.add_theme_font_size_override("font_size", 27)
	var clear := StyleBoxEmpty.new()
	clear.content_margin_left = 18.0
	clear.content_margin_top = 9.0
	clear.content_margin_bottom = 9.0
	var active := StyleBoxFlat.new()
	active.bg_color = Color(0.04, 0.075, 0.11, 0.42)
	active.border_width_left = 4
	active.border_color = Hud.VERMILION
	active.content_margin_left = 18.0
	active.content_margin_top = 9.0
	active.content_margin_bottom = 9.0
	button.add_theme_stylebox_override("normal", clear)
	for state: String in ["hover", "focus", "pressed"]:
		button.add_theme_stylebox_override(state, active)
	button.add_theme_color_override("font_color", Color(1.0, 0.97, 0.91, 0.98))
	button.add_theme_color_override("font_hover_color", Color.WHITE)
	button.add_theme_color_override("font_focus_color", Color.WHITE)
	button.pressed.connect(func() -> void:
		AudioManager.play_ui("click")
		action.call()
	)
	button.mouse_entered.connect(button.grab_focus)
	button.focus_entered.connect(func() -> void: AudioManager.play_ui("hover"))
	_buttons[key] = button
	_column.add_child(button)
