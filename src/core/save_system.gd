extends Node
## Versioned JSON checkpoint & settings persistence (user://save_v1.json, user://settings_v1.json).

const SAVE_PATH: String = "user://save_v1.json"
const SETTINGS_PATH: String = "user://settings_v1.json"
const SAVE_VERSION: int = 1

func _ready() -> void:
	load_settings()
	EventBus.checkpoint_saved.connect(_on_checkpoint_saved)
	EventBus.settings_changed.connect(save_settings)

func has_save() -> bool:
	return FileAccess.file_exists(SAVE_PATH)

func save_game() -> void:
	var file: FileAccess = FileAccess.open(SAVE_PATH, FileAccess.WRITE)
	if file == null:
		push_warning("Could not write save file: %s" % SAVE_PATH)
		return
	file.store_string(JSON.stringify(GameState.to_save_dict(), "\t"))
	file.close()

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
		"save_version": SAVE_VERSION,
		"locale": Localization.current_locale,
		"mouse_sensitivity": GameState.mouse_sensitivity,
		"head_bob_scale": GameState.head_bob_scale,
		"screen_shake_scale": GameState.screen_shake_scale,
		"invert_y": GameState.invert_y,
		"hold_crouch": GameState.hold_crouch,
		"hold_lean": GameState.hold_lean,
		"hold_sprint": GameState.hold_sprint,
		"subtitles_enabled": GameState.subtitles_enabled,
		"high_contrast_hints": GameState.high_contrast_hints,
		"diary_slowmo": GameState.diary_slowmo,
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
	if int(data.get("save_version", 0)) != SAVE_VERSION:
		return
	Localization.current_locale = str(data.get("locale", Localization.current_locale))
	GameState.mouse_sensitivity = clampf(float(data.get("mouse_sensitivity", 1.0)), 0.2, 3.0)
	GameState.head_bob_scale = clampf(float(data.get("head_bob_scale", 1.0)), 0.0, 1.0)
	GameState.screen_shake_scale = clampf(float(data.get("screen_shake_scale", 1.0)), 0.0, 1.0)
	GameState.invert_y = bool(data.get("invert_y", false))
	GameState.hold_crouch = bool(data.get("hold_crouch", false))
	GameState.hold_lean = bool(data.get("hold_lean", true))
	GameState.hold_sprint = bool(data.get("hold_sprint", true))
	GameState.subtitles_enabled = bool(data.get("subtitles_enabled", true))
	GameState.high_contrast_hints = bool(data.get("high_contrast_hints", false))
	GameState.diary_slowmo = bool(data.get("diary_slowmo", false))
	var vols: Variant = data.get("bus_volumes", null)
	if vols is Dictionary:
		var vol_dict: Dictionary = vols as Dictionary
		for key in GameState.bus_volumes.keys():
			if vol_dict.has(key):
				GameState.bus_volumes[key] = clampf(float(vol_dict[key]), 0.0, 1.0)

func _on_checkpoint_saved(_chapter_index: int, _spawn_id: String) -> void:
	save_game()
