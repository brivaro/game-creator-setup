class_name ToolBelt
extends Node
## Lo que ayuda contra el Revisor: piedras para distraerlo, el silbato de Mio para cuadrarlo y un amuleto que salva una vez.

var _whistle_wait: float = 0.0

@onready var _player: PlayerController = get_parent() as PlayerController

func _process(delta: float) -> void:
	_whistle_wait = maxf(0.0, _whistle_wait - delta)

func _unhandled_input(event: InputEvent) -> void:
	if GameState.blocks_player() or _player.is_cinematic() or _player.is_on_train():
		return
	if _player.riding():
		if event.is_action_pressed("whistle"):
			_player.riding().ring()
		return
	if event.is_action_pressed("throw_pebble"):
		_throw()
	elif event.is_action_pressed("whistle") and GameState.has_flag("whistle") and _whistle_wait <= 0.0:
		_whistle_wait = Tuning.whistle_cooldown_sec
		AudioManager.play_at("whistle", _player.global_position + Vector3(0.0, 1.6, 0.0), 80.0)
		get_tree().call_group("conductor", "obey_whistle", _player.global_position)

func _throw() -> void:
	if GameState.pebbles <= 0:
		return
	GameState.pebbles -= 1
	EventBus.tools_changed.emit()
	var camera := _player.camera_rig.camera
	var pebble := Pebble.new()
	pebble.thrown_from = _player.global_position
	_player.get_parent().add_child(pebble)
	pebble.global_position = camera.global_position - camera.global_basis.z * 0.45
	pebble.linear_velocity = -camera.global_basis.z * Tuning.pebble_throw_mps + Vector3.UP * 2.2
	AudioManager.play_at("pebble_throw", pebble.global_position)
