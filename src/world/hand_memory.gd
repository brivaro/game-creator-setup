class_name HandMemory
extends Node3D
## El recuerdo de la mano, a oscuras. La primera vez parece que Mio te suelta, y después llega otra mano.
## La segunda se ve entero: la tuya se abre sola y va hacia la que esperaba.

const MIO: PackedScene = preload("res://assets/world/props/hand_mio.glb")
const KID: PackedScene = preload("res://assets/world/props/hand_kid.glb")
const KID_OPEN: PackedScene = preload("res://assets/world/props/hand_kid_open.glb")
const HOLD_SEC: float = 2.3
## Las dos manos comparten origen: el agarre ya está modelado. Se ven de lado, la tuya abajo.
const GRIP: Vector3 = Vector3(0.02, -0.06, -0.44)
const TURN: Vector3 = Vector3(0.24, -0.62, 0.0)
## Tu muñeca respecto al agarre.
const WRIST: Vector3 = Vector3(-0.010, -0.030, 0.100)
## Dónde está él. La primera vez, debajo: solo asoma el brazo. La segunda, a un lado, esperando.
const BELOW: Vector3 = Vector3(-0.08, -2.76, -0.20)
const WAITING: Vector3 = Vector3(-0.52, -1.84, -1.12)
const WAITING_YAW: float = PI - 0.42
const COLD: Color = Color(0.55, 0.92, 0.90)

var _dark: StandardMaterial3D
var _light: OmniLight3D
var _cold: OmniLight3D
var _grip: Node3D
var _mio: Node3D
var _kid: Node3D
var _kid_open: Node3D
var _him: ConductorFigure
var _hand_at: Vector3
var _hand_by: float = 0.0
var _palm: Vector3 = Vector3.RIGHT
var _closed: bool = false
var _time: float = 0.0

static func play(camera: Camera3D, truth: bool) -> void:
	var memory := HandMemory.new()
	camera.add_child(memory)
	await memory._run(truth)

func _ready() -> void:
	var veil := MeshInstance3D.new()
	var quad := QuadMesh.new()
	quad.size = Vector2(9.0, 6.0)
	veil.mesh = quad
	veil.position.z = -1.9
	_dark = StandardMaterial3D.new()
	_dark.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	_dark.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	_dark.albedo_color = Color(0.0, 0.0, 0.0, 0.0)
	_dark.render_priority = -10
	veil.material_override = _dark
	add_child(veil)
	_grip = Node3D.new()
	_grip.hide()
	_grip.position = GRIP
	_grip.rotation = TURN
	add_child(_grip)
	_mio = _hand(MIO)
	_kid = _hand(KID)
	_kid_open = _hand(KID_OPEN)
	_kid_open.visible = false
	_light = _lamp(Vector3(0.10, 0.20, -0.16), Color(1.0, 0.80, 0.58), 1.1)
	_cold = _lamp(Vector3(-0.22, -0.34, -0.50), COLD, 0.9)
	_him = ConductorFigure.build(1, false)
	_him.carrier = self
	_him.visible = false
	add_child(_him)

func _lamp(at: Vector3, color: Color, reach_m: float) -> OmniLight3D:
	var lamp := OmniLight3D.new()
	lamp.position = at
	lamp.light_color = color
	lamp.omni_range = reach_m
	lamp.light_energy = 0.0
	add_child(lamp)
	return lamp

func _hand(scene: PackedScene) -> Node3D:
	var hand := scene.instantiate() as Node3D
	_grip.add_child(hand)
	WorldMaterials.apply(hand)
	return hand

## Las manos nunca están quietas: aprietan, tiemblan y respiran.
func _process(delta: float) -> void:
	_time += delta
	var squeeze := 0.5 + 0.5 * sin(_time * 2.4)
	_kid.scale = Vector3.ONE * (1.0 + 0.008 * squeeze)
	_kid.rotation.z = 0.010 * sin(_time * 7.3) + 0.014 * squeeze
	_mio.rotation.y = 0.010 * sin(_time * 1.7)
	if _him.visible:
		_him.hold("watch" if _closed else "rise", 11.0)
		_him.reach("r", to_global(_hand_at), global_basis * _palm, _hand_by)
		_him.animate(delta, 0.0, 0.4)

