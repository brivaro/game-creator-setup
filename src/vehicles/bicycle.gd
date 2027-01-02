class_name Bicycle
extends Vehicle
## La bici de Mio sigue la vista hacia delante y deja mirar por encima del hombro.
## Solo sirve entre la estación y el mirador: pasados sus límites, te bajas.

const BARS: PackedScene = preload("res://assets/world/props/bicycle_bars.glb")
const CRANK: PackedScene = preload("res://assets/world/props/bicycle_crank.glb")
const HANDS: PackedScene = preload("res://assets/world/props/ride_hands.glb")
const STEER_AXIS: Vector3 = Vector3(0.0, 0.0, -0.44)
const CRANK_AXIS: Vector3 = Vector3(0.0, 0.30, 0.12)
## El sillín queda bajo el jugador.
const AHEAD_M: float = 0.32
## Apoyada en la pata cabra.
const PARKED_TILT: float = 0.13

## Parejas de punto y dirección: si lo sobrepasas hacia ahí, hay que seguir a pie.
@export var limits: PackedVector3Array = PackedVector3Array()
@export var walk_vo: String = ""
## La de la noche de la cosecha no recuerda dónde se quedó ni enseña los mandos.
@export var remembers: bool = true

var _visual: Node3D
var _bars: Node3D
var _crank: Node3D
var _hands: Node3D
var _speed: float = 0.0
var _heading: float = 0.0
var _steer: float = 0.0
var _lean: float = 0.0
var _tick_in: float = 0.0
var _warned: bool = false

func _ready() -> void:
	super._ready()
	_visual = get_node("Visual") as Node3D
	_bars = BARS.instantiate() as Node3D
	_bars.position = STEER_AXIS
	_visual.add_child(_bars)
	_crank = CRANK.instantiate() as Node3D
	_crank.position = CRANK_AXIS
	_visual.add_child(_crank)
	_hands = HANDS.instantiate() as Node3D
	_hands.visible = false
	_bars.add_child(_hands)
	WorldMaterials.apply(_visual)
	for node in _visual.find_children("*", "MeshInstance3D", true, false):
		if not _meshes.has(node):
			_meshes.append(node as MeshInstance3D)
	if remembers:
		add_to_group("day_bike")
	if remembers and GameState.bike_at != Vector3.INF:
		global_position = GameState.bike_at
		rotation.y = GameState.bike_yaw
	_heading = global_rotation.y
	_visual.rotation.z = PARKED_TILT

func body_frame() -> Transform3D:
	return _visual.global_transform

func pedal(side: float) -> Vector3:
	return _crank.transform * Vector3(side * 0.13, -side * 0.165, 0.0)

func elbow(side: float) -> Vector3:
	return _bars.transform * Vector3(side * 0.292, 1.15, 0.640)

func _boarded() -> void:
	_heading = global_rotation.y
	_steer = 0.0
	_lean = 0.0
	_bars.rotation.y = 0.0
	_visual.rotation.z = 0.0
	_speed = 0.0
	_hands.visible = true
	rider.teleport_to(global_position + Basis(Vector3.UP, _heading) * Vector3(0.0, 0.0, AHEAD_M), rad_to_deg(_heading))
	AudioManager.play_at("bike_stand", global_position)
	if remembers:
		EventBus.hint_requested.emit("ui.hint.bike", "whistle", 8.0)

func _left(player: PlayerController) -> void:
	_speed = 0.0
	_hands.visible = false
	_visual.rotation.z = PARKED_TILT
	global_rotation = Vector3(0.0, _heading, 0.0)
	if player:
		if player.is_on_floor():
			_remember_position()
		player.move_and_collide(Basis(Vector3.UP, _heading) * Vector3(-0.62, 0.0, 0.25))
		AudioManager.play_at("bike_stand", global_position)

func _remember_position() -> void:
	if not remembers:
		return
	GameState.bike_at = global_position
	GameState.bike_yaw = _heading

func drive(player: PlayerController, input: Vector2, delta: float) -> void:
	var target := Tuning.bike_speed_mps if input.y < -0.1 else 0.0
	var rate := Tuning.bike_accel_mps2 if input.y < -0.1 else (Tuning.bike_brake_mps2 if input.y > 0.1 else Tuning.bike_coast_mps2)
	_speed = move_toward(_speed, target, rate * delta)
	if absf(input.x) > 0.1:
		player.turn(-input.x * Tuning.bike_turn_rps * delta)
	# Al mirar por encima del hombro solo dirige el manillar.
	var gap := wrapf(player.look_yaw() - _heading, -PI, PI)
	var back := smoothstep(Tuning.BIKE_FOLLOW_RAD, Tuning.BIKE_LOOK_BACK_RAD, absf(gap))
	var aim := lerpf(gap, -input.x * Tuning.bike_turn_rps / 2.6, back)
	_steer = lerpf(_steer, clampf(aim, -0.75, 0.75), 1.0 - exp(-8.0 * delta))
	var turned := _steer * minf(1.0, _speed / 2.2) * 2.6 * delta
	_heading += turned
	_lean = lerpf(_lean, clampf(turned / delta * _speed * 0.045, -0.22, 0.22), 1.0 - exp(-5.0 * delta))

	var ahead := Basis(Vector3.UP, _heading)
	var fall := -0.1 if player.is_on_floor() else player.velocity.y - Tuning.gravity_mps2 * delta
	player.velocity = ahead * Vector3(0.0, 0.0, -_speed) + Vector3(0.0, fall, 0.0)
	player.move_on_path()
	var real := player.get_real_velocity()
	_speed = minf(_speed, Vector2(real.x, real.z).length() + 0.8)

	global_transform = Transform3D(ahead, player.global_position + ahead * Vector3(0.0, 0.0, -AHEAD_M))
	# También se guarda al cruzar un punto de control pedaleando.
	if player.is_on_floor():
		_remember_position()
	_visual.rotation.z = _lean
	_bars.rotation.y = _steer * 0.8
	if input.y < -0.1:
		_crank.rotation.x -= _speed * 2.4 * delta
	_tick_sound(delta, input.y < -0.1)
	_check_limits(player)

## Pedaleando suena la cadena; sin pedalear, el trinquete.
func _tick_sound(delta: float, pedalling: bool) -> void:
	if _speed < 0.3:
		return
	_tick_in -= delta
	if _tick_in <= 0.0:
		_tick_in = (1.9 if pedalling else 0.62) / maxf(_speed, 1.0)
		AudioManager.play_at("bike_chain" if pedalling else "bike_tick", global_position, 14.0)

func ring() -> void:
	AudioManager.play_at("bike_bell", global_position + Vector3.UP, 60.0)
	EventBus.story_event.emit("bike_bell")

func _check_limits(player: PlayerController) -> void:
	for i in range(0, limits.size(), 2):
		var offset := player.global_position - limits[i]
		# La línea de la estación también cruza la carretera doscientos metros después.
		if offset.length_squared() <= Tuning.BIKE_LIMIT_RADIUS_M ** 2 and offset.dot(limits[i + 1]) > 0.0:
			player.global_position -= limits[i + 1] * 0.25
			if not _warned:
				_warned = true
				EventBus.vo_line_requested.emit("speaker.protagonist", walk_vo)
			leave()
			return
