class_name LimbIK
extends RefCounted
## Brazos y piernas de dos huesos: dónde queda el codo o la rodilla para que la punta llegue a un sitio, y qué giro lleva cada hueso.

## Articulación intermedia entre a y b, con tramos de largo upper y lower, doblando hacia bend. Si b queda lejos, la extremidad se estira.
static func joint(a: Vector3, b: Vector3, upper: float, lower: float, bend: Vector3) -> Vector3:
	var line := b - a
	var dist := clampf(line.length(), absf(upper - lower) + 0.002, upper + lower - 0.0004)
	var dir := line.normalized()
	var along := (upper * upper - lower * lower + dist * dist) / (2.0 * dist)
	var side := (bend - dir * bend.dot(dir)).normalized()
	return a + dir * along + side * sqrt(maxf(0.0, upper * upper - along * along))

## Giro que lleva un hueso de su dirección de reposo a dir, sin torcer la bisagra (el eje por el que dobla).
static func aim(rest_dir: Vector3, rest_hinge: Vector3, dir: Vector3, hinge: Vector3) -> Quaternion:
	return (frame(dir, hinge) * frame(rest_dir, rest_hinge).transposed()).get_rotation_quaternion()

## Base con el eje Y en dir y el X lo más cerca posible de hinge.
static func frame(dir: Vector3, hinge: Vector3) -> Basis:
	var y := dir.normalized()
	var z := hinge.cross(y).normalized()
	return Basis(y.cross(z), y, z)

## Bisagra de una extremidad ya doblada: perpendicular al plano que forman sus dos tramos.
static func hinge_of(a: Vector3, mid: Vector3, b: Vector3, bend: Vector3) -> Vector3:
	var flat := (b - a).cross(bend)
	return flat.normalized() if flat.length_squared() > 0.000001 else (mid - a).cross(Vector3.UP).normalized()
