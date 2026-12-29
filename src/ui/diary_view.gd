class_name DiaryView
extends Control
## El cuaderno abierto: lámina a la izquierda, texto a la derecha. Las láminas son vistas reales del mundo
## pasadas a acuarela, con el detalle que falta en el sitio de verdad.

const BOOK_SIZE := Vector2(1180.0, 640.0)
const PAGE_ART: String = "res://assets/world/diary/page_%d.png"

var _book: Control
var _art: TextureRect
var _title: Label
var _body: Label
var _counter: Label
var _close: Label
var _seals: Array[Panel] = []
var _page: int = 1
var _tween: Tween

func _ready() -> void:
	set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	visible = false
	var shade := ColorRect.new()
	shade.color = Color(0.02, 0.03, 0.05, 0.42)
	shade.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(shade)
	shade.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	_book = Control.new()
	add_child(_book)
	_book.set_anchors_preset(Control.PRESET_CENTER)
	_book.offset_left = -BOOK_SIZE.x * 0.5
	_book.offset_top = -BOOK_SIZE.y * 0.5
	_book.offset_right = BOOK_SIZE.x * 0.5
	_book.offset_bottom = BOOK_SIZE.y * 0.5
	_book.pivot_offset = BOOK_SIZE * 0.5
	_sheet(Rect2(0.0, 0.0, BOOK_SIZE.x * 0.5, BOOK_SIZE.y), true)
	_sheet(Rect2(BOOK_SIZE.x * 0.5, 0.0, BOOK_SIZE.x * 0.5, BOOK_SIZE.y), false)
	var spine := TextureRect.new()
	var gradient := Gradient.new()
	gradient.offsets = PackedFloat32Array([0.0, 0.5, 1.0])
	gradient.colors = PackedColorArray([Color(0.3, 0.2, 0.1, 0.0), Color(0.22, 0.14, 0.08, 0.34), Color(0.3, 0.2, 0.1, 0.0)])
	var ramp := GradientTexture2D.new()
	ramp.gradient = gradient
	spine.texture = ramp
	spine.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	spine.position = Vector2(BOOK_SIZE.x * 0.5 - 46.0, 0.0)
	spine.size = Vector2(92.0, BOOK_SIZE.y)
	_book.add_child(spine)
	_art = TextureRect.new()
	_art.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	_art.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	_art.position = Vector2(44.0, 110.0)
	_art.size = Vector2(BOOK_SIZE.x * 0.5 - 96.0, 420.0)
	_book.add_child(_art)
	var x := BOOK_SIZE.x * 0.5 + 62.0
	var width := BOOK_SIZE.x * 0.5 - 124.0
	_title = _ink(31, UIThemeFactory.display_font(), Rect2(x, 78.0, width, 84.0))
	_body = _ink(20, UIThemeFactory.serif_body_font(), Rect2(x, 176.0, width, 330.0))
	_body.add_theme_constant_override("line_spacing", 9)
	_counter = _ink(15, UIThemeFactory.body_font(), Rect2(x, 566.0, width, 24.0))
	_close = _ink(15, UIThemeFactory.body_font(), Rect2(x, 566.0, width, 24.0))
	_close.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
	for i in GameState.MEMORY_TOTAL:
		var seal := Panel.new()
		seal.position = Vector2(52.0 + float(i) * 30.0, 566.0)
		seal.size = Vector2(18.0, 18.0)
		_book.add_child(seal)
		_seals.append(seal)
	EventBus.diary_toggled.connect(_on_toggled)
	EventBus.settings_changed.connect(_refresh)
	EventBus.diary_page_unlocked.connect(func(page: int) -> void: _page = page)

