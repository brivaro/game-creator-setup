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
var _hint_fade: Tween
var _sub_fade: Tween
var _hint: Label
var _hint_left: float = 0.0
var _subs: PanelContainer
var _sub_label: RichTextLabel
var _queue := VoiceQueue.new()
var _card: Control
var _card_num: Label
var _card_title: Label
var _toast: Label
var _vignette: ColorRect
var _scope: ColorRect
var _threat: float = 0.0
var _note: NoteReader
var _diary: DiaryView
var _inspection: Control
var _objects_pending: bool = false
var _finale: Control
var _last_action: String = ""
## Aviso en pantalla y su acción, para volver a escribirlo si cambia la tecla.
var _hint_args: Array[String] = ["", ""]
var _shown_pad: bool = false
var _tools: Label
var _paper: Panel
var _stamp_label: Label
var _stamp_id: String = ""
var _pressed: bool = false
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
	_flash = ColorRect.new()
	_flash.color = Color(1.0, 0.98, 0.92, 0.0)
	_flash.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_flash.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	_root.add_child(_flash)
	_paper = Panel.new()
	_paper.add_theme_stylebox_override("panel", UIThemeFactory._stylebox(PAPER, Color("c9ac83"), 2, 5, 0, 0))
	_place(_paper, Control.PRESET_CENTER, Vector2(-324, -320), Vector2(648, 640))
	_paper.hide()
	_stamp_label = _label(21, HORIZONTAL_ALIGNMENT_CENTER, _paper)
	_stamp_label.add_theme_color_override("font_color", INK)
	_stamp_label.add_theme_color_override("font_shadow_color", Color.TRANSPARENT)
	_stamp_label.position = Vector2(22, 532)
	_stamp_label.size = Vector2(604, 88)
	_stamp = TextureRect.new()
	_stamp.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	_stamp.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_place(_stamp, Control.PRESET_CENTER, Vector2(-170, -216), Vector2(340, 340))
	_stamp.pivot_offset = Vector2(170, 170)
	_stamp.hide()
	_note = NoteReader.new()
	_root.add_child(_note)
	_diary = DiaryView.new()
	_root.add_child(_diary)
	_inspection = preload("res://src/ui/item_inspection.gd").new()
	_root.add_child(_inspection)
	_inspection.connect("pocket_item_closed", func() -> void:
		_objects_pending = not GameState.has_flag("objects_hint")
	)

	EventBus.prompt_changed.connect(_on_prompt)
	EventBus.settings_changed.connect(_on_settings)
	EventBus.hint_requested.connect(_on_hint)
	EventBus.vo_line_requested.connect(func(speaker: String, key: String) -> void: _queue.tell(speaker, key, _ears()))
	EventBus.vo_answer_requested.connect(func(speaker: String, key: String) -> void: _queue.answer(speaker, key, _ears()))
	EventBus.vo_flush_requested.connect(func() -> void:
		_queue.flush()
		if _hint_fade:
			_hint_fade.kill()
		if _sub_fade:
			_sub_fade.kill()
		_hint_left = 0.0
		_hint.modulate.a = 0.0
		_subs.modulate.a = 0.0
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
	EventBus.stamp_requested.connect(_prepare_stamp)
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
			await get_tree().create_timer(3.0, false).timeout
			_on_hint("ui.hint.lantern_night", "", 6.0)
		elif flag == "furin_gold":
			await get_tree().create_timer(5.0, false).timeout
			_on_hint("ui.hint.steam", "", 8.0)
		elif flag == "maze_entered":
			_on_hint("ui.hint.crouch", "crouch", 7.0)
			await get_tree().create_timer(9.0, false).timeout
			_on_hint("ui.hint.lantern_drop", "lantern_drop", 8.0)
	)

func _input(event: InputEvent) -> void:
	InputGlyph.note_event(event)
	_stamp_input(event)
	if _shown_pad != InputGlyph.using_pad:
		_write_glyphs()

## Idioma, teclas, mando o subtítulos: lo que está en pantalla se vuelve a escribir.
func _on_settings() -> void:
	_write_glyphs()
	_style_subtitles()

func _write_glyphs() -> void:
	_shown_pad = InputGlyph.using_pad
	if not _last_action.is_empty():
		_prompt.text = Localization.tr_key("ui.prompt.interact", {"key": InputGlyph.for_action("interact"), "action": Localization.tr_key(_last_action)})
	_prompt.modulate = Color(1.0, 0.95, 0.30) if GameState.high_contrast_hints else Color.WHITE
	if _hint_left > 0.0:
		_write_hint()

