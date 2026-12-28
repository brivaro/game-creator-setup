class_name MirrorSeed
extends Interactable
## Corner convex mirror in Chapter 3 planting the first subtle suspense beat (no jump-scare).

@export var ghost_silhouette: MeshInstance3D

func _ready() -> void:
	action_key = "ui.action.examine"
	one_shot = true
	super._ready()
	if ghost_silhouette:
		ghost_silhouette.visible = false

func _on_interacted(_player: Node3D) -> void:
	GameState.mirror_anomaly_seen = true
	GameState.unlock_clue("mirror_anomaly", "clue.anomaly_mirror")
	EventBus.vo_line_requested.emit("speaker.protagonist", "vo.ch3.mirror_anomaly", 4.4)
	AudioManager.play_alert_pulse()
	if ghost_silhouette:
		ghost_silhouette.visible = true
		await get_tree().create_timer(0.85).timeout
		if is_instance_valid(ghost_silhouette):
			ghost_silhouette.visible = false
