class_name PlayerController
extends CharacterBody3D
## Jugador en primera persona: peso al andar, asiento en el tren, vistas guiadas y mirada a objetos.
## Emite hechos por EventBus; no reproduce audio ni toca la interfaz.

## Capas que solo ven el telescopio y el espejo.
const HIDDEN_LAYERS: int = (1 << 18) | (1 << 19)

@onready var collision_shape: CollisionShape3D = $CollisionShape3D
@onready var camera_rig: CameraRig = $CameraRig
@onready var interact_ray: RayCast3D = $CameraRig/Camera3D/InteractRay
@onready var footstep_detector: FootstepDetector = $FootstepDetector

signal stood_up()
signal scope_finished(completed: bool)

var _scope: Camera3D
var _scope_motion: Tween

var _yaw: float = 0.0
var _pitch: float = 0.0
var _crouched: bool = false
var _lean_toggle: float = 0.0
var _sprint_toggled: bool = false
var _stamina: float = 100.0
var _exhausted: bool = false
var _focused: Interactable
var _cinematic: bool = false
var _train: TrainRig
var _seated: bool = false
var _rising: bool = false
var _seat_yaw: float = 0.0
var _scripted_move: Vector2 = Vector2.ZERO
var _ride: Vehicle
var _body := TravelBody.new()
var _step_hit := KinematicCollision3D.new()
## Estatura: 1 de adulto, menos en la noche de la cosecha. Y si el techo no deja ponerse de pie.
var _stature: float = 1.0
var _no_room: bool = false

func _ready() -> void:
	# Propia de este jugador: la estatura de niño no puede quedarse en la escena guardada.
	collision_shape.shape = collision_shape.shape.duplicate() as Shape3D
	add_child(_body)
	add_child(Breathing.new())
	collision_layer = 2
	collision_mask = 1 | Tuning.LIMIT_LAYER
	floor_snap_length = 0.35
	_stamina = Tuning.stamina_max
	interact_ray.target_position = Vector3(0.0, 0.0, -Tuning.interact_ray_m)
	interact_ray.collision_mask = 1 | 4
	interact_ray.collide_with_areas = true
	interact_ray.collide_with_bodies = true
	camera_rig.camera.cull_mask = 0xFFFFF & ~HIDDEN_LAYERS

# --- Colocación ---------------------------------------------------------------

func teleport_to(pos: Vector3, yaw_deg: float) -> void:
	if _ride and _ride.rider != self:
		dismount()
	global_position = pos
	velocity = Vector3.ZERO
	_set_look(deg_to_rad(yaw_deg), 0.0)
	camera_rig.reset_physics_interpolation()
	reset_physics_interpolation()

## Sienta al jugador dentro del vagón, mirando hacia yaw_deg en coordenadas del tren.
func sit_in(train: TrainRig, local_pos: Vector3, yaw_deg: float) -> void:
	board(train, local_pos, yaw_deg)
	_seated = true
	_seat_yaw = deg_to_rad(yaw_deg)
	camera_rig.set_seated(true)
	reset_physics_interpolation()

## El jugador pasa a ser hijo del vagón: comparten una única transformación interpolada y nada tiembla.
func board(train: TrainRig, local_pos: Vector3, yaw_deg: float) -> void:
	_train = train
	reparent(train, false)
	position = local_pos
	velocity = Vector3.ZERO
	_set_look(deg_to_rad(yaw_deg), 0.0)
	reset_physics_interpolation()

func leave_train(world: Node3D) -> void:
	var keep := global_transform
	var yaw := _yaw + _train.global_rotation.y
	_train = null
	reparent(world, false)
	global_transform = Transform3D(Basis.IDENTITY, keep.origin)
	_set_look(yaw, _pitch)
	reset_physics_interpolation()

## Siete años: todo queda alto y los pasos son más cortos.
func set_child(on: bool) -> void:
	_stature = Tuning.CHILD_STATURE if on else 1.0
	_set_crouched(false)
	_no_room = false
	var capsule := collision_shape.shape as CapsuleShape3D
	capsule.radius = Tuning.PLAYER_CAPSULE_RADIUS_M * (Tuning.CHILD_GIRTH if on else 1.0)
	capsule.height = _height(false)
	collision_shape.position.y = capsule.height * 0.5
	camera_rig.set_stature(_stature)
	_body.stature = _stature

func _height(low: bool) -> float:
	return (Tuning.PLAYER_CROUCH_HEIGHT_M if low else Tuning.PLAYER_STAND_HEIGHT_M) * (_stature if not low else minf(1.0, _stature * Tuning.CHILD_CROUCH))