func _run(truth: bool) -> void:
	AudioManager.play_ui("heartbeat")
	var tw := create_tween().set_parallel(true)
	tw.tween_property(_dark, "albedo_color:a", 1.0, 0.35)
	tw.tween_property(_light, "light_energy", 1.5, 0.8)
	EventBus.vo_answer_requested.emit("speaker.mio", "vo.hand.mio")
	await _wait(0.35)
	_grip.show()
	_grip.position = GRIP + Vector3(0, -0.018, 0.03)
	create_tween().tween_property(_grip, "position", GRIP, 1.25).set_trans(Tween.TRANS_SINE)
	await _wait(HOLD_SEC - 0.35)
	AudioManager.play_ui("heartbeat")
	if truth:
		await _let_go()
	else:
		await _slip_away()
	var out := create_tween()
	out.tween_property(_dark, "albedo_color:a", 0.0, 0.9).set_delay(0.5)
	await out.finished
	queue_free()

## La primera vez: la mano de Mio resbala y se va. Y cuando ya no queda nadie, otra se cierra en tu muñeca.
func _slip_away() -> void:
	_part(Vector3(-0.30, 0.19, 0.02), 0.30, 0.80)
	await _wait(0.35)
	_open_hand()
	EventBus.vo_answer_requested.emit("speaker.protagonist", "vo.hand.first")
	create_tween().tween_property(_light, "light_energy", 0.55, 1.4)
	await _wait(1.5)
	AudioManager.hush(4.0)
	_arrive(BELOW, PI, _wrist() + Vector3(-0.10, -0.42, -0.06), Vector3.RIGHT)
	create_tween().tween_property(_cold, "light_energy", 1.3, 0.9)
	AudioManager.play_ui("drip")
	# Sube despacio desde lo negro, mojada, con los dedos abiertos.
	await _bring_hand(_wrist() + Vector3(-0.036, -0.085, 0.0), 1.5)
	await _wait(0.22)
	_closed = true
	if not GameState.full_scares:
		await _wait(0.7)
		_go_black(0.8)
		await _wait(0.8)
		return
	await _wait(0.12)
	AudioManager.play_ui("sting")
	EventBus.camera_shake_requested.emit(0.45)
	# Tirón hacia abajo, a lo oscuro.
	var pull := create_tween().set_parallel(true).set_trans(Tween.TRANS_EXPO).set_ease(Tween.EASE_IN)
	pull.tween_property(_grip, "position", GRIP + Vector3(-0.04, -0.60, -0.10), 0.30)
	pull.tween_property(self, "_hand_at", _wrist() + Vector3(-0.076, -0.685, -0.10), 0.30)
	await pull.finished
	_go_black(0.0)
	AudioManager.play_ui("punch")

## La segunda: se abre la pequeña, sola, y es ella la que va hacia la otra, que espera abierta.
func _let_go() -> void:
	_arrive(WAITING, WAITING_YAW, Vector3(-0.20, -0.27, -0.56), Vector3.UP)
	create_tween().tween_property(_cold, "light_energy", 1.0, 1.1)
	await _wait(0.9)
	_open_hand()
	await _wait(1.0)
	_part(Vector3(-0.17, 0.11, 0.01), -0.45, 1.2)
	EventBus.vo_answer_requested.emit("speaker.protagonist", "vo.hand.truth")
	var reach := create_tween().set_parallel(true).set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN_OUT)
	reach.tween_property(_grip, "position", GRIP + Vector3(-0.17, -0.15, -0.02), 1.9)
	reach.tween_property(_light, "light_energy", 0.35, 1.9)
	await reach.finished
	_closed = true
	await _wait(1.1)
	_go_black(0.9)
	await _wait(0.9)

func _part(offset: Vector3, tilt: float, seconds: float) -> void:
	var slip := create_tween().set_parallel(true).set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_IN)
	slip.tween_property(_mio, "position", offset * 1.6, seconds)
	slip.tween_property(_mio, "rotation:x", tilt, seconds)

func _open_hand() -> void:
	_kid.visible = false
	_kid_open.visible = true

func _wrist() -> Vector3:
	return _grip.transform * WRIST

func _arrive(where: Vector3, yaw: float, hand_from: Vector3, palm: Vector3) -> void:
	_him.position = where
	_him.rotation.y = yaw
	_palm = palm
	_hand_at = hand_from
	_hand_by = 1.0
	_him.pose_now("rise")
	_him.visible = true

func _bring_hand(to: Vector3, seconds: float) -> void:
	var tw := create_tween().set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN_OUT)
	tw.tween_property(self, "_hand_at", to, seconds)
	await tw.finished

func _go_black(seconds: float) -> void:
	if seconds <= 0.0:
		_light.light_energy = 0.0
		_cold.light_energy = 0.0
		_grip.hide()
		_him.hide()
		return
	var tw := create_tween().set_parallel(true)
	tw.tween_property(_light, "light_energy", 0.0, seconds)
	tw.tween_property(_cold, "light_energy", 0.0, seconds)
	tw.chain().tween_callback(_go_black.bind(0.0))

func _wait(seconds: float) -> Signal:
	return get_tree().create_timer(seconds, false).timeout
