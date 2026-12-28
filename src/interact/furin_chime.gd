class_name FurinChime
extends Interactable
## Glass wind chime (Chapter 3 sequence puzzle: sea -> mailbox -> mirror).

@export var required_order: int = 0
@export var pitch_mult: float = 1.0
@export var gate_to_unlock: Node3D

var _sway_tween: Tween

func _ready() -> void:
	action_key = "ui.action.ring_furin"
	super._ready()

func _on_interacted(_player: Node3D) -> void:
	AudioManager.play_chime(pitch_mult)
	if highlight_mesh:
		if _sway_tween and _sway_tween.is_valid():
			_sway_tween.kill()
		_sway_tween = create_tween()
		_sway_tween.tween_property(highlight_mesh, "rotation_degrees:z", 16.0, 0.12)
		_sway_tween.tween_property(highlight_mesh, "rotation_degrees:z", -12.0, 0.18)
		_sway_tween.tween_property(highlight_mesh, "rotation_degrees:z", 0.0, 0.25)

	if GameState.furin_step == required_order:
		GameState.furin_step += 1
		EventBus.puzzle_progress_changed.emit("ch3_furin", GameState.furin_step, 3)
		EventBus.clue_discovered.emit("furin_%d" % GameState.furin_step, "clue.furin_progress")
		if GameState.furin_step >= 3:
			EventBus.vo_line_requested.emit("speaker.protagonist", "vo.ch3.furin_solved", 4.2)
			if gate_to_unlock and gate_to_unlock.has_method("unlock"):
				gate_to_unlock.call("unlock")
	else:
		# Soft reset without punishing frustration
		GameState.furin_step = 1 if required_order == 0 else 0
		EventBus.puzzle_progress_changed.emit("ch3_furin", GameState.furin_step, 3)
