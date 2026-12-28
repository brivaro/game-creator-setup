class_name TrainRig
extends Node3D
## Gentle sway & coastal motion feel for the Chapter 1 train carriage interior.

@export var sway_enabled: bool = true

var _base_pos: Vector3
var _t: float = 0.0

func _ready() -> void:
	_base_pos = position

func _process(delta: float) -> void:
	if not sway_enabled:
		return
	_t += delta
	position.x = _base_pos.x + sin(_t * 1.45) * 0.018
	position.y = _base_pos.y + sin(_t * 6.8) * 0.008
	rotation.z = sin(_t * 1.1) * 0.006
