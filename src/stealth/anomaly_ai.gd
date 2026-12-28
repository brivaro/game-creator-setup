class_name AnomalyAI
extends CharacterBody3D
## Punctual stealth threat (Chapters 4-5) with deterministic 4-state FSM:
## PATROL -> SUSPECT -> INVESTIGATE -> PURSUIT (zero silent ambushes, fair mercy reset).

enum State { PATROL, SUSPECT, INVESTIGATE, PURSUIT }

@export var patrol_points: Array[Vector3] = []
@export var active_in_game: bool = true

@onready var aura_light: OmniLight3D = $AuraLight
@onready var debug_cone: MeshInstance3D = $DebugCone

var _state: State = State.PATROL
var _patrol_idx: int = 0
var _alert: float = 0.0
var _investigate_pos: Vector3 = Vector3.ZERO
var _wait_timer: float = 0.0
var _mercy_timer: float = 0.0
var _player: PlayerController
var _sway_time: float = 0.0

func _ready() -> void:
	collision_layer = 16
	collision_mask = 1
	if debug_cone:
		debug_cone.visible = GameState.debug_show_cones
	EventBus.debug_cones_toggled.connect(_on_debug_cones_toggled)

func set_active(enabled: bool) -> void:
	active_in_game = enabled
	visible = enabled
	if aura_light:
		aura_light.visible = enabled
	if not enabled:
		_state = State.PATROL
		_alert = 0.0
		EventBus.threat_alert_changed.emit(0.0, "PATROL")

func reset_to_patrol() -> void:
	_state = State.PATROL
	_alert = 0.0
	_wait_timer = 0.0
	_mercy_timer = Tuning.anomaly_mercy_invuln_sec
	if patrol_points.size() > 0:
		global_position = patrol_points[0]
		_patrol_idx = 0
		reset_physics_interpolation()
	EventBus.threat_alert_changed.emit(0.0, "PATROL")

func _physics_process(delta: float) -> void:
	if not active_in_game or GameState.is_paused:
		return
	if _mercy_timer > 0.0:
		_mercy_timer -= delta
	if _player == null:
		_player = get_tree().get_first_node_in_group("player") as PlayerController
		if _player == null:
			return

	_sway_time += delta
	if aura_light:
		aura_light.light_energy = 1.45 + 0.35 * sin(_sway_time * 3.1) + _alert * 1.4

	var can_see: bool = _evaluate_detection(delta)

	match _state:
		State.PATROL:
			_tick_patrol(delta)
			if _alert >= Tuning.anomaly_suspect_threshold:
				_state = State.SUSPECT
				_investigate_pos = _player.global_position
		State.SUSPECT:
			_face_towards(_investigate_pos, delta * 3.2)
			if can_see:
				_investigate_pos = _player.global_position
			if _alert >= Tuning.anomaly_pursuit_threshold:
				_state = State.PURSUIT
			elif _alert < Tuning.anomaly_suspect_threshold * 0.5:
				_state = State.PATROL
			elif not can_see:
				_state = State.INVESTIGATE
				_wait_timer = Tuning.anomaly_investigate_wait_sec
		State.INVESTIGATE:
			_move_toward_point(_investigate_pos, Tuning.anomaly_investigate_speed_mps, delta)
			if can_see and _alert >= Tuning.anomaly_pursuit_threshold:
				_state = State.PURSUIT
			elif global_position.distance_to(_investigate_pos) < 1.1:
				_wait_timer -= delta
				if _wait_timer <= 0.0:
					_state = State.PATROL
		State.PURSUIT:
			_investigate_pos = _player.global_position
			_move_toward_point(_investigate_pos, Tuning.anomaly_pursuit_speed_mps, delta)
			if _mercy_timer <= 0.0 and global_position.distance_to(_player.global_position) <= Tuning.anomaly_capture_distance_m:
				_mercy_timer = Tuning.anomaly_mercy_invuln_sec
				EventBus.camera_shake_requested.emit(0.55)
				EventBus.player_caught.emit()
				reset_to_patrol()
				return
			if not can_see and _alert < Tuning.anomaly_suspect_threshold:
				_state = State.INVESTIGATE
				_wait_timer = Tuning.anomaly_investigate_wait_sec

	var state_label: String = State.keys()[_state]
	EventBus.threat_alert_changed.emit(_alert, state_label)

