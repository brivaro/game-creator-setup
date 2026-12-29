class_name SignalMark
extends Node3D
## Marca del revisor en la vía. La barrera se abre cuando es él quien se detiene encima: hay que llevarlo hasta ahí.

@export var sets_flag: String = ""
@export var solved_vo: String = ""
@export var lens_offset: Vector3 = Vector3(0.0, 2.4, 0.0)

const LENS: PackedScene = preload("res://assets/world/props/signal_lens.glb")
const REACH_M: float = 1.15
const HOLD_SEC: float = 0.7
const RED: Color = Color(1.0, 0.12, 0.08)
const GREEN: Color = Color(0.30, 1.0, 0.55)

var _held: float = 0.0
var _was: Vector3 = Vector3.INF
var _light: OmniLight3D
var _glass: StandardMaterial3D

func _ready() -> void:
	var lens := LENS.instantiate() as Node3D
	lens.position = lens_offset
	add_child(lens)
	WorldMaterials.apply(lens)
	_glass = (WorldMaterials.get_material("glow_red") as StandardMaterial3D).duplicate() as StandardMaterial3D
	for node in lens.find_children("*", "MeshInstance3D", true, false):
		(node as MeshInstance3D).material_override = _glass
	_light = OmniLight3D.new()
	_light.position = lens_offset + Vector3(0.0, 0.0, 0.2)
	_light.omni_range = 5.5
	add_child(_light)
	_paint(GameState.has_flag(sets_flag), 1.0)

func _physics_process(delta: float) -> void:
	if GameState.has_flag(sets_flag):
		return
	var on_mark := false
	for node in get_tree().get_nodes_in_group("conductor"):
		var conductor := node as Conductor
		if conductor and conductor.is_awake() and conductor.global_position.distance_to(global_position) < REACH_M:
			var still := conductor.global_position.distance_to(_was) < 0.3 * delta
			_was = conductor.global_position
			on_mark = true
			_held = _held + delta if still else 0.0
	if not on_mark:
		_held = 0.0
	# Parpadea en cuanto pisa la marca: así se entiende que falta que se quede quieto.
	_paint(false, 1.0 if not on_mark or fmod(Time.get_ticks_msec() * 0.001, 0.24) < 0.12 else 0.1)
	if _held > HOLD_SEC:
		_paint(true, 1.0)
		AudioManager.play_at("crossing_bell", global_position + lens_offset, 40.0)
		if not solved_vo.is_empty():
			EventBus.vo_line_requested.emit("speaker.protagonist", solved_vo)
		GameState.set_flag(sets_flag)

func _paint(open: bool, power: float) -> void:
	var color := GREEN if open else RED
	_light.light_color = color
	_light.light_energy = 0.9 * power
	_glass.albedo_color = color
	_glass.emission = color
	_glass.emission_energy_multiplier = 2.4 * power
