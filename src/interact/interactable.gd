class_name Interactable
extends Area3D
## Base class for everyday Japanese interactable objects (token, vending machine, furin, stone lanterns, gates).
## Works on physics layer 3 ("interactable"). Emits focused signals without tight coupling.

@export var action_key: String = "ui.action.examine"
@export var prompt_key: String = "ui.prompt.interact"
@export var one_shot: bool = false
@export var highlight_mesh: MeshInstance3D

var is_enabled: bool = true
var _used: bool = false
var _highlight_mat: ShaderMaterial

const OUTLINE_SHADER: Shader = preload("res://assets/shaders/outline_subtle.gdshader")

func _ready() -> void:
	collision_layer = 4
	collision_mask = 0
	monitoring = false
	monitorable = true
	if highlight_mesh:
		_highlight_mat = ShaderMaterial.new()
		_highlight_mat.shader = OUTLINE_SHADER

func can_interact() -> bool:
	if not is_enabled:
		return false
	if one_shot and _used:
		return false
	return true

func set_focused(focused: bool) -> void:
	if highlight_mesh == null:
		return
	if focused and can_interact():
		highlight_mesh.material_overlay = _highlight_mat
	else:
		highlight_mesh.material_overlay = null

func interact(_player: Node3D) -> void:
	if not can_interact():
		return
	if one_shot:
		_used = true
		set_focused(false)
	_on_interacted(_player)

func _on_interacted(_player: Node3D) -> void:
	pass