func _evaluate_detection(delta: float) -> bool:
	var to_player: Vector3 = _player.global_position - global_position
	var dist: float = to_player.length()

	var vis_mult: float = 1.0
	if GameState.lantern_on:
		vis_mult *= Tuning.lantern_stealth_mult
	if _player.is_crouched():
		vis_mult *= Tuning.anomaly_crouch_vis_mult
	elif _player.is_sprinting_now():
		vis_mult *= Tuning.anomaly_sprint_vis_mult
	if GameState.is_hidden and not GameState.lantern_on:
		vis_mult *= Tuning.anomaly_hidespot_vis_mult

	var effective_range: float = Tuning.anomaly_base_detect_range_m * vis_mult
	var forward: Vector3 = -global_transform.basis.z
	var angle_deg: float = rad_to_deg(forward.angle_to(to_player.normalized())) if dist > 0.01 else 0.0
	var in_cone: bool = angle_deg <= Tuning.anomaly_cone_half_angle_deg and dist <= effective_range
	var heard: bool = dist <= _player.get_noise_level()

	var sees_player: bool = false
	if in_cone or heard:
		sees_player = _has_line_of_sight()

	if sees_player:
		var proximity: float = clampf(1.25 - (dist / maxf(effective_range, 1.0)), 0.35, 1.35)
		_alert = clampf(_alert + delta * Tuning.anomaly_alert_rise_per_sec * proximity, 0.0, 1.0)
	else:
		_alert = maxf(0.0, _alert - delta * Tuning.anomaly_alert_decay_per_sec)
	return sees_player

func _has_line_of_sight() -> bool:
	var space: PhysicsDirectSpaceState3D = get_world_3d().direct_space_state
	var origin: Vector3 = global_position + Vector3(0.0, 1.6, 0.0)
	var target: Vector3 = _player.global_position + Vector3(0.0, 1.15, 0.0)
	var query := PhysicsRayQueryParameters3D.create(origin, target)
	query.collision_mask = 1 # world walls block line of sight
	query.exclude = [get_rid()]
	var hit: Dictionary = space.intersect_ray(query)
	return hit.is_empty()

func _tick_patrol(delta: float) -> void:
	if patrol_points.is_empty():
		return
	var target: Vector3 = patrol_points[_patrol_idx]
	_move_toward_point(target, Tuning.anomaly_patrol_speed_mps, delta)
	if Vector2(global_position.x - target.x, global_position.z - target.z).length() < 0.45:
		_patrol_idx = (_patrol_idx + 1) % patrol_points.size()

func _move_toward_point(target: Vector3, speed: float, delta: float) -> void:
	var dir := Vector3(target.x - global_position.x, 0.0, target.z - global_position.z)
	if dir.length_squared() < 0.01:
		velocity.x = 0.0
		velocity.z = 0.0
		return
	dir = dir.normalized()
	_face_towards(target, delta * 4.5)
	velocity.x = dir.x * speed
	velocity.z = dir.z * speed
	velocity.y = 0.0
	move_and_slide()

func _face_towards(target: Vector3, weight: float) -> void:
	var flat_dir := Vector3(target.x - global_position.x, 0.0, target.z - global_position.z)
	if flat_dir.length_squared() < 0.001:
		return
	var target_yaw: float = atan2(-flat_dir.x, -flat_dir.z)
	rotation.y = lerp_angle(rotation.y, target_yaw, minf(weight, 1.0))

func _on_debug_cones_toggled(show: bool) -> void:
	if debug_cone:
		debug_cone.visible = show
