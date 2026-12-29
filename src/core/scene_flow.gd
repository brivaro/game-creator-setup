extends Node
## Telón de fundido y arranque del juego. Hay una sola escena (el mundo): el menú vive dentro de ella.

const WORLD_PATH: String = "res://src/world/main.tscn"

## Cómo debe arrancar main.tscn: "menu" o "continue".
var boot_mode: String = "menu"

var _rect: ColorRect
var _busy: bool = false

func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	var layer := CanvasLayer.new()
	layer.layer = 100
	add_child(layer)
	_rect = ColorRect.new()
	_rect.color = Color(0.015, 0.02, 0.04, 1.0)
	_rect.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_rect.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	layer.add_child(_rect)

func fade_in(seconds: float = 1.2) -> void:
	var tw := create_tween()
	tw.tween_property(_rect, "color:a", 0.0, seconds)

func fade_through(on_black: Callable, out_sec: float = 0.45, in_sec: float = 0.7, hold_sec: float = 0.15) -> void:
	if _busy:
		return
	_busy = true
	var tw := create_tween()
	tw.tween_property(_rect, "color:a", 1.0, out_sec)
	tw.tween_callback(on_black)
	tw.tween_interval(hold_sec)
	tw.tween_property(_rect, "color:a", 0.0, in_sec)
	tw.tween_callback(func() -> void: _busy = false)

func reload_world(mode: String) -> void:
	if _busy:
		return
	_busy = true
	boot_mode = mode
	get_tree().paused = false
	Engine.time_scale = 1.0
	var tw := create_tween()
	tw.tween_property(_rect, "color:a", 1.0, 0.45)
	await tw.finished
	_busy = false
	if mode == "menu":
		# Los objetos leen las banderas al crearse: el mundo del menú debe nacer limpio.
		GameState.reset_run()
	get_tree().change_scene_to_file(WORLD_PATH)
