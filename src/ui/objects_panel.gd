class_name ObjectsPanel
extends CanvasLayer
## Los bolsillos, a un botón del juego: la pieza elegida girando a la luz y las demás en pequeño.
## Lo de los cinco viajeros va en su propia fila. El juego está parado mientras tanto.
## Se reconstruye al abrir a partir de las banderas, sin duplicar el guardado.

signal closed

const VIEWER = preload("res://src/ui/item_inspection.gd")
const FLAGS: Dictionary = {
	"ticket": "ticket", "key_wind": "key_wind", "key_station": "key_station", "coin": "coin",
	"amulet": "amulet", "furin_gold": "furin_gold", "matches": "matches", "has_lantern": "lantern", "whistle": "whistle",
	"hatch_handle": "hatch_handle", "candles": "candles",
}
const SPENT: Dictionary = {"amulet": "amulet_used", "furin_gold": "furin_hung", "coin": "scope_used", "hatch_handle": "hatch_open"}
## Frases que solo se dicen dentro del depósito de objetos perdidos.
const DEPOT_LINES: Array[String] = ["vo.depot.enter", "vo.depot.counter", "vo.depot.missing"]
const TILE: float = 84.0
const ICON_PX: int = 160
const ACCENT := Color("ec7558")
const WARM := Color("f5cd91")

## Lo que llevas encima, en el orden de la tira.
var items: Array[String] = []
## Los huecos de los cinco viajeros: [clave, «missing», «held» o «returned»]. Vacío si aún no toca enseñarlos.
var lost: Array[Array] = []
var _root: Control
var _tiles: Array[Button] = []
var _keys: Array[String] = []
var _view: SubViewport
var _pivot: Node3D
var _name: Label
var _about: Label
var _close_btn: Button
var _hints: Array[Label] = []
var _turner := ItemTurner.new()
var _selected: int = -1
var _pad_shown: bool = false
var _stick_side: int = 0

static func lost_slots() -> Array[Array]:
	var slots: Array[Array] = []
	var seen := DEPOT_LINES.any(func(key: String) -> bool: return GameState.said.has(key))
	for id: String in GameState.LOST:
		var state := "missing"
		if GameState.has_flag("back_" + id):
			state = "returned"
		elif GameState.has_flag("lost_" + id):
			state = "held"
		seen = seen or state != "missing"
		slots.append(["item." + id, state])
	if not seen:
		slots.clear()
	return slots

static func carried() -> Array[String]:
	var found: Array[String] = []
	for flag: String in FLAGS:
		# El farolillo dejado en el suelo no está en el bolsillo.
		if flag == "has_lantern" and (Engine.get_main_loop() as SceneTree).has_group("bait"):
			continue
		if GameState.has_flag(flag) and not (SPENT.has(flag) and GameState.has_flag(SPENT[flag])):
			found.append("item." + str(FLAGS[flag]))
	if GameState.pebbles > 0:
		found.append("ui.tools.pebbles")
	return found

func _ready() -> void:
	layer = 25
	process_mode = Node.PROCESS_MODE_ALWAYS
	items = carried()
	lost = lost_slots()
	_build()
	var first := -1
	for i in _keys.size():
		if not _keys[i].is_empty():
			first = i
			break
	if first >= 0:
		_tiles[first].grab_focus()
		_select(first)
	else:
		_name.text = ""
		_about.text = Localization.tr_key("ui.objects.empty")
		if _tiles.is_empty():
			_close_btn.grab_focus()
		else:
			_tiles[0].grab_focus()
	_draw_hints()
	_root.modulate.a = 0.0
	create_tween().tween_property(_root, "modulate:a", 1.0, 0.16)
	AudioManager.play_ui("paper")

