class_name WorldData
extends RefCounted
## Datos generados del mundo (assets/world/world.json): recorrido, horas, capítulos, vías, animales.

const PATH: String = "res://assets/world/world.json"
const SEARCH_M: float = 26.0
## Más lejos que esto del tramo se está en otra parte del pueblo: los metros no cambian.
const OFF_ROUTE_M: float = 40.0

var raw: Dictionary = {}
var route: PackedVector3Array = PackedVector3Array()
var route_s: PackedFloat32Array = PackedFloat32Array()
var tod_keys: Array[Dictionary] = []
var chapters: Array[Dictionary] = []
var checkpoints: Array[Dictionary] = []
var moon_azimuth: float = 0.0
var moon_elevation: float = 45.0

func _init() -> void:
	raw = (load(PATH) as JSON).data as Dictionary
	for item: Variant in raw["route"] as Array:
		var p := item as Array
		route.append(Vector3(p[0], p[1], p[2]))
		route_s.append(float(p[3]))
	for item: Variant in raw["tod"] as Array:
		tod_keys.append(item as Dictionary)
	for item: Variant in raw["chapters"] as Array:
		chapters.append(item as Dictionary)
	for item: Variant in raw["checkpoints"] as Array:
		checkpoints.append(item as Dictionary)
	var moon: Dictionary = raw["moon"] as Dictionary
	moon_azimuth = float(moon["az"])
	moon_elevation = float(moon["el"])

static func to_vec3(value: Variant) -> Vector3:
	var a := value as Array
	return Vector3(a[0], a[1], a[2])

static func to_path(value: Variant) -> PackedVector3Array:
	var out := PackedVector3Array()
	for item: Variant in value as Array:
		out.append(to_vec3(item))
	return out

## Metros recorridos más cercanos a pos, buscando solo alrededor de near_s para no saltar a otro tramo.
func project(pos: Vector3, near_s: float) -> float:
	var best := near_s
	var best_d := INF
	var first := maxi(0, route_s.bsearch(near_s - SEARCH_M) - 1)
	var last := mini(route.size() - 1, route_s.bsearch(near_s + SEARCH_M, false))
	for i in range(first, last):
		var c := Geometry3D.get_closest_point_to_segment(pos, route[i], route[i + 1])
		var d := c.distance_squared_to(pos)
		if d < best_d:
			best_d = d
			var length := route[i].distance_to(route[i + 1])
			best = route_s[i] + (route[i].distance_to(c) / length if length > 0.001 else 0.0) * (route_s[i + 1] - route_s[i])
	return best if best_d < OFF_ROUTE_M * OFF_ROUTE_M else near_s

func checkpoint(id: String) -> Dictionary:
	for cp in checkpoints:
		if str(cp["id"]) == id:
			return cp
	return checkpoints[0]
