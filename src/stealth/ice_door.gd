class_name IceDoor
extends FlagMover
## Puerta aislante de la cámara de hielo: se abre, se cierra a tu espalda y vuelve a abrirse con la palanca de dentro.

@export var reopen_flag: String = ""

func _ready() -> void:
	super._ready()
	if GameState.has_flag(reopen_flag):
		_pose(1.0)

func _on_flag(name_: String) -> void:
	if name_ == reopen_flag:
		_go(1.0)
	else:
		super._on_flag(name_)
