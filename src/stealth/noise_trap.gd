class_name NoiseTrap
extends Area3D
## Cuerda con carracas de bambú, de las que espantan pájaros. Agachado se pasa por debajo; de pie, suena y él lo oye.
## En cada partida cuelgan unas u otras.

@export var pool_size: int = 1
@export var pool_index: int = 0

const COOLDOWN_SEC: float = 4.0

var _player: PlayerController
var _wait: float = 0.0
var _visual: Node3D

func _ready() -> void:
	_visual = get_node("Visual") as Node3D
	collision_layer = 0
	collision_mask = 2
	# Falta una distinta cada vez.
	if RunVariation.pick("naruko", pool_size) == pool_index and RunVariation.is_repeat():
		visible = false
		monitoring = false
		set_physics_process(false)
		return
	body_entered.connect(func(body: Node3D) -> void: _player = body as PlayerController)
	body_exited.connect(func(_body: Node3D) -> void: _player = null)

func _physics_process(delta: float) -> void:
	_wait = maxf(0.0, _wait - delta)
	if _player == null or _wait > 0.0 or _player.is_crouched():
		return
	_wait = COOLDOWN_SEC
	AudioManager.play_at("naruko", global_position, 34.0)
	get_tree().call_group("conductor", "notice", global_position)
	var tw := create_tween().set_trans(Tween.TRANS_SINE)
	for angle: float in [0.5, -0.4, 0.28, -0.18, 0.08, 0.0]:
		tw.tween_property(_visual, "rotation:x", angle, 0.11)
