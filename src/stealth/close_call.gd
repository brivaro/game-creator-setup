class_name CloseCall
extends RefCounted
## Busca justo donde estás. Se calla, se acerca, corre la puerta si la hay, alarga la mano hasta casi tocarte y la retira.
## Si te mueves o hay luz, te ha encontrado. Lo usan la visita de la casa y cualquier Revisor que registre un escondite.

enum Result { GOING, FOUND, OVER }

var _mover: Node3D
var _figure: ConductorFigure
var _player: PlayerController
var _door: SlatDoor
var _shelter: SlatDoor
var _time: float = 0.0
var _from: Transform3D
var _stand: Vector3
var _marks: Dictionary = {}

## mover es el nodo que se desplaza por el suelo: el propio Revisor, o su figura en la visita.
func _init(mover: Node3D, figure: ConductorFigure, player: PlayerController, door: SlatDoor = null) -> void:
	_mover = mover
	_figure = figure
	_player = player
	_shelter = door
	_door = door if door and door.is_shut() else null
	_from = mover.global_transform
	_stand = _stand_point()

## ¿Hay sitio para plantarse delante? Con la puerta cerrada el hueco es el de la puerta.
static func fits(mover: Node3D, player: PlayerController, door: SlatDoor = null) -> bool:
	if door and door.is_shut():
		return true
	var eye := player.camera_rig.camera.global_position
	var to := Vector3(eye.x, mover.global_position.y, eye.z) - mover.global_position
	if to.length() < 0.5 or to.length() > Tuning.CLOSE_CALL_RANGE_M:
		return false
	var chest := Vector3.UP * 0.9
	var ray := PhysicsRayQueryParameters3D.create(mover.global_position + chest, mover.global_position + to - to.normalized() * 0.5 + chest, 1)
	return mover.get_world_3d().direct_space_state.intersect_ray(ray).is_empty()

func _stand_point() -> Vector3:
	var floor_y := _mover.global_position.y
	var at: Vector3
	if _door:
		at = _door.gap(Tuning.CLOSE_CALL_GAP, 0.0) + _door.outward() * Tuning.CLOSE_CALL_DOOR_M
	else:
		var eye := _player.camera_rig.camera.global_position
		var away := Vector3(_mover.global_position.x - eye.x, 0.0, _mover.global_position.z - eye.z).normalized()
		at = eye + away * Tuning.CLOSE_CALL_STAND_M
	return Vector3(at.x, floor_y, at.z)

## Cuánto aprieta, de 0 a 1, para el latido y los bordes de la pantalla.
func dread() -> float:
	return lerpf(0.35, 0.95, smoothstep(0.0, _start_back(), _time)) if _time < _start_back() else lerpf(0.95, 0.2, smoothstep(_start_back(), _end(), _time))

func _start_reach() -> float:
	return Tuning.CLOSE_CALL_LISTEN_SEC + (Tuning.CLOSE_CALL_OPEN_SEC if _door else 0.4)

func _start_back() -> float:
	return _start_reach() + Tuning.CLOSE_CALL_REACH_SEC + Tuning.CLOSE_CALL_HOLD_SEC

func _end() -> float:
	return _start_back() + Tuning.CLOSE_CALL_BACK_SEC

func tick(delta: float) -> int:
	_time += delta
	var eye := _player.camera_rig.camera.global_position
	if _once("hush", 0.0):
		AudioManager.hush(_end() + 0.5)
		EventBus.close_call.emit(true)
		_figure.hold("listen", 3.0)
	_face(eye, delta)
	_figure.watch(eye)
	var walk := smoothstep(Tuning.CLOSE_CALL_LISTEN_SEC * 0.5, _start_reach(), _time) * (1.0 - smoothstep(_start_back(), _end(), _time))
	_mover.global_position = _from.origin.lerp(_stand, walk)
	if _door and _once("nails", Tuning.CLOSE_CALL_LISTEN_SEC * 0.55):
		AudioManager.play_at("con_nails", _door.gap(0.0, 1.1), 10.0)
	if _door and _once("open", Tuning.CLOSE_CALL_LISTEN_SEC):
		_door.grab(true)
		_door.push(Tuning.CLOSE_CALL_GAP, Tuning.CLOSE_CALL_OPEN_SEC)
	if _door and _marks.has("open") and _door.resisted:
		_finish()
		return Result.OVER
	# Se arrodilla para abrir, como pide la educación, y la cara baja hasta la altura de quien está agachado.
	if _once("kneel", Tuning.CLOSE_CALL_LISTEN_SEC * 0.8):
		_figure.hold("seiza", 1.5)
	if _once("lean", _start_reach() - 0.3):
		AudioManager.play_at("con_breath", _figure.face_position(), 8.0)
	_reach(eye)
	# Un respiro al principio para dejar de andar; desde ahí, quieto y a oscuras.
	if _time > Tuning.CLOSE_CALL_GRACE_SEC and _time < _start_back() + 0.4 and _gave_away():
		_finish()
		return Result.FOUND
	if _once("back", _start_back()):
		_figure.click()
		_figure.hold("", 2.0)
		AudioManager.play_at("punch", _figure.face_position(), 14.0)
	if _door and _once("shut", _start_back() + 0.7):
		_door.grab(false)
		_door.push(0.0, Tuning.CLOSE_CALL_BACK_SEC)
	if _time < _end():
		return Result.GOING
	_finish()
	return Result.OVER

## La mano entra despacio, se queda a un palmo de tu cara y se va.
func _reach(eye: Vector3) -> void:
	var near := smoothstep(_start_reach(), _start_reach() + Tuning.CLOSE_CALL_REACH_SEC, _time) * (1.0 - smoothstep(_start_back(), _start_back() + 0.9, _time))
	if near <= 0.0:
		_figure.stare(0.0)
		_figure.reach("r", eye, Vector3.FORWARD, 0.0)
		return
	var mouth := _door.gap(Tuning.CLOSE_CALL_GAP, 0.0) if _door else _mover.global_position
	var away := (Vector3(mouth.x, eye.y - 0.05, mouth.z) - eye).normalized()
	var tremble := Vector3(sin(_time * 9.0), sin(_time * 7.3 + 1.0), 0.0) * 0.006 * near
	_figure.reach("r", eye + away * lerpf(0.95, Tuning.CLOSE_CALL_TOUCH_M, near) + Vector3.DOWN * 0.075 * near + tremble, -away, near)
	_figure.stare(near, 0.22 * near)

func _gave_away() -> bool:
	if _shelter and GameState.is_hidden and _shelter.openness() < Tuning.CLOSE_CALL_GAP - 0.01:
		return false
	var moving := Vector2(_player.velocity.x, _player.velocity.z).length() > Tuning.CLOSE_CALL_STILL_MPS
	return moving or GameState.lantern_on or not GameState.is_hidden

func _face(eye: Vector3, delta: float) -> void:
	var dir := eye - _mover.global_position
	_mover.global_rotation.y = lerp_angle(_mover.global_rotation.y, atan2(-dir.x, -dir.z), minf(delta * 3.5, 1.0))

func _once(mark: String, at: float) -> bool:
	if _time < at or _marks.has(mark):
		return false
	_marks[mark] = true
	return true

func cancel() -> void:
	_finish()

func _finish() -> void:
	if _door:
		_door.grab(false)
	_figure.let_go()
	EventBus.close_call.emit(false)
