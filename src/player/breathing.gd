class_name Breathing
extends Node
## Respiración de quien juega: jadea al agotarse y contiene el aire cuando se esconde con él cerca.

var _in: float = 0.0
## Con él registrando tu escondite no se respira; al irse, se suelta todo el aire.
var _held: bool = false

func _ready() -> void:
	EventBus.close_call.connect(func(on: bool) -> void:
		if on == _held:
			return
		_held = on
		AudioManager.play_self("breath_hide_0" if on else "breath_run_0", -9.0 if on else -12.0)
		_in = 2.4
	)

func _process(delta: float) -> void:
	var player := get_parent() as PlayerController
	_in -= delta
	if _held or _in > 0.0 or GameState.blocks_player() or player.is_cinematic():
		return
	var effort := player.effort()
	if effort > 0.55:
		_in = lerpf(1.25, 0.82, effort)
		AudioManager.play_self("breath_run_%d" % (randi() % 3), lerpf(-20.0, -8.0, effort))
	elif GameState.is_hidden and AudioManager.threat() > 0.12:
		_in = randf_range(3.2, 5.0)
		AudioManager.play_self("breath_hide_%d" % (randi() % 2), -13.0)
