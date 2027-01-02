class_name ItemTurner
extends RefCounted
## Giro y acercamiento de la pieza que se examina: arrastre del ratón, stick derecho y teclas de andar para girar;
## rueda, «+»/«-» y gatillos para acercar. Quieta unos segundos, gira sola.

const TURN_ACTIONS: Dictionary = {"move_left": Vector2(-1, 0), "move_right": Vector2(1, 0), "move_forward": Vector2(0, -1), "move_back": Vector2(0, 1)}

var pivot: Node3D
var camera: Camera3D
var _held: Dictionary = {}
var _trigger_in: float = 0.0
var _trigger_out: float = 0.0
var _idle: float = 0.0

## Pieza nueva: vuelve a la distancia de partida.
func watch(new_pivot: Node3D, new_camera: Camera3D) -> void:
	pivot = new_pivot
	camera = new_camera
	_idle = 0.0
	if camera:
		camera.position.z = Tuning.INSPECT_FAR

func turn(by: Vector2) -> void:
	if pivot == null or by.is_zero_approx():
		return
	_idle = 0.0
	pivot.rotate_y(by.x)
	pivot.rotate_x(by.y)

func zoom(by: float) -> void:
	if camera == null or is_zero_approx(by):
		return
	_idle = 0.0
	camera.position.z = clampf(camera.position.z - by, Tuning.INSPECT_NEAR, Tuning.INSPECT_WIDE)

## Con «drag» el ratón solo gira mientras se mantiene pulsado.
func feed(event: InputEvent, drag: bool) -> void:
	if event is InputEventMouseMotion:
		if not drag or Input.is_mouse_button_pressed(MOUSE_BUTTON_LEFT):
			turn((event as InputEventMouseMotion).relative * Tuning.INSPECT_MOUSE)
	elif event is InputEventMouseButton:
		var click := event as InputEventMouseButton
		if click.pressed and click.button_index == MOUSE_BUTTON_WHEEL_UP:
			zoom(Tuning.INSPECT_STEP)
		elif click.pressed and click.button_index == MOUSE_BUTTON_WHEEL_DOWN:
			zoom(-Tuning.INSPECT_STEP)
	elif event is InputEventJoypadMotion:
		var motion := event as InputEventJoypadMotion
		if motion.axis == JOY_AXIS_TRIGGER_LEFT:
			_trigger_out = motion.axis_value
		elif motion.axis == JOY_AXIS_TRIGGER_RIGHT:
			_trigger_in = motion.axis_value
	elif event is InputEventKey:
		var key := event as InputEventKey
		# Con la segunda y la tercera se cubren las teclas «+» y «-» del teclado español.
		if key.pressed and key.physical_keycode in [KEY_EQUAL, KEY_KP_ADD, KEY_BRACKETRIGHT]:
			zoom(Tuning.INSPECT_STEP)
		elif key.pressed and key.physical_keycode in [KEY_MINUS, KEY_KP_SUBTRACT, KEY_SLASH]:
			zoom(-Tuning.INSPECT_STEP)
		for action: String in TURN_ACTIONS:
			if event.is_action(action):
				_held[action] = key.pressed

func process(delta: float) -> void:
	var by := Input.get_vector("look_left", "look_right", "look_up", "look_down") * Tuning.look_sensitivity_pad * delta
	for action: String in TURN_ACTIONS:
		if bool(_held.get(action, false)):
			by += (TURN_ACTIONS[action] as Vector2) * Tuning.INSPECT_KEY_SPEED * delta
	turn(by)
	zoom((_trigger_in - _trigger_out) * Tuning.INSPECT_ZOOM_SPEED * delta)
	_idle += delta
	if pivot and _idle > Tuning.INSPECT_IDLE_SEC:
		pivot.rotate_y(Tuning.INSPECT_IDLE_SPIN * delta)
