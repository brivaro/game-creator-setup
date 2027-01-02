class_name Eyelids
extends CanvasLayer
## Los ojos del protagonista: se cierran, parpadean y se abren.

const SHADER: Shader = preload("res://assets/shaders/ui/eyelids.gdshader")

var _mat := ShaderMaterial.new()
var _open: float = 1.0

func _ready() -> void:
	layer = 38
	var rect := ColorRect.new()
	_mat.shader = SHADER
	rect.material = _mat
	rect.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(rect)
	rect.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	set_open(1.0)

func set_open(amount: float) -> void:
	_open = amount
	visible = amount < 0.999
	_mat.set_shader_parameter("open", amount)

## Lleva los párpados a una abertura. Se espera con await.
func move_to(amount: float, seconds: float) -> void:
	var tw := create_tween().set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN_OUT)
	tw.tween_method(set_open, _open, amount, seconds)
	await tw.finished
