class_name ChapterGate
extends Interactable
## Linear chapter doorway/gate that physically opens when unlocked (sliding/parting
## aside instead of leaving an ugly solid colored slab blocking the path!).

@export var target_chapter: int = 2
@export var target_spawn_id: String = "ch2_station"
@export var target_title_key: String = "chapter.2.title"
@export var target_time_of_day: String = "midday"
@export var vo_on_enter_key: String = ""
@export var locked: bool = false
@export var triggers_finale: bool = false
@export var barrier_mesh: Node3D
@export var is_sliding_gate: bool = false

var _open_tween: Tween
var _barrier_home_pos: Vector3 = Vector3.ZERO
var _recorded_home: bool = false

func _ready() -> void:
	action_key = "ui.action.board_pier" if triggers_finale else "ui.action.open_gate"
	if barrier_mesh:
		_barrier_home_pos = barrier_mesh.position
		_recorded_home = true
	super._ready()
	_sync_visual(true)

func unlock() -> void:
	if not locked:
		return
	locked = false
	_sync_visual(false)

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

func _sync_visual(instant: bool) -> void:
	if barrier_mesh == null:
		return
	if not _recorded_home:
		_barrier_home_pos = barrier_mesh.position
		_recorded_home = true

	# If barrier is a composite diegetic wooden/iron gate node, slide it open when unlocked!
	if is_sliding_gate:
		var target_pos: Vector3 = _barrier_home_pos + (Vector3(0.0, 0.0, 0.0) if locked else Vector3(-2.6, 0.0, 0.0))
		var cols := barrier_mesh.find_children("*", "CollisionShape3D", true, false)
		for c in cols:
			(c as CollisionShape3D).disabled = not locked
		if instant:
			barrier_mesh.position = target_pos
		else:
			if _open_tween and _open_tween.is_valid():
				_open_tween.kill()
			_open_tween = create_tween()
			_open_tween.set_ease(Tween.EASE_OUT).set_trans(Tween.TRANS_CUBIC)
			_open_tween.tween_property(barrier_mesh, "position", target_pos, 0.85)
		return

	# Legacy MeshInstance3D handle / marker fallback (e.g. Ch.1 door handle or Ch.5 dawn beacon)
	if barrier_mesh is MeshInstance3D:
		var mi := barrier_mesh as MeshInstance3D
		var mat := StandardMaterial3D.new()
		if locked:
			mat.albedo_color = Color(0.55, 0.18, 0.16, 1.0)
			mat.roughness = 0.72
		else:
			mat.albedo_color = Color(0.88, 0.68, 0.24, 1.0)
			mat.emission_enabled = true
			mat.emission = Color(0.95, 0.72, 0.28, 1.0)
			mat.emission_energy_multiplier = 0.90
			mat.roughness = 0.35
		mi.material_override = mat
