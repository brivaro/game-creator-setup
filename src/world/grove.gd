class_name GroveShelter
extends Node3D
## Arboleda cubierta: las cigarras se apagan según se entra, callan en el centro y vuelven al salir.
## Bajo las copas caen hojas.

@export var from_point: Vector3
@export var to_point: Vector3
@export var half_width: float = 11.0

var _axis: Vector3
var _side: Vector3
var _length: float = 1.0
var _shade: float = 0.0
var _time: float = 0.0
var _leaves: MultiMeshInstance3D
## Por hoja: metros a lo largo, metros al lado y altura sobre el suelo.
var _at: PackedVector3Array
var _phase: PackedFloat32Array

func _ready() -> void:
	physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF
	var span := to_point - from_point
	_length = maxf(1.0, span.length())
	_axis = span / _length
	_side = _axis.cross(Vector3.UP).normalized()
	_build_leaves()

func _exit_tree() -> void:
	AudioManager.set_shade(0.0)

func _build_leaves() -> void:
	var points := PackedVector3Array([Vector3(0.0, 0.0, -0.055), Vector3(0.03, 0.006, 0.0),
		Vector3(0.0, 0.0, 0.055), Vector3(0.0, 0.0, -0.055), Vector3(0.0, 0.0, 0.055), Vector3(-0.03, 0.006, 0.0)])
	var normals := PackedVector3Array()
	for index in points.size():
		normals.append(Vector3.UP)
	var arrays: Array = []
	arrays.resize(Mesh.ARRAY_MAX)
	arrays[Mesh.ARRAY_VERTEX] = points
	arrays[Mesh.ARRAY_NORMAL] = normals
	var leaf := ArrayMesh.new()
	leaf.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arrays)
	var material := StandardMaterial3D.new()
	material.vertex_color_use_as_albedo = true
	material.cull_mode = BaseMaterial3D.CULL_DISABLED
	material.roughness = 1.0
	leaf.surface_set_material(0, material)
	var multimesh := MultiMesh.new()
	multimesh.transform_format = MultiMesh.TRANSFORM_3D
	multimesh.use_colors = true
	multimesh.mesh = leaf
	multimesh.instance_count = Tuning.GROVE_LEAVES
	var tints: Array[Color] = [Color(0.55, 0.38, 0.08), Color(0.36, 0.40, 0.09), Color(0.46, 0.22, 0.05)]
	_at.resize(Tuning.GROVE_LEAVES)
	_phase.resize(Tuning.GROVE_LEAVES)
	for index in Tuning.GROVE_LEAVES:
		_at[index] = Vector3(randf() * _length, randf_range(-6.0, 7.0), randf() * Tuning.GROVE_CANOPY_M)
		_phase[index] = randf() * TAU
		multimesh.set_instance_color(index, tints[index % tints.size()])
	_leaves = MultiMeshInstance3D.new()
	_leaves.multimesh = multimesh
	_leaves.top_level = true
	_leaves.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(_leaves)

func _process(delta: float) -> void:
	var camera := get_viewport().get_camera_3d()
	if camera == null:
		return
	var offset := camera.global_position - from_point
	var along := offset.dot(_axis)
	var covered := 0.0
	if absf(offset.dot(_side)) < half_width:
		covered = clampf(minf(along, _length - along) / Tuning.GROVE_FADE_M, 0.0, 1.0)
	if not is_equal_approx(covered, _shade):
		_shade = covered
		AudioManager.set_shade(covered)
	var near := absf(along - _length * 0.5) < Tuning.GROVE_ACTIVE_M
	_leaves.visible = near
	if near:
		_fall(delta)

func _fall(delta: float) -> void:
	_time += delta
	for index in _at.size():
		var leaf := _at[index]
		leaf.z -= Tuning.GROVE_LEAF_FALL_M_S * delta
		if leaf.z < 0.03:
			leaf.z = Tuning.GROVE_CANOPY_M
		_at[index] = leaf
		var turn := _time * 1.7 + _phase[index]
		var position_now := from_point + _axis * leaf.x + _side * (leaf.y + sin(turn) * 0.35)
		position_now.y += leaf.z
		var basis_now := Basis.from_euler(Vector3(sin(turn) * 0.9, turn, cos(turn * 0.8) * 0.9))
		_leaves.multimesh.set_instance_transform(index, Transform3D(basis_now, position_now))
