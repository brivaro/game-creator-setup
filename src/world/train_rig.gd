class_name TrainRig
extends Node3D
## Vagón de la línea Shiokaze sobre su vía real, curva incluida.
## Llega, abre la puerta del andén, espera a que el jugador baje y se marcha.

signal arrived()
signal player_left()

const CAR: PackedScene = preload("res://assets/world/models/train_car.glb")
const DOOR_L: PackedScene = preload("res://assets/world/models/train_door_l.glb")
const STRAP: PackedScene = preload("res://assets/world/models/strap.glb")
const DOOR_Z: Array[float] = [-3.9, 3.9]
const DOOR_HALF: float = 0.48
const HALF_LEN: float = 7.0
const BOGIE_M: float = 4.7
## Luz artificial tenue: de día el vagón lo ilumina el sol que entra por las ventanillas.
const LAMP_ENERGY: float = 0.28

@export var floor_height: float = 0.95

var speed: float = 0.0
var cruise: float = 7.6
## Marcha atrás: así se aleja del andén el tren del mar.
var reverse: bool = false

var _curve := Curve3D.new()
var _at: float = 0.0
var _stop_at: float = INF
var _doors: Array[Node3D] = []
var _door_amount: float = 0.0
var _straps: Array[Node3D] = []
var _lights: Array[OmniLight3D] = []
var _time: float = 0.0
var _joint_m: float = 0.0
var _doors_open: bool = false
var _loop: AudioStreamPlayer3D
var _blackout: float = 0.0
## Lo que sube la luz de dentro sobre la normal.
var _glow: float = 1.0

func setup(path: PackedVector3Array) -> void:
	_curve.bake_interval = 1.0
	for p in path:
		_curve.add_point(p)
	var car := CAR.instantiate() as Node3D
	add_child(car)
	for z in DOOR_Z:
		var door := DOOR_L.instantiate() as Node3D
		door.position = Vector3(0.0, 0.0, z)
		add_child(door)
		_doors.append(door)
	for i in 14:
		for side: float in [-1.0, 1.0]:
			var strap := STRAP.instantiate() as Node3D
			strap.position = Vector3(0.66 * side, 2.085, -5.2 + float(i) * 0.86)
			add_child(strap)
			_straps.append(strap)
	WorldMaterials.apply(self)
	for z: float in [-3.6, 0.0, 3.6]:
		var light := OmniLight3D.new()
		light.position = Vector3(0.0, 1.85, z)
		light.light_color = Color(1.0, 0.91, 0.76)
		light.light_energy = LAMP_ENERGY
		light.omni_range = 5.0
		light.omni_attenuation = 1.2
		add_child(light)
		_lights.append(light)
	add_child(_make_dust())
	_loop = AudioStreamPlayer3D.new()
	_loop.bus = &"SFX"
	_loop.unit_size = 9.0
	_loop.max_distance = 260.0
	_loop.stream = AudioManager.stream("train_loop")
	add_child(_loop)

## Motas de polvo que brillan al cruzar los haces de sol.
func _make_dust() -> GPUParticles3D:
	var dust := GPUParticles3D.new()
	dust.amount = 90
	dust.lifetime = 8.0
	dust.preprocess = 8.0
	dust.local_coords = true
	dust.visibility_aabb = AABB(Vector3(-1.5, 0.0, -7.0), Vector3(3.0, 2.6, 14.0))
	var motion := ParticleProcessMaterial.new()
	motion.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_BOX
	motion.emission_box_extents = Vector3(1.1, 0.8, 5.5)
	motion.emission_shape_offset = Vector3(0.0, 1.15, 0.0)
	motion.spread = 180.0
	motion.initial_velocity_min = 0.01
	motion.initial_velocity_max = 0.05
	motion.gravity = Vector3(0.0, -0.006, 0.0)
	dust.process_material = motion
	var speck := QuadMesh.new()
	speck.size = Vector2(0.006, 0.006)
	var mat := StandardMaterial3D.new()
	mat.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED
	mat.albedo_color = Color(1.0, 0.95, 0.82)
	mat.roughness = 1.0
	speck.material = mat
	dust.draw_pass_1 = speck
	return dust

## Coloca el vagón a metres del inicio de su vía.
func place(distance_m: float) -> void:
	_at = clampf(distance_m, HALF_LEN, _curve.get_baked_length() - HALF_LEN)
	_apply_pose()
	reset_physics_interpolation()

