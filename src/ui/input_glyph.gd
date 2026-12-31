class_name InputGlyph
extends RefCounted
## Nombre de la tecla o botón de una acción según el último dispositivo usado.

static var using_pad: bool = false

const PAD_NAMES: Dictionary = {0: "A", 1: "B", 2: "X", 3: "Y", 4: "Back", 6: "Start", 7: "L3", 8: "R3", 9: "LB", 10: "RB", 11: "↑", 12: "↓", 13: "←", 14: "→"}

static func note_event(event: InputEvent) -> void:
	if event is InputEventJoypadButton or (event is InputEventJoypadMotion and absf((event as InputEventJoypadMotion).axis_value) > 0.5):
		using_pad = true
	elif event is InputEventKey or event is InputEventMouseButton:
		using_pad = false

static func for_action(action: String) -> String:
	for event in InputMap.action_get_events(action):
		if using_pad:
			if event is InputEventJoypadButton:
				return str(PAD_NAMES.get((event as InputEventJoypadButton).button_index, "?"))
			if event is InputEventJoypadMotion:
				return "LT" if (event as InputEventJoypadMotion).axis == JOY_AXIS_TRIGGER_LEFT else "RT"
		elif event is InputEventKey:
			var key := event as InputEventKey
			var code := key.keycode
			if code == KEY_NONE:
				code = key.physical_keycode if DisplayServer.get_name() == "headless" else DisplayServer.keyboard_get_keycode_from_physical(key.physical_keycode)
			return OS.get_keycode_string(code)
		elif event is InputEventMouseButton:
			return "Clic" if Localization.current_locale == "es" else "Click"
	return ""
