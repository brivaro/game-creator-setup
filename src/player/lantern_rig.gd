class_name LanternRig
extends Node3D
## Physical warm paper lantern (~2700K) held in the right hand with spring-damped inertia,
## breathing sway, raise/lower toggle animation, and subtle flame flicker.
## Dousing it (F) removes the warm glow and halves anomaly detection distance.

@export var chochin_scene: PackedScene = preload("res://assets/models/modular_kit/chochin_lantern.glb")

@onready var lantern_light: OmniLight3D = $LanternLight
@onready var paper_mesh: MeshInstance3D = $PaperBody

var _is_on: bool = false
var _base_pos: Vector3
var _sway_offset: Vector3 = Vector3.ZERO
var _sway_rot: Vector3 = Vector3.ZERO
var _bob_phase: float = 0.0
var _raise_offset: float = -0.14
var _paper_mat: StandardMaterial3D

func _ready() -> void:
	_base_pos = position
	_paper_mat = StandardMaterial3D.new()
	_paper_mat.albedo_color = Color(0.96, 0.88, 0.72, 1.0)
	_paper_mat.roughness = 0.68
	_paper_mat.emission_enabled = true
	_paper_mat.emission = Tuning.lantern_color
	_paper_mat.emission_energy_multiplier = 0.0
	if paper_mesh:
		paper_mesh.visible = false
	if chochin_scene:
		var inst := chochin_scene.instantiate()
		inst.name = "ChochinGLB"
		add_child(inst)
		var glb_paper := inst.find_child("PaperBody", true, false) as MeshInstance3D
		if glb_paper:
			paper_mesh = glb_paper
			paper_mesh.material_override = _paper_mat
	elif paper_mesh:
		paper_mesh.material_override = _paper_mat
	_apply_lantern_state(GameState.lantern_on)
	EventBus.lantern_toggled.connect(_apply_lantern_state)

func toggle() -> void:
	GameState.lantern_on = not GameState.lantern_on
	EventBus.lantern_toggled.emit(GameState.lantern_on)

func update_sway(delta: float, horiz_speed: float, look_delta: Vector2) -> void:
	_bob_phase += delta * (1.4 + horiz_speed * 2.2)
	var move_factor: float = clampf(horiz_speed / 2.6, 0.18, 1.45)
	var target_raise: float = 0.0 if _is_on else -0.15
	_raise_offset = lerpf(_raise_offset, target_raise, minf(delta * 6.5, 1.0))

	var target_sway := Vector3(
		clampf(-look_delta.x * 0.012, -Tuning.lantern_sway_amount, Tuning.lantern_sway_amount) + cos(_bob_phase * 0.5) * 0.008 * move_factor,
		sin(_bob_phase) * 0.018 * move_factor + _raise_offset,
		clampf(-look_delta.y * 0.01, -Tuning.lantern_sway_amount, Tuning.lantern_sway_amount)
	)
	var target_rot := Vector3(
		clampf(look_delta.y * 0.012, -0.14, 0.14) + sin(_bob_phase) * 0.04 * move_factor,
		0.0,
		clampf(-look_delta.x * 0.016, -0.18, 0.18) + cos(_bob_phase * 0.5) * 0.05 * move_factor
	)
	var blend: float = minf(delta * Tuning.lantern_sway_smooth, 1.0)
	_sway_offset = _sway_offset.lerp(target_sway, blend)
	_sway_rot = _sway_rot.lerp(target_rot, blend)
	position = _base_pos + _sway_offset
	rotation = _sway_rot

	if _is_on and lantern_light:
		var flicker: float = 1.0 + 0.045 * sin(Time.get_ticks_msec() * 0.008) + 0.025 * sin(Time.get_ticks_msec() * 0.019)
		lantern_light.light_energy = Tuning.lantern_energy * flicker
		lantern_light.omni_range = Tuning.lantern_range_m

func _apply_lantern_state(is_on: bool) -> void:
	_is_on = is_on
	if lantern_light:
		lantern_light.light_color = Tuning.lantern_color
		lantern_light.light_energy = Tuning.lantern_energy if is_on else 0.0
		lantern_light.omni_range = Tuning.lantern_range_m
		lantern_light.omni_attenuation = 1.85
		lantern_light.visible = is_on
	if _paper_mat:
		_paper_mat.emission_energy_multiplier = 1.35 if is_on else 0.0
