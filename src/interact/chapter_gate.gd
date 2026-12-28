class_name ChapterGate
extends Interactable
## Linear chapter doorway/barrier that transitions lighting, saves checkpoint, and unlocks seamlessly.

@export var target_chapter: int = 2
@export var target_spawn_id: String = "ch2_station"
@export var target_title_key: String = "chapter.2.title"
@export var target_time_of_day: String = "midday"
@export var vo_on_enter_key: String = ""
@export var locked: bool = false
@export var triggers_finale: bool = false
@export var barrier_mesh: MeshInstance3D

func _ready() -> void:
	action_key = "ui.action.board_pier" if triggers_finale else "ui.action.open_gate"
	super._ready()
	_sync_visual()

func unlock() -> void:
	locked = false
	_sync_visual()

func can_interact() -> bool:
	return not locked and super.can_interact()

func _on_interacted(_player: Node3D) -> void:
	if locked:
		return
	if triggers_finale:
		EventBus.time_of_day_requested.emit("dawn", false)
		EventBus.vo_line_requested.emit("speaker.protagonist", "vo.ch5.dawn", 6.0)
		GameState.set_chapter(5, target_spawn_id, target_title_key)
		await get_tree().create_timer(2.6).timeout
		if is_inside_tree():
			EventBus.game_completed.emit()
		return

	EventBus.time_of_day_requested.emit(target_time_of_day, false)
	GameState.set_chapter(target_chapter, target_spawn_id, target_title_key)
	if not vo_on_enter_key.is_empty():
		EventBus.vo_line_requested.emit("speaker.protagonist", vo_on_enter_key, 4.8)
	EventBus.debug_waypoint_requested.emit(target_chapter)

func _sync_visual() -> void:
	if barrier_mesh == null:
		return
	var mat := StandardMaterial3D.new()
	if locked:
		mat.albedo_color = Color(0.55, 0.18, 0.16, 1.0)
		mat.roughness = 0.72
	else:
		mat.albedo_color = Color(0.86, 0.64, 0.22, 1.0)
		mat.emission_enabled = true
		mat.emission = Color(0.95, 0.68, 0.24, 1.0)
		mat.emission_energy_multiplier = 0.85
		mat.roughness = 0.45
	barrier_mesh.material_override = mat