func depart(target_speed: float, stop_metres: float = INF) -> void:
	cruise = target_speed
	_stop_at = stop_metres
	if not _loop.playing:
		_loop.play(randf() * 2.0)

func metres() -> float:
	return _at

## Distancia sobre la vía del punto con esa coordenada z (o x si along_x).
func metres_at(value: float, along_x: bool = false) -> float:
	for i in range(0, int(_curve.get_baked_length())):
		var p := _curve.sample_baked(float(i))
		if (p.x <= value) if along_x else (p.z <= value):
			return float(i)
	return _curve.get_baked_length()

func set_doors(open: bool) -> void:
	if open != _doors_open:
		_doors_open = open
		AudioManager.play_at("train_door", global_position + Vector3(0.0, 1.5, 0.0), 30.0)

func set_blackout(amount: float) -> void:
	_blackout = amount

## Enciende el vagón por dentro hasta que la luz sale por las puertas.
func warm_up(times: float, seconds: float) -> void:
	create_tween().tween_property(self, "_glow", times, seconds).set_trans(Tween.TRANS_SINE)

## Mantiene al jugador en el pasillo; con las puertas abiertas le deja salir por ellas.
func clamp_inside(wanted: Vector3, before: Vector3) -> Vector3:
	var out := wanted
	out.y = 0.0
	out.z = clampf(out.z, -5.45, 6.55)
	var in_door := _door_amount > 0.8 and absf(absf(before.z) - 3.9) < DOOR_HALF
	if in_door and out.x < -0.72:
		out.z = clampf(out.z, signf(before.z) * 3.9 - DOOR_HALF, signf(before.z) * 3.9 + DOOR_HALF)
	var vestibule := absf(absf(out.z) - 3.9) < 0.62
	out.x = clampf(out.x, -1.9 if in_door else (-1.0 if vestibule else -0.52), 1.0 if vestibule else 0.52)
	if out.x < -1.75:
		player_left.emit()
	return out

func _physics_process(delta: float) -> void:
	_time += delta
	var remaining := _stop_at - _at
	var target := cruise
	if remaining < INF:
		# Frenada suave: velocidad compatible con detenerse a 0,42 m/s² en el punto de parada.
		target = minf(cruise, sqrt(maxf(0.0, 2.0 * 0.42 * remaining)))
	speed = move_toward(speed, target, delta * (0.55 if target > speed else 1.2))
	if remaining < 0.04 and speed > 0.0:
		speed = 0.0
		cruise = 0.0
		_at = _stop_at
		_stop_at = INF
		arrived.emit()
	if speed > 0.0:
		_at = clampf(_at + speed * delta * (-1.0 if reverse else 1.0), HALF_LEN, _curve.get_baked_length() - HALF_LEN)
		_joint_m += speed * delta
		if _joint_m > 12.5:
			_joint_m = 0.0
			if get_node_or_null("Player"):
				EventBus.camera_shake_requested.emit(0.10)
		_apply_pose()
	_door_amount = move_toward(_door_amount, 1.0 if _doors_open else 0.0, delta * 0.9)
	for i in _doors.size():
		_doors[i].position.z = DOOR_Z[i] + 1.18 * smoothstep(0.0, 1.0, _door_amount)
	var ratio := clampf(speed / 8.0, 0.0, 1.0)
	for i in _straps.size():
		_straps[i].rotation = Vector3(-0.10 * clampf(target - speed, -1.0, 1.0) + cos(_time * 1.7 + float(i) * 0.4) * 0.03 * ratio, 0.0, sin(_time * 2.3 + float(i) * 0.37) * (0.02 + 0.12 * ratio))
	for i in _lights.size():
		var flick := 1.0 if _blackout <= 0.0 else (1.0 - _blackout) * (0.4 + 0.6 * float(sin(_time * 31.0 + float(i) * 2.0) > -0.3))
		_lights[i].light_energy = LAMP_ENERGY * flick * _glow
	_loop.pitch_scale = lerpf(0.55, 1.05, ratio)
	_loop.volume_db = lerpf(-34.0, -7.0, sqrt(ratio))

func _apply_pose() -> void:
	var front := _curve.sample_baked(minf(_at + BOGIE_M, _curve.get_baked_length()), true)
	var back := _curve.sample_baked(maxf(_at - BOGIE_M, 0.0), true)
	var dir := front - back
	position = (front + back) * 0.5 + Vector3(0.0, floor_height, 0.0)
	rotation = Vector3(atan2(dir.y, Vector2(dir.x, dir.z).length()), atan2(-dir.x, -dir.z), 0.0)