func _process(delta: float) -> void:
	if not _stamp_id.is_empty() and not _pressed:
		var stick := Input.get_vector("move_left", "move_right", "move_forward", "move_back")
		if stick != Vector2.ZERO:
			_move_stamp(stick * Tuning.STAMP_SPEED * delta)
	var obscured := GameState.note_open or GameState.diary_open or GameState.is_paused
	var ending := GameState.has_flag("ending")
	_dot.visible = not obscured and not _scope.visible and not ending
	_prompt.visible = not obscured and not _last_action.is_empty()
	_card.visible = not obscured and not ending
	_hint.visible = not obscured and not _scope.visible and not ending
	_subs.visible = not obscured
	_tick_subtitles(delta)
	if _objects_pending and not obscured and not _scope.visible and GameState.in_gameplay:
		if _queue.is_empty() and not _queue.is_speaking() and _hint_left <= 0.0 and _card.modulate.a <= 0.0:
			_objects_pending = false
			_on_hint("ui.hint.objects", "objects", Tuning.OBJECTS_HINT_SEC)
			GameState.set_flag("objects_hint")
	if not obscured and _hint_left > 0.0:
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
	_hint_args = [text_key, action]
	_write_hint()
	_hint_left = seconds
	_fade(_hint, 1.0, 0.4)

func _write_hint() -> void:
	_hint.text = Localization.tr_key(_hint_args[0], {"key": InputGlyph.for_action(_hint_args[1]) if not _hint_args[1].is_empty() else ""})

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
	_sub_label.add_theme_color_override("font_outline_color", Color(0.01, 0.02, 0.04, 1.0))
	_subs.add_child(_sub_label)
	_subs.modulate.a = 0.0
	_style_subtitles()

## Tamaño y fondo elegidos. Sin fondo, las letras llevan contorno.
func _style_subtitles() -> void:
	var size_px: int = Tuning.SUBTITLE_PX[GameState.subtitle_size]
	_sub_label.add_theme_font_size_override("normal_font_size", size_px)
	_sub_label.add_theme_font_size_override("bold_font_size", size_px)
	_sub_label.add_theme_constant_override("outline_size", 6 if GameState.subtitle_bg == 0 else 0)
	_subs.add_theme_stylebox_override("panel", UIThemeFactory.subtitle_box(GameState.subtitle_bg))

func _ears() -> Vector3:
	var camera := get_viewport().get_camera_3d()
	return camera.global_position if camera else Vector3.ZERO

func _tick_subtitles(delta: float) -> void:
	if GameState.is_paused or GameState.note_open or GameState.diary_open:
		return
	var was_speaking := _queue.is_speaking()
	var line := _queue.tick(delta, _ears())
	if line.is_empty():
		if was_speaking and not _queue.is_speaking():
			_fade(_subs, 0.0, 0.3)
		return
	var key := Localization.variant_of(str(line["key"]))
	var text := Localization.tr_key(key)
	_queue.speak_for(AudioManager.play_voice(key, Localization.reading_seconds(text)))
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

func _prepare_stamp(id: String) -> void:
	if not _stamp_id.is_empty() or GameState.blocks_player():
		return
	_stamp_id = id
	GameState.note_open = true
	_stamp.texture = load(StampBook.TEX % id) as Texture2D
	_stamp.rotation = -0.07
	_stamp.scale = Vector2.ONE
	_stamp.modulate = Color(1.0, 1.0, 1.0, 0.58)
	_stamp.position = _root.size * 0.5 + Vector2(-170, -216)
	_stamp.show()
	_paper.show()
	_flash.color = Color(0.02, 0.03, 0.05, 0.58)
	_stamp_label.text = "%s   ·   %s    %s" % [Localization.tr_key("ui.stamp.move"), Localization.tr_key("ui.prompt.interact", {"key": InputGlyph.for_action("interact"), "action": Localization.tr_key("ui.action.stamp")}), Localization.tr_key("ui.hint.close", {"key": InputGlyph.for_action("pause")})]
	AudioManager.play_ui("paper")

func _move_stamp(by: Vector2) -> void:
	var home := _root.size * 0.5 + Vector2(-170, -216)
	var limit := Vector2.ONE * Tuning.STAMP_TRAVEL
	_stamp.position = home + (_stamp.position + by - home).clamp(-limit, limit)

func _stamp_input(event: InputEvent) -> void:
	if _stamp_id.is_empty():
		return
	get_viewport().set_input_as_handled()
	if _pressed:
		return
	if event is InputEventMouseMotion:
		_move_stamp((event as InputEventMouseMotion).relative)
	elif event.is_action_pressed("pause") or event.is_action_pressed("diary_toggle"):
		_close_stamp()
	elif event.is_action_pressed("interact"):
		_pressed = true
		_stamp_label.text = ""
		var press := create_tween()
		press.tween_property(_stamp, "scale", Vector2.ONE * 1.16, 0.12).set_trans(Tween.TRANS_SINE)
		press.tween_property(_stamp, "scale", Vector2.ONE * 0.96, 0.085).set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_IN)
		press.tween_callback(func() -> void:
			Profile.add_stamp(_stamp_id)
			EventBus.stamp_collected.emit(_stamp_id)
		)
		press.tween_property(_stamp, "scale", Vector2.ONE, 0.21).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
		press.parallel().tween_property(_stamp, "modulate", Color("bd3026"), 0.25).from(Color("631419"))
		press.tween_interval(1.0)
		press.tween_callback(_close_stamp)

func _close_stamp() -> void:
	_stamp.hide()
	_paper.hide()
	_flash.color.a = 0.0
	_stamp_id = ""
	_pressed = false
	GameState.note_open = false

