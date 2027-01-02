class_name InputGlyph
extends RefCounted
## Nombre de la tecla o botón que tiene hoy una acción, según el último dispositivo usado.

static var using_pad: bool = false

const PAD_NAMES: Dictionary = {0: "A", 1: "B", 2: "X", 3: "Y", 4: "Back", 5: "Guide", 6: "Start", 7: "L3", 8: "R3", 9: "LB", 10: "RB"}
const DPAD: Dictionary = {11: "↑", 12: "↓", 13: "←", 14: "→"}
## Teclas cuyo nombre se traduce; las demás se muestran como vienen en el teclado.
const NAMED_KEYS: Dictionary = {
	KEY_SPACE: "ui.key.space", KEY_SHIFT: "ui.key.shift", KEY_ENTER: "ui.key.enter",
	KEY_BACKSPACE: "ui.key.backspace", KEY_CAPSLOCK: "ui.key.capslock",
}
const ARROWS: Dictionary = {KEY_LEFT: "←", KEY_RIGHT: "→", KEY_UP: "↑", KEY_DOWN: "↓"}
const MOUSE_KEYS: Dictionary = {1: "ui.key.mouse_left", 2: "ui.key.mouse_right", 3: "ui.key.mouse_middle", 4: "ui.key.wheel_up", 5: "ui.key.wheel_down"}

static func note_event(event: InputEvent) -> void:
	if event is InputEventJoypadButton or (event is InputEventJoypadMotion and absf((event as InputEventJoypadMotion).axis_value) > 0.5):
		using_pad = true
	elif event is InputEventKey or event is InputEventMouseButton:
		using_pad = false

static func for_action(action: String) -> String:
	return for_slot(action, InputBindings.PAD_SLOT if using_pad else InputBindings.KEY_SLOT)

static func for_slot(action: String, slot: String) -> String:
	var found := InputBindings.events(action, slot)
	return "—" if found.is_empty() else name_of(found[0])

static func name_of(event: InputEvent) -> String:
	if event is InputEventJoypadButton:
		var index := int((event as InputEventJoypadButton).button_index)
		if DPAD.has(index):
			return Localization.tr_key("ui.pad.dpad", {"dir": DPAD[index]})
		return str(PAD_NAMES.get(index, "B%d" % index))
	if event is InputEventJoypadMotion:
		var motion := event as InputEventJoypadMotion
		var axis := int(motion.axis)
		if axis == JOY_AXIS_TRIGGER_LEFT:
			return "LT"
		if axis == JOY_AXIS_TRIGGER_RIGHT:
			return "RT"
		var stick := "LS" if axis < 2 else "RS"
		if axis % 2 == 0:
			return stick + (" →" if motion.axis_value > 0.0 else " ←")
		return stick + (" ↓" if motion.axis_value > 0.0 else " ↑")
	if event is InputEventMouseButton:
		var button := int((event as InputEventMouseButton).button_index)
		if MOUSE_KEYS.has(button):
			return Localization.tr_key(str(MOUSE_KEYS[button]))
		return Localization.tr_key("ui.key.mouse_other", {"n": button})
	if event is InputEventKey:
		var key := event as InputEventKey
		var code := key.keycode
		if code == KEY_NONE:
			code = key.physical_keycode if DisplayServer.get_name() == "headless" else DisplayServer.keyboard_get_keycode_from_physical(key.physical_keycode)
		if NAMED_KEYS.has(code):
			return Localization.tr_key(str(NAMED_KEYS[code]))
		if ARROWS.has(code):
			return str(ARROWS[code])
		return OS.get_keycode_string(code)
	return "—"
