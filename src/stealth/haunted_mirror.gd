class_name HauntedMirror
extends Node3D
## Espejo convexo de la calle. Refleja la escena de verdad con su propia cámara, que además ve una capa
## que la del jugador no ve: el Revisor está detrás de ti, pero solo en el espejo.

const MIRROR_LAYER: int = 1 << 19
const SIZE_PX: int = 512
const ACTIVE_M: float = 18.0
const FACE: Vector3 = Vector3(0.0, 2.45, 0.215)
const VIEW: Shader = preload("res://assets/shaders/world/convex_mirror.gdshader")

var _viewport: SubViewport
var _camera: Camera3D
var _figure: ConductorFigure
var _done: bool = false
var _scare_time: float = 0.0

func _ready() -> void:
	_viewport = SubViewport.new()
	_viewport.size = Vector2i(SIZE_PX, SIZE_PX)
	_viewport.render_target_update_mode = SubViewport.UPDATE_DISABLED
	add_child(_viewport)
	_camera = Camera3D.new()
	_camera.fov = 96.0
	_camera.cull_mask = 0xFFFFF
	_viewport.add_child(_camera)
	_camera.global_transform = global_transform * Transform3D(Basis(Vector3.UP, PI) * Basis(Vector3.RIGHT, -0.10), FACE)
	var disc := MeshInstance3D.new()
	var quad := QuadMesh.new()
	quad.size = Vector2(0.80, 0.80)
	disc.mesh = quad
	disc.position = FACE
	disc.rotation.x = 0.10
	var mat := ShaderMaterial.new()
	mat.shader = VIEW
	mat.set_shader_parameter("view_tex", _viewport.get_texture())
	disc.material_override = mat
	add_child(disc)
	EventBus.story_event.connect(func(event: String) -> void:
		if event == "mirror_scare":
			_scare()
	)

func _process(delta: float) -> void:
	var player := get_viewport().get_camera_3d()
	if player == null:
		return
	var near := player.global_position.distance_to(global_position) < ACTIVE_M and GameState.in_gameplay
	_viewport.render_target_update_mode = SubViewport.UPDATE_ALWAYS if near else SubViewport.UPDATE_DISABLED
	if _figure == null:
		return
	# Se va inclinando sobre tu hombro mientras no te giras.
	_scare_time += delta
	_figure.hold("rise" if _scare_time < 2.6 else "peer", 1.1)
	_figure.watch(player.global_position)
	_figure.animate(delta, 0.0, 0.4)
	# Se queda a tu espalda mientras mires al espejo; en cuanto te giras a buscarlo, no hay nadie.
	var to_mirror := (global_position - player.global_position)
	var flat := Vector3(to_mirror.x, 0.0, to_mirror.z).normalized()
	if (-player.global_basis.z).dot(flat) < 0.25:
		_figure.queue_free()
		_figure = null

func _scare() -> void:
	if _done:
		return
	_done = true
	var player := get_viewport().get_camera_3d()
	var away := player.global_position - global_position
	away.y = 0.0
	_figure = ConductorFigure.build(MIRROR_LAYER, false)
	get_tree().current_scene.add_child(_figure)
	_figure.global_position = Vector3(player.global_position.x, global_position.y + 0.05, player.global_position.z) + away.normalized() * 2.3
	_figure.rotation.y = atan2(away.x, away.z)
	AudioManager.play_ui("punch")
	_figure.reveal()
