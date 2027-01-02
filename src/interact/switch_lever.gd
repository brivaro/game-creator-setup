class_name SwitchLever
extends Interactable
## Pieza con posiciones: palanca (2) o rueda de candado (10). Avisa a su SwitchPuzzle, que es su padre.

@export var states: int = 2
@export var base_deg: Vector3 = Vector3.ZERO
@export var step_deg: Vector3 = Vector3(-52.0, 0.0, 0.0)
@export var show_digit: bool = false

signal moved()

var state: int = 0

var _digit: Label3D
var _turns: int = 0
var _motion: Tween

func _ready() -> void:
	super._ready()
	if show_digit:
		_digit = Label3D.new()
		_digit.font = UIThemeFactory.display_font()
		_digit.font_size = 64
		_digit.pixel_size = 0.0011
		_digit.outline_size = 0
		_digit.modulate = Color(0.10, 0.08, 0.06)
		_digit.position = Vector3(0.0, 0.0, 0.066)
		add_child(_digit)
	_pose(0.0)

func set_state(value: int) -> void:
	state = posmod(value, states)
	_turns = state
	_pose(0.0)

func _on_used(_player: Node3D) -> void:
	state = (state + 1) % states
	# La rueda sigue girando en el mismo sentido; la palanca va y vuelve.
	_turns = _turns + 1 if show_digit else state
	_pose(0.22)
	EventBus.camera_shake_requested.emit(0.08)
	moved.emit()

func _pose(seconds: float) -> void:
	if _motion and _motion.is_valid():
		_motion.kill()
	if _digit:
		_digit.text = str(state)
		_digit.position.y = 0.0
	var visual := get_node_or_null("Visual") as Node3D
	if visual == null:
		return
	var target := (base_deg + step_deg * float(_turns)) * (PI / 180.0)
	if seconds <= 0.0:
		visual.rotation = target
		return
	_motion = create_tween().set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
	_motion.tween_property(visual, "rotation", target, seconds)
	if _digit:
		_digit.position.y = Tuning.DIAL_TRAVEL_M
		_motion.parallel().tween_property(_digit, "position:y", 0.0, Tuning.DIAL_SETTLE_SEC)
