class_name PlayerController
extends CharacterBody3D
## Heavy, grounded first-person controller (1u = 1m, fixed 60 Hz physics + interpolation).
## Emits facts through EventBus; never plays audio or edits UI directly.

@onready var collision_shape: CollisionShape3D = $CollisionShape3D
@onready var camera_rig: CameraRig = $CameraRig
@onready var interact_ray: RayCast3D = $CameraRig/Camera3D/InteractRay
@onready var footstep_detector: FootstepDetector = $FootstepDetector

var _yaw: float = 0.0
var _pitch: float = 0.0
var _crouched: bool = false
var _lean_toggle_state: float = 0.0
var _sprint_toggled: bool = false
var _stamina: float = 100.0
var _exhausted: bool = false
var _focused_interactable: Interactable
var _frozen: bool = false
var _scripted_move: Vector2 = Vector2.ZERO
var _riding_train: bool = false

func set_riding_train(riding: bool) -> void:
	_riding_train = riding
	velocity = Vector3.ZERO

func _ready() -> void:
	collision_layer = 2
	collision_mask = 1
	_stamina = Tuning.stamina_max
	if interact_ray:
		interact_ray.target_position = Vector3(0.0, 0.0, -Tuning.interact_ray_m)
		interact_ray.collision_mask = 4
		interact_ray.collide_with_areas = true
		interact_ray.collide_with_bodies = false
	if GameState.player_in_gameplay and not GameState.is_paused and not GameState.diary_open:
		Input.mouse_mode = Input.MOUSE_MODE_CAPTURED

func set_frozen(frozen: bool) -> void:
	_frozen = frozen
	if frozen:
		velocity = Vector3.ZERO

func set_scripted_move(dir: Vector2) -> void:
	_scripted_move = dir

func teleport_to(pos: Vector3, yaw_deg: float = 0.0) -> void:
	if _riding_train:
		position = pos
	else:
		global_position = pos
	_yaw = deg_to_rad(yaw_deg)
	_pitch = 0.0
	rotation.y = _yaw
	velocity = Vector3.ZERO
	if camera_rig:
		camera_rig.apply_look(_yaw, 0.0, Vector2.ZERO)
		camera_rig.reset_physics_interpolation()
	reset_physics_interpolation()

func _unhandled_input(event: InputEvent) -> void:
	if GameState.is_paused or not GameState.player_in_gameplay:
		return

	if event.is_action_pressed("diary_toggle"):
		_toggle_diary()
		return

	if event.is_action_pressed("lantern_toggle"):
		if camera_rig and camera_rig.lantern_rig:
			camera_rig.lantern_rig.toggle()
		return

	if GameState.diary_open or _frozen:
		return

	if event is InputEventMouseMotion and Input.mouse_mode == Input.MOUSE_MODE_CAPTURED:
		var mm := event as InputEventMouseMotion
		var sens: float = Tuning.look_sensitivity_mouse * GameState.mouse_sensitivity
		var y_sign: float = 1.0 if GameState.invert_y else -1.0
		_yaw -= mm.relative.x * sens
		_pitch = clampf(_pitch + mm.relative.y * sens * y_sign, deg_to_rad(-Tuning.pitch_limit_deg), deg_to_rad(Tuning.pitch_limit_deg))
		rotation.y = _yaw
		if camera_rig:
			camera_rig.apply_look(_yaw, _pitch, mm.relative)

	if event.is_action_pressed("interact"):
		if _focused_interactable and _focused_interactable.can_interact():
			_focused_interactable.interact(self)

	if not GameState.hold_crouch and event.is_action_pressed("crouch"):
		_crouched = not _crouched
		EventBus.crouch_changed.emit(_crouched)

	if not GameState.hold_sprint and event.is_action_pressed("sprint"):
		_sprint_toggled = not _sprint_toggled

	if not GameState.hold_lean:
		if event.is_action_pressed("lean_left"):
			_lean_toggle_state = -1.0 if _lean_toggle_state >= 0.0 else 0.0
		elif event.is_action_pressed("lean_right"):
			_lean_toggle_state = 1.0 if _lean_toggle_state <= 0.0 else 0.0