func _build() -> void:
	_root = Control.new()
	_root.theme = UIThemeFactory.create_theme()
	add_child(_root)
	_root.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	var shade := ColorRect.new()
	shade.color = Color(0.022, 0.045, 0.075, 0.95)
	_root.add_child(shade)
	shade.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	var margin := MarginContainer.new()
	_root.add_child(margin)
	margin.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	for side: String in ["margin_left", "margin_right"]:
		margin.add_theme_constant_override(side, 40)
	for side: String in ["margin_top", "margin_bottom"]:
		margin.add_theme_constant_override(side, 18)
	var column := VBoxContainer.new()
	column.add_theme_constant_override("separation", 8)
	margin.add_child(column)

	var header := HBoxContainer.new()
	column.add_child(header)
	var title := _label(header, 36)
	title.text = Localization.tr_key("ui.objects.title")
	title.add_theme_font_override("font", UIThemeFactory.display_font())
	title.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_close_btn = Button.new()
	_close_btn.pressed.connect(close)
	header.add_child(_close_btn)
	_rule(column)

	var table := HBoxContainer.new()
	table.size_flags_vertical = Control.SIZE_EXPAND_FILL
	table.add_theme_constant_override("separation", 28)
	column.add_child(table)
	var stage := Control.new()
	stage.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	stage.mouse_filter = Control.MOUSE_FILTER_IGNORE
	table.add_child(stage)
	stage.add_child(_glow())
	var display := SubViewportContainer.new()
	display.stretch = true
	display.mouse_filter = Control.MOUSE_FILTER_IGNORE
	stage.add_child(display)
	display.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	_view = SubViewport.new()
	_view.size = Vector2i(760, 480)
	display.add_child(_view)
	VIEWER.studio(_view)

	var card := VBoxContainer.new()
	card.custom_minimum_size.x = 400.0
	card.alignment = BoxContainer.ALIGNMENT_CENTER
	card.add_theme_constant_override("separation", 12)
	table.add_child(card)
	_name = _label(card, 32)
	_name.add_theme_font_override("font", UIThemeFactory.display_font())
	_name.add_theme_color_override("font_color", WARM)
	_name.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	var mark := ColorRect.new()
	mark.color = ACCENT
	mark.custom_minimum_size = Vector2(46, 2)
	mark.size_flags_horizontal = Control.SIZE_SHRINK_BEGIN
	card.add_child(mark)
	_about = _label(card, 20)
	_about.add_theme_font_override("font", UIThemeFactory.serif_body_font())
	_about.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_about.add_theme_constant_override("line_spacing", 5)
	var gap := Control.new()
	gap.custom_minimum_size.y = 14.0
	card.add_child(gap)
	for i in 3:
		var hint := _label(card, 15)
		hint.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		hint.modulate = Color("8fa0ac")
		_hints.append(hint)

	if not items.is_empty():
		_strip(column, "ui.objects.carried", _carried_entries())
	if not lost.is_empty():
		_strip(column, "ui.objects.lost", lost)

func _carried_entries() -> Array[Array]:
	var entries: Array[Array] = []
	for key: String in items:
		entries.append([key, "held"])
	return entries

## Una fila de piezas en pequeño. Los huecos sin pieza llevan un signo de interrogación.
func _strip(column: VBoxContainer, title_key: String, entries: Array[Array]) -> void:
	var heading := _label(column, 16)
	heading.text = Localization.tr_key(title_key)
	heading.modulate = Color("b9a88a")
	heading.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	var row := HFlowContainer.new()
	row.alignment = FlowContainer.ALIGNMENT_CENTER
	row.custom_minimum_size.y = TILE
	row.add_theme_constant_override("h_separation", 10)
	row.add_theme_constant_override("v_separation", 8)
	column.add_child(row)
	for entry: Array in entries:
		_tile(row, str(entry[0]), str(entry[1]))

func _tile(row: HFlowContainer, key: String, state: String) -> void:
	var tile := Button.new()
	tile.custom_minimum_size = Vector2(TILE, TILE)
	var plain := UIThemeFactory._stylebox(Color(0.10, 0.15, 0.22, 0.92), Color(0.84, 0.78, 0.66, 0.22), 1, 6, 0, 0)
	plain.shadow_size = 0
	var lit := plain.duplicate() as StyleBoxFlat
	lit.bg_color = Color(0.22, 0.24, 0.30, 0.98)
	lit.border_color = Color(1.0, 0.80, 0.44, 1.0)
	lit.set_border_width_all(2)
	lit.border_width_bottom = 5
	if state != "held":
		plain.bg_color = Color(0.05, 0.08, 0.12, 0.70)
	tile.add_theme_stylebox_override("normal", plain)
	for style: String in ["focus", "hover", "pressed"]:
		tile.add_theme_stylebox_override(style, lit)
	row.add_child(tile)
	var index := _tiles.size()
	_tiles.append(tile)
	_keys.append("" if state == "missing" else key)
	tile.set_meta("state", state)
	tile.focus_entered.connect(_select.bind(index))
	tile.pressed.connect(func() -> void:
		tile.grab_focus()
		_select(index)
	)
	if state == "missing":
		tile.text = "?"
		tile.add_theme_font_size_override("font_size", 30)
		tile.add_theme_color_override("font_color", Color(0.75, 0.72, 0.66, 0.5))
		return
	# La pieza de verdad, dibujada una sola vez.
	var small := SubViewport.new()
	small.size = Vector2i(ICON_PX, ICON_PX)
	tile.add_child(small)
	VIEWER.studio(small)
	var piece: Node3D = VIEWER.mount(small, key)
	if piece:
		piece.scale *= 1.3
	small.render_target_update_mode = SubViewport.UPDATE_ONCE
	var picture := TextureRect.new()
	picture.texture = small.get_texture()
	picture.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	picture.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	picture.mouse_filter = Control.MOUSE_FILTER_IGNORE
	tile.add_child(picture)
	picture.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	if state == "returned":
		picture.modulate = Color(0.55, 0.60, 0.68, 0.40)
		_badge(tile, "✓", Color("a8d5a2"))
	elif key == "ui.tools.pebbles":
		_badge(tile, "×%d" % GameState.pebbles, WARM)

