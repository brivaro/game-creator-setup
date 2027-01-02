class_name PhotoMode
extends CanvasLayer
## Modo foto: el mundo se para y una cámara libre se mueve cerca del jugador. Las fotos se guardan como PNG.

signal closed

const RANGE_M: float = 7.0
const FOLDER: String = "user://photos"
const FILTER: Shader = preload("res://assets/shaders/ui/photo_filter.gdshader")
const FILTERS: Array[String] = ["none", "paper", "sepia", "night"]

var _camera: Camera3D
var _back: Camera3D
var _origin: Vector3
var _yaw: float = 0.0
var _pitch: float = 0.0
var _roll: float = 0.0
var _filter: int = 0
var _rect: ColorRect
var _help: Label
var _busy: bool = false

func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	layer = 30
	visible = false
	set_process(false)
	_rect = ColorRect.new()
	_rect.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	_rect.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var mat := ShaderMaterial.new()
	mat.shader = FILTER
	_rect.material = mat
	add_child(_rect)
	_help = Label.new()
	_help.theme = UIThemeFactory.create_theme()
	_help.set_anchors_and_offsets_preset(Control.PRESET_BOTTOM_WIDE)
	_help.offset_top = -56.0
	_help.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	add_child(_help)

func open() -> void:
	_back = get_viewport().get_camera_3d()
	_camera = Camera3D.new()
	_camera.process_mode = Node.PROCESS_MODE_ALWAYS
	_camera.physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF
	_back.get_tree().current_scene.add_child(_camera)
	_camera.global_transform = _back.global_transform
	_camera.fov = _back.fov
	_camera.far = _back.far
	# Ve lo que ve el espejo: tu cabeza, y lo que haya a tu espalda.
	_camera.cull_mask = _back.cull_mask | HauntedMirror.MIRROR_LAYER
	_camera.make_current()
	_origin = _camera.global_position
	_yaw = _camera.rotation.y
	_pitch = _camera.rotation.x
	_roll = 0.0
	visible = true
	set_process(true)
	Input.mouse_mode = Input.MOUSE_MODE_CAPTURED
	_refresh()

func _close() -> void:
	set_process(false)
	visible = false
	_back.make_current()
	_camera.queue_free()
	closed.emit()

func _input(event: InputEvent) -> void:
	if not visible or _busy:
		return
	get_viewport().set_input_as_handled()
	if event is InputEventMouseMotion:
		var motion := (event as InputEventMouseMotion).relative * Tuning.look_sensitivity_mouse * GameState.mouse_sensitivity
		_yaw -= motion.x
		_pitch = clampf(_pitch - motion.y, -1.45, 1.45)
	elif event is InputEventMouseButton and event.is_pressed():
		var wheel := (event as InputEventMouseButton).button_index
		if wheel == MOUSE_BUTTON_WHEEL_UP or wheel == MOUSE_BUTTON_WHEEL_DOWN:
			_camera.fov = clampf(_camera.fov + (-3.0 if wheel == MOUSE_BUTTON_WHEEL_UP else 3.0), 18.0, 100.0)
	if event.is_action_pressed("pause"):
		_close()
	elif event.is_action_pressed("interact"):
		_shoot()
	elif event.is_action_pressed("diary_toggle"):
		_filter = (_filter + 1) % FILTERS.size()
		AudioManager.play_ui("click")
		_refresh()

func _process(delta: float) -> void:
	var pad := Input.get_vector("look_left", "look_right", "look_up", "look_down", Tuning.pad_deadzone)
	_yaw -= pad.x * delta * 1.8
	_pitch = clampf(_pitch - pad.y * delta * 1.8, -1.45, 1.45)
	_roll = clampf(_roll + Input.get_axis("lean_right", "lean_left") * delta * 0.7, -0.6, 0.6)
	var dir := Input.get_vector("move_left", "move_right", "move_forward", "move_back")
	var lift := Input.get_action_strength("sprint") - Input.get_action_strength("crouch")
	_camera.rotation = Vector3(_pitch, _yaw, _roll)
	var next := _camera.global_position + (_camera.global_basis * Vector3(dir.x, 0.0, dir.y) + Vector3.UP * lift) * delta * 2.2
	_camera.global_position = _origin + (next - _origin).limit_length(RANGE_M)

func _shoot() -> void:
	_busy = true
	_help.visible = false
	await RenderingServer.frame_post_draw
	var image := get_viewport().get_texture().get_image()
	DirAccess.make_dir_recursive_absolute(FOLDER)
	var path := "%s/summer_tide_%s.png" % [FOLDER, Time.get_datetime_string_from_system().replace(":", "-")]
	image.save_png(path)
	AudioManager.play_ui("shutter")
	_help.visible = true
	_help.text = Localization.tr_key("ui.photo.saved", {"path": _shown_path(path)})
	_busy = false

## La ruta sin la carpeta personal: lleva el nombre de la cuenta y la foto puede estar saliendo en directo.
func _shown_path(path: String) -> String:
	var home := OS.get_environment("USERPROFILE" if OS.has_feature("windows") else "HOME").replace("\\", "/")
	var full := ProjectSettings.globalize_path(path)
	return full if home.is_empty() else full.replace(home, "~")

func _refresh() -> void:
	(_rect.material as ShaderMaterial).set_shader_parameter("mode", _filter)
	_rect.visible = _filter > 0
	_help.text = Localization.tr_key("ui.photo.help", {
		"shoot": InputGlyph.for_action("interact"), "filter": InputGlyph.for_action("diary_toggle"), "close": InputGlyph.for_action("pause"),
		"name": Localization.tr_key("ui.photo.filter_" + FILTERS[_filter]),
	})
