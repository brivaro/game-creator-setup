class_name FlagMover
extends Node3D
## Puerta, barrera o verja: se mueve al activarse una bandera y puede volver con otra.

@export var flag: String = ""
@export var revert_flag: String = ""
@export var move_offset: Vector3 = Vector3.ZERO
@export var turn_deg: Vector3 = Vector3.ZERO
@export var pivot: Vector3 = Vector3.ZERO
@export var duration: float = 1.2
@export var sfx: String = "door"

var _home: Transform3D
var _amount: float = 0.0
var _tween: Tween

func _ready() -> void:
	_home = transform
	if GameState.has_flag(flag) and (revert_flag.is_empty() or not GameState.has_flag(revert_flag)):
		_pose(1.0)
	EventBus.flag_set.connect(_on_flag)

func _on_flag(name_: String) -> void:
	if name_ == flag:
		_go(1.0)
	elif not revert_flag.is_empty() and name_ == revert_flag:
		_go(0.0)

## Al terminar un cierre temporal, conserva el desbloqueo del puzle.
func release_barrier(instant: bool) -> void:
	if not GameState.has_flag(flag) or _amount >= 1.0:
		return
	if instant:
		_pose(1.0)
	else:
		_go(1.0)

func _go(target: float) -> void:
	AudioManager.play_at(sfx, global_position)
	if _tween and _tween.is_valid():
		_tween.kill()
	_tween = create_tween().set_process_mode(Tween.TWEEN_PROCESS_PHYSICS).set_trans(Tween.TRANS_CUBIC).set_ease(Tween.EASE_IN_OUT)
	_tween.tween_method(_pose, _amount, target, duration)

func _pose(amount: float) -> void:
	_amount = amount
	var turn := Basis.from_euler(turn_deg * (PI / 180.0) * amount)
	transform = _home * Transform3D(Basis.IDENTITY, move_offset * amount + pivot) * Transform3D(turn, Vector3.ZERO) * Transform3D(Basis.IDENTITY, -pivot)
