class_name GazeStatue
extends Node3D
## Figura que solo se mueve cuando no la miras.
## "player": se gira hacia ti (espantapájaros). "objective": mira al siguiente farol (jizos del laberinto).

@export var mode: String = "player"
@export var wake_flag: String = ""
@export var group_id: String = ""
## Sitios por los que se va arrimando, en coordenadas del mundo, desde el suyo hasta el último.
@export var creep: PackedVector3Array = PackedVector3Array()
## Lo que se dice al descubrirla en su último sitio.
@export var creep_vo: String = ""

const CHECK_EVERY: float = 0.35
const MAX_DIST: float = 70.0
const CHEST: Vector3 = Vector3(0.0, 1.2, 0.0)

var _in: float = 0.0
var _step: int = 0
var _rest: float = 0.0

func _ready() -> void:
	while _step + 1 < creep.size() and GameState.has_flag(_flag(_step + 1)):
		_step += 1
	if _step > 0:
		global_position = creep[_step]
		reset_physics_interpolation()

func _process(delta: float) -> void:
	_in -= delta
	_rest -= delta
	if _in > 0.0 or not GameState.in_gameplay or not GameState.has_flag(wake_flag):
		return
	_in = CHECK_EVERY + randf() * 0.2
	visible = not GameState.off_duty(self)
	if not visible:
		return
	var camera := get_viewport().get_camera_3d()
	if camera == null:
		return
	var away := camera.global_position.distance_to(global_position)
	if away > MAX_DIST:
		return
	if camera.is_position_in_frustum(global_position + CHEST):
		if _step > 0 and _step == creep.size() - 1 and away < Tuning.CREEP_SEEN_M:
			EventBus.vo_line_requested.emit("speaker.protagonist", creep_vo)
		return
	if _step + 1 < creep.size() and _rest <= 0.0 and away > Tuning.CREEP_MIN_M and not camera.is_position_in_frustum(creep[_step + 1] + CHEST):
		_come_closer(away)
	var target := camera.global_position
	if mode == "objective":
		var found: Node3D = null
		for node in get_tree().get_nodes_in_group("stone_lanterns"):
			var lantern := node as StoneLantern
			if not lantern.is_lit() and (found == null or lantern.global_position.distance_to(global_position) < found.global_position.distance_to(global_position)):
				found = lantern
		if found == null:
			return
		target = found.global_position
	face(target)

func face(at: Vector3) -> void:
	var dir := at - global_position
	rotation.y = atan2(dir.x, dir.z)

func _come_closer(away: float) -> void:
	_step += 1
	_rest = randf_range(Tuning.CREEP_REST_SEC, Tuning.CREEP_REST_SEC * 1.8)
	global_position = creep[_step]
	reset_physics_interpolation()
	GameState.set_flag(_flag(_step))
	if away < Tuning.CREEP_HEARD_M:
		AudioManager.play_at("straw", global_position + CHEST, Tuning.CREEP_HEARD_M)

func _flag(step: int) -> String:
	return "creep_%s_%d" % [name, step]