func _on_toggled(open: bool) -> void:
	AudioManager.play_ui("paper")
	if _tween and _tween.is_valid():
		_tween.kill()
	_tween = create_tween().set_parallel(true).set_trans(Tween.TRANS_CUBIC).set_ease(Tween.EASE_OUT)
	if open:
		_refresh()
		visible = true
		modulate.a = 0.0
		_book.scale = Vector2.ONE * 0.94
		_book.rotation = -0.02
		_tween.tween_property(self, "modulate:a", 1.0, 0.25)
		_tween.tween_property(_book, "scale", Vector2.ONE, 0.35)
		_tween.tween_property(_book, "rotation", 0.0, 0.35)
	else:
		_tween.tween_property(self, "modulate:a", 0.0, 0.18)
		_tween.chain().tween_callback(func() -> void: visible = false)

func _input(event: InputEvent) -> void:
	if not GameState.diary_open:
		return
	if event.is_action_pressed("diary_prev") or event.is_action_pressed("lean_left") or event.is_action_pressed("move_left"):
		_turn(-1)
	elif event.is_action_pressed("diary_next") or event.is_action_pressed("lean_right") or event.is_action_pressed("move_right"):
		_turn(1)
	elif event.is_action_pressed("pause") or event.is_action_pressed("interact"):
		get_viewport().set_input_as_handled()
		GameState.diary_open = false
		Engine.time_scale = 1.0
		EventBus.diary_toggled.emit(false)

func _turn(step: int) -> void:
	var next := clampi(_page + step, 1, GameState.unlocked_pages)
	if next == _page:
		return
	_page = next
	AudioManager.play_ui("paper")
	var tw := create_tween().set_trans(Tween.TRANS_SINE)
	tw.tween_property(_book, "modulate:v", 0.72, 0.09)
	tw.tween_callback(_refresh)
	tw.tween_property(_book, "modulate:v", 1.0, 0.16)

func _refresh() -> void:
	_page = clampi(_page, 1, GameState.unlocked_pages)
	_title.text = Localization.tr_key("journal.p%d.title" % _page)
	_body.text = Localization.tr_key("journal.p%d.body" % _page, RunVariation.text_args())
	_counter.text = "‹   %s   ›" % Localization.tr_key("ui.diary.page_counter", {"cur": _page, "total": GameState.unlocked_pages})
	_close.text = Localization.tr_key("ui.hint.close", {"key": InputGlyph.for_action("diary_toggle")})
	var path := PAGE_ART % _page
	_art.texture = load(path) as Texture2D if ResourceLoader.exists(path) else null
	for i in _seals.size():
		var style := StyleBoxFlat.new()
		style.set_corner_radius_all(9)
		style.set_border_width_all(2)
		style.border_color = Hud.VERMILION
		style.bg_color = Hud.VERMILION if GameState.memories.has(i + 1) else Color.TRANSPARENT
		_seals[i].add_theme_stylebox_override("panel", style)

func _sheet(rect: Rect2, left: bool) -> void:
	var panel := Panel.new()
	var style := StyleBoxFlat.new()
	style.bg_color = Hud.PAPER if left else Hud.PAPER.darkened(0.015)
	style.corner_radius_top_left = 8 if left else 0
	style.corner_radius_bottom_left = 8 if left else 0
	style.corner_radius_top_right = 0 if left else 8
	style.corner_radius_bottom_right = 0 if left else 8
	style.shadow_color = Color(0.0, 0.0, 0.0, 0.40)
	style.shadow_size = 24
	style.shadow_offset = Vector2(0.0, 10.0)
	panel.add_theme_stylebox_override("panel", style)
	panel.position = rect.position
	panel.size = rect.size
	_book.add_child(panel)

func _ink(size_px: int, font: Font, rect: Rect2) -> Label:
	var label := Label.new()
	label.add_theme_font_override("font", font)
	label.add_theme_font_size_override("font_size", size_px)
	label.add_theme_color_override("font_color", Hud.INK)
	label.add_theme_color_override("font_shadow_color", Color.TRANSPARENT)
	label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	label.position = rect.position
	label.size = rect.size
	_book.add_child(label)
	return label