func _physics_process(delta: float) -> void:
	if GameState.is_paused or not GameState.player_in_gameplay or GameState.diary_open or _frozen:
		return

	# Gamepad look (Right Stick)
	var pad_x: float = Input.get_joy_axis(0, JOY_AXIS_RIGHT_X)
	var pad_y: float = Input.get_joy_axis(0, JOY_AXIS_RIGHT_Y)
	if absf(pad_x) > Tuning.pad_deadzone or absf(pad_y) > Tuning.pad_deadzone:
		var y_sign: float = 1.0 if GameState.invert_y else -1.0
		var pad_sens: float = Tuning.look_sensitivity_pad * GameState.mouse_sensitivity * delta
		_yaw -= pad_x * pad_sens
		_pitch = clampf(_pitch + pad_y * pad_sens * y_sign, deg_to_rad(-Tuning.pitch_limit_deg), deg_to_rad(Tuning.pitch_limit_deg))
		rotation.y = _yaw
		if camera_rig:
			camera_rig.apply_look(_yaw, _pitch, Vector2(pad_x * 20.0, pad_y * 20.0))

	# Hold-mode crouch/sprint/lean
	if GameState.hold_crouch:
		var want_crouch: bool = Input.is_action_pressed("crouch")
		if want_crouch != _crouched:
			_crouched = want_crouch
			EventBus.crouch_changed.emit(_crouched)

	_update_capsule_height(delta)

	# Movement vector
	var input_dir := Vector2.ZERO
	if _scripted_move.length_squared() > 0.001:
		input_dir = _scripted_move.normalized()
	else:
		input_dir = Input.get_vector("move_left", "move_right", "move_forward", "move_back")

	var wish_dir: Vector3 = (transform.basis * Vector3(input_dir.x, 0.0, input_dir.y)).normalized()

	var want_sprint: bool = Input.is_action_pressed("sprint") if GameState.hold_sprint else _sprint_toggled
	var sprinting: bool = want_sprint and not _crouched and input_dir.y < -0.15 and not _exhausted and _stamina > 0.0
	if sprinting:
		_stamina = maxf(0.0, _stamina - Tuning.stamina_drain_per_sec * delta)
		if _stamina <= 0.0:
			_exhausted = true
	else:
		_stamina = minf(Tuning.stamina_max, _stamina + Tuning.stamina_regen_per_sec * delta)
		if _exhausted and _stamina >= Tuning.stamina_exhaust_threshold:
			_exhausted = false

	if footstep_detector:
		footstep_detector.poll_surface()
	var on_stairs: bool = footstep_detector.on_stairs if footstep_detector else false
	var surface: StringName = footstep_detector.current_surface if footstep_detector else &"asfalto"

	var max_speed: float = Tuning.walk_speed_mps
	if _crouched:
		max_speed = Tuning.crouch_speed_mps
	elif sprinting:
		max_speed = Tuning.sprint_speed_mps
	if on_stairs:
		max_speed *= Tuning.stair_speed_mult

	if _riding_train:
		# Move smoothly in TrainRig LOCAL space: player, floor, ceiling, walls & seats are ONE rigid whole!
		var local_basis := Basis(Vector3.UP, _yaw)
		var local_wish := (local_basis * Vector3(input_dir.x, 0.0, input_dir.y)).normalized()
		var local_target := local_wish * max_speed
		var local_rate: float = Tuning.accel_rate if local_wish.length_squared() > 0.01 else Tuning.decel_rate
		velocity.x = move_toward(velocity.x, local_target.x, local_rate * delta * max_speed)
		velocity.z = move_toward(velocity.z, local_target.z, local_rate * delta * max_speed)
		velocity.y = 0.0
		position.x = clampf(position.x + velocity.x * delta, -0.74, 0.74)
		position.z = clampf(position.z + velocity.z * delta, -7.25, 7.25)
		position.y = 0.0
	else:
		var target_vel := wish_dir * max_speed
		var rate: float = Tuning.accel_rate if wish_dir.length_squared() > 0.01 else Tuning.decel_rate
		velocity.x = move_toward(velocity.x, target_vel.x, rate * delta * max_speed)
		velocity.z = move_toward(velocity.z, target_vel.z, rate * delta * max_speed)

		if not is_on_floor():
			velocity.y -= Tuning.gravity_mps2 * delta
		elif velocity.y < 0.0:
			velocity.y = -0.1

		move_and_slide()

	var lean_input: float = _lean_toggle_state
	if GameState.hold_lean:
		lean_input = Input.get_axis("lean_left", "lean_right")
	var focus_pressed: bool = Input.is_action_pressed("focus_zoom")
	var horiz_speed: float = Vector2(velocity.x, velocity.z).length()

	if _riding_train:
		surface = &"madera_hueca"
		on_stairs = false
	var grounded_now: bool = true if _riding_train else is_on_floor()
	if camera_rig:
		camera_rig.update_rig(delta, horiz_speed, grounded_now, _crouched, sprinting, on_stairs, lean_input, focus_pressed, surface)
	EventBus.lean_changed.emit(lean_input)
	EventBus.focus_changed.emit(focus_pressed)

	_poll_interactable()

