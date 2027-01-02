class_name StoneLantern
extends Interactable
## Farol de piedra del laberinto. Se prende con el farolillo encendido, y eso atrae al Revisor.

@export var group_id: String = "maze"
@export var total: int = 3
## Puesto que ocupa entre los faroles posibles; cada partida usa solo algunos.
@export var slot: int = -1

var _light: OmniLight3D
var _flame: MeshInstance3D

func _ready() -> void:
	one_shot = true
	super._ready()
	if slot >= 0 and not RunVariation.maze_lanterns().has(slot):
		enabled = false
		return
	add_to_group("stone_lanterns")
	_light = OmniLight3D.new()
	_light.position = Vector3(0.0, 1.45, 0.0)
	_light.light_color = Color(1.0, 0.70, 0.36)
	_light.omni_range = 9.0
	_light.omni_attenuation = 1.3
	_light.light_energy = 0.0
	_light.visible = false
	add_child(_light)
	_flame = MeshInstance3D.new()
	var ball := SphereMesh.new()
	ball.radius = 0.07
	ball.height = 0.19
	_flame.mesh = ball
	_flame.material_override = WorldMaterials.get_material("glow_warm")
	_flame.position = Vector3(0.0, 1.40, 0.0)
	_flame.visible = false
	add_child(_flame)
	if GameState.has_flag(_own_flag()):
		_spent = true
		_refresh()
		_ignite(true)

func is_lit() -> bool:
	return _spent

func interact(_player: Node3D) -> void:
	if not can_interact():
		return
	if not GameState.lantern_on:
		EventBus.vo_answer_requested.emit("speaker.protagonist", missing_vo)
		return
	_spent = true
	set_focused(false)
	_refresh()
	_ignite(false)
	AudioManager.play_at("ignite", global_position)
	GameState.set_flag(_own_flag())
	var lit := GameState.add_lit(group_id)
	if lit <= vo_lines.size():
		EventBus.vo_line_requested.emit("speaker.protagonist", vo_lines[lit - 1])
	get_tree().call_group("conductor", "notice", global_position)
	if lit >= total:
		GameState.set_flag(sets_flag)
	used.emit(self)

func _own_flag() -> String:
	return "%s_%s" % [group_id, name]

func _ignite(instant: bool) -> void:
	_flame.visible = true
	_light.visible = true
	if instant:
		_light.light_energy = 2.2
		return
	var tw := create_tween()
	tw.tween_property(_light, "light_energy", 3.4, 0.25).set_ease(Tween.EASE_OUT)
	tw.tween_property(_light, "light_energy", 2.2, 0.8)