func _badge(tile: Button, text: String, color: Color) -> void:
	var badge := _label(tile, 17)
	badge.text = text
	badge.add_theme_color_override("font_color", color)
	badge.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
	badge.vertical_alignment = VERTICAL_ALIGNMENT_BOTTOM
	badge.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	badge.offset_right = -6.0
	badge.offset_bottom = -4.0

func _select(index: int) -> void:
	if index == _selected or index < 0 or index >= _tiles.size():
		return
	_selected = index
	if _pivot:
		_pivot.queue_free()
		_pivot = null
	var state := str(_tiles[index].get_meta("state"))
	var key := _keys[index]
	if key.is_empty():
		_name.text = Localization.tr_key("ui.objects.missing_name")
		_about.text = Localization.tr_key("ui.objects.missing_desc")
	else:
		_name.text = Localization.tr_key(key)
		if key == "ui.tools.pebbles":
			_name.text += "  × %d" % GameState.pebbles
		_about.text = Localization.tr_key(VIEWER.description_key(key))
		if state == "returned":
			_about.text += "\n\n" + Localization.tr_key("ui.objects.returned")
		else:
			_pivot = VIEWER.mount(_view, key)
	_turner.watch(_pivot, _view.get_node("Camera") as Camera3D)
	AudioManager.play_ui("hover")

## Anterior o siguiente, dando la vuelta.
func move(by: int) -> void:
	if _tiles.is_empty():
		return
	var next := posmod(maxi(_selected, 0) + by, _tiles.size())
	_tiles[next].grab_focus()
	_select(next)

func close() -> void:
	AudioManager.play_ui("paper")
	closed.emit()

func _process(delta: float) -> void:
	_turner.process(delta)
	if _pad_shown != InputGlyph.using_pad:
		_draw_hints()

func _draw_hints() -> void:
	_pad_shown = InputGlyph.using_pad
	_close_btn.text = Localization.tr_key("ui.hint.close", {"key": InputGlyph.for_action("objects")})
	var turn_keys := ""
	for action: String in ["move_forward", "move_left", "move_back", "move_right"]:
		turn_keys += InputGlyph.for_slot(action, InputBindings.KEY_SLOT) + " "
	_hints[0].text = Localization.tr_key("ui.objects.turn_pad") if _pad_shown else Localization.tr_key("ui.objects.turn", {"keys": turn_keys.strip_edges()})
	_hints[1].text = Localization.tr_key("ui.objects.zoom", {"keys": "LT RT" if _pad_shown else "+ −"})
	_hints[2].text = Localization.tr_key("ui.objects.switch", {"keys": "LB RB" if _pad_shown else "← →"})

func _input(event: InputEvent) -> void:
	InputGlyph.note_event(event)
	var pad := event as InputEventJoypadButton
	var back := pad != null and pad.pressed and pad.button_index == JOY_BUTTON_B
	if back or event.is_action_pressed("objects") or event.is_action_pressed("pause") or event.is_action_pressed("ui_cancel"):
		get_viewport().set_input_as_handled()
		close()
		return
	if pad != null and pad.pressed and pad.button_index in [JOY_BUTTON_LEFT_SHOULDER, JOY_BUTTON_RIGHT_SHOULDER]:
		get_viewport().set_input_as_handled()
		move(-1 if pad.button_index == JOY_BUTTON_LEFT_SHOULDER else 1)
		return
	var key := event as InputEventKey
	if key != null and key.pressed and key.physical_keycode in [KEY_Q, KEY_E]:
		get_viewport().set_input_as_handled()
		move(-1 if key.physical_keycode == KEY_Q else 1)
		return
	_turner.feed(event, true)

func _label(parent: Node, size_px: int) -> Label:
	var label := Label.new()
	label.add_theme_font_size_override("font_size", size_px)
	label.mouse_filter = Control.MOUSE_FILTER_IGNORE
	parent.add_child(label)
	return label

func _rule(parent: VBoxContainer) -> void:
	var line := ColorRect.new()
	line.color = Color("d4bd9245")
	line.custom_minimum_size.y = 1.0
	parent.add_child(line)

## Mancha de luz cálida bajo la pieza.
func _glow() -> TextureRect:
	var gradient := Gradient.new()
	gradient.offsets = PackedFloat32Array([0.0, 0.45, 1.0])
	gradient.colors = PackedColorArray([Color(1.0, 0.76, 0.46, 0.22), Color(0.80, 0.55, 0.36, 0.08), Color(0.5, 0.35, 0.3, 0.0)])
	var ramp := GradientTexture2D.new()
	ramp.gradient = gradient
	ramp.fill = GradientTexture2D.FILL_RADIAL
	ramp.fill_from = Vector2(0.5, 0.5)
	ramp.fill_to = Vector2(0.5, 0.0)
	ramp.width = 512
	ramp.height = 512
	var glow := TextureRect.new()
	glow.texture = ramp
	glow.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	glow.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	glow.mouse_filter = Control.MOUSE_FILTER_IGNORE
	glow.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	return glow
