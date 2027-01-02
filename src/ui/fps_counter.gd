class_name FpsCounter
extends CanvasLayer
## Fotogramas por segundo y milisegundos, arriba a la izquierda, si está activado en los ajustes.

const REFRESH_SEC: float = 0.25

var _label: Label
var _wait: float = 0.0

func _ready() -> void:
	layer = 40
	process_mode = Node.PROCESS_MODE_ALWAYS
	_label = Label.new()
	_label.position = Vector2(14, 10)
	_label.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_label.add_theme_font_size_override("font_size", 18)
	_label.add_theme_color_override("font_color", Color("f5cd91"))
	_label.add_theme_color_override("font_outline_color", Color(0.02, 0.03, 0.06, 0.95))
	_label.add_theme_constant_override("outline_size", 6)
	add_child(_label)
	_label.visible = false
	# En el modo foto no sale en la imagen.
	EventBus.photo_mode_changed.connect(func(on: bool) -> void: visible = not on)

func _process(delta: float) -> void:
	_label.visible = bool(GameState.graphics.get("show_fps", false))
	_wait -= delta
	if not _label.visible or _wait > 0.0:
		return
	_wait = REFRESH_SEC
	var fps := Engine.get_frames_per_second()
	_label.text = "%d FPS · %.1f ms" % [fps, 1000.0 / maxf(fps, 1.0)]
