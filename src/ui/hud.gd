class_name Hud
extends CanvasLayer
## Interfaz de juego. En pantalla solo hay un punto de mira y lo que haga falta en ese momento.

const VIGNETTE: Shader = preload("res://assets/shaders/ui/threat_vignette.gdshader")
const SCOPE: Shader = preload("res://assets/shaders/ui/scope_mask.gdshader")
const INK := Color(0.16, 0.12, 0.09)
const PAPER := Color(0.965, 0.935, 0.865)
const VERMILION := Color(0.80, 0.22, 0.14)
const SPEAKER_COLORS: Dictionary = {
	"speaker.protagonist": Color(0.98, 0.95, 0.88), "speaker.mio": Color(1.0, 0.82, 0.62), "speaker.child": Color(0.72, 0.90, 1.0),
	"speaker.conductor": Color(0.55, 0.93, 0.90), "speaker.station": Color(0.80, 0.86, 0.74), "speaker.radio": Color(0.80, 0.86, 0.74), "speaker.phone": Color(0.72, 0.90, 1.0),
}

var _root: Control
var _dot: Panel
var _prompt: Label
var _hint: Label
var _hint_left: float = 0.0
var _subs: PanelContainer
var _sub_label: RichTextLabel
var _queue: Array[Dictionary] = []
var _sub_left: float = 0.0
var _card: Control
var _card_num: Label
var _card_title: Label
var _toast: Label
var _vignette: ColorRect
var _scope: ColorRect
var _threat: float = 0.0
var _note: NoteReader
var _diary: DiaryView
var _finale: Control
var _last_action: String = ""
var _tools: Label
var _stamp: TextureRect
var _flash: ColorRect

func _ready() -> void:
	_root = Control.new()
	_root.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	_root.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_root.theme = UIThemeFactory.create_theme()
	add_child(_root)
	_vignette = _full_rect(VIGNETTE)
	_scope = _full_rect(SCOPE)
	_scope.visible = false
	_build_reticle()
	_build_subtitles()
	_build_chapter_card()
	_toast = _label(17, HORIZONTAL_ALIGNMENT_RIGHT)
	_place(_toast, Control.PRESET_TOP_RIGHT, Vector2(-420.0, 34.0), Vector2(380.0, 30.0))
	_toast.modulate.a = 0.0
	_tools = _label(18, HORIZONTAL_ALIGNMENT_LEFT)
	_place(_tools, Control.PRESET_BOTTOM_LEFT, Vector2(44.0, -84.0), Vector2(420.0, 50.0))
	_tools.modulate.a = 0.0
	_stamp = TextureRect.new()
	_stamp.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	_stamp.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_place(_stamp, Control.PRESET_CENTER, Vector2(-170.0, -210.0), Vector2(340.0, 340.0))
	_stamp.pivot_offset = Vector2(170.0, 170.0)
	_stamp.modulate.a = 0.0
	_flash = ColorRect.new()
	_flash.color = Color(1.0, 0.98, 0.92, 0.0)
	_flash.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_flash.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	_root.add_child(_flash)
	_note = NoteReader.new()
	_root.add_child(_note)
	_diary = DiaryView.new()
	_root.add_child(_diary)

	EventBus.prompt_changed.connect(_on_prompt)
	EventBus.hint_requested.connect(_on_hint)
	EventBus.vo_line_requested.connect(func(speaker: String, key: String) -> void: _queue.append({"speaker": speaker, "key": key}))
	EventBus.vo_flush_requested.connect(func() -> void:
		_queue.clear()
		_sub_left = 0.0
	)
	EventBus.chapter_changed.connect(_on_chapter)
	EventBus.item_taken.connect(func(key: String) -> void: _show_toast(Localization.tr_key(key)))
	EventBus.memory_found.connect(func(_id: int) -> void: _show_toast(Localization.tr_key("ui.hud.memories", {"cur": GameState.memories.size(), "total": GameState.MEMORY_TOTAL})))
	EventBus.checkpoint_saved.connect(func() -> void: _show_toast(Localization.tr_key("ui.hud.saved")))
	EventBus.threat_changed.connect(func(level: float, _state: String) -> void: _threat = level)
	EventBus.story_event.connect(func(event: String) -> void:
		if event == "scope_on" or event == "scope_off":
			_scope.visible = event == "scope_on"
			_dot.visible = event == "scope_off"
	)
	EventBus.tools_changed.connect(_show_tools)
	EventBus.stamp_collected.connect(_on_stamp)
	EventBus.photo_mode_changed.connect(func(on: bool) -> void: visible = not on)
	EventBus.amulet_broken.connect(func() -> void:
		AudioManager.play_ui("amulet")
		_burst(0.55, 1.1)
		EventBus.vo_line_requested.emit("speaker.protagonist", "vo.amulet")
		_show_tools()
	)
	EventBus.flag_set.connect(func(flag: String) -> void:
		if flag == "whistle":
			_on_hint("ui.hint.whistle", "whistle", 8.0)
			_show_tools()
		elif flag == "amulet":
			_show_tools()
		elif flag == "studio_photo":
			_burst(0.95, 0.7)
		if flag == "has_lantern":
			_on_hint("ui.hint.lantern", "lantern_toggle", 4.0)
		elif flag == "visit_over":
			await get_tree().create_timer(3.0).timeout
			_on_hint("ui.hint.lantern_night", "", 6.0)
		elif flag == "furin_gold":
			await get_tree().create_timer(5.0).timeout
			_on_hint("ui.hint.steam", "", 8.0)
		elif flag == "maze_entered":
			_on_hint("ui.hint.crouch", "crouch", 7.0)
			await get_tree().create_timer(9.0).timeout
			_on_hint("ui.hint.lantern_drop", "lantern_drop", 8.0)
	)

