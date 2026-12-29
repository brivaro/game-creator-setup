class_name RadioLure
extends Interactable
## Radio que suena un rato. A quien escucha le interesa más que tú.

const PLAY_SEC: float = 15.0
const CALL_EVERY: float = 2.5

var _left_sec: float = 0.0
var _call_in: float = 0.0

func can_interact() -> bool:
	return _left_sec <= 0.0 and super.can_interact()

func _on_used(_player: Node3D) -> void:
	_left_sec = PLAY_SEC
	_call_in = 1.0
	AudioManager.play_at("radio", global_position, 30.0)

func _physics_process(delta: float) -> void:
	if _left_sec <= 0.0:
		return
	var before := _left_sec
	_left_sec -= delta
	if before > PLAY_SEC * 0.5 and _left_sec <= PLAY_SEC * 0.5:
		AudioManager.play_at("radio", global_position, 30.0)
	_call_in -= delta
	if _call_in <= 0.0:
		_call_in = CALL_EVERY
		get_tree().call_group("conductor", "notice", global_position)
