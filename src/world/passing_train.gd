class_name PassingTrain
extends Node3D
## Dynamic stylized Shiokaze coastal commuter train that crosses the Chapter 2
## level crossing whenever CrossingGate lowers, with a solid moving AnimatableBody3D
## collider so players can never walk through the carriages.

@export var start_x: float = -34.0
@export var end_x: float = 34.0
@export var speed_mps: float = 17.0
@export var crossing_z: float = -6.5

var _running: bool = false
var _headlamp: OmniLight3D
var _shaken_this_pass: bool = false
var _mover: AnimatableBody3D
var _mover_shape: CollisionShape3D

func _ready() -> void:
	visible = false
	position = Vector3(start_x, 0.25, crossing_z)
	_build_carriage()

func trigger_pass() -> void:
	if _running:
		return
	_running = true
	_shaken_this_pass = false
	position.x = start_x
	visible = true
	if _mover_shape:
		_mover_shape.disabled = false
	AudioManager.play_train_pass()

func is_passing() -> bool:
	return _running

func _physics_process(delta: float) -> void:
	if not _running:
		return
	position.x += speed_mps * delta
	# Keep player from clipping into the carriage if standing directly on the railbed
	var player := get_tree().get_first_node_in_group("player") as CharacterBody3D
	if player:
		var dx: float = player.global_position.x - (position.x - 5.7)
		var dz: float = player.global_position.z - crossing_z
		if absf(dx) < 11.4 and absf(dz) < 1.65:
			var safe_z: float = crossing_z + (2.35 if dz >= 0.0 else -2.35)
			player.global_position.z = safe_z
			player.reset_physics_interpolation()
			EventBus.camera_shake_requested.emit(0.28)
	if not _shaken_this_pass and absf(position.x) < 10.0:
		_shaken_this_pass = true
		if player and absf(player.global_position.z - crossing_z) < 12.0:
			EventBus.camera_shake_requested.emit(0.18)
	if position.x > end_x:
		_running = false
		visible = false
		if _mover_shape:
			_mover_shape.disabled = true

func _build_carriage() -> void:
	var cream := _mat(Color(0.92, 0.90, 0.82), 0.42, 0.12)
	var teal := _mat(Color(0.12, 0.48, 0.44), 0.40, 0.18)
	var roof := _mat(Color(0.62, 0.65, 0.68), 0.56, 0.35)
	var glass := _mat(Color(1.0, 0.92, 0.72), 0.18, 0.05, Color(1.0, 0.82, 0.48), 0.9)
	var bogie := _mat(Color(0.12, 0.13, 0.15), 0.65, 0.65)
	var lamp_mat := _mat(Color(1.0, 0.96, 0.84), 0.12, 0.0, Color(1.0, 0.92, 0.68), 4.0)

	# Two-car Enoden-inspired coastal commuter train
	for car_idx in 2:
		var cx: float = float(car_idx) * -11.4
		_part("Body_%d" % car_idx, Vector3(10.8, 2.35, 2.45), Vector3(cx, 1.55, 0.0), cream)
		_part("Band_%d" % car_idx, Vector3(10.84, 0.52, 2.48), Vector3(cx, 0.88, 0.0), teal)
		_part("Roof_%d" % car_idx, Vector3(10.6, 0.24, 2.28), Vector3(cx, 2.84, 0.0), roof)
		_part("Windows_%d" % car_idx, Vector3(9.4, 0.86, 2.50), Vector3(cx, 1.82, 0.0), glass)
		_part("BogieA_%d" % car_idx, Vector3(2.2, 0.42, 1.8), Vector3(cx - 3.2, 0.22, 0.0), bogie)
		_part("BogieB_%d" % car_idx, Vector3(2.2, 0.42, 1.8), Vector3(cx + 3.2, 0.22, 0.0), bogie)

	_part("Headlamp", Vector3(0.12, 0.34, 0.42), Vector3(5.45, 1.05, 0.0), lamp_mat)
	_headlamp = OmniLight3D.new()
	_headlamp.position = Vector3(6.2, 1.2, 0.0)
	_headlamp.light_color = Color(1.0, 0.90, 0.68)
	_headlamp.light_energy = 2.6
	_headlamp.omni_range = 12.0
	add_child(_headlamp)

	# Solid moving collider covering both carriages (disabled while off-stage)
	_mover = AnimatableBody3D.new()
	_mover.name = "TrainCollider"
	_mover.collision_layer = 1
	_mover.collision_mask = 0
	_mover.sync_to_physics = true
	_mover_shape = CollisionShape3D.new()
	var box := BoxShape3D.new()
	box.size = Vector3(22.4, 2.8, 2.52)
	_mover_shape.shape = box
	_mover_shape.position = Vector3(-5.7, 1.4, 0.0)
	_mover_shape.disabled = true
	_mover.add_child(_mover_shape)
	add_child(_mover)

func _part(n: String, sz: Vector3, pos: Vector3, mat: Material) -> void:
	var mi := MeshInstance3D.new()
	mi.name = n
	var box := BoxMesh.new()
	box.size = sz
	mi.mesh = box
	mi.material_override = mat
	mi.position = pos
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(mi)

func _mat(col: Color, rough: float, met: float, em: Color = Color.BLACK, em_e: float = 0.0) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = col
	m.roughness = rough
	m.metallic = met
	if em_e > 0.0:
		m.emission_enabled = true
		m.emission = em
		m.emission_energy_multiplier = em_e
	return m
