class_name HandMemory
extends Node3D
## El recuerdo de la mano, visto a oscuras. La primera vez parece que Mio te suelta. La segunda se ve quién soltó a quién.

const MIO: PackedScene = preload("res://assets/world/props/hand_mio.glb")
const KID: PackedScene = preload("res://assets/world/props/hand_kid.glb")
const KID_OPEN: PackedScene = preload("res://assets/world/props/hand_kid_open.glb")
const HOLD_SEC: float = 2.3
## Las dos manos comparten origen: el agarre ya está modelado. Se ven de lado, la tuya abajo.
const GRIP: Vector3 = Vector3(0.0, -0.06, -0.42)
const TURN: Vector3 = Vector3(0.24, -0.62, 0.0)

var _dark: StandardMaterial3D
var _light: OmniLight3D
var _grip: Node3D
var _mio: Node3D
var _kid: Node3D
var _kid_open: Node3D

static func play(camera: Camera3D, truth: bool) -> void:
	var memory := HandMemory.new()
	camera.add_child(memory)
	await memory._run(truth)

func _ready() -> void:
	var veil := MeshInstance3D.new()
	var quad := QuadMesh.new()
	quad.size = Vector2(9.0, 6.0)
	veil.mesh = quad
	veil.position.z = -1.35
	_dark = StandardMaterial3D.new()
	_dark.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	_dark.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	_dark.albedo_color = Color(0.0, 0.0, 0.0, 0.0)
	_dark.no_depth_test = false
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
	_light = OmniLight3D.new()
	_light.position = Vector3(0.10, 0.20, -0.16)
	_light.light_color = Color(1.0, 0.80, 0.58)
	_light.omni_range = 1.1
	_light.light_energy = 0.0
	add_child(_light)

func _hand(scene: PackedScene) -> Node3D:
	var hand := scene.instantiate() as Node3D
	_grip.add_child(hand)
	WorldMaterials.apply(hand)
	return hand

func _run(truth: bool) -> void:
	AudioManager.play_ui("heartbeat")
	var tw := create_tween().set_parallel(true)
	tw.tween_property(_dark, "albedo_color:a", 1.0, 0.35)
	tw.tween_property(_light, "light_energy", 1.5, 0.8)
	EventBus.vo_line_requested.emit("speaker.mio", "vo.hand.mio")
	await get_tree().create_timer(0.35, false).timeout
	_grip.show()
	_grip.position = GRIP + Vector3(0, -0.018, 0.03)
	create_tween().tween_property(_grip, "position", GRIP, 1.25).set_trans(Tween.TRANS_SINE)
	await get_tree().create_timer(HOLD_SEC - 0.35, false).timeout
	AudioManager.play_ui("heartbeat")
	if truth:
		# Se abre la mano pequeña, y solo después cae la grande.
		_kid.visible = false
		_kid_open.visible = true
		await get_tree().create_timer(1.1, false).timeout
	var slip := create_tween().set_parallel(true).set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_IN)
	slip.tween_property(_mio, "position", Vector3(-0.15, 0.09, 0.01) if truth else Vector3(-0.22, 0.14, 0.02), 0.75)
	slip.tween_property(_mio, "rotation:x", -0.45 if truth else 0.30, 0.75)
	await get_tree().create_timer(0.35, false).timeout
	_kid.visible = false
	_kid_open.visible = true
	EventBus.vo_line_requested.emit("speaker.protagonist", "vo.hand.truth" if truth else "vo.hand.first")
	await get_tree().create_timer(1.3, false).timeout
	var out := create_tween().set_parallel(true)
	out.tween_property(_light, "light_energy", 0.0, 0.5)
	out.tween_callback(_grip.hide).set_delay(0.45)
	out.tween_property(_dark, "albedo_color:a", 0.0, 0.9).set_delay(0.48)
	await out.finished
	queue_free()
