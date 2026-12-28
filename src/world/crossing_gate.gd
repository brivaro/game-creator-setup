class_name CrossingGate
extends Node3D
## Animated Japanese railway level crossing gate (yellow/black bars + pulsing red lights).

@export var bar_pivot: Node3D
@export var red_light_a: OmniLight3D
@export var red_light_b: OmniLight3D

var _t: float = 0.0
var _closed: bool = false

func _ready() -> void:
	if bar_pivot == null:
		bar_pivot = get_node_or_null("BarPivot") as Node3D

func _process(delta: float) -> void:
	_t += delta
	var cycle: float = fposmod(_t, 16.0)
	_closed = cycle > 9.0 and cycle < 13.8
	if bar_pivot:
		var target_deg: float = -2.0 if _closed else 74.0
		bar_pivot.rotation_degrees.z = lerpf(bar_pivot.rotation_degrees.z, target_deg, minf(delta * 2.5, 1.0))

	var blink: bool = _closed and int(floor(_t * 3.0)) % 2 == 0
	if red_light_a:
		red_light_a.visible = blink
	if red_light_b:
		red_light_b.visible = _closed and not blink
