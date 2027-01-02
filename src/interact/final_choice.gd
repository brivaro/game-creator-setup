class_name FinalChoice
extends Node3D
## Decisión final: entregar el billete, subir al tren, pedirle el suyo al Revisor (con los seis recuerdos)
## o, además, con lo de los cinco viajeros devuelto, que bajen todos.

@export var flag: String = "train_waiting"

func _ready() -> void:
	_refresh(GameState.has_flag(flag))
	EventBus.memory_found.connect(func(_id: int) -> void: _reconsider())
	EventBus.flag_set.connect(func(name_: String) -> void:
		if name_ == flag or name_ == "lost_all":
			_reconsider()
	)
	for child in get_children():
		(child as Interactable).used.connect(func(who: Interactable) -> void: _choose(String(who.name).to_lower()))

func _reconsider() -> void:
	if GameState.has_flag(flag) and not GameState.has_flag("ending"):
		_refresh(true)

func _refresh(open: bool) -> void:
	for child in get_children():
		(child as Interactable).enabled = open and _offered(child.name)

func _offered(choice: StringName) -> bool:
	var remembers := GameState.memories.size() == GameState.MEMORY_TOTAL
	match choice:
		&"Ask":
			return remembers
		&"Home":
			return remembers and GameState.has_flag("lost_all")
	return true

func _choose(kind: String) -> void:
	_refresh(false)
	EventBus.ending_chosen.emit(kind)
