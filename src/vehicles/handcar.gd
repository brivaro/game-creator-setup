class_name Handcar
extends Vehicle
## Vagoneta de palanca del túnel. Corre más que él, pero tarda en arrancar y se la oye desde cualquier parte.

const LEVER: PackedScene = preload("res://assets/world/props/handcar_lever.glb")
const LEVER_AXIS: Vector3 = Vector3(0.0, 1.12, 0.0)
const DECK_M: float = 0.53
const STAND_BACK_M: float = 0.78

## Recorrido sobre los raíles, en coordenadas del mundo.
@export var path: PackedVector3Array = PackedVector3Array()
@export var start_vo: String = ""

var _curve := Curve3D.new()
var _at: float = 0.0
var _speed: float = 0.0
var _phase: float = 0.0
var _lever: Node3D
var _spoken: bool = false

func _ready() -> void:
	super._ready()
	_curve.bake_interval = 0.5
	for p in path:
		_curve.add_point(p)
	_lever = LEVER.instantiate() as Node3D
	_lever.position = LEVER_AXIS
	var visual := get_node("Visual") as Node3D
	visual.add_child(_lever)
	WorldMaterials.apply(visual)
	_place()

func _boarded() -> void:
	rider.teleport_to(_seat(), rad_to_deg(global_rotation.y))
	EventBus.hint_requested.emit("ui.hint.handcar", "move_forward", 6.0)
	if not _spoken:
		_spoken = true
		EventBus.vo_line_requested.emit("speaker.protagonist", start_vo)

func _left(player: PlayerController) -> void:
	_speed = 0.0
	if player == null:
		# Quien la condujo ha reaparecido más atrás: vuelve a su sitio para poder intentarlo otra vez.
		_at = 0.0
		_place()

func drive(player: PlayerController, input: Vector2, delta: float) -> void:
	var pumping := input.y < -0.1
	_speed = move_toward(_speed, Tuning.handcar_speed_mps if pumping else 0.0, (Tuning.handcar_accel_mps2 if pumping else 1.4) * delta)
	var before := _phase
	_phase += _speed * delta * 0.42
	if _speed > 0.4 and floorf(_phase * 2.0) != floorf(before * 2.0):
		AudioManager.play_at("handcar", global_position, 60.0)
		get_tree().call_group("conductor", "hear_handcar", global_position)
	_lever.rotation.x = sin(_phase * TAU) * 0.34
	_at += _speed * delta
	_place()
	player.global_position = _seat()
	player.velocity = -global_basis.z * _speed
	if _at >= _curve.get_baked_length() - 0.05:
		AudioManager.play_at("lever", global_position)
		EventBus.camera_shake_requested.emit(0.3)
		leave()
		# Tope de vía: ya no va a ningún sitio.
		enabled = false

func _place() -> void:
	var length := _curve.get_baked_length()
	_at = clampf(_at, 0.0, length)
	var here := _curve.sample_baked(_at)
	var ahead := _curve.sample_baked(minf(_at + 0.8, length))
	var behind := _curve.sample_baked(maxf(_at - 0.8, 0.0))
	global_transform = Transform3D(Basis.looking_at((ahead - behind).normalized(), Vector3.UP), here)

func _seat() -> Vector3:
	return global_transform * Vector3(0.0, DECK_M, STAND_BACK_M)