func _input(event: InputEvent) -> void:
	var before := InputGlyph.using_pad
	InputGlyph.note_event(event)
	if before != InputGlyph.using_pad:
		_on_prompt(_last_action)

func _process(delta: float) -> void:
	_tick_subtitles(delta)
	if _hint_left > 0.0:
		_hint_left -= delta
		if _hint_left <= 0.0:
			_fade(_hint, 0.0, 0.5)
	(_vignette.material as ShaderMaterial).set_shader_parameter("level", lerpf(float((_vignette.material as ShaderMaterial).get_shader_parameter("level")), _threat, minf(delta * 4.0, 1.0)))

# --- Punto de mira y avisos ---------------------------------------------------------

func _build_reticle() -> void:
	_dot = Panel.new()
	var style := StyleBoxFlat.new()
	style.bg_color = Color(1.0, 1.0, 1.0, 0.75)
	style.set_corner_radius_all(4)
	_dot.add_theme_stylebox_override("panel", style)
	_dot.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_place(_dot, Control.PRESET_CENTER, Vector2(-2.5, -2.5), Vector2(5.0, 5.0))
	_prompt = _label(20, HORIZONTAL_ALIGNMENT_CENTER)
	_place(_prompt, Control.PRESET_CENTER, Vector2(-320.0, 40.0), Vector2(640.0, 34.0))
	_hint = _label(18, HORIZONTAL_ALIGNMENT_CENTER)
	_place(_hint, Control.PRESET_CENTER_BOTTOM, Vector2(-400.0, -196.0), Vector2(800.0, 30.0))
	_hint.modulate.a = 0.0

func _on_prompt(action_key: String) -> void:
	_last_action = action_key
	var active := not action_key.is_empty()
	_prompt.visible = active
	if active:
		_prompt.text = Localization.tr_key("ui.prompt.interact", {"key": InputGlyph.for_action("interact"), "action": Localization.tr_key(action_key)})
	_prompt.modulate = Color(1.0, 0.95, 0.30) if GameState.high_contrast_hints else Color.WHITE
	_dot.pivot_offset = Vector2(2.5, 2.5)
	create_tween().tween_property(_dot, "scale", Vector2.ONE * (2.0 if active else 1.0), 0.12)

func _on_hint(text_key: String, action: String, seconds: float) -> void:
	_hint.text = Localization.tr_key(text_key, {"key": InputGlyph.for_action(action) if not action.is_empty() else ""})
	_hint_left = seconds
	_fade(_hint, 1.0, 0.4)

func _show_toast(text: String) -> void:
	_toast.text = text
	var tw := create_tween()
	tw.tween_property(_toast, "modulate:a", 1.0, 0.25)
	tw.tween_interval(2.4)
	tw.tween_property(_toast, "modulate:a", 0.0, 0.7)

# --- Subtítulos ---------------------------------------------------------------------

func _build_subtitles() -> void:
	_subs = PanelContainer.new()
	_subs.theme_type_variation = &"SubtitlePanel"
	_subs.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_place(_subs, Control.PRESET_CENTER_BOTTOM, Vector2(-430.0, -140.0), Vector2(860.0, 64.0))
	_subs.grow_vertical = Control.GROW_DIRECTION_BEGIN
	_sub_label = RichTextLabel.new()
	_sub_label.bbcode_enabled = true
	_sub_label.fit_content = true
	_sub_label.scroll_active = false
	_sub_label.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_sub_label.add_theme_font_size_override("normal_font_size", 22)
	_subs.add_child(_sub_label)
	_subs.modulate.a = 0.0

