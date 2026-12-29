class_name IntroDirector
extends Node3D
## Cámara del menú y plano continuo de inicio: sobrevuela la costa, alcanza el tren, entra por la ventanilla
## del lado del mar y termina sentada en el asiento del jugador.

const MENU_EYE: Vector3 = Vector3(66.0, 21.0, 1172.0)
const MENU_LOOK: Vector3 = Vector3(6.0, 12.0, 930.0)
const LOOP_FROM_Z: float = 1268.0
const LOOP_TO_Z: float = 742.0
const FLY_SEC: float = 11.0
const OUTSIDE: Vector3 = Vector3(8.0, 3.0, 7.0)
const WINDOW: Vector3 = Vector3(1.75, 1.42, 0.95)

var _camera: Camera3D
var _train: TrainRig
var _time: float = 0.0
var _fly: float = -1.0
var _seat: Vector3
var _seat_yaw: float
var _from: Transform3D

func show_menu(train: TrainRig) -> void:
	_train = train
	_camera = Camera3D.new()
	_camera.fov = 52.0
	_camera.near = 0.05
	_camera.far = 6000.0
	_camera.cull_mask = 0xFFFFF & ~PlayerController.HIDDEN_LAYERS
	_camera.physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_ON
	add_child(_camera)
	_camera.make_current()
	_train.place(_train.metres_at(1120.0))
	_train.depart(9.0)
	_train.speed = 9.0
	_camera.global_transform = _menu_pose()
	_camera.reset_physics_interpolation()

## Termina cuando la cámara queda en el asiento. Mantener «interactuar» acelera el plano.
func fly_into(train: TrainRig, seat_eye: Vector3, seat_yaw_deg: float) -> void:
	_train = train
	_seat = seat_eye
	_seat_yaw = deg_to_rad(seat_yaw_deg)
	_from = _camera.global_transform
	# El tren sale del túnel del sur mientras la cámara baja a buscarlo.
	_train.place(_train.metres_at(LOOP_FROM_Z))
	_train.depart(8.0)
	_train.speed = 8.0
	_fly = 0.0
	while _fly < 1.0:
		await get_tree().physics_frame

func tick(delta: float) -> void:
	_time += delta
	if _fly < 0.0:
		# El tren da vueltas: desaparece dentro de un túnel y vuelve a salir por el otro.
		if _train.global_position.z < LOOP_TO_Z:
			_train.place(_train.metres_at(LOOP_FROM_Z))
		_camera.global_transform = _menu_pose()
		return
	_fly = minf(1.0, _fly + delta / FLY_SEC * (3.0 if Input.is_action_pressed("interact") else 1.0))
	_camera.fov = lerpf(52.0, Tuning.camera_fov_base, smoothstep(0.3, 1.0, _fly))
	var rig := _train.global_transform
	if _fly < 0.55:
		var t := smoothstep(0.0, 1.0, _fly / 0.55)
		var pos := _from.origin.lerp(rig * OUTSIDE, t)
		pos.y += sin(t * PI) * 2.0
		var aim := Transform3D(Basis.IDENTITY, pos).looking_at(rig * Vector3(0.0, 1.3, 0.0), Vector3.UP)
		var turn := _from.basis.get_rotation_quaternion().slerp(aim.basis.get_rotation_quaternion(), smoothstep(0.0, 0.45, t))
		_camera.global_transform = Transform3D(Basis(turn), pos)
		return
	var k := (_fly - 0.55) / 0.45
	var local: Vector3
	if k < 0.55:
		local = OUTSIDE.lerp(WINDOW, smoothstep(0.0, 1.0, k / 0.55))
	else:
		local = WINDOW.lerp(_seat, smoothstep(0.0, 1.0, (k - 0.55) / 0.45))
	# Entra mirando al asiento vacío, recorre el vagón con la vista y acaba de cara al mar.
	var look_seat := Transform3D(Basis.IDENTITY, OUTSIDE).looking_at(Vector3(0.0, 1.3, 0.0), Vector3.UP).basis.get_euler()
	var yaw := lerpf(look_seat.y, PI * 0.5, smoothstep(0.0, 0.5, k))
	yaw = lerpf(yaw, _seat_yaw, smoothstep(0.56, 1.0, k))
	var pitch := lerpf(look_seat.x, 0.0, smoothstep(0.0, 0.5, k))
	_camera.global_transform = rig * Transform3D(Basis.from_euler(Vector3(pitch, yaw, 0.0)), local)

func _menu_pose() -> Transform3D:
	var drift := Vector3(sin(_time * 0.11) * 3.0, sin(_time * 0.17) * 0.8, cos(_time * 0.09) * 2.2)
	return Transform3D(Basis.IDENTITY, MENU_EYE + drift).looking_at(MENU_LOOK + drift * 0.4, Vector3.UP)
