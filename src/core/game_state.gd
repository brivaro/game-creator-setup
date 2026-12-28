extends Node
## Global session state, user settings, inventory flags, and chapter checkpoint tracking.

var current_chapter: int = 1
var checkpoint_spawn_id: String = "ch1_train"
var lantern_on: bool = false
var is_hidden: bool = false
var diary_open: bool = false
var player_in_gameplay: bool = false
var debug_visible: bool = false
var debug_show_cones: bool = false

# Minimalist narrative progression flags (non-goals: no RPG inventory/crafting)
var has_station_token: bool = false
var has_stair_key: bool = false
var mirror_anomaly_seen: bool = false
var furin_step: int = 0
var sanctuary_lanterns_lit: int = 0
var unlocked_diary_pages: int = 2
var discovered_clues: PackedStringArray = PackedStringArray()

# Accessibility & Controls Settings (exposed in Pause/Settings Menu)
var mouse_sensitivity: float = 1.0
var head_bob_scale: float = 1.0
var screen_shake_scale: float = 1.0
var invert_y: bool = false
var hold_crouch: bool = false
var hold_lean: bool = true
var hold_sprint: bool = true
var subtitles_enabled: bool = true
var high_contrast_hints: bool = false
var diary_slowmo: bool = false
var is_paused: bool = false

# Audio Bus Linear Volumes (0..1)
var bus_volumes: Dictionary = {
	"Master": 0.9,
	"Music": 0.72,
	"SFX": 0.95,
	"Ambience": 0.80,
	"UI": 0.85,
}

func reset_run() -> void:
	current_chapter = 1
	checkpoint_spawn_id = "ch1_train"
	lantern_on = false
	is_hidden = false
	diary_open = false
	has_station_token = false
	has_stair_key = false
	mirror_anomaly_seen = false
	furin_step = 0
	sanctuary_lanterns_lit = 0
	unlocked_diary_pages = 2
	discovered_clues = PackedStringArray()
	Engine.time_scale = 1.0
	is_paused = false
	Tuning.reset_defaults()

func unlock_clue(clue_id: String, text_key: String) -> void:
	if discovered_clues.has(clue_id):
		return
	discovered_clues.append(clue_id)
	EventBus.clue_discovered.emit(clue_id, text_key)

func unlock_diary_up_to(page_count: int) -> void:
	if page_count > unlocked_diary_pages:
		unlocked_diary_pages = mini(page_count, 5)
		EventBus.diary_page_unlocked.emit(unlocked_diary_pages - 1)

func set_chapter(chapter_index: int, spawn_id: String, title_key: String) -> void:
	current_chapter = clampi(chapter_index, 1, 5)
	checkpoint_spawn_id = spawn_id
	unlock_diary_up_to(current_chapter)
	EventBus.chapter_changed.emit(current_chapter, title_key)
	EventBus.checkpoint_saved.emit(current_chapter, spawn_id)

func to_save_dict() -> Dictionary:
	return {
		"save_version": 1,
		"chapter": current_chapter,
		"spawn_id": checkpoint_spawn_id,
		"has_station_token": has_station_token,
		"has_stair_key": has_stair_key,
		"mirror_anomaly_seen": mirror_anomaly_seen,
		"furin_step": furin_step,
		"sanctuary_lanterns_lit": sanctuary_lanterns_lit,
		"unlocked_diary_pages": unlocked_diary_pages,
		"discovered_clues": Array(discovered_clues),
	}

func apply_save_dict(data: Dictionary) -> void:
	current_chapter = clampi(int(data.get("chapter", 1)), 1, 5)
	checkpoint_spawn_id = str(data.get("spawn_id", "ch1_train"))
	has_station_token = bool(data.get("has_station_token", false))
	has_stair_key = bool(data.get("has_stair_key", false))
	mirror_anomaly_seen = bool(data.get("mirror_anomaly_seen", false))
	furin_step = int(data.get("furin_step", 0))
	sanctuary_lanterns_lit = int(data.get("sanctuary_lanterns_lit", 0))
	unlocked_diary_pages = clampi(int(data.get("unlocked_diary_pages", 2)), 1, 5)
	var arr: Variant = data.get("discovered_clues", [])
	discovered_clues = PackedStringArray()
	if arr is Array:
		for item in (arr as Array):
			discovered_clues.append(str(item))
