class_name Announcement
extends Area3D
## Aviso de la megafonía del pueblo: primero las notas, que rebotan entre los montes, y luego la voz.
## Cada aviso sabe un poco más del viajero que falta.

@export var vo_lines: PackedStringArray = PackedStringArray()
@export var reply_vo: String = ""
@export var requires_flag: String = ""
@export var horn_at: Vector3 = Vector3.ZERO

const CHIME_SEC: float = 3.4
const REACH_M: float = 160.0

func _ready() -> void:
	collision_layer = 0
	collision_mask = 2
	if not GameState.has_flag(_done_flag()):
		body_entered.connect(_on_body)

func _on_body(_body: Node3D) -> void:
	if not GameState.in_gameplay or GameState.has_flag(_done_flag()) or not GameState.has_flag(requires_flag):
		return
	GameState.set_flag(_done_flag())
	AudioManager.play_at("announce", horn_at, REACH_M)
	await get_tree().create_timer(CHIME_SEC, false).timeout
	if not is_inside_tree():
		return
	AudioManager.play_at("announce_voice", horn_at, REACH_M)
	for line in vo_lines:
		EventBus.vo_line_requested.emit("speaker.station", line)
	if not reply_vo.is_empty():
		EventBus.vo_line_requested.emit("speaker.protagonist", reply_vo)

func _done_flag() -> String:
	return "pa_%s" % name
