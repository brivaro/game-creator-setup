class_name InputBindings
extends RefCounted
## Reasignación de controles. Cada acción tiene un hueco de teclado y ratón y otro de mando.
## En los ajustes solo se guarda lo que cambia respecto a project.godot.
## Firmas: «k87» tecla física, «m1» botón del ratón, «b0» botón del mando, «a5+» eje del mando.

const KEY_SLOT: String = "key"
const PAD_SLOT: String = "pad"
const SLOTS: Array[String] = [KEY_SLOT, PAD_SLOT]
const ACTIONS: Array[String] = [
	"move_forward", "move_back", "move_left", "move_right", "sprint", "crouch", "lean_left", "lean_right",
	"interact", "focus_zoom", "lantern_toggle", "lantern_drop", "throw_pebble", "whistle", "diary_toggle", "objects",
]
## Abren la pausa y cancelan la captura: no se pueden asignar a otra cosa.
const RESERVED_KEYS: Array[int] = [KEY_ESCAPE, KEY_F3]
const RESERVED_BUTTONS: Array[int] = [JOY_BUTTON_START, JOY_BUTTON_GUIDE]

static var _defaults: Dictionary = {}

static func slot_of(event: InputEvent) -> String:
	if event is InputEventKey or event is InputEventMouseButton:
		return KEY_SLOT
	if event is InputEventJoypadButton or event is InputEventJoypadMotion:
		return PAD_SLOT
	return ""

static func events(action: String, slot: String) -> Array[InputEvent]:
	var found: Array[InputEvent] = []
	for event in InputMap.action_get_events(action):
		if slot_of(event) == slot:
			found.append(event)
	return found

static func signature(event: InputEvent) -> String:
	if event is InputEventKey:
		var key := event as InputEventKey
		return "k%d" % (key.physical_keycode if key.physical_keycode != KEY_NONE else key.keycode)
	if event is InputEventMouseButton:
		return "m%d" % (event as InputEventMouseButton).button_index
	if event is InputEventJoypadButton:
		return "b%d" % (event as InputEventJoypadButton).button_index
	if event is InputEventJoypadMotion:
		var motion := event as InputEventJoypadMotion
		return "a%d%s" % [motion.axis, "+" if motion.axis_value > 0.0 else "-"]
	return ""

static func from_signature(text: String) -> InputEvent:
	var kind := text.left(1)
	var number := text.substr(1).trim_suffix("+").trim_suffix("-")
	if not number.is_valid_int() or number.to_int() < 0:
		return null
	if kind == "k":
		var key := InputEventKey.new()
		key.device = -1
		key.physical_keycode = number.to_int() as Key
		return key
	if kind == "m":
		var click := InputEventMouseButton.new()
		click.device = -1
		click.button_index = number.to_int() as MouseButton
		return click
	if kind == "b":
		var button := InputEventJoypadButton.new()
		button.device = -1
		button.button_index = number.to_int() as JoyButton
		return button
	if kind == "a":
		var motion := InputEventJoypadMotion.new()
		motion.device = -1
		motion.axis = number.to_int() as JoyAxis
		motion.axis_value = 1.0 if text.ends_with("+") else -1.0
		return motion
	return null

## Lo que se puede asignar a partir de lo que acaba de pulsar el jugador; null si no vale para ese hueco.
static func capture(event: InputEvent, slot: String) -> InputEvent:
	if slot == KEY_SLOT:
		if event is InputEventKey and event.is_pressed() and not event.is_echo():
			var chosen := signature(event)
			return null if chosen.substr(1).to_int() in RESERVED_KEYS else from_signature(chosen)
		if event is InputEventMouseButton and event.is_pressed():
			return from_signature(signature(event))
	elif event is InputEventJoypadButton and event.is_pressed():
		return null if (event as InputEventJoypadButton).button_index in RESERVED_BUTTONS else from_signature(signature(event))
	elif event is InputEventJoypadMotion and absf((event as InputEventJoypadMotion).axis_value) > Tuning.BIND_AXIS:
		return from_signature(signature(event))
	return null

## Asigna y devuelve las acciones con las que chocaba: se quedan con lo que tenía esta.
static func rebind(action: String, event: InputEvent) -> Array[String]:
	_remember_defaults()
	var slot := slot_of(event)
	var wanted := signature(event)
	var old := _signatures(action, slot)
	var clashes: Array[String] = []
	for other: String in ACTIONS:
		if other == action:
			continue
		var theirs := _signatures(other, slot)
		if not theirs.has(wanted):
			continue
		theirs.erase(wanted)
		if theirs.is_empty():
			theirs = old.duplicate()
			theirs.erase(wanted)
		_replace(other, slot, theirs)
		clashes.append(other)
	_replace(action, slot, [wanted])
	return clashes

## Vuelve a lo de fábrica y aplica encima lo guardado.
static func apply(saved: Dictionary) -> void:
	_remember_defaults()
	for action: String in ACTIONS:
		var custom: Variant = saved.get(action, {})
		for slot: String in SLOTS:
			var wanted: Variant = (_defaults[action] as Dictionary)[slot]
			if custom is Dictionary and (custom as Dictionary).get(slot) is Array:
				wanted = (custom as Dictionary)[slot]
			_replace(action, slot, wanted as Array)

static func changes() -> Dictionary:
	_remember_defaults()
	var result: Dictionary = {}
	for action: String in ACTIONS:
		for slot: String in SLOTS:
			var now := _signatures(action, slot)
			if "|".join(now) != "|".join((_defaults[action] as Dictionary)[slot] as Array):
				if not result.has(action):
					result[action] = {}
				(result[action] as Dictionary)[slot] = now
	return result

static func _remember_defaults() -> void:
	if not _defaults.is_empty():
		return
	for action: String in ACTIONS:
		_defaults[action] = {KEY_SLOT: _signatures(action, KEY_SLOT), PAD_SLOT: _signatures(action, PAD_SLOT)}

static func _signatures(action: String, slot: String) -> Array:
	var found: Array = []
	for event in events(action, slot):
		found.append(signature(event))
	return found

static func _replace(action: String, slot: String, wanted: Array) -> void:
	if "|".join(_signatures(action, slot)) == "|".join(wanted):
		return
	for event in events(action, slot):
		InputMap.action_erase_event(action, event)
	for text: Variant in wanted:
		var event := from_signature(str(text))
		if event and slot_of(event) == slot:
			InputMap.action_add_event(action, event)