func get_noise_level() -> float:
	var horiz_speed: float = Vector2(velocity.x, velocity.z).length()
	if horiz_speed < 0.2:
		return 0.0
	if _crouched:
		return Tuning.anomaly_hearing_crouch_m
	if horiz_speed > Tuning.walk_speed_mps + 0.5:
		return Tuning.anomaly_hearing_sprint_m
	return Tuning.anomaly_hearing_walk_m

func is_crouched() -> bool:
	return _crouched

func is_sprinting_now() -> bool:
	return Vector2(velocity.x, velocity.z).length() > Tuning.walk_speed_mps + 0.5

func _update_capsule_height(delta: float) -> void:
	if collision_shape == null:
		return
	var cap := collision_shape.shape as CapsuleShape3D
	if cap == null:
		return
	var target_h: float = Tuning.PLAYER_CROUCH_HEIGHT_M if _crouched else Tuning.PLAYER_STAND_HEIGHT_M
	cap.height = lerpf(cap.height, target_h, minf(delta * Tuning.crouch_smooth, 1.0))
	collision_shape.position.y = cap.height * 0.5

func _poll_interactable() -> void:
	var next_target: Interactable = null
	if interact_ray:
		interact_ray.force_raycast_update()
		if interact_ray.is_colliding():
			var col: Object = interact_ray.get_collider()
			if col is Interactable and (col as Interactable).can_interact():
				next_target = col as Interactable

	if next_target != _focused_interactable:
		if _focused_interactable:
			_focused_interactable.set_focused(false)
		_focused_interactable = next_target
		if _focused_interactable:
			_focused_interactable.set_focused(true)
			EventBus.interact_prompt_changed.emit(_focused_interactable.prompt_key, _focused_interactable.action_key)
		else:
			EventBus.interact_prompt_changed.emit("", "")

func _toggle_diary() -> void:
	GameState.diary_open = not GameState.diary_open
	if GameState.diary_slowmo:
		Engine.time_scale = 0.25 if GameState.diary_open else 1.0
	else:
		Engine.time_scale = 1.0
	if GameState.diary_open:
		Input.mouse_mode = Input.MOUSE_MODE_VISIBLE
	else:
		Input.mouse_mode = Input.MOUSE_MODE_CAPTURED
	EventBus.diary_toggled.emit(GameState.diary_open)
