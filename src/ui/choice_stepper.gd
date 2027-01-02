class_name ChoiceStepper
extends Button
## Selector «‹ valor ›» que se maneja igual con ratón, teclado y mando: izquierda y derecha cambian,
## aceptar avanza y da la vuelta, y con el ratón el borde izquierdo retrocede.

signal picked(index: int)

var index: int = 0
var _labels: Array[String] = []
var _backwards: bool = false
## El stick manda muchos avisos por empujón: cuenta uno hasta que vuelve al centro.
var _latched: bool = false

func _init() -> void:
	custom_minimum_size = Vector2(340, 44)
	clip_text = true
	add_theme_font_size_override("font_size", 19)
	pressed.connect(_on_pressed)
	gui_input.connect(_on_gui_input)

func show_options(labels: Array[String], selected: int) -> void:
	_labels = labels
	index = clampi(selected, 0, maxi(labels.size() - 1, 0))
	_draw_text()

func step(by: int, wrap_around: bool = false) -> void:
	if _labels.is_empty():
		return
	var next := posmod(index + by, _labels.size()) if wrap_around else clampi(index + by, 0, _labels.size() - 1)
	if next == index:
		return
	index = next
	_draw_text()
	picked.emit(index)

func _draw_text() -> void:
	text = "‹    %s    ›" % _labels[index] if not _labels.is_empty() else ""

func _on_pressed() -> void:
	step(-1 if _backwards else 1, true)
	_backwards = false

func _on_gui_input(event: InputEvent) -> void:
	if event is InputEventMouseButton:
		var click := event as InputEventMouseButton
		if click.button_index == MOUSE_BUTTON_LEFT and click.pressed:
			_backwards = click.position.x < size.x * 0.28
		return
	if event is InputEventJoypadMotion:
		var motion := event as InputEventJoypadMotion
		if motion.axis != JOY_AXIS_LEFT_X:
			return
		if absf(motion.axis_value) < 0.3:
			_latched = false
		elif absf(motion.axis_value) > 0.55:
			if not _latched:
				_latched = true
				step(int(signf(motion.axis_value)))
		accept_event()
		return
	if event.is_action_pressed("ui_left", true):
		step(-1)
		accept_event()
	elif event.is_action_pressed("ui_right", true):
		step(1)
		accept_event()
