extends Node
## Señales globales: la simulación emite hechos; audio, interfaz, efectos e IA escuchan sin conocerse.

# El emisor y los oyentes de estas señales viven en otros nodos.
@warning_ignore_start("unused_signal")
signal step_taken(surface_type: StringName, intensity: float)
signal lantern_toggled(is_on: bool)

signal prompt_changed(action_key: String)
signal hint_requested(text_key: String, action_name: String, seconds: float)
signal vo_line_requested(speaker_key: String, text_key: String)
## Respuesta a algo que acaba de hacer el jugador: puede repetirse.
signal vo_answer_requested(speaker_key: String, text_key: String)
signal vo_flush_requested()
signal note_opened(note_key: String)
signal diary_toggled(is_open: bool)
signal diary_page_unlocked(page_index: int)
signal item_taken(item_key: String)

signal flag_set(flag: String)
signal memory_found(memory_id: int)
signal story_event(event_name: String)
signal chapter_changed(chapter_index: int, title_key: String)
signal checkpoint_saved()
signal ending_chosen(kind: String)
signal stamp_requested(id: String)
signal stamp_collected(id: String)

signal threat_changed(level: float, state_name: String)
signal player_caught(conductor: Node3D)
## Registra justo el escondite en el que estás: true al empezar, false al irse.
signal close_call(on: bool)
signal amulet_broken()
signal tools_changed()
signal camera_shake_requested(trauma: float)

signal settings_changed()
signal photo_mode_changed(on: bool)
signal debug_overlay_toggled(visible: bool)
signal debug_cones_toggled(visible: bool)
signal debug_waypoint_requested(chapter_index: int)
signal debug_time_requested(preset_id: String)
## Órdenes del panel F3 (debug_tools.gd) y lo que contesta.
signal debug_command(id: String, value: Variant)
signal debug_said(text: String)
@warning_ignore_restore("unused_signal")
