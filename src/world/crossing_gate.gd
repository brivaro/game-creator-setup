class_name CrossingGate
extends Node3D
## Animated Japanese railway level crossing gate (yellow/black bars + pulsing red lights)
## with a real physical blocker when lowered so players cannot walk through the closed gate.

@export var bar_pivot: Node3D
@export var red_light_a: OmniLight3D
@export var red_light_b: OmniLight3D
@export var red_bulb_a: MeshInstance3D
@export var red_bulb_b: MeshInstance3D
@export var blocker_shape: CollisionShape3D
@export var passing_train: PassingTrain

var _t: float = 0.0
var _closed: bool = false
var _triggered_this_cycle: bool = false
var _said_train_vo: bool = false
var _mat_bulb_on: StandardMaterial3D
var _mat_bulb_off: StandardMaterial3D

func _ready() -> void:
	if bar_pivot == null:
		bar_pivot = get_node_or_null("BarPivot") as Node3D
	if bar_pivot:
		bar_pivot.rotation_degrees.z = -78.0
	if blocker_shape == null:
		var body := get_node_or_null("BlockerBody") as StaticBody3D
		if body:
			blocker_shape = body.get_node_or_null("BlockerShape") as CollisionShape3D
	if blocker_shape:
		blocker_shape.disabled = true

	_mat_bulb_on = StandardMaterial3D.new()
	_mat_bulb_on.albedo_color = Color(1.0, 0.16, 0.12)
	_mat_bulb_on.emission_enabled = true
	_mat_bulb_on.emission = Color(1.0, 0.14, 0.10)
	_mat_bulb_on.emission_energy_multiplier = 4.0
	_mat_bulb_on.roughness = 0.25

	_mat_bulb_off = StandardMaterial3D.new()
	_mat_bulb_off.albedo_color = Color(0.28, 0.07, 0.06)
	_mat_bulb_off.roughness = 0.45

func _physics_process(delta: float) -> void:
	_t += delta
	var cycle: float = fposmod(_t, 16.0)
	_closed = cycle > 9.0 and cycle < 13.8
	if not _closed:
		_triggered_this_cycle = false
	elif passing_train and not _triggered_this_cycle and cycle > 9.5 and GameState.current_chapter == 2:
		_triggered_this_cycle = true
		AudioManager.play_crossing_bell()
		passing_train.trigger_pass()
		if not _said_train_vo:
			_said_train_vo = true
			EventBus.vo_line_requested.emit("speaker.protagonist", "vo.ch2.train_passing", 4.4)
	if bar_pivot:
		# Bar extends along local -X from BarPivot: negative Z rotation raises it skyward.
		var target_deg: float = 0.0 if _closed else -78.0
		bar_pivot.rotation_degrees.z = lerpf(bar_pivot.rotation_degrees.z, target_deg, minf(delta * 2.8, 1.0))

	# Activate physical blocker once bar descends below ~25 deg, without trapping a player inside it.
	if blocker_shape:
		var bar_down: bool = _closed and bar_pivot != null and bar_pivot.rotation_degrees.z > -25.0
		if bar_down:
			if blocker_shape.disabled:
				var player := get_tree().get_first_node_in_group("player") as Node3D
				var clear_of_bar: bool = player == null or absf(player.global_position.z - global_position.z) > 0.55
				if clear_of_bar:
					blocker_shape.disabled = false
		else:
			blocker_shape.disabled = true

	var blink: bool = _closed and int(floor(_t * 3.0)) % 2 == 0
	var blink_b: bool = _closed and not blink
	if red_light_a:
		red_light_a.visible = blink
		red_light_a.light_energy = 2.6 if blink else 0.0
	if red_light_b:
		red_light_b.visible = blink_b
		red_light_b.light_energy = 2.6 if blink_b else 0.0
	if red_bulb_a:
		red_bulb_a.material_override = _mat_bulb_on if blink else _mat_bulb_off
	if red_bulb_b:
		red_bulb_b.material_override = _mat_bulb_on if blink_b else _mat_bulb_off
