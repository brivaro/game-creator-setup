class_name RadioSet
extends Interactable
## Radio que se enciende sola cuando el jugador descubre de quién son los dibujos.

@export var wake_flag: String = ""

const DELAY_SEC: float = 9.0

func _ready() -> void:
	super._ready()
	EventBus.flag_set.connect(func(flag: String) -> void:
		if flag == wake_flag:
			_wake()
	)

func can_interact() -> bool:
	return GameState.has_flag(wake_flag) and super.can_interact()

func _wake() -> void:
	await get_tree().create_timer(DELAY_SEC, false).timeout
	if is_inside_tree():
		AudioManager.play_at("radio", global_position, 14.0)
		for line in vo_lines:
			EventBus.vo_line_requested.emit(speaker_key, line)
