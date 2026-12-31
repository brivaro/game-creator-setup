class_name NoteReader
extends Control
## Hoja a pantalla para leer cartas, avisos y papeles.

var _title: Label
var _body: Label
var _close: Label
var _key: String = ""
var _opened_at: int = 0

func _ready() -> void:
	set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	visible = false
	var shade := ColorRect.new()
	shade.color = Color(0.02, 0.03, 0.05, 0.55)
	shade.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(shade)
	shade.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	var sheet := PanelContainer.new()
	var style := StyleBoxFlat.new()
	style.bg_color = Hud.PAPER
	style.set_corner_radius_all(3)
	style.content_margin_left = 64.0
	style.content_margin_right = 64.0
	style.content_margin_top = 42.0
	style.content_margin_bottom = 44.0
	style.shadow_color = Color(0.0, 0.0, 0.0, 0.45)
	style.shadow_size = 26
	style.shadow_offset = Vector2(0.0, 10.0)
	sheet.add_theme_stylebox_override("panel", style)
	var center := CenterContainer.new()
	add_child(center)
	center.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	center.add_child(sheet)
	sheet.custom_minimum_size = Vector2(800.0, 0.0)
	var column := VBoxContainer.new()
	column.add_theme_constant_override("separation", 20)
	sheet.add_child(column)
	_title = _ink_label(32, UIThemeFactory.display_font())
	column.add_child(_title)
	var rule := ColorRect.new()
	rule.color = Hud.VERMILION
	rule.custom_minimum_size = Vector2(44.0, 2.0)
	rule.size_flags_horizontal = Control.SIZE_SHRINK_BEGIN
	column.add_child(rule)
	_body = _ink_label(22, UIThemeFactory.serif_body_font())
	_body.add_theme_constant_override("line_spacing", 6)
	column.add_child(_body)
	_close = _ink_label(18, UIThemeFactory.body_font())
	_close.modulate.a = 0.6
	_close.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
	column.add_child(_close)
	EventBus.note_opened.connect(open)
	EventBus.settings_changed.connect(_refresh)

func open(note_key: String) -> void:
	while GameState.note_open or GameState.diary_open:
		await get_tree().process_frame
	_key = note_key
	_opened_at = Time.get_ticks_msec()
	GameState.note_open = true
	EventBus.prompt_changed.emit("")
	_refresh()
	visible = true
	modulate.a = 0.0
	create_tween().tween_property(self, "modulate:a", 1.0, 0.25)

func _refresh() -> void:
	if _key.is_empty():
		return
	_title.text = Localization.tr_key(_key + ".title")
	_body.text = Localization.tr_key(Localization.variant_of(_key + ".body"), RunVariation.text_args())
	_close.text = Localization.tr_key("ui.hint.close", {"key": InputGlyph.for_action("interact")})

func _input(event: InputEvent) -> void:
	# El margen evita que el mismo clic que abre la nota la cierre.
	if not visible or Time.get_ticks_msec() - _opened_at < 350:
		return
	if event.is_action_pressed("interact") or event.is_action_pressed("pause") or event.is_action_pressed("diary_toggle"):
		get_viewport().set_input_as_handled()
		visible = false
		GameState.note_open = false
		AudioManager.play_ui("paper")
		if _key == "note.letter":
			GameState.set_flag("read_letter")

func _ink_label(size_px: int, font: Font) -> Label:
	var label := Label.new()
	label.add_theme_font_override("font", font)
	label.add_theme_font_size_override("font_size", size_px)
	label.add_theme_color_override("font_color", Hud.INK)
	label.add_theme_color_override("font_shadow_color", Color.TRANSPARENT)
	label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	return label
