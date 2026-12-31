class_name FinalChoice
extends Node3D
## Decisión final: entregar el billete, subir al tren o, con los seis recuerdos, pedirle el suyo al Revisor.

@export var flag: String = "train_waiting"

func _ready() -> void:
	_set_enabled(GameState.has_flag(flag))
	EventBus.memory_found.connect(_on_memory)
	EventBus.flag_set.connect(func(name_: String) -> void:
		if name_ == flag:
			_set_enabled(true)
	)
	(get_node("Give") as Interactable).used.connect(func(_w: Interactable) -> void: _choose("give"))
	(get_node("Ask") as Interactable).used.connect(func(_w: Interactable) -> void: _choose("ask"))
	(get_node("Board") as Interactable).used.connect(func(_w: Interactable) -> void: _choose("board"))

func _on_memory(_id: int) -> void:
	if GameState.has_flag(flag) and not GameState.has_flag("ending"):
		_set_enabled(true)

func _set_enabled(enabled: bool) -> void:
	for child in get_children():
		(child as Interactable).enabled = enabled and (child.name != &"Ask" or GameState.memories.size() == GameState.MEMORY_TOTAL)

func _choose(kind: String) -> void:
	_set_enabled(false)
	EventBus.ending_chosen.emit(kind)
