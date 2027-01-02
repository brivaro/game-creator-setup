extends Node
## Guardado versionado en JSON: partida (user://save_v2.json) y ajustes (user://settings_v1.json).
## La partida se escribe en un fichero temporal y se renombra, para no perderla si el juego se cierra a mitad.

const SAVE_PATH: String = "user://save_v2.json"
const SETTINGS_PATH: String = "user://settings_v1.json"
const SAVE_VERSION: int = 2
const SETTINGS_VERSION: int = 1

func _ready() -> void:
	load_settings()
	EventBus.settings_changed.connect(save_settings)

func has_save() -> bool:
	return FileAccess.file_exists(SAVE_PATH)

func save_game() -> void:
	var tmp_path: String = SAVE_PATH + ".tmp"
	var file: FileAccess = FileAccess.open(tmp_path, FileAccess.WRITE)
	if file == null:
		push_warning("Could not write save file: %s" % SAVE_PATH)
		return
	file.store_string(JSON.stringify(GameState.to_save_dict(), "\t"))
	file.flush()
	var error := file.get_error()
	file.close()
	if error == OK:
		error = DirAccess.rename_absolute(tmp_path, SAVE_PATH)
	if error != OK:
		push_warning("No se pudo actualizar la partida: %s" % error_string(error))
		return
	EventBus.checkpoint_saved.emit()

func load_game() -> bool:
	if not has_save():
		return false
	var file: FileAccess = FileAccess.open(SAVE_PATH, FileAccess.READ)
	if file == null:
		return false
	var parsed: Variant = JSON.parse_string(file.get_as_text())
	file.close()
	if not (parsed is Dictionary):
		return false
	var dict: Dictionary = parsed as Dictionary
	if int(dict.get("save_version", 0)) != SAVE_VERSION:
		return false
	GameState.apply_save_dict(dict)
	return true

func delete_save() -> void:
	if has_save():
		DirAccess.remove_absolute(ProjectSettings.globalize_path(SAVE_PATH))

func save_settings() -> void:
	var data: Dictionary = {
		"save_version": SETTINGS_VERSION,
		"locale": Localization.current_locale,
		"mouse_sensitivity": GameState.mouse_sensitivity,
		"head_bob_scale": GameState.head_bob_scale,
		"screen_shake_scale": GameState.screen_shake_scale,
		"brightness": GameState.brightness,
		"invert_y": GameState.invert_y,
		"hold_crouch": GameState.hold_crouch,
		"hold_lean": GameState.hold_lean,
		"hold_sprint": GameState.hold_sprint,
		"subtitles_enabled": GameState.subtitles_enabled,
		"high_contrast_hints": GameState.high_contrast_hints,
		"diary_slowmo": GameState.diary_slowmo,
		"difficulty": GameState.difficulty,
		"full_scares": GameState.full_scares,
		"graphics": GameState.graphics,
		"subtitle_size": GameState.subtitle_size,
		"subtitle_bg": GameState.subtitle_bg,
		"bindings": InputBindings.changes(),
		"bus_volumes": GameState.bus_volumes,
	}
	var file: FileAccess = FileAccess.open(SETTINGS_PATH, FileAccess.WRITE)
	if file == null:
		return
	file.store_string(JSON.stringify(data, "\t"))
	file.close()

