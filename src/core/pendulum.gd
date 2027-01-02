class_name Pendulum
extends RefCounted
## Peso que cuelga de un punto y llega tarde a todo lo que ese punto hace: un farol, un brazo flojo, una coleta.
## Se calcula en el mundo, así que un frenazo o un giro lo mueven sin decírselo.

const STEP_SEC: float = 1.0 / 90.0
const GRAVITY: float = 9.8
const SPEED_LIMIT: float = 12.0

var _at: Vector3 = Vector3.ZERO
var _vel: Vector3 = Vector3.ZERO
var _length: float = 0.0
var _pivot: Vector3 = Vector3.ZERO

## Dirección en la que cuelga ahora. rest: hacia dónde tira su forma; stiff: cuánto (0, solo el peso).
func swing(delta: float, pivot: Vector3, length_m: float, rest: Vector3, stiff: float, damp: float) -> Vector3:
	if _length == 0.0 or pivot.distance_squared_to(_pivot) > 1.0:
		_at = pivot + rest * length_m
		_vel = Vector3.ZERO
		_pivot = pivot
	_length = length_m
	var from := _pivot
	var steps := clampi(ceili(delta / STEP_SEC - 0.01), 1, 6)
	var h := delta / steps
	# Se frena respecto a la mano que lo lleva: a velocidad constante cuelga a plomo.
	var carried := (pivot - from) / delta
	for i in steps:
		var hook := from.lerp(pivot, float(i + 1) / steps)
		_vel.y -= GRAVITY * h
		_vel += (hook + rest * length_m - _at) * (stiff * h)
		_vel = carried + (_vel - carried) / (1.0 + damp * h)
		var next := _at + _vel * h
		next = hook + (next - hook).normalized() * length_m
		_vel = ((next - _at) / h).limit_length(SPEED_LIMIT)
		_at = next
	_pivot = pivot
	return (_at - pivot) / length_m

func forget() -> void:
	_length = 0.0

func push(speed: Vector3) -> void:
	_vel += speed
