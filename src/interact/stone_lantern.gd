class_name StoneLantern
extends Interactable
## Sanctuary stone lantern (Chapter 4 stealth puzzle: light 3 lanterns while evading AnomalyAI).

@export var flame_light: OmniLight3D
@export var flame_mesh: MeshInstance3D
@export var gate_to_unlock: Node3D

var _lit: bool = false

func _ready() -> void:
	action_key = "ui.action.light_lantern"
	one_shot = true
	super._ready()
	_apply_lit(false)

func _on_interacted(_player: Node3D) -> void:
	if _lit:
		return
	_lit = true
	_apply_lit(true)
	AudioManager.play_stone_ignite()
	GameState.sanctuary_lanterns_lit += 1
	EventBus.puzzle_progress_changed.emit("ch4_lanterns", GameState.sanctuary_lanterns_lit, 3)
	GameState.unlock_clue("lantern_%d" % GameState.sanctuary_lanterns_lit, "clue.sanctuary_lantern")
	if GameState.sanctuary_lanterns_lit == 1:
		EventBus.vo_line_requested.emit("speaker.protagonist", "vo.ch4.lantern_lit", 3.6)
	elif GameState.sanctuary_lanterns_lit >= 3:
		EventBus.vo_line_requested.emit("speaker.protagonist", "vo.ch4.lanterns_done", 4.5)
		if gate_to_unlock and gate_to_unlock.has_method("unlock"):
			gate_to_unlock.call("unlock")

func _apply_lit(state: bool) -> void:
	if flame_light:
		flame_light.visible = state
		flame_light.light_energy = 2.6 if state else 0.0
	if flame_mesh:
		var mat := StandardMaterial3D.new()
		mat.albedo_color = Color(1.0, 0.78, 0.35, 1.0) if state else Color(0.28, 0.28, 0.32, 1.0)
		mat.emission_enabled = state
		mat.emission = Color(1.0, 0.72, 0.28, 1.0)
		mat.emission_energy_multiplier = 3.2 if state else 0.0
		flame_mesh.material_override = mat