func load_settings() -> void:
	if not FileAccess.file_exists(SETTINGS_PATH):
		return
	var file: FileAccess = FileAccess.open(SETTINGS_PATH, FileAccess.READ)
	if file == null:
		return
	var parsed: Variant = JSON.parse_string(file.get_as_text())
	file.close()
	if not (parsed is Dictionary):
		return
	var data: Dictionary = parsed as Dictionary
	if int(data.get("save_version", 0)) != SETTINGS_VERSION:
		return
	Localization.use_locale(str(data.get("locale", Localization.current_locale)))
	GameState.mouse_sensitivity = clampf(float(data.get("mouse_sensitivity", 1.0)), 0.2, 3.0)
	GameState.head_bob_scale = clampf(float(data.get("head_bob_scale", 1.0)), 0.0, 1.0)
	GameState.screen_shake_scale = clampf(float(data.get("screen_shake_scale", 1.0)), 0.0, 1.0)
	GameState.brightness = clampf(float(data.get("brightness", 1.0)), 0.7, 1.6)
	GameState.invert_y = bool(data.get("invert_y", false))
	GameState.hold_crouch = bool(data.get("hold_crouch", false))
	GameState.hold_lean = bool(data.get("hold_lean", true))
	GameState.hold_sprint = bool(data.get("hold_sprint", true))
	GameState.subtitles_enabled = bool(data.get("subtitles_enabled", true))
	GameState.high_contrast_hints = bool(data.get("high_contrast_hints", false))
	GameState.diary_slowmo = bool(data.get("diary_slowmo", false))
	GameState.difficulty = clampi(int(data.get("difficulty", 1)), 0, 2)
	GameState.full_scares = bool(data.get("full_scares", true))
	GameState.subtitle_size = clampi(int(data.get("subtitle_size", 1)), 0, Tuning.SUBTITLE_PX.size() - 1)
	GameState.subtitle_bg = clampi(int(data.get("subtitle_bg", 1)), 0, 2)
	_load_graphics(data)
	var bindings: Variant = data.get("bindings", {})
	InputBindings.apply(bindings as Dictionary if bindings is Dictionary else {})
	var vols: Variant = data.get("bus_volumes", null)
	if vols is Dictionary:
		var vol_dict: Dictionary = vols as Dictionary
		for key: String in GameState.bus_volumes:
			if vol_dict.has(key):
				GameState.bus_volumes[key] = clampf(float(vol_dict[key]), 0.0, 1.0)

## Lo que falta o no vale se queda como de fábrica. Los ajustes antiguos solo guardaban «fullscreen».
func _load_graphics(data: Dictionary) -> void:
	var saved: Variant = data.get("graphics", {})
	var from: Dictionary = saved as Dictionary if saved is Dictionary else {}
	var graphics := GameState.graphics
	var quality := str(from.get("quality", Tuning.QUALITY_DEFAULT))
	graphics["quality"] = quality if Tuning.QUALITY.has(quality) or quality == Graphics.CUSTOM else Tuning.QUALITY_DEFAULT
	var base := str(from.get("base", Tuning.QUALITY_DEFAULT))
	graphics["base"] = base if Tuning.QUALITY.has(base) else Tuning.QUALITY_DEFAULT
	var custom: Dictionary = {}
	var wanted: Variant = from.get("custom", {})
	if wanted is Dictionary:
		for group: String in Graphics.OPTIONS:
			if not (wanted as Dictionary).has(group):
				continue
			var value: Variant = (wanted as Dictionary)[group]
			var options := Graphics.OPTIONS[group] as Array
			if Graphics.GROUPS.has(group):
				if options.has(str(value)):
					custom[group] = str(value)
			else:
				custom[group] = clampi(int(value), 0, options.size() - 1)
	graphics["custom"] = custom
	var scale := float(from.get("scale", 0.0))
	graphics["scale"] = clampf(scale, 0.5, 1.0) if scale > 0.0 else 0.0
	graphics["vsync"] = bool(from.get("vsync", true))
	graphics["fps_cap"] = clampi(int(from.get("fps_cap", 0)), 0, 480)
	graphics["fov"] = clampf(float(from.get("fov", 70.0)), Tuning.FOV_MIN, Tuning.FOV_MAX)
	graphics["show_fps"] = bool(from.get("show_fps", false))
	var window := str(from.get("window", "borderless" if bool(data.get("fullscreen", false)) else "windowed"))
	graphics["window"] = window if window in Graphics.WINDOW_MODES else "windowed"
	if graphics["window"] != "windowed":
		Graphics.set_window_mode(str(graphics["window"]))
