class_name PhoneBooth
extends Interactable
## Cabina que suena en un pueblo vacío. Al contestar, la voz tararea la canción de las campanas.

const RING_EVERY: float = 3.2

var _playing: bool = false
var _ring_in: float = 0.0

func _process(delta: float) -> void:
	if not GameState.has_flag("phone_rings") or GameState.has_flag(sets_flag) or GameState.blocks_player():
		return
	_ring_in -= delta
	if _ring_in <= 0.0:
		_ring_in = RING_EVERY
		AudioManager.play_at("phone_ring", global_position, 34.0)

func can_interact() -> bool:
	return not _playing and GameState.has_flag("phone_rings") and super.can_interact()

func _on_used(_player: Node3D) -> void:
	_playing = true
	AudioManager.play_at("phone_pick", global_position)
	await get_tree().create_timer(1.1, false).timeout
	# La canción se puede volver a escuchar contestando otra vez.
	for note in RunVariation.solution("song"):
		if not is_inside_tree():
			return
		AudioManager.play_note(note, global_position, true)
		await get_tree().create_timer(0.62, false).timeout
	_playing = false
