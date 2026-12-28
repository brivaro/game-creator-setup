class_name TrainRig
extends Node3D
## Gentle sway & coastal motion feel for the Chapter 1 train carriage interior.

@export var sway_enabled: bool = true

var _base_pos: Vector3
var _t: float = 0.0

func _ready() -> void:
	_base_pos = position

func _physics_process(delta: float) -> void:
	if not sway_enabled or GameState.current_chapter != 1:
		return
	_t += delta
	position.x = _base_pos.x + sin(_t * 1.45) * 0.008
