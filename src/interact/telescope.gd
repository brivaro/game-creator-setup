class_name Telescope
extends Interactable
## Telescopio de monedas. La primera vez se ve a alguien en el andén; la segunda ya no está.

@export var look_target: Vector3 = Vector3.ZERO
@export var second_vo: PackedStringArray = PackedStringArray()

const FIGURE_LAYER: int = 1 << 18
const VIEW_SECONDS: float = 7.5

var _uses: int = 0
var _figure: ConductorFigure
var _seen: float = 0.0

func _process(delta: float) -> void:
	if _figure == null:
		return
	# A media mirada levanta la cara hacia ti, y al final se cuadra: te ha visto desde el otro lado del agua.
	_seen += delta
	if _seen > 2.8:
		_figure.watch(global_position)
	_figure.hold("salute" if _seen > 5.0 else "watch", 3.0)
	_figure.animate(delta, 0.0, 0.0)

func interact(player: Node3D) -> void:
	if not GameState.has_flag(requires_flag):
		EventBus.vo_line_requested.emit("speaker.protagonist", missing_vo)
		return
	var viewer := player as PlayerController
	if viewer == null or viewer.is_cinematic():
		return
	AudioManager.play_at(sfx, global_position)
	_uses += 1
	if _uses == 1:
		_spawn_figure()
	elif _figure:
		_figure.queue_free()
		_figure = null
	for line in (vo_lines if _uses == 1 else second_vo):
		EventBus.vo_line_requested.emit("speaker.protagonist", line)
	await viewer.look_through(global_position + Vector3(0.0, 1.36, 0.0), look_target, 5.5, VIEW_SECONDS, FIGURE_LAYER)
	GameState.set_flag("scope_used")

func _spawn_figure() -> void:
	_figure = ConductorFigure.build(FIGURE_LAYER)
	get_tree().current_scene.add_child(_figure)
	_figure.global_position = look_target - Vector3(0.0, 1.2, 0.0)
	var to_me := global_position - _figure.global_position
	_figure.rotation.y = atan2(-to_me.x, -to_me.z)
