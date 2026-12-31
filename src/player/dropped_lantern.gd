class_name DroppedLantern
extends Interactable
## El farolillo en el suelo, encendido. Atrae al Revisor, que se agacha y lo apaga de un soplo.

const LANTERN: PackedScene = preload("res://assets/world/props/lantern.glb")
const CALL_EVERY: float = 1.0

var lit: bool = true
var _light: OmniLight3D
var _paper: StandardMaterial3D
var _call_in: float = 0.4

func _init() -> void:
	action_key = "ui.action.take_lantern"
	sfx = "lantern"
	name = "DroppedLantern"
	one_shot = true
	hide_on_use = true

func _ready() -> void:
	var shape := CollisionShape3D.new()
	var box := BoxShape3D.new()
	box.size = Vector3(0.7, 0.7, 0.7)
	shape.shape = box
	shape.position.y = 0.3
	add_child(shape)
	var visual := LANTERN.instantiate() as Node3D
	visual.name = "Visual"
	# El modelo cuelga del asa: se sube para que apoye en el suelo.
	visual.position.y = 0.40
	add_child(visual)
	WorldMaterials.apply(visual)
	_paper = (WorldMaterials.get_material("lantern_paper") as StandardMaterial3D).duplicate() as StandardMaterial3D
	_paper.emission_energy_multiplier = 1.05
	for node in visual.find_children("*", "MeshInstance3D", true, false):
		var mesh := node as MeshInstance3D
		for i in mesh.mesh.get_surface_count():
			var source: Material = mesh.mesh.surface_get_material(i)
			if source and source.resource_name == "lantern_paper":
				mesh.set_surface_override_material(i, _paper)
	_light = OmniLight3D.new()
	_light.position.y = 0.24
	_light.light_color = Tuning.lantern_color
	_light.light_energy = Tuning.lantern_energy * 0.8
	_light.omni_range = Tuning.lantern_range_m * 0.8
	_light.shadow_enabled = true
	add_child(_light)
	add_to_group("bait")
	super._ready()

func _physics_process(delta: float) -> void:
	if not lit:
		return
	_call_in -= delta
	if _call_in <= 0.0:
		_call_in = CALL_EVERY
		get_tree().call_group("conductor", "see_bait", self)

func snuff() -> void:
	if not lit:
		return
	lit = false
	_light.visible = false
	_paper.emission_energy_multiplier = 0.0
	AudioManager.play_at("snuff", global_position, 22.0)

func _on_used(player: Node3D) -> void:
	(player as PlayerController).camera_rig.lantern_rig.pick_up(lit)
	queue_free()