## Lo que hay que ver de él para descubrirlo.
func sight_point() -> Vector3:
	return global_position + Vector3.UP * minf(0.9, (collision_shape.shape as CapsuleShape3D).height * 0.86)

func is_on_train() -> bool:
	return _train != null

func is_seated() -> bool:
	return _seated

func _stand_up() -> void:
	_seated = false
	_rising = true
	camera_rig.set_seated(false)
	var tw := create_tween().set_process_mode(Tween.TWEEN_PROCESS_PHYSICS).set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN_OUT)
	tw.tween_property(self, "position", Vector3(0.0, 0.0, position.z), 0.9)
	tw.tween_callback(func() -> void:
		_rising = false
		stood_up.emit()
	)

# --- Vehículos --------------------------------------------------------------------

func mount(ride: Vehicle, eye_m: float) -> void:
	_ride = ride
	_set_crouched(false)
	camera_rig.set_eye(eye_m)

func dismount() -> void:
	_ride = null
	velocity = Vector3.ZERO
	camera_rig.set_eye(0.0)

func riding() -> Vehicle:
	return _ride

func look_yaw() -> float:
	return _yaw

func turn(yaw_rad: float) -> void:
	_set_look(_yaw + yaw_rad, _pitch)

# --- Vistas guiadas -------------------------------------------------------------

func set_cinematic(on: bool) -> void:
	_cinematic = on
	velocity = Vector3.ZERO
	if on and _focused:
		_focused.set_focused(false)
		_focused = null
		EventBus.prompt_changed.emit("")

func is_cinematic() -> bool:
	return _cinematic

## Mira por un visor durante unos segundos con una cámara propia.
func look_through(from: Vector3, target: Vector3, fov: float, seconds: float, extra_layer: int) -> void:
	set_cinematic(true)
	_scope = Camera3D.new()
	_scope.top_level = true
	add_child(_scope)
	_scope.cull_mask = camera_rig.camera.cull_mask | extra_layer
	_scope.near = Tuning.SCOPE_NEAR_M
	_scope.far = 2000.0
	_scope.fov = fov * 2.2
	_scope.look_at_from_position(from, target, Vector3.UP)
	_scope.reset_physics_interpolation()
	_scope.make_current()
	_scope_motion = _scope.create_tween().set_parallel(true)
	_scope_motion.tween_property(_scope, "fov", fov, Tuning.SCOPE_ZOOM_SEC).set_trans(Tween.TRANS_CUBIC).set_ease(Tween.EASE_OUT)
	_scope_motion.tween_method(_sway_scope.bind(_scope.rotation), 0.0, seconds, seconds)
	_scope_motion.finished.connect(_close_scope.bind(true), CONNECT_ONE_SHOT)
	EventBus.story_event.emit("scope_on")

func _sway_scope(t: float, start: Vector3) -> void:
	_scope.rotation = start + Vector3(sin(t * 5.1) * 0.0012, sin(t * 3.7) * 0.0016, 0.0) * GameState.screen_shake_scale

func cancel_scope() -> void:
	if _scope:
		_scope_motion.kill()
		_close_scope(false)

func _close_scope(completed: bool) -> void:
	camera_rig.camera.make_current()
	_scope.queue_free()
	_scope = null
	_scope_motion = null
	set_cinematic(false)
	EventBus.story_event.emit("scope_off")
	scope_finished.emit(completed)

func is_looking_at(point: Vector3, min_dot: float) -> bool:
	var camera := camera_rig.camera
	return (-camera.global_basis.z).dot((point - camera.global_position).normalized()) > min_dot

# --- Entrada --------------------------------------------------------------------

