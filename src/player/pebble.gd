class_name Pebble
extends RigidBody3D
## Piedra lanzada. Suena al primer golpe, y ese ruido es lo que oye el Revisor.

const LIFE_SEC: float = 12.0

var thrown_from: Vector3

var _landed: bool = false

func _ready() -> void:
	collision_layer = 0
	collision_mask = 1
	mass = 0.08
	continuous_cd = true
	contact_monitor = true
	max_contacts_reported = 1
	var ball := SphereShape3D.new()
	ball.radius = 0.035
	var shape := CollisionShape3D.new()
	shape.shape = ball
	add_child(shape)
	var mesh := SphereMesh.new()
	mesh.radius = 0.035
	mesh.height = 0.05
	mesh.radial_segments = 8
	mesh.rings = 4
	var visual := MeshInstance3D.new()
	visual.mesh = mesh
	visual.material_override = WorldMaterials.get_material("slab")
	add_child(visual)
	body_entered.connect(_on_hit)
	get_tree().create_timer(LIFE_SEC, false).timeout.connect(queue_free)

func _on_hit(_body: Node) -> void:
	AudioManager.play_at("pebble_hit", global_position, 30.0)
	if _landed:
		return
	_landed = true
	linear_damp = 1.5
	angular_damp = 3.0
	get_tree().call_group("conductor", "hear_pebble", global_position, thrown_from)
