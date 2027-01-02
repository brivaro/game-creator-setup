class_name Interactable
extends Area3D
## Cualquier cosa que se mira y se toca. La mayoría de objetos del juego se configuran solo con estas propiedades.

@export var action_key: String = "ui.action.examine"
@export var speaker_key: String = "speaker.protagonist"
@export var vo_lines: PackedStringArray = PackedStringArray()
## Lo que contesta el protagonista cuando las líneas anteriores son de otra voz.
@export var reply_vo: String = ""
@export var sfx: String = ""
@export var item_key: String = ""

@export_group("Condiciones")
@export var requires_flag: String = ""
@export var missing_vo: String = ""
@export var appears_with: String = ""
@export var hidden_by: String = ""

@export_group("Efecto")
@export var sets_flag: String = ""
@export var one_shot: bool = false
@export var hide_on_use: bool = false
@export var swing: bool = false
## Al usarlo suena lo bastante como para que el Revisor acuda, si está despierto.
@export var noisy: bool = false

@export_group("Entre partidas")
## Otros sitios donde puede estar en partidas repetidas.
@export var other_spots: PackedVector3Array = PackedVector3Array()

signal used(who: Interactable)

## Permite a otro nodo (puzzle, zona de dibujo) apagar este objeto sin ocultarlo.
var enabled: bool = true:
	set(value):
		enabled = value
		if is_node_ready():
			_refresh()

const HIGHLIGHT: Shader = preload("res://assets/shaders/outline_subtle.gdshader")

static var _highlight: ShaderMaterial

var _spent: bool = false
var _meshes: Array[MeshInstance3D] = []
var _tween: Tween

func _ready() -> void:
	var spot := RunVariation.pick("spot_" + name, other_spots.size() + 1)
	if spot > 0:
		position = other_spots[spot - 1]
	collision_mask = 0
	monitoring = false
	if _highlight == null:
		_highlight = ShaderMaterial.new()
		_highlight.shader = HIGHLIGHT
	var visual := get_node_or_null("Visual")
	if visual:
		for node in visual.find_children("*", "MeshInstance3D", true, false):
			_meshes.append(node as MeshInstance3D)
	# Al cargar una partida, lo ya usado vuelve en su estado final.
	if (one_shot or hide_on_use) and not sets_flag.is_empty() and GameState.has_flag(sets_flag):
		_spent = true
	EventBus.flag_set.connect(func(_flag: String) -> void: _refresh())
	_refresh()

func can_interact() -> bool:
	return enabled and is_visible_in_tree() and not _spent and not GameState.off_duty(self)

func set_focused(focused: bool) -> void:
	for mesh in _meshes:
		mesh.material_overlay = _highlight if focused else null

func interact(player: Node3D) -> void:
	if not can_interact():
		return
	if not GameState.has_flag(requires_flag):
		if not missing_vo.is_empty():
			EventBus.vo_answer_requested.emit("speaker.protagonist", missing_vo)
		return
	if one_shot or hide_on_use:
		_spent = true
		set_focused(false)
	if not sfx.is_empty():
		AudioManager.play_at(sfx, global_position)
	if not item_key.is_empty():
		EventBus.item_taken.emit(item_key)
	# Lo que se usa una vez cuenta la historia; lo que se puede volver a mirar, responde cada vez.
	var voice := EventBus.vo_line_requested if one_shot or hide_on_use else EventBus.vo_answer_requested
	for line in vo_lines:
		voice.emit(speaker_key, line)
	if not reply_vo.is_empty():
		voice.emit("speaker.protagonist", reply_vo)
	if swing:
		_swing()
	_on_used(player)
	used.emit(self)
	GameState.set_flag(sets_flag)
	if noisy:
		get_tree().call_group("conductor", "notice", global_position)
	_refresh()

func _on_used(_player: Node3D) -> void:
	pass

func _refresh() -> void:
	var shown := GameState.has_flag(appears_with) and (hidden_by.is_empty() or not GameState.has_flag(hidden_by))
	var resting := GameState.off_duty(self)
	visible = shown and not (_spent and hide_on_use) and not (resting and is_in_group("night"))
	# Lo que no se puede usar tampoco tapa a lo que hay detrás.
	collision_layer = 4 if visible and enabled and not _spent and not resting else 0

func _swing() -> void:
	var visual := get_node_or_null("Visual") as Node3D
	if visual == null:
		return
	if _tween and _tween.is_valid():
		_tween.kill()
	_tween = create_tween().set_trans(Tween.TRANS_SINE)
	for angle: float in [0.24, -0.19, 0.13, -0.08, 0.04, 0.0]:
		_tween.tween_property(visual, "rotation:z", angle, 0.24)