func _tick_subtitles(delta: float) -> void:
	if GameState.is_paused or GameState.note_open:
		return
	if _sub_left > 0.0:
		_sub_left -= delta
		if _sub_left <= 0.0 and _queue.is_empty():
			_fade(_subs, 0.0, 0.3)
		return
	if _queue.is_empty():
		return
	var line: Dictionary = _queue.pop_front()
	var key := Localization.variant_of(str(line["key"]))
	var text := Localization.tr_key(key)
	_sub_left = AudioManager.play_voice(key, Localization.reading_seconds(text))
	if not GameState.subtitles_enabled:
		return
	var speaker := str(line["speaker"])
	var tint: Color = SPEAKER_COLORS.get(speaker, Color.WHITE)
	var prefix := "" if speaker == "speaker.protagonist" else "[b]%s[/b]   " % Localization.tr_key(speaker)
	_sub_label.text = "[center][color=#%s]%s%s[/color][/center]" % [tint.to_html(false), prefix, text]
	_fade(_subs, 1.0, 0.18)

# --- Cartela de capítulo -------------------------------------------------------------

func _build_chapter_card() -> void:
	_card = Control.new()
	_card.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_place(_card, Control.PRESET_CENTER_LEFT, Vector2(110.0, -60.0), Vector2(900.0, 130.0))
	_card_num = _label(18, HORIZONTAL_ALIGNMENT_LEFT, _card)
	_card_num.position = Vector2(4.0, 0.0)
	var rule := ColorRect.new()
	rule.color = VERMILION
	rule.position = Vector2(4.0, 34.0)
	rule.size = Vector2(56.0, 3.0)
	_card.add_child(rule)
	_card_title = _label(50, HORIZONTAL_ALIGNMENT_LEFT, _card)
	_card_title.add_theme_font_override("font", UIThemeFactory.display_font())
	_card_title.position = Vector2(0.0, 44.0)
	_card.modulate.a = 0.0

func _on_chapter(index: int, title_key: String) -> void:
	_card_num.text = str(index)
	_card_title.text = Localization.tr_key(title_key)
	var tw := create_tween()
	tw.tween_interval(0.8)
	tw.tween_property(_card, "modulate:a", 1.0, 1.1)
	tw.tween_interval(3.4)
	tw.tween_property(_card, "modulate:a", 0.0, 1.4)

# --- Herramientas, sellos y destellos ---------------------------------------------------

## Lo que llevas encima; aparece unos segundos cuando cambia.
func _show_tools() -> void:
	var parts: Array[String] = []
	if GameState.pebbles > 0:
		parts.append("%s ×%d  [%s]" % [Localization.tr_key("ui.tools.pebbles"), GameState.pebbles, InputGlyph.for_action("throw_pebble")])
	if GameState.has_flag("whistle"):
		parts.append("%s  [%s]" % [Localization.tr_key("ui.tools.whistle"), InputGlyph.for_action("whistle")])
	if GameState.has_flag("amulet") and not GameState.has_flag("amulet_used"):
		parts.append(Localization.tr_key("ui.tools.amulet"))
	_tools.text = "     ".join(parts)
	var tw := create_tween()
	tw.tween_property(_tools, "modulate:a", 1.0, 0.2)
	tw.tween_interval(4.0)
	tw.tween_property(_tools, "modulate:a", 0.0, 0.8)

func _on_stamp(id: String) -> void:
	_stamp.texture = load(StampBook.TEX % id) as Texture2D
	_stamp.rotation = randf_range(-0.14, 0.14)
	_stamp.scale = Vector2.ONE * 1.9
	_flash.color = Color(Hud.PAPER, 0.0)
	var tw := create_tween()
	tw.tween_property(_flash, "color:a", 0.86, 0.25)
	tw.tween_property(_stamp, "modulate:a", 1.0, 0.05)
	tw.parallel().tween_property(_stamp, "scale", Vector2.ONE, 0.13).set_trans(Tween.TRANS_EXPO).set_ease(Tween.EASE_IN)
	tw.tween_callback(func() -> void:
		AudioManager.play_ui("stamp")
		EventBus.camera_shake_requested.emit(0.12)
	)
	tw.tween_interval(1.5)
	tw.tween_property(_stamp, "modulate:a", 0.0, 0.5)
	tw.parallel().tween_property(_flash, "color:a", 0.0, 0.6)
	_show_toast(Localization.tr_key("ui.hud.stamp", {"name": Localization.tr_key("stamp." + id), "cur": Profile.stamps.size(), "total": Profile.PLACE_STAMPS.size()}))

