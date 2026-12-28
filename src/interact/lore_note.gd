class_name LoreNote
extends Interactable
## Examinable everyday Japanese clue (postcard, sign, offering plaque, station note).
## Unlocks a concise internal monologue line and optional diary page/clue toast.

@export var clue_id: String = ""
@export var clue_key: String = ""
@export var vo_key: String = ""
@export var vo_duration_sec: float = 4.6
@export var unlock_diary_page: int = 0
@export var play_paper_sfx: bool = true

func _ready() -> void:
	action_key = "ui.action.examine"
	one_shot = false
	super._ready()

func _on_interacted(_player: Node3D) -> void:
	if play_paper_sfx:
		AudioManager.play_paper()
	if not clue_id.is_empty() and not clue_key.is_empty():
		GameState.unlock_clue(clue_id, clue_key)
	if unlock_diary_page > 0:
		GameState.unlock_diary_up_to(unlock_diary_page)
	if not vo_key.is_empty():
		EventBus.vo_line_requested.emit("speaker.protagonist", vo_key, vo_duration_sec)
