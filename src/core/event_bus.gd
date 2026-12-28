extends Node
## Central decoupled signal hub (Simulation -> Presentation).
## Controllers emit facts here; Audio, UI, VFX, and AI listen without tight coupling.

signal step_taken(surface_type: StringName, intensity: float)
signal lantern_toggled(is_on: bool)
signal crouch_changed(is_crouched: bool)
signal lean_changed(lean_amount: float)
signal hide_state_changed(is_hidden: bool)
signal focus_changed(is_focusing: bool)

signal interact_prompt_changed(prompt_key: String, action_key: String)
signal clue_discovered(clue_id: String, text_key: String)
signal diary_toggled(is_open: bool)
signal diary_page_unlocked(page_index: int)

signal vo_line_requested(speaker_key: String, text_key: String, duration_sec: float)
signal chapter_changed(chapter_index: int, title_key: String)
signal time_of_day_requested(preset_id: String, instant: bool)

signal threat_alert_changed(alert_level: float, state_name: String)
signal player_caught()
signal checkpoint_saved(chapter_index: int, spawn_id: String)
signal puzzle_progress_changed(puzzle_id: String, current: int, total: int)
signal game_completed()

signal settings_changed()
signal camera_shake_requested(trauma: float)
signal debug_overlay_toggled(visible: bool)
signal debug_cones_toggled(visible: bool)
signal debug_waypoint_requested(chapter_index: int)
