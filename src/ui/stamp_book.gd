class_name StampBook
extends Control
## Cuaderno de sellos del menú: ocho lugares y cuatro finales. Lo que falta se insinúa con un hueco a lápiz.

const TEX: String = "res://assets/world/stamps/%s.png"
const SHEET := Vector2(560.0, 640.0)
const SMALL: float = 118.0
const LARGE: float = 126.0

var _sheet: Control
var _title: Label
var _count: Label
var _names: Array[Array] = []

func _ready() -> void:
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	custom_minimum_size = SHEET
	size = SHEET
	_sheet = Control.new()
	_sheet.size = SHEET
	_sheet.pivot_offset = SHEET * 0.5
	_sheet.rotation = 0.035
	add_child(_sheet)
	# Dos hojas debajo dan grosor al cuaderno.
	for i in 3:
		var page := Panel.new()
		var style := StyleBoxFlat.new()
		style.bg_color = Hud.PAPER.darkened(0.05 * float(2 - i))
		style.set_corner_radius_all(5)
		style.shadow_color = Color(0.0, 0.05, 0.1, 0.34 if i == 0 else 0.0)
		style.shadow_size = 24
		style.shadow_offset = Vector2(0.0, 12.0)
		page.add_theme_stylebox_override("panel", style)
		page.size = SHEET
		page.position = Vector2(float(2 - i) * 4.0, float(2 - i) * 5.0)
		page.mouse_filter = Control.MOUSE_FILTER_IGNORE
		_sheet.add_child(page)
	_title = _ink(27, UIThemeFactory.display_font(), Rect2(48.0, 30.0, 360.0, 40.0), HORIZONTAL_ALIGNMENT_LEFT)
	_count = _ink(16, UIThemeFactory.body_font(), Rect2(392.0, 38.0, 120.0, 26.0), HORIZONTAL_ALIGNMENT_RIGHT)
	for i in Profile.PLACE_STAMPS.size():
		var id := Profile.PLACE_STAMPS[i]
		_slot(id, "stamp." + id, Vector2(40.0 + float(i % 4) * 122.0, 84.0 + floorf(float(i) / 4.0) * 148.0), SMALL, Profile.stamps.has(id), float((i * 37) % 11 - 5) * 0.022)
	var rule := ColorRect.new()
	rule.color = Color(Hud.INK, 0.25)
	rule.position = Vector2(48.0, 392.0)
	rule.size = Vector2(SHEET.x - 96.0, 1.0)
	_sheet.add_child(rule)
	for i in Profile.ENDING_STAMPS.size():
		var id := Profile.ENDING_STAMPS[i]
		var seen := Profile.endings.has(id)
		_slot("end_" + id, "ui.finale.title_" + id if seen else "stamp.unseen", Vector2(28.0 + float(i) * 127.0, 420.0), LARGE, seen, [-0.09, 0.05, -0.04, 0.08][i])
	EventBus.settings_changed.connect(refresh)
	refresh()

func refresh() -> void:
	_title.text = Localization.tr_key("ui.stamps.title")
	_count.text = "%d / %d" % [Profile.stamps.size() + Profile.endings.size(), Profile.PLACE_STAMPS.size() + Profile.ENDING_STAMPS.size()]
	for entry in _names:
		(entry[0] as Label).text = Localization.tr_key(str(entry[1]))

func _slot(id: String, name_key: String, pos: Vector2, side: float, owned: bool, tilt: float) -> void:
	if owned:
		var stamp := TextureRect.new()
		stamp.texture = load(TEX % id) as Texture2D
		stamp.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		stamp.position = pos
		stamp.size = Vector2.ONE * side
		stamp.pivot_offset = stamp.size * 0.5
		stamp.rotation = tilt
		stamp.mouse_filter = Control.MOUSE_FILTER_IGNORE
		_sheet.add_child(stamp)
	else:
		var hole := Panel.new()
		var style := StyleBoxFlat.new()
		style.bg_color = Color.TRANSPARENT
		style.set_border_width_all(1)
		style.border_color = Color(Hud.INK, 0.22)
		style.set_corner_radius_all(int(side * 0.5))
		hole.add_theme_stylebox_override("panel", style)
		hole.position = pos + Vector2.ONE * side * 0.08
		hole.size = Vector2.ONE * side * 0.84
		hole.mouse_filter = Control.MOUSE_FILTER_IGNORE
		_sheet.add_child(hole)
	var label := _ink(13 if side < LARGE else 15, UIThemeFactory.serif_body_font(), Rect2(pos.x - 6.0, pos.y + side + 2.0, side + 12.0, 40.0), HORIZONTAL_ALIGNMENT_CENTER)
	label.modulate.a = 0.9 if owned else 0.45
	_names.append([label, name_key])

func _ink(font_size: int, font: Font, rect: Rect2, align: HorizontalAlignment) -> Label:
	var label := Label.new()
	label.add_theme_font_override("font", font)
	label.add_theme_font_size_override("font_size", font_size)
	label.add_theme_color_override("font_color", Hud.INK)
	label.add_theme_color_override("font_shadow_color", Color.TRANSPARENT)
	label.position = rect.position
	label.size = rect.size
	label.horizontal_alignment = align
	label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	label.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_sheet.add_child(label)
	return label
