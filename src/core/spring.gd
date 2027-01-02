class_name Spring
extends RefCounted
## Muelle amortiguado para dar peso a un movimiento: llega tarde, se pasa y vuelve. Estable con cualquier paso de tiempo.

var at: Vector3 = Vector3.ZERO
var vel: Vector3 = Vector3.ZERO

func _init(start: Vector3 = Vector3.ZERO) -> void:
	at = start

## hz: veces que oscilaría por segundo. damp: 1 llega sin rebotar, 0,2 tarda en calmarse.
func pull(goal: Vector3, hz: float, damp: float, delta: float) -> Vector3:
	var w := TAU * hz
	var push := delta * w * w
	var f := 1.0 + 2.0 * delta * damp * w
	var det := 1.0 / (f + delta * push)
	var next := (at * f + vel * delta + goal * (delta * push)) * det
	vel = (vel + (goal - at) * push) * det
	at = next
	return at

func kick(push: Vector3) -> void:
	vel += push

func reset(where: Vector3) -> void:
	at = where
	vel = Vector3.ZERO
