class_name NightStreet
extends Node3D
## La mesa puesta. El Revisor se lleva la vela de tu farolillo y sin luz no se entra al bambú: hay que volver a la calle.
## Allí cena todo el pueblo, hecho de paja, con un sitio libre. Se callan al llegar tú; al coger las velas se apaga todo y viene él.
## Lo que cuelga de este nodo no existe hasta entonces, y solo aparece o se va con el jugador lejos.

const AWAY_M: float = 40.0
const WARM: Color = Color(1.0, 0.66, 0.34)

@export var lamps: PackedVector3Array = PackedVector3Array()
@export var center: Vector3 = Vector3.ZERO

var _lights: Array[OmniLight3D] = []
var _time: float = 0.0
var _dark: bool = false

func _ready() -> void:
	for at in lamps:
		var light := OmniLight3D.new()
		light.light_color = WARM
		light.omni_range = Tuning.STREET_LAMP_M
		light.omni_attenuation = 1.3
		add_child(light)
		light.global_position = at
		_lights.append(light)
	_dark = GameState.has_flag("candles")
	_show(false)
	EventBus.flag_set.connect(_on_flag)
	_settle.call_deferred()

func is_set() -> bool:
	return visible

func _wanted() -> bool:
	return GameState.has_flag("visit_over") and not GameState.has_flag("street_left")

func _show(on: bool) -> void:
	visible = on
	# Desactivado, nada de lo que cuelga de aquí tiene cuerpo, suena ni se puede tocar.
	process_mode = Node.PROCESS_MODE_INHERIT if on else Node.PROCESS_MODE_DISABLED
	_light(on and not _dark)

func _light(on: bool) -> void:
	var flames := get_node("Flames") as Node3D
	flames.visible = on
	for light in _lights:
		light.visible = on

## Espera a que el jugador esté lejos para poner o quitar la mesa.
func _settle() -> void:
	while is_inside_tree() and visible != _wanted():
		var camera := get_viewport().get_camera_3d()
		if camera and camera.global_position.distance_to(center) > AWAY_M:
			_show(_wanted())
			return
		await get_tree().create_timer(0.5, false).timeout

func _on_flag(flag: String) -> void:
	match flag:
		"visit_over", "street_left":
			_settle()
		"candles":
			if visible:
				_blow_out()

func _process(delta: float) -> void:
	_time += delta
	for i in _lights.size():
		_lights[i].light_energy = Tuning.STREET_LAMP_ENERGY * (1.0 + 0.10 * sin(_time * 7.3 + i * 2.1) + 0.06 * sin(_time * 17.9 + i))
	if GameState.has_flag("street_hush"):
		return
	var camera := get_viewport().get_camera_3d()
	if camera and camera.global_position.distance_to(center) < Tuning.STREET_HUSH_M:
		# La charla se corta a media palabra.
		GameState.set_flag("street_hush")
		AudioManager.hush(Tuning.STREET_HUSH_SEC)
		EventBus.vo_line_requested.emit("speaker.protagonist", "vo.street.hush")

## Con las velas ya en la mano: un soplo, la calle a oscuras y todas las caras hacia ti.
func _blow_out() -> void:
	while GameState.blocks_player():
		await get_tree().create_timer(0.1, true).timeout
	await get_tree().create_timer(Tuning.STREET_BLOW_SEC, false).timeout
	if not is_inside_tree():
		return
	_dark = true
	_light(false)
	AudioManager.play_at("snuff", center, 24.0)
	AudioManager.hush(Tuning.STREET_HUSH_SEC)
	var camera := get_viewport().get_camera_3d()
	for node in get_children():
		if node is GazeStatue and camera:
			(node as GazeStatue).face(camera.global_position)
	EventBus.vo_line_requested.emit("speaker.protagonist", "vo.street.dark")
	GameState.set_flag("street_dark")
	await get_tree().create_timer(Tuning.STREET_SEARCH_SEC, false).timeout
	if is_inside_tree() and visible:
		(get_node("ConductorStreet") as Conductor).notice(center)