func _unhandled_input(event: InputEvent) -> void:
	if GameState.is_paused or not GameState.in_gameplay or _cinematic or GameState.note_open:
		return
	if event.is_action_pressed("diary_toggle"):
		_toggle_diary()
		return
	if GameState.diary_open:
		return
	if event is InputEventMouseMotion and Input.mouse_mode == Input.MOUSE_MODE_CAPTURED:
		var motion := event as InputEventMouseMotion
		_look(motion.relative * Tuning.look_sensitivity_mouse * GameState.mouse_sensitivity)
	elif event.is_action_pressed("lantern_toggle"):
		if GameState.has_flag("has_lantern"):
			camera_rig.lantern_rig.toggle()
	elif event.is_action_pressed("lantern_drop"):
		if _ride == null:
			camera_rig.lantern_rig.drop(self)
	elif event.is_action_pressed("interact"):
		if _focused and _focused.can_interact():
			_focused.interact(self)
		elif _ride:
			_ride.leave()
	elif _ride:
		return
	elif _seated:
		if event.is_action_pressed("move_forward") or event.is_action_pressed("move_back") or event.is_action_pressed("move_left") or event.is_action_pressed("move_right"):
			_stand_up()
	elif event.is_action_pressed("crouch") and not GameState.hold_crouch:
		_set_crouched(not _crouched)
	elif event.is_action_pressed("sprint") and not GameState.hold_sprint:
		_sprint_toggled = not _sprint_toggled
	elif not GameState.hold_lean and event.is_action_pressed("lean_left"):
		_lean_toggle = 0.0 if _lean_toggle < 0.0 else -1.0
	elif not GameState.hold_lean and event.is_action_pressed("lean_right"):
		_lean_toggle = 0.0 if _lean_toggle > 0.0 else 1.0

func _look(delta_rad: Vector2) -> void:
	var limit := deg_to_rad(Tuning.pitch_limit_deg)
	var pitch := clampf(_pitch + delta_rad.y * (1.0 if GameState.invert_y else -1.0), -limit, limit)
	var yaw := _yaw - delta_rad.x
	if _seated:
		yaw = clampf(yaw, _seat_yaw - deg_to_rad(105.0), _seat_yaw + deg_to_rad(105.0))
	_set_look(yaw, pitch)
	camera_rig.add_look_sway(delta_rad)

func _set_look(yaw: float, pitch: float) -> void:
	_yaw = yaw
	_pitch = pitch
	rotation = Vector3(0.0, _yaw, 0.0)
	camera_rig.set_pitch(_pitch)

func _set_crouched(on: bool) -> void:
	_crouched = on

func _toggle_diary() -> void:
	GameState.diary_open = not GameState.diary_open
	Engine.time_scale = 0.25 if GameState.diary_open and GameState.diary_slowmo else 1.0
	EventBus.diary_toggled.emit(GameState.diary_open)

# --- Movimiento -------------------------------------------------------------------

func _physics_process(delta: float) -> void:
	_move_player(delta)
	_body.visible = GameState.in_gameplay and not _cinematic and (_ride == null or _ride is Bicycle)
	if _body.visible:
		_body.pose(self, camera_rig, _ride as Bicycle, _seated, delta, _seat_yaw - _yaw if _seated else 0.0)

func _move_player(delta: float) -> void:
	if GameState.blocks_player() or _cinematic:
		if _train == null and not GameState.is_paused and not is_on_floor() and GameState.in_gameplay:
			velocity = Vector3(0.0, velocity.y - Tuning.gravity_mps2 * delta, 0.0)
			move_and_slide()
		return

	var pad := Input.get_vector("look_left", "look_right", "look_up", "look_down", Tuning.pad_deadzone)
	if pad != Vector2.ZERO:
		_look(pad * pad.length() * Tuning.look_sensitivity_pad * GameState.mouse_sensitivity * delta)

	if _ride:
		_update_capsule(delta)
		_ride.drive(self, Input.get_vector("move_left", "move_right", "move_forward", "move_back"), delta)
		camera_rig.update_rig(delta, 0.0, true, false, false, false, 0.0, Input.is_action_pressed("focus_zoom"), &"")
		_poll_interactable()
		return

	if GameState.hold_crouch and not _seated and not _rising:
		_set_crouched(Input.is_action_pressed("crouch"))
	_update_capsule(delta)

	var input_dir := _scripted_move if _scripted_move != Vector2.ZERO else Input.get_vector("move_left", "move_right", "move_forward", "move_back")
	if _seated or _rising:
		input_dir = Vector2.ZERO
	var sprinting := _update_stamina(delta, input_dir)
	footstep_detector.poll_surface()

	var low := is_crouched()
	var speed := Tuning.walk_speed_mps
	if low:
		speed = Tuning.crouch_speed_mps
	elif sprinting:
		speed = Tuning.sprint_speed_mps
	speed *= lerpf(Tuning.CHILD_PACE, 1.0, inverse_lerp(Tuning.CHILD_STATURE, 1.0, _stature))
	var slope := 0.0 if _train else acos(clampf(get_floor_normal().y, -1.0, 1.0)) if is_on_floor() else 0.0
	var climbing := slope > 0.35
	if climbing:
		speed *= Tuning.stair_speed_mult

	var wish := Basis(Vector3.UP, _yaw) * Vector3(input_dir.x, 0.0, input_dir.y)
	var rate := (Tuning.accel_rate if wish.length_squared() > 0.01 else Tuning.decel_rate) * speed * delta
	velocity.x = move_toward(velocity.x, wish.x * speed, rate)
	velocity.z = move_toward(velocity.z, wish.z * speed, rate)
	if _train:
		velocity.y = 0.0
		if not _seated and not _rising:
			position = _train.clamp_inside(position + velocity * delta, position)
	else:
		velocity.y = -0.1 if is_on_floor() else velocity.y - Tuning.gravity_mps2 * delta
		move_on_path()

	var lean := Input.get_axis("lean_left", "lean_right") if GameState.hold_lean else _lean_toggle
	var surface: StringName = &"madera_hueca" if _train else footstep_detector.current_surface
	camera_rig.update_rig(delta, Vector2(velocity.x, velocity.z).length(), _train != null or is_on_floor(), low, sprinting, climbing, lean, Input.is_action_pressed("focus_zoom"), surface)
	_poll_interactable()