func _burst(alpha: float, seconds: float) -> void:
	_flash.color = Color(1.0, 0.98, 0.92, alpha if GameState.full_scares else alpha * 0.35)
	create_tween().tween_property(_flash, "color:a", 0.0, seconds)

# --- Final ----------------------------------------------------------------------------

func show_finale(kind: String) -> void:
	_finale = ColorRect.new()
	(_finale as ColorRect).color = Color(0.03, 0.04, 0.07, 0.0)
	_finale.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	_root.add_child(_finale)
	var page := TextureRect.new()
	page.texture = load("res://assets/world/diary/page_9_%s.png" % kind) as Texture2D
	page.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	page.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	_place(page, Control.PRESET_CENTER, Vector2(-380.0, -330.0), Vector2(760.0, 430.0), _finale)
	var title := _label(42, HORIZONTAL_ALIGNMENT_CENTER, _finale)
	title.add_theme_font_override("font", UIThemeFactory.display_font())
	title.text = Localization.tr_key("ui.finale.title_" + kind)
	_place(title, Control.PRESET_CENTER, Vector2(-500.0, 122.0), Vector2(1000.0, 60.0), _finale)
	var body := _label(19, HORIZONTAL_ALIGNMENT_CENTER, _finale)
	body.text = Localization.tr_key("journal.p9." + kind) + "\n\n" + Localization.tr_key("ui.finale.body", {"cur": GameState.memories.size(), "total": GameState.MEMORY_TOTAL})
	if kind != "ask":
		body.text += "\n" + Localization.tr_key("ui.finale.hint")
	body.text += "\n" + Localization.tr_key("ui.finale.changes")
	var seal := TextureRect.new()
	seal.texture = load(StampBook.TEX % ("end_" + kind)) as Texture2D
	seal.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	_place(seal, Control.PRESET_CENTER, Vector2(300.0, -120.0), Vector2(230.0, 230.0), _finale)
	seal.pivot_offset = Vector2(115.0, 115.0)
	seal.rotation = -0.16
	seal.scale = Vector2.ONE * 2.2
	seal.modulate.a = 0.0
	var press := create_tween()
	press.tween_interval(3.4)
	press.tween_property(seal, "modulate:a", 1.0, 0.05)
	press.parallel().tween_property(seal, "scale", Vector2.ONE, 0.14).set_trans(Tween.TRANS_EXPO).set_ease(Tween.EASE_IN)
	press.tween_callback(func() -> void: AudioManager.play_ui("stamp"))
	_place(body, Control.PRESET_CENTER, Vector2(-430.0, 190.0), Vector2(860.0, 100.0), _finale)
	var button := Button.new()
	button.text = Localization.tr_key("ui.finale.replay")
	_place(button, Control.PRESET_CENTER, Vector2(-130.0, 320.0), Vector2(260.0, 48.0), _finale)
	button.pressed.connect(func() -> void: SceneFlow.reload_world("menu"))
	_finale.modulate.a = 0.0
	var tw := create_tween().set_parallel(true)
	tw.tween_property(_finale, "modulate:a", 1.0, 2.6)
	tw.tween_property(_finale, "color:a", 0.88, 2.6)
	tw.chain().tween_callback(button.grab_focus)

# --- Piezas ----------------------------------------------------------------------------

func _label(size_px: int, align: HorizontalAlignment, parent: Node = null) -> Label:
	var label := Label.new()
	label.add_theme_font_size_override("font_size", size_px)
	label.horizontal_alignment = align
	label.mouse_filter = Control.MOUSE_FILTER_IGNORE
	label.autowrap_mode = TextServer.AUTOWRAP_OFF if parent == _card and _card != null else TextServer.AUTOWRAP_WORD_SMART
	if parent:
		parent.add_child(label)
	return label

func _place(node: Control, preset: Control.LayoutPreset, offset: Vector2, size: Vector2, parent: Node = null) -> void:
	if node.get_parent() == null:
		(parent if parent else _root).add_child(node)
	node.set_anchors_preset(preset)
	node.offset_left = offset.x
	node.offset_top = offset.y
	node.offset_right = offset.x + size.x
	node.offset_bottom = offset.y + size.y

func _full_rect(shader: Shader) -> ColorRect:
	var rect := ColorRect.new()
	rect.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	rect.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var mat := ShaderMaterial.new()
	mat.shader = shader
	mat.set_shader_parameter("level", 0.0)
	rect.material = mat
	_root.add_child(rect)
	return rect

func _fade(node: CanvasItem, alpha: float, seconds: float) -> void:
	create_tween().tween_property(node, "modulate:a", alpha, seconds)