func _on_stamp(id: String) -> void:
	_stamp.modulate.a = 1.0
	AudioManager.play_ui("stamp")
	EventBus.camera_shake_requested.emit(0.12)
	_stamp_label.text = Localization.tr_key("ui.hud.stamp", {"name": Localization.tr_key("stamp." + id), "cur": Profile.stamps.size(), "total": Profile.PLACE_STAMPS.size()})

func _burst(alpha: float, seconds: float) -> void:
	_flash.color = Color(1.0, 0.98, 0.92, alpha if GameState.full_scares else alpha * 0.35)
	create_tween().tween_property(_flash, "color:a", 0.0, seconds)

# --- Final ----------------------------------------------------------------------------

func show_finale(kind: String) -> void:
	_finale = ColorRect.new()
	(_finale as ColorRect).color = Color(0.03, 0.04, 0.07, 0.0)
	_finale.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	_root.add_child(_finale)
	var column := VBoxContainer.new()
	_finale.add_child(column)
	column.anchor_left = 0.1
	column.anchor_right = 0.9
	column.anchor_top = 0.07
	column.anchor_bottom = 0.93
	column.add_theme_constant_override("separation", 14)
	var page := TextureRect.new()
	page.texture = load("res://assets/world/diary/page_9_%s.png" % kind) as Texture2D
	page.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	page.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	page.size_flags_vertical = Control.SIZE_EXPAND_FILL
	column.add_child(page)
	var title := _label(42, HORIZONTAL_ALIGNMENT_CENTER, column)
	title.add_theme_font_override("font", UIThemeFactory.display_font())
	title.text = Localization.tr_key("ui.finale.title_" + kind)
	var body := _label(19, HORIZONTAL_ALIGNMENT_CENTER, column)
	body.text = Localization.tr_key("journal.p9." + kind) + "\n\n" + Localization.tr_key("ui.finale.body", {"cur": GameState.memories.size(), "total": GameState.MEMORY_TOTAL})
	if kind != "home":
		body.text += "\n" + Localization.tr_key("ui.finale.lost", {"cur": GameState.lost_returned(), "total": GameState.LOST.size()})
		body.text += "\n" + Localization.tr_key("ui.finale.hint")
	body.text += "\n" + Localization.tr_key("ui.finale.changes")
	var tally := _label(17, HORIZONTAL_ALIGNMENT_CENTER, column)
	tally.modulate.a = 0.8
	tally.text = Localization.tr_key("ui.finale.tally", {"time": "%d:%02d" % [floori(GameState.run_seconds / 3600.0), floori(fmod(GameState.run_seconds, 3600.0) / 60.0)], "n": GameState.run_catches})
	var seal := TextureRect.new()
	seal.texture = load(StampBook.TEX % ("end_" + kind)) as Texture2D
	seal.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	page.add_child(seal)
	page.resized.connect(_fit_seal.bind(page, seal))
	_fit_seal(page, seal)
	seal.rotation = -0.16
	seal.scale = Vector2.ONE * 2.2
	seal.modulate.a = 0.0
	var press := seal.create_tween()
	press.tween_interval(3.4)
	press.tween_property(seal, "modulate:a", 1.0, 0.05)
	press.parallel().tween_property(seal, "scale", Vector2.ONE, 0.14).set_trans(Tween.TRANS_EXPO).set_ease(Tween.EASE_IN)
	press.tween_callback(func() -> void: AudioManager.play_ui("stamp"))
	var button := Button.new()
	button.text = Localization.tr_key("ui.finale.replay")
	button.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	button.custom_minimum_size = Vector2(260, 48)
	column.add_child(button)
	button.pressed.connect(func() -> void: SceneFlow.reload_world("menu"))
	_finale.modulate.a = 0.0
	var tw := _finale.create_tween().set_parallel(true)
	tw.tween_property(_finale, "modulate:a", 1.0, 2.6)
	tw.tween_property(_finale, "color:a", 0.88, 2.6)
	tw.chain().tween_callback(button.grab_focus)

func _fit_seal(page: TextureRect, seal: TextureRect) -> void:
	var paper := page.texture.get_size()
	paper *= minf(page.size.x / paper.x, page.size.y / paper.y)
	var diameter := minf(190.0, paper.y * 0.29)
	seal.size = Vector2.ONE * diameter
	seal.pivot_offset = seal.size * 0.5
	seal.position = (page.size + paper) * 0.5 - seal.size * 1.18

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

func _place(node: Control, preset: Control.LayoutPreset, origin: Vector2, size: Vector2, parent: Node = null) -> void:
	if node.get_parent() == null:
		(parent if parent else _root).add_child(node)
	node.set_anchors_preset(preset)
	node.offset_left = origin.x
	node.offset_top = origin.y
	node.offset_right = origin.x + size.x
	node.offset_bottom = origin.y + size.y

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
	var previous := _hint_fade if node == _hint else _sub_fade
	if previous:
		previous.kill()
	var fade := create_tween()
	fade.tween_property(node, "modulate:a", alpha, seconds)
	if node == _hint:
		_hint_fade = fade
	else:
		_sub_fade = fade
