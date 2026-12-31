extends Control
## Mesa de examen. El visor y sus luces solo existen mientras se gira la pieza.

signal pocket_item_closed

var _pocket_item: bool = false
const MODELS: Dictionary = {
	"ui.tools.pebbles": "pebble_pile", "item.crayons": "crayons",
	"item.key_wind": "key_wind", "item.key_station": "key_station",
	"item.amulet": "amulet", "item.matches": "matches",
	"item.lantern": "lantern", "item.furin_gold": "furin_d",
	"item.ticket": "ticket", "item.whistle": "whistle", "item.coin": "coin",
}
var _pivot: Node3D
var _panel: Control

func _ready() -> void:
	set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	hide()
	set_process(false)
	EventBus.item_taken.connect(_open)

func _open(key: String) -> void:
	if not MODELS.has(key) or GameState.blocks_player() or visible:
		return
	_panel = ColorRect.new()
	(_panel as ColorRect).color = Color("061221f3")
	add_child(_panel)
	_panel.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	var center := CenterContainer.new()
	_panel.add_child(center)
	center.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	var column := VBoxContainer.new()
	column.alignment = BoxContainer.ALIGNMENT_CENTER
	center.add_child(column)
	var title := Label.new()
	title.text = Localization.tr_key(key)
	title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	title.add_theme_font_override("font", UIThemeFactory.display_font())
	title.add_theme_font_size_override("font_size", 34)
	column.add_child(title)
	_pivot = preview(column, key, Vector2i(700, 530))
	if _pivot == null:
		_panel.queue_free()
		return
	var hint := Label.new()
	hint.add_theme_font_size_override("font_size", 21)
	hint.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	hint.text = Localization.tr_key("ui.inspect.rotate") + "      " + Localization.tr_key("ui.hint.close", {"key": InputGlyph.for_action("interact")})
	column.add_child(hint)
	_pocket_item = key != "item.crayons"
	GameState.note_open = true
	show()
	set_process(true)
	modulate.a = 0.0
	create_tween().tween_property(self, "modulate:a", 1.0, 0.18)

func _process(delta: float) -> void:
	_rotate(Input.get_vector("look_left", "look_right", "look_up", "look_down") * Tuning.look_sensitivity_pad * delta)

func _rotate(by: Vector2) -> void:
	if not by.is_zero_approx():
		_pivot.rotate_y(by.x)
		_pivot.rotate_x(by.y)

func _input(event: InputEvent) -> void:
	if not visible:
		return
	if event is InputEventMouseMotion:
		_rotate((event as InputEventMouseMotion).relative * Tuning.INSPECT_MOUSE)
	elif event.is_action_pressed("interact") or event.is_action_pressed("pause") or event.is_action_pressed("diary_toggle"):
		hide()
		set_process(false)
		GameState.note_open = false
		_panel.queue_free()
		if _pocket_item:
			pocket_item_closed.emit()
		AudioManager.play_ui("paper")
	get_viewport().set_input_as_handled()

static func preview(column: Control, key: String, viewport_size: Vector2i) -> Node3D:
	var scene := load("res://assets/world/props/%s.glb" % MODELS[key]) as PackedScene
	if scene == null:
		return null
	var model := scene.instantiate() as Node3D
	WorldMaterials.apply(model)
	var display := SubViewportContainer.new()
	column.add_child(display)
	var view := SubViewport.new()
	view.size = viewport_size
	view.transparent_bg = true
	view.own_world_3d = true
	view.msaa_3d = Viewport.MSAA_2X
	display.add_child(view)
	var pivot := Node3D.new()
	view.add_child(pivot)
	pivot.add_child(model)
	var bounds := AABB()
	for part in model.find_children("*", "MeshInstance3D", true, false):
		var mesh := part as MeshInstance3D
		var box := mesh.global_transform * mesh.get_aabb()
		bounds = bounds.merge(box) if bounds.has_surface() else box
	model.position -= bounds.get_center()
	pivot.scale = Vector3.ONE * (1.42 / maxf(0.001, bounds.size.length()))
	var upright := key == "item.lantern" or key == "item.furin_gold"
	pivot.rotation = Vector3(0.12 if upright else 0.95, -0.3, -0.18)
	var camera := Camera3D.new()
	view.add_child(camera)
	camera.position.z = 3.0
	camera.fov = 36.0
	camera.make_current()
	for i in 2:
		var lamp := DirectionalLight3D.new()
		view.add_child(lamp)
		lamp.rotation = Vector3(-0.65, -0.7, 0) if i == 0 else Vector3(0.42, 2.4, 0)
		lamp.light_color = Color("ffe6be") if i == 0 else Color("dde5ff")
		lamp.light_energy = 2.0 if i == 0 else 1.1
	return pivot
