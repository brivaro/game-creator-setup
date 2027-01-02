class_name LivingFigure
extends Node
## Vida barata para una figura ya instanciada: respira, carga el peso muy despacio, parpadea y, cuando te
## acercas, vuelve un poco la cabeza. Mueve los nodos `torso`, `head` y `lids` del modelo, sin esqueleto.

## Piezas que van con la cabeza.
const HEAD_PARTS: Array[String] = ["tail", "strands", "lids"]

var _figure: Node3D
var _torso: Node3D
var _head: Node3D
var _lids: Node3D
var _torso_rest: Transform3D
var _head_rest: Transform3D
var _time: float = 0.0
var _blink_in: float = 0.0
var _blink_left: float = 0.0
var _look: float = 0.0

## Da vida a la figura. Devuelve null si el modelo no tiene cabeza suelta.
static func wake(figure: Node3D) -> LivingFigure:
	var head := figure.find_child("head", true, false) as Node3D
	if head == null:
		return null
	var life := LivingFigure.new()
	life.name = "Life"
	life._setup(figure, head)
	figure.add_child(life)
	return life

func _setup(figure: Node3D, head: Node3D) -> void:
	_figure = figure
	_head = head
	_torso = figure.find_child("torso", true, false) as Node3D
	_lids = figure.find_child("lids", true, false) as Node3D
	# Los párpados descansan hundidos en la cabeza: cerrados es deshacer ese desplazamiento.
	var shift := _lids.position if _lids != null else Vector3.ZERO
	for part: String in HEAD_PARTS:
		var node := figure.find_child(part, true, false) as Node3D
		if node != null:
			node.reparent(_head)
	if _torso != null:
		_head.reparent(_torso)
		_torso_rest = _torso.transform
	_head_rest = _head.transform
	if _lids != null:
		_lids.position -= shift
		_lids.visible = false
	# Cada figura lleva su compás.
	_time = randf() * Tuning.LIFE_SWAY_SEC
	_blink_in = randf_range(Tuning.LIFE_BLINK_MIN_SEC, Tuning.LIFE_BLINK_MAX_SEC)

func _physics_process(delta: float) -> void:
	var camera := get_viewport().get_camera_3d()
	if camera == null:
		return
	var distance := camera.global_position.distance_to(_figure.global_position)
	if distance > Tuning.LIFE_WAKE_M:
		return
	_time += delta
	_blink(delta)
	var breath := sin(_time * TAU / Tuning.LIFE_BREATH_SEC)
	var sway := sin(_time * TAU / Tuning.LIFE_SWAY_SEC)
	if _torso != null:
		var swell := 1.0 + Tuning.LIFE_BREATH_SCALE * (0.5 + 0.5 * breath)
		var lean := Basis.from_euler(Vector3(0.0, 0.0, deg_to_rad(Tuning.LIFE_SWAY_DEG) * sway))
		_torso.transform = Transform3D(lean * Basis.from_scale(Vector3(1.0, 1.0, swell)), _torso_rest.origin)
	var wanted := 0.0
	if distance < Tuning.LIFE_LOOK_M:
		var to := _figure.to_local(camera.global_position)
		var yaw := atan2(-to.x, -to.z)
		# Por la espalda no se tuerce el cuello.
		if absf(yaw) < deg_to_rad(Tuning.LIFE_LOOK_ARC_DEG):
			var limit := deg_to_rad(Tuning.LIFE_LOOK_DEG)
			wanted = clampf(yaw, -limit, limit)
	_look = lerpf(_look, wanted, minf(delta * Tuning.LIFE_LOOK_SPEED, 1.0))
	var nod := deg_to_rad(Tuning.LIFE_NOD_DEG) * sin(_time * TAU / Tuning.LIFE_BREATH_SEC - 0.8)
	var turn := Basis.from_euler(Vector3(nod, _look, -deg_to_rad(Tuning.LIFE_SWAY_DEG) * sway * 0.5))
	_head.transform = Transform3D(turn * _head_rest.basis, _head_rest.origin)

func _blink(delta: float) -> void:
	if _lids == null:
		return
	if _blink_left > 0.0:
		_blink_left -= delta
		_lids.visible = _blink_left > 0.0
		return
	_blink_in -= delta
	if _blink_in <= 0.0:
		_blink_in = randf_range(Tuning.LIFE_BLINK_MIN_SEC, Tuning.LIFE_BLINK_MAX_SEC)
		_blink_left = Tuning.LIFE_BLINK_SEC
		_lids.visible = true
