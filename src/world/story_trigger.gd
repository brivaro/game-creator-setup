class_name StoryTrigger
extends Area3D
## Zona que, al pisarla una vez, dice algo, activa una bandera o lanza un suceso.

@export var vo_lines: PackedStringArray = PackedStringArray()
@export var requires_flag: String = ""
## Con esta bandera la zona ya no tiene sentido y calla para siempre.
@export var unless_flag: String = ""
@export var sets_flag: String = ""
@export var event: String = ""
## Sonido al activarse, tantos metros a la espalda del jugador.
@export var sfx: String = ""
@export var sfx_behind_m: float = 0.0
## Si se indica, espera a que el jugador mire hacia ese punto.
@export var needs_look_at: Vector3 = Vector3.ZERO

const LOOK_DOT: float = 0.90

var _player: PlayerController

func _ready() -> void:
	collision_layer = 0
	collision_mask = 2
	set_physics_process(false)
	if GameState.has_flag(_done_flag()):
		return
	body_entered.connect(func(body: Node3D) -> void:
		_player = body as PlayerController
		set_physics_process(_player != null)
	)
	body_exited.connect(func(_body: Node3D) -> void: set_physics_process(false))

func _physics_process(_delta: float) -> void:
	if GameState.blocks_player() or GameState.off_duty(self) or not GameState.has_flag(requires_flag):
		return
	if not unless_flag.is_empty() and GameState.has_flag(unless_flag):
		set_physics_process(false)
		return
	if needs_look_at != Vector3.ZERO and not _player.is_looking_at(needs_look_at, LOOK_DOT):
		return
	set_physics_process(false)
	if GameState.has_flag(_done_flag()):
		return
	if not sfx.is_empty():
		var back := _player.camera_rig.camera.global_basis.z
		AudioManager.play_at(sfx, _player.global_position + Vector3(back.x, 0.0, back.z).normalized() * sfx_behind_m + Vector3.UP, sfx_behind_m * 2.5 + 10.0)
	for line in vo_lines:
		EventBus.vo_line_requested.emit("speaker.protagonist", line)
	if not event.is_empty():
		EventBus.story_event.emit(event)
	GameState.set_flag(_done_flag())
	GameState.set_flag(sets_flag)

func _done_flag() -> String:
	return "trigger_%s" % name
