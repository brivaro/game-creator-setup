extends Control
## Mesa de examen. El visor y sus luces solo existen mientras se gira la pieza.
## Aquí están también el visor y las luces que usa el panel de objetos.

signal pocket_item_closed

const MODELS: Dictionary = {
	"ui.tools.pebbles": "pebble_pile", "item.crayons": "crayons",
	"item.key_wind": "key_wind", "item.key_station": "key_station",
	"item.amulet": "amulet", "item.matches": "matches", "item.candles": "candle_box",
	"item.lantern": "lantern", "item.furin_gold": "furin_d",
	"item.ticket": "ticket", "item.whistle": "whistle", "item.coin": "coin",
	"item.hatch_handle": "hatch_handle", "item.kokeshi": "kokeshi", "item.watch": "pocket_watch", "item.bento": "bento",
	"item.harmonica": "harmonica", "item.comb": "comb",
}
## Las que se ven de pie; las demás, desde arriba.
const UPRIGHT: Array[String] = ["item.lantern", "item.furin_gold", "item.kokeshi", "item.comb"]

var _pocket_item: bool = false
var _pivot: Node3D
var _panel: Control
var _turner := ItemTurner.new()

static func description_key(key: String) -> String:
	return "item.pebbles.desc" if key == "ui.tools.pebbles" else key + ".desc"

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
	var title := _line(column, 34, Localization.tr_key(key))
	title.add_theme_font_override("font", UIThemeFactory.display_font())
	_pivot = preview(column, key, Vector2i(700, 470))
	if _pivot == null:
		_panel.queue_free()
		return
	var about := _line(column, 20, Localization.tr_key(description_key(key)))
	about.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	about.custom_minimum_size.x = 760.0
	about.modulate = Color("d8dfe3")
	var hint := _line(column, 17, Localization.tr_key("ui.inspect.rotate") + "      " + Localization.tr_key("ui.hint.close", {"key": InputGlyph.for_action("interact")}))
	hint.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	hint.custom_minimum_size.x = 760.0
	hint.modulate = Color("93a4b0")
	_turner.watch(_pivot, _pivot.get_parent().get_node("Camera") as Camera3D)
	_pocket_item = key != "item.crayons"
	GameState.note_open = true
	show()
	set_process(true)
	modulate.a = 0.0
	create_tween().tween_property(self, "modulate:a", 1.0, 0.18)

func _line(column: VBoxContainer, size_px: int, text: String) -> Label:
	var label := Label.new()
	label.text = text
	label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	label.add_theme_font_size_override("font_size", size_px)
	column.add_child(label)
	return label

func _process(delta: float) -> void:
	_turner.process(delta)

func _input(event: InputEvent) -> void:
	if not visible:
		return
	var wheel := event is InputEventMouseButton and (event as InputEventMouseButton).button_index in [MOUSE_BUTTON_WHEEL_UP, MOUSE_BUTTON_WHEEL_DOWN]
	if not wheel and (event.is_action_pressed("interact") or event.is_action_pressed("pause") or event.is_action_pressed("diary_toggle")):
		hide()
		set_process(false)
		GameState.note_open = false
		_panel.queue_free()
		if _pocket_item:
			pocket_item_closed.emit()
		AudioManager.play_ui("paper")
	else:
		_turner.feed(event, false)
	get_viewport().set_input_as_handled()

## Visor en una columna: devuelve el eje de la pieza, o null si no hay modelo.
static func preview(column: Control, key: String, viewport_size: Vector2i) -> Node3D:
	var display := SubViewportContainer.new()
	column.add_child(display)
	var view := SubViewport.new()
	view.size = viewport_size
	display.add_child(view)
	studio(view)
	var pivot := mount(view, key)
	if pivot == null:
		display.queue_free()
	return pivot

## Cámara y luces: cálida de frente, fría de contra y un relleno suave.
static func studio(view: SubViewport) -> void:
	view.transparent_bg = true
	view.own_world_3d = true
	view.msaa_3d = Viewport.MSAA_4X
	var ambient := Environment.new()
	ambient.background_mode = Environment.BG_CLEAR_COLOR
	ambient.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	ambient.ambient_light_color = Color("8f9bb0")
	ambient.ambient_light_energy = 0.55
	var camera := Camera3D.new()
	camera.name = "Camera"
	camera.environment = ambient
	camera.fov = 36.0
	camera.position.z = Tuning.INSPECT_FAR
	view.add_child(camera)
	camera.make_current()
	for light: Array in [[Vector3(-0.65, -0.7, 0), "ffe6be", 1.9], [Vector3(0.42, 2.5, 0), "dde5ff", 1.3], [Vector3(-0.1, 1.2, 0), "ffd9a0", 0.35]]:
		var lamp := DirectionalLight3D.new()
		view.add_child(lamp)
		lamp.rotation = light[0]
		lamp.light_color = Color(str(light[1]))
		lamp.light_energy = light[2]

## Coloca la pieza centrada y a la medida del visor.
static func mount(view: SubViewport, key: String) -> Node3D:
	if not MODELS.has(key):
		return null
	var scene := load("res://assets/world/props/%s.glb" % MODELS[key]) as PackedScene
	if scene == null:
		return null
	var model := scene.instantiate() as Node3D
	WorldMaterials.apply(model)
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
	pivot.rotation = Vector3(0.12 if key in UPRIGHT else 0.95, -0.3, -0.18)
	return pivot
