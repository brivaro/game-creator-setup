extends PanelContainer
## Bolsillos de la partida. Se reconstruyen al abrir sin duplicar el guardado.

signal closed

const VIEWER = preload("res://src/ui/item_inspection.gd")
const FLAGS: Dictionary = {
	"ticket": "ticket", "key_wind": "key_wind", "key_station": "key_station", "coin": "coin",
	"amulet": "amulet", "furin_gold": "furin_gold", "matches": "matches", "has_lantern": "lantern", "whistle": "whistle",
}
const SPENT: Dictionary = {"amulet": "amulet_used", "furin_gold": "furin_hung", "coin": "scope_used"}
var items: Array[String] = []
var _pivot: Node3D
var _preview: VBoxContainer
var _heading: Label
var _selected: String = ""

func _ready() -> void:
	custom_minimum_size = Vector2(1080, 644)
	add_theme_stylebox_override("panel", UIThemeFactory._stylebox(Color("101d2bfc"), Color("d4bd9270"), 1, 8, 36, 28))
	for flag: String in FLAGS:
		if flag == "has_lantern" and get_tree().has_group("bait"):
			continue
		if GameState.has_flag(flag) and not (SPENT.has(flag) and GameState.has_flag(SPENT[flag])):
			items.append("item." + str(FLAGS[flag]))
	if GameState.pebbles > 0:
		items.append("ui.tools.pebbles")
	var layout := HBoxContainer.new()
	layout.add_theme_constant_override("separation", 30)
	add_child(layout)
	var list := VBoxContainer.new()
	list.custom_minimum_size.x = 354
	list.add_theme_constant_override("separation", 6)
	layout.add_child(list)
	var title := Label.new()
	title.add_theme_font_override("font", UIThemeFactory.display_font())
	title.add_theme_font_size_override("font_size", 36)
	title.text = Localization.tr_key("ui.pause.objects")
	list.add_child(title)
	var rule := ColorRect.new()
	rule.custom_minimum_size.x = 1
	rule.color = Color("d4bd9255")
	layout.add_child(rule)
	var right := VBoxContainer.new()
	right.size_flags_horizontal = SIZE_EXPAND_FILL
	right.alignment = BoxContainer.ALIGNMENT_CENTER
	layout.add_child(right)
	_heading = Label.new()
	_heading.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_heading.add_theme_color_override("font_color", Color("f5cd91"))
	_heading.add_theme_font_size_override("font_size", 26)
	_heading.text = Localization.tr_key("ui.objects.empty")
	right.add_child(_heading)
	_preview = VBoxContainer.new()
	_preview.size_flags_horizontal = SIZE_SHRINK_CENTER
	right.add_child(_preview)
	var hint := Label.new()
	hint.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	hint.add_theme_font_size_override("font_size", 18)
	hint.text = Localization.tr_key("ui.objects.rotate")
	hint.visible = not items.is_empty()
	right.add_child(hint)
	var first: Button = null
	for key: String in items:
		var button := Button.new()
		button.text = Localization.tr_key(key)
		if key == "ui.tools.pebbles":
			button.text += "  × %d" % GameState.pebbles
		button.alignment = HORIZONTAL_ALIGNMENT_LEFT
		button.custom_minimum_size.y = 40
		button.add_theme_font_size_override("font_size", 18)
		button.focus_entered.connect(_select.bind(key))
		button.pressed.connect(_select.bind(key))
		list.add_child(button)
		if first == null:
			first = button
	var space := Control.new()
	space.size_flags_vertical = SIZE_EXPAND_FILL
	list.add_child(space)
	var back := Button.new()
	back.text = Localization.tr_key("ui.settings.back")
	back.pressed.connect(_close)
	list.add_child(back)
	if first:
		first.grab_focus()
	else:
		back.grab_focus()

func _select(key: String) -> void:
	if _selected == key:
		return
	_selected = key
	for child in _preview.get_children():
		child.queue_free()
	_heading.text = Localization.tr_key(key)
	_pivot = VIEWER.preview(_preview, key, Vector2i(588, 462))
	AudioManager.play_ui("hover")

func _process(delta: float) -> void:
	_rotate(Input.get_vector("look_left", "look_right", "look_up", "look_down") * Tuning.look_sensitivity_pad * delta)

func _rotate(by: Vector2) -> void:
	if _pivot and not by.is_zero_approx():
		_pivot.rotate_y(by.x)
		_pivot.rotate_x(by.y)

func _input(event: InputEvent) -> void:
	if not is_visible_in_tree():
		return
	if event.is_action_pressed("pause") or event.is_action_pressed("ui_cancel"):
		get_viewport().set_input_as_handled()
		_close()
	elif event is InputEventMouseMotion and Input.is_mouse_button_pressed(MOUSE_BUTTON_LEFT):
		_rotate((event as InputEventMouseMotion).relative * Tuning.INSPECT_MOUSE)

func _close() -> void:
	closed.emit()
