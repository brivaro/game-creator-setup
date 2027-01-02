class_name SketchSpot
extends Area3D
## Lugar de un dibujo del cuaderno. Dentro de la zona se puede tocar lo que falta respecto al dibujo;
## al hacerlo, el objeto recordado aparece un momento y se recupera un recuerdo.

@export var memory_id: int = 1
@export var page: int = 1

const GHOST: Shader = preload("res://assets/shaders/world/memory_ghost.gdshader")

var _target: Interactable
var _ghost_mat: ShaderMaterial

func _ready() -> void:
	collision_layer = 0
	collision_mask = 2
	_target = get_node("Target") as Interactable
	_target.used.connect(_on_found)
	_ghost_mat = ShaderMaterial.new()
	_ghost_mat.shader = GHOST
	_ghost_mat.set_shader_parameter("presence", 0.0)
	for node in _target.get_node("Visual").find_children("*", "MeshInstance3D", true, false):
		var mesh := node as MeshInstance3D
		mesh.material_override = _ghost_mat
		mesh.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	# Quien aparece en un recuerdo respira y parpadea.
	LivingFigure.wake(_target.get_node("Visual") as Node3D)
	_target.enabled = false
	body_entered.connect(_on_entered)
	body_exited.connect(func(_body: Node3D) -> void: _target.enabled = false)

func _on_entered(_body: Node3D) -> void:
	if GameState.memories.has(memory_id):
		return
	GameState.unlock_page(page)
	_target.enabled = true
	var hint_flag := "hint_compare_%d" % memory_id
	if not GameState.has_flag(hint_flag):
		GameState.set_flag(hint_flag)
		if not GameState.has_flag("compare_taught"):
			GameState.set_flag("compare_taught")
			EventBus.hint_requested.emit("ui.hint.compare", "", 5.0)
		else:
			EventBus.hint_requested.emit("journal.p%d.title" % page, "", 3.0)

func _on_found(_who: Interactable) -> void:
	_target.enabled = false
	AudioManager.play_ui("memory")
	EventBus.vo_line_requested.emit("speaker.child", "vo.memory_%d" % memory_id)
	GameState.find_memory(memory_id)
	if GameState.memories.size() == GameState.MEMORY_TOTAL:
		EventBus.vo_line_requested.emit("speaker.protagonist", "vo.memory_all")
	var tw := create_tween()
	tw.tween_method(_set_presence, 0.0, 1.0, 1.4)
	tw.tween_interval(6.0)
	tw.tween_method(_set_presence, 1.0, 0.0, 3.0)

func _set_presence(value: float) -> void:
	_ghost_mat.set_shader_parameter("presence", value)