## Prueba la cápsula entera antes de subir. Un muro, un techo o una pendiente fuerte anulan el paso.
func move_on_path() -> void:
	var grounded := is_on_floor()
	var forward := Vector3(velocity.x, 0, velocity.z)
	move_and_slide()
	if not grounded or not is_on_wall() or forward.length_squared() < 0.001:
		return
	var up := Vector3.UP * Tuning.MAX_STEP_M
	var probe := global_transform
	if test_move(probe, up):
		return
	probe.origin += up
	var across := forward.normalized() * Tuning.PLAYER_CAPSULE_RADIUS_M
	if test_move(probe, across):
		return
	probe.origin += across
	if not test_move(probe, -up, _step_hit) or _step_hit.get_normal().y < cos(floor_max_angle):
		return
	var rise := up.y + _step_hit.get_travel().y
	if rise < safe_margin * 2.0:
		return
	global_position = probe.origin + _step_hit.get_travel()
	velocity = forward
	camera_rig.absorb_step(rise)
	apply_floor_snap()

func _update_stamina(delta: float, input_dir: Vector2) -> bool:
	var wants := Input.is_action_pressed("sprint") if GameState.hold_sprint else _sprint_toggled
	var sprinting := wants and not _crouched and input_dir.y < -0.15 and not _exhausted
	if sprinting:
		_stamina = maxf(0.0, _stamina - Tuning.stamina_drain_per_sec * delta)
		_exhausted = _stamina <= 0.0
	else:
		_stamina = minf(Tuning.stamina_max, _stamina + Tuning.stamina_regen_per_sec * delta)
		if _stamina >= Tuning.stamina_exhaust_threshold:
			_exhausted = false
	return sprinting

func _update_capsule(delta: float) -> void:
	var capsule := collision_shape.shape as CapsuleShape3D
	var target := _height(_crouched)
	# Para levantarse tiene que caber: la cápsula prueba el hueco que le falta por encima.
	_no_room = not _crouched and _train == null and capsule.height < target - 0.03 and test_move(global_transform, Vector3.UP * (target - capsule.height))
	if _no_room:
		target = minf(capsule.height, _height(true))
	capsule.height = lerpf(capsule.height, target, minf(delta * Tuning.crouch_smooth, 1.0))
	collision_shape.position.y = capsule.height * 0.5

func _poll_interactable() -> void:
	interact_ray.force_raycast_update()
	var next: Interactable = null
	if interact_ray.is_colliding():
		next = interact_ray.get_collider() as Interactable
		if next and not next.can_interact():
			next = null
	if next == _focused:
		return
	if is_instance_valid(_focused):
		_focused.set_focused(false)
	_focused = next
	if _focused:
		_focused.set_focused(true)
	EventBus.prompt_changed.emit(_focused.action_key if _focused else "")

# --- Consulta para la IA y las pruebas ----------------------------------------------

func get_noise_level() -> float:
	var speed := Vector2(velocity.x, velocity.z).length()
	if speed < 0.2:
		return 0.0
	if is_crouched():
		return Tuning.conductor_hear_crouch_m
	return Tuning.conductor_hear_sprint_m if is_sprinting_now() else Tuning.conductor_hear_walk_m

func is_crouched() -> bool:
	return _crouched or _no_room

## Cansancio de 0 a 1.
func effort() -> float:
	return 1.0 - _stamina / Tuning.stamina_max

func is_sprinting_now() -> bool:
	return Vector2(velocity.x, velocity.z).length() > Tuning.walk_speed_mps + 0.5

func set_scripted_move(dir: Vector2) -> void:
	_scripted_move = dir
