class_name TrainScenery
extends Node3D
## Scrolls coastal utility poles and buoys past the Chapter 1 train window
## so the opening ride immediately reads as moving along the sea (Enoden mood).

@export var speed_mps: float = 11.0
@export var loop_span_z: float = 56.0
@export var pole_count: int = 5

var _poles: Array[MeshInstance3D] = []

func _ready() -> void:
	var pole_mat := StandardMaterial3D.new()
	pole_mat.albedo_color = Color(0.26, 0.24, 0.22)
	pole_mat.roughness = 0.88
	var bar_mat := StandardMaterial3D.new()
	bar_mat.albedo_color = Color(0.36, 0.38, 0.40)
	bar_mat.roughness = 0.65

	# Landward catenary poles (left side, cleanly grounded above y=0, zero shadows on ocean)
	for i in pole_count:
		var pole := MeshInstance3D.new()
		var box := BoxMesh.new()
		box.size = Vector3(0.22, 5.8, 0.22)
		pole.mesh = box
		pole.material_override = pole_mat
		var z_pos: float = -loop_span_z * 0.5 + (float(i) / float(pole_count)) * loop_span_z
		pole.position = Vector3(-4.2, 2.9, z_pos)
		pole.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF

		var cross := MeshInstance3D.new()
		var cbox := BoxMesh.new()
		cbox.size = Vector3(1.6, 0.12, 0.12)
		cross.mesh = cbox
		cross.material_override = bar_mat
		cross.position = Vector3(0.0, 2.3, 0.0)
		cross.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		pole.add_child(cross)

		add_child(pole)
		_poles.append(pole)

func _process(delta: float) -> void:
	if GameState.current_chapter != 1:
		visible = false
		return
	visible = true
	var max_z: float = loop_span_z * 0.5
	var min_z: float = -loop_span_z * 0.5
	for pole in _poles:
		pole.position.z += speed_mps * delta
		if pole.position.z > max_z:
			pole.position.z = min_z + (pole.position.z - max_z)
